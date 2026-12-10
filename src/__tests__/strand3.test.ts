/** Tests for the Geometry & Measurement (TEKS 4.6–4.8) helpers, figure builders, shape data, and templates. */
import { describe, it, expect } from 'vitest'
import { assertValidFigureSvg } from './helpers/xml'
import { fmtMoney, fmtNum, multipleChoice, panelChoice, pickDistractors, polygonAngles, polygonProps, type Pt } from '../utils/strand3-helpers'
import { circleParts, clipLine, lineSketch, panels, polygonDrawing, polygonFigure, protractor, raysDrawing, raysFigure } from '../utils/svg-geometry'
import { beaker, dialScale, ruler, singleClock, twoClocks } from '../utils/svg-measurement'
import { GRID_SHAPES, SYM_SHAPES, gridTriangle, teks46Templates } from '../templates/strand-3/teks-4.6'
import { teks47Templates } from '../templates/strand-3/teks-4.7'
import { CONVERSIONS, fmtTime, teks48Templates } from '../templates/strand-3/teks-4.8'
import { checkAnswer } from '../templates/validator'

const count = (s: string, re: RegExp) => (s.match(re) ?? []).length

describe('strand3 helpers', () => {
  it('formats numbers and money', () => {
    expect(fmtNum(1234567)).toBe('1,234,567')
    expect(fmtNum(999)).toBe('999')
    expect(fmtMoney(1205)).toBe('$12.05')
    expect(fmtMoney(7)).toBe('$0.07')
    expect(() => fmtMoney(1.5)).toThrow(RangeError)
  })

  it('multipleChoice puts the correct option in choices once and rejects duplicates', () => {
    for (let i = 0; i < 20; i++) {
      const mc = multipleChoice('Pick', '40°', ['140°', '50°', '30°'])
      expect(mc.choices).toHaveLength(4)
      expect(mc.choices.filter((c) => c === mc.correctAnswer)).toEqual(['40°'])
      expect(mc.questionText).toBe('Pick')
    }
    expect(() => multipleChoice('Pick', '40°', ['40°', '50°'])).toThrow(RangeError)
    expect(() => multipleChoice('Pick', 'Line AB', ['line  ab'])).toThrow(RangeError)
  })

  it('panelChoice uses panel letters', () => {
    expect(panelChoice('Which?', 'C')).toEqual({ questionText: 'Which?', correctAnswer: 'C', choices: ['A', 'B', 'C', 'D'] })
    expect(() => panelChoice('Which?', 'E')).toThrow(RangeError)
  })

  it('pickDistractors skips the answer, repeats, and invalid values', () => {
    expect(pickDistractors(40, [140, 40, 50, 140, -10, 30], 3, (v) => v > 0)).toEqual([140, 50, 30])
    expect(() => pickDistractors(40, [40, 40], 2)).toThrow(RangeError)
  })

  it('polygonProps counts parallel pairs and angle types exactly', () => {
    expect(polygonProps([[0, 0], [4, 0], [4, 4], [0, 4]])).toMatchObject({ parallelPairs: 2, rightAngles: 4, acuteAngles: 0, obtuseAngles: 0 })
    expect(polygonProps([[0, 0], [6, 0], [4, 3], [0, 3]])).toMatchObject({ parallelPairs: 1, rightAngles: 2, acuteAngles: 1, obtuseAngles: 1 })
    expect(polygonProps([[0, 0], [5, 0], [7, 3], [2, 3]])).toMatchObject({ parallelPairs: 2, rightAngles: 0, acuteAngles: 2, obtuseAngles: 2 })
    expect(polygonProps([[1, 0], [4, 0], [5, 2], [4, 4], [1, 4], [0, 2]]).parallelPairs).toBe(3)
  })
})

// ---------------------------------------------------------------------------
// Shape data
// ---------------------------------------------------------------------------

function reflect([x, y]: Pt, through: readonly [number, number], deg: number): [number, number] {
  const a = (deg * Math.PI) / 180
  const dx = Math.cos(a)
  const dy = Math.sin(a)
  const px = x - through[0]
  const py = y - through[1]
  const t = px * dx + py * dy
  return [through[0] + 2 * t * dx - px, through[1] + 2 * t * dy - py]
}

function isSymmetric(pts: Pt[], through: readonly [number, number], deg: number): boolean {
  return pts.every((p) => {
    const q = reflect(p, through, deg)
    return pts.some((r) => Math.hypot(r[0] - q[0], r[1] - q[1]) < 1e-6)
  })
}

describe('symmetry shapes', () => {
  for (const s of SYM_SHAPES) {
    it(`${s.name}: declared lines of symmetry are exactly the real ones`, () => {
      const found: number[] = []
      for (let d = 0; d < 180; d += 0.5) if (isSymmetric(s.pts, [0, 0], d)) found.push(d)
      expect(found).toEqual([...s.axes].sort((a, b) => a - b))
      expect(s.explain).toContain(String(s.axes.length))
    })

    it(`${s.name}: tempting lines are not lines of symmetry`, () => {
      expect(s.fakes.length).toBeGreaterThan(0)
      for (const f of s.fakes) expect(isSymmetric(s.pts, f.through, f.angle)).toBe(false)
    })
  }

  it('counts of symmetry lines cover 0 through 6 and 8 (needed for distinct-count panels)', () => {
    const counts = new Set(SYM_SHAPES.map((s) => s.axes.length))
    for (const n of [0, 1, 2, 3, 4, 5, 6, 8]) expect(counts.has(n)).toBe(true)
  })
})

describe('grid shapes', () => {
  for (const s of GRID_SHAPES) {
    it(`${s.name} ${JSON.stringify(s.pts)} is convex, counterclockwise, and has no near-right angles`, () => {
      const n = s.pts.length
      for (let i = 0; i < n; i++) {
        const a = s.pts[i]
        const b = s.pts[(i + 1) % n]
        const c = s.pts[(i + 2) % n]
        expect((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])).toBeGreaterThan(0)
      }
      for (const ang of polygonAngles(s.pts)) {
        const off = Math.abs(ang - 90)
        expect(off < 1e-9 || off >= 15, `angle ${ang}`).toBe(true)
      }
      const p = polygonProps(s.pts)
      expect(p.acuteAngles + p.obtuseAngles + p.rightAngles).toBe(n)
      // right angles in gridRight shapes have sides along grid lines
      if (s.gridRight) {
        s.pts.forEach((pt, i) => {
          const prev = s.pts[(i - 1 + n) % n]
          const next = s.pts[(i + 1) % n]
          const dot = (prev[0] - pt[0]) * (next[0] - pt[0]) + (prev[1] - pt[1]) * (next[1] - pt[1])
          if (dot === 0) expect(prev[0] === pt[0] || prev[1] === pt[1]).toBe(true)
        })
      }
    })
  }

  it('gridTriangle makes clearly acute / right / obtuse triangles', () => {
    for (let i = 0; i < 200; i++) {
      const acute = polygonAngles(gridTriangle('acute'))
      expect(Math.max(...acute)).toBeLessThanOrEqual(76)
      const obtuse = polygonAngles(gridTriangle('obtuse'))
      expect(Math.max(...obtuse)).toBeGreaterThanOrEqual(108)
      expect(polygonProps(gridTriangle('right')).rightAngles).toBe(1)
    }
  })
})

// ---------------------------------------------------------------------------
// Figure builders
// ---------------------------------------------------------------------------

describe('protractor', () => {
  it('draws both scales, 181 ticks, and rays on top', () => {
    const s = protractor({ rays: [0, 60], rayLabels: ['A', 'C'], vertexLabel: 'B' })
    assertValidFigureSvg(s)
    expect(count(s, /<line /g)).toBeGreaterThanOrEqual(181 + 2)
    // 18 outer labels (no 180 at the right end) + 18 inner labels (no 180 at the left end) + 3 point labels
    expect(count(s, /<text /g)).toBe(18 + 18 + 3)
    expect(s.indexOf('>A<')).toBeGreaterThan(s.lastIndexOf('>170<')) // rays and labels drawn after the scale
    expect(s).not.toMatch(/aria-label="[^"]*60/) // the description never states the measure
  })

  it('places the ray where the inner scale reads its angle', () => {
    const s = protractor({ rays: [60] })
    // center (180,184), ray to radius 154 at 60°: (257, 50.63)
    expect(s).toContain('x2="257" y2="50.63"')
  })

  it('draws rim points and validates directions', () => {
    const s = protractor({ rays: [180], rimPoints: [{ deg: 30, label: 'P' }, { deg: 150, label: 'Q' }] })
    assertValidFigureSvg(s)
    expect(s).toContain('>P<')
    expect(() => protractor({ rays: [190] })).toThrow(RangeError)
    expect(() => protractor({ rays: [10], rayLabels: ['A', 'B'] })).toThrow(RangeError)
  })
})

describe('rays, polygons, sketches, circles, panels', () => {
  it('raysFigure draws arcs, right marks, and labels', () => {
    const s = raysFigure({ rays: [0, 35, 90], arcs: [{ from: 0, to: 35, label: '35°' }, { from: 35, to: 90, label: '?' }, { from: 0, to: 90, rightMark: true }], rayLabels: ['A', 'D', 'C'], vertexLabel: 'B' })
    assertValidFigureSvg(s)
    expect(s).toContain('>35°<')
    expect(count(s, /<path d="M[^"]*A/g)).toBe(2)
    expect(() => raysFigure({ rays: [0, 50], arcs: [{ from: 0, to: 50, rightMark: true }] })).toThrow(RangeError)
    expect(() => raysFigure({ rays: [] })).toThrow(RangeError)
    expect(raysDrawing({ rays: [0, 180] }).w).toBeGreaterThanOrEqual(300)
  })

  it('polygonFigure supports grid, labels, dashed lines, angle labels, right marks', () => {
    const s = polygonFigure({ points: [[0, 0], [6, 0], [4, 3], [0, 3]], grid: true, vertexLabels: ['A', 'B', 'C', 'D'], markRightAngles: true, angleLabels: ['', '56°', '', ''] })
    assertValidFigureSvg(s)
    expect(count(s, /stroke-width="1.5"\/>/g)).toBeGreaterThanOrEqual(2) // two right-angle marks
    expect(s).toContain('>56°<')
    const d = polygonFigure({ points: [[-2, -2], [2, -2], [2, 2], [-2, 2]], dashedLines: [{ through: [0, 0], angle: 45 }] })
    assertValidFigureSvg(d)
    expect(d).toContain('stroke-dasharray')
    expect(() => polygonFigure({ points: [[0, 0], [1, 1]] })).toThrow(RangeError)
    expect(() => polygonDrawing({ points: [[0, 0], [1, 0], [0, 1]], vertexLabels: ['A'] })).toThrow(RangeError)
  })

  it('clipLine clips to a box', () => {
    const seg = clipLine([0, 0], 0, { x0: -2, x1: 3, y0: -1, y1: 1 })!
    expect(seg[0][0]).toBeCloseTo(-2)
    expect(seg[1][0]).toBeCloseTo(3)
    expect(clipLine([0, 5], 0, { x0: -2, x1: 3, y0: -1, y1: 1 })).toBeNull()
  })

  it('lineSketch draws lines (2 arrows), rays (1 arrow + dot), segments (2 dots)', () => {
    const line = lineSketch({ items: [{ kind: 'line', from: [10, 10], to: [200, 10] }] })
    const ray = lineSketch({ items: [{ kind: 'ray', from: [10, 10], to: [200, 10] }] })
    const seg = lineSketch({ items: [{ kind: 'segment', from: [10, 10], to: [200, 10] }], labels: [{ at: [10, 10], text: 'P', anchor: 'start' }] })
    for (const s of [line, ray, seg]) assertValidFigureSvg(s)
    expect([count(line, /<path /g), count(line, /<circle /g)]).toEqual([2, 0])
    expect([count(ray, /<path /g), count(ray, /<circle /g)]).toEqual([1, 1])
    expect([count(seg, /<path /g), count(seg, /<circle /g)]).toEqual([0, 2])
    expect(() => lineSketch({ items: [{ kind: 'line', from: [1, 1], to: [1, 1] }] })).toThrow(RangeError)
  })

  it('circleParts shades k of n parts', () => {
    const s = circleParts({ parts: 8, shaded: 3 })
    assertValidFigureSvg(s)
    expect(() => circleParts({ parts: 4, shaded: 4 })).toThrow(RangeError)
    expect(() => circleParts({ parts: 1, shaded: 0 })).toThrow(RangeError)
  })

  it('panels lays out lettered drawings', () => {
    const d = polygonDrawing({ points: [[0, 0], [2, 0], [0, 2]] })
    const s = panels([d, d, d, d], 'Four shapes')
    assertValidFigureSvg(s)
    for (const l of ['A', 'B', 'C', 'D']) expect(s).toContain(`>${l}<`)
    expect(() => panels([d], 'one')).toThrow(RangeError)
  })
})

describe('measurement figures', () => {
  it('beaker draws ticks every step and labels every labelStep', () => {
    const s = beaker({ max: 500, tickStep: 25, labelStep: 100, level: 175 })
    assertValidFigureSvg(s)
    expect(count(s, /<text /g)).toBe(6)
    expect(s).not.toContain('175')
    expect(() => beaker({ max: 500, tickStep: 30, labelStep: 100, level: 100 })).toThrow(RangeError)
    expect(() => beaker({ max: 500, tickStep: 25, labelStep: 100, level: 600 })).toThrow(RangeError)
  })

  it('dialScale labels every labelStep and never prints the reading', () => {
    const s = dialScale({ max: 1000, tickStep: 50, labelStep: 200, value: 650, unit: 'grams' })
    assertValidFigureSvg(s)
    expect(count(s, /<text /g)).toBe(6 + 1)
    expect(s).not.toContain('650')
    expect(() => dialScale({ max: 1000, tickStep: 50, labelStep: 200, value: 1200, unit: 'g' })).toThrow(RangeError)
  })

  it('ruler numbers every whole unit', () => {
    const s = ruler({ unit: 'cm', length: 12, start: 3, end: 9 })
    assertValidFigureSvg(s)
    expect(count(s, /<text /g)).toBe(13 + 1)
    assertValidFigureSvg(ruler({ unit: 'in', length: 8, start: 1, end: 7 }))
    expect(() => ruler({ unit: 'cm', length: 12, start: 9, end: 3 })).toThrow(RangeError)
  })

  it('clock figures embed clock faces without leaking the time', () => {
    const two = twoClocks({ start: { hour: 3, minute: 15 }, end: { hour: 4, minute: 5 } })
    const one = singleClock({ hour: 9, minute: 40 })
    for (const s of [two, one]) {
      assertValidFigureSvg(s)
      expect(s).not.toMatch(/\d:\d\d/)
    }
    expect(count(two, /<svg /g)).toBe(1)
  })
})

// ---------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------

const ALL = [...teks46Templates, ...teks47Templates, ...teks48Templates]
const RUNS = 300

describe('strand 3 template coverage', () => {
  const codes = ['4.6A', '4.6B', '4.6C', '4.6D', '4.7A', '4.7B', '4.7C', '4.7D', '4.7E', '4.8A', '4.8B', '4.8C']
  const readiness = ['4.6D', '4.7C', '4.8C']
  for (const code of codes) {
    it(`${code} has templates at every difficulty${readiness.includes(code) ? ' (2+ each, readiness)' : ''}`, () => {
      for (const d of ['easy', 'medium', 'hard'] as const) {
        const n = ALL.filter((t) => t.teksCode === code && t.difficulty === d).length
        expect(n, `${code} ${d}`).toBeGreaterThanOrEqual(readiness.includes(code) ? 2 : 1)
      }
    })
  }
})

describe(`strand 3 templates: ${RUNS} generations each`, () => {
  for (const t of ALL) {
    it(t.id, () => {
      for (let i = 0; i < RUNS; i++) {
        const p = t.generate()
        const ctx = `${t.id}: ${p.questionText} -> ${p.correctAnswer}`
        expect(p.hint, ctx).toBeTruthy()
        expect(p.checkWork, ctx).toBeTruthy()
        expect(p.questionText, ctx).not.toMatch(/\.m\.\./)
        if (p.answerFormat === 'multiple-choice') {
          expect(p.choices!.filter((c) => c === p.correctAnswer).length, ctx).toBe(1)
          expect(p.questionText, ctx).not.toMatch(/\n[A-D]\)/)
        } else {
          expect(checkAnswer(p.correctAnswer, p.correctAnswer, p.answerFormat, p.acceptableAnswers), ctx).toBe(true)
        }
        // integer answers of 1,000 or more are written with commas, the way STAAR shows them
        const intValue = Number(p.correctAnswer.replace(/,/g, ''))
        if (p.answerFormat === 'integer') expect(intValue, ctx).toBeGreaterThanOrEqual(0)
        if (p.answerFormat === 'money') expect(Number(p.correctAnswer.replace('$', '')), ctx).toBeGreaterThan(0)
        // a figure must never print the typed answer as a label
        if (p.figureSvg && p.answerFormat === 'integer' && intValue > 10) {
          const labels = [...p.figureSvg.matchAll(/>([^<]+)</g)].map((m) => m[1])
          const isScale = /protractor|beaker|dial|ruler|clock|table/i.test(p.figureSvg.slice(0, 300))
          if (!isScale) expect(labels, ctx).not.toContain(p.correctAnswer)
        }
      }
    })
  }
})

describe('template math spot checks', () => {
  const byId = (id: string) => ALL.find((t) => t.id === id)!

  it('4.7C which-scale always offers the wrong-scale reading (40° vs 140°)', () => {
    for (const id of ['4.7C-which-scale-easy', '4.7C-which-scale-medium', '4.7C-which-scale-hard']) {
      for (let i = 0; i < 200; i++) {
        const p = byId(id).generate()
        const x = parseInt(p.correctAnswer, 10)
        expect(p.choices).toContain(`${180 - x}°`)
        expect(x === 90).toBe(false)
      }
    }
  })

  it('4.7C protractor rays point at the answer', () => {
    for (let i = 0; i < 200; i++) {
      const p = byId('4.7C-which-scale-easy').generate()
      const x = parseInt(p.correctAnswer, 10)
      // second ray endpoint: find angle from center (180,184)
      const ends = [...p.figureSvg!.matchAll(/<line x1="180" y1="184" x2="([\d.-]+)" y2="([\d.-]+)" stroke="currentColor" stroke-width="2.5"/g)]
      expect(ends.length).toBe(2)
      const dirs = ends.map(([, x2, y2]) => Math.round((Math.atan2(184 - Number(y2), Number(x2) - 180) * 180) / Math.PI))
      const base = dirs.find((d) => d === 0 || d === 180)!
      const other = dirs.find((d) => d !== base)!
      expect(Math.abs(other - base)).toBe(x)
    }
  })

  it('4.6C angle sets: exactly one choice is the asked kind', () => {
    const kindOf = (s: string) => {
      const max = Math.max(...s.match(/\d+/g)!.map(Number))
      return max === 90 ? 'right' : max > 90 ? 'obtuse' : 'acute'
    }
    for (let i = 0; i < 300; i++) {
      const p = byId('4.6C-which-triangle-hard').generate()
      if (!p.questionText.startsWith('Which set')) continue
      const kind = p.questionText.match(/(acute|right|obtuse) triangle/)![1]
      expect(p.choices!.filter((c) => kindOf(c) === kind)).toEqual([p.correctAnswer])
      for (const c of p.choices!) expect(c.match(/\d+/g)!.map(Number).reduce((a, b) => a + b, 0)).toBe(180)
    }
  })

  it('4.8 conversions match the STAAR reference sheet', () => {
    const f = Object.fromEntries(CONVERSIONS.map((c) => [`${c.big}>${c.small}`, c.f]))
    expect(f).toMatchObject({ 'mile>yard': 1760, 'yard>foot': 3, 'foot>inch': 12, 'kilometer>meter': 1000, 'meter>centimeter': 100, 'centimeter>millimeter': 10, 'gallon>quart': 4, 'quart>pint': 2, 'pint>cup': 2, 'cup>fluid ounce': 8, 'liter>milliliter': 1000, 'ton>pound': 2000, 'pound>ounce': 16, 'kilogram>gram': 1000, 'gram>milligram': 1000, 'year>month': 12, 'week>day': 7, 'day>hour': 24, 'hour>minute': 60, 'minute>second': 60 })
  })

  it('fmtTime formats a.m./p.m.', () => {
    expect(fmtTime(0)).toBe('12:00 a.m.')
    expect(fmtTime(9 * 60 + 5)).toBe('9:05 a.m.')
    expect(fmtTime(12 * 60)).toBe('12:00 p.m.')
    expect(fmtTime(13 * 60 + 45)).toBe('1:45 p.m.')
  })
})
