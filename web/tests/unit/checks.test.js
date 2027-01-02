// specs/platform/web/README.md "Checks": which tests a change gets, and what the light set leaves out.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { affected, changedTests, CORE, readTests } from '../../scripts/affected.mjs'
import { plain, two } from '../names-of-tests.ts'

const tests = readTests()
const after = (...changed) => affected(changed, tests)
const core = CORE.flatMap((name) => tests.files.filter((f) => f.startsWith(`${name}.test.`)))

describe('which tests a change gets', () => {
  it('none of the game’s for a text beside it', () => {
    expect(after('LICENSE.md', 'CLAUDE.md', 'docs/publishing.md')).toEqual({
      whole: [],
      light: [],
      browser: null,
      specs: [],
    })
  })

  it('what reads a file that the game is not made from', () => {
    for (const file of [
      'docs/phone-check.md',
      '.github/workflows/web.yml',
      'web/published/README.md',
    ])
      // prettier-ignore
      expect(after(file).whole, file).toContain('address.test.ts')
  })

  it('a shop’s own, whole, and its own browser test; the core beside them', () => {
    const { whole, light, browser } = after('web/src/stalls/luthier/view.ts')
    expect(whole).toContain('luthier.test.ts')
    expect(whole).toContain('luthier-layout.test.ts')
    expect(whole.filter((f) => !f.startsWith('luthier'))).toEqual([])
    expect(light).toEqual(expect.arrayContaining(core))
    expect(light).not.toContain('pizza-counter.test.ts')
    expect(browser).toEqual(['light', 'luthier'])
  })

  it('a town’s, for a game in it or a building of it', () => {
    expect(after('web/src/town-games/pig-pens/pens.ts').browser).toEqual(['light', 'fairgrounds'])
    expect(after('web/src/places/cogsworth/town.js').whole).toContain('evenwheel-play.test.js')
    const { whole, light } = after('web/src/places/town/play.js')
    expect([...whole, ...light]).toContain('octus-valley-play.test.js')
  })

  it('every shop’s, without the long ones, for what all shops are made of', () => {
    const { whole, light } = after('web/src/stalls/shop/shop.ts')
    expect(whole).toEqual([])
    for (const shop of ['pizza-counter', 'luthier', 'kite-shop-shop', 'feed-barn-shop'])
      expect(light).toContain(`${shop}.test.ts`)
  })

  it('a stall’s, for its spec, and no browser', () => {
    const { light, browser } = after('specs/stalls/w04-price-tags.md')
    expect(light).toContain('price-tags.test.ts')
    expect(light.length).toBeLessThan(5)
    expect(browser).toBeNull()
  })

  it('all of them where it can’t tell', () => {
    for (const file of [
      'web/scripts/shader-notes.ts',
      'web/tests/unit/slow.json',
      'web/package-lock.json',
      'web/vite.config.ts',
      'web/src/stalls/gone.ts',
    ])
      expect(after(file).light, file).toEqual([...tests.files].sort())
  })

  it('every town’s browser tests, for what all towns are made of', () => {
    for (const file of ['web/src/places/town/play.js', 'web/src/town-games/stage.ts'])
      expect(after(file).browser).toEqual(expect.arrayContaining(['cogsworth', 'growth', 'hearthbake', 'light'])) // prettier-ignore
  })

  it('every browser test for what they stand on, and a changed file of them by name', () => {
    expect(after('web/tests/e2e/phone.ts').browser).toEqual(['every'])
    const { browser, specs } = after('web/tests/e2e/game.spec.ts')
    expect([browser, specs]).toEqual([['light'], ['web/tests/e2e/game.spec.ts']])
  })

  it('the browser tests that were changed, or all of a file where they share what was', () => {
    const text = [
      "import { test } from './phone.ts'",
      '',
      'const help = 1',
      '',
      "test('A-1: one (of two) @once', async ({ page }) => {",
      '  await page.goBack()',
      '})',
      '',
      '// about the next one',
      'eachFold(',
      "  'B-2: two @travel',",
      '  async ({ page }) => {',
      '    await page.goBack()',
      '  },',
      ')',
      'for (const id of ids) {',
      '  test(`C-3: ${id} opens @${id}`, async () => {',
      '    await go(id)',
      '  })',
      '}',
    ].join('\n')
    expect(changedTests(text, [6])).toEqual(['A-1: one \\(of two\\) @once'])
    expect(changedTests(text, [7, 8, 9, 13])).toEqual([
      'A-1: one \\(of two\\) @once',
      'B-2: two @travel',
    ])
    expect(changedTests(text, [18])).toEqual(['C-3: .* opens @.*'])
    expect(changedTests(text, [3])).toBeNull()
    expect(changedTests(text, [6, 16])).toBeNull()
    // where lines went: in a test, and between two
    expect(changedTests(text, [], [13])).toEqual(['B-2: two @travel'])
    expect(changedTests(text, [], [7])).toBeNull()
    expect(changedTests(text, [], [8])).toBeNull()
    // in what makes many of them
    const helper = [
      'const eachFold = (name, go) => {',
      '  for (const first of [1, 0])',
      '    test(',
      '      first ? name : `${name} @full`,',
      '      async () => {',
      '        await go()',
      '      },',
      '    )',
      '}',
    ]
    expect(changedTests(helper.join('\n'), [6])).toBeNull()
  })

  it('finds the code that the unit tests are for', () => {
    // If these go down a lot, the reading of who brings in whom has broken.
    expect(tests.users.size).toBeGreaterThan(700)
    expect(tests.users.get('web/src/stalls/shop/shop.ts').length).toBeGreaterThan(50)
  })
})

describe('what the light set leaves out', () => {
  it('takes tests for the same but for a number or a window', () => {
    expect(plain('in a window of 320 by 568')).toBe(plain('in a window of 927 by 400'))
    expect(plain('plays through in a wide window')).toBe(plain('plays through in a small window'))
    expect(plain('says what is left')).not.toBe(plain('says what is right'))
  })

  it('keeps the smallest window each way, or the first and the last', () => {
    const windows = ['400 by 860', '320 by 568', '927 by 400', '568 by 320', '830 by 830']
    expect(two(windows)).toEqual([1, 3])
    expect(two(['a wide one', 'a square one', 'a tall one', 'a small one'])).toEqual([3, 0])
    expect(two(['level 1', 'level 2', 'level 3'])).toEqual([0, 2])
    expect(two(['level 1', 'level 2'])).toEqual([0, 1])
  })
})

describe('the browser tests before the game is published', () => {
  const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'))
  const pattern = new RegExp(/--grep "(.*)"/.exec(scripts['e2e:light'])[1])
  const names = ['light', 'game', 'harness', 'developer']
    .flatMap((f) => readFileSync(`tests/e2e/${f}.spec.ts`, 'utf8').split('\n'))
    .filter((line) => /^\s*(test\()?['`].* @/.test(line))

  it('are those marked @light, and there are some', () => {
    const light = names.filter((name) => pattern.test(name))
    expect(light.length).toBeGreaterThan(8)
    expect(light.length).toBeLessThan(names.length / 2)
  })

  it('leave out none for having no mark', () => {
    expect(names.length).toBeGreaterThan(50)
    for (const f of ['light', 'game', 'harness', 'developer'])
      for (const [, plain, filled] of readFileSync(`tests/e2e/${f}.spec.ts`, 'utf8').matchAll(
        /^\s*(?:test|eachFold)\(\s*(?:'(.*)',|`(.*)`,)/gm,
      ))
        expect(plain ?? filled, f).toMatch(/ @(?!once\b|full\b)[\w$]/)
  })
})
