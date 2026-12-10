import { useParams, useSearchParams } from 'react-router-dom'
import { useMemo } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { getTemplatesForTeks, hasTemplates } from '../templates/registry'
import { getStandardByCode } from '../data/teks-catalog'
import type { Difficulty } from '../templates/types'
import { brand } from '../config/brand'
import ProblemFigure from './ProblemFigure'
import BackLink from './BackLink'
import { choiceLabel, choiceLetter, isLetterOnly } from '../utils/choices'
import { parseDifficulty } from '../utils/difficulty'

const DEFAULT_COUNT = 20
const MAX_COUNT = 50

/** `?n=` problem count: a whole number from 1 to MAX_COUNT, else the default. */
function worksheetCount(value: string | null): number {
  const n = Number(value)
  return Number.isInteger(n) && n >= 1 ? Math.min(n, MAX_COUNT) : DEFAULT_COUNT
}

function generateWorksheet(teksCode: string, difficulty: Difficulty, count: number) {
  const templates = getTemplatesForTeks(teksCode, difficulty)
  if (templates.length === 0) return []
  return Array.from({ length: count }, (_, i) => {
    const t = templates[Math.floor(Math.random() * templates.length)]
    return { ...t.generate(), num: i + 1 }
  })
}

export default function PrintWorksheet() {
  const { teksCode = '' } = useParams()
  const [searchParams] = useSearchParams()
  const difficulty = parseDifficulty(searchParams.get('d'))
  const count = worksheetCount(searchParams.get('n'))
  const standard = getStandardByCode(teksCode)

  const problems = useMemo(() => generateWorksheet(teksCode, difficulty, count), [teksCode, difficulty, count])

  if (!hasTemplates(teksCode)) {
    return <p className="text-center py-12 text-ink-muted">{brand.ui.printNotAvailable(teksCode)}</p>
  }

  return (
    <div>
      <div className="no-print mb-4 flex gap-4 items-center">
        <BackLink to={`/practice/${teksCode}?d=${difficulty}`}>{brand.ui.backToPractice}</BackLink>
        <button
          type="button"
          onClick={() => window.print()}
          className="btn-chunky ml-auto min-h-11 px-5 rounded-xl bg-brand-primary text-brand-on-primary font-bold hover:bg-brand-primary-hover"
        >
          {brand.ui.printLabel}
        </button>
      </div>

      {/* Worksheet — white bg for print */}
      <div className="bg-white text-black p-5 sm:p-8 rounded-xl print:rounded-none print:p-0">
        <div className="text-center mb-6">
          <h1 className="text-2xl">{brand.ui.teksLabel} {teksCode}: {standard?.title ?? ''}</h1>
          <p className="text-sm text-gray-600">{brand.siteName}, {brand.difficultyLabels[difficulty]}, {brand.ui.printProblems(count)}</p>
          <div className="mt-2 flex justify-between text-sm">
            <span>{brand.ui.printName} _________________________</span>
            <span>{brand.ui.printDate} _____________</span>
          </div>
        </div>

        <div className="space-y-6">
          {problems.map((p) => {
            const html = p.questionLatex
              ? katex.renderToString(p.questionLatex, { throwOnError: false, displayMode: false })
              : null
            return (
              <div key={p.num} className="border-b border-gray-200 pb-4 break-inside-avoid">
                <div className="flex gap-3">
                  <span className="font-bold text-gray-600 w-8 shrink-0">{p.num}.</span>
                  {html ? (
                    <span dangerouslySetInnerHTML={{ __html: html }} />
                  ) : (
                    <span>{p.questionText}</span>
                  )}
                </div>
                <ProblemFigure svg={p.figureSvg} className="text-black" />
                {p.choices ? (
                  <ol
                    className={`mt-2 ml-11 grid gap-x-6 gap-y-1 ${
                      p.choices.every((c, i) => c.length <= 3 || isLetterOnly(c, i)) ? 'grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))]'
                        : p.choices.every((c) => c.length <= 24) ? 'sm:grid-cols-2 print:grid-cols-2' : ''
                    }`}
                  >
                    {p.choices.map((c, i) => (
                      <li key={i} className="flex gap-2 items-baseline">
                        <span className="inline-grid place-items-center w-6 h-6 shrink-0 rounded-full border border-gray-500 text-sm font-bold">{choiceLetter(i)}</span>
                        {!isLetterOnly(c, i) && <span>{c}</span>}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <div className="h-16" />
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Answer Key */}
      <div className="mt-8 print:break-before-page bg-white text-black p-5 sm:p-8 rounded-xl print:rounded-none print:p-0">
        <h2 className="text-lg font-bold mb-4 text-center">{brand.ui.answerKeyTitle}</h2>
        <div className="grid grid-cols-2 gap-2 text-sm">
          {problems.map((p) => (
            <div key={p.num} className="flex gap-2">
              <span className="font-bold text-gray-600 w-8">{p.num}.</span>
              <span className={p.choices ? '' : 'font-mono'}>{choiceLabel(p.choices, p.correctAnswer)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
