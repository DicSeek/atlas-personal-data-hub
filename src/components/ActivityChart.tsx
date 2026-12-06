import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import type { ChartProfile } from '../data/chartProfiles'
import type { DailyPoint } from '../data/types'
import { formatInt, shortDate, smoothPath } from '../lib/format'

export interface SeriesDef {
  key: 'code' | 'reading' | 'fitness' | 'spend'
  label: string
  color: string
  unit: string
}

interface ActivityChartProps {
  points: DailyPoint[]
  series: SeriesDef[]
  height?: number
  /** Hide a series to support the legend toggle. */
  hidden?: string[]
  onToggle?: (key: string) => void
  /** Compact variant used by the mobile layout: dot legend, no axis, solid grid. */
  compact?: boolean
  profiles?: Partial<Record<SeriesDef['key'], ChartProfile>>
}

/** Vertical plot inset, in CSS px, shared by every chart variant. */
const PLOT_TOP = 1
const PLOT_BOTTOM = 1

export function ActivityChart({
  points,
  series,
  height = 173,
  hidden = [],
  onToggle,
  compact = false,
  profiles,
}: ActivityChartProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState<number | null>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const gradientId = useId().replace(/:/g, '')
  const H = size.height || height

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const measure = () => setSize((previous) => {
      const next = { width: el.clientWidth, height: el.clientHeight }
      return previous.width === next.width && previous.height === next.height ? previous : next
    })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  /** SVG user units map 1:1 to CSS px so strokes and dashes stay crisp. */
  const W = size.width > 0 ? size.width : 1000
  const innerW = W
  const innerH = H - PLOT_TOP - PLOT_BOTTOM

  const visible = series.filter((s) => !hidden.includes(s.key))
  const max = Math.max(1, ...points.flatMap((p) => series.map((s) => p[s.key])))

  const xAt = (i: number) =>
    points.length <= 1 ? innerW / 2 : (i / (points.length - 1)) * innerW
  const yAt = (v: number) => PLOT_TOP + innerH - (v / max) * innerH
  const baseline = PLOT_TOP + innerH

  const lines = visible.map((s) => {
    const profile = profiles?.[s.key]
    const coords = profile
      ? profile.values.map((value, i) => ({
          x: (profile.start + (i / (profile.values.length - 1)) * (profile.end - profile.start)) * W,
          y: baseline - value * innerH,
        }))
      : points.map((p, i) => ({ x: xAt(i), y: yAt(p[s.key]) }))
    if (coords.length === 0) return null
    const line = smoothPath(coords)
    const area = `${line} L ${coords[coords.length - 1]!.x.toFixed(2)} ${baseline.toFixed(2)} L ${coords[0]!.x.toFixed(2)} ${baseline.toFixed(2)} Z`
    return { s, line, area, coords }
  }).filter((line) => line !== null)

  const active = hover !== null ? points[hover] : undefined

  function onMove(e: PointerEvent<HTMLDivElement>) {
    const rect = wrapRef.current?.getBoundingClientRect()
    if (!rect || points.length === 0) return
    const ratio = (e.clientX - rect.left) / rect.width
    const i = Math.round(ratio * (points.length - 1))
    setHover(Math.min(points.length - 1, Math.max(0, i)))
  }

  const gridYs = compact
    ? [PLOT_TOP, H * 0.25, H * 0.5, H * 0.75, baseline]
    : [16, 55, 94, 134, 172].map((y) => (y / 172) * baseline)

  const ticks = useMemo(() => {
    return Array.from({ length: 11 }, (_,i) => (i / 10) * (points.length - 1))
  }, [points])

  return (
    <div className={`chart${compact ? ' is-compact' : ''}`} style={{ '--chart-height': `${height}px` } as CSSProperties}>
      <div className="chart-legend" role="group" aria-label="Chart series">
        {series.map((s) => {
          const off = hidden.includes(s.key)
          return (
            <button
              key={s.key}
              type="button"
              className={`legend-item${off ? ' is-off' : ''}`}
              onClick={() => onToggle?.(s.key)}
              aria-pressed={!off}
            >
              <span className="legend-swatch" style={{ background: s.color }} />
              {s.label}
            </button>
          )
        })}
      </div>

      <div
        className="chart-canvas"
        ref={wrapRef}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        onPointerCancel={() => setHover(null)}
      >
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Activity trends across sources over time; daily values on hover">
          {compact && <defs>
            {series.map((s) => <linearGradient key={s.key} id={`${gradientId}-${s.key}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity="0.38" />
              <stop offset="100%" stopColor={s.color} stopOpacity="0.03" />
            </linearGradient>)}
          </defs>}
          {gridYs.map((y) => (
            <line key={y} className={`chart-grid${y === baseline ? ' is-baseline' : ''}`} x1={0} x2={W} y1={y} y2={y} />
          ))}

          {compact &&
            ticks.map((i) => (
              <line
                key={`v-${i}`}
                className="chart-grid is-vertical"
                x1={xAt(i)}
                x2={xAt(i)}
                y1={PLOT_TOP}
                y2={baseline}
              />
            ))}

          {lines.map(({ s, area, line }) => (
            <g key={s.key}>
              <path d={area} className={`chart-area is-${s.key}`} style={compact ? { fill: `url(#${gradientId}-${s.key})` } : undefined} />
              <path d={line} fill="none" stroke={s.color} strokeWidth={compact ? 2 : 3} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          ))}

          {hover !== null && (
            <line
              className="chart-cursor"
              x1={xAt(hover)}
              x2={xAt(hover)}
              y1={PLOT_TOP}
              y2={baseline}
            />
          )}
        </svg>

        {hover !== null && active && (
          <div
            className="chart-tip"
            style={{ left: `${Math.max(80, Math.min(W - 80, xAt(hover)))}px` }}
            role="status"
          >
            <div className="chart-tip-date">{shortDate(active.date)}</div>
            {visible.map((s) => (
              <div key={s.key} className="chart-tip-row">
                <span className="legend-swatch" style={{ background: s.color }} />
                <span className="chart-tip-label">{s.label}</span>
                <span className="chart-tip-val">
                  {formatInt(active[s.key])}
                  {s.unit}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  )
}
