import { Link } from 'react-router-dom'
import type { Trophy } from '../data/trophies'
import { brand } from '../config/brand'
import TrophyIcon from './TrophyIcon'
import { trophyName } from './trophy-text'

/** Finish screen: the trophies this set just won. */
export default function TrophyUnlocked({ trophies }: { trophies: Trophy[] }) {
  return (
    <section className="anim-pop-in mt-6 rounded-2xl border-2 border-brand-accent bg-brand-accent/15 p-4 text-left">
      <h2 className="text-2xl text-center">{brand.trophies.unlockedTitle(trophies.length)}</h2>
      <ul className="mt-3 grid gap-2">
        {trophies.map((t) => (
          <li key={t.id} className="flex items-center gap-3">
            <TrophyIcon trophy={t} earned className="w-12 h-12" />
            <span className="font-bold leading-snug">{trophyName(t)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-center">
        <Link to="/trophies" className="inline-flex items-center min-h-11 px-2 text-brand-primary font-bold underline underline-offset-4">
          {brand.trophies.seeCase}
        </Link>
      </p>
    </section>
  )
}
