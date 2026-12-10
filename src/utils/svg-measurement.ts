/**
 * Measurement figure builders for TEKS 4.8 templates: beaker, dial scale, ruler, and a pair of clocks.
 * Same conventions as src/utils/svg.ts (role="img", aria-label, currentColor, no <title>, RangeError on bad input).
 * The aria-labels never state the reading.
 */
import { clockFace } from './svg'
import { FIG_FILL, figAssert, rd, svgDot, svgLine, svgRoot, svgText } from './svg-geometry'

const isMultiple = (n: number, step: number) => Math.abs(n / step - Math.round(n / step)) < 1e-9

// ---------------------------------------------------------------------------
// Beaker
// ---------------------------------------------------------------------------

export interface BeakerOptions {
  /** Top mark of the scale, e.g. 500. */
  max: number
  /** Distance between tick marks, e.g. 25 or 50. */
  tickStep: number
  /** Distance between numbered marks, e.g. 100. Must be a multiple of tickStep. */
  labelStep: number
  /** Liquid level, 0..max. */
  level: number
  unit?: string
  ariaLabel?: string
}

export function beaker({ max, tickStep, labelStep, level, unit = 'mL', ariaLabel }: BeakerOptions): string {
  figAssert(max > 0 && tickStep > 0 && isMultiple(max, tickStep), `beaker: max must be a multiple of tickStep (got ${max}, ${tickStep})`)
  figAssert(isMultiple(labelStep, tickStep) && isMultiple(max, labelStep), 'beaker: labelStep must be a multiple of tickStep and divide max')
  figAssert(max / tickStep <= 40, 'beaker: at most 40 ticks')
  figAssert(level >= 0 && level <= max, `beaker: level must be 0..max (got ${level})`)
  const W = 360
  const H = 290
  const left = 140
  const right = 250
  const top = 26
  const bottom = 270
  const y0 = 256 // 0 mark
  const yMax = 52 // max mark
  const Y = (v: number) => y0 - (v / max) * (y0 - yMax)

  // liquid
  let body = `<rect x="${left}" y="${rd(Y(level))}" width="${right - left}" height="${rd(bottom - Y(level))}" style="${FIG_FILL};fill-opacity:0.75"/>`
  body += svgLine(left, Y(level), right, Y(level), { width: 1.5 })
  // glass: walls, rounded bottom, spout
  body += `<path d="M${left - 10} ${top - 6} L${left} ${top + 6} L${left} ${bottom - 8} Q${left} ${bottom} ${left + 8} ${bottom} L${right - 8} ${bottom} Q${right} ${bottom} ${right} ${bottom - 8} L${right} ${top}" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>`
  for (let v = 0; v <= max + 1e-9; v += tickStep) {
    const y = Y(v)
    const major = isMultiple(v, labelStep)
    body += svgLine(left, y, left + (major ? 30 : 16), y, { width: major ? 2 : 1.2 })
    if (major) body += svgText(left - 8, y, `${v} ${unit}`, { size: 13, anchor: 'end' })
  }
  return svgRoot(W, H, ariaLabel ?? `A beaker with a scale in ${unit}, partly filled with liquid`, body)
}

// ---------------------------------------------------------------------------
// Dial scale (kitchen / bathroom scale)
// ---------------------------------------------------------------------------

export interface DialScaleOptions {
  max: number
  tickStep: number
  labelStep: number
  value: number
  /** Word printed on the dial, e.g. "grams" or "pounds". */
  unit: string
  ariaLabel?: string
}

/** Dial with 0 at the lower left, increasing clockwise over 270°. Needle points to value. */
export function dialScale({ max, tickStep, labelStep, value, unit, ariaLabel }: DialScaleOptions): string {
  figAssert(max > 0 && tickStep > 0 && isMultiple(max, tickStep), 'dialScale: max must be a multiple of tickStep')
  figAssert(isMultiple(labelStep, tickStep) && isMultiple(max, labelStep), 'dialScale: labelStep must be a multiple of tickStep and divide max')
  figAssert(max / tickStep <= 60, 'dialScale: at most 60 ticks')
  figAssert(value >= 0 && value <= max, `dialScale: value must be 0..max (got ${value})`)
  const W = 360
  const H = 290
  const cx = 180
  const cy = 165
  const R = 105
  // compass-style angle: 0 = straight up, clockwise
  const angleFor = (v: number) => -135 + (270 * v) / max
  const P = (rho: number, compassDeg: number): [number, number] => {
    const a = ((compassDeg - 90) * Math.PI) / 180
    return [cx + rho * Math.cos(a), cy + rho * Math.sin(a)]
  }
  // platform and body
  let body = `<rect x="80" y="12" width="200" height="12" rx="4" style="${FIG_FILL};fill-opacity:0.6" stroke="currentColor" stroke-width="2"/>`
  body += svgLine(cx, 24, cx, cy - R - 14, { width: 6 })
  body += `<rect x="${cx - R - 18}" y="${cy - R - 16}" width="${2 * R + 36}" height="${2 * R + 34}" rx="22" fill="none" stroke="currentColor" stroke-width="2.5"/>`
  body += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="currentColor" stroke-width="2"/>`
  for (let v = 0; v <= max + 1e-9; v += tickStep) {
    const major = isMultiple(v, labelStep)
    const [x1, y1] = P(R, angleFor(v))
    const [x2, y2] = P(R - (major ? 14 : 8), angleFor(v))
    body += svgLine(x1, y1, x2, y2, { width: major ? 2 : 1 })
    if (major) {
      const [tx, ty] = P(R - 28, angleFor(v))
      body += svgText(tx, ty, String(v), { size: 12 })
    }
  }
  body += svgText(cx, cy + 46, unit, { size: 13, weight: 'bold' })
  const [nx, ny] = P(R - 12, angleFor(value))
  body += `<line x1="${cx}" y1="${cy}" x2="${rd(nx)}" y2="${rd(ny)}" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>`
  body += svgDot(cx, cy, 6)
  return svgRoot(W, H, ariaLabel ?? `A dial scale marked in ${unit}`, body)
}

// ---------------------------------------------------------------------------
// Ruler with an object above it
// ---------------------------------------------------------------------------

export interface RulerOptions {
  unit: 'cm' | 'in'
  /** Whole units shown on the ruler, 4..15. */
  length: number
  /** Object's left end and right end, in whole units. */
  start: number
  end: number
  ariaLabel?: string
}

export function ruler({ unit, length, start, end, ariaLabel }: RulerOptions): string {
  figAssert(Number.isInteger(length) && length >= 4 && length <= 15, 'ruler: length must be 4..15')
  figAssert(Number.isInteger(start) && Number.isInteger(end) && start >= 0 && end <= length && end > start, 'ruler: need whole 0 <= start < end <= length')
  const W = 360
  const H = 150
  const left = 24
  const right = W - 24
  const unitPx = (right - left) / length
  const X = (v: number) => left + v * unitPx
  const rulerTop = 82
  let body = `<rect x="${left - 10}" y="${rulerTop}" width="${right - left + 20}" height="52" rx="4" style="${FIG_FILL};fill-opacity:0.25" stroke="currentColor" stroke-width="2"/>`
  const sub = unit === 'cm' ? 10 : 4
  for (let i = 0; i <= length * sub; i++) {
    const v = i / sub
    const whole = i % sub === 0
    const mid = !whole && i % (sub / 2) === 0
    const len = whole ? 20 : mid ? 13 : 7
    body += svgLine(X(v), rulerTop, X(v), rulerTop + len, { width: whole ? 1.6 : 0.8 })
    if (whole) body += svgText(X(v), rulerTop + 32, String(v), { size: 12 })
  }
  body += svgText(right, rulerTop + 45, unit, { size: 11, anchor: 'end' })
  // object: a crayon-like bar with a pointed tip at the right end
  const yTop = 40
  const yBot = 64
  const tip = Math.min(unitPx * 0.6, 16)
  body += `<path d="M${rd(X(start))} ${yTop} L${rd(X(end) - tip)} ${yTop} L${rd(X(end))} ${(yTop + yBot) / 2} L${rd(X(end) - tip)} ${yBot} L${rd(X(start))} ${yBot} Z" style="${FIG_FILL};fill-opacity:0.8" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>`
  body += svgLine(X(start), yBot, X(start), rulerTop, { width: 1.2, dash: '3 3' })
  body += svgLine(X(end), (yTop + yBot) / 2, X(end), rulerTop, { width: 1.2, dash: '3 3' })
  return svgRoot(W, H, ariaLabel ?? `An object above a ${unit === 'cm' ? 'centimeter' : 'inch'} ruler`, body)
}

// ---------------------------------------------------------------------------
// Two clocks side by side (start / end)
// ---------------------------------------------------------------------------

function innerSvg(svg: string): string {
  const open = svg.indexOf('>')
  const close = svg.lastIndexOf('</svg>')
  figAssert(open > 0 && close > open, 'innerSvg: not an svg string')
  return svg.slice(open + 1, close)
}

/** One analog clock, sized like the other figures (clockFace alone is a small square that scales up huge). */
export function singleClock(time: { hour: number; minute: number }, ariaLabel = 'Analog clock'): string {
  const inner = innerSvg(clockFace(time))
  return svgRoot(360, 230, ariaLabel, `<g transform="translate(75 5)">${inner}</g>`)
}

export interface TwoClocksOptions {
  start: { hour: number; minute: number }
  end: { hour: number; minute: number }
  startCaption?: string
  endCaption?: string
  ariaLabel?: string
}

export function twoClocks({ start, end, startCaption = 'Start', endCaption = 'End', ariaLabel }: TwoClocksOptions): string {
  const a = innerSvg(clockFace(start))
  const b = innerSvg(clockFace(end))
  // clockFace draws in a 220 x 220 box
  const s = 0.75
  let body = `<g transform="translate(8 30) scale(${s})">${a}</g><g transform="translate(187 30) scale(${s})">${b}</g>`
  body += svgText(90.5, 16, startCaption, { size: 15, weight: 'bold' })
  body += svgText(269.5, 16, endCaption, { size: 15, weight: 'bold' })
  return svgRoot(360, 200, ariaLabel ?? 'Two analog clocks', body)
}
