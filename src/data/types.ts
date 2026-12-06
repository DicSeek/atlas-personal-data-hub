export type Domain = 'code' | 'reading' | 'fitness' | 'finance' | 'tasks'

export type RangeKey = '7d' | '30d' | '90d'

export interface ActivityEvent {
  id: string
  domain: Domain
  source: string
  title: string
  detail?: string
  /** ISO timestamp */
  at: string
  /** Display string that overrides the derived relative time. */
  whenLabel?: string
  /** minutes, when the event is time-based (reading, workouts) */
  minutes?: number
  /** monetary amount, when the event is financial */
  amount?: number
}

export interface DailyPoint {
  date: string
  code: number
  reading: number
  fitness: number
  spend: number
}

export type SourceStatus = 'connected' | 'attention' | 'disconnected'

export interface DataSource {
  id: string
  name: string
  kind: 'API' | 'CSV' | 'Manual'
  status: SourceStatus
  lastSynced: string | null
  records: number
  note?: string
}

export interface Task {
  id: string
  title: string
  due: string
  done: boolean
}

export interface HubState {
  events: ActivityEvent[]
  sources: DataSource[]
  tasks: Task[]
  lastFullSync: string
}
