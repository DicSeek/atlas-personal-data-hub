import type { DailyPoint, Domain } from '../data/types'

export const DOMAIN_LABEL: Record<Domain, string> = {
  code: 'Code',
  reading: 'Read',
  fitness: 'Workout',
  finance: 'Spend',
  tasks: 'Task',
}

export const DOMAIN_LABEL_LONG: Record<Domain, string> = {
  code: 'Coding',
  reading: 'Reading',
  fitness: 'Fitness',
  finance: 'Finance',
  tasks: 'Tasks',
}

export function formatInt(n: number) {
  return n.toLocaleString('en-US')
}

export function formatMinutes(n: number) {
  return `${formatInt(Math.round(n))} min`
}

export function formatMoney(n: number) {
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function relativeTime(iso: string, now = Date.now()) {
  const diff = now - new Date(iso).getTime()
  const min = Math.floor(diff / 60000)
  if (min < 1) return 'Just now'
  if (min < 60) return `${min}m ago`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr}h ago`
  const day = Math.floor(hr / 24)
  if (day === 1) return 'Yesterday'
  if (day < 7) return `${day}d ago`
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function shortDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function sum(points: DailyPoint[], key: keyof DailyPoint) {
  return points.reduce((acc, p) => acc + (p[key] as number), 0)
}

export function activeDays(points: DailyPoint[]) {
  return points.filter((p) => p.code + p.reading + p.fitness > 0).length
}

export function daysWith(points: DailyPoint[], key: keyof DailyPoint) {
  return points.filter((p) => (p[key] as number) > 0).length
}

/** Catmull-Rom style smoothing for the chart path. */
export function smoothPath(coords: Array<{ x: number; y: number }>) {
  if (coords.length === 0) return ''
  if (coords.length === 1) return `M ${coords[0]!.x} ${coords[0]!.y}`
  let d = `M ${coords[0]!.x.toFixed(2)} ${coords[0]!.y.toFixed(2)}`
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[Math.max(0, i - 1)]!
    const p1 = coords[i]!
    const p2 = coords[i + 1]!
    const p3 = coords[Math.min(coords.length - 1, i + 2)]!
    const tension = 6
    const c1x = p1.x + (p2.x - p0.x) / tension
    const c1y = p1.y + (p2.y - p0.y) / tension
    const c2x = p2.x - (p3.x - p1.x) / tension
    const c2y = p2.y - (p3.y - p1.y) / tension
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`
  }
  return d
}
