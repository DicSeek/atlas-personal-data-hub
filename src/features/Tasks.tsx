import { useMemo, useState } from 'react'
import { Check } from 'lucide-react'
import { useHub } from '../lib/store'

type Filter = 'All' | 'Open' | 'Done'

const FILTERS: Filter[] = ['All', 'Open', 'Done']

export function Tasks({ query }: { query: string }) {
  const { state, addTask, toggleTask } = useHub()
  const [draft, setDraft] = useState('')
  const [focused, setFocused] = useState(false)
  const [filter, setFilter] = useState<Filter>('All')

  const open = useMemo(() => state.tasks.filter((t) => !t.done), [state.tasks])
  const done = useMemo(() => state.tasks.filter((t) => t.done), [state.tasks])
  const needle = query.trim().toLowerCase()
  const matchingOpen = open.filter((task) => task.title.toLowerCase().includes(needle))
  const matchingDone = done.filter((task) => task.title.toLowerCase().includes(needle))

  const submit = () => {
    if (!draft.trim()) return
    addTask(draft)
    setDraft('')
  }

  const showOpen = filter !== 'Done'
  const showDone = filter !== 'Open'

  return (
    <>
      <div className="page-head page-head-tight">
        <h1 className="page-title page-title-xl">Tasks</h1>
        <p className="task-count">
          {open.length} open · {done.length} done
        </p>
      </div>

      <form
        className={`task-add${focused ? ' is-focused' : ''}`}
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <input
          value={draft}
          placeholder="Add a task"
          aria-label="Add a task"
          autoFocus
          maxLength={240}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button className="btn-pill" type="submit">
          Add
        </button>
      </form>

      {showOpen && (
        <>
          <h2 className="section-title">Open tasks</h2>
          <ul className="task-list is-open" aria-label="Open tasks" tabIndex={0}>
            {matchingOpen.map((t) => (
              <li className="task-row" key={t.id}>
                <button
                  className="check"
                  onClick={() => toggleTask(t.id)}
                  aria-label={`Mark "${t.title}" done`}
                  aria-pressed={false}
                />
                <span className="task-title">{t.title}</span>
                {t.due && <span className="task-due">{t.due}</span>}
              </li>
            ))}
            {matchingOpen.length === 0 && <li className="empty">{needle ? 'No open tasks match your search.' : 'Nothing open.'}</li>}
          </ul>
        </>
      )}

      {showDone && (
        <>
          <h2 className="section-title">Done</h2>
          <ul className="task-list" aria-label="Completed tasks">
            {matchingDone.map((t) => (
              <li className="task-row is-done" key={t.id}>
                <button
                  className="check is-done"
                  onClick={() => toggleTask(t.id)}
                  aria-label={`Mark "${t.title}" open`}
                  aria-pressed
                >
                  <Check size={17} strokeWidth={2.4} aria-hidden />
                </button>
                <span className="task-title">{t.title}</span>
                {t.due && <span className="task-due">{t.due}</span>}
              </li>
            ))}
            {matchingDone.length === 0 && <li className="empty">{needle ? 'No completed tasks match your search.' : 'Nothing done yet.'}</li>}
          </ul>
        </>
      )}

      <div className="filter" role="group" aria-label="Task filter">
        {FILTERS.map((f, i) => (
          <span className="filter-item" key={f}>
            {i > 0 && <span className="sep">·</span>}
            <button className={filter === f ? 'is-active' : ''} aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {f}
            </button>
          </span>
        ))}
      </div>
    </>
  )
}
