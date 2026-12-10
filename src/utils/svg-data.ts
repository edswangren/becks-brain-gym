/**
 * Data-display figure builders for TEKS 4.9: dot plots with stacked-fraction axis labels and an axis title,
 * and "which display matches?" answer-choice figures (dot plots and stem-and-leaf plots labeled A-D).
 * Conventions match src/utils/svg.ts (role="img", aria-label, currentColor, --figure-fill, no <title>).
 */
import { FILL, check, ln, numberLabel, r, svgDoc, txt } from './svg-fractions'

const LETTERS = ['A', 'B', 'C', 'D', 'E']

// ---------------------------------------------------------------------------
// Dot plot
// ---------------------------------------------------------------------------

interface DotPanelOptions {
  categories: string[]
  counts: number[]
  /** Left edge and width of the panel. */
  x0: number
  width: number
  /** Top of the panel. */
  top: number
  dotGap: number
  dotR: number
  /** Minimum number of dot rows to leave room for (keeps choice panels the same height). */
  rows: number
}

function dotPanel({ categories, counts, x0, width, top, dotGap, dotR, rows }: DotPanelOptions): { body: string; height: number } {
  const axisY = top + rows * dotGap + 8
  const slot = width / categories.length
  let body = ln(x0, axisY, x0 + width, axisY)
  categories.forEach((cat, i) => {
    const x = x0 + slot * i + slot / 2
    body += ln(x, axisY - 5, x, axisY + 5)
    body += numberLabel(x, axisY + 8, cat, 12)
    for (let k = 0; k < counts[i]; k++) {
      body += `<circle cx="${r(x)}" cy="${r(axisY - dotR - 5 - k * dotGap)}" r="${dotR}" style="${FILL}" stroke="currentColor" stroke-width="1.5"/>`
    }
  })
  const hasFrac = categories.some((c) => c.includes('/'))
  return { body, height: axisY - top + (hasFrac ? 36 : 26) }
}

function checkDots(categories: string[], counts: number[], max: number): void {
  check(categories.length > 0 && categories.length <= 10, 'dot plot: 1..10 categories')
  check(categories.length === counts.length, 'dot plot: categories and counts must be the same length')
  check(counts.every((c) => Number.isInteger(c) && c >= 0 && c <= max), `dot plot: counts must be integers 0..${max}`)
}

export interface DataDotPlotOptions {
  categories: string[]
  counts: number[]
  title?: string
  /** Text under the axis, e.g. "Length (inches)". */
  axisLabel?: string
  ariaLabel?: string
}

export function dataDotPlot({ categories, counts, title, axisLabel, ariaLabel }: DataDotPlotOptions): string {
  checkDots(categories, counts, 12)
  const W = 360
  const top = title ? 34 : 10
  let body = title ? txt(W / 2, 22, title, { size: 15, weight: 'bold' }) : ''
  const panel = dotPanel({ categories, counts, x0: 16, width: W - 32, top, dotGap: 16, dotR: 6, rows: Math.max(...counts, 1) })
  body += panel.body
  let H = top + panel.height
  if (axisLabel) {
    body += txt(W / 2, H + 12, axisLabel, { size: 13, weight: 'bold' })
    H += 20
  }
  return svgDoc(W, H + 4, ariaLabel ?? `Dot plot${title ? ` titled ${title}` : ''} over ${categories.join(', ')}`, body)
}

export interface DotPlotChoicesOptions {
  categories: string[]
  /** Dot counts for each answer choice, in display order (A, B, C, ...). */
  options: number[][]
  axisLabel?: string
  ariaLabel?: string
}

/** Answer choices that are dot plots: compact plots stacked and labeled A, B, C, D. */
export function dotPlotChoices({ categories, options, axisLabel, ariaLabel }: DotPlotChoicesOptions): string {
  check(options.length >= 2 && options.length <= 5, 'dotPlotChoices: 2..5 options')
  options.forEach((o) => checkDots(categories, o, 8))
  const W = 360
  const rows = Math.max(...options.flat(), 1)
  let y = 6
  let body = ''
  options.forEach((counts, i) => {
    const panel = dotPanel({ categories, counts, x0: 44, width: W - 56, top: y, dotGap: 12, dotR: 5, rows })
    body += txt(16, y + panel.height / 2 - 4, LETTERS[i], { size: 18, weight: 'bold' })
    body += panel.body
    y += panel.height
    if (axisLabel) {
      body += txt(44 + (W - 56) / 2, y + 10, axisLabel, { size: 11 })
      y += 16
    }
    if (i < options.length - 1) {
      body += `<line x1="8" y1="${r(y + 4)}" x2="${W - 8}" y2="${r(y + 4)}" stroke="currentColor" stroke-opacity="0.25" stroke-width="1"/>`
      y += 10
    }
  })
  return svgDoc(W, y + 6, ariaLabel ?? `${options.length} dot plots labeled ${LETTERS.slice(0, options.length).join(', ')}`, body)
}

// ---------------------------------------------------------------------------
// Stem-and-leaf choices
// ---------------------------------------------------------------------------

export interface StemRows {
  stems: number[]
  leaves: number[][]
}

/** Stem-and-leaf rows (tens | ones) for whole numbers, covering every stem from `fromStem` to `toStem`. */
export function stemRows(values: number[], fromStem?: number, toStem?: number): StemRows {
  check(values.length > 0 && values.every((v) => Number.isInteger(v) && v >= 0 && v < 1000), 'stemRows: values must be whole numbers 0..999')
  const sorted = [...values].sort((a, b) => a - b)
  const lo = fromStem ?? Math.floor(sorted[0] / 10)
  const hi = toStem ?? Math.floor(sorted[sorted.length - 1] / 10)
  const stems: number[] = []
  const leaves: number[][] = []
  for (let s = lo; s <= hi; s++) {
    stems.push(s)
    leaves.push(sorted.filter((v) => Math.floor(v / 10) === s).map((v) => v % 10))
  }
  return { stems, leaves }
}

function stemPanel(rows: StemRows, x0: number, top: number, width: number): { body: string; height: number } {
  const rowH = 22
  const stemW = 34
  let body = txt(x0 + stemW / 2, top + 14, 'Stem', { size: 11, weight: 'bold' })
  body += txt(x0 + stemW + 8, top + 14, 'Leaf', { size: 11, weight: 'bold', anchor: 'start' })
  const y0 = top + 20
  rows.stems.forEach((s, i) => {
    const y = y0 + i * rowH
    body += txt(x0 + stemW / 2, y + 16, String(s), { size: 14 })
    body += txt(x0 + stemW + 8, y + 16, rows.leaves[i].join(' '), { size: 14, anchor: 'start' })
  })
  const h = 20 + rows.stems.length * rowH
  body += ln(x0 + stemW, top + 2, x0 + stemW, top + h, 2)
  body += ln(x0, y0, x0 + width, y0, 1.5)
  return { body, height: h }
}

export interface StemLeafChoicesOptions {
  options: StemRows[]
  /** Key text shown once, e.g. "Key: 3 | 4 = 34". */
  keyText: string
  ariaLabel?: string
}

/** Answer choices that are stem-and-leaf plots, in a 2-column grid labeled A-D, with one shared key. */
export function stemLeafChoices({ options, keyText, ariaLabel }: StemLeafChoicesOptions): string {
  check(options.length >= 2 && options.length <= 4, 'stemLeafChoices: 2..4 options')
  for (const o of options) {
    check(o.stems.length > 0 && o.stems.length === o.leaves.length && o.stems.length <= 8, 'stemLeafChoices: bad rows')
    check(o.leaves.every((l) => l.length <= 9), 'stemLeafChoices: at most 9 leaves per stem')
  }
  const W = 360
  const colW = 170
  const maxRows = Math.max(...options.map((o) => o.stems.length))
  const cellH = 20 + maxRows * 22 + 14
  let body = ''
  options.forEach((o, i) => {
    const col = i % 2
    const row = Math.floor(i / 2)
    const x = 10 + col * (colW + 0)
    const y = 6 + row * cellH
    body += `<rect x="${x + 2}" y="${y}" width="${colW - 6}" height="${cellH - 8}" rx="8" fill="none" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.5"/>`
    body += txt(x + 16, y + 22, LETTERS[i], { size: 18, weight: 'bold' })
    body += stemPanel(o, x + 34, y + 4, colW - 46).body
  })
  const rowsUsed = Math.ceil(options.length / 2)
  const H = 6 + rowsUsed * cellH + 18
  body += txt(W / 2, H - 8, keyText, { size: 13 })
  return svgDoc(W, H, ariaLabel ?? `${options.length} stem-and-leaf plots labeled ${LETTERS.slice(0, options.length).join(', ')}`, body)
}
