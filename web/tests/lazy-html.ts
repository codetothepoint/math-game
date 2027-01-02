// A test speeds up what a browser does in no time: a stall writes its picture as SVG text, 50 times for each second of its clock,
// and the pretend page (happy-dom) would read every one of those into elements that nothing looks at. Here such a text is kept
// as it is until something looks inside the element, and is read then. What a test finds there is the same.
import * as P from 'happy-dom/lib/PropertySymbol.js'

const { nodeArray, elementArray, childNodes, children, clearCache } = P as unknown as Record<
  string,
  symbol
>
type Inside = Element & Record<symbol, unknown>

const real = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML')
if (!real?.set || !nodeArray || !elementArray || !childNodes || !children || !clearCache)
  throw new Error('happy-dom keeps its elements another way now: see tests/lazy-html.ts')
const write = real.set
const LISTS = [nodeArray, elementArray] as const
/** What each element that hasn't been read yet is to hold. */
const waiting = new WeakMap<
  Element,
  { html: string; readonly lists: readonly [unknown, unknown] }
>()

function read(el: Inside): void {
  const was = waiting.get(el)
  if (!was) return
  waiting.delete(el)
  LISTS.forEach((key, i) =>
    Object.defineProperty(el, key, {
      value: was.lists[i],
      writable: true,
      configurable: true,
      enumerable: true,
    }),
  )
  write.call(el, was.html)
}

Object.defineProperty(Element.prototype, 'innerHTML', {
  ...real,
  set(this: Inside, html: unknown) {
    const text = String(html)
    const was = waiting.get(this)
    if (was) {
      was.html = text
      return
    }
    write.call(this, '')
    if (text === '') return
    // The page itself keeps a list of its ids; a shadow root looks for one from the top each time.
    if (!(this.getRootNode() instanceof ShadowRoot)) {
      write.call(this, text)
      return
    }
    waiting.set(this, { html: text, lists: [this[nodeArray], this[elementArray]] })
    // What it has handed out of its children it makes again, from the new ones.
    this[childNodes] = this[children] = null
    ;(this[clearCache] as () => void).call(this)
    for (const key of LISTS)
      Object.defineProperty(this, key, {
        configurable: true,
        enumerable: true,
        get(this: Inside) {
          read(this)
          return this[key]
        },
      })
  },
})
