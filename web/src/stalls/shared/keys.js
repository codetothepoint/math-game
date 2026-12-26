// The same moves for a keyboard and a screen reader (specs/game-flow.md GF-31): a clear button over each thing on a stall's
// drawing that can be tapped. A finger goes through them to the drawing underneath.
/**
 * Puts `list` in `box`, keeping the buttons that stay, in the list's order, and the focus where it was. A button that is `off`
 * can't be pressed; one that `waits` can't for a moment either, but keeps the focus.
 */
export function placeKeys(scope, box, list) {
  const old = new Map([...box.children].map((b) => [b.dataset.id, b])),
    focus = scope.root.activeElement?.dataset?.id
  box.replaceChildren(
    ...list.map(({ id, label, b, act, off, waits, pressed, key }) => {
      const k = old.get(id) ?? scope.document.createElement('button')
      k.type = 'button'
      k.dataset.id = id
      if (k.getAttribute('aria-label') !== label) k.setAttribute('aria-label', label)
      if (pressed === undefined) k.removeAttribute('aria-pressed')
      else k.setAttribute('aria-pressed', String(!!pressed))
      k.disabled = !!off
      if (waits) k.setAttribute('aria-disabled', 'true')
      else k.removeAttribute('aria-disabled')
      k.onclick = act
      k.onkeydown = key ?? null
      k.style.cssText = `left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px`
      return k
    }),
  )
  if (focus && scope.root.activeElement?.dataset?.id !== focus)
    [...box.children].find((k) => k.dataset.id === focus)?.focus({ preventScroll: true })
}
