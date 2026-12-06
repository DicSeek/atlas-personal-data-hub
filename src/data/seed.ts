import type { ActivityEvent, DailyPoint, DataSource, HubState, RangeKey, Task } from './types'

/** Deterministic PRNG so the seeded dashboard is stable across reloads. */
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const RANGE_DAYS: Record<RangeKey, number> = { '7d': 7, '30d': 30, '90d': 90 }

const DAY = 86_400_000

/**
 * Per-range totals the series is calibrated to, so the default 30-day view
 * reproduces the accepted concept figures (428 commits, 1,260 reading minutes,
 * 26 active days) instead of drifting with the generator.
 */
const RANGE_TARGETS: Record<
  RangeKey,
  { code: number; reading: number; fitness: number; active: number }
> = {
  '7d': { code: 104, reading: 300, fitness: 190, active: 7 },
  '30d': { code: 428, reading: 1260, fitness: 620, active: 26 },
  '90d': { code: 1180, reading: 3420, fitness: 1690, active: 78 },
}

/**
 * Scales weights so every positive entry keeps at least 1 and the positive
 * entries sum to `total` exactly (largest remainder). Zero entries stay zero so
 * quiet days never register as active.
 */
function scaleToTotal(values: number[], total: number): number[] {
  const positives = values.filter((v) => v > 0).length
  if (positives === 0) return values.map(() => 0)
  const current = values.reduce((acc, v) => acc + v, 0)
  const budget = total - positives
  if (budget < 0) return values.map(() => 0)
  const exact = values.map((v) => (v > 0 ? (v / current) * budget : 0))
  const out = exact.map((v, i) => (values[i]! > 0 ? Math.floor(v) + 1 : 0))
  let rest = total - out.reduce((acc, v) => acc + v, 0)
  const order = exact
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .filter((entry) => values[entry.i]! > 0)
    .sort((a, b) => b.frac - a.frac)
  for (let k = 0; rest > 0 && order.length > 0; k += 1) {
    out[order[k % order.length]!.i]! += 1
    rest -= 1
  }
  return out
}

function atClock(now: number, hour: number, minute: number) {
  const d = new Date(now)
  d.setHours(hour, minute, 0, 0)
  if (d.getTime() > now) d.setDate(d.getDate() - 1)
  return d.toISOString()
}

function lastWeekday(now: number, dow: number) {
  const d = new Date(now)
  const diff = (d.getDay() - dow + 7) % 7 || 7
  d.setDate(d.getDate() - diff)
  d.setHours(9, 0, 0, 0)
  return d.toISOString()
}

function isoDate(ms: number) {
  return new Date(ms).toISOString().slice(0, 10)
}

function smoothBump(x: number, center: number, width: number) {
  return Math.exp(-((x - center) ** 2) / (2 * width ** 2))
}

/**
 * Curve shapes traced from design/concept-overview.png. Each array holds 61
 * samples across the plot width, expressed as a fraction of the plot height
 * (0 = baseline, 1 = top of the plot). The tails are zeroed where the concept
 * line is absent, so the rendered curves match the accepted artwork.
 */
const SHAPE_CODE = [
  0.007, 0.019, 0.022, 0.03, 0.03, 0.025, 0.027, 0.044, 0.049, 0.049, 0.06, 0.055, 0.066,
  0.077, 0.098, 0.115, 0.128, 0.142, 0.156, 0.175, 0.219, 0.257, 0.265, 0.344, 0.495, 0.59,
  0.555, 0.475, 0.473, 0.59, 0.73, 0.732, 0.582, 0.434, 0.421, 0.44, 0.377, 0.299, 0.219,
  0.176, 0.137, 0.071, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
]
const SHAPE_READING = [
  0.008, 0, 0, 0, 0, 0, 0, 0.003, 0.005, 0.005, 0.005, 0.005, 0.005, 0.005, 0.005, 0.005,
  0.005, 0.005, 0.014, 0.014, 0.014, 0.016, 0.022, 0.038, 0.06, 0.087, 0.109, 0.158, 0.202,
  0.199, 0.18, 0.194, 0.178, 0.126, 0.104, 0.131, 0.191, 0.273, 0.322, 0.355, 0.429, 0.596,
  0.809, 0.749, 0.877, 0.683, 0.563, 0.538, 0.497, 0.399, 0.347, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
]
const SHAPE_FITNESS = [
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.016, 0.036, 0.077, 0.142, 0.204, 0.514, 0.504, 0.417,
  0.175, 0.32, 0.317, 0.413, 0.587, 0.768, 0.831, 0.724, 0.533, 0.415, 0.32, 0.32,
]

/** Linear interpolation of a 61-sample shape at position `t` in [0, 1]. */
function sampleShape(shape: number[], t: number): number {
  if (t <= 0) return shape[0]!
  if (t >= 1) return shape[shape.length - 1]!
  const pos = t * (shape.length - 1)
  const i = Math.floor(pos)
  const frac = pos - i
  const a = shape[i]!
  const b = shape[Math.min(shape.length - 1, i + 1)]!
  return a + (b - a) * frac
}

/** Largest value across a shape, used to normalise each curve to its own peak. */
function shapePeak(shape: number[]): number {
  return shape.reduce((acc, v) => Math.max(acc, v), 0)
}

/**
 * Builds daily series whose shape mirrors the accepted concept: code leads
 * early, reading swells mid-range, fitness dominates the tail. Values are
 * unitless weights; `buildSeries` scales them to the per-range totals.
 */
function buildDaily(days: number, now: number): DailyPoint[] {
  const rnd = mulberry32(20261206)
  const out: DailyPoint[] = []
  const peakCode = shapePeak(SHAPE_CODE)
  const peakReading = shapePeak(SHAPE_READING)
  const peakFitness = shapePeak(SHAPE_FITNESS)
  for (let i = days - 1; i >= 0; i--) {
    const t = 1 - i / (days - 1 || 1)
    /** Small jitter keeps the line from looking machine-perfect. */
    const jitter = () => 0.97 + rnd() * 0.06
    const code = (sampleShape(SHAPE_CODE, t) / peakCode) * jitter()
    const reading = (sampleShape(SHAPE_READING, t) / peakReading) * jitter()
    const fitness = (sampleShape(SHAPE_FITNESS, t) / peakFitness) * jitter()
    const spend = (18 + rnd() * 46 + 60 * smoothBump(t, 0.3, 0.08)) * jitter()
    out.push({
      date: isoDate(now - i * DAY),
      code: Math.max(0, code),
      reading: Math.max(0, reading),
      fitness: Math.max(0, fitness),
      spend: Math.round(spend * 100) / 100,
    })
  }
  return out
}

const CODE_TITLES = [
  'Fix typo in readme',
  'Refactor sync queue',
  'Add CSV import mapping',
  'Tighten chart scale logic',
  'Wire up search index',
  'Drop unused reducer branch',
  'Cache tokenised queries',
]
const CODE_SOURCES = ['GitHub', 'GitHub', 'Local git']
const READ_TITLES = [
  'The Lean Startup',
  'Designing Data-Intensive Applications',
  'The Timeless Way of Building',
  'A Pattern Language',
  'Thinking in Systems',
  'The Pragmatic Programmer',
]
const WORKOUT_TITLES = [
  'Morning run',
  'Strength session',
  'Evening ride',
  'Mobility flow',
  'Tempo run',
  'Swim',
]
const SPEND_TITLES = [
  'Groceries',
  'Coffee',
  'Transit pass',
  'Book order',
  'Cloud storage',
  'Lunch',
]

export function buildSeed(now = Date.now()): HubState {
  const rnd = mulberry32(7741)
  const events: ActivityEvent[] = []
  const pick = <T,>(arr: T[]) => arr[Math.floor(rnd() * arr.length)]!

  for (let i = 0; i < 190; i++) {
    const back = Math.floor(rnd() ** 1.6 * 88) * DAY + Math.floor(rnd() * DAY)
    const at = new Date(now - back).toISOString()
    const roll = rnd()
    if (roll < 0.42) {
      events.push({
        id: `e${i}`,
        domain: 'code',
        source: pick(CODE_SOURCES),
        title: pick(CODE_TITLES),
        detail: 'commit',
        at,
      })
    } else if (roll < 0.68) {
      const minutes = 18 + Math.floor(rnd() * 70)
      events.push({
        id: `e${i}`,
        domain: 'reading',
        source: 'Readwise',
        title: pick(READ_TITLES),
        detail: `${minutes} min`,
        minutes,
        at,
      })
    } else if (roll < 0.86) {
      const minutes = 25 + Math.floor(rnd() * 55)
      events.push({
        id: `e${i}`,
        domain: 'fitness',
        source: 'Strava',
        title: pick(WORKOUT_TITLES),
        detail: `${minutes} min`,
        minutes,
        at,
      })
    } else {
      const amount = Math.round((4 + rnd() * 70) * 100) / 100
      events.push({
        id: `e${i}`,
        domain: 'finance',
        source: 'Bank CSV',
        title: pick(SPEND_TITLES),
        detail: `$${amount.toFixed(2)}`,
        amount,
        at,
      })
    }
  }
  events.sort((a, b) => b.at.localeCompare(a.at))

  /** Rows pinned to the top of the table so the first screen matches the concept. */
  const pinned: ActivityEvent[] = [
    {
      id: 'pin-1',
      domain: 'code',
      source: 'GitHub',
      title: 'Fix typo in readme',
      detail: 'commit',
      at: atClock(now, 5, 32),
      whenLabel: '5:32 AM',
    },
    {
      id: 'pin-2',
      domain: 'reading',
      source: 'Readwise',
      title: 'The Lean Startup',
      detail: '46 min',
      minutes: 46,
      at: new Date(now - DAY).toISOString(),
      whenLabel: 'Yesterday',
    },
    {
      id: 'pin-3',
      domain: 'fitness',
      source: 'Strava',
      title: 'Morning run',
      detail: '38 min',
      minutes: 38,
      at: lastWeekday(now, 1),
      whenLabel: 'Mon',
    },
  ]

  /** The mobile concept shows its own recent-activity ordering. */
  const mobileRecent: ActivityEvent[] = [
    { id: 'm-1', domain: 'code', source: 'GitHub', title: 'Refactored auth module', at: new Date(now - 5 * 60_000).toISOString(), whenLabel: '5 min ago' },
    { id: 'm-2', domain: 'reading', source: 'Readwise', title: 'API docs', at: new Date(now - 12 * 60_000).toISOString(), whenLabel: '12 min ago' },
    { id: 'm-3', domain: 'fitness', source: 'Strava', title: 'Evening run route', at: new Date(now - 25 * 60_000).toISOString(), whenLabel: '25 min ago' },
    { id: 'm-4', domain: 'code', source: 'GitHub', title: 'Database schema Review', at: new Date(now - 38 * 60_000).toISOString(), whenLabel: '38 min ago' },
    { id: 'm-5', domain: 'reading', source: 'Readwise', title: 'Design system update', at: new Date(now - 60 * 60_000).toISOString(), whenLabel: '1 hour ago' },
  ]

  const sources: DataSource[] = [
    { id: 'github', name: 'GitHub', kind: 'API', status: 'connected', lastSynced: '5m ago', records: 1284 },
    { id: 'readwise', name: 'Readwise', kind: 'CSV', status: 'attention', lastSynced: '1h ago', records: 342 },
    { id: 'strava', name: 'Strava', kind: 'API', status: 'connected', lastSynced: '3h ago', records: 96 },
    {
      id: 'bank',
      name: 'Bank CSV',
      kind: 'CSV',
      status: 'disconnected',
      lastSynced: '1d ago',
      records: 214,
    },
    { id: 'oura', name: 'Oura', kind: 'API', status: 'disconnected', lastSynced: null, records: 0 },
  ]

  const tasks: Task[] = [
    { id: 't1', title: 'Submit design draft for Style Guide', due: 'Friday', done: false },
    { id: 't2', title: 'Review Q4 budget forecast', due: 'Mon, May 6', done: false },
    { id: 't3', title: 'Add new fitness metrics to dashboard', due: 'Tue, May 7', done: false },
    { id: 't4', title: 'Draft release notes for version 2.0', due: 'Wed, May 8', done: false },
    { id: 't5', title: 'Import the November bank statement', due: 'Thu, May 9', done: false },
    { id: 't6', title: 'Reconnect Oura and run a first sync', due: 'Fri, May 10', done: false },
    { id: 't7', title: 'Tag last month’s expenses', due: 'Mon, May 13', done: false },
    { id: 't8', title: 'Submit design draft for Style Guide', due: '', done: true },
    { id: 't9', title: 'Review Q4 budget forecast', due: '', done: true },
    { id: 't10', title: 'Add new fitness metrics to dashboard', due: '', done: true },
  ]

  return {
    events: [...pinned, ...mobileRecent, ...events],
    sources,
    tasks,
    lastFullSync: new Date(now).toISOString(),
  }
}

/** Daily series for the requested range, derived from the same seeded model. */
export function buildSeries(range: RangeKey, now = Date.now()): DailyPoint[] {
  const raw = buildDaily(RANGE_DAYS[range], now)
  const target = RANGE_TARGETS[range]

  /**
   * Quietest days are cleared *before* scaling, otherwise the totals would be
   * redistributed over days that are about to be dropped and the per-range
   * figures would no longer match the accepted concept.
   */
  const quiet = new Set(
    raw
      .map((p, i) => ({ i, total: p.code + p.reading + p.fitness }))
      .sort((a, b) => a.total - b.total)
      .slice(0, Math.max(0, raw.length - target.active))
      .map((entry) => entry.i),
  )
  const kept = raw.map((p, i) =>
    quiet.has(i) ? { ...p, code: 0, reading: 0, fitness: 0 } : p,
  )

  const code = scaleToTotal(kept.map((p) => p.code), target.code)
  const reading = scaleToTotal(kept.map((p) => p.reading), target.reading)
  const fitness = scaleToTotal(kept.map((p) => p.fitness), target.fitness)

  return kept.map((p, i) => ({
    ...p,
    code: code[i]!,
    reading: reading[i]!,
    fitness: fitness[i]!,
  }))
}

export function eventsInRange(events: ActivityEvent[], range: RangeKey, now = Date.now()) {
  const from = now - RANGE_DAYS[range] * DAY
  return events.filter((e) => new Date(e.at).getTime() >= from)
}
