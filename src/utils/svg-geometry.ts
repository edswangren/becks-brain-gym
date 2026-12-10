/**
 * Geometry figure builders for TEKS 4.6 / 4.7 templates (protractor, rays and angle arcs,
 * grid polygons with symmetry lines, line/ray/segment sketches, circle sectors, lettered panels).
 *
 * Same conventions as src/utils/svg.ts:
 * - Every builder returns one <svg> with role="img", a numeric viewBox and an aria-label.
 * - Strokes/text use currentColor; shading uses the --figure-fill token.
 * - No <title> (hover tooltips could leak answers). Default aria-labels never state the answer.
 * - Bad input throws RangeError so template bugs surface in tests.
 * Figures are drawn to scale: angles and parallel/perpendicular sides in the picture are exactly
 * what the template says they are.
 */
import type { Pt } from './strand3-helpers'

export const FIG_FILL = 'fill:var(--figure-fill,#93c5fd)'
const FONT = 'font-family="system-ui, sans-serif"'

/** Round coordinates so output stays short and deterministic. */
export function rd(n: number): number {
  const v = Math.round(n * 100) / 100
  return Object.is(v, -0) ? 0 : v
}

export function figAssert(cond: boolean, msg: string): asserts cond {
  if (!cond) throw new RangeError(msg)
}

export function escXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
}

export function svgRoot(width: number, height: number, ariaLabel: string, body: string): string {
  const w = rd(width)
  const h = rd(height)
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" ` +
    `role="img" aria-label="${escXml(ariaLabel)}">${body}</svg>`
  )
}

export interface TextOpts {
  size?: number
  anchor?: 'start' | 'middle' | 'end'
  weight?: string
  /** Degrees clockwise about (x, y). */
  rotate?: number
  opacity?: number
}

/** Text centered vertically on y. */
export function svgText(x: number, y: number, content: string, opts: TextOpts = {}): string {
  const { size = 14, anchor = 'middle', weight, rotate, opacity } = opts
  const extra =
    (weight ? ` font-weight="${weight}"` : '') +
    (rotate ? ` transform="rotate(${rd(rotate)} ${rd(x)} ${rd(y)})"` : '') +
    (opacity !== undefined ? ` fill-opacity="${opacity}"` : '')
  return `<text x="${rd(x)}" y="${rd(y)}" font-size="${size}" text-anchor="${anchor}" dominant-baseline="central" fill="currentColor" ${FONT}${extra}>${escXml(content)}</text>`
}

export interface LineOpts {
  width?: number
  dash?: string
  opacity?: number
}

export function svgLine(x1: number, y1: number, x2: number, y2: number, opts: LineOpts = {}): string {
  const { width = 2, dash, opacity } = opts
  const extra = (dash ? ` stroke-dasharray="${dash}"` : '') + (opacity !== undefined ? ` stroke-opacity="${opacity}"` : '')
  return `<line x1="${rd(x1)}" y1="${rd(y1)}" x2="${rd(x2)}" y2="${rd(y2)}" stroke="currentColor" stroke-width="${width}" stroke-linecap="round"${extra}/>`
}

export function svgDot(x: number, y: number, radius = 3.5): string {
  return `<circle cx="${rd(x)}" cy="${rd(y)}" r="${radius}" fill="currentColor"/>`
}

/** Filled arrowhead with its tip at (x, y), pointing in screen direction (dx, dy). */
export function arrowHead(x: number, y: number, dx: number, dy: number, size = 10): string {
  const len = Math.hypot(dx, dy)
  figAssert(len > 0, 'arrowHead: zero direction')
  const ux = dx / len
  const uy = dy / len
  const bx = x - ux * size
  const by = y - uy * size
  const px = -uy * (size / 2)
  const py = ux * (size / 2)
  return `<path d="M${rd(x)} ${rd(y)} L${rd(bx + px)} ${rd(by + py)} L${rd(bx - px)} ${rd(by - py)} Z" fill="currentColor"/>`
}

const toRad = (deg: number) => (deg * Math.PI) / 180

/** A figure body plus its size, so it can be placed in panels. */
export interface Drawing {
  w: number
  h: number
  body: string
}

// ---------------------------------------------------------------------------
// Protractor
// ---------------------------------------------------------------------------

export interface ProtractorOptions {
  /** Ray directions in whole degrees, 0 = right end of the baseline, 180 = left end. */
  rays?: number[]
  /** Label at the far end of each ray (same order as rays). */
  rayLabels?: string[]
  /** Label under the center (the vertex). */
  vertexLabel?: string
  /** Labeled dots just outside the rim (for "which point makes a 65° angle?"). */
  rimPoints?: { deg: number; label: string }[]
  ariaLabel?: string
}

/**
 * A real two-scale protractor: 1° ticks, labels every 10°. The inner scale reads 0 at the right end
 * of the baseline; the outer scale reads 0 at the left end. Rays are drawn on top from the center.
 */
export function protractor({ rays = [], rayLabels = [], vertexLabel, rimPoints = [], ariaLabel }: ProtractorOptions = {}): string {
  for (const d of [...rays, ...rimPoints.map((p) => p.deg)]) {
    figAssert(Number.isFinite(d) && d >= 0 && d <= 180, `protractor: direction must be 0..180 (got ${d})`)
  }
  figAssert(rayLabels.length === 0 || rayLabels.length === rays.length, 'protractor: rayLabels must match rays')
  const W = 360
  const cx = 180
  const cy = 184
  const R = 140
  const P = (rho: number, deg: number): [number, number] => [cx + rho * Math.cos(toRad(deg)), cy - rho * Math.sin(toRad(deg))]

  let body = `<path d="M${cx - R} ${cy} A${R} ${R} 0 0 1 ${cx + R} ${cy} Z" style="${FIG_FILL};fill-opacity:0.18" stroke="currentColor" stroke-width="1.5"/>`
  body += `<path d="M${cx - 30} ${cy} A30 30 0 0 1 ${cx + 30} ${cy}" fill="none" stroke="currentColor" stroke-width="1" stroke-opacity="0.6"/>`
  for (let d = 0; d <= 180; d++) {
    const len = d % 10 === 0 ? 14 : d % 5 === 0 ? 9 : 5
    const [x1, y1] = P(R, d)
    const [x2, y2] = P(R - len, d)
    body += svgLine(x1, y1, x2, y2, { width: d % 10 === 0 ? 1.2 : 0.7 })
  }
  for (let d = 0; d <= 180; d += 10) {
    // At each end only the scale's "0" is printed (a "180" there would collide with the 170 label).
    // End labels sit just above the baseline, like on a real protractor.
    const lift = d === 0 || d === 180 ? -5 : 0
    if (d !== 0) {
      const [ox, oy] = P(R - 24, d)
      body += svgText(ox, oy + lift, String(180 - d), { size: 10.5, rotate: 90 - d })
    }
    if (d !== 180) {
      const [ix, iy] = P(R - 40, d)
      body += svgText(ix, iy + lift, String(d), { size: 9, rotate: 90 - d, opacity: 0.85 })
    }
  }
  body += svgLine(cx - R, cy, cx + R, cy, { width: 1.5 })
  body += svgLine(cx, cy, cx, cy - 8, { width: 1 })

  for (const p of rimPoints) {
    const [x, y] = P(R + 6, p.deg)
    body += svgDot(x, y, 3.5)
    const [lx, ly] = P(R + 20, p.deg)
    body += svgText(lx, ly, p.label, { size: 14, weight: 'bold' })
  }
  rays.forEach((d, i) => {
    const [x, y] = P(R + 14, d)
    body += svgLine(cx, cy, x, y, { width: 2.5 })
    body += arrowHead(x, y, Math.cos(toRad(d)), -Math.sin(toRad(d)))
    if (rayLabels[i]) {
      const [lx, ly] = P(R + 27, d)
      body += svgText(lx, ly, rayLabels[i], { size: 15, weight: 'bold' })
    }
  })
  body += svgDot(cx, cy, 3)
  if (vertexLabel) body += svgText(cx, cy + 16, vertexLabel, { size: 15, weight: 'bold' })
  const desc = rays.length ? `A protractor placed on an angle with ${rays.length} ${rays.length === 1 ? 'ray' : 'rays'}` : 'A protractor'
  return svgRoot(W, cy + 28, ariaLabel ?? desc, body)
}

// ---------------------------------------------------------------------------
// Rays from one vertex, with angle arcs (angles, adjacent angles)
// ---------------------------------------------------------------------------

export interface AngleArc {
  /** Start direction in degrees (counterclockwise from pointing right). */
  from: number
  /** End direction; to > from. */
  to: number
  /** "35°", "?", "x"... */
  label?: string
  /** Arc radius in px. Default 38. */
  radius?: number
  /** Draw a right-angle square instead of an arc (requires to - from = 90). */
  rightMark?: boolean
  /** Put the label just outside the arc at this direction (degrees) instead of inside at the middle. */
  labelAt?: number
}

export interface RaysOptions {
  /** Ray directions in degrees (counterclockwise from pointing right). */
  rays: number[]
  arcs?: AngleArc[]
  rayLabels?: string[]
  vertexLabel?: string
  /** Ray length in px. Default 130. */
  length?: number
  ariaLabel?: string
}

export function raysDrawing({ rays, arcs = [], rayLabels = [], vertexLabel, length = 130 }: RaysOptions): Drawing {
  figAssert(rays.length > 0, 'rays: need at least one ray')
  figAssert(rayLabels.length === 0 || rayLabels.length === rays.length, 'rays: rayLabels must match rays')
  for (const a of arcs) {
    figAssert(a.to > a.from && a.to - a.from < 360, `rays: arc must have 0 < to - from < 360 (got ${a.from}..${a.to})`)
    if (a.rightMark) figAssert(Math.abs(a.to - a.from - 90) < 1e-9, 'rays: rightMark needs a 90° arc')
  }
  const L = length
  // y-up coordinates around the vertex at (0, 0); flipped when drawn
  const pts: [number, number][] = [[0, 0]]
  const dir = (deg: number): [number, number] => [Math.cos(toRad(deg)), Math.sin(toRad(deg))]
  rays.forEach((d) => {
    const [ux, uy] = dir(d)
    pts.push([ux * L, uy * L], [ux * (L + 18), uy * (L + 18)])
  })
  const arcLabelPos = arcs.map((a) => {
    const span = a.to - a.from
    const r = a.radius ?? 38
    const lr = a.labelAt !== undefined ? r + 18 : Math.min(Math.max(r + 22, 22 / Math.sin(toRad(Math.min(span, 179) / 2))), L - 8)
    const [ux, uy] = dir(a.labelAt ?? a.from + span / 2)
    const p: [number, number] = [ux * lr, uy * lr]
    if (a.label) pts.push([p[0] - 16, p[1] - 10], [p[0] + 16, p[1] + 10])
    return p
  })
  if (vertexLabel) pts.push([0, -22])
  const m = 14
  const minX = Math.min(...pts.map((p) => p[0])) - m
  const maxX = Math.max(...pts.map((p) => p[0])) + m
  const minY = Math.min(...pts.map((p) => p[1])) - m
  const maxY = Math.max(...pts.map((p) => p[1])) + m
  const w = Math.max(maxX - minX, 300)
  const h = maxY - minY
  const ox = -minX + (w - (maxX - minX)) / 2
  const X = (x: number) => x + ox
  const Y = (y: number) => maxY - y

  let body = ''
  for (const a of arcs) {
    const r = a.radius ?? 38
    if (a.rightMark) {
      const [ux, uy] = dir(a.from)
      const [vx, vy] = dir(a.to)
      const s = 16
      body += `<path d="M${rd(X(ux * s))} ${rd(Y(uy * s))} L${rd(X((ux + vx) * s))} ${rd(Y((uy + vy) * s))} L${rd(X(vx * s))} ${rd(Y(vy * s))}" fill="none" stroke="currentColor" stroke-width="2"/>`
    } else {
      const [ux, uy] = dir(a.from)
      const [vx, vy] = dir(a.to)
      const large = a.to - a.from > 180 ? 1 : 0
      body += `<path d="M${rd(X(ux * r))} ${rd(Y(uy * r))} A${r} ${r} 0 ${large} 0 ${rd(X(vx * r))} ${rd(Y(vy * r))}" fill="none" stroke="currentColor" stroke-width="2"/>`
    }
  }
  rays.forEach((d, i) => {
    const [ux, uy] = dir(d)
    body += svgLine(X(0), Y(0), X(ux * L), Y(uy * L), { width: 2.5 })
    body += arrowHead(X(ux * L), Y(uy * L), ux, -uy)
    if (rayLabels[i]) body += svgText(X(ux * (L + 14)), Y(uy * (L + 14)), rayLabels[i], { size: 15, weight: 'bold' })
  })
  arcs.forEach((a, i) => {
    if (a.label) body += svgText(X(arcLabelPos[i][0]), Y(arcLabelPos[i][1]), a.label, { size: 15, weight: 'bold' })
  })
  body += svgDot(X(0), Y(0), 3.5)
  if (vertexLabel) body += svgText(X(0), Y(-14), vertexLabel, { size: 15, weight: 'bold' })
  return { w, h, body }
}

export function raysFigure(opts: RaysOptions): string {
  const d = raysDrawing(opts)
  return svgRoot(d.w, d.h, opts.ariaLabel ?? `An angle figure with ${opts.rays.length} rays from one point`, d.body)
}

// ---------------------------------------------------------------------------
// Polygons (optionally on a grid), symmetry lines, vertex labels
// ---------------------------------------------------------------------------

export interface DashedLine {
  /** A point the line passes through (polygon coordinates). */
  through: readonly [number, number]
  /** Direction in degrees. */
  angle: number
}

export interface PolygonOptions {
  /** Vertices in order, y pointing up. Use integer coordinates when grid is on. */
  points: readonly Pt[]
  /** Light square grid behind the shape (1 unit squares). */
  grid?: boolean
  vertexLabels?: string[]
  dashedLines?: DashedLine[]
  /** Mark interior right angles with a small square. */
  markRightAngles?: boolean
  /** Text inside each corner, e.g. "35°" ('' to skip). Convex polygons only. */
  angleLabels?: string[]
  maxWidth?: number
  maxHeight?: number
  /** Max px per unit. */
  maxUnit?: number
  ariaLabel?: string
}

/** Clip the infinite line through p with direction d to a box; returns null if it misses. */
export function clipLine(p: readonly [number, number], deg: number, box: { x0: number; x1: number; y0: number; y1: number }): [[number, number], [number, number]] | null {
  const dx = Math.cos(toRad(deg))
  const dy = Math.sin(toRad(deg))
  let t0 = -Infinity
  let t1 = Infinity
  const clip = (pd: number, lo: number, hi: number, dd: number) => {
    if (Math.abs(dd) < 1e-12) return pd >= lo && pd <= hi
    let a = (lo - pd) / dd
    let b = (hi - pd) / dd
    if (a > b) [a, b] = [b, a]
    t0 = Math.max(t0, a)
    t1 = Math.min(t1, b)
    return true
  }
  if (!clip(p[0], box.x0, box.x1, dx) || !clip(p[1], box.y0, box.y1, dy) || t0 > t1) return null
  return [[p[0] + dx * t0, p[1] + dy * t0], [p[0] + dx * t1, p[1] + dy * t1]]
}

export function polygonDrawing({ points, grid = false, vertexLabels, dashedLines = [], markRightAngles = false, angleLabels, maxWidth = 340, maxHeight = 240, maxUnit = 42 }: PolygonOptions): Drawing {
  figAssert(points.length >= 3, 'polygon: need at least 3 points')
  figAssert(points.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1])), 'polygon: points must be finite')
  figAssert(!vertexLabels || vertexLabels.length === points.length, 'polygon: vertexLabels must match points')
  figAssert(!angleLabels || angleLabels.length === points.length, 'polygon: angleLabels must match points')
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  let x0 = Math.min(...xs)
  let x1 = Math.max(...xs)
  let y0 = Math.min(...ys)
  let y1 = Math.max(...ys)
  const pad = grid ? 1 : dashedLines.length ? 0.35 * Math.max(x1 - x0, y1 - y0) : 0
  if (grid) {
    x0 = Math.floor(x0) - pad
    x1 = Math.ceil(x1) + pad
    y0 = Math.floor(y0) - pad
    y1 = Math.ceil(y1) + pad
  } else {
    x0 -= pad
    x1 += pad
    y0 -= pad
    y1 += pad
  }
  const m = vertexLabels ? 24 : 12
  const unit = Math.min(maxUnit, (maxWidth - 2 * m) / (x1 - x0), (maxHeight - 2 * m) / (y1 - y0))
  const w = (x1 - x0) * unit + 2 * m
  const h = (y1 - y0) * unit + 2 * m
  const X = (x: number) => m + (x - x0) * unit
  const Y = (y: number) => m + (y1 - y) * unit

  let body = ''
  if (grid) {
    for (let x = x0; x <= x1 + 1e-9; x++) body += svgLine(X(x), Y(y0), X(x), Y(y1), { width: 1, opacity: 0.18 })
    for (let y = y0; y <= y1 + 1e-9; y++) body += svgLine(X(x0), Y(y), X(x1), Y(y), { width: 1, opacity: 0.18 })
  }
  const ptsAttr = points.map((p) => `${rd(X(p[0]))},${rd(Y(p[1]))}`).join(' ')
  body += `<polygon points="${ptsAttr}" style="${FIG_FILL};fill-opacity:0.5" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>`

  if (markRightAngles) {
    const n = points.length
    points.forEach((p, i) => {
      const prev = points[(i - 1 + n) % n]
      const next = points[(i + 1) % n]
      const ax = X(prev[0]) - X(p[0])
      const ay = Y(prev[1]) - Y(p[1])
      const bx = X(next[0]) - X(p[0])
      const by = Y(next[1]) - Y(p[1])
      const la = Math.hypot(ax, ay)
      const lb = Math.hypot(bx, by)
      if (Math.abs((ax * bx + ay * by) / (la * lb)) > 1e-6) return
      const s = 12
      const px = X(p[0])
      const py = Y(p[1])
      const u = [(ax / la) * s, (ay / la) * s]
      const v = [(bx / lb) * s, (by / lb) * s]
      body += `<path d="M${rd(px + u[0])} ${rd(py + u[1])} L${rd(px + u[0] + v[0])} ${rd(py + u[1] + v[1])} L${rd(px + v[0])} ${rd(py + v[1])}" fill="none" stroke="currentColor" stroke-width="1.5"/>`
    })
  }

  if (angleLabels) {
    const n = points.length
    points.forEach((p, i) => {
      if (!angleLabels[i]) return
      const prev = points[(i - 1 + n) % n]
      const next = points[(i + 1) % n]
      const ax = X(prev[0]) - X(p[0])
      const ay = Y(prev[1]) - Y(p[1])
      const bx = X(next[0]) - X(p[0])
      const by = Y(next[1]) - Y(p[1])
      const la = Math.hypot(ax, ay)
      const lb = Math.hypot(bx, by)
      const ux = ax / la + bx / lb
      const uy = ay / la + by / lb
      const lu = Math.hypot(ux, uy)
      const half = Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by) / (la * lb)))) / 2
      const dist = Math.min(Math.max(17 / Math.sin(half), 26), 90)
      body += svgText(X(p[0]) + (ux / lu) * dist, Y(p[1]) + (uy / lu) * dist, angleLabels[i], { size: 13, weight: 'bold' })
    })
  }

  const box = { x0, x1, y0, y1 }
  for (const dl of dashedLines) {
    const seg = clipLine(dl.through, dl.angle, box)
    figAssert(seg !== null, 'polygon: dashed line misses the figure')
    body += svgLine(X(seg[0][0]), Y(seg[0][1]), X(seg[1][0]), Y(seg[1][1]), { width: 2.5, dash: '9 6' })
  }

  if (vertexLabels) {
    const cxp = xs.reduce((a, b) => a + b, 0) / xs.length
    const cyp = ys.reduce((a, b) => a + b, 0) / ys.length
    points.forEach((p, i) => {
      const dx = X(p[0]) - X(cxp)
      const dy = Y(p[1]) - Y(cyp)
      const len = Math.hypot(dx, dy) || 1
      body += svgDot(X(p[0]), Y(p[1]), 3)
      body += svgText(X(p[0]) + (dx / len) * 15, Y(p[1]) + (dy / len) * 15, vertexLabels[i], { size: 15, weight: 'bold' })
    })
  }
  return { w, h, body }
}

export function polygonFigure(opts: PolygonOptions): string {
  const d = polygonDrawing({ maxHeight: 220, ...opts })
  // narrow shapes get side padding so the figure isn't blown up to full width (and very tall) on screen
  const minW = 320
  if (d.w < minW) {
    d.body = `<g transform="translate(${rd((minW - d.w) / 2)} 0)">${d.body}</g>`
    d.w = minW
  }
  const desc = `A ${opts.points.length}-sided shape${opts.grid ? ' on a grid' : ''}${opts.dashedLines?.length ? ' with a dashed line' : ''}`
  return svgRoot(d.w, d.h, opts.ariaLabel ?? desc, d.body)
}

// ---------------------------------------------------------------------------
// Points, lines, rays, segments (free-form sketch in px coordinates)
// ---------------------------------------------------------------------------

export interface SketchItem {
  kind: 'line' | 'ray' | 'segment'
  /** For a ray, the endpoint. */
  from: [number, number]
  /** For a ray, the direction it goes forever. */
  to: [number, number]
}

export interface SketchLabel {
  at: [number, number]
  text: string
  /** Draw a dot at `at` and offset the text by (dx, dy). */
  dot?: boolean
  dx?: number
  dy?: number
  size?: number
  anchor?: 'start' | 'middle' | 'end'
}

export interface SketchOptions {
  items: SketchItem[]
  labels?: SketchLabel[]
  /** Right-angle marks: corner plus two unit directions (screen coords). */
  rightMarks?: { at: [number, number]; d1: [number, number]; d2: [number, number] }[]
  width?: number
  height?: number
  ariaLabel?: string
}

export function lineSketch({ items, labels = [], rightMarks = [], width = 360, height = 200, ariaLabel }: SketchOptions): string {
  figAssert(items.length > 0, 'lineSketch: need at least one item')
  let body = ''
  for (const it of items) {
    const [x1, y1] = it.from
    const [x2, y2] = it.to
    figAssert(x1 !== x2 || y1 !== y2, 'lineSketch: zero-length item')
    body += svgLine(x1, y1, x2, y2, { width: 2.5 })
    if (it.kind === 'line') {
      body += arrowHead(x2, y2, x2 - x1, y2 - y1) + arrowHead(x1, y1, x1 - x2, y1 - y2)
    } else if (it.kind === 'ray') {
      body += svgDot(x1, y1, 4) + arrowHead(x2, y2, x2 - x1, y2 - y1)
    } else {
      body += svgDot(x1, y1, 4) + svgDot(x2, y2, 4)
    }
  }
  for (const m of rightMarks) {
    const s = 14
    const [px, py] = m.at
    const u = [m.d1[0] * s, m.d1[1] * s]
    const v = [m.d2[0] * s, m.d2[1] * s]
    body += `<path d="M${rd(px + u[0])} ${rd(py + u[1])} L${rd(px + u[0] + v[0])} ${rd(py + u[1] + v[1])} L${rd(px + v[0])} ${rd(py + v[1])}" fill="none" stroke="currentColor" stroke-width="1.5"/>`
  }
  for (const l of labels) {
    if (l.dot) body += svgDot(l.at[0], l.at[1], 4)
    body += svgText(l.at[0] + (l.dx ?? 0), l.at[1] + (l.dy ?? 0), l.text, { size: l.size ?? 15, weight: 'bold', anchor: l.anchor })
  }
  return svgRoot(width, height, ariaLabel ?? 'A drawing of lines and points', body)
}

// ---------------------------------------------------------------------------
// Circle cut into equal parts with an angle shaded (angles as part of a circle)
// ---------------------------------------------------------------------------

export interface CirclePartsOptions {
  /** Equal parts, 2..36. */
  parts: number
  /** Parts inside the shaded angle, 1..parts-1. */
  shaded: number
  ariaLabel?: string
}

export function circleParts({ parts, shaded, ariaLabel }: CirclePartsOptions): string {
  figAssert(Number.isInteger(parts) && parts >= 2 && parts <= 36, `circleParts: parts must be 2..36 (got ${parts})`)
  figAssert(Number.isInteger(shaded) && shaded >= 1 && shaded < parts, `circleParts: shaded must be 1..parts-1 (got ${shaded})`)
  const W = 360
  const H = 230
  const cx = 180
  const cy = 115
  const R = 100
  const P = (rho: number, deg: number): [number, number] => [cx + rho * Math.cos(toRad(deg)), cy - rho * Math.sin(toRad(deg))]
  const end = (360 * shaded) / parts
  const [ex, ey] = P(R, end)
  let body = `<path d="M${cx} ${cy} L${cx + R} ${cy} A${R} ${R} 0 ${end > 180 ? 1 : 0} 0 ${rd(ex)} ${rd(ey)} Z" style="${FIG_FILL};fill-opacity:0.6"/>`
  body += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="currentColor" stroke-width="2"/>`
  for (let k = 0; k < parts; k++) {
    const [x, y] = P(R, (360 * k) / parts)
    body += svgLine(cx, cy, x, y, { width: 1.2, opacity: 0.55 })
  }
  for (const d of [0, end]) {
    const [x, y] = P(R, d)
    body += svgLine(cx, cy, x, y, { width: 3 })
  }
  body += svgDot(cx, cy, 4)
  return svgRoot(W, H, ariaLabel ?? `A circle cut into ${parts} equal parts with an angle shaded`, body)
}

// ---------------------------------------------------------------------------
// Lettered panels (A, B, C, D) for "which figure ..." questions
// ---------------------------------------------------------------------------

export function panels(drawings: Drawing[], ariaLabel: string, letters: string[] = ['A', 'B', 'C', 'D']): string {
  figAssert(drawings.length >= 2 && drawings.length <= letters.length, 'panels: need 2..letters.length drawings')
  const W = 360
  const cols = 2
  const cellW = W / cols
  const cellH = 160
  const rows = Math.ceil(drawings.length / cols)
  let body = ''
  drawings.forEach((d, i) => {
    const cx = (i % cols) * cellW
    const cy = Math.floor(i / cols) * cellH
    const s = Math.min((cellW - 20) / d.w, (cellH - 34) / d.h)
    const tx = cx + (cellW - d.w * s) / 2
    const ty = cy + 26 + (cellH - 30 - d.h * s) / 2
    body += `<rect x="${rd(cx + 3)}" y="${rd(cy + 3)}" width="${rd(cellW - 6)}" height="${rd(cellH - 6)}" rx="8" fill="none" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.5"/>`
    body += svgText(cx + 16, cy + 18, letters[i], { size: 16, weight: 'bold', anchor: 'start' })
    body += `<g transform="translate(${rd(tx)} ${rd(ty)}) scale(${rd(s * 1000) / 1000})">${d.body}</g>`
  })
  return svgRoot(W, rows * cellH, ariaLabel, body)
}
