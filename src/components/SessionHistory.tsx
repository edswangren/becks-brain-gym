import { Link } from 'react-router-dom'
import { getSessions } from '../store/sessions'
import { getStrandForCode, getStandardByCode } from '../data/teks-catalog'
import { CORE_STRAND_ID, isCoreCode } from '../data/core-skills'
import { brand } from '../config/brand'
import { getStrandStyle } from '../config/strand-styles'
import { scoreTextClass } from '../config/score-styles'
import Mascot from './Mascot'

export default function SessionHistory() {
  const sessions = getSessions().slice().reverse()
  const cols = brand.ui.historyCols

  return (
    <div>
      <h1 className="text-4xl mb-5">{brand.ui.historyTitle}</h1>

      {sessions.length === 0 ? (
        <div className="text-center py-10">
          <Mascot className="w-32 mx-auto mb-4" />
          <p className="text-ink-muted text-lg mb-4">{brand.ui.historyEmpty}</p>
          <Link
            to="/"
            className="btn-chunky inline-flex items-center min-h-12 px-6 rounded-2xl bg-brand-primary text-brand-on-primary font-bold text-lg hover:bg-brand-primary-hover"
          >
            {brand.ui.historyEmptyCta}
          </Link>
        </div>
      ) : (
        <table className="w-full border-separate border-spacing-y-2">
          <thead className="sr-only sm:not-sr-only">
            <tr className="text-left text-sm text-ink-muted">
              <th className="font-bold px-3">{cols.topic}</th>
              <th className="font-bold px-3 hidden sm:table-cell">{cols.date}</th>
              <th className="font-bold px-3 hidden sm:table-cell">{cols.level}</th>
              <th className="font-bold px-3 text-right">{cols.score}</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((s) => {
              const pct = Math.round((s.correct / s.totalProblems) * 100)
              const date = new Date(s.date)
              const strand = getStrandForCode(s.teksCode)
              const core = isCoreCode(s.teksCode)
              const chip = core ? getStrandStyle(CORE_STRAND_ID).plate : strand ? getStrandStyle(strand.id).plate : 'bg-surface-muted text-ink'
              const when = `${date.toLocaleDateString()} ${date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
              return (
                <tr key={s.id} className="bg-surface-card">
                  <td className="rounded-l-2xl sm:rounded-l-2xl px-3 py-3 align-middle">
                    <Link to={`/practice/${s.teksCode}?d=${s.difficulty}`} className="inline-flex items-center gap-2 min-h-11 rounded-lg hover:underline underline-offset-4">
                      <span className={`font-bold text-sm rounded-lg px-2 py-1 tabular-nums ${chip}`}>{core ? brand.core.chip : s.teksCode}</span>
                      <span className="font-bold">{getStandardByCode(s.teksCode)?.title}</span>
                    </Link>
                    <p className="sm:hidden text-sm text-ink-muted">{when}, {brand.difficultyLabels[s.difficulty]}</p>
                  </td>
                  <td className="px-3 py-3 text-sm text-ink-muted hidden sm:table-cell">{when}</td>
                  <td className="px-3 py-3 text-sm text-ink-muted hidden sm:table-cell">{brand.difficultyLabels[s.difficulty]}</td>
                  <td className={`rounded-r-2xl px-3 py-3 text-right font-display text-2xl tabular-nums ${scoreTextClass(pct)}`}>
                    {s.correct}/{s.totalProblems}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </div>
  )
}
