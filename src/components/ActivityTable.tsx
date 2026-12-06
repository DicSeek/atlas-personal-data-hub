import type { ActivityEvent } from '../data/types'
import { DOMAIN_LABEL, relativeTime } from '../lib/format'

interface ActivityTableProps {
  events: ActivityEvent[]
  /** Search text used to filter the rows. */
  query?: string
  emptyLabel?: string
}

export function ActivityTable({ events, query = '', emptyLabel = 'No activity yet.' }: ActivityTableProps) {
  const needle = query.trim().toLowerCase()
  const rows = needle
    ? events.filter(
        (e) =>
          e.title.toLowerCase().includes(needle) ||
          e.source.toLowerCase().includes(needle) ||
          DOMAIN_LABEL[e.domain].toLowerCase().includes(needle),
      )
    : events

  if (rows.length === 0) {
    return <p className="empty">{emptyLabel}</p>
  }

  return (
    <div className="table-wrap">
      <table className="table table-divided">
        <colgroup>
          <col style={{ width: '175px' }} />
          <col style={{ width: '312px' }} />
          <col className="col-gap" />
          <col style={{ width: '159px' }} />
        </colgroup>
        <thead>
          <tr>
            <th scope="col"><span className="cell-text">Source</span></th>
            <th scope="col"><span className="cell-text">Title</span></th>
            <th scope="col" className="col-gap" aria-hidden />
            <th scope="col" className="col-when">
              <span className="cell-text">When</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((e) => (
            <tr key={e.id}>
              <td className="cell-muted"><span className="cell-text">{DOMAIN_LABEL[e.domain]}</span></td>
              <td title={e.title}><span className="cell-text">{e.title}</span></td>
              <td className="col-gap" aria-hidden />
              <td className="col-when cell-muted"><span className="cell-text">{e.whenLabel ?? relativeTime(e.at)}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
