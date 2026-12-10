/**
 * Round Rock ISD 2026–27 pacing for Bluebonnet Learning Math Grade 4.
 * Source and caveats: docs/curriculum.md (keep the two in sync). Dates are approximate:
 * the district guide is behind a login, and a teacher may move on a day early or late.
 *
 * Every function here is pure and takes `today`; nothing reads the clock.
 * Dates are compared as local calendar days ('YYYY-MM-DD'), so time of day and time zone never matter.
 *
 * Which module is "current" (getCurrentModule):
 *   1. Before the first day of school: the first module.
 *   2. After the last day of school: null.
 *   3. If today falls inside one or more modules' date ranges, the one that started most recently.
 *      Neighboring modules share a day or two at their edges (e.g. Module 4 ends Dec 10, Module 5 starts
 *      Dec 10); on a shared day the NEW module wins, because that is when new material shows up in class.
 *      A break inside a module (winter break, inside Module 5) keeps that module current: it resumes next.
 *   4. Otherwise today is in a gap (spring break sits between Modules 6 and 7): the next module to start.
 *      If no module starts later (after Module 7, during STAAR review), the last module stays current.
 *
 * Status of one standard (getPacingStatus), first match wins:
 *   'now'   it is in the current module
 *   'next'  it is in the module after the current one
 *   'done'  it was in an earlier module (or the year is over)
 *   'later' everything else
 * Standards repeat across modules (4.4A is in Modules 1 and 6), which is why the order above matters.
 */

/** A local calendar day, 'YYYY-MM-DD'. */
export type IsoDate = string

export interface PacingModule {
  /** Bluebonnet module number, 1–7. */
  id: number
  /** Official module title. */
  title: string
  /** What Beck would call it. */
  kidTitle: string
  start: IsoDate
  end: IsoDate
  /** TEKS student-expectation codes, expanded (e.g. '4.6A', '4.6B', ...). */
  teks: string[]
}

export type BreakId = 'winter' | 'spring'

export interface SchoolBreak {
  id: BreakId
  /** First day off. */
  start: IsoDate
  /** Last day off (school resumes the next school day). */
  end: IsoDate
}

export type PacingStatus = 'now' | 'next' | 'done' | 'later'

/**
 * Expand compact TEKS notation into student-expectation codes.
 *   expandTeks('4.6A–D')  -> ['4.6A', '4.6B', '4.6C', '4.6D']
 *   expandTeks('4.4H')    -> ['4.4H']
 * Accepts an en dash or a hyphen.
 */
export function expandTeks(spec: string): string[] {
  const m = spec.trim().match(/^(\d+\.\d+)([A-Z])(?:\s*[–-]\s*([A-Z]))?$/)
  if (!m) throw new Error(`Bad TEKS spec: "${spec}"`)
  const [, stem, from, to = from] = m
  const a = from.charCodeAt(0)
  const b = to.charCodeAt(0)
  if (b < a) throw new Error(`Backwards TEKS range: "${spec}"`)
  return Array.from({ length: b - a + 1 }, (_, i) => `${stem}${String.fromCharCode(a + i)}`)
}

function teks(...specs: string[]): string[] {
  return specs.flatMap(expandTeks)
}

export const schoolYear: { label: string; firstDay: IsoDate; lastDay: IsoDate; breaks: SchoolBreak[] } = {
  label: '2026–27',
  firstDay: '2026-08-19',
  lastDay: '2027-05-27',
  breaks: [
    // Dec 21 – Jan 1 off; Jan 2–4 is the weekend plus a non-student day. School resumes Jan 5.
    { id: 'winter', start: '2026-12-21', end: '2027-01-04' },
    { id: 'spring', start: '2027-03-15', end: '2027-03-19' },
  ],
}

export const pacingModules: PacingModule[] = [
  {
    id: 1,
    title: 'Place Value, Rounding, Addition & Subtraction',
    kidTitle: 'Big Numbers & Rounding',
    start: '2026-08-19',
    end: '2026-09-18',
    teks: teks('4.2A–D', '4.4A', '4.4G', '4.5A'),
  },
  {
    id: 2,
    title: 'Unit Conversions & Metric Measurement',
    kidTitle: 'Measuring & Units',
    start: '2026-09-18',
    end: '2026-09-30',
    teks: teks('4.8A–C', '4.5B'),
  },
  {
    id: 3,
    title: 'Multi-Digit Multiplication & Division',
    kidTitle: 'Multiply & Divide',
    start: '2026-09-28',
    end: '2026-11-12',
    teks: teks('4.4B–F', '4.4H', '4.5A', '4.5C–D'),
  },
  {
    id: 4,
    title: 'Angle Measure & Plane Figures',
    kidTitle: 'Angles & Shapes',
    start: '2026-11-13',
    end: '2026-12-10',
    teks: teks('4.6A–D', '4.7A–E'),
  },
  {
    id: 5,
    title: 'Fraction Equivalence, Ordering & Operations',
    kidTitle: 'Fractions',
    start: '2026-12-10',
    end: '2027-02-19',
    teks: teks('4.3A–F', '4.9A–B'),
  },
  {
    id: 6,
    title: 'Decimal Fractions & Financial Literacy',
    kidTitle: 'Decimals & Money',
    start: '2027-02-19',
    end: '2027-03-12',
    teks: teks('4.2A–B', '4.2E–H', '4.3C', '4.3G', '4.4A', '4.8C', '4.10A–E'),
  },
  {
    id: 7,
    title: 'Exploring Measurement with Multiplication',
    kidTitle: 'Measure & Multiply',
    start: '2027-03-22',
    // "Mid-April", then STAAR review through the end of the year (rule 4 keeps this module current).
    end: '2027-04-16',
    teks: teks('4.4H', '4.5A–B', '4.8A–C', '4.9A–B'),
  },
]

/** `today` as a local 'YYYY-MM-DD'. */
export function toIsoDate(today: Date): IsoDate {
  const y = today.getFullYear()
  const m = String(today.getMonth() + 1).padStart(2, '0')
  const d = String(today.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function currentIndex(today: Date, modules: PacingModule[] = pacingModules): number {
  const t = toIsoDate(today)
  if (modules.length === 0 || t > schoolYear.lastDay) return -1
  if (t < schoolYear.firstDay) return 0

  // Rule 3: inside a module's range; the most recently started one wins on shared days.
  let inside = -1
  modules.forEach((m, i) => {
    if (m.start <= t && t <= m.end && (inside < 0 || m.start >= modules[inside].start)) inside = i
  })
  if (inside >= 0) return inside

  // Rule 4: in a gap, the next module to start; after the last module ends, the last module.
  const upcoming = modules.findIndex((m) => m.start > t)
  return upcoming >= 0 ? upcoming : modules.length - 1
}

/** The module being taught on `today`. See the rules at the top of this file. */
export function getCurrentModule(today: Date): PacingModule | null {
  return pacingModules[currentIndex(today)] ?? null
}

/** The module after the current one, or null if the current one is the last (or the year is over). */
export function getNextModule(today: Date): PacingModule | null {
  const i = currentIndex(today)
  return i < 0 ? null : (pacingModules[i + 1] ?? null)
}

/** Where a TEKS code sits relative to class on `today`. */
export function getPacingStatus(code: string, today: Date): PacingStatus {
  const i = currentIndex(today)
  if (i < 0) {
    // The year is over: everything taught this year is done.
    return pacingModules.some((m) => m.teks.includes(code)) ? 'done' : 'later'
  }
  if (pacingModules[i].teks.includes(code)) return 'now'
  if (pacingModules[i + 1]?.teks.includes(code)) return 'next'
  if (pacingModules.slice(0, i).some((m) => m.teks.includes(code))) return 'done'
  return 'later'
}

/** The break `today` falls in, if any. */
export function getBreak(today: Date): SchoolBreak | null {
  const t = toIsoDate(today)
  return schoolYear.breaks.find((b) => b.start <= t && t <= b.end) ?? null
}

/** True before the first day of school. */
export function isBeforeSchoolYear(today: Date): boolean {
  return toIsoDate(today) < schoolYear.firstDay
}

/**
 * True when the current module ends within `days` calendar days (inclusive) and another module follows.
 * Drives the "wrapping up" hint on the Landing card.
 */
export function isModuleEndingSoon(today: Date, days = 4): boolean {
  const mod = getCurrentModule(today)
  if (!mod || !getNextModule(today) || isBeforeSchoolYear(today)) return false
  const t = toIsoDate(today)
  if (t > mod.end) return false
  return daysBetween(t, mod.end) <= days
}

/** Whole days from a to b ('YYYY-MM-DD'), computed in UTC so DST never shifts the count. */
function daysBetween(a: IsoDate, b: IsoDate): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5)
}

/** Parse an IsoDate into a local Date at midnight (for formatting). */
export function fromIsoDate(iso: IsoDate): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}
