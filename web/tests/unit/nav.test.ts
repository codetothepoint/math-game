// specs/harness.md H-10, H-12: the back stack. A small model of session history, as the HTML
// standard describes it: popstate fires on fragment navigations and traversals, hashchange after
// it (queued); history.go() is queued and its target computed when it runs. Run with and without
// popstate on fragment navigations, since browsers have differed there. A cap on entries models
// browsers dropping the oldest ones. Timers are faked.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createNav } from '../../src/nav.ts'

interface Entry {
  hash: string
  state: unknown
}

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

function browser(before: string[], start: string, firePop: boolean, cap = Infinity) {
  const entries: Entry[] = [
    ...before.map((hash) => ({ hash, state: null })),
    { hash: start, state: null },
  ]
  let idx = entries.length - 1
  const appStart = idx
  const tasks: (() => void)[] = []
  const listeners: Record<string, (() => void)[]> = { popstate: [], hashchange: [] }
  const fire = (type: string): void => {
    for (const f of listeners[type] ?? []) f()
  }
  const store = new Map<string, string>()
  const here = (): Entry => entries[idx] as Entry
  const win = {
    history: {
      get state() {
        return here().state
      },
      replaceState(s: unknown) {
        here().state = structuredClone(s)
      },
      go(d: number) {
        tasks.push(() => {
          const target = idx + d
          if (target < 0 || target >= entries.length) return
          const old = here().hash
          idx = target
          if (firePop) fire('popstate')
          if (old !== here().hash) tasks.push(() => fire('hashchange'))
        })
      },
    },
    location: {
      get hash() {
        return here().hash
      },
      replace(h: string) {
        const old = here().hash
        entries[idx] = { hash: h, state: null }
        if (firePop) fire('popstate')
        if (old !== h) tasks.push(() => fire('hashchange'))
      },
    },
    sessionStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    },
  }
  const nav = createNav(win as unknown as Window)
  const renders: string[] = []
  let shown = ''
  const onEvent = (): void => {
    if (!nav.settle()) return
    const key = `${here().hash}|${JSON.stringify(here().state)}`
    if (key !== shown) {
      shown = key
      renders.push(here().hash)
    }
  }
  listeners['popstate']?.push(onEvent)
  listeners['hashchange']?.push(onEvent)
  const flush = (): void => {
    while (tasks.length > 0) tasks.shift()?.()
  }
  return {
    click(h: string) {
      if (h === here().hash) {
        entries[idx] = { hash: h, state: null }
        if (firePop) fire('popstate')
      } else {
        entries.splice(idx + 1)
        entries.push({ hash: h, state: null })
        idx += 1
        while (entries.length > cap) {
          entries.shift()
          idx -= 1
        }
        if (firePop) fire('popstate')
        tasks.push(() => fire('hashchange'))
      }
      flush()
    },
    menu(times = 1) {
      for (let i = 0; i < times; i += 1) nav.goHome()
      flush()
    },
    menuWithoutLanding() {
      nav.goHome()
    },
    wait(ms: number) {
      vi.advanceTimersByTime(ms)
      flush()
    },
    back() {
      win.history.go(-1)
      flush()
    },
    position: () => idx - appStart,
    hash: () => here().hash,
    renders,
  }
}

describe.each([true, false])('back stack (popstate on fragment navigation: %s)', (firePop) => {
  it('Menu returns to the first entry, Home', () => {
    const b = browser(['other-site'], '#/', firePop)
    b.click('#/worlds')
    b.click('#/worlds/4')
    b.click('#/worlds/4/towns/h')
    b.menu()
    expect([b.position(), b.hash()]).toEqual([0, '#/'])
  })

  it('Menu after Back and a new link still returns to the first entry', () => {
    const b = browser(['other-site'], '#/', firePop)
    b.click('#/worlds')
    b.click('#/worlds/4')
    b.back()
    b.click('#/about')
    b.menu()
    expect([b.position(), b.hash()]).toEqual([0, '#/'])
  })

  it('opened on a deep link, Menu turns the first entry into Home', () => {
    const b = browser([], '#/worlds/4/towns/c', firePop)
    b.click('#/worlds/4/towns/c/stalls/s')
    b.menu()
    expect([b.position(), b.hash()]).toEqual([0, '#/'])
    expect(b.renders.at(-1)).toBe('#/')
    const c = browser([], '#/worlds/4', firePop)
    c.menu()
    expect([c.position(), c.hash()]).toEqual([0, '#/'])
  })

  it('a double tap on Menu does not go past Home', () => {
    const b = browser(['a', 'b', 'c'], '#/', firePop)
    b.click('#/worlds')
    b.click('#/worlds/4')
    b.click('#/worlds/4/towns/h')
    b.menu(2)
    expect([b.position(), b.hash()]).toEqual([0, '#/'])
  })

  it('a link to the current address does not deepen the stack', () => {
    if (!firePop) return // without popstate such a replace is invisible; all current browsers fire it
    const b = browser([], '#/', firePop)
    b.click('#/worlds')
    b.click('#/worlds')
    b.click('#/worlds/4')
    b.back()
    b.menu()
    expect([b.position(), b.hash()]).toEqual([0, '#/'])
  })

  it('a link to the current address keeps Menu working', () => {
    if (!firePop) return
    const b = browser([], '#/', firePop)
    b.click('#/worlds')
    b.click('#/worlds/4')
    b.click('#/worlds/4')
    b.menu()
    expect([b.position(), b.hash()]).toEqual([0, '#/'])
    b.click('#/about')
    expect([b.position(), b.hash()]).toEqual([1, '#/about'])
  })

  it('when the first entries were dropped, Menu still ends on Home (here)', () => {
    const b = browser(['other-site'], '#/', firePop, 50)
    for (let i = 0; i < 60; i += 1) b.click(`#/worlds/${String((i % 12) + 1)}`)
    b.menu()
    b.wait(6000)
    expect(b.hash()).toBe('#/')
    b.click('#/about')
    expect(b.hash()).toBe('#/about')
  })

  it('a link tapped while a Menu step that went nowhere is pending is a normal step', () => {
    const b = browser([], '#/', firePop, 3)
    b.click('#/worlds')
    b.click('#/worlds/4')
    b.click('#/worlds/4/towns/h') // the first entry (Home) is dropped
    b.menu() // goes nowhere
    b.click('#/about')
    expect(b.hash()).toBe('#/about')
    b.wait(6000)
    expect(b.hash()).toBe('#/about')
  })

  it('Menu on Home does nothing', () => {
    const b = browser([], '#/', firePop)
    b.menu()
    expect([b.position(), b.hash()]).toEqual([0, '#/'])
  })
})
