import { getCoreSkill } from './core-skills'

export interface TeksStandard {
  code: string
  title: string
  description: string
  /** Readiness standard: the most heavily tested on STAAR (docs/curriculum.md). */
  readiness?: boolean
}

export interface TeksStrand {
  id: number
  name: string
  /** Knowledge-and-skills statements in this strand, e.g. ['4.2', '4.3', '4.4']. */
  teks: string[]
  /** Student expectations, e.g. { code: '4.2A', ... }. Colors come from src/config/strand-styles.ts. */
  standards: TeksStandard[]
}

// Grade 4 TEKS student expectations (19 TAC §111.6). 4.1 process standards are not listed (not assessed alone).
export const strands: TeksStrand[] = [
  {
    id: 1,
    name: 'Number & Operations',
    teks: ['4.2', '4.3', '4.4'],
    standards: [
      { code: '4.2A', title: 'Place value ×10 and ÷10', description: 'Each place is 10 times the place to its right and 1/10 of the place to its left' },
      { code: '4.2B', title: 'Expanded notation', description: 'Write whole numbers to 1,000,000,000 and decimals to hundredths in expanded form and standard form', readiness: true },
      { code: '4.2C', title: 'Compare big numbers', description: 'Compare and order whole numbers to 1,000,000,000 using >, <, or =' },
      { code: '4.2D', title: 'Rounding', description: 'Round whole numbers to a given place through the hundred thousands' },
      { code: '4.2E', title: 'Decimals & money', description: 'Represent tenths and hundredths with models and money' },
      { code: '4.2F', title: 'Compare decimals', description: 'Compare and order decimals to the hundredths' },
      { code: '4.2G', title: 'Decimals ↔ fractions', description: 'Relate decimals to fractions that name tenths and hundredths', readiness: true },
      { code: '4.2H', title: 'Decimals on a number line', description: 'Name the decimal for a point on a number line' },
      { code: '4.3A', title: 'Unit fractions', description: 'Write a/b as a sum of 1/b fractions, including when a > b' },
      { code: '4.3B', title: 'Decompose fractions', description: 'Break a fraction into a sum of fractions with the same denominator in more than one way' },
      { code: '4.3C', title: 'Equivalent fractions', description: 'Decide if two fractions are equivalent' },
      { code: '4.3D', title: 'Compare fractions', description: 'Compare fractions with different numerators and denominators using >, =, or <', readiness: true },
      { code: '4.3E', title: 'Add & subtract fractions', description: 'Add and subtract fractions with like denominators', readiness: true },
      { code: '4.3F', title: 'Benchmark fractions', description: 'Check if fraction sums and differences make sense using 0, 1/4, 1/2, 3/4, and 1' },
      { code: '4.3G', title: 'Fractions on a number line', description: 'Show fractions and decimals as distances from zero on a number line' },
      { code: '4.4A', title: 'Add & subtract', description: 'Add and subtract whole numbers and decimals to hundredths with the standard algorithm', readiness: true },
      { code: '4.4B', title: 'Multiply by 10 & 100', description: 'Find products of a number and 10 or 100' },
      { code: '4.4C', title: 'Area models & arrays', description: 'Represent 2-digit × 2-digit products with arrays, area models, or equations; perfect squares to 15 × 15' },
      { code: '4.4D', title: 'Multiply', description: 'Multiply up to 4-digit × 1-digit and 2-digit × 2-digit' },
      { code: '4.4E', title: 'Model division', description: 'Represent division of up to 4-digit by 1-digit numbers with arrays, area models, or equations' },
      { code: '4.4F', title: 'Divide', description: 'Divide up to a 4-digit dividend by a 1-digit divisor' },
      { code: '4.4G', title: 'Estimate', description: 'Round to 10, 100, or 1,000 or use compatible numbers to estimate' },
      { code: '4.4H', title: 'Multiply & divide word problems', description: 'One- and two-step multiplication and division problems, including remainders', readiness: true },
    ],
  },
  {
    id: 2,
    name: 'Algebraic Reasoning',
    teks: ['4.5'],
    standards: [
      { code: '4.5A', title: 'Strip diagrams & equations', description: 'Represent multi-step problems with strip diagrams and equations with a letter for the unknown', readiness: true },
      { code: '4.5B', title: 'Input-output tables', description: 'Find and use the rule in an input-output table or number pattern', readiness: true },
      { code: '4.5C', title: 'Perimeter & area formulas', description: 'Use models to find formulas for perimeter (2l + 2w, 4s) and area (l × w)' },
      { code: '4.5D', title: 'Perimeter & area problems', description: 'Solve perimeter and area problems for rectangles with whole-number sides', readiness: true },
    ],
  },
  {
    id: 3,
    name: 'Geometry & Measurement',
    teks: ['4.6', '4.7', '4.8'],
    standards: [
      { code: '4.6A', title: 'Lines, rays & angles', description: 'Identify points, lines, segments, rays, angles, and parallel and perpendicular lines' },
      { code: '4.6B', title: 'Lines of symmetry', description: 'Identify lines of symmetry in 2-D figures' },
      { code: '4.6C', title: 'Classify triangles', description: 'Use right angles to identify acute, right, and obtuse triangles' },
      { code: '4.6D', title: 'Classify shapes', description: 'Classify 2-D figures by parallel or perpendicular sides and angle sizes', readiness: true },
      { code: '4.7A', title: 'Angles & circles', description: 'An angle measure is the part of a circle cut out by its rays' },
      { code: '4.7B', title: 'What is a degree?', description: '1 degree is 1/360 of a circle' },
      { code: '4.7C', title: 'Measure angles', description: 'Measure angles to the nearest degree with a protractor', readiness: true },
      { code: '4.7D', title: 'Angle sizes', description: 'Identify and draw an angle with a given measure' },
      { code: '4.7E', title: 'Missing angles', description: 'Find an unknown angle when two angles sit side by side' },
      { code: '4.8A', title: 'Unit sizes', description: 'Know which customary and metric units are bigger or smaller' },
      { code: '4.8B', title: 'Convert units', description: 'Convert within the customary or metric system using a table' },
      { code: '4.8C', title: 'Measurement word problems', description: 'Solve problems with length, time intervals, liquid volume, mass, and money', readiness: true },
    ],
  },
  {
    id: 4,
    name: 'Data Analysis',
    teks: ['4.9'],
    standards: [
      { code: '4.9A', title: 'Make data displays', description: 'Represent data in frequency tables, dot plots, and stem-and-leaf plots', readiness: true },
      { code: '4.9B', title: 'Read data displays', description: 'Solve one- and two-step problems using frequency tables, dot plots, and stem-and-leaf plots' },
    ],
  },
  {
    id: 5,
    name: 'Personal Financial Literacy',
    teks: ['4.10'],
    standards: [
      { code: '4.10A', title: 'Fixed vs variable expenses', description: 'Tell fixed expenses from variable expenses' },
      { code: '4.10B', title: 'Profit', description: 'Calculate profit (income minus costs)' },
      { code: '4.10C', title: 'Saving options', description: 'Compare advantages and disadvantages of ways to save' },
      { code: '4.10D', title: 'Spend, save, share', description: 'Split an allowance among spending, saving, and sharing' },
      { code: '4.10E', title: 'Banks & credit unions', description: 'What financial institutions do: keep money safe, lend, and borrow' },
    ],
  },
]

export function getStrand(id: number): TeksStrand | undefined {
  return strands.find((s) => s.id === id)
}

/** A Grade 4 standard, or a core skill (Grade 3 foundation, src/data/core-skills.ts) when the code is one. */
export function getStandardByCode(code: string): TeksStandard | undefined {
  for (const s of strands) {
    const found = s.standards.find((st) => st.code === code)
    if (found) return found
  }
  return getCoreSkill(code)
}

export function getStrandForCode(code: string): TeksStrand | undefined {
  return strands.find((s) => s.standards.some((st) => st.code === code))
}
