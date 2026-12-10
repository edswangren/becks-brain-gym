/**
 * Fraction figure builders for TEKS 4.3 (fraction strips, area models, circle models, fraction number lines).
 * Same conventions as src/utils/svg.ts: complete <svg> with role="img" + aria-label, currentColor strokes,
 * --figure-fill shading, no <title>, RangeError on bad input. Fraction labels are drawn stacked (numerator
 * over denominator) the way 4th graders see them in class.
 */
import { escapeXml } from './svg'

export const FILL = 'fill:var(--figure-fill,#93c5fd)'
export const FONT = 'font-family="system-ui, sans-serif"'

export function r(n: number): number {
  return Math.round(n * 100) / 100
}

export function svgDoc(width: number, height: number, ariaLabel: string, body: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(width)} ${r(height)}" width="${r(width)}" height="${r(height)}" ` +
    `role="img" aria-label="${escapeXml(ariaLabel)}">${body}</svg>`
  )
}

export function txt(
  x: number,
  y: number,
  content: string,
  opts: { size?: number; anchor?: 'start' | 'middle' | 'end'; weight?: string } = {},
): string {
  const { size = 14, anchor = 'middle', weight } = opts
  const w = weight ? ` font-weight="${weight}"` : ''
  return `<text x="${r(x)}" y="${r(y)}" font-size="${size}" text-anchor="${anchor}" fill="currentColor" ${FONT}${w}>${escapeXml(content)}</text>`
}

export function ln(x1: number, y1: number, x2: number, y2: number, width = 2): string {
  return `<line x1="${r(x1)}" y1="${r(y1)}" x2="${r(x2)}" y2="${r(y2)}" stroke="currentColor" stroke-width="${width}" stroke-linecap="round"/>`
}

export function check(cond: boolean, msg: string): asserts cond {
  if (!cond) throw new RangeError(msg)
}

const isPosInt = (n: number) => Number.isInteger(n) && n > 0

/**
 * Draw a number label centered at (x, top): "3/4" and "1 3/4" are stacked (numerator over a bar over
 * denominator); anything else is plain text. `top` is the top of the label. Returns markup.
 */
export function numberLabel(x: number, top: number, label: string, size = 12): string {
  const m = label.match(/^(?:(\d+) )?(\d+)\/(\d+)$/)
  if (!m) return txt(x, top + size, label, { size })
  const [, whole, num, den] = m
  const fs = size - 1
  const fracW = Math.max(num.length, den.length) * fs * 0.62 + 4
  const wholeW = whole ? whole.length * (size + 1) * 0.62 + 2 : 0
  const total = wholeW + fracW
  const fx = x - total / 2 + wholeW + fracW / 2
  let out = ''
  if (whole) out += txt(x - total / 2 + wholeW / 2 - 1, top + fs + 6, whole, { size: size + 1 })
  out += txt(fx, top + fs - 1, num, { size: fs })
  out += ln(fx - fracW / 2 + 1, top + fs + 2, fx + fracW / 2 - 1, top + fs + 2, 1.2)
  out += txt(fx, top + 2 * fs + 4, den, { size: fs })
  return out
}

// ---------------------------------------------------------------------------
// Fraction strips (one or more bars of the same total width, stacked)
// ---------------------------------------------------------------------------

export interface Strip {
  parts: number
  shaded: number
  /** Short text drawn left of the bar (e.g. "A", "Beck"). Fractions are drawn stacked. */
  label?: string
}

export interface FractionStripsOptions {
  strips: Strip[]
  /** Optional caption under the strips. */
  caption?: string
  ariaLabel?: string
}

export function fractionStrips({ strips, caption, ariaLabel }: FractionStripsOptions): string {
  check(strips.length > 0 && strips.length <= 6, 'fractionStrips: need 1..6 strips')
  for (const s of strips) {
    check(isPosInt(s.parts) && s.parts <= 24, `fractionStrips: parts must be 1..24 (got ${s.parts})`)
    check(Number.isInteger(s.shaded) && s.shaded >= 0 && s.shaded <= s.parts, `fractionStrips: shaded must be 0..parts (got ${s.shaded})`)
  }
  const W = 360
  const hasLabels = strips.some((s) => s.label)
  const left = hasLabels ? 62 : 14
  const right = W - 14
  const barH = 34
  const gap = 12
  let body = ''
  strips.forEach((s, i) => {
    const y = 10 + i * (barH + gap)
    const w = (right - left) / s.parts
    for (let k = 0; k < s.parts; k++) {
      body += `<rect x="${r(left + k * w)}" y="${y}" width="${r(w)}" height="${barH}" style="${k < s.shaded ? FILL : 'fill:none'}" stroke="currentColor" stroke-width="2"/>`
    }
    if (s.label) body += numberLabel((left - 6) / 2 + 2, y + (/\//.test(s.label) ? 1 : 4), s.label, 14)
  })
  let H = 10 + strips.length * (barH + gap)
  if (caption) {
    body += txt(W / 2, H + 12, caption, { size: 13 })
    H += 22
  }
  const desc = `${strips.length} fraction bar${strips.length > 1 ? 's' : ''} of equal length: ` +
    strips.map((s) => `${s.parts} equal parts with ${s.shaded} shaded`).join('; ')
  return svgDoc(W, H, ariaLabel ?? desc, body)
}

/** Strips that model num/den using whole bars (e.g. 7/4 -> a full bar of 4 and a bar with 3 of 4 shaded). */
export function stripsForFraction(num: number, den: number, wholes?: number): Strip[] {
  check(isPosInt(den) && Number.isInteger(num) && num >= 0, 'stripsForFraction: bad fraction')
  const n = wholes ?? Math.max(1, Math.ceil(num / den))
  check(n * den >= num && n <= 6, 'stripsForFraction: not enough wholes, or too many')
  return Array.from({ length: n }, (_, i) => ({ parts: den, shaded: Math.max(0, Math.min(den, num - i * den)) }))
}

// ---------------------------------------------------------------------------
// Area model (rectangle grid)
// ---------------------------------------------------------------------------

export interface AreaModelOptions {
  rows: number
  cols: number
  /** Cells shaded, filled row by row from the top left. */
  shaded: number
  /** How many identical wholes to draw side by side (for fractions > 1). Shading continues across them. Default 1. */
  wholes?: number
  ariaLabel?: string
}

export function areaModel({ rows, cols, shaded, wholes = 1, ariaLabel }: AreaModelOptions): string {
  check(isPosInt(rows) && isPosInt(cols) && rows * cols <= 100, 'areaModel: rows*cols must be 1..100')
  check(isPosInt(wholes) && wholes <= 3, 'areaModel: wholes must be 1..3')
  const cells = rows * cols
  check(Number.isInteger(shaded) && shaded >= 0 && shaded <= cells * wholes, 'areaModel: shaded out of range')
  const W = 360
  const gap = 16
  const maxW = (W - 20 - gap * (wholes - 1)) / wholes
  const size = Math.min(maxW / cols, (wholes === 1 ? 170 : 130) / rows, 40)
  const blockW = size * cols
  const blockH = size * rows
  const totalW = blockW * wholes + gap * (wholes - 1)
  const x0 = (W - totalW) / 2
  let body = ''
  for (let w = 0; w < wholes; w++) {
    const bx = x0 + w * (blockW + gap)
    for (let i = 0; i < cells; i++) {
      const rr = Math.floor(i / cols)
      const cc = i % cols
      const on = w * cells + i < shaded
      body += `<rect x="${r(bx + cc * size)}" y="${r(10 + rr * size)}" width="${r(size)}" height="${r(size)}" style="${on ? FILL : 'fill:none'}" stroke="currentColor" stroke-width="1.5"/>`
    }
    body += `<rect x="${r(bx)}" y="10" width="${r(blockW)}" height="${r(blockH)}" fill="none" stroke="currentColor" stroke-width="3"/>`
  }
  const desc = `${wholes > 1 ? `${wholes} same-size squares, each` : 'A rectangle'} divided into ${cells} equal parts, ${shaded} shaded`
  return svgDoc(W, blockH + 20, ariaLabel ?? desc, body)
}

// ---------------------------------------------------------------------------
// Circle (pie) models
// ---------------------------------------------------------------------------

export interface CircleModelsOptions {
  /** Equal parts per circle. */
  parts: number
  /** Total parts shaded, filling circle 1 first. */
  shaded: number
  /** Number of circles (wholes). Default: just enough to hold `shaded`. */
  count?: number
  ariaLabel?: string
}

export function circleModels({ parts, shaded, count, ariaLabel }: CircleModelsOptions): string {
  check(isPosInt(parts) && parts >= 2 && parts <= 12, 'circleModels: parts must be 2..12')
  const n = count ?? Math.max(1, Math.ceil(shaded / parts))
  check(isPosInt(n) && n <= 4, 'circleModels: count must be 1..4')
  check(Number.isInteger(shaded) && shaded >= 0 && shaded <= parts * n, 'circleModels: shaded out of range')
  const W = 360
  const R = Math.min(60, (W - 20) / n / 2 - 8)
  const H = 2 * R + 20
  const slot = W / n
  let body = ''
  for (let c = 0; c < n; c++) {
    const cx = slot * c + slot / 2
    const cy = R + 10
    for (let k = 0; k < parts; k++) {
      const a0 = (k / parts) * 2 * Math.PI - Math.PI / 2
      const a1 = ((k + 1) / parts) * 2 * Math.PI - Math.PI / 2
      const on = c * parts + k < shaded
      const large = a1 - a0 > Math.PI ? 1 : 0
      body += `<path d="M${r(cx)} ${r(cy)} L${r(cx + R * Math.cos(a0))} ${r(cy + R * Math.sin(a0))} A${r(R)} ${r(R)} 0 ${large} 1 ${r(cx + R * Math.cos(a1))} ${r(cy + R * Math.sin(a1))} Z" style="${on ? FILL : 'fill:none'}" stroke="currentColor" stroke-width="1.5"/>`
    }
    body += `<circle cx="${r(cx)}" cy="${r(cy)}" r="${r(R)}" fill="none" stroke="currentColor" stroke-width="2.5"/>`
  }
  return svgDoc(W, H, ariaLabel ?? `${n} circle${n > 1 ? 's' : ''}, each cut into ${parts} equal parts, ${shaded} parts shaded`, body)
}

// ---------------------------------------------------------------------------
// Fraction number line
// ---------------------------------------------------------------------------

export interface FractionPoint {
  /** Position in units of 1/den from zero (e.g. 7 with den 4 means 7/4). */
  at: number
  label?: string
}

export interface FractionJump {
  /** Start and end, in units of 1/den. */
  from: number
  to: number
  /** Text above the arc (e.g. "2/6"). Fractions are drawn stacked. */
  label?: string
}

export interface FractionNumberLineOptions {
  /** Whole-number ends. */
  min: number
  max: number
  /** Equal parts per whole. */
  den: number
  /**
   * Tick labels:
   * - 'all': every tick as a fraction (whole numbers stay whole, e.g. 0, 1/4, 2/4, 3/4, 1)
   * - 'all-improper': every tick as num/den (0/4 ... 8/4)
   * - 'all-mixed': every tick as a mixed number (1 1/4)
   * - 'wholes': only whole numbers
   * - 'ends': only the two ends
   * - 'custom': only ticks listed in `labelAt` (units of 1/den)
   * - 'none'
   */
  labels?: 'all' | 'all-improper' | 'all-mixed' | 'wholes' | 'ends' | 'custom' | 'none'
  labelAt?: number[]
  /** Override the text of a labeled tick (e.g. show "1/2" instead of "4/8"). Return undefined to keep the default. */
  tickLabel?: (u: number) => string | undefined
  points?: FractionPoint[]
  jumps?: FractionJump[]
  ariaLabel?: string
}

function tickText(i: number, den: number, mode: 'proper' | 'improper' | 'mixed'): string {
  if (mode === 'improper') return `${i}/${den}`
  if (i % den === 0) return String(i / den)
  if (mode === 'mixed' || i < den) {
    const w = Math.floor(i / den)
    return w ? `${w} ${i % den}/${den}` : `${i % den}/${den}`
  }
  return `${i}/${den}`
}

export function fractionNumberLine({ min, max, den, labels = 'all', labelAt = [], tickLabel, points = [], jumps = [], ariaLabel }: FractionNumberLineOptions): string {
  check(Number.isInteger(min) && Number.isInteger(max) && min >= 0 && max > min, 'fractionNumberLine: min/max must be whole numbers, min < max')
  check(isPosInt(den) && (max - min) * den <= 40, 'fractionNumberLine: too many ticks (max 40)')
  const W = 360
  const left = 26
  const right = W - 26
  const hasJumps = jumps.length > 0
  const jumpLabels = jumps.some((j) => j.label)
  const y = hasJumps ? (jumpLabels ? 100 : 70) : points.some((p) => p.label) ? 46 : 30
  const lo = min * den
  const hi = max * den
  const toX = (u: number) => left + ((u - lo) / (hi - lo)) * (right - left)
  let body = ln(left - 16, y, right + 16, y)
  body += `<path d="M${left - 16} ${y} l8 -5 v10 z M${right + 16} ${y} l-8 -5 v10 z" fill="currentColor"/>`
  for (let u = lo; u <= hi; u++) {
    const x = toX(u)
    const whole = u % den === 0
    body += ln(x, y - (whole ? 11 : 7), x, y + (whole ? 11 : 7), whole ? 2.5 : 1.8)
    let show = false
    if (labels === 'all' || labels === 'all-improper' || labels === 'all-mixed') show = true
    else if (labels === 'wholes') show = whole
    else if (labels === 'ends') show = u === lo || u === hi
    else if (labels === 'custom') show = labelAt.includes(u)
    if (show) {
      const mode = labels === 'all-improper' ? 'improper' : labels === 'all-mixed' ? 'mixed' : 'proper'
      body += numberLabel(x, y + 14, tickLabel?.(u) ?? tickText(u, den, mode), hi - lo > 16 && !whole ? 10 : 12)
    }
  }
  for (const j of jumps) {
    check(j.from >= lo && j.to <= hi && j.from <= hi && j.to >= lo && j.from !== j.to, 'fractionNumberLine: jump out of range')
    const x1 = toX(j.from)
    const x2 = toX(j.to)
    const h = Math.min(40, 14 + Math.abs(x2 - x1) * 0.25)
    const mid = (x1 + x2) / 2
    const cy = y - 4 - 2 * h
    body += `<path d="M${r(x1)} ${y - 4} Q${r(mid)} ${r(cy)} ${r(x2)} ${y - 4}" fill="none" stroke="currentColor" stroke-width="2"/>`
    // arrowhead at the end, pointing along the curve's end direction (control point -> end point)
    const ang = Math.atan2(y - 4 - cy, x2 - mid)
    const back = (a: number) => `${r(x2 - 10 * Math.cos(ang + a))} ${r(y - 4 - 10 * Math.sin(ang + a))}`
    body += `<path d="M${r(x2)} ${y - 4} L${back(0.45)} L${back(-0.45)} Z" fill="currentColor"/>`
    if (j.label) body += numberLabel(mid, y - 4 - h - 32, j.label, 12)
  }
  for (const p of points) {
    check(p.at >= lo && p.at <= hi, `fractionNumberLine: point ${p.at} outside line`)
    const x = toX(p.at)
    body += `<circle cx="${r(x)}" cy="${y}" r="6" style="${FILL}" stroke="currentColor" stroke-width="2"/>`
    if (p.label) body += txt(x, y - 15, p.label, { size: 15, weight: 'bold' })
  }
  const H = y + (labels === 'none' ? 20 : 50)
  const desc = `Number line from ${min} to ${max}, each whole cut into ${den} equal parts` +
    (points.length ? `, ${points.length} marked point${points.length > 1 ? 's' : ''}` : '') +
    (jumps.length ? `, ${jumps.length} jump${jumps.length > 1 ? 's' : ''}` : '')
  return svgDoc(W, H, ariaLabel ?? desc, body)
}

// ---------------------------------------------------------------------------
// Composition
// ---------------------------------------------------------------------------

/**
 * Stack complete <svg> figures vertically into one figure (centered, 360 wide).
 * Each child keeps its own coordinate system as a nested <svg>.
 */
export function stackFigures(figures: string[], ariaLabel: string, gap = 10): string {
  check(figures.length > 0, 'stackFigures: need at least one figure')
  const W = 360
  let y = 0
  let body = ''
  figures.forEach((f, i) => {
    const m = f.match(/^<svg [^>]*?width="([\d.]+)" height="([\d.]+)"/)
    check(!!m, 'stackFigures: child must be an <svg> with width and height')
    const w = Number(m![1])
    const h = Number(m![2])
    const scale = w > W ? W / w : 1
    const x = (W - w * scale) / 2
    const child = f
      .replace(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" /, '<svg ')
      .replace(/ role="img" aria-label="[^"]*"/, '')
      .replace(/ width="[\d.]+" height="[\d.]+"/, ` x="${r(x)}" y="${r(y)}" width="${r(w * scale)}" height="${r(h * scale)}"`)
    body += child
    y += h * scale + (i < figures.length - 1 ? gap : 0)
  })
  return svgDoc(W, y, ariaLabel, body)
}
