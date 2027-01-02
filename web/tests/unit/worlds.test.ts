// The harness reads tools/worlds.py's output (specs/towns-and-stalls.md §8). These pin the
// world-4 numbers in specs/harness.md §7 acceptance 4 and the shape the screens rely on.
import { describe, expect, it } from 'vitest'
import { WORLDS, allStalls, findStall, findTown, findWorld } from '../../src/data/worlds.ts'

describe('world data', () => {
  it('lists worlds 1 to 12 in order', () => {
    expect(WORLDS.worlds.map((w) => w.world)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  })

  it('has 344 skills in all', () => {
    expect(WORLDS.worlds.reduce((n, w) => n + w.skills.length, 0)).toBe(344)
  })

  it('world 4: 5 towns, 29 stalls, 9 open on arrival, 4 roads and 4 links between towns', () => {
    const w4 = findWorld(WORLDS, 4)
    expect(w4?.map?.towns).toHaveLength(5)
    expect(w4 && allStalls(w4)).toHaveLength(29)
    expect(w4 && allStalls(w4).filter((s) => s.open_on_arrival)).toHaveLength(9)
    expect(w4?.map?.roads).toHaveLength(4)
    expect(w4?.map?.links).toHaveLength(4)
  })

  it('TS-01: world 4 has one stall per skill, and a second that shares the Surveyor’s Tent’s', () => {
    const w4 = findWorld(WORLDS, 4)
    const skills = new Set(w4?.skills.map((s) => s.id))
    const stallSkills = w4 ? allStalls(w4).map((s) => s.skill) : []
    expect(new Set(stallSkills)).toEqual(skills)
    expect(stallSkills).toHaveLength(skills.size + 1)
    expect(w4 && findStall(w4, 'slide-repair')?.stall.skill).toBe(w4 && findStall(w4, 'surveyors-tent')?.stall.skill) // prettier-ignore
  })

  it('every stall link names a stall in the same world', () => {
    for (const w of WORLDS.worlds) {
      for (const s of allStalls(w)) {
        for (const id of [...s.needs, ...s.leads_to]) expect(findStall(w, id)).toBeDefined()
        // Each of the two says so: a second stall of a skill leads nowhere, as its `needs` go to the first.
        for (const id of s.leads_to) expect(findStall(w, id)?.stall.needs).toContain(s.id)
      }
      for (const r of [...(w.map?.roads ?? []), ...(w.map?.links ?? [])]) {
        expect(findTown(w, r.from_town)).toBeDefined()
        expect(findTown(w, r.to_town)).toBeDefined()
      }
    }
  })

  it('TG-27: every toy and puzzle has an opening line of its own: something to do, in at most eight words. A tiny touch and a prank have none', () => {
    const games = WORLDS.worlds.flatMap((w) => w.map?.towns ?? []).flatMap((t) => t.games ?? [])
    expect(games).toHaveLength(70)
    const said = games.filter((g) => g.kind === 'toy' || g.kind === 'puzzle')
    expect(new Set(said.map((g) => g.opening)).size).toBe(28)
    for (const g of games) if (!said.includes(g)) expect(g.opening).toBeNull()
    for (const g of said)
      expect(g.opening).toMatch(/^[A-Z][a-z]+(,? [a-z]+(’t)?|\. [A-Z][a-z]+){2,7}$/)
  })

  it('worlds 4 and 9 have a map so far', () => {
    expect(WORLDS.worlds.filter((w) => w.map).map((w) => w.world)).toEqual([4, 9])
  })
})
