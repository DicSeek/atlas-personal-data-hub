import { formatInt } from '../lib/format'

export interface StatItem {
  label: string
  value: number
  unit?: string
}

export function StatRow({ items }: { items: StatItem[] }) {
  return (
    <div className="stats">
      {items.map((item) => (
        <div className="stat" key={item.label}>
          <div className="stat-value">
            {formatInt(item.value)}
            {item.unit && <span className="stat-unit">{item.unit}</span>}
          </div>
          <div className="stat-label">{item.label}</div>
        </div>
      ))}
    </div>
  )
}
