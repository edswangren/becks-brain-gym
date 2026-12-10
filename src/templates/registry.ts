import type { ProblemTemplate, Difficulty } from './types'
import { teks42Templates } from './strand-1/teks-4.2'
import { teks43Templates } from './strand-1/teks-4.3'
import { teks44Templates } from './strand-1/teks-4.4'
import { teks45Templates } from './strand-2/teks-4.5'
import { teks46Templates } from './strand-3/teks-4.6'
import { teks47Templates } from './strand-3/teks-4.7'
import { teks48Templates } from './strand-3/teks-4.8'
import { teks49Templates } from './strand-4/teks-4.9'
import { teks410Templates } from './strand-5/teks-4.10'
import { coreNumberTemplates } from './core/number'
import { coreMultiplyTemplates } from './core/multiply'
import { coreFractionTemplates } from './core/fractions'
import { coreMeasureDataTemplates } from './core/measure-data'

// All Grade 4 template files are wired here. Content agents fill the arrays; this file should not need edits.
const allTemplates: ProblemTemplate[] = [
  ...teks42Templates,
  ...teks43Templates,
  ...teks44Templates,
  ...teks45Templates,
  ...teks46Templates,
  ...teks47Templates,
  ...teks48Templates,
  ...teks49Templates,
  ...teks410Templates,
  // Core skills (Grade 3 foundations, src/data/core-skills.ts)
  ...coreNumberTemplates,
  ...coreMultiplyTemplates,
  ...coreFractionTemplates,
  ...coreMeasureDataTemplates,
]

const byTeks = new Map<string, ProblemTemplate[]>()
for (const t of allTemplates) {
  const existing = byTeks.get(t.teksCode) ?? []
  existing.push(t)
  byTeks.set(t.teksCode, existing)
}

export function getTemplatesForTeks(teksCode: string, difficulty?: Difficulty): ProblemTemplate[] {
  const templates = byTeks.get(teksCode) ?? []
  if (difficulty) return templates.filter((t) => t.difficulty === difficulty)
  return templates
}

export function hasTemplates(teksCode: string): boolean {
  return (byTeks.get(teksCode)?.length ?? 0) > 0
}

export function getAllTeksCodes(): string[] {
  return [...byTeks.keys()]
}

export function getAllTemplates(): ProblemTemplate[] {
  return allTemplates
}

/** True if a code has templates at this level (core skills have no Beast Mode, some Grade 4 codes lack one). */
export function hasLevel(teksCode: string, difficulty: Difficulty): boolean {
  return getTemplatesForTeks(teksCode, difficulty).length > 0
}
