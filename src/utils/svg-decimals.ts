/**
 * Figure builders for decimals, money, and money tables (TEKS 4.2E–G, 4.10).
 * Same conventions as src/utils/svg.ts: role="img" + aria-label, currentColor strokes and text,
 * --figure-fill for shading, no <title>, RangeError on bad input.
 */
import { escapeXml } from './svg'

const FILL = 'fill:var(--figure-fill,#93c5fd)'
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

function text(x: number, y: number, content: string, size = 14, anchor: 'start' | 'middle' | 'end' = 'middle', weight?: string): string {
  const w = weight ? ` font-weight="${weight}"` : ''
  return `<text x="${r(x)}" y="${r(y)}" font-size="${size}" text-anchor="${anchor}" fill="currentColor" ${FONT}${w}>${escapeXml(content)}</text>`
}

function assert(cond: boolean, msg: string): asserts cond {
  if (!cond) throw new RangeError(msg)
}

// ---------------------------------------------------------------------------
// Hundredths grids
// ---------------------------------------------------------------------------

export interface HundredthsGridsOptions {
  /** Total shaded hundredths across all grids, e.g. 137 = one full grid and 37 squares of the next. */
  shaded: number
  /** Grids to draw (1..3). Default: enough to hold `shaded`, at least 1. */
  grids?: number
  ariaLabel?: string
}

/**
 * 10×10 grids, each one whole. Squares shade column by column (top to bottom, then left to right),
 * so full columns show tenths and the partial column shows hundredths.
 */
export function hundredthsGrids({ shaded, grids, ariaLabel }: HundredthsGridsOptions): string {
  const n = grids ?? Math.max(1, Math.ceil(shaded / 100))
  assert(Number.isInteger(n) && n >= 1 && n <= 3, `hundredthsGrids: grids must be 1..3 (got ${n})`)
  assert(Number.isInteger(shaded) && shaded >= 0 && shaded <= n * 100, `hundredthsGrids: shaded must be 0..${n * 100} (got ${shaded})`)
  const S = n === 1 ? 200 : n === 2 ? 156 : 104
  const gap = 16
  const pad = 8
  const W = n * S + (n - 1) * gap + pad * 2
  const H = S + pad * 2
  const cell = S / 10
  let body = ''
  for (let g = 0; g < n; g++) {
    const x0 = pad + g * (S + gap)
    const inThis = Math.max(0, Math.min(100, shaded - g * 100))
    // full columns as one rect each, then the partial column
    const fullCols = Math.floor(inThis / 10)
    if (fullCols) body += `<rect x="${r(x0)}" y="${pad}" width="${r(fullCols * cell)}" height="${r(S)}" style="${FILL}"/>`
    const extra = inThis % 10
    if (extra) body += `<rect x="${r(x0 + fullCols * cell)}" y="${pad}" width="${r(cell)}" height="${r(extra * cell)}" style="${FILL}"/>`
    for (let k = 1; k < 10; k++) {
      const x = x0 + k * cell
      const y = pad + k * cell
      body += `<line x1="${r(x)}" y1="${pad}" x2="${r(x)}" y2="${r(pad + S)}" stroke="currentColor" stroke-width="1"/>`
      body += `<line x1="${r(x0)}" y1="${r(y)}" x2="${r(x0 + S)}" y2="${r(y)}" stroke="currentColor" stroke-width="1"/>`
    }
    body += `<rect x="${r(x0)}" y="${pad}" width="${r(S)}" height="${r(S)}" fill="none" stroke="currentColor" stroke-width="2"/>`
  }
  const desc = n === 1
    ? 'A hundredths grid: one whole split into 100 equal squares, some shaded'
    : `${n} hundredths grids, each one whole split into 100 equal squares, some shaded`
  return svg(W, H, ariaLabel ?? desc, body)
}

// ---------------------------------------------------------------------------
// Money picture
// ---------------------------------------------------------------------------

export interface MoneyPictureOptions {
  dollars?: number
  quarters?: number
  dimes?: number
  nickels?: number
  pennies?: number
  ariaLabel?: string
}

const COINS = [
  { key: 'quarters', label: '25¢', radius: 17 },
  { key: 'dimes', label: '10¢', radius: 13 },
  { key: 'nickels', label: '5¢', radius: 15 },
  { key: 'pennies', label: '1¢', radius: 14 },
] as const

/**
 * One-dollar bills and coins, each denomination on its own row (wrapping when long).
 * Coins show their value so the figure tests decimals, not coin recognition.
 */
export function moneyPicture(opts: MoneyPictureOptions): string {
  const { dollars = 0, ariaLabel } = opts
  const counts = { dollars, quarters: opts.quarters ?? 0, dimes: opts.dimes ?? 0, nickels: opts.nickels ?? 0, pennies: opts.pennies ?? 0 }
  for (const [k, v] of Object.entries(counts)) {
    assert(Number.isInteger(v) && v >= 0 && v <= 20, `moneyPicture: ${k} must be 0..20 (got ${v})`)
  }
  assert(Object.values(counts).some((v) => v > 0), 'moneyPicture: nothing to draw')
  const W = 360
  const left = 10
  const right = W - 10
  let y = 8
  let body = ''

  if (dollars) {
    const bw = 66
    const bh = 34
    let x = left
    for (let i = 0; i < dollars; i++) {
      if (x + bw > right) {
        x = left
        y += bh + 8
      }
      body += `<rect x="${r(x)}" y="${r(y)}" width="${bw}" height="${bh}" rx="4" style="${FILL}" stroke="currentColor" stroke-width="2"/>`
      body += `<rect x="${r(x + 5)}" y="${r(y + 5)}" width="${bw - 10}" height="${bh - 10}" rx="2" fill="none" stroke="currentColor" stroke-width="1"/>`
      body += text(x + bw / 2, y + bh / 2 + 5, '$1', 14, 'middle', 'bold')
      x += bw + 6
    }
    y += bh + 10
  }

  for (const c of COINS) {
    const count = counts[c.key]
    if (!count) continue
    const d = c.radius * 2
    let x = left
    for (let i = 0; i < count; i++) {
      if (x + d > right) {
        x = left
        y += d + 6
      }
      body += `<circle cx="${r(x + c.radius)}" cy="${r(y + c.radius)}" r="${c.radius}" fill="none" stroke="currentColor" stroke-width="2"/>`
      body += text(x + c.radius, y + c.radius + 4, c.label, c.radius >= 15 ? 11 : 10, 'middle', 'bold')
      x += d + 6
    }
    y += d + 10
  }

  return svg(W, y, ariaLabel ?? 'Picture of one-dollar bills and coins', body)
}

// ---------------------------------------------------------------------------
// Data table (any number of columns)
// ---------------------------------------------------------------------------

export interface DataTableOptions {
  headers: string[]
  rows: string[][]
  /** Column widths in px. Default: first column 130, the rest share the remaining ~210. */
  colWidths?: number[]
  title?: string
  ariaLabel?: string
}

/** A simple table: shaded header row, first column centered, other columns centered too. */
export function dataTable({ headers, rows, colWidths, title, ariaLabel }: DataTableOptions): string {
  assert(headers.length >= 2, 'dataTable: need at least 2 columns')
  assert(rows.length > 0 && rows.every((row) => row.length === headers.length), 'dataTable: every row needs one cell per header')
  const widths = colWidths ?? [130, ...headers.slice(1).map(() => Math.floor(210 / (headers.length - 1)))]
  assert(widths.length === headers.length && widths.every((w) => w > 0), 'dataTable: colWidths must match headers')
  const rowH = 28
  const x0 = 10
  const W = widths.reduce((a, b) => a + b, 0) + x0 * 2
  const top = title ? 34 : 8
  const all = [headers, ...rows]
  const H = top + rowH * all.length + 8
  let body = title ? text(W / 2, 22, title, 15, 'middle', 'bold') : ''
  all.forEach((row, ri) => {
    const y = top + ri * rowH
    let x = x0
    row.forEach((cell, ci) => {
      const w = widths[ci]
      const style = ri === 0 ? FILL : 'fill:none'
      body += `<rect x="${x}" y="${y}" width="${w}" height="${rowH}" style="${style}" stroke="currentColor" stroke-width="1.5"/>`
      body += text(x + w / 2, y + 19, cell, 13, 'middle', ri === 0 ? 'bold' : undefined)
      x += w
    })
  })
  return svg(W, H, ariaLabel ?? `Table${title ? ` titled ${title}` : ''} with ${rows.length} rows and ${headers.length} columns`, body)
}
