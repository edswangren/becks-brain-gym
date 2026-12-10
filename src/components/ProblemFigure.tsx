interface Props {
  svg?: string
  className?: string
}

/** Renders a template-generated inline SVG figure (GeneratedProblem.figureSvg), centered, max ~360px wide. */
export default function ProblemFigure({ svg, className = '' }: Props) {
  if (!svg) return null
  return <div className={`problem-figure ${className}`} dangerouslySetInnerHTML={{ __html: svg }} />
}
