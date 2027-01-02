// What may go to the public repository (specs/platform/web/README.md "Deploy").
import { describe, expect, it } from 'vitest'
import { problemsIn } from '../../scripts/check-published.mjs'

const found = (name, text) => problemsIn(name, text).length > 0

describe('what gives the source away', () => {
  it.each([
    ['a.js', 'let a=1;//# sourceMappingURL=a.js.map'],
    ['a.js', 'let a={source:`tools/worlds.py`}'],
    ['a.js', 'let a=`see specs/mastery.md`'],
    ['a.js', 'let a=`/home/claude/game/x`'],
    ['a.js', 'let a=`TS-56`'],
    ['a.js', 'let a=`https://github.com/codetothepoint/math-game/issues`'],
    ['a.js', 'let a=1;/* why it is one */let b=2'],
    ['a.js', 'let f=`void main(){\n  // the bright middle\n}`'],
    ['a.js', 'let f=`float x=1.;//pressed in`'],
    ['a.js', 'let a=`CR-57`,b=`w04-bakery.md`'],
    ['a.js', 'let a=`as in TS-56.`'],
    ['a.js', 'let a=`the card of §14`'],
    ['a.js', 'let a=`web/moved/index.html`'],
    ['a.js', 'let a=`<!-- a note -->`'],
    ['three-sticks-abcdefgh.js', 'let f=`\n// a stick\n`'],
    ['a.css', 'a{color:red}/* a note */'],
    ['index.html', '<p>Hi</p><!-- a note -->'],
    ['README.md', 'Built from github.com/codetothepoint/math-game.'],
    ['a.js', 'let k=`github_pat_0123456789abcdef`'],
  ])('%s: %s', (name, text) => {
    expect(found(name, text)).toBe(true)
  })
})

describe('what is fine', () => {
  it.each([
    ['a.js', 'let a=`http://www.w3.org/2000/svg`,b={"//":`beside`},c=`blue//red; yellow+red`'],
    ['a.js', 'let a=`/countless-worlds/`,b=`w04.md.area`'],
    ['three-DXZ_kvon.js', 'let f=`\n// Hammersley sequence\n`'],
    ['README.md', 'Play at https://codetothepoint.github.io/countless-worlds/.'],
    ['a.js', 'let a=b(H-43),c=`M-22 ${d}V-18`'],
    ['icon.png', '/* not text */'],
  ])('%s: %s', (name, text) => {
    expect(problemsIn(name, text)).toEqual([])
  })
})
