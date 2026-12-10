/**
 * Dependency-free inline SVG builders for problem figures (GeneratedProblem.figureSvg).
 *
 * - Every builder returns a complete <svg> string with role="img" and an aria-label.
 * - Lines and text use currentColor so figures match the surrounding text (and print black).
 * - Shaded regions use the --figure-fill token from src/index.css.
 * - Invalid input throws RangeError so template bugs surface in tests.
 * - No <title> element on purpose: browsers show it as a hover tooltip, which could give answers away.
 *   Pass `ariaLabel` to override the default description when it would reveal the answer.
 */

const FILL = 'fill:var(--figure-fill,#93c5fd)'
const FONT = 'font-family="system-ui, sans-serif"'

export function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/** Round coordinates so output stays short and deterministic. */
function r(n: number): number {
  return Math.round(n * 100) / 100
}

function svg(width: number, height: number, ariaLabel: string, body: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" ` +
    `role="img" aria-label="${escapeXml(ariaLabel)}">${body}</svg>`
  )
}

function text(x: number, y: number, content: string, opts: { size?: number; anchor?: 'start' | 'middle' | 'end'; weight?: string } = {}): string {
  const { size = 14, anchor = 'middle', weight } = opts
  const w = weight ? ` font-weight="${weight}"` : ''
  return `<text x="${r(x)}" y="${r(y)}" font-size="${size}" text-anchor="${anchor}" fill="currentColor" ${FONT}${w}>${escapeXml(content)}</text>`
}

function line(x1: number, y1: number, x2: number, y2: number, width = 2): string {
  return `<line x1="${r(x1)}" y1="${r(y1)}" x2="${r(x2)}" y2="${r(y2)}" stroke="currentColor" stroke-width="${width}" stroke-linecap="round"/>`
}

function assert(cond: boolean, msg: string): asserts cond {
  if (!cond) throw new RangeError(msg)
}

function isPosInt(n: number): boolean {
  return Number.isInteger(n) && n > 0
}

// ---------------------------------------------------------------------------
// Fraction bar
// ---------------------------------------------------------------------------

export interface FractionBarOptions {
  /** Number of equal parts (denominator). */
  parts: number
  /** Number of shaded parts, 0..parts. */
  shaded: number
  ariaLabel?: string
}

export function fractionBar({ parts, shaded, ariaLabel }: FractionBarOptions): string {
  assert(isPosInt(parts) && parts <= 100, `fractionBar: parts must be an integer 1..100 (got ${parts})`)
  assert(Number.isInteger(shaded) && shaded >= 0 && shaded <= parts, `fractionBar: shaded must be 0..parts (got ${shaded})`)
  const W = 320
  const H = 60
  const x0 = 10
  const barW = W - 20
  const partW = barW / parts
  let body = ''
  for (let i = 0; i < parts; i++) {
    const style = i < shaded ? FILL : 'fill:none'
    body += `<rect x="${r(x0 + i * partW)}" y="10" width="${r(partW)}" height="40" style="${style}" stroke="currentColor" stroke-width="2"/>`
  }
  return svg(W, H, ariaLabel ?? `Fraction bar with ${parts} equal parts, ${shaded} shaded`, body)
}

// ---------------------------------------------------------------------------
// Number line
// ---------------------------------------------------------------------------

export interface NumberLinePoint {
  value: number
  /** Text shown above the point (e.g. "A" or "3/4"). */
  label?: string
}

export interface NumberLineOptions {
  min: number
  max: number
  /** Number of equal intervals between min and max (ticks = intervals + 1). */
  intervals: number
  /** Points to mark with a dot. */
  points?: NumberLinePoint[]
  /** Which ticks get a number under them. Default 'all'. */
  tickLabels?: 'all' | 'ends' | 'none'
  /** Formats tick values (e.g. to show fractions). Default: String(value) rounded to 4 places. */
  formatTick?: (value: number, index: number) => string
  ariaLabel?: string
}

export function numberLine({ min, max, intervals, points = [], tickLabels = 'all', formatTick, ariaLabel }: NumberLineOptions): string {
  assert(Number.isFinite(min) && Number.isFinite(max) && max > min, `numberLine: need finite min < max (got ${min}, ${max})`)
  assert(isPosInt(intervals) && intervals <= 100, `numberLine: intervals must be an integer 1..100 (got ${intervals})`)
  const W = 360
  const H = 90
  const left = 24
  const right = W - 24
  const y = 50
  const toX = (v: number) => left + ((v - min) / (max - min)) * (right - left)
  const fmt = formatTick ?? ((v: number) => String(Math.round(v * 10000) / 10000))

  let body = line(left - 14, y, right + 14, y)
  // arrowheads
  body += `<path d="M${left - 14} ${y} l8 -5 v10 z M${right + 14} ${y} l-8 -5 v10 z" fill="currentColor"/>`
  for (let i = 0; i <= intervals; i++) {
    const v = min + ((max - min) * i) / intervals
    const x = toX(v)
    body += line(x, y - 8, x, y + 8)
    const show = tickLabels === 'all' || (tickLabels === 'ends' && (i === 0 || i === intervals))
    if (show) body += text(x, y + 26, fmt(v, i), { size: 12 })
  }
  for (const p of points) {
    assert(Number.isFinite(p.value) && p.value >= min && p.value <= max, `numberLine: point ${p.value} outside [${min}, ${max}]`)
    const x = toX(p.value)
    body += `<circle cx="${r(x)}" cy="${y}" r="6" style="${FILL}" stroke="currentColor" stroke-width="2"/>`
    if (p.label) body += text(x, y - 16, p.label, { size: 13, weight: 'bold' })
  }
  const desc = `Number line from ${fmt(min, 0)} to ${fmt(max, intervals)} with ${intervals} equal intervals` +
    (points.length ? `, ${points.length} marked point${points.length > 1 ? 's' : ''}` : '')
  return svg(W, H, ariaLabel ?? desc, body)
}

// ---------------------------------------------------------------------------
// Angle
// ---------------------------------------------------------------------------

export interface AngleOptions {
  /** Angle measure in degrees, 1..360. */
  degrees: number
  /** Text placed inside the arc (e.g. "?" or "x°"). Omit for no label. */
  label?: string
  /** Draw the arc between the rays. Default true. */
  showArc?: boolean
  ariaLabel?: string
}

export function angle({ degrees, label, showArc = true, ariaLabel }: AngleOptions): string {
  assert(Number.isFinite(degrees) && degrees > 0 && degrees <= 360, `angle: degrees must be in (0, 360] (got ${degrees})`)
  const W = 300
  const H = 260
  const cx = 150
  const cy = 130
  const ray = 110
  const rad = (degrees * Math.PI) / 180
  // SVG y grows downward, so counterclockwise means subtracting sin
  const ex = cx + ray * Math.cos(rad)
  const ey = cy - ray * Math.sin(rad)
  let body = line(cx, cy, cx + ray, cy) + line(cx, cy, ex, ey)
  body += `<circle cx="${cx}" cy="${cy}" r="3" fill="currentColor"/>`
  if (showArc) {
    const ar = 32
    if (degrees === 90) {
      body += `<path d="M${cx + 18} ${cy} V${cy - 18} H${cx}" fill="none" stroke="currentColor" stroke-width="2"/>`
    } else {
      const ax = cx + ar * Math.cos(rad)
      const ay = cy - ar * Math.sin(rad)
      const large = degrees > 180 ? 1 : 0
      const end = degrees === 360 ? `${r(cx + ar)} ${r(cy + 0.01)}` : `${r(ax)} ${r(ay)}`
      body += `<path d="M${cx + ar} ${cy} A${ar} ${ar} 0 ${large} 0 ${end}" fill="none" stroke="currentColor" stroke-width="2"/>`
    }
  }
  if (label) {
    const mid = rad / 2
    const lr = 56
    body += text(cx + lr * Math.cos(mid), cy - lr * Math.sin(mid) + 5, label, { size: 16, weight: 'bold' })
  }
  return svg(W, H, ariaLabel ?? (label ? `Angle labeled ${label}` : 'An angle formed by two rays'), body)
}

// ---------------------------------------------------------------------------
// Bar graph
// ---------------------------------------------------------------------------

export interface BarGraphOptions {
  labels: string[]
  values: number[]
  title?: string
  /** Value-axis gridline spacing. Default: a "nice" step giving at most ~8 gridlines. */
  step?: number
  ariaLabel?: string
}

function niceStep(max: number): number {
  const candidates = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000]
  return candidates.find((c) => max / c <= 8) ?? Math.ceil(max / 8)
}

export function barGraph({ labels, values, title, step, ariaLabel }: BarGraphOptions): string {
  assert(labels.length > 0 && labels.length === values.length, 'barGraph: labels and values must be non-empty and the same length')
  assert(values.every((v) => Number.isFinite(v) && v >= 0), 'barGraph: values must be finite and >= 0')
  const W = 360
  const H = 260
  const top = title ? 36 : 16
  const bottom = H - 36
  const left = 44
  const right = W - 12
  const maxVal = Math.max(...values, 1)
  const s = step ?? niceStep(maxVal)
  assert(s > 0, 'barGraph: step must be > 0')
  const axisMax = Math.ceil(maxVal / s) * s
  const toY = (v: number) => bottom - (v / axisMax) * (bottom - top)

  let body = title ? text(W / 2, 22, title, { size: 15, weight: 'bold' }) : ''
  for (let v = 0; v <= axisMax + 1e-9; v += s) {
    const y = toY(v)
    body += `<line x1="${left}" y1="${r(y)}" x2="${right}" y2="${r(y)}" stroke="currentColor" stroke-opacity="0.2" stroke-width="1"/>`
    body += text(left - 6, y + 4, String(Math.round(v * 100) / 100), { size: 11, anchor: 'end' })
  }
  body += line(left, top, left, bottom) + line(left, bottom, right, bottom)
  const slot = (right - left) / labels.length
  const barW = Math.min(slot * 0.6, 48)
  labels.forEach((lab, i) => {
    const x = left + slot * i + (slot - barW) / 2
    const y = toY(values[i])
    body += `<rect x="${r(x)}" y="${r(y)}" width="${r(barW)}" height="${r(bottom - y)}" style="${FILL}" stroke="currentColor" stroke-width="1.5"/>`
    body += text(left + slot * i + slot / 2, bottom + 18, lab, { size: 12 })
  })
  return svg(W, H, ariaLabel ?? `Bar graph${title ? ` titled ${title}` : ''} with ${labels.length} bars: ${labels.join(', ')}`, body)
}

// ---------------------------------------------------------------------------
// Dot plot
// ---------------------------------------------------------------------------

export interface DotPlotOptions {
  /** Labels along the axis, in order (e.g. ["1/4", "1/2", "3/4"] or ["5", "6", "7"]). */
  categories: string[]
  /** Number of dots above each category. */
  counts: number[]
  title?: string
  ariaLabel?: string
}

export function dotPlot({ categories, counts, title, ariaLabel }: DotPlotOptions): string {
  assert(categories.length > 0 && categories.length === counts.length, 'dotPlot: categories and counts must be non-empty and the same length')
  assert(counts.every((c) => Number.isInteger(c) && c >= 0 && c <= 30), 'dotPlot: counts must be integers 0..30')
  const W = 360
  const maxCount = Math.max(...counts, 1)
  const dotGap = 16
  const top = title ? 36 : 12
  const axisY = top + maxCount * dotGap + 10
  const H = axisY + 34
  const left = 20
  const right = W - 20
  const slot = (right - left) / categories.length

  let body = title ? text(W / 2, 22, title, { size: 15, weight: 'bold' }) : ''
  body += line(left, axisY, right, axisY)
  categories.forEach((cat, i) => {
    const x = left + slot * i + slot / 2
    body += line(x, axisY - 5, x, axisY + 5)
    body += text(x, axisY + 22, cat, { size: 12 })
    for (let k = 0; k < counts[i]; k++) {
      body += `<circle cx="${r(x)}" cy="${r(axisY - 12 - k * dotGap)}" r="6" style="${FILL}" stroke="currentColor" stroke-width="1.5"/>`
    }
  })
  return svg(W, H, ariaLabel ?? `Dot plot${title ? ` titled ${title}` : ''} over ${categories.join(', ')}`, body)
}

// ---------------------------------------------------------------------------
// Tables (frequency table, stem-and-leaf)
// ---------------------------------------------------------------------------

function table(headers: string[], rows: string[][], colWidths: number[], title: string | undefined, footer: string | undefined, ariaLabel: string): string {
  const rowH = 28
  const W = colWidths.reduce((a, b) => a + b, 0) + 20
  const top = title ? 34 : 8
  const H = top + rowH * (rows.length + 1) + (footer ? 30 : 8)
  const x0 = 10
  let body = title ? text(W / 2, 22, title, { size: 15, weight: 'bold' }) : ''
  const all = [headers, ...rows]
  all.forEach((row, ri) => {
    const y = top + ri * rowH
    let x = x0
    row.forEach((cell, ci) => {
      const w = colWidths[ci]
      const headerStyle = ri === 0 ? FILL : 'fill:none'
      body += `<rect x="${x}" y="${y}" width="${w}" height="${rowH}" style="${headerStyle}" stroke="currentColor" stroke-width="1.5"/>`
      body += text(x + (ci === 0 ? w / 2 : 10), y + 19, cell, { size: 13, anchor: ci === 0 ? 'middle' : 'start', weight: ri === 0 ? 'bold' : undefined })
      x += w
    })
  })
  if (footer) body += text(x0, top + rowH * all.length + 20, footer, { size: 12, anchor: 'start' })
  return svg(W, H, ariaLabel, body)
}

export interface FrequencyTableOptions {
  /** Column headers, e.g. ["Pets", "Number of Students"]. */
  headers: [string, string]
  rows: [string, number | string][]
  title?: string
  ariaLabel?: string
}

export function frequencyTable({ headers, rows, title, ariaLabel }: FrequencyTableOptions): string {
  assert(rows.length > 0, 'frequencyTable: rows must be non-empty')
  return table(
    headers,
    rows.map(([a, b]) => [a, String(b)]),
    [160, 180],
    title,
    undefined,
    ariaLabel ?? `Frequency table${title ? ` titled ${title}` : ''} with ${rows.length} rows`,
  )
}

export interface StemAndLeafOptions {
  /** Non-negative whole numbers. Stems are tens (v / 10), leaves are ones (v % 10). */
  values: number[]
  title?: string
  /** Show a key like "2 | 3 = 23". Default true. */
  showKey?: boolean
  ariaLabel?: string
}

export function stemAndLeaf({ values, title, showKey = true, ariaLabel }: StemAndLeafOptions): string {
  assert(values.length > 0, 'stemAndLeaf: values must be non-empty')
  assert(values.every((v) => Number.isInteger(v) && v >= 0), 'stemAndLeaf: values must be non-negative integers')
  const sorted = [...values].sort((a, b) => a - b)
  const minStem = Math.floor(sorted[0] / 10)
  const maxStem = Math.floor(sorted[sorted.length - 1] / 10)
  assert(maxStem - minStem <= 20, 'stemAndLeaf: too many stems (range > 200)')
  const rows: string[][] = []
  for (let s = minStem; s <= maxStem; s++) {
    const leaves = sorted.filter((v) => Math.floor(v / 10) === s).map((v) => v % 10)
    rows.push([String(s), leaves.join(' ')])
  }
  const example = sorted[0]
  const key = showKey ? `Key: ${Math.floor(example / 10)} | ${example % 10} = ${example}` : undefined
  return table(
    ['Stem', 'Leaf'],
    rows,
    [80, 240],
    title,
    key,
    ariaLabel ?? `Stem-and-leaf plot${title ? ` titled ${title}` : ''} with ${values.length} values`,
  )
}

// ---------------------------------------------------------------------------
// Clock face
// ---------------------------------------------------------------------------

export interface ClockFaceOptions {
  /** 1..12 (0 and 13..23 are accepted and wrapped). */
  hour: number
  /** 0..59 */
  minute: number
  /** Show 1..12 around the face. Default true. */
  showNumbers?: boolean
  ariaLabel?: string
}

export function clockFace({ hour, minute, showNumbers = true, ariaLabel }: ClockFaceOptions): string {
  assert(Number.isInteger(hour) && hour >= 0 && hour <= 23, `clockFace: hour must be 0..23 (got ${hour})`)
  assert(Number.isInteger(minute) && minute >= 0 && minute <= 59, `clockFace: minute must be 0..59 (got ${minute})`)
  const W = 220
  const H = 220
  const c = 110
  const R = 96
  const polar = (radius: number, deg: number) => {
    // 0deg = 12 o'clock, clockwise
    const a = ((deg - 90) * Math.PI) / 180
    return [c + radius * Math.cos(a), c + radius * Math.sin(a)]
  }
  let body = `<circle cx="${c}" cy="${c}" r="${R}" fill="none" stroke="currentColor" stroke-width="3"/>`
  for (let m = 0; m < 60; m++) {
    const [x1, y1] = polar(R - (m % 5 === 0 ? 10 : 5), m * 6)
    const [x2, y2] = polar(R, m * 6)
    body += line(x1, y1, x2, y2, m % 5 === 0 ? 2 : 1)
  }
  if (showNumbers) {
    for (let h = 1; h <= 12; h++) {
      const [x, y] = polar(R - 24, h * 30)
      body += text(x, y + 5, String(h), { size: 15, weight: 'bold' })
    }
  }
  const hourDeg = ((hour % 12) + minute / 60) * 30
  const minDeg = minute * 6
  const [hx, hy] = polar(R * 0.5, hourDeg)
  const [mx, my] = polar(R * 0.78, minDeg)
  body += line(c, c, hx, hy, 5) + line(c, c, mx, my, 3)
  body += `<circle cx="${c}" cy="${c}" r="4" fill="currentColor"/>`
  return svg(W, H, ariaLabel ?? 'Analog clock', body)
}
