import { useMemo, useState } from 'react'
import { NAV_ITEMS, type ViewKey } from './components/nav'
import { Rail } from './components/Rail'
import { TopBar } from './components/TopBar'
import type { RangeKey } from './data/types'
import { Coding } from './features/Coding'
import { Finance } from './features/Finance'
import { Fitness } from './features/Fitness'
import { Overview } from './features/Overview'
import { Reading } from './features/Reading'
import { Sources } from './features/Sources'
import { Tasks } from './features/Tasks'
import { relativeTime } from './lib/format'
import { useIsCompact } from './lib/media'
import { useHub } from './lib/store'

const TAB_KEYS: ViewKey[] = ['overview', 'code', 'reading', 'fitness', 'tasks']

export function App() {
  const { state, syncing, syncAll } = useHub()
  const compact = useIsCompact()
  const [view, setView] = useState<ViewKey>('overview')
  const [range, setRange] = useState<RangeKey>('30d')
  const [query, setQuery] = useState('')

  const syncNote = useMemo(
    () => `Last synced ${relativeTime(state.lastFullSync)}`,
    [state.lastFullSync],
  )

  const tabs = useMemo(() => TAB_KEYS.map((k) => NAV_ITEMS.find((n) => n.key === k)!), [])

  return (
    <div className="app">
      <Rail active={view} onSelect={setView} />

      <div className="app-main">
        <TopBar
          range={range}
          onRange={setRange}
          query={query}
          onQuery={setQuery}
          onSync={syncAll}
          syncing={syncing}
          syncNote={syncNote}
          compact={compact}
          onOpenSources={() => setView('sources')}
        />

        <main className="view">
          <div className={`view-inner is-${view}`}>
            {view === 'overview' && (
              <Overview range={range} query={query} onOpenSources={() => setView('sources')} />
            )}
            {view === 'code' && <Coding range={range} query={query} />}
            {view === 'reading' && <Reading range={range} query={query} />}
            {view === 'fitness' && <Fitness range={range} query={query} />}
            {view === 'finance' && <Finance range={range} query={query} />}
            {view === 'tasks' && <Tasks query={query} />}
            {view === 'sources' && <Sources query={query} />}
          </div>
        </main>
      </div>

      <nav className="tabbar" aria-label="Primary">
        {tabs.map((item) => {
          const Icon = item.tabIcon
          const isActive = item.key === view
          const solid = isActive && item.tabSolid === true
          return (
            <button
              key={item.key}
              className={`tabbar-item${isActive ? ' is-active' : ''}`}
              onClick={() => setView(item.key)}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon
                size={26}
                strokeWidth={solid ? 2 : 1.6}
                fill={solid ? 'currentColor' : 'none'}
                aria-hidden
              />
              <span className="tabbar-label">{item.label}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}
