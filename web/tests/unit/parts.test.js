// Many moving things in one drawing (src/drawing/kit.js, `parts`): specs/town-games.md TG-16.
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { Kit, makeRender } from '../../src/drawing/kit.js'

const box = (c = '#ff0000') => {
  const k = new Kit()
  k.box(0, 0, 0, 1, 1, 1, { c, ink: '#000000' })
  return k
}
/** Where each part is, as the shader reads it. */
const places = (drawing) => {
  const { data } = drawing.children[0].material.uniforms.parts.value.image
  return Array.from({ length: data.length / 16 }, (_, i) =>
    new THREE.Matrix4().fromArray(data, i * 16),
  )
}
const at = (m) => new THREE.Vector3().setFromMatrixPosition(m).toArray()
const hidden = (m) => m.determinant() === 0

describe('parts', () => {
  it('draws everything in at most three calls, each point knowing whose it is', () => {
    const parts = makeRender().parts()
    parts.add(box())
    parts.add(box())
    parts.many([box(), box(), box()])
    const drawing = parts.join()
    expect(drawing.children).toHaveLength(3)
    for (const { geometry } of drawing.children) {
      const whose = [...geometry.getAttribute('part').array]
      expect(whose).toHaveLength(geometry.getAttribute('position').count)
      expect([...new Set(whose)]).toEqual([0, 1, 2, 3, 4])
    }
  })

  it('a part goes where its node is, and what hangs under a node goes with it', () => {
    const parts = makeRender().parts()
    const [body, hat] = [parts.add(box()), parts.add(box())]
    body.add(hat)
    hat.position.set(0, 2, 0)
    body.position.set(5, 0, 1)
    const drawing = parts.join()
    parts.sync()
    expect(places(drawing).map(at)).toEqual([
      [5, 0, 1],
      [5, 2, 1],
    ])
  })

  it('hides a part when it or what it hangs under is hidden, and shows it again', () => {
    const parts = makeRender().parts()
    const [body, hat] = [parts.add(box()), parts.add(box())]
    body.add(hat)
    const drawing = parts.join()
    const seen = () => {
      parts.sync()
      return places(drawing).map((m) => !hidden(m))
    }
    expect(seen()).toEqual([true, true])
    hat.visible = false
    expect(seen()).toEqual([true, false])
    body.visible = false
    hat.visible = true
    expect(seen()).toEqual([false, false])
    body.visible = true
    expect(seen()).toEqual([true, true])
  })

  it('many are put straight where they go, and null hides one', () => {
    const parts = makeRender().parts()
    parts.add(box())
    const many = parts.many([box(), box()])
    const drawing = parts.join()
    many.put(1, new THREE.Matrix4().makeTranslation(3, 4, 5))
    many.put(0, null)
    const all = places(drawing)
    expect(hidden(all[1])).toBe(true)
    expect(at(all[2])).toEqual([3, 4, 5])
  })

  it('asks for the picture of places again only when something moved', () => {
    const parts = makeRender().parts()
    const node = parts.add(box())
    const drawing = parts.join()
    parts.sync()
    const picture = drawing.children[0].material.uniforms.parts.value
    const { version } = picture
    parts.sync()
    expect(picture.version).toBe(version)
    node.position.x = 1
    parts.sync()
    expect(picture.version).toBeGreaterThan(version)
  })
})
