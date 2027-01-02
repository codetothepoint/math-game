// The top bar and the menu: the back chevron at the top left, the menu button at the top right, and the panel it opens
// (specs/game-flow.md GF-20 to GF-24). The menu controls the game, never the play. Its sections, in order: Sound
// everywhere, the player's grade on the star chart of a saved game, and About on the start menu only.
import { BUILD_INFO } from '../build-info.ts'
import type { Scope } from '../drawing/scope.js'
import { el } from '../dom.ts'
import { TUNES, type TuneId } from '../sound/clips.ts'
import type { Sound } from '../sound/player.ts'
import type { TopBar } from '../stalls/types.ts'
import { CHEVRON, MENU } from './icons.ts'

export const BAR_HTML = `<button class="round" id="up" type="button" aria-label="Back" hidden>${CHEVRON}</button>
<button class="round" id="menu" type="button" aria-label="Menu" aria-expanded="false" aria-controls="panel" hidden>${MENU}</button>
<div id="panel" role="dialog" aria-label="Menu" hidden></div>`

export interface Bar {
  /** What the bar shows now. `up` names where the chevron goes; null hides it. `grade` is the player's, where it can be changed. */
  show(now: { up: string | null; menu: boolean; about?: boolean; grade?: string | null }): void
  /** Where a stall wants the pieces, or null for the corners. */
  place(bar: TopBar | null): void
  readonly open: boolean
  close(): void
}

export function createBar(
  scope: Scope,
  sound: Sound,
  on: {
    up(): void
    opened(open: boolean): void
    /** Whether the touch that closes the menu goes on to what is under it. */
    passes(): boolean
    /** GF-34: the player wants another grade. */
    grade?(): void
  },
): Bar {
  const find = (id: string): HTMLElement => {
    const node = scope.root.getElementById(id)
    if (!node) throw new Error(`#${id} is missing`)
    return node
  }
  const up = find('up')
  const menu = find('menu')
  const panel = find('panel')

  // ── Sound ──
  const music = el('input', {
    id: 'music',
    type: 'range',
    min: '0',
    max: '100',
  }) as HTMLInputElement
  const effects = el('input', {
    id: 'effects',
    type: 'range',
    min: '0',
    max: '100',
  }) as HTMLInputElement
  const effectsOn = el('button', {
    class: 'switch',
    type: 'button',
    role: 'switch',
    'aria-label': 'Effects',
  })
  const choices: readonly { id: TuneId | null; name: string }[] = [
    ...TUNES,
    { id: null, name: 'Off' },
  ]
  const tunes = choices.map(({ id, name }) => {
    const b = el('button', { class: 'tune', type: 'button', role: 'radio' }, name)
    b.addEventListener('click', () => {
      if (id === null) sound.change('music', { on: false })
      else {
        const quiet = sound.get().music.level < 0.05
        sound.change('music', { tune: id, on: true, ...(quiet ? { level: 0.5 } : {}) })
      }
    })
    return { id, b }
  })
  const group = el('div', { class: 'tunes', role: 'radiogroup', 'aria-label': 'Tune' })
  group.append(...tunes.map((t) => t.b))
  // One stop for Tab, and the arrow keys between the choices, as radio buttons work.
  group.addEventListener('keydown', (e) => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!by) return
    e.preventDefault()
    const i = tunes.findIndex((t) => t.b === scope.root.activeElement)
    const next = tunes[(i + by + tunes.length) % tunes.length]?.b
    next?.focus()
    next?.click()
  })
  const level = (input: HTMLInputElement): number => Number(input.value) / 100
  music.addEventListener('input', () => {
    sound.change('music', { on: true, level: level(music) })
  })
  effects.addEventListener('input', () => {
    sound.change('effects', { on: true, level: level(effects) })
  })
  effects.addEventListener('change', () => {
    sound.play('lift')
  })
  effectsOn.addEventListener('click', () => {
    const now = sound.get().effects
    const heard = now.on && now.level > 0
    sound.change('effects', !heard && now.level < 0.05 ? { on: true, level: 0.5 } : { on: !heard })
    if (!heard) sound.play('lift')
  })
  const row = (name: string, input: HTMLInputElement, ...more: Node[]): HTMLElement =>
    el('div', { class: 'row' }, el('label', { for: input.id }, name), input, ...more)
  const graded = el('p', {})
  const change = el('button', { class: 'big small', type: 'button' }, 'Change')
  change.addEventListener('click', () => {
    on.grade?.() // which puts the menu away
  })
  const grade = el(
    'section',
    { class: 'about', 'aria-label': 'Grade' },
    el('h2', {}, 'Grade'),
    graded,
    change,
  )
  const about = el(
    'section',
    { class: 'about', 'aria-label': 'About' },
    el('h2', {}, 'About'),
    el(
      'p',
      {},
      `Version ${BUILD_INFO.version} (${BUILD_INFO.commit})`,
      el('br', {}),
      '© 2026–2027 Scott Flesher. All rights reserved.', // LICENSE.md has the same years
    ),
  )
  panel.append(
    el(
      'section',
      { class: 'sound', 'aria-label': 'Sound' },
      el('h2', {}, 'Sound'),
      row('Music', music),
      group,
      row('Effects', effects, effectsOn),
    ),
    grade,
    about,
  )
  const draw = (): void => {
    const s = sound.get()
    const waiting = sound.music() === 'loading' || sound.music() === 'failed'
    for (const { id, b } of tunes) {
      const chosen = id === null ? !s.music.on : s.music.on && s.music.tune === id
      b.setAttribute('aria-checked', String(chosen))
      b.tabIndex = chosen ? 0 : -1
      b.classList.toggle('waiting', chosen && id !== null && waiting)
    }
    for (const [input, g] of [
      [music, s.music],
      [effects, s.effects],
    ] as const) {
      const on = g.on && g.level > 0
      input.value = String(Math.round(g.level * 100))
      input.style.setProperty('--v', `${input.value}%`)
      input.classList.toggle('quiet', !on)
    }
    effectsOn.setAttribute('aria-checked', String(s.effects.on && s.effects.level > 0))
  }
  const unwatch = sound.watch(draw)
  scope.signal.addEventListener('abort', unwatch)

  // ── opening and closing (GF-24) ──
  const isOpen = (): boolean => !panel.hidden
  const set = (open: boolean): void => {
    if (open === isOpen()) return
    if (open) draw()
    panel.hidden = !open
    menu.setAttribute('aria-expanded', String(open))
    on.opened(open)
  }
  menu.addEventListener('click', () => {
    set(!isOpen())
  })
  up.addEventListener('click', on.up)
  // A touch outside closes the menu. The chevron and the X do it by themselves (GF-22).
  let eating = false
  scope.root.addEventListener(
    'pointerdown',
    (e) => {
      eating = false
      const to = e.target instanceof Element ? e.target : null
      if (!isOpen() || to?.closest('#panel, #menu, #up')) return
      set(false)
      if (on.passes()) return
      eating = true
      e.stopPropagation()
    },
    { capture: true, signal: scope.signal },
  )
  for (const rest of ['pointerup', 'click'])
    scope.root.addEventListener(
      rest,
      (e) => {
        if (!eating) return
        e.stopPropagation()
        if (rest === 'click') eating = false
      },
      { capture: true, signal: scope.signal },
    )

  return {
    show(now) {
      up.hidden = now.up === null
      if (now.up !== null) up.setAttribute('aria-label', now.up)
      menu.hidden = !now.menu
      about.hidden = !now.about
      grade.hidden = now.grade == null
      graded.textContent = now.grade ?? ''
      if (!now.menu) set(false)
    },
    place(bar) {
      const vars = {
        '--menu-right': bar ? `${String(bar.menuRight)}px` : '',
        '--menu-bottom': bar ? `${String(bar.menuBottom)}px` : '',
      }
      for (const node of [menu, panel])
        for (const [k, v] of Object.entries(vars)) node.style.setProperty(k, v)
    },
    get open() {
      return isOpen()
    },
    close() {
      set(false)
    },
  }
}
