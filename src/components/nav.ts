import { Heart, Home, LayoutGrid, Search, type LucideIcon } from 'lucide-react'
import type { Domain } from '../data/types'
import type { NavGlyphName } from './NavIcons'

export type ViewKey = 'overview' | Domain | 'sources'

export interface NavItem {
  key: ViewKey
  label: string
  /** Rail glyph traced from the concept artwork. */
  glyph: NavGlyphName | 'mark'
  /** Render the brand mark instead of a line icon (Overview). */
  mark?: boolean
  /** Glyph used by the compact tab bar when it differs from the rail. */
  tabIcon: LucideIcon
  /** Fill the tab bar glyph while the item is active. */
  tabSolid?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { key: 'overview', label: 'Overview', glyph: 'mark', mark: true, tabIcon: Home, tabSolid: true },
  { key: 'code', label: 'Coding', glyph: 'coding', tabIcon: Home },
  { key: 'reading', label: 'Reading', glyph: 'reading', tabIcon: Search },
  { key: 'fitness', label: 'Fitness', glyph: 'fitness', tabIcon: Heart },
  { key: 'finance', label: 'Finance', glyph: 'finance', tabIcon: LayoutGrid },
  { key: 'tasks', label: 'Tasks', glyph: 'tasks', tabIcon: LayoutGrid },
]
