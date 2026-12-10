import { describe, it, expect } from 'vitest'
import { areaModel, dotArray, ioTable, rectangleFigure, stripDiagram, stripDiagramChoices } from '../utils/svg-computation'
import { allDistinct, fmtExact, fmtHundredths, fmtMoney, mcProblem, placesNeeded } from '../utils/computation-helpers'
import { checkAnswer } from '../templates/validator'
import { assertValidFigureSvg } from './helpers/xml'

const count = (s: string, re: RegExp) => (s.match(re) ?? []).length

describe('areaModel', () => {
  it('draws one section per row x column with labels', () => {
    const s = areaModel({ colLabels: ['20', '3'], rowLabels: ['10', '4'], cells: [['200', '30'], ['80', '?']] })
    assertValidFigureSvg(s)
    expect(count(s, /<rect /g)).toBe(4)
    for (const t of ['>20<', '>3<', '>10<', '>4<', '>200<', '>?<']) expect(s).toContain(t)
  })

  it('handles a 1-row division model with 4 sections and big numbers', () => {
    const s = areaModel({ colLabels: ['?', '?', '?', '?'], rowLabels: ['6'], cells: [['6,000', '1,200', '180', '24']], colWeights: [1000, 200, 30, 4] })
    assertValidFigureSvg(s)
    expect(count(s, /<rect /g)).toBe(4)
  })

  it('keeps the default aria-label free of numbers', () => {
    const s = areaModel({ colLabels: ['40', '7'], rowLabels: ['30', '6'] })
    expect(s).toContain('aria-label="Area model with 2 rows and 2 columns"')
  })

  it('rejects bad shapes', () => {
    expect(() => areaModel({ colLabels: [], rowLabels: ['1'] })).toThrow(RangeError)
    expect(() => areaModel({ colLabels: ['1', '2', '3', '4', '5'], rowLabels: ['1'] })).toThrow(RangeError)
    expect(() => areaModel({ colLabels: ['1'], rowLabels: ['1'], cells: [['1', '2']] })).toThrow(RangeError)
  })
})

describe('dotArray', () => {
  it('draws rows x cols dots and fits 360 wide', () => {
    const s = dotArray({ rows: 15, cols: 15, groupBy: 10 })
    assertValidFigureSvg(s)
    expect(count(s, /<circle /g)).toBe(225)
    const xs = [...s.matchAll(/cx="([\d.]+)"/g)].map((m) => Number(m[1]))
    expect(Math.min(...xs)).toBeGreaterThan(0)
    expect(Math.max(...xs)).toBeLessThan(360)
  })

  it('rejects out-of-range sizes', () => {
    expect(() => dotArray({ rows: 0, cols: 3 })).toThrow(RangeError)
    expect(() => dotArray({ rows: 3, cols: 16 })).toThrow(RangeError)
  })
})

describe('stripDiagram', () => {
  it('draws segments and a top total', () => {
    const s = stripDiagram({ bars: [{ segments: [{ label: '38' }, { label: 'n' }] }], topTotal: '95' })
    assertValidFigureSvg(s)
    expect(count(s, /<rect /g)).toBe(2)
    expect(s).toContain('>95<')
    expect(s).toContain('>n<')
  })

  it('draws named comparison bars with a side total', () => {
    const s = stripDiagram({
      bars: [
        { name: 'Leo', segments: [{ label: '14' }] },
        { name: 'Mia', segments: [{ label: '14' }, { label: '14' }, { label: '14' }] },
      ],
      sideTotal: 't',
    })
    assertValidFigureSvg(s)
    expect(count(s, /<rect /g)).toBe(4)
    expect(s).toContain('>Leo<')
    expect(s).toContain('>t<')
  })

  it('stacks labeled choices', () => {
    const one = { bars: [{ segments: [{ label: 'b' }, { label: 'b' }] }], topTotal: '20' }
    const s = stripDiagramChoices([one, one, one, one])
    assertValidFigureSvg(s)
    for (const l of ['>A<', '>B<', '>C<', '>D<']) expect(s).toContain(l)
    expect(() => stripDiagramChoices([one])).toThrow(RangeError)
  })

  it('rejects empty bars', () => {
    expect(() => stripDiagram({ bars: [] })).toThrow(RangeError)
    expect(() => stripDiagram({ bars: [{ segments: [] }] })).toThrow(RangeError)
  })
})

describe('ioTable', () => {
  it('draws header cells plus one cell per value', () => {
    const s = ioTable({ headers: ['Position', 'Value'], inputs: ['1', '2', '3', '4'], outputs: ['4', '8', '12', '?'] })
    assertValidFigureSvg(s)
    expect(count(s, /<rect /g)).toBe(10)
    expect(s).toContain('>Position<')
    expect(s).toContain('>?<')
  })

  it('rejects mismatched rows', () => {
    expect(() => ioTable({ headers: ['In', 'Out'], inputs: ['1', '2'], outputs: ['3'] })).toThrow(RangeError)
  })
})

describe('rectangleFigure', () => {
  it('draws unit squares on a grid', () => {
    const s = rectangleFigure({ length: 6, width: 4, grid: true })
    assertValidFigureSvg(s)
    expect(count(s, /<line /g)).toBe(5 + 3)
  })

  it('shows side labels and a note', () => {
    const s = rectangleFigure({ length: 10, width: 6, lengthLabel: '?', widthLabel: '6 ft', note: 'Perimeter = 32 ft' })
    assertValidFigureSvg(s)
    expect(s).toContain('>6 ft<')
    expect(s).toContain('>Perimeter = 32 ft<')
  })

  it('rejects bad sides', () => {
    expect(() => rectangleFigure({ length: 0, width: 3 })).toThrow(RangeError)
    expect(() => rectangleFigure({ length: 20, width: 3, grid: true })).toThrow(RangeError)
  })
})

describe('computation helpers', () => {
  it('formats hundredths', () => {
    expect(fmtHundredths(347)).toBe('3.47')
    expect(fmtHundredths(1250, 1)).toBe('12.5')
    expect(fmtExact(350)).toBe('3.5')
    expect(fmtExact(300)).toBe('3')
    expect(fmtMoney(123456)).toBe('$1,234.56')
    expect(placesNeeded(305)).toBe(2)
  })

  it('allDistinct ignores spacing and case', () => {
    expect(allDistinct(['n + 4', 'n+4'])).toBe(false)
    expect(allDistinct([1, 2, '3'])).toBe(true)
  })

  it('mcProblem puts shuffled options in choices with the text as the answer', () => {
    const p = mcProblem('Pick one', '3,000', ['300', '30,000', '2,400'], { hint: 'h', checkWork: 'c', alsoAccept: ['3000', '300'] })
    expect(p.answerFormat).toBe('multiple-choice')
    expect(p.correctAnswer).toBe('3,000')
    expect([...p.choices!].sort()).toEqual(['2,400', '3,000', '30,000', '300'])
    expect(p.questionText).toBe('Pick one')
    // a typed form that equals a distractor is never accepted
    expect(p.acceptableAnswers).toEqual(['3000'])
    expect(checkAnswer('3,000', p.correctAnswer, p.answerFormat, p.acceptableAnswers)).toBe(true)
    expect(checkAnswer('3000', p.correctAnswer, p.answerFormat, p.acceptableAnswers)).toBe(true)
    expect(checkAnswer('300', p.correctAnswer, p.answerFormat, p.acceptableAnswers)).toBe(false)
  })

  it('mcProblem refuses duplicate options', () => {
    expect(() => mcProblem('q', '4 × 4', ['4×4', '8'], { hint: '', checkWork: '' })).toThrow(RangeError)
  })
})
