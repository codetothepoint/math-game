// The page's content security policy refuses a style written into a tag, so nothing drawn as text may carry one.
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const src = join(dirname(fileURLToPath(import.meta.url)), '../../src')
const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => /\.ts$/.test(f))

describe('what the game draws as text', () => {
  it('writes no style into a tag', () => {
    expect(files.length).toBeGreaterThan(50)
    const styled = files.filter((f) => /\sstyle=["'\\$]/.test(readFileSync(join(src, f), 'utf8')))
    expect(styled).toEqual([])
  })
})
