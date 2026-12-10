/**
 * Core skills: the Grade 3 TEKS (19 TAC §111.5) that the Grade 4 standards build on.
 * Beck rebuilds these in the "Core Strength" station, and Warm-Up sets open with a few "stretch" reps
 * drawn from the core skills that power the standard he picked (see src/data/stretch.ts).
 *
 * `powers` lists the Grade 4 codes (src/data/teks-catalog.ts) that lean on the skill. Order the core list
 * roughly in the order a teacher would rebuild them; the Core Strength page re-sorts to put skills that
 * help with the class's current module first.
 *
 * Templates for these codes live in src/templates/core/ with `strand: CORE_STRAND_ID`.
 * Codes double as progress keys, so never rename one that has shipped.
 */
import type { TeksStandard } from './teks-catalog'

export const CORE_STRAND_ID = 0

export interface CoreSkill extends TeksStandard {
  /** Grade 4 codes this skill feeds. */
  powers: string[]
}

export const coreSkills: CoreSkill[] = [
  {
    code: '3.4F', title: 'Times tables',
    description: 'Know multiplication facts up to 10 × 10 and the division facts that go with them',
    powers: ['4.4B', '4.4C', '4.4D', '4.4E', '4.4F', '4.4H', '4.5B', '4.5D', '4.8B'],
  },
  {
    code: '3.4A', title: 'Add & subtract to 1,000',
    description: 'Add and subtract within 1,000, regrouping when you need to',
    powers: ['4.4A', '4.4G', '4.5A', '4.7C', '4.7E', '4.8C', '4.9B', '4.10B', '4.10D'],
  },
  {
    code: '3.2A', title: 'Place value',
    description: 'Build and break apart numbers up to 100,000, including expanded form',
    powers: ['4.2A', '4.2B', '4.4B'],
  },
  {
    code: '3.2D', title: 'Compare numbers',
    description: 'Compare and order whole numbers up to 100,000 with >, <, and =',
    powers: ['4.2C', '4.2F'],
  },
  {
    code: '3.4B', title: 'Round to 10 & 100',
    description: 'Round to the nearest 10 or 100 to estimate sums and differences',
    powers: ['4.2D', '4.4G'],
  },
  {
    code: '3.3A', title: 'Name the fraction',
    description: 'Name fractions with denominators 2, 3, 4, 6, and 8 from pictures, strips, and number lines',
    powers: ['4.3A', '4.3C', '4.3G', '4.2G', '4.2H', '4.7A'],
  },
  {
    code: '3.3D', title: 'Build with unit fractions',
    description: 'Build a fraction from unit fractions: 3/4 is 1/4 + 1/4 + 1/4',
    powers: ['4.3A', '4.3B', '4.3E'],
  },
  {
    code: '3.3F', title: 'Equal fractions',
    description: 'Find equivalent fractions with pictures and number lines',
    powers: ['4.3C', '4.3F'],
  },
  {
    code: '3.3H', title: 'Which fraction is bigger?',
    description: 'Compare two fractions with the same numerator or the same denominator',
    powers: ['4.3D', '4.3F'],
  },
  {
    code: '3.4G', title: '2-digit × 1-digit',
    description: 'Multiply a two-digit number by a one-digit number',
    powers: ['4.4C', '4.4D', '4.4H'],
  },
  {
    code: '3.4K', title: 'Times & divide stories',
    description: 'Solve one- and two-step multiplication and division problems within 100',
    powers: ['4.4E', '4.4H', '4.5A', '4.8C'],
  },
  {
    code: '3.4C', title: 'Count money',
    description: 'Find the value of a group of coins and bills',
    powers: ['4.2E', '4.8C', '4.10B', '4.10D'],
  },
  {
    code: '3.6C', title: 'Area',
    description: 'Find the area of a rectangle: rows times squares in each row',
    powers: ['4.4C', '4.5C', '4.5D'],
  },
  {
    code: '3.7B', title: 'Perimeter',
    description: 'Find the perimeter of a shape, or a missing side when you know the perimeter',
    powers: ['4.5C', '4.5D'],
  },
  {
    code: '3.7C', title: 'Time math',
    description: 'Add and subtract time in minutes',
    powers: ['4.8C'],
  },
  {
    code: '3.8B', title: 'Read graphs',
    description: 'Answer questions with frequency tables, dot plots, pictographs, and bar graphs',
    powers: ['4.9A', '4.9B'],
  },
  {
    code: '3.6A', title: 'Shape attributes',
    description: 'Sort shapes by sides, corners, and right angles',
    powers: ['4.6A', '4.6C', '4.6D'],
  },
]

const byCode = new Map(coreSkills.map((s) => [s.code, s]))

export function getCoreSkill(code: string): CoreSkill | undefined {
  return byCode.get(code)
}

export function isCoreCode(code: string): boolean {
  return byCode.has(code)
}

/** Core skills that feed a Grade 4 code, in catalog order. */
export function getCoreSkillsFor(code: string): CoreSkill[] {
  return coreSkills.filter((s) => s.powers.includes(code))
}
