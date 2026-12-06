import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { buildSeed } from '../data/seed'
import type { ActivityEvent, DataSource, HubState, Task } from '../data/types'

const KEY = 'atlas.hub.v1'

function load(): HubState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as HubState
      if (
        parsed &&
        Array.isArray(parsed.events) &&
        Array.isArray(parsed.sources) &&
        Array.isArray(parsed.tasks)
      ) {
        return parsed
      }
    }
  } catch {
    /* corrupted or unavailable storage: fall back to seed */
  }
  return buildSeed()
}

export type SourceKind = DataSource['kind']

interface HubApi {
  state: HubState
  syncing: boolean
  syncAll: () => void
  addTask: (title: string) => void
  toggleTask: (id: string) => void
  removeTask: (id: string) => void
  setSourceConnected: (id: string, connected: boolean) => void
  addSource: (input: { name: string; kind: SourceKind; handle: string }) => void
  addManualEvent: (title: string) => void
  resetDemo: () => void
}

const HubContext = createContext<HubApi | null>(null)

const SYNC_TEMPLATES: Array<Omit<ActivityEvent, 'id' | 'at'>> = [
  { domain: 'code', source: 'GitHub', title: 'Sync: tighten chart scale logic', detail: 'commit' },
  { domain: 'reading', source: 'Readwise', title: 'Sync: The Timeless Way of Building', detail: '34 min', minutes: 34 },
  { domain: 'fitness', source: 'Strava', title: 'Sync: Evening ride', detail: '46 min', minutes: 46 },
  { domain: 'finance', source: 'Bank CSV', title: 'Sync: Groceries', detail: '$42.80', amount: 42.8 },
]

export function HubProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<HubState>(load)
  const [syncing, setSyncing] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const syncCount = useRef(0)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* storage full or blocked: keep working in memory */
    }
  }, [state])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const syncAll = useCallback(() => {
    if (syncing) return
    setSyncing(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      const now = Date.now()
      const template = SYNC_TEMPLATES[syncCount.current % SYNC_TEMPLATES.length]!
      syncCount.current += 1
      setState((prev) => ({
        ...prev,
        lastFullSync: new Date(now).toISOString(),
        events: [{ ...template, id: `sync-${now}`, at: new Date(now).toISOString() }, ...prev.events],
        sources: prev.sources.map((s) =>
          s.status === 'disconnected'
            ? s
            : { ...s, status: 'connected', lastSynced: 'Just now', records: s.records + 1, note: undefined },
        ),
      }))
      setSyncing(false)
    }, 900)
  }, [syncing])

  const addTask = useCallback((title: string) => {
    const clean = title.trim()
    if (!clean) return
    const task: Task = { id: `t-${Date.now()}`, title: clean, due: 'No date', done: false }
    setState((prev) => ({ ...prev, tasks: [task, ...prev.tasks] }))
  }, [])

  const toggleTask = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    }))
  }, [])

  const removeTask = useCallback((id: string) => {
    setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }))
  }, [])

  const setSourceConnected = useCallback((id: string, connected: boolean) => {
    setState((prev) => ({
      ...prev,
      sources: prev.sources.map((s) =>
        s.id === id
          ? {
              ...s,
              status: connected ? 'connected' : 'disconnected',
              lastSynced: connected ? 'Just now' : null,
              note: undefined,
            }
          : s,
      ),
    }))
  }, [])

  const addSource = useCallback((input: { name: string; kind: SourceKind; handle: string }) => {
    const clean = input.name.trim()
    if (!clean) return
    const source: DataSource = {
      id: `s-${Date.now()}`,
      name: clean,
      kind: input.kind,
      status: 'connected',
      lastSynced: 'Just now',
      records: 1,
      note: input.handle.trim() ? `Account: ${input.handle.trim()}` : undefined,
    }
    setState((prev) => ({ ...prev, sources: [...prev.sources, source] }))
  }, [])

  const addManualEvent = useCallback((title: string) => {
    const clean = title.trim()
    if (!clean) return
    const event: ActivityEvent = {
      id: `m-${Date.now()}`,
      domain: 'tasks',
      source: 'Manual',
      title: clean,
      detail: 'manual entry',
      at: new Date().toISOString(),
    }
    setState((prev) => ({ ...prev, events: [event, ...prev.events] }))
  }, [])

  const resetDemo = useCallback(() => {
    const fresh = buildSeed()
    setState(fresh)
  }, [])

  const api = useMemo<HubApi>(
    () => ({ state, syncing, syncAll, addTask, toggleTask, removeTask, setSourceConnected, addSource, addManualEvent, resetDemo }),
    [state, syncing, syncAll, addTask, toggleTask, removeTask, setSourceConnected, addSource, addManualEvent, resetDemo],
  )

  return <HubContext.Provider value={api}>{children}</HubContext.Provider>
}

export function useHub() {
  const ctx = useContext(HubContext)
  if (!ctx) throw new Error('useHub must be used inside HubProvider')
  return ctx
}
