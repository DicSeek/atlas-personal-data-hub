import { useMemo, useState } from 'react'
import { ActivityChart, type SeriesDef } from '../components/ActivityChart'
import { StatRow } from '../components/StatRow'
import { buildSeries, eventsInRange } from '../data/seed'
import type { RangeKey } from '../data/types'
import { formatMoney, sum } from '../lib/format'
import { useHub } from '../lib/store'

const SERIES: SeriesDef[] = [
  { key: 'spend', label: 'Spend', color: 'var(--series-finance)', unit: '' },
]

export function Finance({ range, query }: { range: RangeKey; query: string }) {
  const { state } = useHub()
  const [hidden, setHidden] = useState<string[]>([])
  const points = useMemo(() => buildSeries(range), [range])
  const events = useMemo(() => eventsInRange(state.events, range).filter((e) => e.domain === 'finance'), [state.events, range])
  const needle = query.trim().toLowerCase()
  const rows = events.filter((e) => `${e.title} ${e.source}`.toLowerCase().includes(needle)).slice(0, 8)
  const total = sum(points, 'spend')
  const biggest = useMemo(
    () => events.reduce((max, e) => Math.max(max, e.amount ?? 0), 0),
    [events],
  )

  return (
    <>
      <div className="page-head">
        <h1 className="page-title">Finance</h1>
        <p className="page-sub">Transactions imported from your bank CSV statements.</p>
      </div>

      <StatRow
        items={[
          { label: 'Spend', value: Math.round(total), unit: 'USD' },
          { label: 'Transactions', value: events.length },
          { label: 'Largest', value: Math.round(biggest), unit: 'USD' },
        ]}
      />

      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">Spend per day</h2>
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
          <h2 className="panel-title">Recent transactions</h2>
        </div>
        <div className="table-wrap">
          <table className="table">
            <colgroup>
              <col style={{ width: '24%' }} />
              <col style={{ width: '46%' }} />
              <col className="col-gap" />
              <col style={{ width: '18%' }} />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">Source</th>
                <th scope="col">Title</th>
                <th scope="col" className="col-gap" aria-hidden />
                <th scope="col" className="col-num">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id}>
                  <td className="cell-muted">{e.source}</td>
                  <td>{e.title}</td>
                  <td className="col-gap" aria-hidden />
                  <td className="col-num cell-muted">{formatMoney(e.amount ?? 0)}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={4}>No transactions match this range or search.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
