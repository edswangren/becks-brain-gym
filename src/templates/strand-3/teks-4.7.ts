import type { AnswerFormat, Difficulty, ProblemTemplate } from '../types'
import { gcd, randInt } from '../../utils/math'
import { type ProblemParts, makeTemplate, multipleChoice, panelChoice, pick, pickDistractors, randStep, sample, shuffle } from '../../utils/strand3-helpers'
import { type AngleArc, circleParts, panels, protractor, raysDrawing, raysFigure } from '../../utils/svg-geometry'

// 4.7A — an angle measure is the part of a circle its rays cut off
// 4.7B — 1 degree is 1/360 of a circle
// 4.7C — measure angles with a protractor (readiness)
// 4.7D — identify / draw an angle with a given measure
// 4.7E — unknown angle in two adjacent angles

const NAMES = ['Beck', 'Ana', 'Mateo', 'Priya', 'Jayden', 'Sofia', 'Eli', 'Zoe', 'Diego', 'Kai']
const LETTERS = ['A', 'B', 'C', 'D']

function simplify(n: number, d: number): string {
  const g = gcd(n, d)
  return `${n / g}/${d / g}`
}

// ===========================================================================
// 4.7A
// ===========================================================================

function circlePartsProblem(parts: number, shaded: number): ProblemParts {
  const each = 360 / parts
  const answer = shaded * each
  return {
    questionText: `The circle is cut into ${parts} equal parts. How many degrees is the shaded angle at the center?`,
    correctAnswer: String(answer),
    figureSvg: circleParts({ parts, shaded }),
    hint: 'A full turn around a circle is 360°. How many degrees is one part?',
    checkWork: `360° ÷ ${parts} = ${each}° for each part. The angle covers ${shaded} part${shaded > 1 ? 's' : ''}: ${shaded} × ${each}° = ${answer}°.`,
  }
}

function make47AEasy(): ProblemParts {
  return Math.random() < 0.8 ? circlePartsProblem(4, randInt(1, 3)) : circlePartsProblem(2, 1)
}

function make47AMedium(): ProblemParts {
  const parts = pick([6, 8, 10, 12])
  return circlePartsProblem(parts, randInt(1, parts - 1))
}

const TURNS: { text: string; num: number; den: number }[] = [
  { text: '1/4', num: 1, den: 4 },
  { text: '1/2', num: 1, den: 2 },
  { text: '1/8', num: 1, den: 8 },
  { text: '1/3', num: 1, den: 3 },
  { text: '1/6', num: 1, den: 6 },
  { text: '3/4', num: 3, den: 4 },
  { text: '1/12', num: 1, den: 12 },
]

function make47AHardTurns(): ProblemParts {
  if (Math.random() < 0.5) {
    // minute hand: each minute is 6°, each number on the clock is 30°
    const from = randInt(0, 11)
    const steps = randInt(1, 8)
    const to = (from + steps) % 12
    const num = (h: number) => (h === 0 ? 12 : h)
    return {
      questionText: `The minute hand of a clock turns from the ${num(from)} to the ${num(to)}, going clockwise. How many degrees does it turn?`,
      correctAnswer: String(steps * 30),
      hint: 'The 12 numbers split the circle into 12 equal parts. How many degrees is each part?',
      checkWork: `360° ÷ 12 = 30° from one number to the next. From ${num(from)} to ${num(to)} is ${steps} ${steps === 1 ? 'jump' : 'jumps'}: ${steps} × 30° = ${steps * 30}°.`,
    }
  }
  const name = pick(['Dillo', 'Beck', 'Ana', 'Kai'])
  for (;;) {
    const [a, b] = sample(TURNS, 2)
    const da = (360 * a.num) / a.den
    const db = (360 * b.num) / b.den
    if (da + db >= 360) continue
    const what = name === 'Dillo' ? 'Dillo the armadillo spins in place' : `${name} spins on a skateboard`
    return {
      questionText: `${what}. First a ${a.text} turn, then another ${b.text} turn the same way. How many degrees is that in all?`,
      correctAnswer: String(da + db),
      hint: 'Change each turn to degrees. A full turn is 360°.',
      checkWork: `${a.text} of 360° = ${da}°. ${b.text} of 360° = ${db}°. ${da}° + ${db}° = ${da + db}°.`,
    }
  }
}

const FRACTION_ANGLES = [30, 36, 40, 45, 60, 72, 90, 120, 135, 144, 150, 180, 210, 240, 270, 300]

function make47AHardFraction(): ProblemParts {
  const deg = pick(FRACTION_ANGLES)
  const frac = simplify(deg, 360)
  return {
    questionText: `An angle measures ${deg}°. What fraction of a full circle does it turn through? Write a fraction.`,
    correctAnswer: frac,
    acceptableAnswers: [`${deg}/360`],
    hint: 'A full circle is 360°. The angle is that many degrees out of 360.',
    checkWork: `${deg}° out of 360° is ${deg}/360${frac !== `${deg}/360` ? `, which simplifies to ${frac}` : ''}.`,
  }
}

// ===========================================================================
// 4.7B
// ===========================================================================

function make47BEasy(): ProblemParts {
  const kind = randInt(0, 2)
  if (kind === 0) {
    const n = randInt(15, 170)
    return {
      questionText: `An angle turns through ${n} one-degree angles. What is its measure in degrees?`,
      correctAnswer: String(n),
      hint: 'Each one-degree angle adds 1°.',
      checkWork: `${n} one-degree angles make ${n} × 1° = ${n}°.`,
    }
  }
  if (kind === 1) {
    const n = randStep(20, 170, 5)
    return {
      questionText: `How many one-degree angles fit in a ${n}° angle?`,
      correctAnswer: String(n),
      hint: 'A 1° angle is the smallest piece. How many 1° pieces make the whole angle?',
      checkWork: `A ${n}° angle is made of ${n} one-degree angles.`,
    }
  }
  const which = pick([
    { q: 'a full circle', a: 360 },
    { q: 'half of a circle', a: 180 },
    { q: 'a quarter of a circle', a: 90 },
  ])
  return {
    questionText: `How many one-degree angles fit in ${which.q}?`,
    correctAnswer: String(which.a),
    hint: 'A full circle is cut into 360 one-degree angles.',
    checkWork: `A full circle has 360 one-degree angles${which.a !== 360 ? `, so ${which.q} has 360 ÷ ${360 / which.a} = ${which.a}` : ''}.`,
  }
}

function make47BMedium(): ProblemParts {
  if (Math.random() < 0.25) {
    return {
      questionText: 'A circle is cut into 360 equal angles. What fraction of the circle is one 1° angle?',
      correctAnswer: '1/360',
      hint: 'How many equal parts is the circle cut into? One part is 1 out of that many.',
      checkWork: 'There are 360 equal one-degree angles in a circle, so 1° is 1/360 of the circle.',
    }
  }
  const n = randInt(2, 29)
  const name = pick(NAMES)
  return {
    questionText: `${name}'s angle turns through ${n} one-degree angles. What fraction of a full circle is that?`,
    correctAnswer: `${n}/360`,
    hint: 'Each 1° angle is 1/360 of a circle.',
    checkWork: `Each 1° is 1/360 of a circle. ${n} of them make ${n}/360 of the circle.`,
  }
}

function make47BHard(): ProblemParts {
  const kind = randInt(0, 2)
  if (kind === 0) {
    const a = randInt(20, 80)
    const t = pick([{ t: '1/4', d: 90 }, { t: '1/3', d: 120 }, { t: '1/2', d: 180 }])
    const [n1, n2] = sample(NAMES, 2)
    return {
      questionText: `${n1}'s angle turns through ${a} one-degree angles. ${n2}'s angle turns through ${t.t} of a circle. How many degrees bigger is ${n2}'s angle?`,
      correctAnswer: String(t.d - a),
      hint: `First change ${t.t} of a circle into degrees.`,
      checkWork: `${t.t} of 360° = ${t.d}°. ${n1}'s angle is ${a}°. ${t.d}° − ${a}° = ${t.d - a}°.`,
    }
  }
  if (kind === 1) {
    const rate = pick([1, 2, 3, 5])
    const t = pick([{ t: 'a quarter turn', d: 90 }, { t: 'a half turn', d: 180 }, { t: 'a full turn', d: 360 }])
    return {
      questionText: `A lawn sprinkler turns ${rate === 1 ? '1 degree' : `${rate} degrees`} every second. How many seconds does it take to make ${t.t}?`,
      correctAnswer: String(t.d / rate),
      hint: 'How many degrees is the turn? Then think about how many seconds that takes.',
      checkWork: `${t.t[0].toUpperCase()}${t.t.slice(1)} is ${t.d}°. ${t.d} ÷ ${rate} = ${t.d / rate} seconds.`,
    }
  }
  const a = randInt(20, 70)
  return {
    questionText: `An angle measures ${a}°. How many more one-degree angles must be added to make a right angle?`,
    correctAnswer: String(90 - a),
    hint: 'A right angle is made of 90 one-degree angles.',
    checkWork: `A right angle is 90°. 90 − ${a} = ${90 - a} more one-degree angles.`,
  }
}

// ===========================================================================
// 4.7C — protractor
// ===========================================================================

type Base = 'right' | 'left'
/** Ray direction for a reading on the scale whose 0 is at the base side. */
const dirFor = (base: Base, reading: number) => (base === 'right' ? reading : 180 - reading)
const scaleName = (base: Base) => (base === 'right' ? 'inner' : 'outer')
const kindWord = (x: number) => (x < 90 ? 'acute, so it must be less than 90°' : 'obtuse, so it must be more than 90°')

/** Angle with one ray on the baseline. */
function protractorRead(x: number, base: Base, labeled: boolean): string {
  const rays = [base === 'right' ? 0 : 180, dirFor(base, x)]
  return protractor(labeled ? { rays, rayLabels: ['A', 'C'], vertexLabel: 'B' } : { rays })
}

function readCheck(x: number, base: Base): string {
  return `The ray on the baseline points to 0 on the ${scaleName(base)} scale, so read the ${scaleName(base)} scale. The other ray points to ${x}. The angle is ${kindWord(x)}. It is ${x}°, not ${180 - x}°.`
}

function readAngleMC(step: number): ProblemParts {
  const x = pick(Array.from({ length: 179 }, (_, i) => i + 1).filter((v) => v % step === 0 && v >= 15 && v <= 165 && Math.abs(v - 90) >= 5))
  const base: Base = pick(['right', 'left'])
  const wrong = pickDistractors(x, shuffle([180 - x, x + 10, x - 10]).concat([180 - x + 10, 180 - x - 10, x + 5, x - 5]), 3, (v) => v > 0 && v < 180)
  const mc = multipleChoice('What is the measure of the angle?', `${x}°`, wrong.map((w) => `${w}°`))
  return {
    ...mc,
    figureSvg: protractorRead(x, base, false),
    hint: 'Find the 0 that the bottom ray passes through. Count on that same scale.',
    checkWork: readCheck(x, base),
  }
}

function readAngleTyped(): ProblemParts {
  const x = pick([20, 30, 40, 50, 60, 70, 80, 100, 110, 120, 130, 140, 150, 160])
  const base: Base = pick(['right', 'left'])
  return {
    questionText: 'Use the protractor. What is the measure of ∠ABC in degrees?',
    correctAnswer: String(x),
    figureSvg: protractorRead(x, base, true),
    hint: 'Is the angle smaller or bigger than a square corner? Use that to pick the right scale.',
    checkWork: readCheck(x, base),
  }
}

/** Neither ray is on 0: subtract the two readings on one scale. */
function offsetRead(step: number): ProblemParts {
  const base: Base = pick(['right', 'left'])
  const r1 = randStep(step === 10 ? 10 : 15, 70, step)
  const r2 = randStep(r1 + 30, Math.min(r1 + 120, 165), step)
  const rays = [dirFor(base, r1), dirFor(base, r2)]
  const name = pick(NAMES)
  return {
    questionText: `${name}'s protractor slipped, so neither ray is on 0. What is the measure of ∠ABC in degrees?`,
    correctAnswer: String(r2 - r1),
    figureSvg: protractor({ rays, rayLabels: ['A', 'C'], vertexLabel: 'B' }),
    hint: 'Read where each ray crosses the SAME scale. How far apart are the two numbers?',
    checkWork: `On the ${scaleName(base)} scale, ray BA is at ${r1} and ray BC is at ${r2}. ${r2} − ${r1} = ${r2 - r1}°. (The other scale gives ${180 - r1} − ${180 - r2} = ${r2 - r1}° too.)`,
  }
}

function threeRays(): ProblemParts {
  const base: Base = pick(['right', 'left'])
  const r1 = randStep(25, 95, 5)
  const r2 = randStep(r1 + 25, 160, 5)
  const rays = [base === 'right' ? 0 : 180, dirFor(base, r1), dirFor(base, r2)]
  const ask = pick(['DBC', 'DBC', 'ABD'] as const)
  const answer = ask === 'DBC' ? r2 - r1 : r1
  return {
    questionText: `Use the protractor. What is the measure of ∠${ask} in degrees?`,
    correctAnswer: String(answer),
    figureSvg: protractor({ rays, rayLabels: ['A', 'D', 'C'], vertexLabel: 'B' }),
    hint: `Find the two rays that make ∠${ask}. Read both on the scale that starts at 0 on ray BA.`,
    checkWork:
      ask === 'DBC'
        ? `Ray BA is on 0 of the ${scaleName(base)} scale. On that scale ray BD is at ${r1} and ray BC is at ${r2}. ∠DBC = ${r2} − ${r1} = ${answer}°.`
        : `Ray BA is on 0 of the ${scaleName(base)} scale. Ray BD points to ${r1} on that scale, so ∠ABD = ${r1}°.`,
  }
}

// ===========================================================================
// 4.7D — identify / draw an angle of a given measure
// ===========================================================================

function angleDrawing(deg: number) {
  const rot = deg >= 150 ? randInt(0, 15) : randInt(0, 30)
  const arc: AngleArc = deg === 90 ? { from: rot, to: rot + 90, rightMark: true } : { from: rot, to: rot + deg, radius: 30 }
  return raysDrawing({ rays: [rot, rot + deg], arcs: [arc], length: 110 })
}

function make47DEasy(): ProblemParts {
  const SIZES = [30, 45, 60, 90, 120, 135, 150, 180]
  for (;;) {
    const set = sample(SIZES, 4)
    const sorted = [...set].sort((a, b) => a - b)
    if (sorted.some((v, i) => i > 0 && v - sorted[i - 1] < 30)) continue
    const idx = randInt(0, 3)
    const target = set[idx]
    const pc = panelChoice(`Which angle measures ${target}°?`, LETTERS[idx])
    const benchmark = target === 90 ? 'a square corner (right angle)' : target === 180 ? 'a straight line' : target < 90 ? 'smaller than a square corner' : 'bigger than a square corner but less than a straight line'
    return {
      ...pc,
      figureSvg: panels(set.map(angleDrawing), 'Four angles labeled A to D'),
      hint: 'Compare each angle to a square corner (90°) and a straight line (180°).',
      checkWork: `A ${target}° angle is ${benchmark}. Angle ${LETTERS[idx]} is the one that fits. The others measure ${set.filter((_, i) => i !== idx).map((v) => `${v}°`).join(', ')}.`,
    }
  }
}

function drawWithProtractor(base: Base, step: number): ProblemParts {
  const valid = Array.from({ length: 141 }, (_, i) => i + 20).filter((v) => v % step === 0 && (v <= 80 || v >= 100) && (step > 1 || v % 5 !== 0))
  const x = pick(valid)
  const readings = [x, 180 - x, x + 10, x - 10]
  const pointLetters = shuffle(['P', 'Q', 'R', 'S'])
  const rimPoints = readings.map((r, i) => ({ deg: dirFor(base, r), label: pointLetters[i] }))
  const correct = pointLetters[0]
  const name = pick(NAMES)
  return {
    questionText: `${name} wants to draw ∠ABC so that it measures ${x}°. Ray BA is already drawn. Which point should ${name} connect to B to make ray BC?`,
    correctAnswer: correct,
    choices: ['P', 'Q', 'R', 'S'],
    figureSvg: protractor({ rays: [base === 'right' ? 0 : 180], rayLabels: ['A'], vertexLabel: 'B', rimPoints }),
    hint: 'Ray BA passes through 0 on one scale. Count up to the angle on that same scale.',
    checkWork: `Ray BA lines up with 0 on the ${scaleName(base)} scale. Count to ${x} on the ${scaleName(base)} scale: that is point ${correct}. Point ${pointLetters[1]} is ${x} on the wrong scale, which would make a ${180 - x}° angle.`,
  }
}

// ===========================================================================
// 4.7E — adjacent angles
// ===========================================================================

interface AdjacentFig {
  a: number
  b: number
  labelA: string
  labelB: string
  /** How the whole angle ABC is shown: an outer arc (with wholeLabel), a right-angle mark, or a straight line. */
  whole: 'arc' | 'right' | 'straight'
  wholeLabel?: string
}

function adjacentFigure({ a, b, labelA, labelB, whole, wholeLabel }: AdjacentFig): string {
  const s = a + b
  const arcs: AngleArc[] = [
    { from: 0, to: a, label: labelA, radius: 42 },
    { from: a, to: s, label: labelB, radius: 42 },
  ]
  // whole-angle label sits outside its arc, over the middle of the bigger part (away from ray BD)
  if (whole === 'arc') arcs.push({ from: 0, to: s, label: wholeLabel, radius: 100, labelAt: a >= b ? a / 2 : a + b / 2 })
  if (whole === 'right') arcs.push({ from: 0, to: 90, rightMark: true })
  return raysFigure({ rays: [0, a, s], arcs, rayLabels: ['A', 'D', 'C'], vertexLabel: 'B', length: 150, ariaLabel: 'Two angles side by side that share ray BD' })
}

function make47EEasy(): ProblemParts {
  for (;;) {
    const a = randStep(30, 100, 5)
    const b = randStep(30, 100, 5)
    if (a + b > 165) continue
    const find = pick(['whole', 'part'] as const)
    const s = a + b
    const figureSvg = adjacentFigure(find === 'whole' ? { a, b, labelA: `${a}°`, labelB: `${b}°`, whole: 'arc', wholeLabel: '?' } : { a, b, labelA: `${a}°`, labelB: '?', whole: 'arc', wholeLabel: `${s}°` })
    if (find === 'whole') {
      return {
        questionText: `∠ABD measures ${a}° and ∠DBC measures ${b}°. What is the measure of ∠ABC?`,
        correctAnswer: String(s),
        figureSvg,
        hint: 'The two smaller angles fit together to make the big angle.',
        checkWork: `∠ABC is made of ∠ABD and ∠DBC: ${a}° + ${b}° = ${s}°.`,
      }
    }
    return {
      questionText: `∠ABC measures ${s}°. ∠ABD measures ${a}°. What is the measure of ∠DBC?`,
      correctAnswer: String(b),
      figureSvg,
      hint: 'The big angle is split into two parts. You know the big angle and one part.',
      checkWork: `${a}° + ∠DBC = ${s}°, so ∠DBC = ${s}° − ${a}° = ${b}°.`,
    }
  }
}

function make47EMedium(): ProblemParts {
  const right = Math.random() < 0.5
  const total = right ? 90 : 180
  const a = right ? randStep(20, 70, 5) : randStep(25, 155, 5)
  const b = total - a
  const figureSvg = adjacentFigure({ a, b, labelA: `${a}°`, labelB: '?', whole: right ? 'right' : 'straight' })
  return {
    questionText: right
      ? `∠ABC is a right angle. ∠ABD measures ${a}°. What is the measure of ∠DBC?`
      : `Points A, B, and C are on a straight line, so ∠ABC is a straight angle. ∠ABD measures ${a}°. What is the measure of ∠DBC?`,
    correctAnswer: String(b),
    figureSvg,
    hint: right ? 'How many degrees is a right angle?' : 'How many degrees is a straight angle?',
    checkWork: `A ${right ? 'right angle' : 'straight angle'} is ${total}°. ${total}° − ${a}° = ${b}°.`,
  }
}

function make47EHardEquation(): ProblemParts {
  const kind = pick(['right', 'straight', 'arc'] as const)
  const total = kind === 'right' ? 90 : kind === 'straight' ? 180 : randStep(100, 170, 5)
  const a = randInt(18, total - 18)
  const figureSvg = adjacentFigure({ a, b: total - a, labelA: `${a}°`, labelB: 'x', whole: kind, wholeLabel: `${total}°` })
  const intro = kind === 'right' ? '∠ABC is a right angle.' : kind === 'straight' ? 'Points A, B, and C are on a straight line.' : `∠ABC measures ${total}°.`
  const correct = pick([`${a} + x = ${total}`, `x = ${total} − ${a}`])
  const wrong = [`x = ${total} + ${a}`, `x − ${a} = ${total}`, `${total} + x = ${a}`]
  const mc = multipleChoice(`${intro} Which equation can be used to find x, the measure of ∠DBC in degrees?`, correct, wrong)
  return {
    ...mc,
    figureSvg,
    hint: 'The two small angles add up to the whole angle.',
    checkWork: `∠ABD + ∠DBC = ∠ABC, so ${a} + x = ${total}. That is the same as x = ${total} − ${a}. (x = ${total - a}°)`,
  }
}

function make47EHardFraction(): ProblemParts {
  const t = pick([
    { text: '1/4 of a circle', deg: 90 },
    { text: '1/3 of a circle', deg: 120 },
    { text: '1/2 of a circle', deg: 180 },
    { text: '3/8 of a circle', deg: 135 },
    { text: '1/6 of a circle', deg: 60 },
  ])
  let a = randInt(15, t.deg - 15)
  if (a % 5 === 0) a += 1
  const name = pick(NAMES)
  // the whole is given as a fraction of a circle, so its degrees are not printed in the figure
  const figureSvg = adjacentFigure({ a, b: t.deg - a, labelA: `${a}°`, labelB: '?', whole: t.deg === 90 ? 'right' : t.deg === 180 ? 'straight' : 'arc' })
  return {
    questionText: `${name} drew ∠ABC so it turns through ${t.text}. Then ${name} drew ray BD inside it. ∠ABD measures ${a}°. What is the measure of ∠DBC?`,
    correctAnswer: String(t.deg - a),
    figureSvg,
    hint: 'First change the fraction of a circle into degrees. A full circle is 360°.',
    checkWork: `${t.text} = ${t.deg}°. ∠DBC = ${t.deg}° − ${a}° = ${t.deg - a}°.`,
  }
}

// ===========================================================================

const T = (id: string, code: string, title: string, d: Difficulty, fmt: AnswerFormat, gen: () => ProblemParts) =>
  makeTemplate(`${code}-${id}-${d}`, code, title, d, fmt, gen)

export const teks47Templates: ProblemTemplate[] = [
  T('circle-parts', '4.7A', 'Angles as parts of a circle', 'easy', 'integer', make47AEasy),
  T('circle-parts', '4.7A', 'Angles as parts of a circle', 'medium', 'integer', make47AMedium),
  T('turns', '4.7A', 'Turns and clock hands', 'hard', 'integer', make47AHardTurns),
  T('fraction-of-circle', '4.7A', 'Angle as a fraction of a circle', 'hard', 'fraction', make47AHardFraction),

  T('one-degree', '4.7B', 'One-degree angles', 'easy', 'integer', make47BEasy),
  T('degree-fraction', '4.7B', '1° is 1/360 of a circle', 'medium', 'fraction', make47BMedium),
  T('degree-steps', '4.7B', 'Degree word problems', 'hard', 'integer', make47BHard),

  T('which-scale', '4.7C', 'Read the protractor (which scale?)', 'easy', 'multiple-choice', () => readAngleMC(10)),
  T('measure', '4.7C', 'Measure ∠ABC', 'easy', 'integer', readAngleTyped),
  T('which-scale', '4.7C', 'Read the protractor (which scale?)', 'medium', 'multiple-choice', () => readAngleMC(5)),
  T('slipped', '4.7C', 'Protractor not on 0', 'medium', 'integer', () => offsetRead(10)),
  T('which-scale', '4.7C', 'Read to the nearest degree', 'hard', 'multiple-choice', () => readAngleMC(1)),
  T('slipped', '4.7C', 'Protractor not on 0', 'hard', 'integer', () => offsetRead(5)),
  T('three-rays', '4.7C', 'Measure with three rays', 'hard', 'integer', threeRays),

  T('which-angle', '4.7D', 'Which angle is it?', 'easy', 'multiple-choice', make47DEasy),
  T('draw', '4.7D', 'Draw an angle with a protractor', 'medium', 'multiple-choice', () => drawWithProtractor('right', 5)),
  T('draw', '4.7D', 'Draw an angle with a protractor', 'hard', 'multiple-choice', () => drawWithProtractor(pick(['left', 'left', 'right']), 1)),

  T('add-parts', '4.7E', 'Adjacent angles', 'easy', 'integer', make47EEasy),
  T('right-straight', '4.7E', 'Missing angle in a right or straight angle', 'medium', 'integer', make47EMedium),
  T('equation', '4.7E', 'Which equation finds the angle?', 'hard', 'multiple-choice', make47EHardEquation),
  T('fraction-whole', '4.7E', 'Missing angle: whole as a fraction of a circle', 'hard', 'integer', make47EHardFraction),
]
