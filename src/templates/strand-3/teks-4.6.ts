import type { Difficulty, ProblemTemplate } from '../types'
import { randInt } from '../../utils/math'
import {
  type ProblemParts,
  type Pt,
  makeTemplate,
  multipleChoice,
  panelChoice,
  pick,
  plural,
  polygonAngles,
  polygonProps,
  sample,
  shuffle,
} from '../../utils/strand3-helpers'
import { type DashedLine, type Drawing, clipLine, lineSketch, panels, polygonDrawing, polygonFigure, type SketchLabel } from '../../utils/svg-geometry'

// 4.6A — points, lines, segments, rays, angles, parallel and perpendicular lines
// 4.6B — lines of symmetry
// 4.6C — acute, right, and obtuse triangles
// 4.6D — classify 2-D figures by parallel/perpendicular sides and angle sizes (readiness)

const rad = (deg: number) => (deg * Math.PI) / 180
/** Screen-space unit vector for a math angle (counterclockwise, y up). */
const dirS = (deg: number): [number, number] => [Math.cos(rad(deg)), -Math.sin(rad(deg))]
const add = (p: [number, number], d: [number, number], t: number): [number, number] => [p[0] + d[0] * t, p[1] + d[1] * t]

// ===========================================================================
// Shape catalogs (exported for tests)
// ===========================================================================

export interface GridShape {
  name: string
  /** Integer grid coordinates, counterclockwise, y up. Convex. */
  pts: Pt[]
  /** Every right angle has its sides along grid lines (easy to check on the grid). */
  gridRight: boolean
}

export const GRID_SHAPES: GridShape[] = [
  { name: 'square', pts: [[0, 0], [4, 0], [4, 4], [0, 4]], gridRight: true },
  { name: 'rectangle', pts: [[0, 0], [6, 0], [6, 3], [0, 3]], gridRight: true },
  { name: 'rectangle', pts: [[0, 0], [3, 0], [3, 5], [0, 5]], gridRight: true },
  { name: 'rhombus', pts: [[0, 2], [3, 0], [6, 2], [3, 4]], gridRight: true },
  { name: 'parallelogram', pts: [[0, 0], [5, 0], [7, 3], [2, 3]], gridRight: true },
  { name: 'parallelogram', pts: [[0, 0], [2, 0], [5, 4], [3, 4]], gridRight: true },
  { name: 'trapezoid', pts: [[0, 0], [7, 0], [5, 3], [2, 3]], gridRight: true },
  { name: 'trapezoid', pts: [[0, 0], [6, 0], [4, 3], [0, 3]], gridRight: true },
  { name: 'trapezoid', pts: [[0, 0], [7, 0], [6, 3], [2, 3]], gridRight: true },
  { name: 'kite', pts: [[3, 0], [6, 4], [3, 5], [0, 4]], gridRight: true },
  { name: 'quadrilateral', pts: [[0, 0], [4, 0], [6, 4], [0, 2]], gridRight: true },
  { name: 'triangle', pts: [[0, 0], [5, 0], [0, 3]], gridRight: true },
  { name: 'triangle', pts: [[0, 0], [6, 0], [2, 4]], gridRight: true },
  { name: 'triangle', pts: [[2, 0], [9, 0], [0, 3]], gridRight: true },
  { name: 'pentagon', pts: [[0, 0], [4, 0], [4, 3], [2, 4], [0, 3]], gridRight: true },
  { name: 'pentagon', pts: [[0, 0], [5, 0], [5, 2], [3, 4], [0, 4]], gridRight: true },
  { name: 'hexagon', pts: [[1, 0], [4, 0], [5, 2], [4, 4], [1, 4], [0, 2]], gridRight: true },
  // tilted: right angles are not along grid lines (used with right-angle marks)
  { name: 'square', pts: [[2, 0], [5, 2], [3, 5], [0, 3]], gridRight: false },
  { name: 'rectangle', pts: [[2, 0], [6, 4], [4, 6], [0, 2]], gridRight: false },
]

export interface SymShape {
  name: string
  /** Centered so every line of symmetry passes through (0, 0). y up. */
  pts: Pt[]
  /** Directions (degrees, 0..179) of the lines of symmetry through (0, 0). */
  axes: number[]
  /** Tempting lines that are NOT lines of symmetry. */
  fakes: DashedLine[]
  explain: string
  easy?: boolean
}

const regular = (n: number, startDeg: number, radius = 2.5): Pt[] =>
  Array.from({ length: n }, (_, k) => [radius * Math.cos(rad(startDeg + (360 * k) / n)), radius * Math.sin(rad(startDeg + (360 * k) / n))] as const)
const DIAG_RECT = (Math.atan2(4, 6) * 180) / Math.PI

export const SYM_SHAPES: SymShape[] = [
  { name: 'square', pts: [[-2, -2], [2, -2], [2, 2], [-2, 2]], axes: [0, 45, 90, 135], fakes: [{ through: [1, 0], angle: 90 }], explain: 'A square has 4 lines of symmetry: up-and-down, side-to-side, and both diagonals.', easy: true },
  { name: 'rectangle', pts: [[-3, -2], [3, -2], [3, 2], [-3, 2]], axes: [0, 90], fakes: [{ through: [0, 0], angle: DIAG_RECT }, { through: [0, 0], angle: 180 - DIAG_RECT }], explain: 'A rectangle has 2 lines of symmetry: up-and-down and side-to-side. Folding on a diagonal does NOT make the corners match.', easy: true },
  { name: 'rhombus', pts: [[0, -3], [2, 0], [0, 3], [-2, 0]], axes: [0, 90], fakes: [{ through: [0.8, 0], angle: 90 }], explain: 'This rhombus has 2 lines of symmetry: the two diagonals (up-and-down and side-to-side).', easy: true },
  { name: 'parallelogram', pts: [[-3, -2], [2, -2], [3, 2], [-2, 2]], axes: [], fakes: [{ through: [0, 0], angle: 90 }, { through: [0, 0], angle: 0 }, { through: [0, 0], angle: DIAG_RECT }], explain: 'This parallelogram has 0 lines of symmetry. It looks the same if you turn it halfway, but no fold makes the two halves match.', easy: true },
  { name: 'isosceles triangle', pts: [[-2, -2], [2, -2], [0, 3]], axes: [90], fakes: [{ through: [0, 0], angle: 0 }], explain: 'This triangle has 1 line of symmetry: straight down from the top point to the middle of the bottom side.', easy: true },
  { name: 'equilateral triangle', pts: regular(3, 90), axes: [30, 90, 150], fakes: [{ through: [0, 0], angle: 0 }], explain: 'A triangle with 3 equal sides has 3 lines of symmetry: from each corner to the middle of the opposite side.' },
  { name: 'regular pentagon', pts: regular(5, 90), axes: [18, 54, 90, 126, 162], fakes: [{ through: [0, 0], angle: 0 }], explain: 'A pentagon with 5 equal sides and angles has 5 lines of symmetry: one from each corner to the middle of the opposite side.' },
  { name: 'regular hexagon', pts: regular(6, 0), axes: [0, 30, 60, 90, 120, 150], fakes: [{ through: [0.9, 0], angle: 90 }], explain: 'A hexagon with 6 equal sides and angles has 6 lines of symmetry: 3 go corner to corner and 3 go side to side.' },
  { name: 'regular octagon', pts: regular(8, 22.5), axes: [0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5], fakes: [{ through: [1, 0], angle: 90 }], explain: 'An octagon with 8 equal sides and angles has 8 lines of symmetry: 4 go corner to corner and 4 go side to side.' },
  { name: 'kite', pts: [[0, 2.5], [1.8, 1], [0, -3], [-1.8, 1]], axes: [90], fakes: [{ through: [0, 1], angle: 0 }], explain: 'A kite has 1 line of symmetry: the up-and-down line through its top and bottom points.', easy: true },
  { name: 'trapezoid', pts: [[-3, -1.5], [3, -1.5], [1.6, 1.5], [-1.6, 1.5]], axes: [90], fakes: [{ through: [0, 0], angle: 0 }], explain: 'This trapezoid has 1 line of symmetry: up-and-down through the middle. A side-to-side fold fails because the top is shorter than the bottom.', easy: true },
  { name: 'right trapezoid', pts: [[-2.5, -1.5], [2.5, -1.5], [1, 1.5], [-2.5, 1.5]], axes: [], fakes: [{ through: [0, 0], angle: 90 }, { through: [0, 0], angle: 0 }], explain: 'This trapezoid has 0 lines of symmetry. One side is straight up and the other slants, so no fold matches.' },
  { name: 'scalene triangle', pts: [[-2.5, -1.5], [2.5, -1.5], [-0.8, 2]], axes: [], fakes: [{ through: [-0.8, 0], angle: 90 }], explain: 'All three sides are different lengths, so this triangle has 0 lines of symmetry.' },
  { name: 'plus sign', pts: [[0.8, 2.4], [0.8, 0.8], [2.4, 0.8], [2.4, -0.8], [0.8, -0.8], [0.8, -2.4], [-0.8, -2.4], [-0.8, -0.8], [-2.4, -0.8], [-2.4, 0.8], [-0.8, 0.8], [-0.8, 2.4]], axes: [0, 45, 90, 135], fakes: [{ through: [0.8, 0], angle: 90 }], explain: 'This plus sign has 4 lines of symmetry: up-and-down, side-to-side, and both diagonals.' },
  { name: 'arrow', pts: [[-2.8, 0.6], [0.6, 0.6], [0.6, 1.6], [2.8, 0], [0.6, -1.6], [0.6, -0.6], [-2.8, -0.6]], axes: [0], fakes: [{ through: [0, 0], angle: 90 }], explain: 'The arrow has 1 line of symmetry: side-to-side through its point.', easy: true },
  { name: 'T shape', pts: [[-2.4, 2], [2.4, 2], [2.4, 0.8], [0.7, 0.8], [0.7, -2.4], [-0.7, -2.4], [-0.7, 0.8], [-2.4, 0.8]], axes: [90], fakes: [{ through: [0, 0], angle: 0 }], explain: 'The T has 1 line of symmetry: straight up and down through the middle.', easy: true },
  { name: 'H shape', pts: [[-2.4, 2.4], [-1.2, 2.4], [-1.2, 0.5], [1.2, 0.5], [1.2, 2.4], [2.4, 2.4], [2.4, -2.4], [1.2, -2.4], [1.2, -0.5], [-1.2, -0.5], [-1.2, -2.4], [-2.4, -2.4]], axes: [0, 90], fakes: [{ through: [0, 0], angle: 45 }], explain: 'The H has 2 lines of symmetry: up-and-down and side-to-side. A diagonal fold does not work.' },
  { name: 'Z shape', pts: [[-1.5, -1], [0.5, -1], [0.5, 0], [1.5, 0], [1.5, 1], [-0.5, 1], [-0.5, 0], [-1.5, 0]], axes: [], fakes: [{ through: [0, 0], angle: 90 }, { through: [0, 0], angle: 0 }], explain: 'This shape has 0 lines of symmetry. It matches itself after a half turn, but folding never makes the halves match.' },
  { name: 'L shape', pts: [[-1.5, -1.5], [1.5, -1.5], [1.5, -0.5], [-0.5, -0.5], [-0.5, 1.5], [-1.5, 1.5]], axes: [45], fakes: [{ through: [0, 0], angle: 135 }], explain: 'Both arms of this L are the same size, so it has 1 line of symmetry: the diagonal through its corner.' },
]

// ===========================================================================
// 4.6A
// ===========================================================================

const POINT_PAIRS: [string, string, string][] = [['P', 'Q', 'R'], ['M', 'N', 'O'], ['J', 'K', 'L'], ['R', 'S', 'T'], ['X', 'Y', 'Z'], ['G', 'H', 'J'], ['E', 'F', 'G']]

type FigKind = 'line' | 'ray' | 'line segment' | 'angle'

function kindSketch(kind: FigKind, [n0, n1, n2]: [string, string, string], reverseRay = false): string {
  const th = randInt(-28, 28)
  const u = dirS(th)
  const up: [number, number] = [-Math.sin(rad(th)) * 20, -Math.cos(rad(th)) * 20]
  const c: [number, number] = [180, 100]
  const at = (t: number) => add(c, u, t)
  const lab = (p: [number, number], text: string, dot = true): SketchLabel => ({ at: p, text, dot, dx: up[0], dy: up[1] })
  if (kind === 'line') {
    return lineSketch({ items: [{ kind: 'line', from: at(-145), to: at(145) }], labels: [lab(at(-60), n0), lab(at(60), n1)] })
  }
  if (kind === 'ray') {
    const s = reverseRay ? -1 : 1
    return lineSketch({ items: [{ kind: 'ray', from: at(-115 * s), to: at(145 * s) }], labels: [lab(at(-115 * s), n0, false), lab(at(40 * s), n1)] })
  }
  if (kind === 'line segment') {
    return lineSketch({ items: [{ kind: 'segment', from: at(-115), to: at(115) }], labels: [lab(at(-115), n0, false), lab(at(115), n1, false)] })
  }
  // angle: vertex n1, points n0 and n2 on the rays
  const v: [number, number] = [150, 165]
  const t1 = randInt(0, 15)
  const t2 = t1 + randInt(45, 110)
  const d1 = dirS(t1)
  const d2 = dirS(t2)
  const down1: [number, number] = [Math.sin(rad(t1)) * 20, Math.cos(rad(t1)) * 20]
  const out2: [number, number] = [-Math.sin(rad(t2)) * 20, -Math.cos(rad(t2)) * 20]
  return lineSketch({
    items: [{ kind: 'ray', from: v, to: add(v, d1, 160) }, { kind: 'ray', from: v, to: add(v, d2, 150) }],
    labels: [
      { at: add(v, d1, 100), text: n0, dot: true, dx: down1[0], dy: down1[1] },
      { at: v, text: n1, dx: 0, dy: 20 },
      { at: add(v, d2, 95), text: n2, dot: true, dx: out2[0], dy: out2[1] },
    ],
  })
}

const KIND_EXPLAIN: Record<FigKind, string> = {
  line: 'A line goes on forever in both directions. Look for arrows on BOTH ends.',
  ray: 'A ray has one endpoint and goes on forever in one direction. It has an arrow on only ONE end.',
  'line segment': 'A line segment has two endpoints and no arrows. It does not go on forever.',
  angle: 'An angle is made of two rays that share the same endpoint, called the vertex.',
}

type Relation = 'parallel' | 'perpendicular' | 'intersecting'

function relationSketch(rel: Relation): string {
  const th = randInt(-30, 30)
  const c: [number, number] = [180, 100]
  if (rel === 'parallel') {
    const u = dirS(th)
    const n: [number, number] = [-u[1], u[0]]
    const a = add(c, n, -38)
    const b = add(c, n, 38)
    return lineSketch({ items: [{ kind: 'line', from: add(a, u, -140), to: add(a, u, 140) }, { kind: 'line', from: add(b, u, -140), to: add(b, u, 140) }] })
  }
  const other = rel === 'perpendicular' ? th + 90 : th + pick([randInt(35, 62), randInt(118, 145)])
  const u1 = dirS(th)
  const u2 = dirS(other)
  return lineSketch({
    items: [{ kind: 'line', from: add(c, u1, -140), to: add(c, u1, 140) }, { kind: 'line', from: add(c, u2, -85), to: add(c, u2, 85) }],
    rightMarks: rel === 'perpendicular' ? [{ at: c, d1: u1, d2: u2 }] : [],
  })
}

const REL_TEXT: Record<Relation, string> = {
  parallel: 'parallel lines',
  perpendicular: 'perpendicular lines',
  intersecting: 'intersecting lines that are not perpendicular',
}
const REL_EXPLAIN: Record<Relation, string> = {
  parallel: 'The lines go the same direction and never cross, so they are parallel.',
  perpendicular: 'The lines cross and make square corners (right angles). The little square marks the right angle. They are perpendicular.',
  intersecting: 'The lines cross, but not at a square corner. They are intersecting, but not perpendicular.',
}

function make46AEasy(): ProblemParts {
  if (Math.random() < 0.55) {
    const kind = pick<FigKind>(['line', 'ray', 'line segment', 'angle'])
    const names = pick(POINT_PAIRS)
    const mc = multipleChoice('What is shown in the drawing?', kind, (['line', 'ray', 'line segment', 'angle'] as FigKind[]).filter((k) => k !== kind))
    return {
      ...mc,
      figureSvg: kindSketch(kind, names, Math.random() < 0.5),
      hint: 'Look at the ends. Arrows mean it keeps going forever. Dots mean it stops.',
      checkWork: KIND_EXPLAIN[kind],
    }
  }
  const rel = pick<Relation>(['parallel', 'perpendicular', 'intersecting'])
  const mc = multipleChoice('Which words best describe the two lines?', REL_TEXT[rel], (Object.keys(REL_TEXT) as Relation[]).filter((r) => r !== rel).map((r) => REL_TEXT[r]))
  return {
    ...mc,
    figureSvg: relationSketch(rel),
    hint: 'Do the lines cross? If they do, is the corner a square corner?',
    checkWork: REL_EXPLAIN[rel],
  }
}

const STREETS = ['Oak St', 'Elm St', 'Pecan St', 'Lamar Blvd', 'Congress Ave', 'Bluebonnet Ln', 'Cedar St', 'Mesquite Dr', 'Armadillo Way', 'Lake Dr']

function streetMap(): ProblemParts {
  const [s1, s2, s3, s4] = sample(STREETS, 4)
  const th = randInt(-12, 12)
  const box = { x0: 10, x1: 350, y0: 8, y1: 212 }
  // clipLine works in any coordinate system; screen y is down, so pass the mirrored angle
  const seg = (p: [number, number], deg: number) => {
    const s = clipLine(p, -deg, box)
    if (!s) throw new RangeError('streetMap: line misses box')
    return { kind: 'line' as const, from: s[0], to: s[1] }
  }
  const p1: [number, number] = [180, 62]
  const p2: [number, number] = [180, 150]
  const p3: [number, number] = [150, 106]
  const p4: [number, number] = [265, 106]
  const yAt = (p: [number, number], x: number) => p[1] - (x - p[0]) * Math.tan(rad(th))
  const tilt = Math.tan(rad(th))
  const x3top = p3[0] - (p3[1] - 26) * tilt
  const x4bot = p4[0] - (192 - p4[1]) / Math.tan(rad(th + 50))
  // intersection of street 1 and street 3 for the right-angle mark
  const d1 = dirS(th)
  const d3 = dirS(th + 90)
  const det = d1[0] * -d3[1] - d1[1] * -d3[0]
  const t = ((p3[0] - p1[0]) * -d3[1] - (p3[1] - p1[1]) * -d3[0]) / det
  const cross = add(p1, d1, t)
  const figureSvg = lineSketch({
    items: [seg(p1, th), seg(p2, th), seg(p3, th + 90), seg(p4, th + 50)],
    labels: [
      { at: [16, Math.min(yAt(p1, 16), yAt(p1, 118)) - 12], text: s1, size: 13, anchor: 'start' },
      { at: [16, Math.min(yAt(p2, 16), yAt(p2, 118)) - 12], text: s2, size: 13, anchor: 'start' },
      { at: [x3top + 8, 26], text: s3, size: 13, anchor: 'start' },
      { at: [x4bot + 8, 192], text: s4, size: 13, anchor: 'start' },
    ],
    rightMarks: [{ at: cross, d1, d2: d3 }],
    height: 220,
    ariaLabel: 'A street map with four straight streets',
  })
  const q = pick(['parallel', 'perpendicular', 'intersecting'] as const)
  const base = pick([s1, s2])
  const otherPar = base === s1 ? s2 : s1
  const correct = q === 'parallel' ? otherPar : q === 'perpendicular' ? s3 : s4
  const stem =
    q === 'parallel' ? `Look at the map. Which street is parallel to ${base}?`
      : q === 'perpendicular' ? `Look at the map. Which street is perpendicular to ${base}?`
        : `Look at the map. Which street crosses ${base} but is NOT perpendicular to it?`
  const mc = multipleChoice(stem, correct, [s1, s2, s3, s4].filter((s) => s !== base && s !== correct))
  const why =
    q === 'parallel' ? `${correct} runs the same direction as ${base} and never crosses it, so they are parallel.`
      : q === 'perpendicular' ? `${correct} crosses ${base} at a square corner (see the right-angle mark), so they are perpendicular.`
        : `${correct} crosses ${base}, but the corners are not square. ${s3} is the perpendicular one, and ${otherPar} never crosses it.`
  return { ...mc, figureSvg, hint: 'Parallel streets never cross. Perpendicular streets cross at a square corner.', checkWork: why }
}

function make46AMedium(): ProblemParts {
  if (Math.random() < 0.5) return streetMap()
  const kind = pick<FigKind>(['line', 'ray', 'line segment'])
  const [a, b] = pick(POINT_PAIRS)
  const names = { line: `line ${a}${b}`, rayAB: `ray ${a}${b}`, rayBA: `ray ${b}${a}`, seg: `segment ${a}${b}` }
  const correct = kind === 'line' ? names.line : kind === 'ray' ? names.rayAB : names.seg
  const distractors = [names.line, names.rayAB, names.rayBA, names.seg].filter((n) => n !== correct)
  const mc = multipleChoice('Which name matches the drawing?', correct, distractors)
  const why =
    kind === 'ray'
      ? `It is a ray: it starts at endpoint ${a} and goes forever through ${b}. A ray's name starts with its endpoint, so it is ray ${a}${b}, not ray ${b}${a}.`
      : kind === 'line'
        ? `Arrows on both ends mean it is a line. It goes through ${a} and ${b}, so it is line ${a}${b}.`
        : `It stops at ${a} and at ${b} (no arrows), so it is segment ${a}${b}.`
  return {
    ...mc,
    figureSvg: kindSketch(kind, [a, b, 'Z'], Math.random() < 0.5),
    hint: kind === 'ray' ? 'A ray is named starting with its endpoint.' : 'Check each end: arrow or endpoint?',
    checkWork: why,
  }
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

function make46AHard(): ProblemParts {
  const pool = GRID_SHAPES.filter((s) => s.gridRight && s.pts.length >= 4)
  for (;;) {
    const shape = pick(pool)
    const props = polygonProps(shape.pts)
    const n = shape.pts.length
    const sideName = (i: number) => `${LETTERS[i]}${LETTERS[(i + 1) % n]}`
    const pairName = ([i, j]: [number, number]) => `side ${sideName(i)} and side ${sideName(j)}`
    const allPairs: [number, number][] = []
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) allPairs.push([i, j])
    const same = (p: [number, number], q: [number, number]) => p[0] === q[0] && p[1] === q[1]
    const isPar = (p: [number, number]) => props.parallelSidePairs.some((q) => same(p, q))
    const isPerp = (p: [number, number]) => props.perpendicularSidePairs.some((q) => same(p, q))
    const adjacent = (p: [number, number]) => p[1] - p[0] === 1 || (p[0] === 0 && p[1] === n - 1)
    const perpMeeting = props.perpendicularSidePairs.filter(adjacent)
    const options: ('parallel' | 'perpendicular')[] = []
    if (props.parallelSidePairs.length) options.push('parallel')
    if (perpMeeting.length) options.push('perpendicular')
    if (!options.length) continue
    const q = pick(options)
    const correct = q === 'parallel' ? pick(props.parallelSidePairs) : pick(perpMeeting)
    const wrong = shuffle(allPairs.filter((p) => (q === 'parallel' ? !isPar(p) : !isPerp(p)))).slice(0, 3)
    if (wrong.length < 2) continue
    const mc = multipleChoice(`Look at figure ${LETTERS.slice(0, n).join('')}. Which pair of sides is ${q}?`, pairName(correct), wrong.map(pairName))
    const why =
      q === 'parallel'
        ? `Side ${sideName(correct[0])} and side ${sideName(correct[1])} go the same direction on the grid and would never meet, even if you made them longer. That makes them parallel.`
        : `Side ${sideName(correct[0])} and side ${sideName(correct[1])} meet at a square corner (a right angle). That makes them perpendicular.`
    return {
      ...mc,
      figureSvg: polygonFigure({ points: shape.pts, grid: true, vertexLabels: LETTERS.slice(0, n), ariaLabel: `Figure ${LETTERS.slice(0, n).join('')} on a grid` }),
      hint: q === 'parallel' ? 'Parallel sides go the same direction and never meet. Use the grid lines to check.' : 'Perpendicular sides meet at a square corner. Check the corners with the grid.',
      checkWork: why,
    }
  }
}

// ===========================================================================
// 4.6B
// ===========================================================================

function symDrawing(s: SymShape, lines: DashedLine[] = []): Drawing {
  return polygonDrawing({ points: s.pts, dashedLines: lines })
}

function symFigure(s: SymShape, lines: DashedLine[] = []): string {
  return polygonFigure({ points: s.pts, dashedLines: lines, ariaLabel: lines.length ? 'A shape with a dashed line through it' : 'A shape' })
}

function make46BEasy(): ProblemParts {
  const shape = pick(SYM_SHAPES.filter((s) => s.easy))
  const useAxis = shape.axes.length > 0 && Math.random() < 0.5
  const line: DashedLine = useAxis ? { through: [0, 0], angle: pick(shape.axes) } : pick(shape.fakes)
  return {
    questionText: 'Is the dashed line a line of symmetry?',
    correctAnswer: useAxis ? 'yes' : 'no',
    choices: ['yes', 'no'],
    figureSvg: symFigure(shape, [line]),
    hint: 'Imagine folding the shape on the dashed line. Would the two halves match exactly?',
    checkWork: useAxis
      ? 'Yes. If you fold on the dashed line, the two halves land exactly on top of each other.'
      : `No. If you fold on the dashed line, the two halves do not match. ${shape.explain}`,
  }
}

function make46BMedium(): ProblemParts {
  const shape = pick(SYM_SHAPES)
  return {
    questionText: 'How many lines of symmetry does this shape have?',
    correctAnswer: String(shape.axes.length),
    figureSvg: symFigure(shape),
    hint: 'Try folding up-and-down, side-to-side, and on the diagonals. Count only the folds where the halves match.',
    checkWork: shape.explain,
  }
}

function make46BHard(): ProblemParts {
  if (Math.random() < 0.5) {
    // which panel's dashed line is (or is not) a line of symmetry
    const not = Math.random() < 0.4
    const withAxes = SYM_SHAPES.filter((s) => s.axes.length > 0)
    const shapes = sample(SYM_SHAPES, 4)
    const odd = randInt(0, 3)
    if (!not && shapes[odd].axes.length === 0) shapes[odd] = pick(withAxes.filter((s) => !shapes.includes(s)))
    if (not) for (let i = 0; i < 4; i++) if (i !== odd && shapes[i].axes.length === 0) shapes[i] = pick(withAxes.filter((s) => !shapes.includes(s)))
    const drawings = shapes.map((s, i) => {
      const isAxis = not ? i !== odd : i === odd
      return symDrawing(s, [isAxis ? { through: [0, 0], angle: pick(s.axes) } : pick(s.fakes)])
    })
    const pc = panelChoice(`In which figure is the dashed line ${not ? 'NOT ' : ''}a line of symmetry?`, LETTERS[odd])
    return {
      ...pc,
      figureSvg: panels(drawings, 'Four shapes, labeled A to D, each with a dashed line'),
      hint: 'Fold each shape in your mind along its dashed line. Do the halves match?',
      checkWork: `In figure ${LETTERS[odd]}, ${not ? 'folding on the dashed line does NOT make the halves match' : 'the two halves match when you fold on the dashed line'}. ${shapes[odd].explain}`,
    }
  }
  // which figure has exactly N lines of symmetry (all four counts different)
  for (;;) {
    const shapes = sample(SYM_SHAPES, 4)
    const counts = shapes.map((s) => s.axes.length)
    if (new Set(counts).size < 4) continue
    const idx = randInt(0, 3)
    const n = counts[idx]
    const pc = panelChoice(`Which figure has exactly ${plural(n, 'line')} of symmetry?`, LETTERS[idx])
    return {
      ...pc,
      figureSvg: panels(shapes.map((s) => symDrawing(s)), 'Four shapes labeled A to D'),
      hint: 'Count the folds that make matching halves for each shape.',
      checkWork: `Figure ${LETTERS[idx]}: ${shapes[idx].explain} The others have ${shapes.filter((_, i) => i !== idx).map((s) => s.axes.length).join(', ')} lines of symmetry.`,
    }
  }
}

// ===========================================================================
// 4.6C
// ===========================================================================

type TriKind = 'acute' | 'right' | 'obtuse'
const TRI_KINDS: TriKind[] = ['acute', 'right', 'obtuse']
const TRI_TEXT: Record<TriKind, string> = { acute: 'acute triangle', right: 'right triangle', obtuse: 'obtuse triangle' }

/** Random grid triangle that clearly looks like its kind. Right angles have legs along grid lines. */
export function gridTriangle(kind: TriKind): Pt[] {
  if (kind === 'right') {
    const a = randInt(3, 6)
    const b = randInt(2, 4)
    const sx = pick([1, -1])
    const sy = pick([1, -1])
    const pts: Pt[] = [[0, 0], [sx * a, 0], [0, sy * b]]
    const minX = Math.min(...pts.map((p) => p[0]))
    const minY = Math.min(...pts.map((p) => p[1]))
    const shifted = pts.map(([x, y]) => [x - minX, y - minY] as const)
    // keep counterclockwise order
    const area = (shifted[1][0] - shifted[0][0]) * (shifted[2][1] - shifted[0][1]) - (shifted[2][0] - shifted[0][0]) * (shifted[1][1] - shifted[0][1])
    return area > 0 ? shifted : [shifted[0], shifted[2], shifted[1]]
  }
  for (;;) {
    const pts: Pt[] = [[randInt(0, 7), randInt(0, 5)], [randInt(0, 7), randInt(0, 5)], [randInt(0, 7), randInt(0, 5)]]
    const area2 = (pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[2][0] - pts[0][0]) * (pts[1][1] - pts[0][1])
    if (Math.abs(area2) < 10) continue
    const ordered = area2 > 0 ? pts : [pts[0], pts[2], pts[1]]
    const ang = polygonAngles(ordered)
    const max = Math.max(...ang)
    const min = Math.min(...ang)
    if (kind === 'acute' && max <= 76 && min >= 32) return ordered
    if (kind === 'obtuse' && max >= 108 && max <= 150 && min >= 14) return ordered
  }
}

const TRI_EXPLAIN: Record<TriKind, string> = {
  acute: 'All three angles are smaller than a right angle, so it is an acute triangle.',
  right: 'One angle is a right angle (a square corner), so it is a right triangle.',
  obtuse: 'One angle is bigger than a right angle, so it is an obtuse triangle.',
}

function make46CEasy(): ProblemParts {
  const kind = pick(TRI_KINDS)
  const mc = multipleChoice('What kind of triangle is this?', TRI_TEXT[kind], TRI_KINDS.filter((k) => k !== kind).map((k) => TRI_TEXT[k]))
  return {
    ...mc,
    figureSvg: polygonFigure({ points: gridTriangle(kind), grid: true, ariaLabel: 'A triangle on a grid' }),
    hint: 'Compare each corner to a square corner, like the corner of a sheet of paper.',
    checkWork: TRI_EXPLAIN[kind],
  }
}

/** Three whole-degree angles (sum 180) for a triangle of the given kind. */
function triAngles(kind: TriKind, trap = false): number[] {
  if (kind === 'right') {
    const a = randInt(18, 72)
    return [a, 90 - a, 90]
  }
  if (kind === 'obtuse') {
    const big = trap ? randInt(91, 96) : randInt(95, 145)
    const a = randInt(10, 180 - big - 10)
    return [a, 180 - big - a, big]
  }
  for (;;) {
    const big = trap ? randInt(84, 89) : randInt(62, 85)
    const a = randInt(Math.max(5, 180 - 2 * big), big)
    const b = 180 - big - a
    if (b >= 5 && b <= big && a !== big) return [a, b, big]
  }
}

function triangleFromAngles(angles: number[]): Pt[] {
  // base from (0,0) to (1,0) with angles[0] at the left and angles[1] at the right
  const [A, B, C] = angles.map(rad)
  const base = 7
  const side = (base * Math.sin(B)) / Math.sin(C) // length from left corner to top
  return [[0, 0], [base, 0], [side * Math.cos(A), side * Math.sin(A)]]
}

const degList = (a: number[]) => `${a[0]}°, ${a[1]}°, and ${a[2]}°`

function make46CMedium(): ProblemParts {
  const kind = pick(TRI_KINDS)
  const angles = shuffle(triAngles(kind))
  const name = pick(['Beck', 'Ana', 'Mateo', 'Priya', 'Zoe', 'Diego'])
  const mc = multipleChoice(`${name} drew a triangle with angles that measure ${degList(angles)}. What kind of triangle is it?`, TRI_TEXT[kind], TRI_KINDS.filter((k) => k !== kind).map((k) => TRI_TEXT[k]))
  return {
    ...mc,
    figureSvg: polygonFigure({ points: triangleFromAngles(angles), angleLabels: angles.map((a) => `${a}°`), ariaLabel: 'A triangle with its angle measures labeled' }),
    hint: 'Find the biggest angle. Compare it to 90°.',
    checkWork: `The biggest angle is ${Math.max(...angles)}°. ${kind === 'right' ? 'It equals 90°, a right angle' : kind === 'obtuse' ? 'It is more than 90°, so it is obtuse' : 'Even the biggest is less than 90°, so all three are acute'}. It is ${kind === 'right' ? 'a' : 'an'} ${TRI_TEXT[kind]}.`,
  }
}

function make46CHard(): ProblemParts {
  const kind = pick(TRI_KINDS)
  const article = kind === 'right' ? 'a' : 'an'
  if (Math.random() < 0.5) {
    // which set of angle measures
    const others = TRI_KINDS.filter((k) => k !== kind)
    const sets = [triAngles(kind), triAngles(others[0], true), triAngles(others[1], true), triAngles(pick(others))]
    const text = sets.map((s) => degList(shuffle(s)))
    if (new Set(text).size < 4) return make46CHard()
    const mc = multipleChoice(`Which set of angle measures could be the angles of ${article} ${TRI_TEXT[kind]}?`, text[0], text.slice(1))
    return {
      ...mc,
      hint: 'Look for an angle that is exactly 90°, more than 90°, or check that all are less than 90°.',
      checkWork: `${text[0]}: ${TRI_EXPLAIN[kind]} Watch out: 89° is acute and 91° is obtuse, so close is not enough.`,
    }
  }
  const others = TRI_KINDS.filter((k) => k !== kind)
  const kinds = shuffle([kind, others[0], others[1], pick(others)])
  const idx = kinds.indexOf(kind)
  const pc = panelChoice(`Which shows ${article} ${TRI_TEXT[kind]}?`, LETTERS[idx])
  return {
    ...pc,
    figureSvg: panels(kinds.map((k) => polygonDrawing({ points: gridTriangle(k), grid: true })), 'Four triangles on grids, labeled A to D'),
    hint: 'Use the grid lines to spot square corners. Then look for corners wider than a square corner.',
    checkWork: `Triangle ${LETTERS[idx]}: ${TRI_EXPLAIN[kind]}`,
  }
}

// ===========================================================================
// 4.6D
// ===========================================================================

const pairsText = (n: number) => (n === 0 ? 'no pairs of parallel sides' : plural(n, 'pair') + ' of parallel sides')
const rightText = (n: number) => (n === 0 ? 'no right angles' : plural(n, 'right angle'))

function gridFig(s: GridShape, opts: { marks?: boolean } = {}): string {
  return polygonFigure({ points: s.pts, grid: true, markRightAngles: opts.marks, ariaLabel: 'A shape on a grid' })
}

/** Pick the answer value first, then a shape with it, so one count (often 0) doesn't dominate. */
function pickByCount(shapes: GridShape[], count: (s: GridShape) => number): GridShape {
  if (Math.random() < 0.2) return pick(shapes)
  // counts that only one shape has (the hexagon's 3 pairs) would repeat that shape too often
  const counts = [...new Set(shapes.map(count))].filter((n) => shapes.filter((s) => count(s) === n).length >= 2)
  const n = pick(counts)
  return pick(shapes.filter((s) => count(s) === n))
}

function make46DEasyParallel(): ProblemParts {
  const shape = pickByCount(GRID_SHAPES, (s) => polygonProps(s.pts).parallelPairs)
  const p = polygonProps(shape.pts)
  return {
    questionText: 'How many pairs of parallel sides does this shape have?',
    correctAnswer: String(p.parallelPairs),
    figureSvg: gridFig(shape, { marks: !shape.gridRight }),
    hint: 'Parallel sides go the same direction and never meet. Use the grid to check.',
    checkWork: `This ${shape.name} has ${pairsText(p.parallelPairs)}. ${p.parallelPairs ? 'Each pair runs the same direction and would never cross.' : 'Every pair of sides would cross if you made them longer.'}`,
  }
}

function make46DEasyRight(): ProblemParts {
  const shape = pickByCount(GRID_SHAPES.filter((s) => s.gridRight), (s) => polygonProps(s.pts).rightAngles)
  const p = polygonProps(shape.pts)
  return {
    questionText: 'How many right angles does this shape have?',
    correctAnswer: String(p.rightAngles),
    figureSvg: gridFig(shape),
    hint: 'A right angle is a square corner, like where grid lines cross.',
    checkWork: `This ${shape.name} has ${rightText(p.rightAngles)}.${p.rightAngles ? ' Those corners are square, like the grid.' : ' None of its corners is a square corner.'}`,
  }
}

interface Riddle {
  clue: string
  answer: string
  /** Names that would also fit the clue, so they can't be distractors. */
  alsoFits?: string[]
}

const RIDDLES: Riddle[] = [
  { clue: 'I have 4 sides and exactly 1 pair of parallel sides.', answer: 'trapezoid' },
  // A square is also a rectangle, a rhombus, and a parallelogram, so those can't be distractors.
  { clue: 'I have 4 equal sides and 4 right angles.', answer: 'square', alsoFits: ['rectangle', 'rhombus', 'parallelogram'] },
  { clue: 'I have 4 right angles and 2 pairs of parallel sides, but my sides are not all the same length.', answer: 'rectangle', alsoFits: ['parallelogram'] },
  { clue: 'I have 4 equal sides, 2 pairs of parallel sides, and no right angles.', answer: 'rhombus', alsoFits: ['parallelogram'] },
  { clue: 'I have 2 pairs of parallel sides, no right angles, and my sides are not all the same length.', answer: 'parallelogram' },
  { clue: 'I have 4 sides, no parallel sides, and two pairs of equal sides that touch each other.', answer: 'kite' },
  { clue: 'I have 3 sides and 1 right angle.', answer: 'right triangle' },
  { clue: 'I have 3 sides and 1 angle that is greater than a right angle.', answer: 'obtuse triangle' },
  { clue: 'I have 3 sides and all 3 of my angles are acute.', answer: 'acute triangle' },
]
const QUADS = ['square', 'rectangle', 'rhombus', 'parallelogram', 'trapezoid', 'kite']
const TRIS = ['right triangle', 'obtuse triangle', 'acute triangle']

function make46DMediumRiddle(): ProblemParts {
  const r = pick(RIDDLES)
  const pool = (TRIS.includes(r.answer) ? [...TRIS, 'trapezoid', 'rectangle'] : QUADS).filter((n) => n !== r.answer && !r.alsoFits?.includes(n))
  const mc = multipleChoice(`Dillo the armadillo is thinking of a shape. "${r.clue}" Which shape is Dillo thinking of?`, r.answer, sample(pool, Math.min(3, pool.length)))
  return {
    ...mc,
    hint: 'Check every clue against each choice. One clue may rule out a choice that fits the others.',
    checkWork: `${/^[aeiou]/.test(r.answer) ? 'An' : 'A'} ${r.answer} fits every clue: ${r.clue.replace(/^I have /, '').replace(/\bmy\b/g, 'its').replace(/\bI have\b/g, 'it has').replace(/\.$/, '')}.`,
  }
}

function make46DMediumDescribe(): ProblemParts {
  const shape = pick(GRID_SHAPES.filter((s) => s.gridRight))
  const p = polygonProps(shape.pts)
  const desc = (par: number, right: number) => `${pairsText(par)} and ${rightText(right)}`
  const cands: [number, number][] = shuffle([
    [p.parallelPairs + 1, p.rightAngles],
    [Math.max(0, p.parallelPairs - 1), p.rightAngles],
    [p.parallelPairs, p.rightAngles + 2],
    [p.parallelPairs, Math.max(0, p.rightAngles - 1)],
    [p.parallelPairs + 1, p.rightAngles + 2],
    [p.parallelPairs, p.rightAngles + 1],
    [p.parallelPairs + 1, Math.max(0, p.rightAngles - 1)],
    [Math.max(0, p.parallelPairs - 1), p.rightAngles + 1],
  ])
  const correct = desc(p.parallelPairs, p.rightAngles)
  // keep distractors possible for this many sides (e.g. a quadrilateral can't have exactly 3 right angles)
  const n = shape.pts.length
  const possible = ([par, right]: [number, number]) => par <= Math.floor(n / 2) && right <= Math.min(n, 4) && !(n === 4 && right === 3) && !(n === 3 && (right > 1 || par > 0))
  const wrong = [...new Set(cands.filter(possible).map(([a, b]) => desc(a, b)))].filter((d) => d !== correct).slice(0, 3)
  if (wrong.length < 2) return make46DMediumDescribe()
  const mc = multipleChoice('Which describes this shape?', correct, wrong)
  return {
    ...mc,
    figureSvg: gridFig(shape),
    hint: 'First count pairs of parallel sides. Then count the square corners.',
    checkWork: `This ${shape.name} has ${correct}.`,
  }
}

function signature(s: GridShape): string {
  const p = polygonProps(s.pts)
  return `${p.parallelPairs}|${p.rightAngles}`
}

function make46DHardPanels(): ProblemParts {
  for (;;) {
    const shapes = sample(GRID_SHAPES.filter((s) => s.gridRight), 4)
    const sigs = shapes.map(signature)
    const idx = randInt(0, 3)
    if (sigs.filter((s) => s === sigs[idx]).length > 1) continue
    // the other three must each differ from the target, and at least one shares one property (a near miss)
    const p = polygonProps(shapes[idx].pts)
    const near = shapes.some((s, i) => {
      if (i === idx) return false
      const q = polygonProps(s.pts)
      return q.parallelPairs === p.parallelPairs || q.rightAngles === p.rightAngles
    })
    if (!near) continue
    const want = `${p.parallelPairs === 0 ? 'no parallel sides' : `exactly ${pairsText(p.parallelPairs)}`} and ${p.rightAngles === 0 ? 'no right angles' : `exactly ${rightText(p.rightAngles)}`}`
    const pc = panelChoice(`Which figure has ${want}?`, LETTERS[idx])
    const others = shapes
      .map((s, i) => (i === idx ? '' : `${LETTERS[i]} has ${pairsText(polygonProps(s.pts).parallelPairs)} and ${rightText(polygonProps(s.pts).rightAngles)}`))
      .filter(Boolean)
    return {
      ...pc,
      figureSvg: panels(shapes.map((s) => polygonDrawing({ points: s.pts, grid: true })), 'Four shapes on grids, labeled A to D'),
      hint: 'Check both clues for every figure. A figure must match both.',
      checkWork: `Figure ${LETTERS[idx]} matches both clues. ${others.join('; ')}.`,
    }
  }
}

const TRUE_FACTS = [
  'Every square is also a rectangle.',
  'Every square is also a rhombus.',
  'Every rectangle has 4 right angles.',
  'Every parallelogram has 2 pairs of parallel sides.',
  'A trapezoid can have 2 right angles.',
  'A right triangle has exactly 1 right angle.',
  'A rhombus always has 4 sides of equal length.',
]
const FALSE_FACTS = [
  'Every rectangle is also a square.',
  'Every rhombus has 4 right angles.',
  'Every parallelogram has 4 right angles.',
  'A triangle can have 2 right angles.',
  'A triangle can have 2 parallel sides.',
  'Every rectangle has 4 sides of equal length.',
  'Every rhombus is also a square.',
  'A kite always has 2 pairs of parallel sides.',
  'An obtuse triangle can have 2 obtuse angles.',
]

function make46DHardStatement(): ProblemParts {
  if (Math.random() < 0.4) {
    const t = pick(TRUE_FACTS)
    const mc = multipleChoice('Which statement is true?', t, sample(FALSE_FACTS, 3))
    return {
      ...mc,
      hint: 'Test each statement. Can you think of one shape that breaks it?',
      checkWork: `"${t}" is true. Each of the other statements is false, because you can find a shape that breaks it.`,
    }
  }
  const shape = pick(GRID_SHAPES.filter((s) => s.pts.length === 4 || s.pts.length === 6 || s.pts.length === 5))
  const p = polygonProps(shape.pts)
  const facts: { prop: string; real: number; say: (n: number) => string }[] = [
    { prop: 'par', real: p.parallelPairs, say: (n) => `It has ${n === 0 ? 'no pairs of parallel sides' : `exactly ${pairsText(n)}`}.` },
    { prop: 'acute', real: p.acuteAngles, say: (n) => `It has ${n === 0 ? 'no acute angles' : `exactly ${plural(n, 'acute angle')}`}.` },
    { prop: 'obtuse', real: p.obtuseAngles, say: (n) => `It has ${n === 0 ? 'no obtuse angles' : `exactly ${plural(n, 'obtuse angle')}`}.` },
    { prop: 'right', real: p.rightAngles, say: (n) => `It has ${n === 0 ? 'no right angles' : `exactly ${plural(n, 'right angle')}`}.` },
  ]
  const truth = pick(facts)
  const wrongs = shuffle(facts.filter((f) => f !== truth)).map((f) => {
    const alt = pick([f.real + 1, f.real + 2, f.real - 1].filter((n) => n >= 0 && n <= shape.pts.length && n !== f.real))
    return f.say(alt)
  })
  const correct = truth.say(truth.real)
  const mc = multipleChoice('Which statement about this shape is true?', correct, wrongs)
  return {
    ...mc,
    figureSvg: gridFig(shape, { marks: true }),
    hint: 'Acute is smaller than a square corner, obtuse is bigger. The little squares mark right angles.',
    checkWork: `This ${shape.name} has ${pairsText(p.parallelPairs)}, ${plural(p.acuteAngles, 'acute angle')}, ${plural(p.obtuseAngles, 'obtuse angle')}, and ${rightText(p.rightAngles)}. So "${correct}" is the true one.`,
  }
}

// ===========================================================================

const T = (id: string, code: string, title: string, d: Difficulty, fmt: 'integer' | 'multiple-choice', gen: () => ProblemParts) =>
  makeTemplate(`${code}-${id}-${d}`, code, title, d, fmt, gen)

export const teks46Templates: ProblemTemplate[] = [
  T('lines-rays', '4.6A', 'Lines, rays, segments & angles', 'easy', 'multiple-choice', make46AEasy),
  T('names-maps', '4.6A', 'Name it: lines, rays & street maps', 'medium', 'multiple-choice', make46AMedium),
  T('shape-sides', '4.6A', 'Parallel & perpendicular sides', 'hard', 'multiple-choice', make46AHard),

  T('fold-test', '4.6B', 'Is it a line of symmetry?', 'easy', 'multiple-choice', make46BEasy),
  T('count-lines', '4.6B', 'Count lines of symmetry', 'medium', 'integer', make46BMedium),
  T('which-figure', '4.6B', 'Which figure? (symmetry)', 'hard', 'multiple-choice', make46BHard),

  T('classify-drawing', '4.6C', 'Classify a triangle drawing', 'easy', 'multiple-choice', make46CEasy),
  T('classify-angles', '4.6C', 'Classify by angle measures', 'medium', 'multiple-choice', make46CMedium),
  T('which-triangle', '4.6C', 'Which triangle?', 'hard', 'multiple-choice', make46CHard),

  T('count-parallel', '4.6D', 'Count parallel sides', 'easy', 'integer', make46DEasyParallel),
  T('count-right', '4.6D', 'Count right angles', 'easy', 'integer', make46DEasyRight),
  T('riddle', '4.6D', 'Shape riddles', 'medium', 'multiple-choice', make46DMediumRiddle),
  T('describe', '4.6D', 'Describe the shape', 'medium', 'multiple-choice', make46DMediumDescribe),
  T('which-figure', '4.6D', 'Which figure matches?', 'hard', 'multiple-choice', make46DHardPanels),
  T('true-statement', '4.6D', 'Which statement is true?', 'hard', 'multiple-choice', make46DHardStatement),
]
