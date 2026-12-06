import { useState, type FormEvent } from 'react'
import { useHub } from '../lib/store'

type Tab = 'API' | 'CSV' | 'Manual'

const TABS: Tab[] = ['API', 'CSV', 'Manual']

const STATUS_LABEL: Record<string, string> = {
  connected: 'Connected',
  attention: 'Attention',
  disconnected: 'Disconnected',
}

export function Sources({ query }: { query: string }) {
  const { state, setSourceConnected, addSource, addManualEvent } = useHub()
  const [tab, setTab] = useState<Tab>('API')
  const [handle, setHandle] = useState('')
  const [notice, setNotice] = useState('')
  const needle = query.trim().toLowerCase()
  const sources = state.sources.filter((source) =>
    `${source.name} ${source.kind} ${STATUS_LABEL[source.status]}`.toLowerCase().includes(needle),
  )

  const fields = {
    API: { label: 'GitHub username', help: 'Enter your username to connect GitHub.', action: 'Connect GitHub' },
    CSV: { label: 'CSV source name', help: 'Name a CSV source to add it to your local demo.', action: 'Add CSV source' },
    Manual: { label: 'Activity title', help: 'Add an activity directly to your personal data hub.', action: 'Add entry' },
  }[tab]

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!handle.trim()) return
    if (tab === 'Manual') addManualEvent(handle)
    else if (tab === 'API') setSourceConnected('github', true)
    else addSource({ name: handle, kind: 'CSV', handle: '' })
    setNotice(tab === 'API' ? 'GitHub connected in this demo.' : tab === 'CSV' ? 'CSV source added.' : 'Activity added.')
    setHandle('')
  }

  return (
    <>
      <div className="page-head">
        <h1 className="page-title">Sources</h1>
        <p className="page-sub">Connect and manage the services that power your personal data hub.</p>
      </div>

      <section className="panel source-table-panel">
        <div className="table-wrap table-wrap-flush">
          <table className="table table-divided">
            <colgroup>
              <col style={{ width: '22%' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '18%' }} />
              <col style={{ width: '18%' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '14%' }} />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Type</th>
                <th scope="col">Status</th>
                <th scope="col">Last synced</th>
                <th scope="col">Records</th>
                <th scope="col" className="col-action" aria-label="Action" />
              </tr>
            </thead>
            <tbody>
              {sources.map((s) => (
                <tr key={s.id}>
                  <td className="cell-strong">{s.name}</td>
                  <td className="cell-muted">{s.kind}</td>
                  <td>{STATUS_LABEL[s.status]}</td>
                  <td>{s.lastSynced ?? 'Never'}</td>
                  <td>{s.records.toLocaleString('en-US')}</td>
                  <td className="col-action">
                    <button
                      className="link"
                      aria-label={`${s.status === 'connected' ? 'Disconnect' : 'Connect'} ${s.name}`}
                      onClick={() => {
                        setSourceConnected(s.id, s.status !== 'connected')
                        setNotice(`${s.name} ${s.status === 'connected' ? 'disconnected' : 'connected'} in this demo.`)
                      }}
                    >
                      {s.status === 'connected' ? 'Disconnect' : 'Connect'}
                    </button>
                  </td>
                </tr>
              ))}
              {sources.length === 0 && <tr><td colSpan={6}>No sources match your search.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">Connect a source</h2>
        </div>

        <div className="seg" role="tablist" aria-label="Source type">
          {TABS.map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              className={tab === t ? 'is-active' : ''}
              onClick={() => {
                setTab(t)
                setHandle('')
                setNotice('')
              }}
            >
              {t}
            </button>
          ))}
        </div>

        <form onSubmit={onSubmit}>
          <label className="form-label" htmlFor="source-handle">
            {fields.label}
          </label>
          <input
            id="source-handle"
            className="input"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            autoComplete="off"
            required
            maxLength={tab === 'API' ? 39 : 240}
          />
          <p className="form-help">{fields.help}</p>
          {notice && <p className="form-notice" role="status">{notice}</p>}
          <div className="form-actions">
            <button className="btn-primary" type="submit">
              {fields.action}
            </button>
          </div>
        </form>
      </section>
    </>
  )
}
