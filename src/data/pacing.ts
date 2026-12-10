/**
 * Leander ISD 2026–27 pacing for Grade 4 math (Bridges in Mathematics, per the district Year at a Glance).
 * Source and caveats: docs/curriculum.md (keep the two in sync). Dates are estimates: LISD publishes the
 * unit order by nine weeks but no dates, and a teacher may move on a few days early or late.
 *
 * Every function here is pure and takes `today`; nothing reads the clock.
 * Dates are compared as local calendar days ('YYYY-MM-DD'), so time of day and time zone never matter.
 *
 * Which module is "current" (getCurrentModule):
 *   1. Before the first day of school: the first module.
 *   2. After the last day of school: null.
 *   3. If today falls inside one or more modules' date ranges, the one that started most recently.
 *      If neighboring modules share a day at their edges, the NEW module wins on that day, because that is
 *      when new material shows up in class. A break inside a module (fall break, inside Unit 4) keeps that
 *      module current: it resumes next.
 *   4. Otherwise today is in a gap (a weekend between units, winter break between Units 4 and 5, spring
 *      break between Units 6 and 7): the next module to start. If no module starts later, the last module
 *      stays current.
 *
 * Status of one standard (getPacingStatus), first match wins:
 *   'now'   it is in the current module
 *   'next'  it is in the module after the current one
 *   'done'  it was in an earlier module (or the year is over)
 *   'later' everything else
 * Standards repeat across modules (4.5A is in most units), which is why the order above matters.
 */

/** A local calendar day, 'YYYY-MM-DD'. */
export type IsoDate = string

export interface PacingModule {
  /** Bridges unit number, 1–8. (The app calls each a "module"; the kid-facing label is "Unit N".) */
  id: number
  /** Official unit title. */
  title: string
  /** What Beck would call it. */
  kidTitle: string
  start: IsoDate
  end: IsoDate
  /** TEKS student-expectation codes, expanded (e.g. '4.6A', '4.6B', ...). */
  teks: string[]
}

export type BreakId = 'fall' | 'winter' | 'spring'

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
  firstDay: '2026-08-12',
  lastDay: '2027-05-27',
  breaks: [
    { id: 'fall', start: '2026-11-23', end: '2026-11-27' },
    // Dec 21 – Jan 1 off; Jan 4 is a staff day. School resumes Tue Jan 5.
    { id: 'winter', start: '2026-12-21', end: '2027-01-04' },
    { id: 'spring', start: '2027-03-15', end: '2027-03-19' },
  ],
}

// LISD places two units in each nine weeks and gives no dates. Each nine weeks is split in half by school
// days, with semester 1 ending at winter break and the 3rd nine weeks ending before spring break.
// Personal Financial Literacy (4.10A–E) floats ("1st, 2nd or 3rd nine weeks"), so it is in no unit.
export const pacingModules: PacingModule[] = [
  {
    id: 1,
    title: 'Multiplicative Thinking',
    kidTitle: 'Times Thinking',
    start: '2026-08-12',
    end: '2026-09-10',
    teks: teks('4.4D', '4.4F', '4.4H', '4.5A–B', '4.8A–C'),
  },
  {
    id: 2,
    title: 'Multi-Digit Multiplication & Early Division',
    kidTitle: 'Multiply & Divide',
    start: '2026-09-11',
    end: '2026-10-14',
    teks: teks('4.2A–B', '4.4B–F', '4.4H', '4.5A–D', '4.8A'),
  },
  {
    id: 3,
    title: 'Fractions & Decimals',
    kidTitle: 'Fractions & Decimals',
    start: '2026-10-15',
    end: '2026-11-13',
    teks: teks('4.2A–B', '4.2E–H', '4.3A–G'),
  },
  {
    id: 4,
    title: 'Addition, Subtraction & Measurement',
    kidTitle: 'Add, Subtract & Measure',
    start: '2026-11-16',
    end: '2026-12-18',
    teks: teks('4.2A–D', '4.4A', '4.4G', '4.5A–B', '4.8A–C', '4.9A–B'),
  },
  {
    id: 5,
    title: 'Geometry & Measurement',
    kidTitle: 'Angles & Shapes',
    start: '2027-01-05',
    end: '2027-02-05',
    teks: teks('4.4C–D', '4.5A', '4.5C–D', '4.6A–D', '4.7A–E', '4.8C'),
  },
  {
    id: 6,
    title: 'Multiplication & Division, Data & Fractions',
    kidTitle: 'Divide, Data & Fractions',
    start: '2027-02-08',
    end: '2027-03-12',
    teks: teks('4.2E', '4.2G', '4.3A', '4.3C', '4.3E', '4.4A–H', '4.5A–B', '4.5D', '4.8A', '4.8C', '4.9A–B'),
  },
  {
    id: 7,
    title: 'Reviewing & Extending Fractions, Decimals & Multi-Digit Multiplication',
    kidTitle: 'Review & Level Up',
    start: '2027-03-22',
    end: '2027-04-23',
    teks: teks('4.2B', '4.2E–H', '4.3C–D', '4.3G', '4.4C–D', '4.4G–H', '4.5A'),
  },
  {
    id: 8,
    title: 'Playground Design',
    kidTitle: 'Playground Design',
    start: '2027-04-27',
    end: '2027-05-27',
    teks: teks('4.4A', '4.5C–D', '4.6C', '4.7A', '4.7C–D', '4.8A–C', '4.9A–B'),
  },
]

/** `today` as a local 'YYYY-MM-DD'. */
export function toIsoDate(today: Date): IsoDate {
  const y = today.getFullYear()
  const m = String(today.getMonth() + 1).padStart(2, '0')
  const d = String(today.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Index of the current module in `modules` (-1 after the year). Exported so tests can check the rules on made-up calendars. */
export function currentModuleIndex(today: Date, modules: PacingModule[] = pacingModules): number {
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
  return pacingModules[currentModuleIndex(today)] ?? null
}

/** The module after the current one, or null if the current one is the last (or the year is over). */
export function getNextModule(today: Date): PacingModule | null {
  const i = currentModuleIndex(today)
  return i < 0 ? null : (pacingModules[i + 1] ?? null)
}

/** Where a TEKS code sits relative to class on `today`. */
export function getPacingStatus(code: string, today: Date): PacingStatus {
  const i = currentModuleIndex(today)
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
