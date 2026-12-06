import { useMemo, useState } from 'react'
import { ActivityChart, type SeriesDef } from '../components/ActivityChart'
import { ActivityTable } from '../components/ActivityTable'
import { StatRow } from '../components/StatRow'
import { buildSeries, eventsInRange } from '../data/seed'
import { MOBILE_PROFILES, OVERVIEW_PROFILES } from '../data/chartProfiles'
import type { RangeKey } from '../data/types'
import { activeDays, DOMAIN_LABEL_LONG, relativeTime, sum } from '../lib/format'
import { useIsCompact } from '../lib/media'
import { useHub } from '../lib/store'

const SERIES: SeriesDef[] = [
  { key: 'code', label: 'Code', color: 'var(--series-code)', unit: '' },
  { key: 'reading', label: 'Reading', color: 'var(--series-reading)', unit: ' min' },
  { key: 'fitness', label: 'Fitness', color: 'var(--series-fitness)', unit: ' min' },
]

const COMPACT_SERIES: SeriesDef[] = [
  { key: 'code', label: 'Code', color: '#4289c8', unit: '' },
  { key: 'reading', label: 'Reading', color: '#eaae48', unit: ' min' },
  { key: 'fitness', label: 'Fitness', color: '#7ead79', unit: ' min' },
]

interface OverviewProps {
  range: RangeKey
  query: string
  onOpenSources: () => void
}

export function Overview({ range, query, onOpenSources }: OverviewProps) {
  const { state } = useHub()
  const compact = useIsCompact()
  const [hidden, setHidden] = useState<string[]>([])

  const points = useMemo(() => buildSeries(range), [range])

  const stats = useMemo(
    () => [
      { label: 'Commits', value: sum(points, 'code') },
      { label: 'Reading', value: sum(points, 'reading'), unit: 'min' },
      { label: 'Active days', value: activeDays(points) },
    ],
    [points],
  )

  const recent = useMemo(() => {
    const inRange = eventsInRange(state.events, range)
    const events = compact ? inRange.filter((e) => !e.id.startsWith('pin-')) : inRange
    return events
  }, [state.events, compact, range])

  const needle = query.trim().toLowerCase()
  const filteredRecent = recent.filter((event) =>
    `${event.title} ${event.source} ${DOMAIN_LABEL_LONG[event.domain]}`.toLowerCase().includes(needle),
  ).slice(0, compact ? 5 : 3)

  const toggle = (key: string) =>
    setHidden((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))

  return (
    <>
      <div className="page-head">
        <h1 className="page-title">Activity summary</h1>
      </div>

      <StatRow items={stats} />

      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">Activity across sources</h2>
        </div>
        <ActivityChart
          points={points}
          series={compact ? COMPACT_SERIES : SERIES}
          hidden={hidden}
          onToggle={toggle}
          compact={compact}
          height={compact ? 115 : 173}
          profiles={range === '30d' ? compact ? MOBILE_PROFILES : OVERVIEW_PROFILES : undefined}
        />
      </section>

      <div className="band">
        <section className="panel">
          <div className="panel-head panel-head-icon">
            <span className="list-icon" aria-hidden>
              <i />
              <i />
              <i />
            </span>
            <h2 className="panel-title">Recent activity</h2>
          </div>
          {compact ? (
            <ActivityList events={filteredRecent} />
          ) : (
            <ActivityTable events={filteredRecent} emptyLabel="No activity matches your search." />
          )}
        </section>

        <section className="panel is-compact-hidden">
          <div className="panel-head">
            <button className="panel-title-link" onClick={onOpenSources}>
              Sources
            </button>
          </div>
          <ul className="source-list">
            {state.sources.slice(0, 4).map((s) => (
              <li className="source-row" key={s.id}>
                <span className={`ring is-${s.status}`} aria-hidden />
                <span className="source-name">{s.name}</span>
                <span className="source-meta">
                  <span className={`dot is-${s.status}`} aria-hidden />
                  Last synced {s.lastSynced ?? 'Never'}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}

function ActivityList({ events }: { events: ReturnType<typeof useHub>['state']['events'] }) {
  return (
    <ul className="feed">
      {events.length === 0 && <li className="empty">No activity matches your search.</li>}
      {events.map((e) => (
        <li className="feed-row" key={e.id}>
          <span className="feed-domain">{DOMAIN_LABEL_LONG[e.domain]}</span>
          <span className="feed-title">{e.title}</span>
          <span className="feed-when">{e.whenLabel ?? relativeTime(e.at)}</span>
        </li>
      ))}
    </ul>
  )
}
