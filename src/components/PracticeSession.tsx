import { useState, useCallback, useMemo, useRef, useEffect } from 'react'
import { useParams, Link, useSearchParams } from 'react-router-dom'
import ProblemDisplay from './ProblemDisplay'
import AnswerInput from './AnswerInput'
import ChoiceAnswer from './ChoiceAnswer'
import FeedbackBanner from './FeedbackBanner'
import DifficultySelector from './DifficultySelector'
import { getTemplatesForTeks, hasTemplates, hasLevel } from '../templates/registry'
import { checkAnswer } from '../templates/validator'
import { recordSession, recordReps, getProgress, getAccuracy } from '../store/progress'
import { saveSession, getSessions, type Mistake } from '../store/sessions'
import { newTrophies, type Trophy } from '../data/trophies'
import TrophyUnlocked from './TrophyUnlocked'
import { getStandardByCode, getStrandForCode } from '../data/teks-catalog'
import type { Difficulty, GeneratedProblem } from '../templates/types'
import { brand, pick } from '../config/brand'
import { getStrandStyle } from '../config/strand-styles'
import { scoreTextClass } from '../config/score-styles'
import BackLink from './BackLink'
import Mascot from './Mascot'
import { choiceLabel } from '../utils/choices'
import { parseDifficulty } from '../utils/difficulty'
import { CORE_STRAND_ID, isCoreCode } from '../data/core-skills'
import { planStretch } from '../data/stretch'
import { nextStep } from '../data/next-step'
import NextStepCard from './NextStepCard'

const TOTAL_PROBLEMS = 10

/** Core skills have Warm-Up and Workout levels only. */
const CORE_LEVELS: readonly Difficulty[] = ['easy', 'medium']

/** A generated problem plus the template that made it and the code it practices (a core skill on stretch reps). */
type SessionProblem = GeneratedProblem & { templateId: string; code: string; stretch: boolean }

/** A set of 10: a Warm-Up set on a Grade 4 standard opens with stretch reps from its core skills (src/data/stretch.ts). */
function generateProblems(teksCode: string, difficulty: Difficulty): SessionProblem[] {
  const templates = getTemplatesForTeks(teksCode, difficulty)
  if (templates.length === 0) return []
  // E2E build only: deal templates in registry order so a set's first N own reps cover all N templates
  // once (e2e/practice-all.spec.ts relies on it), and let specs about answer mechanics opt out of
  // stretch reps (noStretch in e2e/fixtures.ts). Values inside each template stay random.
  const testBuild = import.meta.env.MODE === 'test'
  const roundRobin = testBuild
  const noStretch = testBuild && localStorage.getItem('e2e-no-stretch') === '1'
  const stretch = noStretch ? [] : planStretch(teksCode, difficulty, {
    easyStats: getProgress(teksCode)?.byDifficulty.easy,
    accuracyOf: getAccuracy,
    hasEasy: (c) => hasLevel(c, 'easy'),
  })
  return Array.from({ length: TOTAL_PROBLEMS }, (_, i) => {
    const isStretch = i < stretch.length
    const code = isStretch ? stretch[i] : teksCode
    const pool = isStretch ? getTemplatesForTeks(code, 'easy') : templates
    const n = isStretch ? i : i - stretch.length
    const template = roundRobin ? pool[n % pool.length] : pool[Math.floor(Math.random() * pool.length)]
    return { ...template.generate(), templateId: template.id, code, stretch: isStretch }
  })
}

/**
 * Route wrapper: the set is keyed by TEKS code + difficulty, so changing either (URL edit, difficulty
 * buttons, a link to another standard) starts a fresh set instead of carrying over the rep count and score.
 * Difficulty lives in the URL (?d=) so a reload keeps it.
 */
export default function PracticeRoute() {
  const { teksCode = '' } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const difficulty = parseDifficulty(searchParams.get('d'))
  const changeDifficulty = useCallback(
    (d: Difficulty) => setSearchParams({ d }, { replace: true }),
    [setSearchParams],
  )
  return (
    <PracticeSession
      key={`${teksCode}|${difficulty}`}
      teksCode={teksCode}
      difficulty={difficulty}
      onDifficultyChange={changeDifficulty}
    />
  )
}

interface SessionProps {
  teksCode: string
  difficulty: Difficulty
  onDifficultyChange: (d: Difficulty) => void
}

function PracticeSession({ teksCode, difficulty, onDifficultyChange }: SessionProps) {
  const [sessionKey, setSessionKey] = useState(0) // bump to regenerate

  const problems = useMemo(
    () => generateProblems(teksCode, difficulty),
    // sessionKey is intentionally a dependency: bumping it regenerates the problem set
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [teksCode, difficulty, sessionKey]
  )

  const [currentIndex, setCurrentIndex] = useState(0)
  const [feedback, setFeedback] = useState<{
    correct: boolean
    userAnswer: string
  } | null>(null)
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)
  const [results, setResults] = useState<boolean[]>([])
  const [priorBest, setPriorBest] = useState(0)
  const [won, setWon] = useState<Trophy[]>([])
  const mistakesRef = useRef<Mistake[]>([])
  const repsRef = useRef<{ code: string; correct: boolean }[]>([])
  const [today] = useState(() => new Date())
  const hintsRef = useRef<boolean[]>([])
  const savedRef = useRef(false)

  const current = problems[currentIndex]

  // On a phone the Next button sits below a tall problem; bring the new rep's progress row and question back
  // into view instead of leaving the kid scrolled past the top of the next question.
  const repTopRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = repTopRef.current
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' })
  }, [currentIndex])

  const standard = getStandardByCode(teksCode)

  /** Record the finished set (progress, core reps, workout log) and return the trophies it won. */
  const saveSet = useCallback((): Trophy[] => {
    if (savedRef.current) return []
    savedRef.current = true
    // The standard's own stats count only its own reps; stretch reps count toward their core skills.
    const reps = repsRef.current
    const tally = new Map<string, { n: number; right: number }>()
    for (const r of reps) {
      const t = tally.get(r.code) ?? { n: 0, right: 0 }
      t.n++
      if (r.correct) t.right++
      tally.set(r.code, t)
    }
    const own = tally.get(teksCode) ?? { n: 0, right: 0 }
    recordSession(teksCode, difficulty, own.n, own.right, score)
    for (const [code, t] of tally) {
      if (code !== teksCode) recordReps(code, 'easy', t.n, t.right)
    }
    saveSession({
      reps,
      teksCode,
      difficulty,
      totalProblems: TOTAL_PROBLEMS,
      correct: score,
      mistakes: mistakesRef.current,
      hintsUsed: Array.from({ length: TOTAL_PROBLEMS }, (_, i) => !!hintsRef.current[i]),
    })
    return newTrophies(getSessions(), hasLevel)
  }, [teksCode, difficulty, score])

  const handleSubmit = useCallback(
    (answer: string) => {
      if (feedback || !current) return
      const correct = checkAnswer(answer, current.correctAnswer, current.answerFormat, current.acceptableAnswers)
      if (correct) {
        setScore((s) => s + 1)
      } else {
        mistakesRef.current.push({
          templateId: current.code,
          userAnswer: answer,
          correctAnswer: current.correctAnswer,
        })
      }
      repsRef.current.push({ code: current.code, correct })
      setResults((r) => [...r, correct])
      setFeedback({ correct, userAnswer: answer })
    },
    [current, feedback]
  )

  const handleHintShown = useCallback(() => {
    if (!feedback) hintsRef.current[currentIndex] = true
  }, [feedback, currentIndex])

  const handleNext = useCallback(() => {
    if (currentIndex + 1 >= TOTAL_PROBLEMS) {
      // Read the PR before this set is recorded so the scoreboard can celebrate a new one.
      setPriorBest(getProgress(teksCode)?.bestStreak ?? 0)
      setWon(saveSet())
      setFinished(true)
    } else {
      setCurrentIndex((i) => i + 1)
      setFeedback(null)
    }
  }, [currentIndex, teksCode, saveSet])

  const handleRestart = useCallback(() => {
    setCurrentIndex(0)
    setFeedback(null)
    setScore(0)
    setFinished(false)
    setWon([])
    setResults([])
    mistakesRef.current = []
    repsRef.current = []
    hintsRef.current = []
    savedRef.current = false
    setSessionKey((k) => k + 1)
  }, [])

  const isCore = isCoreCode(teksCode)
  const strand = getStrandForCode(teksCode)
  const backTo = isCore ? '/core' : strand ? `/strand/${strand.id}` : '/'
  const backLabel = isCore || strand ? brand.ui.backToStation : brand.ui.navHome
  const levels = isCore ? CORE_LEVELS : undefined
  const codeChip = (
    <span className={`font-sans font-bold text-sm rounded-lg px-2 py-1 tabular-nums ${isCore ? getStrandStyle(CORE_STRAND_ID).plate : strand ? getStrandStyle(strand.id).plate : 'bg-surface-muted text-ink'}`}>
      {isCore ? brand.core.chip : teksCode}
    </span>
  )

  if (!hasTemplates(teksCode)) {
    return (
      <div>
        <BackLink to={backTo}>{backLabel}</BackLink>
        <div className="text-center py-10">
          <Mascot className="w-32 mx-auto mb-4" />
          <h1 className="text-3xl mb-2">{brand.ui.teksLabel} {teksCode}</h1>
          <p className="text-ink-muted">{brand.ui.comingSoon}</p>
        </div>
      </div>
    )
  }

  if (problems.length === 0) {
    return (
      <div>
        <BackLink to={backTo}>{backLabel}</BackLink>
        <div className="text-center py-10 grid gap-5 justify-items-center">
          <p className="text-ink-muted">{brand.ui.noProblemsAtDifficulty}</p>
          <DifficultySelector value={difficulty} onChange={onDifficultyChange} levels={levels} />
        </div>
      </div>
    )
  }

  if (finished) {
    const msgs = brand.sessionComplete
    const msg = score === TOTAL_PROBLEMS ? pick(msgs.perfect)
      : score >= TOTAL_PROBLEMS * 0.8 ? pick(msgs.good)
      : score >= TOTAL_PROBLEMS * 0.6 ? pick(msgs.mid)
      : pick(msgs.rough)
    const pct = (score / TOTAL_PROBLEMS) * 100
    const newPr = score > 0 && score > priorBest
    const best = Math.max(score, priorBest)
    const step = nextStep({ code: teksCode, difficulty, score, total: TOTAL_PROBLEMS, today, hasLevel, accuracyOf: getAccuracy })

    return (
      <div>
        <BackLink to={backTo}>{backLabel}</BackLink>
        <div className="anim-pop-in relative mt-2 bg-surface-card rounded-3xl border-2 border-surface-muted px-5 pt-6 pb-7 text-center overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-2 bg-brand-accent" aria-hidden="true" />
          <Mascot motion="cheer" className="w-28 mx-auto" />
          <h1 className="text-3xl mt-1">{brand.ui.sessionCompleteTitle}</h1>
          <p className="text-ink-muted mt-1 flex items-center justify-center gap-2 flex-wrap">
            {codeChip}
            <span>{brand.difficultyLabels[difficulty]}</span>
          </p>
          {newPr && (
            <p className="mt-4">
              <span className="inline-block -rotate-3 rounded-xl bg-brand-accent text-brand-on-accent font-display text-2xl px-4 py-1 shadow-[0_3px_0_rgb(14_36_64/0.3)]">
                {brand.ui.newPr}
              </span>
            </p>
          )}
          <p className={`mt-3 font-display text-7xl sm:text-8xl leading-none tabular-nums ${scoreTextClass(pct)}`}>
            {score}/{TOTAL_PROBLEMS}
          </p>
          <p className="text-xl font-bold mt-4 text-balance">{msg}</p>
          {!newPr && best > 0 && <p className="text-ink-muted mt-1">{brand.ui.prLabel(best, TOTAL_PROBLEMS)}</p>}
          {won.length > 0 && <TrophyUnlocked trophies={won} />}
          {step && <NextStepCard step={step} teksCode={teksCode} />}
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={handleRestart}
              autoFocus
              className="btn-chunky min-h-12 px-6 rounded-2xl bg-brand-primary text-brand-on-primary font-bold text-lg hover:bg-brand-primary-hover"
            >
              {brand.ui.restartLabel}
            </button>
            <Link
              to={backTo}
              className="min-h-12 px-6 rounded-2xl border-2 border-surface-muted font-bold text-lg inline-flex items-center justify-center hover:border-ink/30"
            >
              {backLabel}
            </Link>
          </div>
          <Link
            to={`/print/${teksCode}?d=${difficulty}`}
            className="mt-4 inline-flex items-center min-h-11 px-2 text-brand-primary font-bold underline underline-offset-4"
          >
            {brand.ui.printWorksheetLabel}
          </Link>
        </div>
      </div>
    )
  }

  const answered = results.length
  const streak = (() => {
    let n = 0
    for (let i = results.length - 1; i >= 0 && results[i]; i--) n++
    return n
  })()

  // E2E-only hook (e2e/fixtures.ts reads it to answer correctly). MODE is replaced at build time, so the
  // production bundle folds this to `undefined` and ships no answer data in the DOM.
  const testHook = import.meta.env.MODE === 'test'
    ? {
        'data-test-answer': current.correctAnswer,
        'data-test-format': current.answerFormat,
        'data-test-template': current.templateId,
      }
    : undefined

  return (
    <div {...testHook}>
      <BackLink to={backTo}>{backLabel}</BackLink>
      <div className="mt-1 mb-4 grid gap-3 sm:flex sm:items-start sm:justify-between">
        <h1 className="text-2xl sm:text-3xl leading-tight flex items-center gap-2.5">
          {codeChip}
          <span>{standard?.title ?? `${brand.ui.teksLabel} ${teksCode}`}</span>
        </h1>
        <DifficultySelector value={difficulty} onChange={onDifficultyChange} levels={levels} />
      </div>

      <div ref={repTopRef} className="mb-3 scroll-mt-3">
        <div className="flex items-center justify-between gap-2 mb-2 min-h-8">
          <p className="font-bold flex items-center gap-2" aria-live="polite">
            <span>{brand.ui.repProgress(currentIndex + 1, TOTAL_PROBLEMS)}</span>
            {current.stretch && (
              <span className={`rounded-full px-2.5 py-0.5 text-sm ${getStrandStyle(CORE_STRAND_ID).plate}`}>
                <span aria-hidden="true">{brand.core.stretchChip}</span>
                <span className="sr-only">{brand.core.stretchChipLabel}</span>
              </span>
            )}
          </p>
          {streak >= 3 && (
            <span key={streak} className="anim-pop-in text-sm font-bold rounded-full bg-brand-accent text-brand-on-accent px-3 py-1">
              {brand.ui.onFire(streak)}
            </span>
          )}
        </div>
        <ol className="grid grid-cols-10 gap-1.5" aria-hidden="true">
          {Array.from({ length: TOTAL_PROBLEMS }, (_, i) => {
            const r = results[i]
            const cls = r === true ? 'bg-correct'
              : r === false ? 'bg-wrong'
              : i === currentIndex ? 'bg-brand-accent ring-2 ring-ink/70 ring-offset-1 ring-offset-surface'
              : 'bg-surface-muted'
            return <li key={i} className={`h-3 rounded-full ${cls} ${feedback && i === answered - 1 ? 'anim-rep-pop' : ''}`} />
          })}
        </ol>
      </div>

      <ProblemDisplay
        key={`problem-${currentIndex}`}
        questionText={current.questionText}
        questionLatex={current.questionLatex}
        figureSvg={current.figureSvg}
        hint={current.hint}
        onHintShown={handleHintShown}
      />

      {current.choices ? (
        <ChoiceAnswer
          key={`choices-${currentIndex}`}
          choices={current.choices}
          onSubmit={handleSubmit}
          result={feedback ? { correctAnswer: current.correctAnswer, userAnswer: feedback.userAnswer } : undefined}
        />
      ) : (
        !feedback && <AnswerInput key={`input-${currentIndex}`} onSubmit={handleSubmit} answerFormat={current.answerFormat} />
      )}

      {feedback && (
        <FeedbackBanner
          key={`feedback-${currentIndex}`}
          correct={feedback.correct}
          correctAnswer={choiceLabel(current.choices, current.correctAnswer)}
          userAnswer={choiceLabel(current.choices, feedback.userAnswer)}
          onNext={handleNext}
          isLast={currentIndex + 1 >= TOTAL_PROBLEMS}
          checkWork={current.checkWork}
          checkWorkLatex={current.checkWorkLatex}
        />
      )}
    </div>
  )
}
