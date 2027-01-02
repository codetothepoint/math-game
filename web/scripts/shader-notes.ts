// Takes the notes out of shaders (specs/platform/web/README.md "Deploy"). The minifier drops the
// code's comments, but a shader is a string to it, and its notes would be published with it.
// Only text inside template strings that hold a shader is touched: the code is parsed, not searched.
const SHADER =
  /\bvoid\s+main\s*\(|\bgl_(?:FragColor|FragCoord|Position)\b|\b(?:uniform|varying|attribute)\s+\w+\s+\w+|\b(?:float|vec[234])\s+\w+\s*\([^)]*\)\s*\{/
const NOTE = /\/\/[^\n]*/g

interface Template {
  quasis: { start: number; tail: boolean; value: { raw: string } }[]
}
const isTemplate = (node: object): node is Template =>
  'type' in node && node.type === 'TemplateLiteral'

/** The same code without those notes, or nothing where there are none. `parse` gives its ESTree. */
export function withoutShaderNotes(
  code: string,
  parse: (code: string) => unknown,
): string | undefined {
  if (!code.includes('//') || !SHADER.test(code)) return undefined
  const cuts: [number, number][] = []
  const walk = (node: unknown): void => {
    if (!node || typeof node !== 'object') return
    if (isTemplate(node) && SHADER.test(node.quasis.map((q) => q.value.raw).join('0'))) {
      for (const q of node.quasis) {
        // Where a piece of the string starts differs between parsers, so it is looked for from there by its text.
        const from = code.indexOf(q.value.raw, q.start)
        for (const note of q.value.raw.matchAll(NOTE)) {
          const end = note.index + note[0].length
          if (!q.tail && end === q.value.raw.length)
            throw new Error(`a shader's note runs into a value: ${note[0]}`)
          cuts.push([from + note.index, from + end])
        }
      }
    }
    for (const part of Object.values(node)) walk(part)
  }
  walk(parse(code))
  if (cuts.length === 0) return undefined
  return cuts
    .sort((a, b) => b[0] - a[0])
    .reduce((text, [from, to]) => text.slice(0, from) + text.slice(to), code)
}
