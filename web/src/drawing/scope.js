// One life for one place. Everything a place starts (listeners, timers, frames) goes through its scope and ends with it
// (specs/game-flow.md GF-27). Its picture lives in a shadow root, so two places can never share an id or a style.
export function makeScope(host, css, html) {
  const life = new AbortController()
  const { signal } = life
  const page = globalThis.document
  const root = host.shadowRoot ?? host.attachShadow({ mode: 'open' })
  const timers = new Set()
  const options = (o) => ({ ...(typeof o === 'boolean' ? { capture: o } : o), signal })
  const alive =
    (f) =>
    (...a) => {
      if (!signal.aborted) return f(...a)
    }
  // A sheet made in code: the page's content security policy allows no style elements.
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(css)
  root.adoptedStyleSheets = [sheet]
  root.innerHTML = html
  return {
    root,
    page,
    signal,
    alive,
    addEventListener: (t, f, o) => globalThis.addEventListener(t, f, options(o)),
    requestAnimationFrame: (f) => (signal.aborted ? 0 : globalThis.requestAnimationFrame(alive(f))),
    setTimeout(f, ms, ...a) {
      const i = globalThis.setTimeout(() => {
        timers.delete(i)
        if (!signal.aborted) f(...a)
      }, ms)
      timers.add(i)
      return i
    },
    setInterval(f, ms) {
      const i = globalThis.setInterval(alive(f), ms)
      timers.add(i)
      return i
    },
    clearTimeout(i) {
      timers.delete(i)
      globalThis.clearTimeout(i)
    },
    // What a place may use of the document: its own elements, and listeners that end with it.
    document: {
      getElementById: (i) => root.getElementById(i),
      createElement: (t) => page.createElement(t),
      createElementNS: (n, t) => page.createElementNS(n, t),
      addEventListener: (t, f, o) => page.addEventListener(t, f, options(o)),
      get hidden() {
        return page.hidden
      },
      get fonts() {
        return page.fonts
      },
    },
    over() {
      life.abort()
      for (const i of timers) globalThis.clearTimeout(i)
      timers.clear()
      root.replaceChildren()
    },
  }
}

// The graphics chip can be taken away (another app, a full memory). It usually comes back by itself; if it hasn't after
// a few seconds, the place says so (specs/platform/web/README.md, "Where the browser has no WebGL, or loses it").
export function watchContext(canvas, signal, onLost, onBack) {
  let timer = 0
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      if (signal.aborted) return
      e.preventDefault()
      clearTimeout(timer)
      timer = setTimeout(() => {
        if (!signal.aborted) onLost()
      }, 3000)
    },
    { signal },
  )
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      clearTimeout(timer)
      onBack()
    },
    { signal },
  )
}
