/**
 * Sample dump for reviewing templates by eye. Deliberately not named *.test.ts, so `npm test` never runs it.
 * Run it from the repo root (copies it out with absolute imports, then runs only that copy):
 *
 *   D=$(mktemp -d) && sed "s|'../../../src/|'$PWD/src/|" .claude/skills/add-templates/dump-samples.ts > "$D/dump.test.ts" \
 *     && TEKS=4.7C N=6 npx vitest run --root "$D"
 *
 * Writes every template for TEKS, N problems each, to $OUT (default: <tmpdir>/bbg-samples-<code>.txt).
 */
import { it } from 'vitest'
import { writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { getTemplatesForTeks } from '../../../src/templates/registry'

const code = process.env.TEKS

it.skipIf(!code)('dump samples', () => {
  const n = Number(process.env.N ?? 5)
  const out: string[] = []
  const templates = getTemplatesForTeks(code!)
  if (templates.length === 0) throw new Error(`No templates for ${code}`)
  for (const t of templates) {
    out.push(`\n=== ${t.id} [${t.difficulty}, ${t.answerFormat}] ${t.title}`)
    for (let i = 0; i < n; i++) {
      const p = t.generate()
      out.push(`\n#${i + 1} Q: ${p.questionText}`)
      if (p.choices) out.push(`   choices: ${p.choices.map((c) => (c === p.correctAnswer ? `[${c}]` : c)).join(' | ')}`)
      out.push(`   A: ${p.correctAnswer}${p.acceptableAnswers ? `  (also: ${p.acceptableAnswers.join(', ')})` : ''}`)
      if (p.hint) out.push(`   hint: ${p.hint}`)
      if (p.checkWork) out.push(`   work: ${p.checkWork}`)
      if (p.figureSvg) {
        const label = p.figureSvg.match(/aria-label="([^"]*)"/)?.[1] ?? '(none)'
        const texts = [...p.figureSvg.matchAll(/<text[^>]*>([^<]*)</g)].map((m) => m[1]).join(' ')
        out.push(`   figure aria-label: ${label}`)
        out.push(`   figure text: ${texts}`)
      }
    }
  }
  const file = process.env.OUT ?? join(tmpdir(), `bbg-samples-${code}.txt`)
  writeFileSync(file, out.join('\n') + '\n')
  console.log(`Wrote ${file}`)
})
