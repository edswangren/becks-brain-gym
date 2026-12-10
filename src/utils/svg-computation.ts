/**
 * Figure builders for TEKS 4.4 (computation) and 4.5 (algebraic reasoning):
 * area models, dot arrays, strip diagrams, input-output tables, and labeled rectangles.
 *
 * Same conventions as src/utils/svg.ts: complete <svg> strings with role="img" and an aria-label,
 * currentColor lines/text, --figure-fill shading, no <title>, RangeError on bad input.
 * Default aria-labels describe the shape only, never the answer.
 */
import { escapeXml } from './svg'

const FILL = 'fill:var(--figure-fill,#93c5fd)'
const SOFT_FILL = `${FILL};fill-opacity:0.35`
const FONT = 'font-family="system-ui, sans-serif"'

function r(n: number): number {
  return Math.round(n * 100) / 100
}

function svg(width: number, height: number, ariaLabel: string, body: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(width)} ${r(height)}" width="${r(width)}" height="${r(height)}" ` +
    `role="img" aria-label="${escapeXml(ariaLabel)}">${body}</svg>`
  )
}

interface TextOpts {
  size?: number
  anchor?: 'start' | 'middle' | 'end'
  weight?: string
}

function text(x: number, y: number, content: string, { size = 14, anchor = 'middle', weight }: TextOpts = {}): string {
  const w = weight ? ` font-weight="${weight}"` : ''
  return `<text x="${r(x)}" y="${r(y)}" font-size="${size}" text-anchor="${anchor}" fill="currentColor" ${FONT}${w}>${escapeXml(content)}</text>`
}

function rect(x: number, y: number, w: number, h: number, style = 'fill:none', strokeWidth = 2): string {
  return `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" style="${style}" stroke="currentColor" stroke-width="${strokeWidth}"/>`
}

function path(d: string, width = 2): string {
  return `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`
}

function assert(cond: boolean, msg: string): asserts cond {
  if (!cond) throw new RangeError(msg)
}

/** Split `total` into sizes proportional to weights, but never smaller than `min`. */
function sizes(weights: number[], total: number, min: number): number[] {
  assert(weights.every((w) => Number.isFinite(w) && w > 0), 'weights must be positive numbers')
  assert(total >= weights.length * min, `not enough room for ${weights.length} sections`)
  const sum = weights.reduce((a, b) => a + b, 0)
  const spare = total - weights.length * min
  return weights.map((w) => min + (spare * w) / sum)
}

// ---------------------------------------------------------------------------
// Area model (multiplication and division)
// ---------------------------------------------------------------------------

export interface AreaModelOptions {
  /** Labels across the top, one per column (e.g. ["20", "3"] or ["?", "?"]). 1..4 columns. */
  colLabels: string[]
  /** Labels down the left side, one per row (e.g. ["10", "4"]). 1..3 rows. */
  rowLabels: string[]
  /** Text inside each section, cells[row][col]. Omit, or use '' for a blank section. */
  cells?: string[][]
  /** Relative column widths (default equal). Sections stay wide enough for their labels. */
  colWeights?: number[]
  /** Relative row heights (default equal). */
  rowWeights?: number[]
  ariaLabel?: string
}

export function areaModel({ colLabels, rowLabels, cells, colWeights, rowWeights, ariaLabel }: AreaModelOptions): string {
  const nc = colLabels.length
  const nr = rowLabels.length
  assert(nc >= 1 && nc <= 4, `areaModel: 1..4 columns (got ${nc})`)
  assert(nr >= 1 && nr <= 3, `areaModel: 1..3 rows (got ${nr})`)
  if (cells) {
    assert(cells.length === nr && cells.every((row) => row.length === nc), 'areaModel: cells must be rows x cols')
  }
  const W = 360
  const left = 56
  const top = 32
  const widths = sizes(colWeights ?? colLabels.map(() => 1), W - left - 12, 64)
  const heights = sizes(rowWeights ?? rowLabels.map(() => 1), nr === 1 ? 84 : nr === 2 ? 150 : 180, 42)
  let body = ''
  let y = top
  rowLabels.forEach((rowLabel, ri) => {
    let x = left
    const h = heights[ri]
    body += text(left - 10, y + h / 2 + 5, rowLabel, { size: 15, anchor: 'end', weight: 'bold' })
    colLabels.forEach((_, ci) => {
      const w = widths[ci]
      body += rect(x, y, w, h, SOFT_FILL)
      const cell = cells?.[ri]?.[ci]
      if (cell) body += text(x + w / 2, y + h / 2 + 6, cell, { size: 16, weight: 'bold' })
      x += w
    })
    y += h
  })
  let x = left
  colLabels.forEach((colLabel, ci) => {
    body += text(x + widths[ci] / 2, top - 10, colLabel, { size: 15, weight: 'bold' })
    x += widths[ci]
  })
  const H = y + 12
  return svg(W, H, ariaLabel ?? `Area model with ${nr} row${nr > 1 ? 's' : ''} and ${nc} column${nc > 1 ? 's' : ''}`, body)
}

// ---------------------------------------------------------------------------
// Dot array
// ---------------------------------------------------------------------------

export interface DotArrayOptions {
  rows: number
  cols: number
  /** Leave a small gap after every `groupBy` rows and columns (e.g. 10, to show tens). */
  groupBy?: number
  ariaLabel?: string
}

export function dotArray({ rows, cols, groupBy, ariaLabel }: DotArrayOptions): string {
  assert(Number.isInteger(rows) && rows >= 1 && rows <= 15, `dotArray: rows must be 1..15 (got ${rows})`)
  assert(Number.isInteger(cols) && cols >= 1 && cols <= 15, `dotArray: cols must be 1..15 (got ${cols})`)
  assert(groupBy === undefined || (Number.isInteger(groupBy) && groupBy >= 1), 'dotArray: groupBy must be a positive integer')
  const gap = 10
  const gapsBefore = (i: number) => (groupBy ? Math.floor(i / groupBy) : 0)
  const s = Math.min(22, (320 - gapsBefore(cols - 1) * gap) / Math.max(cols - 1, 1))
  const dot = Math.min(6.5, s * 0.32)
  const pad = 20
  const gridW = (cols - 1) * s + gapsBefore(cols - 1) * gap
  const gridH = (rows - 1) * s + gapsBefore(rows - 1) * gap
  const W = 360
  const H = gridH + pad * 2
  const x0 = (W - gridW) / 2
  let body = ''
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const cx = x0 + j * s + gapsBefore(j) * gap
      const cy = pad + i * s + gapsBefore(i) * gap
      body += `<circle cx="${r(cx)}" cy="${r(cy)}" r="${r(dot)}" fill="currentColor"/>`
    }
  }
  return svg(W, H, ariaLabel ?? `An array of dots in ${rows} rows`, body)
}

// ---------------------------------------------------------------------------
// Strip diagram (tape diagram)
// ---------------------------------------------------------------------------

export interface StripSegment {
  label: string
  /** Relative width. Default 1. */
  units?: number
}

export interface StripBar {
  /** Name shown to the left of the bar (e.g. "Leo"). */
  name?: string
  segments: StripSegment[]
}

export interface StripDiagramOptions {
  bars: StripBar[]
  /** Label on a bracket above the top bar (part-part-whole total). */
  topTotal?: string
  /** Label on a bracket to the right that spans all bars (comparison total). */
  sideTotal?: string
  ariaLabel?: string
}

function stripBody({ bars, topTotal, sideTotal }: StripDiagramOptions, x0: number, y0: number, width: number): { body: string; height: number } {
  assert(bars.length >= 1 && bars.length <= 3, `stripDiagram: 1..3 bars (got ${bars.length})`)
  assert(bars.every((b) => b.segments.length >= 1 && b.segments.length <= 12), 'stripDiagram: each bar needs 1..12 segments')
  const units = (b: StripBar) => b.segments.reduce((a, s) => a + (s.units ?? 1), 0)
  const nameW = bars.some((b) => b.name) ? 60 : 0
  const sideW = sideTotal ? 76 : 0
  const barX = x0 + nameW
  const maxUnits = Math.max(...bars.map(units))
  const unitW = (width - nameW - sideW) / maxUnits
  const barH = 38
  const barGap = 12
  let y = y0 + (topTotal ? 38 : 4)
  let body = ''
  if (topTotal) {
    const x1 = barX
    const x2 = barX + units(bars[0]) * unitW
    const xm = (x1 + x2) / 2
    const yb = y - 10
    body += path(`M${r(x1)} ${r(yb + 7)} V${r(yb)} H${r(xm - 7)} L${r(xm)} ${r(yb - 7)} L${r(xm + 7)} ${r(yb)} H${r(x2)} V${r(yb + 7)}`)
    body += text(xm, yb - 12, topTotal, { size: 15, weight: 'bold' })
  }
  const barsTop = y
  for (const bar of bars) {
    if (bar.name) body += text(barX - 8, y + barH / 2 + 5, bar.name, { size: 14, anchor: 'end' })
    let x = barX
    for (const seg of bar.segments) {
      const w = (seg.units ?? 1) * unitW
      body += rect(x, y, w, barH, SOFT_FILL)
      body += text(x + w / 2, y + barH / 2 + 6, seg.label, { size: 16, weight: 'bold' })
      x += w
    }
    y += barH + barGap
  }
  const barsBottom = y - barGap
  if (sideTotal) {
    const xs = barX + maxUnits * unitW + 10
    const ym = (barsTop + barsBottom) / 2
    body += path(`M${r(xs)} ${r(barsTop)} H${r(xs + 7)} V${r(ym - 7)} L${r(xs + 14)} ${r(ym)} L${r(xs + 7)} ${r(ym + 7)} V${r(barsBottom)} H${r(xs)}`)
    body += text(xs + 20, ym + 5, sideTotal, { size: 15, anchor: 'start', weight: 'bold' })
  }
  return { body, height: barsBottom - y0 + 6 }
}

export function stripDiagram(opts: StripDiagramOptions): string {
  const W = 360
  const { body, height } = stripBody(opts, 10, 8, W - 20)
  return svg(W, height + 14, opts.ariaLabel ?? `Strip diagram with ${opts.bars.length} bar${opts.bars.length > 1 ? 's' : ''}`, body)
}

/** Several strip diagrams stacked and labeled A, B, C, D, ... for "Which strip diagram represents...?" items. */
export function stripDiagramChoices(choices: StripDiagramOptions[], ariaLabel?: string): string {
  assert(choices.length >= 2 && choices.length <= 4, `stripDiagramChoices: 2..4 choices (got ${choices.length})`)
  const W = 360
  const letterW = 30
  let y = 8
  let body = ''
  choices.forEach((choice, i) => {
    if (i > 0) {
      body += `<line x1="10" y1="${r(y)}" x2="${W - 10}" y2="${r(y)}" stroke="currentColor" stroke-opacity="0.3" stroke-width="1"/>`
      y += 10
    }
    const part = stripBody(choice, 10 + letterW, y, W - 20 - letterW)
    body += text(18, y + part.height / 2 + 6, String.fromCharCode(65 + i), { size: 17, anchor: 'middle', weight: 'bold' })
    body += part.body
    y += part.height + 10
  })
  return svg(W, y + 4, ariaLabel ?? `${choices.length} strip diagrams labeled A to ${String.fromCharCode(64 + choices.length)}`, body)
}

// ---------------------------------------------------------------------------
// Input-output table (horizontal)
// ---------------------------------------------------------------------------

export interface IoTableOptions {
  /** Row headers, e.g. ["Input", "Output"] or ["Position", "Value"]. */
  headers: [string, string]
  inputs: string[]
  outputs: string[]
  ariaLabel?: string
}

export function ioTable({ headers, inputs, outputs, ariaLabel }: IoTableOptions): string {
  const n = inputs.length
  assert(n >= 2 && n <= 7 && outputs.length === n, `ioTable: need 2..7 columns with matching outputs (got ${n}, ${outputs.length})`)
  const longest = Math.max(...headers.map((h) => h.length))
  const headW = Math.min(124, Math.max(76, longest * 8.2 + 18))
  const cellW = Math.min(64, (340 - headW) / n)
  const rowH = 38
  const tableW = headW + n * cellW
  const W = 360
  const x0 = (W - tableW) / 2
  const y0 = 8
  let body = ''
  ;[inputs, outputs].forEach((row, ri) => {
    const y = y0 + ri * rowH
    body += rect(x0, y, headW, rowH, SOFT_FILL, 1.5)
    body += text(x0 + headW / 2, y + rowH / 2 + 5, headers[ri], { size: 14, weight: 'bold' })
    row.forEach((cell, ci) => {
      const x = x0 + headW + ci * cellW
      body += rect(x, y, cellW, rowH, 'fill:none', 1.5)
      body += text(x + cellW / 2, y + rowH / 2 + 6, cell, { size: 16, weight: cell === '?' ? 'bold' : undefined })
    })
  })
  return svg(W, y0 * 2 + rowH * 2, ariaLabel ?? `Table with rows ${headers[0]} and ${headers[1]}, ${n} columns`, body)
}

// ---------------------------------------------------------------------------
// Rectangle with labeled sides (optionally on a unit grid)
// ---------------------------------------------------------------------------

export interface RectangleFigureOptions {
  /** Horizontal side length (used for proportions; exact on a grid). */
  length: number
  /** Vertical side length. */
  width: number
  /** Label under the bottom side (e.g. "12 ft" or "?"). Omit for none. */
  lengthLabel?: string
  /** Label to the right of the right side. Omit for none. */
  widthLabel?: string
  /** Draw unit squares (length and width must be whole numbers up to 15). */
  grid?: boolean
  /** One line of text under the figure, e.g. "Perimeter = 32 ft". */
  note?: string
  ariaLabel?: string
}

export function rectangleFigure({ length, width, lengthLabel, widthLabel, grid = false, note, ariaLabel }: RectangleFigureOptions): string {
  assert(Number.isFinite(length) && Number.isFinite(width) && length > 0 && width > 0, `rectangleFigure: sides must be positive (got ${length}, ${width})`)
  if (grid) {
    assert(Number.isInteger(length) && Number.isInteger(width) && length <= 15 && width <= 15, 'rectangleFigure: grid needs whole sides up to 15')
  }
  const W = 360
  const rightRoom = widthLabel ? 76 : 16
  const maxW = W - 40 - rightRoom
  const maxH = 150
  let w: number
  let h: number
  if (grid) {
    const unit = Math.min(maxW / length, maxH / width, 40)
    w = unit * length
    h = unit * width
  } else {
    // Not to scale: keep very long or very tall rectangles readable.
    const ratio = Math.min(2.6, Math.max(0.6, length / width))
    if (ratio >= maxW / maxH) {
      w = maxW
      h = maxW / ratio
    } else {
      h = maxH
      w = maxH * ratio
    }
  }
  const x0 = 20 + (maxW - w) / 2
  const y0 = 12
  let body = rect(x0, y0, w, h, SOFT_FILL, 2.5)
  if (grid) {
    const unit = w / length
    for (let i = 1; i < length; i++) {
      body += `<line x1="${r(x0 + i * unit)}" y1="${y0}" x2="${r(x0 + i * unit)}" y2="${r(y0 + h)}" stroke="currentColor" stroke-opacity="0.55" stroke-width="1"/>`
    }
    for (let j = 1; j < width; j++) {
      body += `<line x1="${r(x0)}" y1="${r(y0 + j * unit)}" x2="${r(x0 + w)}" y2="${r(y0 + j * unit)}" stroke="currentColor" stroke-opacity="0.55" stroke-width="1"/>`
    }
  } else {
    // right-angle mark in the bottom-left corner
    const m = 12
    body += path(`M${r(x0)} ${r(y0 + h - m)} H${r(x0 + m)} V${r(y0 + h)}`, 1.5)
  }
  let bottom = y0 + h
  if (lengthLabel) {
    body += text(x0 + w / 2, y0 + h + 22, lengthLabel, { size: 15, weight: 'bold' })
    bottom += 30
  } else {
    bottom += 10
  }
  if (widthLabel) body += text(x0 + w + 10, y0 + h / 2 + 5, widthLabel, { size: 15, anchor: 'start', weight: 'bold' })
  if (note) {
    body += text(W / 2, bottom + 14, note, { size: 15 })
    bottom += 26
  }
  return svg(W, bottom + 4, ariaLabel ?? (grid ? 'A rectangle on a grid of unit squares' : 'A rectangle with labeled sides'), body)
}
