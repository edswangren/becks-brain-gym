export type AnswerFormat =
  | 'integer'
  | 'decimal'
  | 'fraction'
  | 'expression'
  | 'coordinate'
  | 'inequality'
  | 'multiple-choice'
  | 'money'

export type Difficulty = 'easy' | 'medium' | 'hard'

export interface GeneratedProblem {
  questionText: string
  questionLatex?: string
  correctAnswer: string
  acceptableAnswers?: string[]
  answerFormat: AnswerFormat
  hint?: string
  checkWork?: string
  checkWorkLatex?: string
  /**
   * Optional inline SVG figure (fraction bar, number line, angle, graph, ...).
   * Build with helpers in src/utils/svg.ts. Rendered above the answer box and on printed worksheets.
   */
  figureSvg?: string
  /**
   * Answer options for answerFormat 'multiple-choice', rendered as tappable buttons (A, B, C, D).
   * Do NOT also list the options inside questionText. `correctAnswer` must equal one entry exactly
   * (the option text, not a letter). Shuffle the order; options must be unique. Plain text only.
   */
  choices?: string[]
}

export interface ProblemTemplate {
  id: string
  teksCode: string
  strand: number
  title: string
  difficulty: Difficulty
  answerFormat: AnswerFormat
  generate: () => GeneratedProblem
}
