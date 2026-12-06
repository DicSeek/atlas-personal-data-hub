import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Search, User, X } from 'lucide-react'
import type { RangeKey } from '../data/types'

const RANGE_OPTIONS: Array<{ key: RangeKey; label: string }> = [
  { key: '7d', label: 'Last 7 days' },
  { key: '30d', label: 'Last 30 days' },
  { key: '90d', label: 'Last 90 days' },
]

interface TopBarProps {
  range: RangeKey
  onRange: (r: RangeKey) => void
  query: string
  onQuery: (q: string) => void
  onSync: () => void
  syncing: boolean
  syncNote: string
  /** Compact variant: brand mark, icon-only search, short sync label. */
  compact?: boolean
  onOpenSources: () => void
}

export function TopBar({
  range,
  onRange,
  query,
  onQuery,
  onSync,
  syncing,
  syncNote,
  compact = false,
  onOpenSources,
}: TopBarProps) {
  const [open, setOpen] = useState(false)
  const [focused, setFocused] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const rangeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('.range')) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        rangeRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const current = RANGE_OPTIONS.find((o) => o.key === range)!

  return (
    <header className={`topbar${searchOpen ? ' is-searching' : ''}`}>
      {compact && (
        <button className="topbar-brand" aria-label="Manage sources" onClick={onOpenSources}>
          <User size={20} strokeWidth={2.2} aria-hidden />
        </button>
      )}

      <div className={`field search${focused ? ' is-focused' : ''}${searchOpen ? ' is-open' : ''}`}>
        {compact ? (
          <button
            className="mobile-search-toggle"
            aria-label={searchOpen ? 'Close search' : 'Search activity'}
            aria-expanded={searchOpen}
            onClick={() => {
              setSearchOpen((value) => !value)
              if (!searchOpen) window.requestAnimationFrame(() => inputRef.current?.focus())
            }}
          >
            {searchOpen ? <X size={22} aria-hidden /> : <Search size={24} strokeWidth={1.7} aria-hidden />}
          </button>
        ) : <Search size={22} strokeWidth={1.7} aria-hidden />}
        <input
          ref={inputRef}
          type="search"
          value={query}
          placeholder="Search"
          aria-label="Search activity"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(e) => onQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setSearchOpen(false)
          }}
        />
        {query && (
          <button className="field-clear" onClick={() => onQuery('')} aria-label="Clear search">
            <X size={14} strokeWidth={1.8} />
          </button>
        )}
      </div>

      <div className="range">
        <button ref={rangeRef} className="field range-btn" onClick={() => setOpen((v) => !v)} aria-haspopup="listbox" aria-expanded={open}>
          {current.label}
          <ChevronDown size={18} strokeWidth={1.8} aria-hidden />
        </button>
        {open && (
          <ul className="range-menu" role="listbox" aria-label="Date range">
            {RANGE_OPTIONS.map((o) => (
              <li key={o.key}>
                <button
                  role="option"
                  aria-selected={o.key === range}
                  className={o.key === range ? 'is-selected' : ''}
                  onClick={() => {
                    onRange(o.key)
                    setOpen(false)
                  }}
                >
                  {o.label}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="topbar-right">
        <span className="sync-note" aria-live="polite">
          {syncNote}
        </span>

        <button className="btn-primary" onClick={onSync} disabled={syncing}>
          {syncing ? 'Syncing…' : compact ? 'Sync' : 'Sync now'}
        </button>
      </div>
    </header>
  )
}
