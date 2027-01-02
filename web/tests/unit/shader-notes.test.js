// What is taken out of a shader before it is published, and what is left alone (specs/platform/web/README.md "Deploy").
import { expect, it } from 'vitest'
import { parseAst } from 'vite'
import { withoutShaderNotes } from '../../scripts/shader-notes.ts'

const strip = (code) => withoutShaderNotes(code, parseAst) ?? code

it('takes the notes out of a shader, whole lines and ends of lines, round the values in it', () => {
  expect(
    strip(
      'const s = `uniform float k;\n  // the middle\nvoid main(){float a=${A}; // wide\n gl_FragColor=vec4(a);}`',
    ),
  ).toBe('const s = `uniform float k;\n  \nvoid main(){float a=${A}; \n gl_FragColor=vec4(a);}`')
  expect(strip('const s = `float h(vec2 p){ // noise\nreturn p.x;}`')).toBe(
    'const s = `float h(vec2 p){ \nreturn p.x;}`',
  )
})
it('leaves every other string as it is, also beside a shader', () => {
  const code =
    "const a = 'AB // CD', b = `blue // red ${x} // y`, u = `https://a.b`, s = `void main(){}`"
  expect(strip(code)).toBe(code)
})
it('says so when a note would take a value of the code with it', () => {
  expect(() => strip('const s = `void main(){ // as wide as ${W}\n}`')).toThrow('runs into a value')
})
