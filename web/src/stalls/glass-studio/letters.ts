// Words in as many lines as they need.
import { wide } from '../shop/pen.ts'

export function wrapped(words: string, w: number, size: number): readonly string[] {
  const out: string[] = []
  let line = ''
  for (const word of words.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (line && wide(next, size) > w) {
      out.push(line)
      line = word
    } else line = next
  }
  out.push(line)
  return out
}
