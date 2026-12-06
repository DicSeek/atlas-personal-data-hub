import { NAV_ITEMS, type ViewKey } from './nav'
import { NavGlyph, type NavGlyphName } from './NavIcons'

interface RailProps {
  active: ViewKey
  onSelect: (view: ViewKey) => void
}

export function Rail({ active, onSelect }: RailProps) {
  return (
    <nav className="rail" aria-label="Primary">
      <ul className="rail-list">
        {NAV_ITEMS.map((item) => {
          const isActive = item.key === active
          return (
            <li key={item.key}>
              <button
                className={`rail-item${isActive ? ' is-active' : ''}`}
                onClick={() => onSelect(item.key)}
                aria-current={isActive ? 'page' : undefined}
              >
                {item.glyph === 'mark' ? (
                  <span className="rail-mark" aria-hidden />
                ) : (
                  <NavGlyph name={item.glyph as NavGlyphName} size={38} strokeWidth={1.7} />
                )}
                <span className="rail-label">{item.label}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
