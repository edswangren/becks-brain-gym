import type { Difficulty } from '../templates/types'
import { storageKey } from '../config/brand'

export interface Mistake {
  /** Despite the name, the TEKS or core-skill code of the missed rep (weak spots group by it). */
  templateId: string
  userAnswer: string
  correctAnswer: string
}

export interface Session {
  id: string
  date: string
  teksCode: string
  difficulty: Difficulty
  totalProblems: number
  correct: number
  mistakes: Mistake[]
  /** Per rep (index = rep number - 1): true if the hint was opened before answering. Absent on older sessions. */
  hintsUsed?: boolean[]
  /**
   * Per rep: the code it practiced and whether it was right. A Warm-Up set's stretch reps carry a core-skill
   * code (e.g. '3.4F'); the rest carry `teksCode`. Absent on older sessions, where every rep was `teksCode`.
   */
  reps?: { code: string; correct: boolean }[]
}

interface SessionStore {
  version: 1
  sessions: Session[]
}

const STORAGE_KEY = storageKey('sessions') // 'bbg-sessions'

function load(): SessionStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    // Ignore anything that is not the shape we wrote (hand-edited or corrupt storage).
    if (parsed && Array.isArray(parsed.sessions)) return parsed as SessionStore
  } catch { /* ignore */ }
  return { version: 1, sessions: [] }
}

function save(store: SessionStore) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch {
    // Storage full or blocked: keep the app running; this set just is not saved.
  }
}

export function saveSession(session: Omit<Session, 'id' | 'date'>): Session {
  const store = load()
  const full: Session = {
    ...session,
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
  }
  store.sessions.push(full)
  save(store)
  return full
}

export function getSessions(): Session[] {
  return load().sessions
}

export function getRecentSessions(count: number): Session[] {
  const all = load().sessions
  return all.slice(-count).reverse()
}

export function getSessionsForTeks(teksCode: string): Session[] {
  return load().sessions.filter((s) => s.teksCode === teksCode)
}
