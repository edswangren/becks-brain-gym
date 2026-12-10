import type { AnswerFormat, Difficulty, GeneratedProblem, ProblemTemplate } from '../types'
import { randInt } from '../../utils/math'
import { allDistinct, fmt, kid, kids, mcProblem, pick, retry, shuffle } from '../../utils/computation-helpers'
import { ioTable, rectangleFigure, stripDiagram, stripDiagramChoices, type StripDiagramOptions } from '../../utils/svg-computation'

// TEKS 4.5 templates (strand 2): strip diagrams and equations, input-output tables, perimeter and area.

type Gen = (d: Difficulty) => GeneratedProblem

const MINUS = '−'

function family(code: string, key: string, title: string, answerFormat: AnswerFormat, gen: Gen, difficulties: Difficulty[]): ProblemTemplate[] {
  return difficulties.map((difficulty) => ({
    id: `${code}-${key}-${difficulty}`,
    teksCode: code,
    strand: 2,
    title,
    difficulty,
    answerFormat,
    generate: () => gen(difficulty),
  }))
}

function intAnswer(questionText: string, answer: number, hint: string, checkWork: string, figureSvg?: string): GeneratedProblem {
  return { questionText, correctAnswer: fmt(answer), answerFormat: 'integer', hint, checkWork, figureSvg }
}

const LETTERS = ['n', 'b', 'c', 'm', 'p', 's', 't', 'x']

function letter(exclude: string[] = []): string {
  return pick(LETTERS.filter((l) => !exclude.includes(l)))
}

// ---------------------------------------------------------------------------
// 4.5A Strip diagrams and equations with a letter for the unknown
// ---------------------------------------------------------------------------

const stripAdditive: Gen = () => {
  const [k1, k2] = kids(2)
  const L = letter()
  const a = randInt(18, 89)
  const b = randInt(18, 89)
  const T = a + b
  if (Math.random() < 0.6) {
    // part unknown
    const ctx = pick([
      `${k1} and ${k2} picked ${T} bluebonnets in all. ${k1} picked ${a}. The letter ${L} stands for the number ${k2} picked.`,
      `A class needs ${T} points to win a prize. They have ${a} points so far. The letter ${L} stands for the points they still need.`,
      `Volt did ${T} reps today. Volt did ${a} reps in the morning. The letter ${L} stands for the reps in the afternoon.`,
    ])
    return intAnswer(
      `${ctx} The strip diagram shows this. What is the value of ${L}?`,
      b,
      'The whole is on top. Whole minus the part you know gives the missing part.',
      `${T} ${MINUS} ${a} = ${b}, so ${L} = ${b}. Check: ${a} + ${b} = ${T}.`,
      stripDiagram({ bars: [{ segments: [{ label: String(a), units: a }, { label: L, units: b }] }], topTotal: String(T) }),
    )
  }
  const ctx = pick([
    `${k1} read ${a} pages on Saturday and ${b} pages on Sunday. The letter ${L} stands for the total number of pages.`,
    `A food truck sold ${a} tacos at lunch and ${b} tacos at dinner. The letter ${L} stands for the tacos sold in all.`,
  ])
  return intAnswer(
    `${ctx} The strip diagram shows this. What is the value of ${L}?`,
    T,
    'The two parts together make the whole.',
    `${a} + ${b} = ${T}, so ${L} = ${T}.`,
    stripDiagram({ bars: [{ segments: [{ label: String(a), units: a }, { label: String(b), units: b }] }], topTotal: L }),
  )
}

const stripMultiplicative: Gen = () => {
  const L = letter()
  if (Math.random() < 0.5) {
    const groups = randInt(3, 8)
    const each = randInt(6, 25)
    const T = groups * each
    const ctx = pick([
      `${T} tacos are shared equally on ${groups} plates.`,
      `Coach put ${T} cones into ${groups} equal rows.`,
      `${kid()} did ${T} jumping jacks in ${groups} sets with the same number in each set.`,
    ])
    return intAnswer(
      `${ctx} The letter ${L} stands for the number in each group. The strip diagram shows this. What is the value of ${L}?`,
      each,
      `There are ${groups} equal parts that make ${T}. Divide.`,
      `${T} ÷ ${groups} = ${each}, so ${L} = ${each}. Check: ${groups} × ${each} = ${T}.`,
      stripDiagram({ bars: [{ segments: Array.from({ length: groups }, () => ({ label: L })) }], topTotal: String(T) }),
    )
  }
  const [k1, k2] = kids(2)
  const x = randInt(8, 25)
  const times = randInt(2, 5)
  const total = x * (times + 1)
  return intAnswer(
    `${k1} did ${x} sit-ups. ${k2} did ${times} times as many sit-ups as ${k1}. The letter ${L} stands for the sit-ups they did in all. What is the value of ${L}?`,
    total,
    `Count the equal boxes in both bars. Each box is ${x}.`,
    `${k2} did ${times} × ${x} = ${times * x}. Together: ${x} + ${times * x} = ${total}. (Or ${times + 1} boxes × ${x} = ${total}.)`,
    stripDiagram({
      bars: [
        { name: k1, segments: [{ label: String(x) }] },
        { name: k2, segments: Array.from({ length: times }, () => ({ label: String(x) })) },
      ],
      sideTotal: L,
    }),
  )
}

const stripTwoStep: Gen = () => {
  const L = letter()
  if (Math.random() < 0.5) {
    const days = randInt(3, 5)
    const each = randInt(12, 30)
    const extra = randInt(5, 25)
    const T = days * each + extra
    const k = kid()
    return intAnswer(
      `${k} did the same number of push-ups, ${L}, each day for ${days} days. Then ${k} did ${extra} more push-ups on Saturday. ${k} did ${T} push-ups in all. What is the value of ${L}?`,
      each,
      `Take away the extra part first. Then split what is left into ${days} equal parts.`,
      `${T} ${MINUS} ${extra} = ${T - extra}. ${T - extra} ÷ ${days} = ${each}, so ${L} = ${each}.`,
      stripDiagram({
        bars: [{ segments: [...Array.from({ length: days }, () => ({ label: L })), { label: String(extra) }] }],
        topTotal: String(T),
      }),
    )
  }
  const [k1, k2] = kids(2)
  const x = randInt(15, 60)
  const more = randInt(6, 30)
  const T = 2 * x + more
  return intAnswer(
    `${k1} and ${k2} collected ${T} cans in all. ${k2} collected ${more} more cans than ${k1}. The letter ${L} stands for the cans ${k1} collected. What is the value of ${L}?`,
    x,
    `Take away the ${more} extra cans. Then the two bars are equal.`,
    `${T} ${MINUS} ${more} = ${T - more}. ${T - more} ÷ 2 = ${x}, so ${L} = ${x}. Check: ${x} + ${x + more} = ${T}.`,
    stripDiagram({
      bars: [
        { name: k1, segments: [{ label: L, units: 2 }] },
        { name: k2, segments: [{ label: L, units: 2 }, { label: String(more), units: 1 }] },
      ],
      sideTotal: String(T),
    }),
  )
}

const equationAdditive: Gen = () => {
  const k = kid()
  const v = randInt(0, 2)
  if (v === 0) {
    const L = letter()
    const a = randInt(12, 48)
    const T = a + randInt(15, 60)
    return mcProblem(
      `${k} had some trading cards. Then ${k} got ${a} more. Now ${k} has ${T} cards. Which equation can be used to find ${L}, the number of cards ${k} had at first?`,
      `${L} + ${a} = ${T}`,
      [`${L} ${MINUS} ${a} = ${T}`, `${a} ${MINUS} ${L} = ${T}`, `${L} + ${T} = ${a}`],
      {
        hint: 'Start with the unknown, then show what happened to it.',
        checkWork: `Start with ${L} cards, add ${a}, and you get ${T}.`,
      },
    )
  }
  if (v === 1) {
    const L = letter()
    const T = randInt(40, 99)
    const a = randInt(10, T - 10)
    return mcProblem(
      `${k} had ${T} stickers. ${k} gave some to friends. Now ${k} has ${a} stickers. Which equation can be used to find ${L}, the number of stickers ${k} gave away?`,
      `${T} ${MINUS} ${L} = ${a}`,
      [`${L} ${MINUS} ${T} = ${a}`, `${T} + ${L} = ${a}`, `${a} + ${T} = ${L}`],
      {
        hint: `Start with what ${k} had, then take away the unknown.`,
        checkWork: `${T} stickers minus the ${L} given away leaves ${a}.`,
      },
    )
  }
  const L = letter()
  const a = randInt(12, 48)
  const b = randInt(5, a - 3)
  return mcProblem(
    `${k} ran ${a} laps on Monday and ${b} laps on Tuesday. Which equation can be used to find ${L}, the total number of laps?`,
    `${a} + ${b} = ${L}`,
    [`${a} ${MINUS} ${b} = ${L}`, `${a} × ${b} = ${L}`, `${L} + ${a} = ${b}`],
    {
      hint: 'A total means the parts are put together.',
      checkWork: `The total is the two parts added: ${a} + ${b} = ${L}.`,
    },
  )
}

const equationMultiplicative: Gen = () => {
  const v = randInt(0, 2)
  const L = letter()
  if (v === 0) {
    const pots = randInt(3, 9)
    const seeds = randInt(6, 15)
    return mcProblem(
      `${kid()} planted ${seeds} bluebonnet seeds in each of ${pots} pots. Which equation can be used to find ${L}, the total number of seeds?`,
      `${pots} × ${seeds} = ${L}`,
      [`${pots} + ${seeds} = ${L}`, `${L} × ${pots} = ${seeds}`, `${seeds} ÷ ${pots} = ${L}`],
      {
        hint: 'Equal groups: number of groups times the number in each group.',
        checkWork: `${pots} groups of ${seeds} is ${pots} × ${seeds}.`,
      },
    )
  }
  if (v === 1) {
    const teams = randInt(3, 8)
    const each = randInt(5, 12)
    const T = teams * each
    return mcProblem(
      `${T} students split into ${teams} equal teams for field day. Which equation can be used to find ${L}, the number of students on each team?`,
      `${T} ÷ ${teams} = ${L}`,
      [`${T} × ${teams} = ${L}`, `${teams} ÷ ${T} = ${L}`, `${T} ${MINUS} ${teams} = ${L}`],
      {
        hint: 'Splitting a total into equal groups means divide.',
        checkWork: `${T} split into ${teams} equal teams is ${T} ÷ ${teams}.`,
      },
    )
  }
  const [k1, k2] = kids(2)
  const x = randInt(6, 20)
  const times = randInt(3, 6)
  return mcProblem(
    `${k1} has ${x} toy cars. ${k2} has ${times} times as many toy cars as ${k1}. Which equation can be used to find ${L}, the number of toy cars ${k2} has?`,
    `${x} × ${times} = ${L}`,
    [`${x} + ${times} = ${L}`, `${x} ÷ ${times} = ${L}`, `${L} × ${times} = ${x}`],
    {
      hint: '"Times as many" means multiply.',
      checkWork: `${times} times as many as ${x} is ${x} × ${times}.`,
    },
  )
}

const equationTwoStep: Gen = () => {
  const k = kid()
  const L = letter()
  if (Math.random() < 0.5) {
    const packs = randInt(3, 8)
    const per = randInt(6, 12)
    const gave = randInt(5, 20)
    return mcProblem(
      `${k} bought ${packs} packs of stickers with ${per} stickers in each pack. ${k} gave away ${gave} stickers. Which equation can be used to find ${L}, the number of stickers ${k} has left?`,
      `(${packs} × ${per}) ${MINUS} ${gave} = ${L}`,
      [`${packs} × (${per} ${MINUS} ${gave}) = ${L}`, `(${packs} + ${per}) ${MINUS} ${gave} = ${L}`, `(${packs} × ${per}) + ${gave} = ${L}`],
      {
        hint: 'Step 1: how many stickers in all? Step 2: what happened to some of them?',
        checkWork: `First ${packs} × ${per} = ${packs * per} stickers, then subtract the ${gave} given away.`,
      },
    )
  }
  const tickets = randInt(2, 5)
  const price = randInt(6, 12)
  const money = tickets * price + randInt(3, 25)
  return mcProblem(
    `${k} has $${money}. ${k} buys ${tickets} tickets that cost $${price} each. Which equation can be used to find ${L}, the amount of money ${k} has left?`,
    `${money} ${MINUS} (${tickets} × ${price}) = ${L}`,
    [`(${money} ${MINUS} ${tickets}) × ${price} = ${L}`, `${money} ${MINUS} ${tickets} ${MINUS} ${price} = ${L}`, `${money} + (${tickets} × ${price}) = ${L}`],
    {
      hint: 'First find what the tickets cost in all. Then take that away from the money.',
      checkWork: `The tickets cost ${tickets} × ${price} = $${tickets * price}. Subtract that from $${money}.`,
    },
  )
}

const stripChoice: Gen = () => {
  const k = kid()
  const L = letter()
  const groups = randInt(3, 5)
  const each = randInt(6, 15)
  const extra = randInt(4, 15)
  const T = groups * each + extra
  if (extra === groups || extra === each) return stripChoice('hard')
  const eq = () => Array.from({ length: groups }, () => ({ label: L }))
  const correct: StripDiagramOptions = { bars: [{ segments: [...eq(), { label: String(extra) }] }], topTotal: String(T) }
  const wrong: StripDiagramOptions[] = [
    { bars: [{ segments: eq() }], topTotal: String(T) },
    { bars: [{ segments: [...eq(), { label: String(T) }] }], topTotal: String(extra) },
    { bars: [{ segments: [{ label: String(groups) }, { label: L }, { label: String(extra) }] }], topTotal: String(T) },
  ]
  const order = shuffle([correct, ...wrong])
  const ans = String.fromCharCode(65 + order.indexOf(correct))
  return {
    questionText: `${k} has ${groups} bags with the same number of marbles, ${L}, in each bag. ${k} also has ${extra} loose marbles. ${k} has ${T} marbles in all. Which strip diagram represents this?`,
    correctAnswer: ans,
    answerFormat: 'multiple-choice',
    choices: ['A', 'B', 'C', 'D'],
    hint: `Look for ${groups} equal parts labeled ${L}, one part for the loose marbles, and the total on top.`,
    checkWork: `Diagram ${ans} shows ${groups} equal parts of ${L} plus ${extra}, making ${T} in all.`,
    figureSvg: stripDiagramChoices(order, 'Four strip diagrams labeled A to D'),
  }
}

// ---------------------------------------------------------------------------
// 4.5B Input-output tables and number patterns
// ---------------------------------------------------------------------------

type RuleKind = 'add' | 'sub' | 'mul'

interface Rule {
  kind: RuleKind
  k: number
}

function apply(rule: Rule, x: number): number {
  return rule.kind === 'add' ? x + rule.k : rule.kind === 'sub' ? x - rule.k : x * rule.k
}

function describe(rule: Rule): string {
  return rule.kind === 'add' ? `Add ${rule.k}` : rule.kind === 'sub' ? `Subtract ${rule.k}` : `Multiply by ${rule.k}`
}

function randomRule(kinds: RuleKind[]): Rule {
  const kind = pick(kinds)
  return { kind, k: kind === 'mul' ? randInt(2, 9) : randInt(3, 15) }
}

/** Increasing inputs that suit the rule (subtract rules stay above k, multiply rules stay small). */
function inputsFor(rule: Rule, count: number, consecutive: boolean): number[] {
  const start = rule.kind === 'sub' ? rule.k + randInt(1, 10) : randInt(1, rule.kind === 'mul' ? 5 : 20)
  const step = consecutive ? 1 : randInt(2, rule.kind === 'mul' ? 3 : 6)
  return Array.from({ length: count }, (_, i) => start + i * step)
}

function ruleCheck(rule: Rule, x: number): string {
  const op = rule.kind === 'add' ? '+' : rule.kind === 'sub' ? MINUS : '×'
  return `${x} ${op} ${rule.k} = ${apply(rule, x)}`
}

const ioMissingOutput: Gen = () => {
  const rule = randomRule(['add', 'sub', 'mul'])
  const inputs = inputsFor(rule, 5, Math.random() < 0.5)
  const outputs = inputs.map((x) => apply(rule, x))
  const hide = randInt(2, 4)
  return intAnswer(
    'The table follows a rule. What number goes where the ? is?',
    outputs[hide],
    'Look at the first few columns. What do you do to each input to get its output?',
    `The rule is "${describe(rule)}." ${ruleCheck(rule, inputs[hide])}.`,
    ioTable({
      headers: ['Input', 'Output'],
      inputs: inputs.map(String),
      outputs: outputs.map((o, i) => (i === hide ? '?' : String(o))),
    }),
  )
}

/** Wrong rules: prefer ones that fit only the first column (a real trap), then near-misses. */
function wrongRules(rule: Rule, inputs: number[]): Rule[] {
  const outputs = inputs.map((x) => apply(rule, x))
  const [x0, y0] = [inputs[0], outputs[0]]
  const candidates: Rule[] = []
  if (y0 > x0) candidates.push({ kind: 'add', k: y0 - x0 })
  if (y0 < x0) candidates.push({ kind: 'sub', k: x0 - y0 })
  if (x0 > 1 && y0 % x0 === 0 && y0 / x0 > 1) candidates.push({ kind: 'mul', k: y0 / x0 })
  candidates.push(
    { kind: rule.kind === 'sub' ? 'add' : 'sub', k: rule.k },
    { kind: rule.kind, k: rule.k + 1 },
    { kind: rule.kind === 'mul' ? 'add' : 'mul', k: rule.kind === 'mul' ? rule.k : randInt(2, 4) },
    { kind: rule.kind, k: rule.k + 2 },
  )
  const fitsAll = (r: Rule) => inputs.every((x, i) => apply(r, x) === outputs[i])
  const seen = new Set([describe(rule)])
  const out: Rule[] = []
  for (const c of candidates) {
    if (c.k < 1 || (c.kind === 'mul' && c.k < 2) || fitsAll(c) || seen.has(describe(c))) continue
    seen.add(describe(c))
    out.push(c)
  }
  return out.slice(0, 3)
}

const ioWhichRule: Gen = () =>
  retry(() => {
    const rule = randomRule(['add', 'sub', 'mul'])
    const inputs = inputsFor(rule, 4, Math.random() < 0.5)
    const wrong = wrongRules(rule, inputs)
    if (wrong.length < 3) return undefined
    return mcProblem('Which rule works for every column in the table?', describe(rule), wrong.map(describe), {
      hint: 'A rule has to work for every column, not just the first one. Test each choice.',
      checkWork: `Check every column: ${inputs.map((x) => ruleCheck(rule, x)).join(', ')}.`,
      figureSvg: ioTable({ headers: ['Input', 'Output'], inputs: inputs.map(String), outputs: inputs.map((x) => String(apply(rule, x))) }),
    })
  })

const positionValue: Gen = () => {
  const mul = Math.random() < 0.75
  const k = mul ? randInt(2, 12) : randInt(3, 20)
  const f = (p: number) => (mul ? p * k : p + k)
  const positions = [1, 2, 3, 4]
  const p = randInt(10, 25)
  return intAnswer(
    `The table shows the value of each term in a pattern. What is the value of the term in position ${p}?`,
    f(p),
    'Find how each position number turns into its value. Then use that rule on the new position.',
    `The rule is value = position ${mul ? '×' : '+'} ${k}. ${p} ${mul ? '×' : '+'} ${k} = ${f(p)}.`,
    ioTable({ headers: ['Position', 'Value'], inputs: positions.map(String), outputs: positions.map((x) => String(f(x))) }),
  )
}

const ioMissingInput: Gen = () => {
  const rule = randomRule(['add', 'sub', 'mul'])
  const inputs = inputsFor(rule, 5, false)
  const outputs = inputs.map((x) => apply(rule, x))
  const hide = randInt(1, 4)
  const inverse = rule.kind === 'add' ? `${outputs[hide]} ${MINUS} ${rule.k}` : rule.kind === 'sub' ? `${outputs[hide]} + ${rule.k}` : `${outputs[hide]} ÷ ${rule.k}`
  return intAnswer(
    'The table follows a rule. What input goes where the ? is?',
    inputs[hide],
    'Find the rule first. Then work backward from the output.',
    `The rule is "${describe(rule)}." Work backward: ${inverse} = ${inputs[hide]}.`,
    ioTable({
      headers: ['Input', 'Output'],
      inputs: inputs.map((x, i) => (i === hide ? '?' : String(x))),
      outputs: outputs.map(String),
    }),
  )
}

const positionExpression: Gen = () =>
  retry(() => {
    const k = randInt(3, 9)
    const start = randInt(1, 3)
    const positions = [start, start + 1, start + 2, start + 3]
    const values = positions.map((p) => p * k)
    const firstOnly = values[0] - positions[0]
    const correct = `position × ${k}`
    const distractors = [`position + ${firstOnly}`, `position + ${k}`, `position × ${k + 1}`]
    if (!allDistinct([correct, ...distractors]) || firstOnly <= 0) return undefined
    return mcProblem(
      'Which expression can be used to find the value of any term in the table?',
      correct,
      distractors,
      {
        hint: 'Test each choice on every column, not just the first one.',
        checkWork: `Every value is its position times ${k}: ${positions.map((p) => `${p} × ${k} = ${p * k}`).join(', ')}.`,
        figureSvg: ioTable({ headers: ['Position', 'Value'], inputs: positions.map(String), outputs: values.map(String) }),
      },
    )
  })

const tableWord: Gen = () => {
  const ctx = pick([
    { headers: ['Teams', 'Players'] as [string, string], unit: 'players', group: 'teams', k: randInt(5, 11) },
    { headers: ['Bags', 'Tacos'] as [string, string], unit: 'tacos', group: 'bags', k: randInt(3, 8) },
    { headers: ['Packs', 'Cards'] as [string, string], unit: 'cards', group: 'packs', k: randInt(6, 12) },
    { headers: ['Weeks', 'Days'] as [string, string], unit: 'days', group: 'weeks', k: 7 },
  ])
  const inputs = shuffle([1, 2, 3, 4, 5, 6]).slice(0, 4).sort((a, b) => a - b)
  const table = ioTable({ headers: ctx.headers, inputs: inputs.map(String), outputs: inputs.map((x) => String(x * ctx.k)) })
  const n = randInt(12, 25)
  if (Math.random() < 0.5) {
    return intAnswer(
      `The table shows a pattern. How many ${ctx.unit} are in ${n} ${ctx.group}?`,
      n * ctx.k,
      `Find the rule: how many ${ctx.unit} are in 1 of the ${ctx.group}?`,
      `The rule is ${ctx.headers[0].toLowerCase()} × ${ctx.k}. ${n} × ${ctx.k} = ${n * ctx.k}.`,
      table,
    )
  }
  return intAnswer(
    `The table shows a pattern. How many ${ctx.group} have ${n * ctx.k} ${ctx.unit}?`,
    n,
    'Find the rule, then work backward with the opposite operation.',
    `The rule is ${ctx.headers[0].toLowerCase()} × ${ctx.k}. Work backward: ${n * ctx.k} ÷ ${ctx.k} = ${n}.`,
    table,
  )
}

// ---------------------------------------------------------------------------
// 4.5C Perimeter and area formulas
// ---------------------------------------------------------------------------

const UNITS = ['ft', 'm', 'cm', 'in.', 'yd'] as const
const UNIT_WORD: Record<(typeof UNITS)[number], string> = { ft: 'feet', m: 'meters', cm: 'centimeters', 'in.': 'inches', yd: 'yards' }

function rectDims(min = 3, max = 12): [number, number] {
  const l = randInt(min + 1, max)
  const w = randInt(min, l - 1)
  return [l, w]
}

const gridAreaPerimeter: Gen = () => {
  const [l, w] = rectDims(2, 9)
  const askArea = Math.random() < 0.5
  return intAnswer(
    askArea
      ? 'Each small square is 1 square unit. What is the area of the rectangle in square units?'
      : 'Each small square is 1 unit long on each side. What is the perimeter of the rectangle in units?',
    askArea ? l * w : 2 * l + 2 * w,
    askArea ? 'Area counts the squares inside. Count one row, then multiply by the number of rows.' : 'Perimeter is the distance all the way around the outside.',
    askArea ? `${l} squares in a row × ${w} rows = ${l * w} square units (A = l × w).` : `${l} + ${w} + ${l} + ${w} = ${2 * l + 2 * w} units (P = 2l + 2w).`,
    rectangleFigure({ length: l, width: w, grid: true }),
  )
}

const formulaNumbers: Gen = () => {
  const unit = pick(UNITS)
  const square = Math.random() < 0.35
  const askArea = Math.random() < 0.5
  if (square) {
    const s = randInt(5, 12)
    const fig = rectangleFigure({ length: s, width: s, lengthLabel: `${s} ${unit}`, widthLabel: `${s} ${unit}`, ariaLabel: 'A square with labeled sides' })
    return askArea
      ? mcProblem('Which expression can be used to find the area of the square?', `${s} × ${s}`, [`4 × ${s}`, `${s} + ${s}`, `2 × ${s} + 2`], {
          hint: 'Area measures the space inside the square, not the distance around it.',
          checkWork: `A = s × s, so ${s} × ${s} = ${s * s} square ${UNIT_WORD[unit]}.`,
          figureSvg: fig,
        })
      : mcProblem('Which expression can be used to find the perimeter of the square?', `4 × ${s}`, [`${s} × ${s}`, `${s} + 4`, `2 × ${s}`], {
          hint: 'Perimeter is the distance around. How many sides does a square have?',
          checkWork: `P = 4 × s, so 4 × ${s} = ${4 * s} ${UNIT_WORD[unit]}.`,
          figureSvg: fig,
        })
  }
  const [l, w] = rectDims(3, 15)
  const fig = rectangleFigure({ length: l, width: w, lengthLabel: `${l} ${unit}`, widthLabel: `${w} ${unit}` })
  return askArea
    ? mcProblem('Which expression can be used to find the area of the rectangle?', `${l} × ${w}`, [`2 × ${l} + 2 × ${w}`, `${l} + ${w}`, `${l} + ${l} + ${w} + ${w}`], {
        hint: 'Area counts the square units inside. Which choice finds that, not the distance around?',
        checkWork: `A = l × w, so ${l} × ${w} = ${l * w} square ${UNIT_WORD[unit]}.`,
        figureSvg: fig,
      })
    : mcProblem('Which expression can be used to find the perimeter of the rectangle?', `2 × ${l} + 2 × ${w}`, [`${l} × ${w}`, `${l} + ${w}`, `2 × ${l} × ${w}`], {
        hint: 'Perimeter is the distance all the way around. How many sides do you need?',
        checkWork: `P = 2l + 2w, so 2 × ${l} + 2 × ${w} = ${2 * l + 2 * w} ${UNIT_WORD[unit]}.`,
        figureSvg: fig,
      })
}

const formulaLetters: Gen = () => {
  const v = randInt(0, 3)
  const rectFig = rectangleFigure({ length: 8, width: 5, lengthLabel: 'l', widthLabel: 'w', ariaLabel: 'A rectangle with length l and width w' })
  const sqFig = rectangleFigure({ length: 6, width: 6, lengthLabel: 's', widthLabel: 's', ariaLabel: 'A square with side s' })
  if (v === 0) {
    return mcProblem('A rectangle has length l and width w. Which formula gives its perimeter, P?', 'P = 2 × l + 2 × w', ['P = l × w', 'P = l + w', 'P = 2 × l × w'], {
      hint: 'Perimeter adds up all 4 sides.',
      checkWork: 'Two lengths plus two widths: P = l + w + l + w = 2 × l + 2 × w.',
      figureSvg: rectFig,
    })
  }
  if (v === 1) {
    return mcProblem('A rectangle has length l and width w. Which formula gives its area, A?', 'A = l × w', ['A = 2 × l + 2 × w', 'A = l + w', 'A = l + w + l + w'], {
      hint: 'Area counts square units inside: rows times columns.',
      checkWork: 'Area is length times width: A = l × w.',
      figureSvg: rectFig,
    })
  }
  if (v === 2) {
    return mcProblem('A square has sides of length s. Which formula gives its perimeter, P?', 'P = 4 × s', ['P = s × s', 'P = s + 4', 'P = 2 × s'], {
      hint: 'How many equal sides does a square have?',
      checkWork: 'A square has 4 equal sides: P = s + s + s + s = 4 × s.',
      figureSvg: sqFig,
    })
  }
  return mcProblem('A square has sides of length s. Which formula gives its area, A?', 'A = s × s', ['A = 4 × s', 'A = s + s', 'A = 2 × s'], {
    hint: 'A square is a rectangle whose length and width are both s.',
    checkWork: 'Area is length times width, and both are s: A = s × s.',
    figureSvg: sqFig,
  })
}

const formulaSetup: Gen = () => {
  const unit = pick(UNITS)
  const [l, w] = rectDims(3, 15)
  const W = letter(['l', 'p', 's'])
  if (Math.random() < 0.5) {
    const P = 2 * l + 2 * w
    return mcProblem(
      `A rectangle has a perimeter of ${P} ${UNIT_WORD[unit]} and a length of ${l} ${UNIT_WORD[unit]}. Which equation can be used to find ${W}, the width?`,
      `${P} = 2 × ${l} + 2 × ${W}`,
      [`${P} = ${l} × ${W}`, `${P} = ${l} + ${W}`, `${W} = 2 × ${l} + 2 × ${P}`],
      {
        hint: 'Start with P = 2l + 2w and put in the numbers you know.',
        checkWork: `P = 2 × l + 2 × w becomes ${P} = 2 × ${l} + 2 × ${W}. (The width is ${w} ${UNIT_WORD[unit]}.)`,
        figureSvg: rectangleFigure({ length: l, width: w, lengthLabel: `${l} ${unit}`, widthLabel: W, note: `Perimeter = ${P} ${unit}` }),
      },
    )
  }
  const A = l * w
  return mcProblem(
    `A rectangle has an area of ${A} square ${UNIT_WORD[unit]} and a length of ${l} ${UNIT_WORD[unit]}. Which equation can be used to find ${W}, the width?`,
    `${A} = ${l} × ${W}`,
    [`${A} = 2 × ${l} + 2 × ${W}`, `${W} = ${A} × ${l}`, `${A} = ${l} + ${W}`],
    {
      hint: 'Start with A = l × w and put in the numbers you know.',
      checkWork: `A = l × w becomes ${A} = ${l} × ${W}. (The width is ${w} ${UNIT_WORD[unit]}.)`,
      figureSvg: rectangleFigure({ length: l, width: w, lengthLabel: `${l} ${unit}`, widthLabel: W, note: `Area = ${A} sq ${unit}` }),
    },
  )
}

// ---------------------------------------------------------------------------
// 4.5D Perimeter and area problems
// ---------------------------------------------------------------------------

const figureAreaPerimeter: Gen = () => {
  const unit = pick(UNITS)
  const [l, w] = rectDims(2, 12)
  const askArea = Math.random() < 0.5
  return intAnswer(
    askArea ? `What is the area of the rectangle in square ${UNIT_WORD[unit]}?` : `What is the perimeter of the rectangle in ${UNIT_WORD[unit]}?`,
    askArea ? l * w : 2 * l + 2 * w,
    askArea ? 'Area: multiply length times width.' : 'Perimeter: add all 4 sides.',
    askArea ? `A = l × w = ${l} × ${w} = ${l * w} square ${UNIT_WORD[unit]}.` : `P = 2 × ${l} + 2 × ${w} = ${2 * l} + ${2 * w} = ${2 * l + 2 * w} ${UNIT_WORD[unit]}.`,
    rectangleFigure({ length: l, width: w, lengthLabel: `${l} ${unit}`, widthLabel: `${w} ${unit}` }),
  )
}

const areaPerimeterStory: Gen = () => {
  const k = kid()
  const v = randInt(0, 3)
  const [l, w] = rectDims(3, 12)
  if (v === 0) {
    return intAnswer(
      `${k}'s garden is a rectangle ${l} feet long and ${w} feet wide. How many feet of fence does ${k} need to go all the way around it?`,
      2 * l + 2 * w,
      'Fence goes around the outside. Is that area or perimeter?',
      `Perimeter: 2 × ${l} + 2 × ${w} = ${2 * l + 2 * w} feet.`,
    )
  }
  if (v === 1) {
    return intAnswer(
      `A rug is ${l} feet long and ${w} feet wide. How many square feet of floor does it cover?`,
      l * w,
      'Covering a space is area.',
      `Area: ${l} × ${w} = ${l * w} square feet.`,
    )
  }
  const s = randInt(4, 12)
  if (v === 2) {
    return intAnswer(
      `Volt's secret hideout is a square with sides that are ${s} meters long. What is the perimeter of the pen in meters?`,
      4 * s,
      'A square has 4 equal sides.',
      `P = 4 × ${s} = ${4 * s} meters.`,
    )
  }
  return intAnswer(
    `A square gym mat is ${s} feet on each side. What is its area in square feet?`,
    s * s,
    'For a square, area = side × side.',
    `A = ${s} × ${s} = ${s * s} square feet.`,
  )
}

const missingSide: Gen = () => {
  const unit = pick(UNITS)
  const [l, w] = rectDims(3, 12)
  if (Math.random() < 0.5) {
    const A = l * w
    return intAnswer(
      `The rectangle has an area of ${A} square ${UNIT_WORD[unit]}. What is the missing side length in ${UNIT_WORD[unit]}?`,
      w,
      `Think: ${l} times what number makes ${A}?`,
      `A = l × w, so ${A} = ${l} × ?. ${A} ÷ ${l} = ${w} ${UNIT_WORD[unit]}.`,
      rectangleFigure({ length: l, width: w, lengthLabel: `${l} ${unit}`, widthLabel: '?', note: `Area = ${A} sq ${unit}` }),
    )
  }
  const P = 2 * l + 2 * w
  return intAnswer(
    `The rectangle has a perimeter of ${P} ${UNIT_WORD[unit]}. What is the missing side length in ${UNIT_WORD[unit]}?`,
    w,
    'Two lengths and two widths make the perimeter. Take away the two lengths first.',
    `2 × ${l} = ${2 * l}. ${P} ${MINUS} ${2 * l} = ${P - 2 * l} for the two widths. ${P - 2 * l} ÷ 2 = ${w} ${UNIT_WORD[unit]}.`,
    rectangleFigure({ length: l, width: w, lengthLabel: `${l} ${unit}`, widthLabel: '?', note: `Perimeter = ${P} ${unit}` }),
  )
}

const areaVsPerimeter: Gen = () =>
  retry(() => {
    const unit = pick(['ft', 'm', 'yd'] as const)
    const l = randInt(12, 19)
    const w = randInt(11, l - 1)
    const area = l * w
    const P = 2 * l + 2 * w
    const tensOnly = 100 + (l % 10) * (w % 10) // 10 × 10 + ones × ones: two partial products only
    const askArea = Math.random() < 0.6
    const fig = rectangleFigure({ length: l, width: w, lengthLabel: `${l} ${unit}`, widthLabel: `${w} ${unit}` })
    if (askArea) {
      const opts = [area, P, l + w, tensOnly]
      if (!allDistinct(opts)) return undefined
      return mcProblem(`A playground is shaped like this rectangle. What is the area of the playground in square ${UNIT_WORD[unit]}?`, fmt(area), [P, l + w, tensOnly].map(fmt), {
        hint: 'Area means the space inside: length × width. Watch out for perimeter!',
        checkWork: `${l} × ${w} = ${fmt(area)} square ${UNIT_WORD[unit]}. (${P} is the perimeter, not the area.)`,
        figureSvg: fig,
        alsoAccept: [String(area)],
      })
    }
    const opts = [P, area, l + w, 2 * l + w]
    if (!allDistinct(opts)) return undefined
    return mcProblem(`A playground is shaped like this rectangle. How many ${UNIT_WORD[unit]} of fence go all the way around it?`, fmt(P), [area, l + w, 2 * l + w].map(fmt), {
      hint: 'All the way around is perimeter. There are 4 sides, not 2.',
      checkWork: `${l} + ${w} + ${l} + ${w} = ${P} ${UNIT_WORD[unit]}. (${fmt(area)} is the area, not the perimeter.)`,
      figureSvg: fig,
      alsoAccept: [String(P)],
    })
  })

interface SameAreaSetup {
  roomL: number
  roomW: number
  P: number
  A: number
  pairs: [number, number][]
}

/** A room with a whole-number perimeter and width, whose area has another factor pair besides the room's. */
function sameAreaSetup(): SameAreaSetup {
  return retry(() => {
    const roomW = randInt(4, 9)
    const roomL = randInt(roomW + 2, 15)
    const A = roomL * roomW
    const pairs: [number, number][] = []
    for (let a = 2; a * a <= A; a++) {
      if (A % a === 0 && a >= 3 && a !== roomW && A / a !== roomL && a !== A / a) pairs.push([a, A / a])
    }
    if (pairs.length === 0) return undefined
    return { roomL, roomW, P: 2 * (roomL + roomW), A, pairs }
  })
}

const sameAreaTyped: Gen = () => {
  const { roomL, roomW, P, A, pairs } = sameAreaSetup()
  const [a, b] = pick(pairs)
  const [given, ans] = Math.random() < 0.5 ? [a, b] : [b, a]
  return intAnswer(
    `A room has a perimeter of ${P} feet and a width of ${roomW} feet. A garden has the same area as the room. One side of the garden is ${given} feet long. How long is the other side, in feet?`,
    ans,
    'Step 1: use the perimeter to find the room\'s length. Step 2: find the room\'s area. Step 3: find the garden\'s other side.',
    `Length: (${P} ${MINUS} ${2 * roomW}) ÷ 2 = ${roomL} ft. Area: ${roomL} × ${roomW} = ${A} sq ft. Garden: ${A} ÷ ${given} = ${ans} ft.`,
    rectangleFigure({ length: roomL, width: roomW, lengthLabel: '?', widthLabel: `${roomW} ft`, note: `Perimeter = ${P} ft`, ariaLabel: 'The room: a rectangle with one side labeled and the perimeter given' }),
  )
}

const sameAreaChoice: Gen = () =>
  retry(() => {
    const { roomL, roomW, P, A, pairs } = sameAreaSetup()
    const [a, b] = pick(pairs)
    const dims = (x: number, y: number) => `${Math.min(x, y)} feet by ${Math.max(x, y)} feet`
    // distractors: same perimeter (different area), area equal to the perimeter number, used half the perimeter as the length
    const samePerim: [number, number] = [roomL - 1, roomW + 1]
    const perimFactors: [number, number][] = []
    for (let x = 2; x * x <= P; x++) if (P % x === 0) perimFactors.push([x, P / x])
    const wrongs: [number, number][] = [samePerim, ...(perimFactors.length ? [pick(perimFactors)] : []), [P / 2, roomW], [roomL + 1, roomW]]
    const valid = wrongs.filter(([x, y]) => x * y !== A && x > 0 && y > 0)
    const options = [dims(a, b), ...valid.map(([x, y]) => dims(x, y))]
    const unique = Array.from(new Set(options))
    if (unique.length < 4) return undefined
    const distractors = unique.slice(1, 4)
    if (!allDistinct([dims(a, b), ...distractors])) return undefined
    return mcProblem(
      `A room has a perimeter of ${P} feet and a width of ${roomW} feet. A patio has the same area as the room. Which could be the size of the patio?`,
      dims(a, b),
      distractors,
      {
        hint: 'Find the room\'s length from the perimeter, then its area. Which choice has that same area?',
        checkWork: `Room length: (${P} ${MINUS} ${2 * roomW}) ÷ 2 = ${roomL} ft. Area: ${roomL} × ${roomW} = ${A} sq ft. ${a} × ${b} = ${A} too.`,
        figureSvg: rectangleFigure({ length: roomL, width: roomW, lengthLabel: '?', widthLabel: `${roomW} ft`, note: `Perimeter = ${P} ft`, ariaLabel: 'The room: a rectangle with one side labeled and the perimeter given' }),
        alsoAccept: [`${a} by ${b}`, `${a} x ${b}`, `${a} × ${b}`, `${b} by ${a}`, `${b} x ${a}`, `${b} × ${a}`],
      },
    )
  })

const perimeterAreaTwoStep: Gen = () => {
  const v = randInt(0, 2)
  if (v === 0) {
    const s = randInt(5, 15)
    return intAnswer(
      `A square playground has a perimeter of ${4 * s} meters. What is its area in square meters?`,
      s * s,
      'Step 1: find the length of one side. Step 2: find the area.',
      `${4 * s} ÷ 4 = ${s} m per side. ${s} × ${s} = ${s * s} square meters.`,
    )
  }
  if (v === 1) {
    const [l, w] = rectDims(3, 15)
    const A = l * w
    return intAnswer(
      `A rectangular garden has an area of ${A} square feet. It is ${l} feet long. What is the perimeter of the garden in feet?`,
      2 * l + 2 * w,
      'Find the width first using the area. Then add all 4 sides.',
      `Width: ${A} ÷ ${l} = ${w} ft. Perimeter: 2 × ${l} + 2 × ${w} = ${2 * l + 2 * w} feet.`,
    )
  }
  const w = randInt(3, 9)
  const times = randInt(2, 4)
  const l = w * times
  return intAnswer(
    `A swimming pool is shaped like a rectangle. It is ${w} meters wide, and its length is ${times} times its width. What is the perimeter of the pool in meters?`,
    2 * l + 2 * w,
    'Find the length first. Then use P = 2l + 2w.',
    `Length: ${times} × ${w} = ${l} m. Perimeter: 2 × ${l} + 2 × ${w} = ${2 * l + 2 * w} meters.`,
  )
}

export const teks45Templates: ProblemTemplate[] = [
  // 4.5A (readiness)
  ...family('4.5A', 'strip-add', 'Strip diagram: parts and whole', 'integer', stripAdditive, ['easy']),
  ...family('4.5A', 'equation-add', 'Which equation? (add & subtract)', 'multiple-choice', equationAdditive, ['easy']),
  ...family('4.5A', 'strip-mult', 'Strip diagram: equal parts', 'integer', stripMultiplicative, ['medium']),
  ...family('4.5A', 'equation-mult', 'Which equation? (multiply & divide)', 'multiple-choice', equationMultiplicative, ['medium']),
  ...family('4.5A', 'strip-two-step', 'Two-step strip diagram', 'integer', stripTwoStep, ['hard']),
  ...family('4.5A', 'equation-two-step', 'Which equation? (two steps)', 'multiple-choice', equationTwoStep, ['hard']),
  ...family('4.5A', 'strip-choice', 'Which strip diagram?', 'multiple-choice', stripChoice, ['hard']),
  // 4.5B (readiness)
  ...family('4.5B', 'missing-output', 'Find the missing output', 'integer', ioMissingOutput, ['easy']),
  ...family('4.5B', 'which-rule', 'Which rule fits the table?', 'multiple-choice', ioWhichRule, ['easy']),
  ...family('4.5B', 'position', 'Position and value', 'integer', positionValue, ['medium']),
  ...family('4.5B', 'missing-input', 'Find the missing input', 'integer', ioMissingInput, ['medium']),
  ...family('4.5B', 'expression', 'Expression for a pattern', 'multiple-choice', positionExpression, ['hard']),
  ...family('4.5B', 'word-table', 'Pattern word problem', 'integer', tableWord, ['hard']),
  // 4.5C
  ...family('4.5C', 'grid', 'Area and perimeter on a grid', 'integer', gridAreaPerimeter, ['easy']),
  ...family('4.5C', 'expression', 'Which expression finds it?', 'multiple-choice', formulaNumbers, ['medium']),
  ...family('4.5C', 'formula', 'Perimeter & area formulas', 'multiple-choice', formulaLetters, ['hard']),
  ...family('4.5C', 'setup', 'Set up the formula', 'multiple-choice', formulaSetup, ['hard']),
  // 4.5D (readiness)
  ...family('4.5D', 'figure', 'Area or perimeter of a rectangle', 'integer', figureAreaPerimeter, ['easy']),
  ...family('4.5D', 'story', 'Area & perimeter word problem', 'integer', areaPerimeterStory, ['easy']),
  ...family('4.5D', 'missing-side', 'Find the missing side', 'integer', missingSide, ['medium']),
  ...family('4.5D', 'area-vs-perimeter', 'Area or perimeter?', 'multiple-choice', areaVsPerimeter, ['medium']),
  ...family('4.5D', 'same-area', 'Same area, two steps', 'integer', sameAreaTyped, ['hard']),
  ...family('4.5D', 'same-area-choice', 'Which rectangle has the same area?', 'multiple-choice', sameAreaChoice, ['hard']),
  ...family('4.5D', 'two-step', 'Two-step perimeter & area', 'integer', perimeterAreaTwoStep, ['hard']),
]
