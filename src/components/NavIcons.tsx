import type { SVGProps } from 'react'

export type NavGlyphName = 'coding' | 'reading' | 'fitness' | 'finance' | 'tasks'

interface NavGlyphProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: NavGlyphName
  /** Rendered box size in CSS pixels. */
  size?: number
  strokeWidth?: number
}

/**
 * Line glyphs traced from design/concept-overview.png. Every glyph is drawn on
 * a 48x48 grid with a 2px stroke so the rail matches the concept's weight.
 */
export function NavGlyph({ name, size = 48, strokeWidth = 2, ...rest }: NavGlyphProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {name === 'coding' && (
        <>
          <rect x="6" y="9" width="36" height="26" rx="3.5" />
          <path d="M6 39h36" />
          <path d="M14 39l-4 5" />
          <path d="M34 39l4 5" />
        </>
      )}
      {name === 'reading' && (
        <>
          <circle cx="24" cy="15" r="8.5" />
          <path d="M7 41c0-9 7.6-14.5 17-14.5S41 32 41 41" />
        </>
      )}
      {name === 'fitness' && (
        <>
          <path d="M13 8v32" />
          <path d="M13 10l24 13.5L13 37" />
          <path d="M40 9l2 3" />
          <path d="M43 19l3 2" />
          <path d="M41 30l2 3" />
        </>
      )}
      {name === 'finance' && (
        <>
          <circle cx="24" cy="24" r="6.5" />
          <path d="M21 4.5h6l1.2 5.1 4.4 1.9 4.2-3 4.2 4.2-3 4.2 1.9 4.4 5.1 1.2v6l-5.1 1.2-1.9 4.4 3 4.2-4.2 4.2-4.2-3-4.4 1.9-1.2 5.1h-6l-1.2-5.1-4.4-1.9-4.2 3-4.2-4.2 3-4.2-1.9-4.4-5.1-1.2v-6l5.1-1.2 1.9-4.4-3-4.2 4.2-4.2 4.2 3 4.4-1.9z" />
        </>
      )}
      {name === 'tasks' && (
        <>
          <rect x="7" y="8" width="30" height="30" rx="4" />
          <path d="M25 38h8.5" />
          <path d="M40.5 24.5L30 35" />
          <path d="M38 22.5l3 3" />
        </>
      )}
    </svg>
  )
}
