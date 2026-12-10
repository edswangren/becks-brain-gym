import type { AnswerFormat, Difficulty, ProblemTemplate } from '../types'
import { randInt } from '../../utils/math'
import { type ProblemParts, fmtMoney, fmtNum, makeTemplate, multipleChoice, pick, pickDistractors, plural, randStep, sample, shuffle } from '../../utils/strand3-helpers'
import { frequencyTable } from '../../utils/svg'
import { beaker, dialScale, ruler, singleClock, twoClocks } from '../../utils/svg-measurement'

// 4.8A — relative sizes of customary and metric units
// 4.8B — convert within one system using tables
// 4.8C — length, time intervals, liquid volume, mass/weight, money word problems (readiness)
// Conversions are the STAAR Grade 4 reference-sheet facts (docs/curriculum.md).

const NAMES = ['Beck', 'Ana', 'Mateo', 'Priya', 'Jayden', 'Sofia', 'Eli', 'Zoe', 'Diego', 'Kai', 'Lena', 'Marcus']

interface Conv {
  big: string
  bigs: string
  small: string
  smalls: string
  f: number
}

export const CONVERSIONS: Conv[] = [
  { big: 'foot', bigs: 'feet', small: 'inch', smalls: 'inches', f: 12 },
  { big: 'yard', bigs: 'yards', small: 'foot', smalls: 'feet', f: 3 },
  { big: 'mile', bigs: 'miles', small: 'yard', smalls: 'yards', f: 1760 },
  { big: 'meter', bigs: 'meters', small: 'centimeter', smalls: 'centimeters', f: 100 },
  { big: 'kilometer', bigs: 'kilometers', small: 'meter', smalls: 'meters', f: 1000 },
  { big: 'centimeter', bigs: 'centimeters', small: 'millimeter', smalls: 'millimeters', f: 10 },
  { big: 'gallon', bigs: 'gallons', small: 'quart', smalls: 'quarts', f: 4 },
  { big: 'quart', bigs: 'quarts', small: 'pint', smalls: 'pints', f: 2 },
  { big: 'pint', bigs: 'pints', small: 'cup', smalls: 'cups', f: 2 },
  { big: 'cup', bigs: 'cups', small: 'fluid ounce', smalls: 'fluid ounces', f: 8 },
  { big: 'liter', bigs: 'liters', small: 'milliliter', smalls: 'milliliters', f: 1000 },
  { big: 'pound', bigs: 'pounds', small: 'ounce', smalls: 'ounces', f: 16 },
  { big: 'ton', bigs: 'tons', small: 'pound', smalls: 'pounds', f: 2000 },
  { big: 'kilogram', bigs: 'kilograms', small: 'gram', smalls: 'grams', f: 1000 },
  { big: 'gram', bigs: 'grams', small: 'milligram', smalls: 'milligrams', f: 1000 },
  { big: 'hour', bigs: 'hours', small: 'minute', smalls: 'minutes', f: 60 },
  { big: 'minute', bigs: 'minutes', small: 'second', smalls: 'seconds', f: 60 },
  { big: 'day', bigs: 'days', small: 'hour', smalls: 'hours', f: 24 },
  { big: 'week', bigs: 'weeks', small: 'day', smalls: 'days', f: 7 },
  { big: 'year', bigs: 'years', small: 'month', smalls: 'months', f: 12 },
]

const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
const qty = (n: number, one: string, many: string) => `${fmtNum(n)} ${n === 1 ? one : many}`

// ===========================================================================
// 4.8A — unit sizes
// ===========================================================================

const FAMILIES: { kind: string; units: string[] }[] = [
  { kind: 'length', units: ['inch', 'foot', 'yard', 'mile'] },
  { kind: 'length', units: ['millimeter', 'centimeter', 'meter', 'kilometer'] },
  { kind: 'capacity', units: ['fluid ounce', 'cup', 'pint', 'quart', 'gallon'] },
  { kind: 'weight', units: ['ounce', 'pound', 'ton'] },
  { kind: 'mass', units: ['milligram', 'gram', 'kilogram'] },
  { kind: 'time', units: ['second', 'minute', 'hour', 'day', 'week'] },
]

function make48AEasy(): ProblemParts {
  const fam = pick(FAMILIES)
  const chosen = fam.units.length > 4 ? sample(fam.units, 4) : fam.units
  const order = fam.units.filter((u) => chosen.includes(u))
  const largest = Math.random() < 0.5
  const correct = largest ? order[order.length - 1] : order[0]
  const mc = multipleChoice(`Which unit of ${fam.kind} is the ${largest ? 'largest' : 'smallest'}?`, correct, chosen.filter((u) => u !== correct))
  return {
    ...mc,
    hint: 'Think of something you would measure with each unit.',
    checkWork: `From smallest to largest: ${order.join(', ')}. The ${largest ? 'largest' : 'smallest'} is the ${correct}.`,
  }
}

interface Estimate {
  stem: string
  answer: string
  options: string[]
  why: string
}

const ESTIMATES: Estimate[] = [
  { stem: 'A new pencil is about 19 ___ long.', answer: 'centimeters', options: ['millimeters', 'meters', 'kilometers'], why: '19 centimeters is about the length of your hand and a bit more. 19 meters is longer than a classroom.' },
  { stem: 'A classroom door is about 2 ___ tall.', answer: 'meters', options: ['millimeters', 'centimeters', 'kilometers'], why: 'A meter is about the height of a doorknob from the floor, so a door is about 2 meters.' },
  { stem: 'A ladybug is about 8 ___ long.', answer: 'millimeters', options: ['centimeters', 'meters', 'kilometers'], why: '8 millimeters is tiny, like a ladybug. 8 centimeters would be as long as your finger.' },
  { stem: 'It is about 80 ___ from Austin to San Antonio.', answer: 'miles', options: ['inches', 'feet', 'yards'], why: 'Long trips between cities are measured in miles.' },
  { stem: 'Beck is about 4 ___ tall.', answer: 'feet', options: ['inches', 'yards', 'miles'], why: '4 feet is about the height of a 4th grader. 4 yards would be 12 feet!' },
  { stem: 'A football field is 100 ___ long, not counting the end zones.', answer: 'yards', options: ['inches', 'feet', 'miles'], why: 'Football fields are measured in yards: 100 yards from goal line to goal line.' },
  { stem: 'A juice box holds about 6 ___ of juice.', answer: 'fluid ounces', options: ['cups', 'quarts', 'gallons'], why: 'A cup is 8 fluid ounces, and a juice box holds less than a cup.' },
  { stem: 'A bathtub holds about 40 ___ of water.', answer: 'gallons', options: ['fluid ounces', 'cups', 'pints'], why: '40 pints is only 5 gallons. A bathtub holds much more, about 40 gallons.' },
  { stem: 'A medicine spoon holds about 5 ___.', answer: 'milliliters', options: ['liters', 'grams', 'kilograms'], why: 'A milliliter is a tiny amount of liquid. A spoonful is about 5 milliliters. Grams measure mass, not liquid.' },
  { stem: 'A big water bottle holds about 1 ___.', answer: 'liter', options: ['milliliter', 'gram', 'meter'], why: 'A liter is about a big water bottle. A milliliter is only a few drops.' },
  { stem: 'An adult armadillo weighs about 12 ___.', answer: 'pounds', options: ['ounces', 'tons', 'grams'], why: 'An armadillo is about as heavy as a small dog: 12 pounds. 12 ounces is less than a pound.' },
  { stem: 'A car weighs about 2 ___.', answer: 'tons', options: ['ounces', 'pounds', 'grams'], why: 'A ton is 2,000 pounds. Cars are very heavy, about 2 tons.' },
  { stem: 'An apple has a mass of about 150 ___.', answer: 'grams', options: ['milligrams', 'kilograms', 'liters'], why: 'A paper clip is about 1 gram, so an apple is about 150 grams. 150 kilograms is heavier than a grown-up.' },
  { stem: 'A big dog has a mass of about 30 ___.', answer: 'kilograms', options: ['milligrams', 'grams', 'meters'], why: 'A kilogram is 1,000 grams. A big dog is about 30 kilograms.' },
  { stem: 'Recess lasts about 20 ___.', answer: 'minutes', options: ['seconds', 'hours', 'days'], why: '20 seconds is too short and 20 hours is too long. Recess is about 20 minutes.' },
  { stem: 'Summer break lasts about 11 ___.', answer: 'weeks', options: ['seconds', 'days', 'years'], why: 'Summer break is a little under 3 months, which is about 11 weeks.' },
]

function make48AMedium(): ProblemParts {
  const e = pick(ESTIMATES)
  const mc = multipleChoice(`Which unit makes the sentence make sense? "${e.stem}"`, e.answer, e.options)
  return { ...mc, hint: 'Picture the object. Is the number too big or too small for each unit?', checkWork: e.why }
}

interface Family {
  /** units from largest to smallest with size in the smallest unit */
  units: { one: string; many: string; size: number }[]
  kind: string
}

const COMPARE_FAMILIES: Family[] = [
  { kind: 'length', units: [{ one: 'yard', many: 'yards', size: 36 }, { one: 'foot', many: 'feet', size: 12 }, { one: 'inch', many: 'inches', size: 1 }] },
  { kind: 'mass', units: [{ one: 'kilogram', many: 'kilograms', size: 1000 }, { one: 'gram', many: 'grams', size: 1 }] },
  { kind: 'capacity', units: [{ one: 'gallon', many: 'gallons', size: 16 }, { one: 'quart', many: 'quarts', size: 4 }, { one: 'pint', many: 'pints', size: 2 }, { one: 'cup', many: 'cups', size: 1 }] },
  { kind: 'time', units: [{ one: 'hour', many: 'hours', size: 60 }, { one: 'minute', many: 'minutes', size: 1 }] },
  { kind: 'weight', units: [{ one: 'pound', many: 'pounds', size: 16 }, { one: 'ounce', many: 'ounces', size: 1 }] },
  { kind: 'length', units: [{ one: 'meter', many: 'meters', size: 100 }, { one: 'centimeter', many: 'centimeters', size: 1 }] },
]

/** A random amount written in one or two units; returns text and size in the smallest unit. */
function randomAmount(fam: Family, center: number): { text: string; value: number } {
  const u = fam.units
  const big = u[0]
  const smallest = u[u.length - 1]
  const style = randInt(0, 2)
  if (style === 0) {
    // whole big units, if that lands near the center
    const n = Math.max(1, Math.round(center / big.size))
    return { text: qty(n, big.one, big.many), value: n * big.size }
  }
  if (style === 1 && u.length >= 2) {
    // mixed: n big + m next
    const next = u[1]
    const n = Math.max(1, Math.floor(center / big.size))
    const m = randInt(1, Math.max(1, big.size / next.size - 1))
    return { text: `${qty(n, big.one, big.many)} ${qty(m, next.one, next.many)}`, value: n * big.size + m * next.size }
  }
  const step = smallest.size === 1 && big.size >= 100 ? 50 : 1
  const v = Math.max(step, Math.round((center * (0.75 + Math.random() * 0.5)) / step) * step)
  return { text: qty(v, smallest.one, smallest.many), value: v }
}

function make48AHard(): ProblemParts {
  const fam = pick(COMPARE_FAMILIES)
  const big = fam.units[0]
  for (let tries = 0; ; tries++) {
    const center = big.size * randInt(2, 3) + (fam.units[1] ? fam.units[1].size * randInt(0, 2) : 0)
    const amounts = Array.from({ length: 4 }, () => randomAmount(fam, center))
    const values = amounts.map((a) => a.value)
    const texts = amounts.map((a) => a.text)
    if (new Set(values).size < 4 || new Set(texts).size < 4) continue
    // make sure a smaller unit with a bigger number is in the mix (the classic trap)
    if (!amounts.some((a) => a.text.includes(fam.units[fam.units.length - 1].many)) && tries < 50) continue
    const greatest = Math.random() < 0.5
    const target = greatest ? Math.max(...values) : Math.min(...values)
    const idx = values.indexOf(target)
    const smallest = fam.units[fam.units.length - 1]
    const STEMS: Record<string, [string, string]> = {
      length: ['Which length is the longest?', 'Which length is the shortest?'],
      time: ['Which amount of time is the longest?', 'Which amount of time is the shortest?'],
      mass: ['Which mass is the greatest?', 'Which mass is the least?'],
      weight: ['Which weight is the heaviest?', 'Which weight is the lightest?'],
      capacity: ['Which amount of liquid is the greatest?', 'Which amount of liquid is the least?'],
    }
    const mc = multipleChoice(STEMS[fam.kind][greatest ? 0 : 1], texts[idx], texts.filter((_, i) => i !== idx))
    return {
      ...mc,
      hint: `Change every amount to ${smallest.many} so you can compare.`,
      checkWork: `In ${smallest.many}: ${amounts.map((a) => `${a.text} = ${fmtNum(a.value)}`).join('; ')}. The ${greatest ? 'greatest' : 'least'} is ${texts[idx]}.`,
    }
  }
}

// ===========================================================================
// 4.8B — conversion tables
// ===========================================================================

function convTable(c: Conv, rows: [string, string][]): string {
  return frequencyTable({ headers: [cap(c.bigs), cap(c.smalls)], rows, ariaLabel: `Conversion table from ${c.bigs} to ${c.smalls}` })
}

function make48BEasy(): ProblemParts {
  const c = pick(CONVERSIONS.filter((x) => x.f <= 1000))
  const start = randInt(1, 2)
  const inputs = [start, start + 1, start + 2, start + 3]
  if (Math.random() < 0.5) {
    const k = randInt(1, 3)
    const rows = inputs.map((n, i): [string, string] => [String(n), i === k ? '?' : fmtNum(n * c.f)])
    return {
      questionText: `The table shows how ${c.bigs} and ${c.smalls} are related. What number goes in place of the "?"`,
      correctAnswer: fmtNum(inputs[k] * c.f),
      figureSvg: convTable(c, rows),
      hint: `How many ${c.smalls} are in 1 ${c.big}? Look for the pattern.`,
      checkWork: `1 ${c.big} = ${fmtNum(c.f)} ${c.smalls}. ${inputs[k]} × ${fmtNum(c.f)} = ${fmtNum(inputs[k] * c.f)}.`,
    }
  }
  const n = randInt(start + 4, 9)
  const rows = inputs.map((v): [string, string] => [String(v), fmtNum(v * c.f)])
  return {
    questionText: `Use the table. How many ${c.smalls} are in ${n} ${c.bigs}?`,
    correctAnswer: fmtNum(n * c.f),
    figureSvg: convTable(c, rows),
    hint: `Each ${c.big} adds the same number of ${c.smalls}.`,
    checkWork: `1 ${c.big} = ${fmtNum(c.f)} ${c.smalls}, so ${n} ${c.bigs} = ${n} × ${fmtNum(c.f)} = ${fmtNum(n * c.f)} ${c.smalls}.`,
  }
}

function make48BMedium(): ProblemParts {
  const c = pick(CONVERSIONS)
  const inputs = sample([2, 3, 4, 5, 6, 7, 8, 9, 10], 4).sort((a, b) => a - b)
  const k = randInt(1, 3)
  const rows = inputs.map((n, i): [string, string] => [i === k ? '?' : String(n), fmtNum(n * c.f)])
  return {
    questionText: `The table shows how ${c.bigs} and ${c.smalls} are related. What number goes in place of the "?"`,
    correctAnswer: fmtNum(inputs[k]),
    figureSvg: convTable(c, rows),
    hint: `Going from ${c.smalls} to ${c.bigs}, the number gets smaller. What do you divide by?`,
    checkWork: `1 ${c.big} = ${fmtNum(c.f)} ${c.smalls}. ${fmtNum(inputs[k] * c.f)} ÷ ${fmtNum(c.f)} = ${inputs[k]} ${c.bigs}.`,
  }
}

function make48BHard(): ProblemParts {
  const kind = randInt(0, 1)
  if (kind === 0) {
    // mixed units -> smaller unit
    const c = pick(CONVERSIONS.filter((x) => x.f >= 3 && x.f <= 1000 && x.big !== 'gram'))
    const n = randInt(2, 6)
    const m = c.f >= 100 ? randStep(25, c.f - 25, 25) : randInt(1, c.f - 1)
    const total = n * c.f + m
    return {
      questionText: `How many ${c.smalls} are in ${qty(n, c.big, c.bigs)} ${qty(m, c.small, c.smalls)}?`,
      correctAnswer: fmtNum(total),
      hint: `Change the ${c.bigs} to ${c.smalls} first. Then add the extra ${c.smalls}.`,
      checkWork: `${n} × ${fmtNum(c.f)} = ${fmtNum(n * c.f)} ${c.smalls}. ${fmtNum(n * c.f)} + ${fmtNum(m)} = ${fmtNum(total)} ${c.smalls}.`,
    }
  }
  // two-step chains
  const chain = pick([
    { a: 'gallons', b: 'quarts', c: 'pints', f1: 4, f2: 2 },
    { a: 'quarts', b: 'pints', c: 'cups', f1: 2, f2: 2 },
    { a: 'gallons', b: 'quarts', c: 'cups', f1: 4, f2: 4 },
    { a: 'yards', b: 'feet', c: 'inches', f1: 3, f2: 12 },
    { a: 'hours', b: 'minutes', c: 'seconds', f1: 60, f2: 60 },
    { a: 'days', b: 'hours', c: 'minutes', f1: 24, f2: 60 },
    { a: 'weeks', b: 'days', c: 'hours', f1: 7, f2: 24 },
  ])
  const n = chain.f1 * chain.f2 >= 1000 ? 2 : randInt(2, 6)
  const mid = n * chain.f1
  const ans = mid * chain.f2
  return {
    questionText: `Use the reference sheet facts. How many ${chain.c} are in ${n} ${chain.a}?`,
    correctAnswer: fmtNum(ans),
    hint: `Go one step at a time: ${chain.a} to ${chain.b}, then ${chain.b} to ${chain.c}.`,
    checkWork: `${n} ${chain.a} = ${n} × ${chain.f1} = ${fmtNum(mid)} ${chain.b}. ${fmtNum(mid)} ${chain.b} = ${fmtNum(mid)} × ${chain.f2} = ${fmtNum(ans)} ${chain.c}.`,
  }
}

// ===========================================================================
// 4.8C — measurement word problems
// ===========================================================================

/** minutes after midnight -> "3:05 p.m." */
export function fmtTime(total: number): string {
  const t = ((total % 1440) + 1440) % 1440
  const h24 = Math.floor(t / 60)
  const m = t % 60
  const h = h24 % 12 === 0 ? 12 : h24 % 12
  return `${h}:${String(m).padStart(2, '0')} ${h24 < 12 ? 'a.m.' : 'p.m.'}`
}

function fmtDuration(mins: number): string {
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (h === 0) return plural(m, 'minute')
  if (m === 0) return plural(h, 'hour')
  return `${plural(h, 'hour')} ${plural(m, 'minute')}`
}

const clockOf = (total: number) => ({ hour: Math.floor(total / 60) % 12, minute: total % 60 })

// ---- liquid volume (beaker) ----

function beakerSetup(step: 25 | 50) {
  const max = step === 25 ? pick([250, 500]) : pick([500, 1000])
  const labelStep = max === 250 ? 50 : 100
  let level = randStep(step, max - step, step)
  // with 25 mL steps, practice reading the unlabeled marks most of the time
  if (step === 25 && level % labelStep === 0) level += 25
  return { max, step, labelStep, level }
}

function beakerFig(b: ReturnType<typeof beakerSetup>): string {
  return beaker({ max: b.max, tickStep: b.step, labelStep: b.labelStep, level: b.level })
}

function beakerRead(step: 25 | 50): ProblemParts {
  const b = beakerSetup(step)
  const name = pick(NAMES)
  const what = pick(['water', 'lemonade', 'sports drink', 'apple juice'])
  return {
    questionText: `${name} poured ${what} into a beaker. How many milliliters of ${what} are in the beaker?`,
    correctAnswer: fmtNum(b.level),
    figureSvg: beakerFig(b),
    hint: 'Find how many milliliters each small mark stands for. Count up from the closest number below the liquid.',
    checkWork: `Between numbered marks, each small mark is ${b.step} mL. The top of the liquid is at ${b.level} mL.`,
  }
}

function make48CBeakerHard(): ProblemParts {
  const b = beakerSetup(25)
  if (Math.random() < 0.5) {
    const n = randInt(3, 6)
    return {
      questionText: `Each glass of water at the Brain Gym holds the amount shown in the beaker. Coach fills ${n} glasses. How many milliliters of water is that in all?`,
      correctAnswer: fmtNum(b.level * n),
      figureSvg: beakerFig(b),
      hint: 'First read the beaker. Then think about all the glasses.',
      checkWork: `The beaker shows ${b.level} mL. ${n} × ${b.level} = ${fmtNum(b.level * n)} mL.`,
    }
  }
  const name = pick(NAMES)
  return {
    questionText: `${name} wants exactly 1 liter of water for a science project. The beaker shows how much ${name} has now. How many more milliliters does ${name} need?`,
    correctAnswer: fmtNum(1000 - b.level),
    figureSvg: beakerFig(b),
    hint: 'How many milliliters are in 1 liter? Read the beaker, then find the difference.',
    checkWork: `1 L = 1,000 mL. The beaker shows ${b.level} mL. 1,000 − ${b.level} = ${fmtNum(1000 - b.level)} mL more.`,
  }
}

// ---- mass / weight (dial scale) ----

function scaleSetup() {
  const s = pick([
    { max: 1000, tickStep: 50, labelStep: 200, unit: 'grams' },
    { max: 500, tickStep: 25, labelStep: 100, unit: 'grams' },
    { max: 2000, tickStep: 100, labelStep: 500, unit: 'grams' },
  ])
  let value = randStep(s.tickStep, s.max - s.tickStep, s.tickStep)
  if (value % s.labelStep === 0) value += s.tickStep
  return { ...s, value }
}

function make48CScaleMedium(): ProblemParts {
  const s = scaleSetup()
  // keep it realistic: a box of crayons is not 1,800 grams
  const item = s.value >= 1000
    ? pick(['a bag of pecans', 'a bunch of bananas', 'a small pumpkin', 'a bag of rice'])
    : pick(['a bag of pecans', 'a box of crayons', 'a bunch of bananas', 'a jar of salsa', 'a bag of tortilla chips'])
  return {
    questionText: `Beck put ${item} on the scale. What is the mass in grams?`,
    correctAnswer: fmtNum(s.value),
    figureSvg: dialScale(s),
    hint: 'How many grams is each small mark? Count from the closest number before the needle.',
    checkWork: `The numbers go up by ${s.labelStep}, and each small mark is ${s.tickStep} grams. The needle points to ${fmtNum(s.value)} grams.`,
  }
}

function make48CScaleHard(): ProblemParts {
  if (Math.random() < 0.5) {
    const s = scaleSetup()
    const n = randInt(2, 4)
    const total = s.value * n
    if (Math.random() < 0.5 || total > 1000) {
      return {
        questionText: `One bag of trail mix has the mass shown on the scale. What is the mass of ${n} of these bags in grams?`,
        correctAnswer: fmtNum(total),
        figureSvg: dialScale(s),
        hint: 'Read the scale first, then find the mass of all the bags.',
        checkWork: `One bag is ${fmtNum(s.value)} g. ${n} × ${fmtNum(s.value)} = ${fmtNum(total)} g.`,
      }
    }
    return {
      questionText: `One bag of trail mix has the mass shown on the scale. Beck needs ${n} bags. How many more grams would make exactly 1 kilogram?`,
      correctAnswer: fmtNum(1000 - total),
      figureSvg: dialScale(s),
      hint: 'Find the mass of all the bags. How many grams are in 1 kilogram?',
      checkWork: `${n} × ${fmtNum(s.value)} = ${fmtNum(total)} g. 1 kg = 1,000 g. 1,000 − ${fmtNum(total)} = ${fmtNum(1000 - total)} g.`,
    }
  }
  // pounds dial: read, then change to ounces
  const s = pick([
    { max: 20, tickStep: 1, labelStep: 5 },
    { max: 10, tickStep: 1, labelStep: 2 },
  ])
  let value = randInt(2, s.max - 1)
  if (value % s.labelStep === 0) value += 1
  const pet = pick(['Dillo the armadillo', 'a puppy', 'a cat', 'a pet rabbit'])
  return {
    questionText: `The scale shows the weight of ${pet}. How many ounces is that?`,
    correctAnswer: fmtNum(value * 16),
    figureSvg: dialScale({ ...s, value, unit: 'pounds' }),
    hint: 'Read the scale in pounds. How many ounces are in 1 pound?',
    checkWork: `The needle points to ${value} pounds. 1 lb = 16 oz, so ${value} × 16 = ${value * 16} ounces.`,
  }
}

// ---- elapsed time ----

const ACTIVITIES = ['soccer practice', 'a workout at the Brain Gym', 'a video game tournament', 'piano practice', 'a swim lesson', 'a movie', 'a bike ride around Lady Bird Lake']

function make48CTimeEasy(): ProblemParts {
  const start = randInt(13, 18) * 60 + randStep(0, 55, 5)
  const dur = randStep(10, 55, 5)
  const end = start + dur
  const act = pick(ACTIVITIES)
  return {
    questionText: `The clocks show when ${act} started and ended one afternoon. How many minutes did it last?`,
    correctAnswer: fmtNum(dur),
    figureSvg: twoClocks({ start: clockOf(start), end: clockOf(end) }),
    hint: 'Read both clocks. Count on from the start time to the end time.',
    checkWork: `It started at ${fmtTime(start)} and ended at ${fmtTime(end)}. From ${fmtTime(start)} to ${fmtTime(end)} is ${dur} minutes.`,
  }
}

function make48CTimeMedium(): ProblemParts {
  for (;;) {
    const start = randInt(8, 17) * 60 + randStep(5, 55, 5)
    const dur = pick([randStep(20, 55, 5), 60 + randStep(5, 55, 5)])
    const end = start + dur
    if ((start % 60) + (dur % 60) < 60) continue // make the minutes cross the hour
    const h = Math.floor(dur / 60)
    const noCarry = start + h * 60 + (dur % 60) - 60 // forgot to move to the next hour
    const wrong = pickDistractors(end, shuffle([noCarry, end + 60, end - 10, start - dur]), 3, (v) => v > 0)
    const act = pick(ACTIVITIES)
    // An analog clock can't show a.m. or p.m., so the stem says which part of the day it is.
    const part = start < 12 * 60 ? 'in the morning' : start < 17 * 60 ? 'in the afternoon' : 'in the evening'
    const mc = multipleChoice(`The clock shows when ${act} started ${part}. It lasted ${fmtDuration(dur)}. What time did it end?`, fmtTime(end), wrong.map(fmtTime))
    return {
      ...mc,
      figureSvg: singleClock(clockOf(start), 'Analog clock showing the start time'),
      hint: 'Read the start time. Add the hours first, then the minutes. Watch for passing the next hour.',
      checkWork: `Start: ${fmtTime(start)}. Add ${fmtDuration(dur)}: the minutes pass the hour, so the end time is ${fmtTime(end)}.`,
    }
  }
}

const TRIPS = ['the Texas State Capitol', 'the Bullock Museum', 'the Austin Nature Center', 'Inks Lake', 'the zoo']

function make48CTimeHard(): ProblemParts {
  if (Math.random() < 0.5) {
    // two-part schedule that crosses noon
    for (;;) {
      const start = randInt(8, 10) * 60 + randStep(0, 55, 5)
      const ride = randStep(25, 80, 5)
      const visit = randStep(90, 180, 5)
      const end = start + ride + visit
      if (end < 12 * 60 + 5 || end > 15 * 60) continue
      const place = pick(TRIPS)
      const correct = fmtTime(end)
      // a.m./p.m. mix-up, stopped after the ride, forgot the ride
      const uniq = [...new Set([correct.replace('p.m.', 'a.m.'), fmtTime(start + ride), fmtTime(start + visit)])].filter((w) => w !== correct)
      if (uniq.length < 3) continue
      const mc = multipleChoice(
        `The class bus left school at ${fmtTime(start)}. The ride to ${place} took ${fmtDuration(ride)}. The class stayed there for ${fmtDuration(visit)}. What time did they leave ${place}?`,
        correct,
        uniq,
      )
      return {
        ...mc,
        hint: 'Do one step at a time: first find the time they got there, then add the visit.',
        checkWork: `${fmtTime(start)} + ${fmtDuration(ride)} = ${fmtTime(start + ride)} (arrive). ${fmtTime(start + ride)} + ${fmtDuration(visit)} = ${fmtTime(end)}. It is after noon, so it is p.m.`,
      }
    }
  }
  for (;;) {
    const start = randInt(9, 11) * 60 + randStep(5, 55, 5)
    const end = randInt(12, 14) * 60 + randStep(0, 55, 5)
    const dur = end - start
    if (dur < 70 || end % 60 >= start % 60) continue // force borrowing an hour
    const h = Math.floor(dur / 60)
    const m = dur % 60
    const hoursDiff = Math.floor(end / 60) - Math.floor(start / 60)
    const naive = `${plural(hoursDiff, 'hour')} ${plural((start % 60) - (end % 60), 'minute')}` // subtracted minutes backward
    const cands = [naive, `${plural(h + 1, 'hour')} ${plural(m, 'minute')}`, `${plural(h, 'hour')} ${plural((m + 20) % 60 || 15, 'minute')}`, `${plural(Math.max(1, h - 1), 'hour')} ${plural(m, 'minute')}`]
    const correct = fmtDuration(dur)
    const uniq = [...new Set(cands)].filter((c) => c !== correct).slice(0, 3)
    if (uniq.length < 3) continue
    const act = pick(['the Armadillo Fun Run', 'the science fair', 'the chess tournament', 'field day'])
    const mc = multipleChoice(`${cap(act)} started at ${fmtTime(start)} and ended at ${fmtTime(end)}. How long did it last?`, correct, uniq)
    return {
      ...mc,
      hint: 'Count whole hours first, then count the extra minutes.',
      checkWork: `From ${fmtTime(start)} to ${fmtTime(start + h * 60)} is ${plural(h, 'hour')}. From ${fmtTime(start + h * 60)} to ${fmtTime(end)} is ${plural(m, 'minute')}. Total: ${correct}.`,
    }
  }
}

// ---- length ----

function make48CRulerEasy(): ProblemParts {
  const unit = pick(['cm', 'cm', 'in'] as const)
  const length = unit === 'cm' ? pick([12, 15]) : 8
  const start = randInt(1, unit === 'cm' ? 4 : 2)
  const end = randInt(start + 3, length)
  const item = pick(['crayon', 'pencil', 'marker', 'chalk stick'])
  const word = unit === 'cm' ? 'centimeters' : 'inches'
  return {
    questionText: `How long is the ${item} in ${word}?`,
    correctAnswer: fmtNum(end - start),
    figureSvg: ruler({ unit, length, start, end, ariaLabel: `A ${item} above a ruler` }),
    hint: `The ${item} does not start at 0. Where does it start, and where does it end?`,
    checkWork: `The ${item} starts at ${start} and ends at ${end}. ${end} − ${start} = ${end - start} ${word}. (Careful: ${end} is not the answer, because it doesn’t start at 0.)`,
  }
}

function make48CLengthMedium(): ProblemParts {
  const [a, b] = sample(NAMES, 2)
  if (Math.random() < 0.5) {
    for (;;) {
      const f1 = randInt(4, 6)
      const i1 = randInt(0, 11)
      const f2 = f1 - 1
      const i2 = randInt(1, 11)
      const t1 = f1 * 12 + i1
      const t2 = f2 * 12 + i2
      if (t1 <= t2) continue
      return {
        questionText: `${a}'s long jump was ${f1} feet ${plural(i1, 'inch', 'inches')}. ${b}'s long jump was ${f2} feet ${plural(i2, 'inch', 'inches')}. How many inches longer was ${a}'s jump?`,
        correctAnswer: fmtNum(t1 - t2),
        hint: 'Change both jumps to inches first. 1 foot = 12 inches.',
        checkWork: `${a}: ${f1} × 12 + ${i1} = ${t1} in. ${b}: ${f2} × 12 + ${i2} = ${t2} in. ${t1} − ${t2} = ${plural(t1 - t2, 'inch', 'inches')}.`,
      }
    }
  }
  const m = randInt(2, 5)
  const cut = randStep(35, 95, 5)
  return {
    questionText: `${a} has a jump rope that is ${m} meters long. ${a} cuts off ${cut} centimeters. How many centimeters of rope are left?`,
    correctAnswer: fmtNum(m * 100 - cut),
    hint: 'Change meters to centimeters first. 1 meter = 100 centimeters.',
    checkWork: `${m} m = ${m * 100} cm. ${m * 100} − ${cut} = ${m * 100 - cut} cm.`,
  }
}

function make48CLengthHard(): ProblemParts {
  if (Math.random() < 0.5) {
    const pieces = pick([2, 4, 5])
    const per = randStep(30, 95, 5)
    const total = pieces * per
    if (total % 100 !== 0) return make48CLengthHard()
    const meters = total / 100
    return {
      questionText: `A ribbon is ${plural(meters, 'meter')} long. Ana cuts it into ${pieces} equal pieces for the Armadillo spirit banner. How many centimeters long is each piece?`,
      correctAnswer: fmtNum(per),
      hint: 'Change meters to centimeters, then share equally.',
      checkWork: `${meters} m = ${total} cm. ${total} ÷ ${pieces} = ${per} cm each.`,
    }
  }
  const lap = pick([200, 250, 400])
  const laps = randInt(2, 4)
  const goal = pick([2, 3])
  const ran = lap * laps
  if (ran >= goal * 1000) return make48CLengthHard()
  return {
    questionText: `Beck runs ${laps} laps around a ${lap}-meter track. His goal is to run ${goal} kilometers. How many more meters does he need to run?`,
    correctAnswer: fmtNum(goal * 1000 - ran),
    hint: 'Find how far he ran. Change kilometers to meters. 1 kilometer = 1,000 meters.',
    checkWork: `${laps} × ${lap} = ${fmtNum(ran)} m. ${goal} km = ${fmtNum(goal * 1000)} m. ${fmtNum(goal * 1000)} − ${fmtNum(ran)} = ${fmtNum(goal * 1000 - ran)} m.`,
  }
}

// ---- money ----

const SNACKS = [
  { item: 'taco', items: 'tacos', lo: 125, hi: 350 },
  { item: 'bottle of water', items: 'bottles of water', lo: 100, hi: 225 },
  { item: 'bag of popcorn', items: 'bags of popcorn', lo: 150, hi: 400 },
  { item: 'snow cone', items: 'snow cones', lo: 175, hi: 375 },
  { item: 'trading card pack', items: 'trading card packs', lo: 199, hi: 499 },
]

const priceIn = (lo: number, hi: number) => randStep(lo, hi, 5)

function make48CMoneyEasy(): ProblemParts {
  const name = pick(NAMES)
  const s = pick(SNACKS)
  const price = priceIn(s.lo, s.hi)
  if (Math.random() < 0.5) {
    const has = pick([500, 1000])
    return {
      questionText: `${name} has ${fmtMoney(has)}. ${name} buys a ${s.item} for ${fmtMoney(price)}. How much money does ${name} have left?`,
      correctAnswer: fmtMoney(has - price),
      hint: 'Subtract the cost from the money you start with. Line up the decimal points.',
      checkWork: `${fmtMoney(has)} − ${fmtMoney(price)} = ${fmtMoney(has - price)}.`,
    }
  }
  const s2 = pick(SNACKS.filter((x) => x !== s))
  const p2 = priceIn(s2.lo, s2.hi)
  return {
    questionText: `At the Brain Gym snack bar, a ${s.item} costs ${fmtMoney(price)} and a ${s2.item} costs ${fmtMoney(p2)}. How much do they cost together?`,
    correctAnswer: fmtMoney(price + p2),
    hint: 'Add the two prices. Line up the decimal points.',
    checkWork: `${fmtMoney(price)} + ${fmtMoney(p2)} = ${fmtMoney(price + p2)}.`,
  }
}

function make48CMoneyMedium(): ProblemParts {
  const name = pick(NAMES)
  const [s1, s2] = sample(SNACKS, 2)
  const n = randInt(2, 4)
  const p1 = priceIn(s1.lo, s1.hi)
  const p2 = priceIn(s2.lo, s2.hi)
  const total = n * p1 + p2
  if (Math.random() < 0.5) {
    return {
      questionText: `${name} buys ${n} ${s1.items} for ${fmtMoney(p1)} each and 1 ${s2.item} for ${fmtMoney(p2)}. What is the total cost?`,
      correctAnswer: fmtMoney(total),
      hint: 'First find the cost of the items that are the same. Then add the other item.',
      checkWork: `${n} × ${fmtMoney(p1)} = ${fmtMoney(n * p1)}. ${fmtMoney(n * p1)} + ${fmtMoney(p2)} = ${fmtMoney(total)}.`,
    }
  }
  const paid = total < 1000 ? 1000 : 2000
  return {
    questionText: `${name} buys ${n} ${s1.items} for ${fmtMoney(p1)} each. ${name} pays with a ${fmtMoney(paid).replace('.00', '')} bill. How much change should ${name} get?`,
    correctAnswer: fmtMoney(paid - n * p1),
    hint: 'Find the total cost first. Then subtract it from the money paid.',
    checkWork: `${n} × ${fmtMoney(p1)} = ${fmtMoney(n * p1)}. ${fmtMoney(paid)} − ${fmtMoney(n * p1)} = ${fmtMoney(paid - n * p1)}.`,
  }
}

function make48CMoneyHard(): ProblemParts {
  const name = pick(NAMES)
  if (Math.random() < 0.5) {
    for (;;) {
      const save = randStep(225, 650, 25)
      const weeks = randInt(3, 8)
      const saved = save * weeks
      const cost = (Math.ceil(saved / 100) + randInt(1, 12)) * 100 - 1 // prices like $24.99
      const game = pick(['video game', 'skateboard', 'Lego set', 'new soccer ball'])
      return {
        questionText: `${name} saves ${fmtMoney(save)} each week for ${weeks} weeks. ${name} wants a ${game} that costs ${fmtMoney(cost)}. How much more money does ${name} need?`,
        correctAnswer: fmtMoney(cost - saved),
        hint: 'Find the total saved first. Then compare it to the price.',
        checkWork: `${weeks} × ${fmtMoney(save)} = ${fmtMoney(saved)}. ${fmtMoney(cost)} − ${fmtMoney(saved)} = ${fmtMoney(cost - saved)}.`,
      }
    }
  }
  const [s1, s2] = sample(SNACKS, 2)
  const n1 = randInt(2, 3)
  const n2 = randInt(2, 3)
  const p1 = priceIn(s1.lo, s1.hi)
  const p2 = priceIn(s2.lo, s2.hi)
  const total = n1 * p1 + n2 * p2
  const paid = total < 2000 ? 2000 : 5000
  return {
    questionText: `For the Armadillos team party, ${name} buys ${n1} ${s1.items} for ${fmtMoney(p1)} each and ${n2} ${s2.items} for ${fmtMoney(p2)} each. ${name} pays with a ${fmtMoney(paid).replace('.00', '')} bill. How much change does ${name} get?`,
    correctAnswer: fmtMoney(paid - total),
    hint: 'Find the cost of each kind of item, add them, then subtract from the money paid.',
    checkWork: `${n1} × ${fmtMoney(p1)} = ${fmtMoney(n1 * p1)}. ${n2} × ${fmtMoney(p2)} = ${fmtMoney(n2 * p2)}. Total ${fmtMoney(total)}. ${fmtMoney(paid)} − ${fmtMoney(total)} = ${fmtMoney(paid - total)}.`,
  }
}

// ===========================================================================

/** "...at 3:05 p.m.." -> "...at 3:05 p.m." when a time ends a sentence. */
const tidy = (s: string | undefined) => s?.replace(/\.m\.\./g, '.m.')

const T = (id: string, code: string, title: string, d: Difficulty, fmt: AnswerFormat, gen: () => ProblemParts) =>
  makeTemplate(`${code}-${id}-${d}`, code, title, d, fmt, () => {
    const p = gen()
    return { ...p, questionText: tidy(p.questionText)!, hint: tidy(p.hint), checkWork: tidy(p.checkWork) }
  })

export const teks48Templates: ProblemTemplate[] = [
  T('largest-unit', '4.8A', 'Which unit is bigger?', 'easy', 'multiple-choice', make48AEasy),
  T('best-unit', '4.8A', 'Pick the unit that makes sense', 'medium', 'multiple-choice', make48AMedium),
  T('compare-amounts', '4.8A', 'Compare amounts in different units', 'hard', 'multiple-choice', make48AHard),

  T('table', '4.8B', 'Conversion tables', 'easy', 'integer', make48BEasy),
  T('table-back', '4.8B', 'Conversion tables: smaller to larger', 'medium', 'integer', make48BMedium),
  T('two-step', '4.8B', 'Mixed units and two-step conversions', 'hard', 'integer', make48BHard),

  T('beaker', '4.8C', 'Read a beaker (50 mL marks)', 'easy', 'integer', () => beakerRead(50)),
  T('elapsed-clocks', '4.8C', 'Elapsed time on two clocks', 'easy', 'integer', make48CTimeEasy),
  T('ruler', '4.8C', 'Measure with a ruler', 'easy', 'integer', make48CRulerEasy),
  T('money', '4.8C', 'Money: spend and add', 'easy', 'money', make48CMoneyEasy),

  T('beaker', '4.8C', 'Read a beaker (25 mL marks)', 'medium', 'integer', () => beakerRead(25)),
  T('scale', '4.8C', 'Read a scale in grams', 'medium', 'integer', make48CScaleMedium),
  T('end-time', '4.8C', 'Find the end time', 'medium', 'multiple-choice', make48CTimeMedium),
  T('length', '4.8C', 'Length word problems', 'medium', 'integer', make48CLengthMedium),
  T('money', '4.8C', 'Money: totals and change', 'medium', 'money', make48CMoneyMedium),

  T('beaker', '4.8C', 'Read a beaker, then solve', 'hard', 'integer', make48CBeakerHard),
  T('scale', '4.8C', 'Read a scale, then solve', 'hard', 'integer', make48CScaleHard),
  T('schedule', '4.8C', 'Elapsed time: schedules', 'hard', 'multiple-choice', make48CTimeHard),
  T('length', '4.8C', 'Length: two-step problems', 'hard', 'integer', make48CLengthHard),
  T('money', '4.8C', 'Money: two-step problems', 'hard', 'money', make48CMoneyHard),
]
