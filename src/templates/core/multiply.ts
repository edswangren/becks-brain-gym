import type { AnswerFormat, Difficulty, GeneratedProblem, ProblemTemplate } from '../types'
import { CORE_STRAND_ID } from '../../data/core-skills'
import { randInt } from '../../utils/math'
import { fmt, kid, mcProblem, pick, retry } from '../../utils/computation-helpers'
import { pickDistractors } from '../../utils/strand3-helpers'
import { areaModel, dotArray, stripDiagram } from '../../utils/svg-computation'

// Core skills (Grade 3 foundations, see src/data/core-skills.ts): 3.4F, 3.4G, 3.4K
// strand is CORE_STRAND_ID (0). Easy and medium only. Easy is for a kid who is still shaky:
// friendly factors (2, 3, 4, 5, 10), one step, short stems, a picture when it helps.

type Gen = () => GeneratedProblem

function tpl(code: string, key: string, difficulty: Difficulty, title: string, answerFormat: AnswerFormat, gen: Gen): ProblemTemplate {
  return {
    id: `core-${code}-${key}-${difficulty}`,
    teksCode: code,
    strand: CORE_STRAND_ID,
    title,
    difficulty,
    answerFormat,
    generate: () => ({ ...gen(), answerFormat }),
  }
}

function intAnswer(questionText: string, answer: number, hint: string, checkWork: string, figureSvg?: string): GeneratedProblem {
  return { questionText, correctAnswer: fmt(answer), answerFormat: 'integer', hint, checkWork, figureSvg }
}

const MINUS = '−'

/** Random order for the two factors, so Beck sees both 4 × 7 and 7 × 4. */
function ordered(a: number, b: number): [number, number] {
  return Math.random() < 0.5 ? [a, b] : [b, a]
}

/** "5, 10, 15, 20" — the first `n` multiples of `f`. */
function countBy(f: number, n: number): string {
  return Array.from({ length: n }, (_, i) => fmt(f * (i + 1))).join(', ')
}

// ---------------------------------------------------------------------------
// Fact strategies: which factor to lean on, a hint, and worked steps
// ---------------------------------------------------------------------------

// Friendliest factor first: the strategy uses that one, and `n` is the other.
const STRATEGY_ORDER = [0, 1, 10, 2, 5, 9, 4, 3, 6, 8, 7]

function strategy(a: number, b: number): { f: number; n: number } {
  const f = STRATEGY_ORDER.find((x) => x === a || x === b)!
  return { f, n: f === a ? b : a }
}

function factHint(a: number, b: number): string {
  const { f, n } = strategy(a, b)
  switch (f) {
    case 0: return `Think: ${n} groups with nothing in each group.`
    case 1: return `Think: 1 group of ${n}.`
    case 2: return `Times 2 means double. What is ${n} + ${n}?`
    case 3: return `Double ${n}, then add one more ${n}.`
    case 4: return `Double ${n}, then double that answer.`
    case 5: return `Count by 5s, ${n} times.`
    case 10: return `Count by 10s, ${n} times.`
    case 6: return `Find 5 × ${n}, then add one more ${n}.`
    case 7: return `Find 5 × ${n} and 2 × ${n}, then add them.`
    case 8: return `Find 4 × ${n}, then double it.`
    default: return `Find 10 × ${n}, then take away one ${n}.`
  }
}

function factSteps(a: number, b: number): string {
  const { f, n } = strategy(a, b)
  const p = a * b
  const end = `So ${a} × ${b} = ${p}.`
  switch (f) {
    case 0: return `Zero groups, or groups of zero, make 0. ${end}`
    case 1: return `1 group of ${n} is ${n}. ${end}`
    case 2: return `${n} + ${n} = ${2 * n}. ${end}`
    case 3: return `${n} + ${n} = ${2 * n}, and ${2 * n} + ${n} = ${3 * n}. ${end}`
    case 4: return `${n} + ${n} = ${2 * n}, and ${2 * n} + ${2 * n} = ${4 * n}. ${end}`
    case 5: return `Count by 5s: ${countBy(5, n)}. ${end}`
    case 10: return `Count by 10s: ${countBy(10, n)}. ${end}`
    case 6: return `5 × ${n} = ${5 * n}, and ${5 * n} + ${n} = ${6 * n}. ${end}`
    case 7: return `5 × ${n} = ${5 * n} and 2 × ${n} = ${2 * n}. ${5 * n} + ${2 * n} = ${7 * n}. ${end}`
    case 8: return `4 × ${n} = ${4 * n}, and ${4 * n} + ${4 * n} = ${8 * n}. ${end}`
    default: return `10 × ${n} = ${10 * n}, and ${10 * n} ${MINUS} ${n} = ${9 * n}. ${end}`
  }
}

const EASY_FACTORS = [2, 2, 5, 5, 10, 10, 3, 4] as const

/** An easy fact: one factor from 2, 3, 4, 5, 10 (rarely 0 or 1), the other 1..10. */
function easyFact(): [number, number] {
  const roll = Math.random()
  if (roll < 0.05) return ordered(0, randInt(2, 10))
  if (roll < 0.1) return ordered(1, randInt(2, 10))
  return ordered(pick(EASY_FACTORS), randInt(2, 10))
}

/** A medium fact: both factors 2..10, at least one of them 6..9; most of the time both are (the hard facts). */
function hardFact(): [number, number] {
  return ordered(randInt(6, 9), Math.random() < 0.6 ? randInt(6, 9) : pick([2, 3, 4, 5, 10]))
}

function factStem(a: number, b: number): string {
  return pick([`What is ${a} × ${b}?`, `Find the product: ${a} × ${b}`, `${a} × ${b} = ?`])
}

// ---------------------------------------------------------------------------
// 3.4F Times tables
// ---------------------------------------------------------------------------

const factEasy: Gen = () => {
  const [a, b] = easyFact()
  return intAnswer(factStem(a, b), a * b, factHint(a, b), factSteps(a, b))
}

const arrayEasy: Gen = () => {
  const rows = randInt(2, 5)
  const cols = randInt(2, 10)
  const q = pick([
    `The array has ${rows} rows. Each row has ${cols} dots. How many dots are there?`,
    `How many dots are in this array of ${rows} rows of ${cols}?`,
  ])
  return intAnswer(
    q,
    rows * cols,
    `Count by ${cols}s, one time for each row.`,
    `${rows} rows of ${cols}: ${countBy(cols, rows)}. ${rows} × ${cols} = ${rows * cols}.`,
    dotArray({ rows, cols, groupBy: cols > 5 ? 5 : undefined, ariaLabel: `An array of dots in ${rows} rows` }),
  )
}

const arrayMatchEasy: Gen = () => {
  const rows = randInt(2, 5)
  const cols = randInt(2, 9)
  const fact = (r: number, c: number) => `${r} × ${c} = ${r * c}`
  return mcProblem(
    'Which multiplication fact matches the array?',
    fact(rows, cols),
    [`${rows} + ${cols} = ${rows + cols}`, fact(rows, cols + 1), fact(rows + 1, cols)],
    {
      hint: 'Count the rows. Then count the dots in one row.',
      checkWork: `There are ${rows} rows with ${cols} dots in each row, so ${fact(rows, cols)}.`,
      figureSvg: dotArray({ rows, cols, ariaLabel: 'An array of dots' }),
    },
  )
}

const skipCountEasy: Gen = () => {
  const f = pick([2, 3, 4, 5, 10, 5, 2, 10])
  if (Math.random() < 0.5) {
    const shown = randInt(3, 7)
    const next = f * (shown + 1)
    return intAnswer(
      `Skip count by ${f}s: ${countBy(f, shown)}. What number comes next?`,
      next,
      `Add ${f} to the last number.`,
      `${fmt(f * shown)} + ${f} = ${fmt(next)}. That is ${shown + 1} × ${f} = ${fmt(next)}.`,
    )
  }
  const n = randInt(3, 10)
  return intAnswer(
    `Count by ${f}s to find ${n} × ${f}: ${countBy(f, 3)}, ... What is ${n} × ${f}?`,
    n * f,
    `Keep counting by ${f}s until you have said ${n} numbers.`,
    `${countBy(f, n)}. The ${n}th number is ${fmt(n * f)}, so ${n} × ${f} = ${fmt(n * f)}.`,
  )
}

const missingEasy: Gen = () => {
  const f = pick(EASY_FACTORS)
  const n = randInt(2, 10)
  const p = f * n
  const form = randInt(0, 2)
  if (form === 2) {
    return intAnswer(
      `What is ${p} ÷ ${f}?`,
      n,
      `Think: ${f} × what number = ${p}?`,
      `${f} × ${n} = ${p}, so ${p} ÷ ${f} = ${n}.`,
    )
  }
  const eq = form === 0 ? `${f} × ? = ${p}` : `? × ${f} = ${p}`
  return intAnswer(
    `${eq}. What is the missing number?`,
    n,
    `Count by ${f}s until you reach ${p}. How many numbers did you say?`,
    `${countBy(f, n)}. That is ${n} numbers, so ${f} × ${n} = ${p}. The missing number is ${n}.`,
  )
}

const factMedium: Gen = () => {
  const [a, b] = hardFact()
  return intAnswer(factStem(a, b), a * b, factHint(a, b), factSteps(a, b))
}

const divideMedium: Gen = () => {
  const [d, q] = hardFact()
  const p = d * q
  return intAnswer(
    pick([`What is ${p} ÷ ${d}?`, `Find the quotient: ${p} ÷ ${d}`, `${p} ÷ ${d} = ?`]),
    q,
    `Think: ${d} × what number = ${p}?`,
    `${d} × ${q} = ${p}, so ${p} ÷ ${d} = ${q}.`,
  )
}

const missingMedium: Gen = () => {
  const [a, b] = hardFact()
  const p = a * b
  const form = randInt(0, 2)
  const eq = form === 0 ? `${a} × ? = ${p}` : form === 1 ? `? × ${b} = ${p}` : `${p} ÷ ? = ${b}`
  const known = form === 0 ? a : b
  const missing = form === 0 ? b : a
  return intAnswer(
    `${eq}. What is the missing number?`,
    missing,
    form === 2 ? `Think: ${b} × what number = ${p}?` : `Think: what number times ${known} makes ${p}?`,
    form === 2
      ? `${b} × ${a} = ${p}, so ${p} ÷ ${a} = ${b}. The missing number is ${a}.`
      : `${known} × ${missing} = ${p}. The missing number is ${missing}.`,
  )
}

const familyMedium: Gen = () => {
  const [a, b] = hardFact().sort((x, y) => x - y)
  const p = a * b
  if (Math.random() < 0.5) {
    // Given a times fact, find the matching division fact.
    const [x, y] = ordered(a, b)
    return mcProblem(
      `Which equation is in the same fact family as ${x} × ${y} = ${p}?`,
      divFact(p, a, b),
      [`${p} ${MINUS} ${x} = ${p - x}`, `${a} + ${b} = ${a + b}`, `${b} ÷ ${a} = ${p}`],
      {
        hint: 'A fact family uses the same three numbers. Times and divide facts go together.',
        checkWork: `${x} × ${y} = ${p}, so ${p} ÷ ${a} = ${b} and ${p} ÷ ${b} = ${a}.`,
      },
    )
  }
  const [x, y] = ordered(a, b)
  return mcProblem(
    `Which equation is in the same fact family as ${p} ÷ ${x} = ${y}?`,
    `${pick([`${a} × ${b}`, `${b} × ${a}`])} = ${p}`,
    [`${p} ${MINUS} ${x} = ${p - x}`, `${a} + ${b} = ${a + b}`, `${p} × ${x} = ${y}`],
    {
      hint: 'A fact family uses the same three numbers. Divide facts and times facts go together.',
      checkWork: `${p} ÷ ${x} = ${y}, so ${x} × ${y} = ${p}.`,
    },
  )
}

function divFact(p: number, a: number, b: number): string {
  const d = pick([a, b])
  return `${p} ÷ ${d} = ${p / d}`
}

// ---------------------------------------------------------------------------
// 3.4G 2-digit × 1-digit
// ---------------------------------------------------------------------------

function breakApartSteps(n: number, m: number): string {
  const t = n - (n % 10)
  const o = n % 10
  if (o === 0) return `${t / 10} tens × ${m} = ${fmt(t * m)}. So ${n} × ${m} = ${fmt(n * m)}.`
  return `${t} × ${m} = ${fmt(t * m)} and ${o} × ${m} = ${o * m}. ${fmt(t * m)} + ${o * m} = ${fmt(n * m)}. So ${n} × ${m} = ${fmt(n * m)}.`
}

function oneRowModel(n: number, m: number, cells: [string, string]): string {
  const t = n - (n % 10)
  const o = n % 10
  return areaModel({ colLabels: [String(t), String(o)], rowLabels: [String(m)], cells: [cells], colWeights: [t, o * 2] })
}

const breakApartEasy: Gen = () => {
  const m = randInt(2, 5)
  // Tens up to 40 keeps a warm-up product under 250.
  const n = randInt(1, 4) * 10 + randInt(1, 9)
  const t = n - (n % 10)
  const o = n % 10
  if (Math.random() < 0.5) {
    return intAnswer(
      `${t} × ${m} = ${fmt(t * m)} and ${o} × ${m} = ${o * m}. What is ${n} × ${m}?`,
      n * m,
      `${n} is ${t} + ${o}. Add the two answers you were given.`,
      breakApartSteps(n, m),
    )
  }
  return intAnswer(
    `The area model shows ${n} × ${m}. What is ${n} × ${m}?`,
    n * m,
    'Add the numbers in the two parts.',
    breakApartSteps(n, m),
    oneRowModel(n, m, [fmt(t * m), String(o * m)]),
  )
}

const noRegroupEasy: Gen = () => {
  const m = randInt(2, 4)
  const o = randInt(1, Math.floor(9 / m))
  const n = randInt(1, 4) * 10 + o
  return intAnswer(
    pick([`What is ${n} × ${m}?`, `Find the product: ${n} × ${m}`, `Use the area model to find ${n} × ${m}.`]),
    n * m,
    `Break ${n} into tens and ones. Multiply each part by ${m}, then add.`,
    breakApartSteps(n, m),
    oneRowModel(n, m, ['', '']),
  )
}

const regroupMedium: Gen = () => {
  const m = randInt(3, 9)
  const o = randInt(Math.ceil(10 / m), 9)
  const n = randInt(2, 9) * 10 + o
  return intAnswer(
    pick([`What is ${n} × ${m}?`, `Find the product: ${n} × ${m}`, `Multiply: ${n} × ${m}`]),
    n * m,
    `Break ${n} into tens and ones. Multiply each part by ${m}, then add.`,
    breakApartSteps(n, m),
  )
}

const breakApartMatchMedium: Gen = () => {
  const m = randInt(3, 9)
  const T = randInt(1, 9)
  const o = randInt(1, 9)
  const n = T * 10 + o
  const t = T * 10
  return mcProblem(
    `${kid()} broke apart ${n} to find ${n} × ${m}. Which shows a correct way?`,
    `(${t} × ${m}) + (${o} × ${m})`,
    [`(${t} × ${m}) + ${o}`, `(${T} × ${m}) + (${o} × ${m})`, `(${t} + ${m}) + (${o} + ${m})`],
    {
      hint: `${n} is ${t} + ${o}. Both parts need to be multiplied by ${m}.`,
      checkWork: `${n} = ${t} + ${o}, so ${n} × ${m} = (${t} × ${m}) + (${o} × ${m}) = ${fmt(t * m)} + ${o * m} = ${fmt(n * m)}.`,
    },
  )
}

// ---------------------------------------------------------------------------
// 3.4K Times & divide stories
// ---------------------------------------------------------------------------

interface GroupStory {
  q: (k: string, g: number, s: number) => string
  /** Plural noun for the things being counted. */
  item: string
  /** Rows-and-columns context: draw a dot array instead of a strip. */
  array?: boolean
}

const GROUP_STORIES: GroupStory[] = [
  { q: (k, g, s) => `${k} has ${g} bags. Each bag has ${s} marbles. How many marbles does ${k} have?`, item: 'marbles' },
  { q: (_, g, s) => `There are ${g} tables in the lunchroom. ${s} kids sit at each table. How many kids are there?`, item: 'kids' },
  { q: (k, g, s) => `${k} looks under ${g} logs. There are ${s} bugs under each log. How many bugs does ${k} find?`, item: 'bugs' },
  { q: (k, g, s) => `${k} buys ${g} packs of juice boxes. Each pack has ${s} juice boxes. How many juice boxes is that?`, item: 'juice boxes' },
  { q: (_, g, s) => `The coach makes ${g} teams with ${s} players on each team. How many players are there?`, item: 'players' },
  { q: (_, g, s) => `The chairs are in ${g} rows. Each row has ${s} chairs. How many chairs are there?`, item: 'chairs', array: true },
  { q: (k, g, s) => `${k} plants ${g} rows of flowers with ${s} flowers in each row. How many flowers did ${k} plant?`, item: 'flowers', array: true },
]

const groupsEasy: Gen = () => {
  const story = pick(GROUP_STORIES)
  const g = randInt(2, 6)
  const s = pick([2, 3, 4, 5, 10, 5, 2])
  const p = g * s
  const figureSvg = story.array
    ? dotArray({ rows: g, cols: s, groupBy: s > 5 ? 5 : undefined, ariaLabel: `${g} rows of ${s} dots` })
    : stripDiagram({
        bars: [{ segments: Array.from({ length: g }, () => ({ label: String(s) })) }],
        topTotal: '?',
        ariaLabel: `Strip diagram with ${g} equal parts of ${s}`,
      })
  return intAnswer(
    story.q(kid(), g, s),
    p,
    `There are ${g} equal groups of ${s}. Count by ${s}s, or multiply.`,
    `${g} groups of ${s}: ${g} × ${s} = ${p} ${story.item}.`,
    figureSvg,
  )
}

const shareEasy: Gen = () => {
  const d = randInt(2, 5)
  const q = randInt(2, 10)
  const total = d * q
  const k = kid()
  if (Math.random() < 0.5) {
    // Sharing: how many in each group?
    const [stem, item] = pick([
      [`${k} has ${total} stickers. ${k} puts them into ${d} equal piles. How many stickers are in each pile?`, 'stickers'],
      [`${total} kids go on a field trip. They ride in ${d} vans with the same number in each van. How many kids ride in each van?`, 'kids'],
      [`${k} shares ${total} grapes equally among ${d} friends. How many grapes does each friend get?`, 'grapes'],
    ] as const)
    return intAnswer(
      stem,
      q,
      `Share ${total} into ${d} equal groups. Think: ${d} × what number = ${total}?`,
      `${total} ÷ ${d} = ${q}, because ${d} × ${q} = ${total}. Each group gets ${q} ${item}.`,
      stripDiagram({
        bars: [{ segments: Array.from({ length: d }, () => ({ label: '?' })) }],
        topTotal: String(total),
        ariaLabel: `Strip diagram: ${total} split into ${d} equal parts`,
      }),
    )
  }
  // How many groups?
  const [stem, groups] = pick([
    [`${k} has ${total} cookies. ${k} puts ${d} cookies on each plate. How many plates does ${k} need?`, 'plates'],
    [`${total} kids are in gym class. The coach makes teams of ${d}. How many teams are there?`, 'teams'],
    [`${k} has ${total} toy cars. ${d} cars fit in each box. How many boxes does ${k} need?`, 'boxes'],
  ] as const)
  return intAnswer(
    stem,
    q,
    `How many groups of ${d} make ${total}? Count by ${d}s.`,
    `${countBy(d, q)}. That is ${q} groups of ${d}, so ${total} ÷ ${d} = ${q} ${groups}.`,
  )
}

const storyMedium: Gen = () => {
  const [a, b] = hardFact()
  const p = a * b
  const k = kid()
  const v = randInt(0, 3)
  if (v === 0) {
    return intAnswer(
      pick([
        `The marching band stands in ${a} rows. There are ${b} players in each row. How many players are in the band?`,
        `${k} buys ${a} boxes of crayons. Each box has ${b} crayons. How many crayons does ${k} buy?`,
        `A bake sale table has ${a} trays. Each tray holds ${b} muffins. How many muffins are on the table?`,
      ]),
      p,
      `There are ${a} equal groups of ${b}. Multiply.`,
      `${a} × ${b} = ${p}.`,
    )
  }
  if (v === 1) {
    return intAnswer(
      pick([
        `${k} has ${p} baseball cards. ${k} puts them in ${a} equal stacks. How many cards are in each stack?`,
        `The class has ${p} pencils to share equally among ${a} tables. How many pencils does each table get?`,
      ]),
      b,
      `Split ${p} into ${a} equal groups. Think: ${a} × what number = ${p}?`,
      `${p} ÷ ${a} = ${b}, because ${a} × ${b} = ${p}.`,
    )
  }
  if (v === 2) {
    return intAnswer(
      pick([
        `There are ${p} students going on a field trip. Each van holds ${b} students. How many vans are needed?`,
        `${k} has ${p} stickers. Each page of a sticker book holds ${b} stickers. How many pages will ${k} fill?`,
      ]),
      a,
      `How many groups of ${b} make ${p}? Think: what number × ${b} = ${p}?`,
      `${p} ÷ ${b} = ${a}, because ${a} × ${b} = ${p}.`,
    )
  }
  // Compare: "times as many"
  return intAnswer(
    `${k} read ${b} books this month. ${k}'s class read ${a} times as many books. How many books did the class read?`,
    p,
    `"${a} times as many" means ${a} groups of ${b}.`,
    `${a} × ${b} = ${p} books.`,
  )
}

const twoStepMedium: Gen = () =>
  retry(() => {
    const k = kid()
    const v = randInt(0, 3)
    if (v === 0) {
      // Multiply, then subtract.
      const g = randInt(3, 9)
      const s = randInt(3, Math.min(9, Math.floor(90 / g)))
      const total = g * s
      const away = randInt(2, Math.min(9, g + s - 1, total - 1))
      const ans = total - away
      return mcProblem(
        `${k} buys ${g} packs of juice boxes with ${s} in each pack. ${k} gives away ${away} juice boxes. How many juice boxes are left?`,
        fmt(ans),
        pickDistractors(ans, [total, total + away, g + s - away], 3, (x) => x > 0).map(fmt),
        {
          hint: 'Step 1: find how many juice boxes in all. Step 2: take away the ones given away.',
          checkWork: `${g} × ${s} = ${total}. ${total} ${MINUS} ${away} = ${ans} juice boxes left.`,
        },
      )
    }
    if (v === 1) {
      // Divide, then subtract.
      const d = randInt(3, 9)
      const q = randInt(5, Math.min(10, Math.floor(100 / d)))
      const total = d * q
      const eaten = randInt(1, Math.min(3, q - 2))
      const ans = q - eaten
      return mcProblem(
        `${k} puts ${total} cookies on ${d} plates, the same number on each plate. Then ${k} eats ${eaten} cookie${eaten > 1 ? 's' : ''} from one plate. How many cookies are left on that plate?`,
        fmt(ans),
        pickDistractors(ans, [q, total - eaten, q + eaten], 3, (x) => x > 0).map(fmt),
        {
          hint: 'Step 1: find how many cookies go on each plate. Step 2: take away the ones eaten.',
          checkWork: `${total} ÷ ${d} = ${q} cookies on each plate. ${q} ${MINUS} ${eaten} = ${ans} cookies left.`,
        },
      )
    }
    if (v === 2) {
      // Two products, then add.
      const a = randInt(2, 5)
      const b = randInt(2, 5)
      const x = randInt(3, 9)
      const y = pick([3, 4, 5, 6, 7, 8, 9].filter((n) => n !== x))
      const ans = a * x + b * y
      const wrong = [a * x, a + x + b + y, (a + b) * x, b * y]
      const ds = wrong.filter((w, i) => w !== ans && w > 0 && wrong.indexOf(w) === i)
      if (ds.length < 3) return undefined
      return mcProblem(
        `${k} has ${a} boxes with ${x} markers in each box. ${k} also has ${b} boxes with ${y} markers in each box. How many markers does ${k} have?`,
        fmt(ans),
        ds.slice(0, 3).map(fmt),
        {
          hint: 'Find the markers in each kind of box. Then add them.',
          checkWork: `${a} × ${x} = ${a * x} and ${b} × ${y} = ${b * y}. ${a * x} + ${b * y} = ${ans} markers.`,
        },
      )
    }
    // Multiply, then divide.
    const g = randInt(2, 9)
    const s = randInt(2, 9)
    const total = g * s
    const sharers = [2, 3, 4, 5, 6].filter((d) => total % d === 0 && total / d >= 2 && total / d <= 10 && d !== g && d !== s)
    if (sharers.length === 0) return undefined
    const d = pick(sharers)
    const ans = total / d
    const wrong = [total, total - d, g + s]
    const ds = wrong.filter((w, i) => w !== ans && w > 0 && wrong.indexOf(w) === i)
    if (ds.length < 2) return undefined
    return mcProblem(
      `${k} buys ${g} packs of stickers with ${s} stickers in each pack. ${k} shares all the stickers equally among ${d} friends. How many stickers does each friend get?`,
      fmt(ans),
      ds.map(fmt),
      {
        hint: 'Step 1: find how many stickers in all. Step 2: share them into equal groups.',
        checkWork: `${g} × ${s} = ${total} stickers. ${total} ÷ ${d} = ${ans} stickers for each friend.`,
      },
    )
  })

// ---------------------------------------------------------------------------

export const coreMultiplyTemplates: ProblemTemplate[] = [
  // 3.4F Times tables
  tpl('3.4F', 'fact', 'easy', 'Times facts with 2, 3, 4, 5, 10', 'integer', factEasy),
  tpl('3.4F', 'array', 'easy', 'Count an array', 'integer', arrayEasy),
  tpl('3.4F', 'array-match', 'easy', 'Match the array', 'multiple-choice', arrayMatchEasy),
  tpl('3.4F', 'skip-count', 'easy', 'Skip count', 'integer', skipCountEasy),
  tpl('3.4F', 'missing', 'easy', 'Missing factor', 'integer', missingEasy),
  tpl('3.4F', 'fact', 'medium', 'Times facts to 10 × 10', 'integer', factMedium),
  tpl('3.4F', 'divide', 'medium', 'Division facts', 'integer', divideMedium),
  tpl('3.4F', 'missing', 'medium', 'Missing number', 'integer', missingMedium),
  tpl('3.4F', 'family', 'medium', 'Fact families', 'multiple-choice', familyMedium),
  // 3.4G 2-digit × 1-digit
  tpl('3.4G', 'break-apart', 'easy', 'Break apart to multiply', 'integer', breakApartEasy),
  tpl('3.4G', 'no-regroup', 'easy', 'Multiply tens and ones', 'integer', noRegroupEasy),
  tpl('3.4G', 'regroup', 'medium', 'Multiply with regrouping', 'integer', regroupMedium),
  tpl('3.4G', 'break-apart-match', 'medium', 'Which way works?', 'multiple-choice', breakApartMatchMedium),
  // 3.4K Times & divide stories
  tpl('3.4K', 'groups', 'easy', 'Equal groups stories', 'integer', groupsEasy),
  tpl('3.4K', 'share', 'easy', 'Sharing stories', 'integer', shareEasy),
  tpl('3.4K', 'story', 'medium', 'Times and divide stories', 'integer', storyMedium),
  tpl('3.4K', 'two-step', 'medium', 'Two-step stories', 'multiple-choice', twoStepMedium),
]
