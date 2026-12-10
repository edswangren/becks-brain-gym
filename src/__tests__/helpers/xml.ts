/**
 * Minimal well-formedness check for the SVG strings we generate (no DOM needed in node tests).
 * Throws with a descriptive message on: unbalanced/mismatched tags, unquoted or duplicate attributes,
 * raw '<' or bare '&' in text/attribute values, or more than one root element.
 */
const TAG = /<(\/?)([A-Za-z][\w:.-]*)((?:\s+[\w:.-]+\s*=\s*"[^"<]*")*)\s*(\/?)>/y
const ATTR = /([\w:.-]+)\s*=\s*"([^"]*)"/g
const BAD_AMP = /&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/

export function assertWellFormedXml(xml: string): void {
  const stack: string[] = []
  let roots = 0
  let i = 0
  while (i < xml.length) {
    const lt = xml.indexOf('<', i)
    const textChunk = lt === -1 ? xml.slice(i) : xml.slice(i, lt)
    if (BAD_AMP.test(textChunk)) throw new Error(`Bare '&' in text near: ${textChunk.slice(0, 40)}`)
    if (textChunk.trim() && stack.length === 0) throw new Error(`Text outside root: ${textChunk.slice(0, 40)}`)
    if (lt === -1) break
    TAG.lastIndex = lt
    const m = TAG.exec(xml)
    if (!m) throw new Error(`Malformed tag at ${lt}: ${xml.slice(lt, lt + 60)}`)
    const [, closing, name, attrs, selfClosing] = m
    if (closing) {
      if (attrs.trim() || selfClosing) throw new Error(`Bad closing tag </${name}>`)
      const open = stack.pop()
      if (open !== name) throw new Error(`Mismatched </${name}>, expected </${open ?? '(none)'}>`)
    } else {
      const seen = new Set<string>()
      for (const a of attrs.matchAll(ATTR)) {
        if (seen.has(a[1])) throw new Error(`Duplicate attribute ${a[1]} on <${name}>`)
        seen.add(a[1])
        if (BAD_AMP.test(a[2])) throw new Error(`Bare '&' in attribute ${a[1]} on <${name}>`)
      }
      if (stack.length === 0) roots++
      if (!selfClosing) stack.push(name)
    }
    i = TAG.lastIndex
  }
  if (stack.length) throw new Error(`Unclosed tags: ${stack.join(', ')}`)
  if (roots !== 1) throw new Error(`Expected exactly one root element, found ${roots}`)
}

/** Well-formed, single <svg> root, accessible, and free of NaN/undefined/Infinity. */
export function assertValidFigureSvg(svg: string): void {
  assertWellFormedXml(svg)
  if (!/^<svg[\s>]/.test(svg) || !svg.endsWith('</svg>')) throw new Error('Figure must be a single <svg> element')
  if (!/^<svg[^>]*\srole="img"/.test(svg)) throw new Error('Figure <svg> needs role="img"')
  if (!/^<svg[^>]*\saria-label="[^"]+"/.test(svg)) throw new Error('Figure <svg> needs a non-empty aria-label')
  if (!/^<svg[^>]*\sviewBox="[\d.\s-]+"/.test(svg)) throw new Error('Figure <svg> needs a numeric viewBox')
  if (/\b(NaN|undefined|Infinity)\b/.test(svg)) throw new Error('Figure contains NaN/undefined/Infinity')
}
