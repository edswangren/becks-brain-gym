import type { AnswerFormat, Difficulty, ProblemTemplate } from '../types'
import { CORE_STRAND_ID } from '../../data/core-skills'
import { randInt } from '../../utils/math'
import {
  KID_NAMES,
  type ProblemParts,
  type Pt,
  makeTemplate,
  multipleChoice,
  panelChoice,
  pick,
  pickDistractors,
  plural,
  polygonProps,
  randStep,
  sample,
  shuffle,
} from '../../utils/strand3-helpers'
import { barGraph, frequencyTable, numberLine } from '../../utils/svg'
import { rectangleFigure } from '../../utils/svg-computation'
import { dataDotPlot } from '../../utils/svg-data'
import { lineSketch, panels, polygonDrawing, polygonFigure, type SketchLabel } from '../../utils/svg-geometry'

// Core skills (Grade 3 foundations, see src/data/core-skills.ts): 3.6C, 3.7B, 3.7C, 3.8B, 3.6A
// strand is CORE_STRAND_ID (0). Easy and medium only.
// Easy: friendly numbers, one step, a figure when it helps. Medium: what a solid STAAR item looks like.

const T = (id: string, code: string, title: string, d: Difficulty, fmt: AnswerFormat, gen: () => ProblemParts): ProblemTemplate => ({
  ...makeTemplate(`core-${code}-${id}`, code, title, d, fmt, gen),
  strand: CORE_STRAND_ID,
})

const MINUS = '−'
const LETTERS = ['A', 'B', 'C', 'D']
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0)

interface Unit {
  abbr: string
  word: string
}
const UNITS: Unit[] = [
  { abbr: 'cm', word: 'centimeters' },
  { abbr: 'in.', word: 'inches' },
  { abbr: 'ft', word: 'feet' },
  { abbr: 'm', word: 'meters' },
]

// ===========================================================================
// 3.6C Area
// ===========================================================================

/** Rows of l squares written as repeated addition: "5 + 5 + 5". */
const rowsSum = (l: number, w: number) => Array.from({ length: w }, () => String(l)).join(' + ')

function areaCountSquares(): ProblemParts {
  const l = randInt(2, 7)
  const w = randInt(2, 5)
  const A = l * w
  return {
    questionText: 'Each small square is 1 square unit. What is the area of the rectangle in square units?',
    correctAnswer: String(A),
    figureSvg: rectangleFigure({ length: l, width: w, grid: true }),
    hint: 'Area is how many squares cover the inside. Count the squares in one row, then count the rows.',
    checkWork: `There ${w === 1 ? 'is' : 'are'} ${plural(w, 'row')} of ${l} squares. ${rowsSum(l, w)} = ${A}. The area is ${A} square units.`,
  }
}

function areaRowsTimes(): ProblemParts {
  const w = randInt(2, 5)
  const l = pick([3, 4, 5, 6, 7, 8].filter((x) => x !== w)) // not a square, so the row and column mistakes differ
  const A = l * w
  const wrong = pickDistractors(A, [2 * l + 2 * w, l + w, A - l, A + l, A - w, A + w], 3, (x) => x > 0)
  const mc = multipleChoice(
    `The rectangle has ${w} rows. Each row has ${l} squares. What is the area?`,
    `${A} square units`,
    wrong.map((x) => `${x} square units`),
  )
  return {
    ...mc,
    figureSvg: rectangleFigure({ length: l, width: w, grid: true }),
    hint: 'Area counts every square inside. Rows × squares in each row.',
    checkWork: `${w} rows × ${l} squares in each row = ${A} square units.${2 * l + 2 * w !== A ? ` (${2 * l + 2 * w} is the distance around, the perimeter.)` : ''}`,
  }
}

function areaSideLengths(): ProblemParts {
  const unit = pick(UNITS)
  const square = Math.random() < 0.25
  const l = randInt(4, 10)
  const w = square ? l : randInt(2, l - 1)
  const A = l * w
  const P = 2 * l + 2 * w
  const wrong = pickDistractors(A, [P, l + w, A - l, A + l, A - w, A + w], 3, (x) => x > 0)
  const mc = multipleChoice(
    `What is the area of the ${square ? 'square' : 'rectangle'}?`,
    `${A} square ${unit.word}`,
    wrong.map((x) => `${x} square ${unit.word}`),
  )
  return {
    ...mc,
    figureSvg: rectangleFigure({
      length: l,
      width: w,
      lengthLabel: `${l} ${unit.abbr}`,
      widthLabel: `${w} ${unit.abbr}`,
      ariaLabel: square ? 'A square with labeled sides' : 'A rectangle with labeled sides',
    }),
    hint: 'Area is the space inside. Multiply the length by the width.',
    checkWork: `${l} × ${w} = ${A} square ${unit.word}.${P !== A ? ` (${P} is the perimeter, the distance around.)` : ''}`,
  }
}

interface AreaStory {
  /** Square unit the answer is in ("feet"), or '' when the answer counts tiles. */
  unit: string
  text: (n: string, l: number, w: number) => string
}

const AREA_STORIES: AreaStory[] = [
  { unit: 'feet', text: (n, l, w) => `${n}'s rug is ${l} feet long and ${w} feet wide. How many square feet of floor does the rug cover?` },
  { unit: 'feet', text: (n, l, w) => `${n} plants a garden that is ${l} feet long and ${w} feet wide. What is the area of the garden in square feet?` },
  { unit: 'inches', text: (_, l, w) => `A class poster is ${l} inches long and ${w} inches wide. What is the area of the poster in square inches?` },
  { unit: 'meters', text: (_, l, w) => `The reading corner is a rectangle ${l} meters long and ${w} meters wide. What is its area in square meters?` },
  { unit: '', text: (n, l, w) => `${n} covers a table with square tiles. There are ${w} rows of tiles with ${l} tiles in each row. How many tiles does ${n} use?` },
]

function areaStory(): ProblemParts {
  const l = randInt(4, 10)
  const w = randInt(2, l - 1)
  const story = pick(AREA_STORIES)
  return {
    questionText: story.text(pick(KID_NAMES), l, w),
    correctAnswer: String(l * w),
    hint: story.unit ? 'Covering a space is area. Multiply length × width.' : 'Each row has the same number of tiles. Multiply rows × tiles in each row.',
    checkWork: story.unit ? `${l} × ${w} = ${l * w} square ${story.unit}.` : `${w} rows × ${l} tiles = ${l * w} tiles.`,
  }
}

// ===========================================================================
// 3.7B Perimeter
// ===========================================================================

type Px = [number, number]

/** Shape drawn with every side labeled (not to scale). Labels sit just outside each side. */
function labeledShape(pts: Px[], labels: string[], ariaLabel: string): string {
  const n = pts.length
  const cx = sum(pts.map((p) => p[0])) / n
  const cy = sum(pts.map((p) => p[1])) / n
  const sketchLabels: SketchLabel[] = pts.map((p, i) => {
    const q = pts[(i + 1) % n]
    const mx = (p[0] + q[0]) / 2
    const my = (p[1] + q[1]) / 2
    const len = Math.hypot(q[0] - p[0], q[1] - p[1])
    let nx = (q[1] - p[1]) / len
    let ny = -(q[0] - p[0]) / len
    if ((mx - cx) * nx + (my - cy) * ny < 0) {
      nx = -nx
      ny = -ny
    }
    const off = 14 + Math.abs(nx) * 22
    return { at: [mx, my], text: labels[i], dx: nx * off, dy: ny * off, size: 15 }
  })
  return lineSketch({
    items: pts.map((p, i) => ({ kind: 'segment' as const, from: p, to: pts[(i + 1) % n] })),
    labels: sketchLabels,
    width: 360,
    height: 210,
    ariaLabel,
  })
}

interface PerimShape {
  name: string
  pts: Px[]
  /** Side lengths in drawing order. */
  sides: () => number[]
}

const RECT_PX: Px[] = [[80, 40], [280, 40], [280, 165], [80, 165]]

const PERIM_SHAPES: PerimShape[] = [
  {
    name: 'rectangle',
    pts: RECT_PX,
    sides: () => {
      const l = randInt(4, 12)
      const w = randInt(2, l - 1)
      return [l, w, l, w]
    },
  },
  {
    name: 'triangle',
    pts: [[70, 175], [290, 175], [180, 35]],
    sides: () => {
      const b = randInt(3, 10)
      const s = randInt(Math.floor(b / 2) + 2, 12)
      return [b, s, s]
    },
  },
  {
    name: 'triangle',
    pts: [[70, 175], [290, 175], [120, 35]],
    sides: () => {
      // the short left side gets the smallest number so the drawing looks about right
      for (;;) {
        const [a, b, c] = sample([3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 3).sort((x, y) => y - x)
        if (a < b + c) return shuffle([a, b]).concat(c)
      }
    },
  },
  {
    name: 'shape',
    pts: [[80, 40], [220, 40], [290, 175], [80, 175]],
    sides: () => {
      const top = randInt(3, 8)
      const h = randInt(2, 7)
      return [top, h + randInt(1, 3), top + randInt(2, 5), h]
    },
  },
  {
    name: 'shape',
    pts: [[90, 180], [270, 180], [270, 100], [180, 35], [90, 100]],
    sides: () => {
      const a = randInt(4, 10)
      const w = randInt(2, 6)
      const r = randInt(Math.floor(a / 2) + 1, 8)
      return [a, w, r, r, w]
    },
  },
]

const lengthLabel = (n: number, u: Unit) => `${n} ${u.abbr}`

function perimAddSides(): ProblemParts {
  const shape = pick(PERIM_SHAPES)
  const unit = pick(UNITS)
  const s = shape.sides()
  const P = sum(s)
  return {
    questionText: `What is the perimeter of the ${shape.name} in ${unit.word}?`,
    correctAnswer: String(P),
    figureSvg: labeledShape(shape.pts, s.map((x) => lengthLabel(x, unit)), `A ${shape.name} with every side labeled`),
    hint: 'Perimeter is the distance all the way around. Add every side.',
    checkWork: `${s.join(' + ')} = ${P} ${unit.word}.`,
  }
}

function perimRectangleChoice(): ProblemParts {
  const unit = pick(UNITS)
  const l = randInt(3, 9)
  const w = randInt(2, l - 1)
  const P = 2 * l + 2 * w
  const wrong = pickDistractors(P, [l * w, l + w, 2 * l + w, l + 2 * w], 3)
  const mc = multipleChoice('What is the perimeter of the rectangle?', `${P} ${unit.word}`, wrong.map((x) => `${x} ${unit.word}`))
  return {
    ...mc,
    figureSvg: labeledShape(RECT_PX, [l, w, l, w].map((x) => lengthLabel(x, unit)), 'A rectangle with every side labeled'),
    hint: 'Go all the way around. Add all 4 sides, not just 2.',
    checkWork: `${l} + ${w} + ${l} + ${w} = ${P} ${unit.word}.${l * w !== P ? ` (${l * w} would be the area, the squares inside.)` : ''}`,
  }
}

function perimMissingSide(): ProblemParts {
  const unit = pick(UNITS)
  const kind = randInt(0, 2)
  if (kind === 0) {
    // rectangle with only two sides labeled: two lengths, then split what's left
    const l = randInt(4, 12)
    const w = randInt(2, l - 1)
    const P = 2 * l + 2 * w
    return {
      questionText: `The rectangle has a perimeter of ${P} ${unit.word}. What is the missing side length in ${unit.word}?`,
      correctAnswer: String(w),
      figureSvg: rectangleFigure({ length: l, width: w, lengthLabel: lengthLabel(l, unit), widthLabel: '?' }),
      hint: 'A rectangle has two long sides and two short sides. Take away the two long sides first.',
      checkWork: `${l} + ${l} = ${2 * l}. ${P} ${MINUS} ${2 * l} = ${P - 2 * l} for the two short sides. ${P - 2 * l} ÷ 2 = ${w} ${unit.word}.`,
    }
  }
  const shape = kind === 1 ? PERIM_SHAPES[2] : pick([PERIM_SHAPES[3], PERIM_SHAPES[4]])
  const s = shape.sides()
  // hide a side that is not repeated, so the answer can't be copied from another label
  const unique = s.map((_, i) => i).filter((i) => s.filter((x) => x === s[i]).length === 1)
  const miss = pick(unique.length ? unique : [0])
  const P = sum(s)
  const known = s.filter((_, i) => i !== miss)
  return {
    questionText: `The perimeter of the ${shape.name} is ${P} ${unit.word}. What is the length of the missing side in ${unit.word}?`,
    correctAnswer: String(s[miss]),
    figureSvg: labeledShape(shape.pts, s.map((x, i) => (i === miss ? '?' : lengthLabel(x, unit))), `A ${shape.name} with one side marked with a question mark`),
    hint: 'Add the sides you know. Then subtract that from the perimeter.',
    checkWork: `${known.join(' + ')} = ${sum(known)}. ${P} ${MINUS} ${sum(known)} = ${s[miss]} ${unit.word}.`,
  }
}

function perimTwoLabels(): ProblemParts {
  const unit = pick(UNITS)
  if (Math.random() < 0.3) {
    const s = pick([3, 5, 6, 7, 8, 9, 10]) // 4 × 4 = 4 + 4 + 4 + 4, so area can't be a distractor
    const P = 4 * s
    const wrong = pickDistractors(P, [s * s, 2 * s, s + 4, 3 * s], 3)
    const mc = multipleChoice(`All 4 sides of the square are ${s} ${unit.word} long. What is the perimeter of the square?`, `${P} ${unit.word}`, wrong.map((x) => `${x} ${unit.word}`))
    return {
      ...mc,
      figureSvg: rectangleFigure({ length: s, width: s, lengthLabel: lengthLabel(s, unit), ariaLabel: 'A square with one side labeled' }),
      hint: 'A square has 4 sides that are all the same length. Add all 4.',
      checkWork: `${s} + ${s} + ${s} + ${s} = ${P} ${unit.word}. (${s * s} would be the area.)`,
    }
  }
  const l = randInt(4, 12)
  const w = randInt(2, l - 1)
  const P = 2 * l + 2 * w
  const wrong = pickDistractors(P, [l + w, l * w, 2 * l + w, l + 2 * w], 3)
  const mc = multipleChoice('What is the perimeter of the rectangle?', `${P} ${unit.word}`, wrong.map((x) => `${x} ${unit.word}`))
  return {
    ...mc,
    figureSvg: rectangleFigure({ length: l, width: w, lengthLabel: lengthLabel(l, unit), widthLabel: lengthLabel(w, unit) }),
    hint: 'Only 2 sides have labels. The sides across from them are the same length. Add all 4 sides.',
    checkWork: `${l} + ${w} + ${l} + ${w} = ${P} ${unit.word}. (${l + w} is only 2 sides.)`,
  }
}

// ===========================================================================
// 3.7C Time math (minutes)
// ===========================================================================

/** Minutes after 12:00 -> "3:05" (no a.m./p.m.; these stay inside one part of the day). */
function clock(total: number): string {
  const h = Math.floor(total / 60) % 12 || 12
  return `${h}:${String(total % 60).padStart(2, '0')}`
}

interface Activity {
  name: string
  /** Start hours that make sense on a 12-hour clock. */
  hours: number[]
}

const ACTIVITIES: Activity[] = [
  { name: 'Recess', hours: [10, 11, 1] },
  { name: 'Lunch', hours: [11, 12] },
  { name: 'Art class', hours: [9, 10, 1, 2] },
  { name: 'Soccer practice', hours: [4, 5, 6] },
  { name: 'Piano practice', hours: [3, 4, 5] },
  { name: 'The movie', hours: [2, 3, 6, 7] },
  { name: 'Library time', hours: [9, 10, 1] },
  { name: 'The bake sale', hours: [8, 9, 2] },
]

const timeLine = (hour: number, startMin: number) =>
  numberLine({
    min: hour * 60,
    max: hour * 60 + 60,
    intervals: 12,
    formatTick: (v, i) => (i % 3 === 0 ? clock(v) : ''),
    points: [{ value: hour * 60 + startMin, label: 'Start' }],
    ariaLabel: 'A number line of minutes in one hour, with the start time marked',
  })

interface MinuteStory {
  add: boolean
  text: (n: string, a: number, b: number) => string
}

const MINUTE_STORIES: MinuteStory[] = [
  { add: true, text: (n, a, b) => `${n} reads for ${a} minutes. Then ${n} practices spelling for ${b} minutes. How many minutes is that in all?` },
  { add: true, text: (n, a, b) => `${n} walks the dog for ${a} minutes in the morning and ${b} minutes after school. How many minutes does ${n} walk the dog in all?` },
  { add: true, text: (n, a, b) => `${n} spends ${a} minutes on math homework and ${b} minutes on reading. How many minutes is that in all?` },
  { add: false, text: (n, a, b) => `Recess is ${a} minutes long. ${n} has played for ${b} minutes. How many minutes of recess are left?` },
  { add: false, text: (n, a, b) => `${n}'s soccer game lasts ${a} minutes. ${b} minutes have gone by. How many minutes are left?` },
]

function timeAddMinutes(): ProblemParts {
  const story = pick(MINUTE_STORIES)
  const n = pick(KID_NAMES)
  if (story.add) {
    const a = randStep(5, 40, 5)
    const b = randStep(5, 55 - a, 5)
    return {
      questionText: story.text(n, a, b),
      correctAnswer: String(a + b),
      figureSvg: numberLine({ min: 0, max: 60, intervals: 12, ariaLabel: 'A number line of minutes from 0 to 60' }),
      hint: `Start at ${a} on the number line. Jump ahead ${b} more minutes.`,
      checkWork: `${a} + ${b} = ${a + b} minutes.`,
    }
  }
  const a = pick([20, 25, 30, 40, 45, 50, 60])
  const b = randStep(5, a - 5, 5)
  return {
    questionText: story.text(n, a, b),
    correctAnswer: String(a - b),
    figureSvg: numberLine({ min: 0, max: 60, intervals: 12, ariaLabel: 'A number line of minutes from 0 to 60' }),
    hint: `Count up from ${b} to ${a} on the number line.`,
    checkWork: `${a} ${MINUS} ${b} = ${a - b} minutes.`,
  }
}

function timeEndWithinHour(): ProblemParts {
  const act = pick(ACTIVITIES)
  const hour = pick(act.hours)
  const startMin = randStep(0, 35, 5)
  const dur = randStep(10, 55 - startMin, 5)
  const start = hour * 60 + startMin
  const end = start + dur
  // subtracted instead of adding, moved the hour too, counted 10 minutes off
  const wrong = pickDistractors(end, [start - dur, end + 60, end - 10, end + 10], 3, (v) => v > 0)
  const mc = multipleChoice(`${act.name} starts at ${clock(start)}. It lasts ${dur} minutes. What time does it end?`, clock(end), wrong.map(clock))
  return {
    ...mc,
    figureSvg: timeLine(hour, startMin),
    hint: `Start at ${clock(start)}. Count forward ${dur} minutes. Each small jump is 5 minutes.`,
    checkWork: `${clock(start)} + ${dur} minutes: ${startMin} + ${dur} = ${startMin + dur}, so it ends at ${clock(end)}.`,
  }
}

function timeElapsed(): ProblemParts {
  const act = pick(ACTIVITIES)
  const hour = pick(act.hours)
  const cross = Math.random() < 0.5
  const startMin = cross ? randStep(30, 55, 5) : randStep(0, 30, 5)
  const dur = cross ? randStep(60 - startMin + 5, 60 - startMin + 30, 5) : randStep(10, 55 - startMin, 5)
  const start = hour * 60 + startMin
  const end = start + dur
  const toHour = 60 - startMin
  return {
    questionText: `${act.name} started at ${clock(start)} and ended at ${clock(end)}. How many minutes did it last?`,
    correctAnswer: String(dur),
    hint: cross ? `Count up to the next hour first. Then count the minutes after the hour.` : `Count up from ${clock(start)} to ${clock(end)}.`,
    checkWork: cross
      ? `${clock(start)} to ${clock(start + toHour)} is ${toHour} minutes. ${clock(start + toHour)} to ${clock(end)} is ${dur - toHour} minutes. ${toHour} + ${dur - toHour} = ${dur} minutes.`
      : startMin === 0
        ? `From ${clock(start)} to ${clock(end)} is ${dur} minutes.`
        : `From ${clock(start)} to ${clock(end)}: ${end % 60} ${MINUS} ${startMin} = ${dur} minutes.`,
  }
}

function timeCrossHour(): ProblemParts {
  const act = pick(ACTIVITIES)
  const hour = pick(act.hours)
  const startMin = randStep(25, 55, 5)
  const dur = randStep(Math.max(15, 60 - startMin + 5), 45, 5)
  const start = hour * 60 + startMin
  const end = start + dur
  if (Math.random() < 0.5) {
    const noCarry = end - 60 // forgot to move to the next hour
    const wrong = pickDistractors(end, [noCarry, start - dur, end + 10, end - 10], 3, (v) => v > 0)
    const mc = multipleChoice(`${act.name} starts at ${clock(start)}. It lasts ${dur} minutes. What time does it end?`, clock(end), wrong.map(clock))
    return {
      ...mc,
      hint: `Count up to the next hour first. How many minutes are left to add after that?`,
      checkWork: `${clock(start)} + ${60 - startMin} minutes = ${clock(start + 60 - startMin)}. Then ${dur - (60 - startMin)} more minutes is ${clock(end)}.`,
    }
  }
  const noBorrow = start + 60 // forgot to go back an hour
  const wrong = pickDistractors(start, [noBorrow, end + dur, start + 10, start - 10], 3, (v) => v > 0)
  const mc = multipleChoice(`${act.name} ended at ${clock(end)}. It lasted ${dur} minutes. What time did it start?`, clock(start), wrong.map(clock))
  const back = end % 60
  return {
    ...mc,
    hint: 'Count back from the end time. Go back to the hour first.',
    checkWork: `Back ${back} minutes from ${clock(end)} is ${clock(end - back)}. Back ${dur - back} more minutes is ${clock(start)}.`,
  }
}

// ===========================================================================
// 3.8B Read graphs
// ===========================================================================

interface VoteSet {
  title: string
  /** Column header for the categories, e.g. "Fruit". */
  head: string
  cats: string[]
}

const VOTE_SETS: VoteSet[] = [
  { title: 'Favorite Fruit', head: 'Fruit', cats: ['Apple', 'Banana', 'Grape', 'Orange'] },
  { title: 'Favorite Sport', head: 'Sport', cats: ['Soccer', 'Baseball', 'Football', 'Swimming'] },
  { title: 'Favorite Pet', head: 'Pet', cats: ['Dog', 'Cat', 'Fish', 'Lizard'] },
  { title: 'Favorite Color', head: 'Color', cats: ['Blue', 'Yellow', 'Red', 'Green'] },
  { title: 'Favorite Recess Game', head: 'Game', cats: ['Tag', 'Kickball', 'Swings', 'Slide'] },
  { title: 'Favorite Snack', head: 'Snack', cats: ['Tacos', 'Pizza', 'Nachos', 'Kolaches'] },
]

/** n distinct values from lo..hi (in steps of 1), in random order. */
function distinctCounts(n: number, lo: number, hi: number): number[] {
  return sample(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i), n)
}

function voteSetup(n = 4) {
  const set = pick(VOTE_SETS)
  const idx = sample([0, 1, 2, 3], n).sort((a, b) => a - b)
  return { set, cats: idx.map((i) => set.cats[i]) }
}

function pictograph(set: VoteSet, cats: string[], pics: number[], key: number): string {
  return frequencyTable({
    title: set.title,
    headers: [set.head, `Each ★ = ${key} students`],
    rows: cats.map((c, i) => [c, Array.from({ length: pics[i] }, () => '★').join(' ')] as [string, string]),
    ariaLabel: `Pictograph titled ${set.title}. Each star stands for ${key} students.`,
  })
}

function graphPictographEasy(): ProblemParts {
  const { set, cats } = voteSetup(4)
  const pics = distinctCounts(4, 1, 6)
  const key = 2
  const fig = pictograph(set, cats, pics, key)
  const thing = set.head.toLowerCase()
  if (Math.random() < 0.55) {
    const i = randInt(0, 3)
    return {
      questionText: `The pictograph shows the students' favorite ${thing}. How many students chose ${cats[i]}?`,
      correctAnswer: String(pics[i] * key),
      figureSvg: fig,
      hint: `Count the stars for ${cats[i]}. Each star is ${key} students, so skip count by ${key}.`,
      checkWork: `${cats[i]} has ${plural(pics[i], 'star')}. ${pics[i]} × ${key} = ${pics[i] * key} students.`,
    }
  }
  const [i, j] = sample([0, 1, 2, 3], 2)
  const [hi, lo] = pics[i] > pics[j] ? [i, j] : [j, i]
  const diff = (pics[hi] - pics[lo]) * key
  return {
    questionText: `The pictograph shows the students' favorite ${thing}. How many more students chose ${cats[hi]} than ${cats[lo]}?`,
    correctAnswer: String(diff),
    figureSvg: fig,
    hint: `Find how many students chose each one. Each star is ${key} students. Then subtract.`,
    checkWork: `${cats[hi]}: ${pics[hi]} × ${key} = ${pics[hi] * key}. ${cats[lo]}: ${pics[lo]} × ${key} = ${pics[lo] * key}. ${pics[hi] * key} ${MINUS} ${pics[lo] * key} = ${diff}.`,
  }
}

function graphPictographMedium(): ProblemParts {
  const { set, cats } = voteSetup(4)
  const pics = distinctCounts(4, 1, 7)
  const key = pick([5, 5, 10])
  const fig = pictograph(set, cats, pics, key)
  const thing = set.head.toLowerCase()
  const kind = randInt(0, 2)
  if (kind === 0) {
    const [i, j] = sample([0, 1, 2, 3], 2)
    const [hi, lo] = pics[i] > pics[j] ? [i, j] : [j, i]
    const d = pics[hi] - pics[lo]
    const ans = d * key
    // forgot the key, added the two instead, used the key as 2
    const wrong = pickDistractors(ans, [d, (pics[hi] + pics[lo]) * key, d * 2, ans + key], 3, (x) => x > 0)
    const mc = multipleChoice(`The pictograph shows the students' favorite ${thing}. How many more students chose ${cats[hi]} than ${cats[lo]}?`, String(ans), wrong.map(String))
    return {
      ...mc,
      figureSvg: fig,
      hint: `Each star stands for ${key} students, not 1. Find each amount, then subtract.`,
      checkWork: `${cats[hi]}: ${pics[hi]} × ${key} = ${pics[hi] * key}. ${cats[lo]}: ${pics[lo]} × ${key} = ${pics[lo] * key}. ${pics[hi] * key} ${MINUS} ${pics[lo] * key} = ${ans}.`,
    }
  }
  if (kind === 1) {
    const [i, j] = sample([0, 1, 2, 3], 2).sort((a, b) => a - b)
    const p = pics[i] + pics[j]
    const ans = p * key
    const wrong = pickDistractors(ans, [p, p + key, Math.abs(pics[i] - pics[j]) * key, ans + key], 3, (x) => x > 0)
    const mc = multipleChoice(`The pictograph shows the students' favorite ${thing}. How many students chose ${cats[i]} or ${cats[j]}?`, String(ans), wrong.map(String))
    return {
      ...mc,
      figureSvg: fig,
      hint: `Count the stars for both rows. Each star is ${key} students.`,
      checkWork: `${pics[i]} + ${pics[j]} = ${plural(p, 'star')}. ${p} × ${key} = ${ans} students.`,
    }
  }
  const p = sum(pics)
  const ans = p * key
  const wrong = pickDistractors(ans, [p, ans - key, ans + key, p + key], 3, (x) => x > 0)
  const mc = multipleChoice(`The pictograph shows the students' favorite ${thing}. How many students voted in all?`, String(ans), wrong.map(String))
  return {
    ...mc,
    figureSvg: fig,
    hint: `Count all the stars. Then remember each star is ${key} students.`,
    checkWork: `${pics.join(' + ')} = ${plural(p, 'star')}. ${p} × ${key} = ${ans} students.`,
  }
}

function graphBarEasy(): ProblemParts {
  const { set, cats } = voteSetup(4)
  const step = pick([2, 5])
  const values = distinctCounts(4, 1, 8).map((v) => v * step)
  const fig = barGraph({ labels: cats, values, title: set.title, step })
  const thing = set.head.toLowerCase()
  if (Math.random() < 0.5) {
    const i = randInt(0, 3)
    return {
      questionText: `The bar graph shows the students' favorite ${thing}. How many students chose ${cats[i]}?`,
      correctAnswer: String(values[i]),
      figureSvg: fig,
      hint: `Go to the top of the ${cats[i]} bar. Look left to read the number. The lines count by ${step}s.`,
      checkWork: `The ${cats[i]} bar stops at ${values[i]}. ${values[i]} students chose ${cats[i]}.`,
    }
  }
  const [i, j] = sample([0, 1, 2, 3], 2)
  const [hi, lo] = values[i] > values[j] ? [i, j] : [j, i]
  const diff = values[hi] - values[lo]
  return {
    questionText: `The bar graph shows the students' favorite ${thing}. How many more students chose ${cats[hi]} than ${cats[lo]}?`,
    correctAnswer: String(diff),
    figureSvg: fig,
    hint: `Read both bars. The lines count by ${step}s. Then subtract.`,
    checkWork: `${cats[hi]}: ${values[hi]}. ${cats[lo]}: ${values[lo]}. ${values[hi]} ${MINUS} ${values[lo]} = ${diff}.`,
  }
}

function graphBarMedium(): ProblemParts {
  const { set, cats } = voteSetup(4)
  // a step of 2 with bars that stop halfway between lines, or a step of 5 or 10
  const step = pick([2, 5, 10])
  const values = step === 2 ? distinctCounts(4, 3, 18) : distinctCounts(4, 1, 8).map((v) => v * step)
  const fig = barGraph({ labels: cats, values, title: set.title, step })
  const thing = set.head.toLowerCase()
  const [i, j, k] = sample([0, 1, 2, 3], 3)
  const misread = (v: number) => Math.round(v / step) // counted grid lines instead of reading the scale
  if (Math.random() < 0.5) {
    const ans = values[i] + values[j]
    const wrong = pickDistractors(ans, [misread(values[i]) + misread(values[j]), Math.abs(values[i] - values[j]), ans + step, ans - step], 3, (x) => x > 0)
    const mc = multipleChoice(`The bar graph shows the students' favorite ${thing}. How many students chose ${cats[i]} or ${cats[j]}?`, String(ans), wrong.map(String))
    return {
      ...mc,
      figureSvg: fig,
      hint: `The lines count by ${step}s. Read each bar carefully, then add.`,
      checkWork: `${cats[i]}: ${values[i]}. ${cats[j]}: ${values[j]}. ${values[i]} + ${values[j]} = ${ans}.`,
    }
  }
  // two-step: how many more chose X than Y and Z together (X is the biggest of the three)
  const ordered = [i, j, k].sort((a, b) => values[b] - values[a])
  const [big, s1, s2] = ordered
  const ans = values[big] - (values[s1] + values[s2])
  if (ans <= 0) {
    const both = values[s1] + values[s2]
    const wrong = pickDistractors(both, [misread(values[s1]) + misread(values[s2]), values[s1] - values[s2], both + step, both - step, values[big]], 3, (x) => x > 0)
    const mc = multipleChoice(`The bar graph shows the students' favorite ${thing}. How many students chose ${cats[s1]} or ${cats[s2]}?`, String(both), wrong.map(String))
    return {
      ...mc,
      figureSvg: fig,
      hint: `The lines count by ${step}s. Read each bar carefully, then add.`,
      checkWork: `${cats[s1]}: ${values[s1]}. ${cats[s2]}: ${values[s2]}. ${values[s1]} + ${values[s2]} = ${both}.`,
    }
  }
  const wrong = pickDistractors(ans, [values[big] - values[s1], values[big] + values[s1] + values[s2], ans + step, misread(values[big]) - misread(values[s1]) - misread(values[s2])], 3, (x) => x > 0)
  const mc = multipleChoice(
    `The bar graph shows the students' favorite ${thing}. How many more students chose ${cats[big]} than ${cats[s1]} and ${cats[s2]} put together?`,
    String(ans),
    wrong.map(String),
  )
  return {
    ...mc,
    figureSvg: fig,
    hint: `First add ${cats[s1]} and ${cats[s2]}. Then subtract from ${cats[big]}.`,
    checkWork: `${values[s1]} + ${values[s2]} = ${values[s1] + values[s2]}. ${values[big]} ${MINUS} ${values[s1] + values[s2]} = ${ans}.`,
  }
}

interface DotContext {
  title: string
  axis: string
  /** "have 2 pets" */
  did: (v: number) => string
  max: number
}

const DOT_CONTEXTS: DotContext[] = [
  { title: 'Pets at Home', axis: 'Number of pets', did: (v) => `have ${plural(v, 'pet')}`, max: 4 },
  { title: 'Books Read This Week', axis: 'Number of books', did: (v) => `read ${plural(v, 'book')}`, max: 5 },
  { title: 'Goals Scored', axis: 'Number of goals', did: (v) => `scored ${plural(v, 'goal')}`, max: 5 },
  { title: 'Lost Teeth', axis: 'Number of teeth lost', did: (v) => `lost ${plural(v, 'tooth', 'teeth')}`, max: 5 },
]

function graphDotOrTableEasy(): ProblemParts {
  if (Math.random() < 0.5) {
    const ctx = pick(DOT_CONTEXTS)
    const vals = Array.from({ length: ctx.max + 1 }, (_, v) => v)
    const counts = distinctCounts(vals.length, 1, Math.max(6, vals.length))
    const fig = dataDotPlot({ categories: vals.map(String), counts, title: ctx.title, axisLabel: ctx.axis })
    if (Math.random() < 0.5) {
      const v = pick(vals)
      return {
        questionText: `Each dot is one student. How many students ${ctx.did(v)}?`,
        correctAnswer: String(counts[v]),
        figureSvg: fig,
        hint: `Find ${v} on the line. Count the dots above it.`,
        checkWork: `There ${counts[v] === 1 ? 'is' : 'are'} ${plural(counts[v], 'dot')} above ${v}.`,
      }
    }
    const [a, b] = sample(vals, 2)
    const [hi, lo] = counts[a] > counts[b] ? [a, b] : [b, a]
    return {
      questionText: `Each dot is one student. How many more students ${ctx.did(hi)} than ${ctx.did(lo).replace(/^\w+ /, '')}?`,
      correctAnswer: String(counts[hi] - counts[lo]),
      figureSvg: fig,
      hint: 'Count the dots above each number. Then subtract.',
      checkWork: `${hi}: ${plural(counts[hi], 'dot')}. ${lo}: ${plural(counts[lo], 'dot')}. ${counts[hi]} ${MINUS} ${counts[lo]} = ${counts[hi] - counts[lo]}.`,
    }
  }
  const { set, cats } = voteSetup(pick([3, 4]))
  const counts = distinctCounts(cats.length, 2, 12)
  const fig = frequencyTable({ title: set.title, headers: [set.head, 'Number of students'], rows: cats.map((c, i) => [c, counts[i]] as [string, number]) })
  const thing = set.head.toLowerCase()
  if (Math.random() < 0.5) {
    const total = sum(counts)
    return {
      questionText: `The table shows the students' favorite ${thing}. How many students voted in all?`,
      correctAnswer: String(total),
      figureSvg: fig,
      hint: 'Add every number in the second column.',
      checkWork: `${counts.join(' + ')} = ${total}.`,
    }
  }
  const [i, j] = sample(cats.map((_, k) => k), 2)
  const [hi, lo] = counts[i] > counts[j] ? [i, j] : [j, i]
  return {
    questionText: `The table shows the students' favorite ${thing}. How many more students chose ${cats[hi]} than ${cats[lo]}?`,
    correctAnswer: String(counts[hi] - counts[lo]),
    figureSvg: fig,
    hint: '"How many more" means subtract.',
    checkWork: `${counts[hi]} ${MINUS} ${counts[lo]} = ${counts[hi] - counts[lo]}.`,
  }
}

// ===========================================================================
// 3.6A Shape attributes
// ===========================================================================

interface Shape {
  name: string
  pts: Pt[]
}

const SHAPES: Shape[] = [
  { name: 'triangle', pts: [[0, 0], [4, 0], [2, 3]] },
  { name: 'right triangle', pts: [[0, 0], [4, 0], [0, 3]] },
  { name: 'triangle', pts: [[0, 0], [5, 0], [1, 3]] },
  { name: 'square', pts: [[0, 0], [3, 0], [3, 3], [0, 3]] },
  { name: 'rectangle', pts: [[0, 0], [5, 0], [5, 2], [0, 2]] },
  { name: 'rectangle', pts: [[0, 0], [2, 0], [2, 4], [0, 4]] },
  { name: 'rhombus', pts: [[0, 2], [3, 0], [6, 2], [3, 4]] },
  { name: 'parallelogram', pts: [[0, 0], [4, 0], [5, 2], [1, 2]] },
  { name: 'trapezoid', pts: [[0, 0], [6, 0], [4, 3], [2, 3]] },
  { name: 'trapezoid', pts: [[0, 0], [5, 0], [3, 3], [0, 3]] },
  { name: 'kite', pts: [[2, 0], [4, 3], [2, 4], [0, 3]] },
  { name: 'pentagon', pts: [[0, 0], [4, 0], [4, 2], [2, 5], [0, 2]] },
  { name: 'pentagon', pts: [[1, 0], [5, 0], [6, 3], [3, 5], [0, 3]] },
  { name: 'hexagon', pts: [[1, 0], [4, 0], [5, 2], [4, 4], [1, 4], [0, 2]] },
  { name: 'hexagon', pts: [[0, 0], [4, 0], [4, 2], [3, 4], [1, 4], [0, 2]] },
  { name: 'octagon', pts: [[1, 0], [3, 0], [4, 1], [4, 3], [3, 4], [1, 4], [0, 3], [0, 1]] },
]

const sidesOf = (s: Shape) => s.pts.length
const rightOf = (s: Shape) => polygonProps(s.pts).rightAngles
const SIDE_NAME: Record<number, string> = { 3: 'triangle', 4: 'quadrilateral', 5: 'pentagon', 6: 'hexagon', 8: 'octagon' }

function shapeCount(): ProblemParts {
  // pick the answer first so 4 doesn't dominate
  const n = pick([3, 4, 5, 6, 8])
  const shape = pick(SHAPES.filter((s) => sidesOf(s) === n))
  const askVertices = Math.random() < 0.5
  return {
    questionText: askVertices ? 'A vertex is a corner where two sides meet. How many vertices does this shape have?' : 'How many sides does this shape have?',
    correctAnswer: String(n),
    figureSvg: polygonFigure({ points: shape.pts, ariaLabel: 'A flat shape' }),
    hint: askVertices ? 'Put your finger on one corner. Count each corner as you go around.' : 'Start at one side and count each side as you go around.',
    checkWork: `This ${SIDE_NAME[n]} has ${n} sides and ${n} vertices.`,
  }
}

function shapeQuadrilateral(): ProblemParts {
  const quads = SHAPES.filter((s) => sidesOf(s) === 4)
  const others = SHAPES.filter((s) => sidesOf(s) !== 4)
  const not = Math.random() < 0.4
  const target = pick(not ? others : quads)
  const rest = not ? sample(quads, 3) : sample(others, 3)
  const idx = randInt(0, 3)
  const shapes = [...rest]
  shapes.splice(idx, 0, target)
  const pc = panelChoice(not ? 'Which shape is NOT a quadrilateral?' : 'Which shape is a quadrilateral?', LETTERS[idx])
  return {
    ...pc,
    figureSvg: panels(shapes.map((s) => polygonDrawing({ points: s.pts })), 'Four shapes labeled A to D'),
    hint: 'A quadrilateral is any shape with exactly 4 sides. Count the sides of each shape.',
    checkWork: not
      ? `Shape ${LETTERS[idx]} has ${sidesOf(target)} sides, so it is not a quadrilateral. The others each have 4 sides.`
      : `Shape ${LETTERS[idx]} has 4 sides, so it is a quadrilateral. The others have ${shapes.filter((_, i) => i !== idx).map(sidesOf).join(', ')} sides.`,
  }
}

interface SortRule {
  text: string
  fits: (s: Shape) => boolean
  why: string
}

const SORT_RULES: SortRule[] = [
  { text: '4 sides and 4 right angles', fits: (s) => sidesOf(s) === 4 && rightOf(s) === 4, why: 'has 4 sides and 4 square corners' },
  { text: '4 sides and exactly 2 right angles', fits: (s) => sidesOf(s) === 4 && rightOf(s) === 2, why: 'has 4 sides and 2 square corners' },
  { text: '4 sides and no right angles', fits: (s) => sidesOf(s) === 4 && rightOf(s) === 0, why: 'has 4 sides and no square corners' },
  { text: '3 sides and 1 right angle', fits: (s) => sidesOf(s) === 3 && rightOf(s) === 1, why: 'has 3 sides and 1 square corner' },
  { text: 'more than 4 vertices', fits: (s) => sidesOf(s) > 4, why: `has more than 4 corners` },
  { text: '5 sides and 2 right angles', fits: (s) => sidesOf(s) === 5 && rightOf(s) === 2, why: 'has 5 sides and 2 square corners' },
]

function shapeSortRule(): ProblemParts {
  const rule = pick(SORT_RULES)
  const yes = SHAPES.filter(rule.fits)
  const no = SHAPES.filter((s) => !rule.fits(s))
  const target = pick(yes)
  // near misses first: shapes that match one of the two attributes, so both clues matter
  const sameSides = no.filter((s) => sidesOf(s) === sidesOf(target))
  const sameRight = no.filter((s) => sidesOf(s) !== sidesOf(target) && rightOf(s) === rightOf(target))
  const first = [sameSides, sameRight].filter((g) => g.length).map((g) => pick(g))
  const rest = shuffle([...first, ...shuffle(no.filter((s) => !first.includes(s)))].slice(0, 3))
  const idx = randInt(0, 3)
  const shapes = [...rest]
  shapes.splice(idx, 0, target)
  const pc = panelChoice(`Beck's group has only shapes with ${rule.text}. Which shape belongs in Beck's group?`, LETTERS[idx])
  const desc = (s: Shape) => `${sidesOf(s)} sides, ${rightOf(s) === 0 ? 'no' : rightOf(s)} right angle${rightOf(s) === 1 ? '' : 's'}`
  return {
    ...pc,
    figureSvg: panels(shapes.map((s) => polygonDrawing({ points: s.pts, grid: true })), 'Four shapes on grids, labeled A to D'),
    hint: 'A right angle is a square corner, like a corner of the grid. Check every clue for each shape.',
    checkWork: `Shape ${LETTERS[idx]} ${rule.why}. ${shapes.map((s, i) => (i === idx ? '' : `${LETTERS[i]}: ${desc(s)}`)).filter(Boolean).join('. ')}.`,
  }
}

// ===========================================================================
// Templates
// ===========================================================================

export const coreMeasureDataTemplates: ProblemTemplate[] = [
  // 3.6C Area
  T('count-squares', '3.6C', 'Count the squares', 'easy', 'integer', areaCountSquares),
  T('rows-times', '3.6C', 'Rows × squares in a row', 'easy', 'multiple-choice', areaRowsTimes),
  T('side-lengths', '3.6C', 'Area from side lengths', 'medium', 'multiple-choice', areaSideLengths),
  T('story', '3.6C', 'Area word problems', 'medium', 'integer', areaStory),
  // 3.7B Perimeter
  T('add-sides', '3.7B', 'Add the sides', 'easy', 'integer', perimAddSides),
  T('rectangle', '3.7B', 'Perimeter of a rectangle', 'easy', 'multiple-choice', perimRectangleChoice),
  T('missing-side', '3.7B', 'Find the missing side', 'medium', 'integer', perimMissingSide),
  T('two-labels', '3.7B', 'Perimeter with sides you can’t see', 'medium', 'multiple-choice', perimTwoLabels),
  // 3.7C Time math
  T('add-minutes', '3.7C', 'Add and subtract minutes', 'easy', 'integer', timeAddMinutes),
  T('end-time', '3.7C', 'When does it end?', 'easy', 'multiple-choice', timeEndWithinHour),
  T('elapsed', '3.7C', 'How long did it last?', 'medium', 'integer', timeElapsed),
  T('cross-hour', '3.7C', 'Start and end times past the hour', 'medium', 'multiple-choice', timeCrossHour),
  // 3.8B Read graphs
  T('pictograph', '3.8B', 'Read a pictograph', 'easy', 'integer', graphPictographEasy),
  T('bar-graph', '3.8B', 'Read a bar graph', 'easy', 'integer', graphBarEasy),
  T('dot-plot-table', '3.8B', 'Dot plots and tables', 'easy', 'integer', graphDotOrTableEasy),
  T('pictograph-key', '3.8B', 'Pictographs with a key of 5 or 10', 'medium', 'multiple-choice', graphPictographMedium),
  T('bar-graph-two-step', '3.8B', 'Bar graph problems', 'medium', 'multiple-choice', graphBarMedium),
  // 3.6A Shape attributes
  T('count-sides', '3.6A', 'Count sides and vertices', 'easy', 'integer', shapeCount),
  T('quadrilateral', '3.6A', 'Find the quadrilateral', 'easy', 'multiple-choice', shapeQuadrilateral),
  T('sort-rule', '3.6A', 'Sort shapes by sides and right angles', 'medium', 'multiple-choice', shapeSortRule),
]
