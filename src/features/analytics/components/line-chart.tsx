"use client"

import { useEffect, useId, useRef, useState } from "react"

type Point = { day: string; value: number }

const HEIGHT = 200
const PAD = { top: 16, right: 44, bottom: 28, left: 40 }
const INK = "#111111"
const GRID = "#e7e9e2"
const MUTED = "#6b7066"

const dayFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })
const longFmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })
const asDate = (d: string) => new Date(`${d}T00:00:00Z`)
const num = (n: number) => n.toLocaleString("en-PK")

/** Round axis steps (1, 2, 2.5, 5 × 10^k; whole numbers only) with at most 5 intervals. */
function niceScale(value: number): { max: number; ticks: number[] } {
  const target = Math.max(value, 4)
  let step = 1
  outer: for (let pow = 1; pow <= 1e9; pow *= 10) {
    for (const m of [1, 2, 2.5, 5]) {
      const s = m * pow
      if (!Number.isInteger(s)) continue
      if (Math.ceil(target / s) <= 5) {
        step = s
        break outer
      }
    }
  }
  const intervals = Math.max(2, Math.ceil(target / step))
  return { max: intervals * step, ticks: Array.from({ length: intervals + 1 }, (_, i) => i * step) }
}

/**
 * Single-series daily line chart. The title (outside) names the series, so there is
 * no legend box. Crosshair snaps to the nearest day; arrow keys move it when focused.
 */
export function LineChart({ points, label, unit }: { points: Point[]; label: string; unit: string }) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [active, setActive] = useState<number | null>(null)
  const titleId = useId()

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry!.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const { max, ticks } = niceScale(Math.max(0, ...points.map((p) => p.value)))
  const innerW = Math.max(0, width - PAD.left - PAD.right)
  const innerH = HEIGHT - PAD.top - PAD.bottom
  const x = (i: number) => PAD.left + (points.length <= 1 ? innerW / 2 : (i / (points.length - 1)) * innerW)
  const y = (v: number) => PAD.top + innerH - (v / max) * innerH

  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join("")
  const area = points.length ? `${line}L${x(points.length - 1).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z` : ""
  const last = points.length - 1
  const xLabels = points.length > 2 ? [0, Math.floor(last / 2), last] : points.map((_, i) => i)

  function nearest(clientX: number) {
    const rect = wrapRef.current!.getBoundingClientRect()
    const rel = clientX - rect.left - PAD.left
    const i = Math.round((rel / Math.max(1, innerW)) * last)
    return Math.min(last, Math.max(0, i))
  }

  const total = points.reduce((s, p) => s + p.value, 0)
  const summary = `${label}: ${num(total)} ${unit} over ${points.length} days${
    points.length ? `, ${num(points[last]!.value)} on the last day` : ""
  }.`

  const a = active !== null ? points[active] : null

  return (
    <div ref={wrapRef} className="relative w-full select-none">
      {width > 0 ? (
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-labelledby={titleId}
          tabIndex={0}
          className="block touch-pan-y rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onPointerMove={(e) => setActive(nearest(e.clientX))}
          onPointerDown={(e) => setActive(nearest(e.clientX))}
          onPointerLeave={() => setActive(null)}
          onBlur={() => setActive(null)}
          onFocus={() => setActive(last)}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") setActive((i) => Math.max(0, (i ?? last) - 1))
            else if (e.key === "ArrowRight") setActive((i) => Math.min(last, (i ?? last) + 1))
            else if (e.key === "Home") setActive(0)
            else if (e.key === "End") setActive(last)
            else return
            e.preventDefault()
          }}
        >
          <title id={titleId}>{summary}</title>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={PAD.left + innerW} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} />
              <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill={MUTED}>
                {t >= 10000 ? `${Math.round(t / 1000)}K` : num(Math.round(t))}
              </text>
            </g>
          ))}
          {xLabels.map((i) => (
            <text
              key={i}
              x={x(i)}
              y={HEIGHT - 8}
              textAnchor={i === 0 ? "start" : i === last ? "end" : "middle"}
              fontSize={11}
              fill={MUTED}
            >
              {dayFmt.format(asDate(points[i]!.day))}
            </text>
          ))}
          <path d={area} fill={INK} fillOpacity={0.08} />
          <path d={line} fill="none" stroke={INK} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {points.length ? (
            <>
              <circle cx={x(last)} cy={y(points[last]!.value)} r={6} fill="#ffffff" />
              <circle cx={x(last)} cy={y(points[last]!.value)} r={4} fill={INK} />
              <text x={x(last) + 8} y={y(points[last]!.value)} dy="0.32em" fontSize={12} fontWeight={600} fill={INK}>
                {num(points[last]!.value)}
              </text>
            </>
          ) : null}
          {a && active !== null ? (
            <g pointerEvents="none">
              <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={PAD.top + innerH} stroke={MUTED} strokeWidth={1} />
              <circle cx={x(active)} cy={y(a.value)} r={6} fill="#ffffff" />
              <circle cx={x(active)} cy={y(a.value)} r={4} fill={INK} />
            </g>
          ) : null}
        </svg>
      ) : (
        <div style={{ height: HEIGHT }} />
      )}
      {a && active !== null ? (
        <div
          role="status"
          className="pointer-events-none absolute top-0 z-10 min-w-28 rounded-lg border bg-white px-3 py-2 text-sm shadow-md"
          style={{
            left: Math.min(Math.max(0, x(active) - 56), Math.max(0, width - 128)),
          }}
        >
          <p className="font-heading text-base font-bold">{num(a.value)}</p>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="inline-block h-0.5 w-3 rounded bg-brand-black" aria-hidden />
            {unit} · {longFmt.format(asDate(a.day))}
          </p>
        </div>
      ) : null}
      <p className="sr-only">{summary} Use the data table below for every day.</p>
    </div>
  )
}
