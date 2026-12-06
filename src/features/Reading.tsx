import { useMemo, useState } from 'react'
import { ActivityChart, type SeriesDef } from '../components/ActivityChart'
import { ActivityTable } from '../components/ActivityTable'
import { StatRow } from '../components/StatRow'
import { buildSeries, eventsInRange } from '../data/seed'
import type { RangeKey } from '../data/types'
import { daysWith, sum } from '../lib/format'
import { useHub } from '../lib/store'

const SERIES: SeriesDef[] = [
  { key: 'reading', label: 'Reading', color: 'var(--series-reading)', unit: ' min' },
]

export function Reading({ range, query }: { range: RangeKey; query: string }) {
  const { state } = useHub()
  const [hidden, setHidden] = useState<string[]>([])
  const points = useMemo(() => buildSeries(range), [range])
  const events = useMemo(() => eventsInRange(state.events, range).filter((e) => e.domain === 'reading'), [state.events, range])

  return (
    <>
      <div className="page-head">
        <h1 className="page-title">Reading</h1>
        <p className="page-sub">Highlights and reading time imported from Readwise.</p>
      </div>

      <StatRow
        items={[
          { label: 'Reading', value: sum(points, 'reading'), unit: 'min' },
          { label: 'Active days', value: daysWith(points, 'reading') },
          { label: 'Sessions', value: events.length },
        ]}
      />

      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">Minutes per day</h2>
        </div>
        <ActivityChart
          points={points}
          series={SERIES}
          hidden={hidden}
          onToggle={(k) => setHidden((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]))}
        />
      </section>

      <section className="panel">
        <div className="panel-head panel-head-icon">
          <span className="list-icon" aria-hidden>
            <i />
            <i />
            <i />
          </span>
          <h2 className="panel-title">Recent reading</h2>
        </div>
        <ActivityTable events={query ? events : events.slice(0, 8)} query={query} emptyLabel="No reading matches this range or search." />
      </section>
    </>
  )
}
