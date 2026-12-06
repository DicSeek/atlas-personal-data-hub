import { useMemo, useState } from 'react'
import { ActivityChart, type SeriesDef } from '../components/ActivityChart'
import { ActivityTable } from '../components/ActivityTable'
import { StatRow } from '../components/StatRow'
import { buildSeries, eventsInRange } from '../data/seed'
import type { RangeKey } from '../data/types'
import { daysWith, sum } from '../lib/format'
import { useHub } from '../lib/store'

const SERIES: SeriesDef[] = [
  { key: 'code', label: 'Commits', color: 'var(--series-code)', unit: '' },
]

export function Coding({ range, query }: { range: RangeKey; query: string }) {
  const { state } = useHub()
  const [hidden, setHidden] = useState<string[]>([])
  const points = useMemo(() => buildSeries(range), [range])
  const events = useMemo(() => eventsInRange(state.events, range).filter((e) => e.domain === 'code'), [state.events, range])

  return (
    <>
      <div className="page-head">
        <h1 className="page-title">Coding</h1>
        <p className="page-sub">Commits and pull requests pulled from your connected repositories.</p>
      </div>

      <StatRow
        items={[
          { label: 'Commits', value: sum(points, 'code') },
          { label: 'Active days', value: daysWith(points, 'code') },
          { label: 'Records', value: events.length },
        ]}
      />

      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">Commits per day</h2>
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
          <h2 className="panel-title">Recent commits</h2>
        </div>
        <ActivityTable events={query ? events : events.slice(0, 8)} query={query} emptyLabel="No commits match this range or search." />
      </section>
    </>
  )
}
