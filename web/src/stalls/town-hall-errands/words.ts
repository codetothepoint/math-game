// specs/stalls/w04-town-hall-errands.md §2, §3 and §5: every word the Harvest Festival shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import type { Bit } from '../shop/board.ts'
import {
  bestFor,
  costOf,
  endOf,
  isRight,
  judge,
  type Festival,
  type Group,
  type Load,
  type Plan,
  type Result,
  type Ware,
} from './rounds.ts'

export const many = (n: number, one: string, more = `${one}s`): string =>
  `${String(n)} ${n === 1 ? one : more}`

/** HF-40: the job itself, which stays there until Submit. */
export const OPENING = 'Give every guest a seat.'
export const ASKS = {
  one: 'Give every guest a seat and a slice of pie.',
  two: 'Give every guest a seat and 2 slices of pie.',
  some: 'A seat for every guest, and pie for those who want it.',
  ages: 'A seat for everyone. Grown-ups eat 2 slices, children 1.',
  full: 'Fill every seat, and have enough pie for everyone.',
} as const
export const moreThan = (last: number): string =>
  `Last year ${String(last)} guests came. Host more, all with seats and pie.`
export function openingOf(f: Festival): string {
  if (f.job === 'both') return moreThan(f.last)
  if (f.job === 'invite') return ASKS.full
  if (!f.slices) return OPENING
  if (f.noPie) return ASKS.some
  if (f.child !== f.slices) return ASKS.ages
  return f.slices === 1 ? ASKS.one : ASKS.two
}
/** HF-20. */
export const RESULT: Readonly<Record<Result, string>> = {
  happy: 'Yes. Everybody is happy.',
  full: 'Yes. Every seat is full, and everyone ate.',
  more: 'Yes. That’s more than last year.',
  seats: 'Not yet. There aren’t enough seats.',
  pie: 'Not yet. There isn’t enough pie.',
  neither: 'Not yet. You need more seats and more pie.',
  empty: 'Not yet. Some seats are empty.',
  fewer: 'Not yet. More came last year.',
}
/** HF-23: what is beside Next after a miss. */
export const CHANGE = 'Change it'

/** HF-41: the names of things. */
export const LABEL = {
  coming: 'Who’s coming',
  purse: 'Your purse',
  market: 'Market: tap to buy',
  invite: 'Guests: tap to invite',
  undo: 'To undo, tap it above',
  buyHere: 'What you buy goes here',
  bothHere: 'What you buy and who you invite go here',
  here: 'here already',
  coins: 'coins',
} as const
export const wareName = ({ need, size }: Ware): string =>
  need === 'seat' ? `${String(size)} seats` : `${String(size)} slices`
export const coins = (n: number): string => many(n, 'coin')
export const purseLine = (n: number, all: number): string => coins(n) + (n === all ? '' : ' left')
const PEOPLE = { grown: 'grown-ups', child: 'children' } as const
export const loadName = ({ size, who }: Load): string => `${String(size)} ${PEOPLE[who]}`
export const eatsLine = ({ eats }: Load): string => `eat ${many(eats, 'slice')} each`
export const leftLine = (n: number, how: Load['how']): string =>
  n > 0 ? `${many(n, how)} waiting` : 'none waiting'
/** The same, beside a picture of what is left. */
export const leftShort = (n: number): string => (n > 0 ? `${String(n)} waiting` : 'none waiting')
/** What a card of the story says, in its rows. */
export function groupLines({ how, many: n, each }: Group): readonly string[] {
  switch (how) {
    case 'wagon':
    case 'boat':
      return [`${many(n, how)} like this,`, `${String(each)} guests in each`]
    case 'foot':
      return [`${many(n, 'guest')} on foot`]
    case 'grown':
      return [many(n, 'grown-up')]
    case 'child':
      return [many(n, 'child', 'children')]
  }
}
/** And in one row, where there is no room for two under the picture. */
export const groupLine = (g: Group): string =>
  g.how === 'wagon' || g.how === 'boat'
    ? `${many(g.many, g.how)}, ${String(g.each)} in each`
    : groupLines(g).join(' ')
export const noteOf = (f: Festival): string =>
  f.away
    ? `${String(f.away)} guests stay home`
    : f.chairs
      ? `${String(f.chairs)} guests bring a chair`
      : f.noPie
        ? `${String(f.noPie)} guests don’t want pie`
        : ''
/** HF-12: what the shop says when something can't be done. */
export const CANT = {
  dear: (cost: number, left: number): string =>
    `That costs ${coins(cost)}. You have ${String(left)}.`,
  coming: 'They are all coming already.',
  room: 'There is no more room.',
  stays: 'That was here already. It stays.',
} as const

/** HF-21: what came of it, in numbers. `ok`: that part is right; null for a row that only helps. */
export interface Why {
  readonly ok: boolean | null
  readonly text: string
}
export function whyOf(f: Festival, p: Plan): Why[] {
  const e = endOf(f, p)
  const how = judge(f, p)
  const [noSeat, noPie] = [e.seats - e.gotSeats, e.slices - e.gotSlices]
  const came = f.chairs
    ? `${String(e.guests)} guests came, ${String(f.chairs)} with a chair.`
    : how === 'more'
      ? `${String(e.guests)} guests came, ${String(f.last)} last year.`
      : `${String(e.guests)} guests came.`
  const pie = f.job !== 'shop' || f.slices > 0
  const rows: Why[] = [
    {
      ok: noSeat <= 0 && how !== 'empty',
      text:
        noSeat > 0
          ? `${came} Only ${String(e.gotSeats)} seats: ${String(noSeat)} had to stand.`
          : how === 'empty'
            ? `${came} You had ${String(e.gotSeats)} seats: ${many(-noSeat, 'is', 'are')} empty.`
            : `${came} You had ${String(e.gotSeats)} seats.`,
    },
  ]
  if (pie)
    rows.push({
      ok: noPie <= 0,
      text:
        noPie > 0
          ? `They wanted ${String(e.slices)} slices. You had ${String(e.gotSlices)}: ${String(noPie)} too few.`
          : `They ate ${String(e.slices)} slices. You had ${String(e.gotSlices)}.`,
    })
  if (noPie > 0 && (f.job !== 'shop' || f.child !== f.slices))
    rows.push({ ok: null, text: 'Grown-ups eat 2 slices each, and children 1.' })
  if (how === 'fewer') rows.push({ ok: false, text: `Last year ${String(f.last)} came.` })
  if (f.job !== 'invite' && isRight(how))
    rows.push({
      ok: true,
      text:
        f.job === 'shop' && costOf(f, p) === bestFor(f).cost
          ? 'No other plan costs less.'
          : `You have ${coins(f.purse - costOf(f, p))} left.`,
    })
  return rows
}

// ── for a screen reader ──
const thing = ({ need, size }: Ware): string =>
  need === 'seat' ? `a table with ${String(size)} seats` : `a pie of ${String(size)} slices`
export const NAME = {
  buy: (w: Ware): string => `Buy ${thing(w)} for ${coins(w.cost)}`,
  back: (w: Ware): string => `Give back ${thing(w)}`,
  invite: (l: Load): string => `Invite a ${l.how} of ${loadName(l)}, who ${eatsLine(l)}`,
  home: (l: Load): string => `Send back a ${l.how} of ${loadName(l)}`,
  /** The story. What is wanted is in the opening line. */
  story(f: Festival): string {
    const here = f.wares.flatMap((w, i) =>
      f.have[i]
        ? [`${many(f.have[i], w.need === 'seat' ? 'table' : 'pie')} of ${wareName(w)}`]
        : [],
    )
    return [
      ...f.groups.map((g) => groupLines(g).join(' ').replace(' like this,', ' with')),
      noteOf(f),
      ...f.loads.map(
        (l) => `${many(l.wait, l.how)} of ${loadName(l)}, who ${eatsLine(l)}, can be invited`,
      ),
      here.length ? `Here already: ${here.join(', ')}` : '',
      f.job === 'invite' ? '' : `Your purse has ${coins(f.purse)}`,
    ]
      .filter(Boolean)
      .map((s) => `${s}.`)
      .join(' ')
  },
  /** What stands there now. It gives no total: that is the player's to work out. */
  holds(f: Festival, p: Plan): string {
    const all = [
      ...f.wares.flatMap((w, i) =>
        p.buy[i]
          ? [`${many(p.buy[i], w.need === 'seat' ? 'table' : 'pie')} of ${wareName(w)}`]
          : [],
      ),
      ...f.loads.flatMap((l, i) =>
        p.ask[i] ? [`${many(p.ask[i], l.how)} of ${loadName(l)}`] : [],
      ),
    ]
    const left = f.job === 'invite' ? '' : ` ${purseLine(f.purse - costOf(f, p), f.purse)}.`
    return `${all.length ? all.join(', ') : 'Nothing yet'}.${left}`
  },
  end: (f: Festival, p: Plan): string =>
    whyOf(f, p)
      .map((w) => w.text)
      .join(' '),
}

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'One step, then the next',
      text: '3 boats bring 5 ducks each: 15. Then 2 more swim in: 17.',
    },
    {
      head: 'Share them out',
      text: 'A nest holds 4 ducks. 17 ÷ 4 is 4 full nests, and 1 duck left.',
    },
    {
      head: 'What about the last one?',
      text: 'That duck needs a nest too. So it takes 5 nests.',
    },
    {
      head: 'Or mix the sizes',
      text: 'A small nest holds 2. So 4 big nests and a small one have room for all 17.',
    },
  ],
  [
    {
      head: 'The remainder',
      text: 'What is left after sharing is the *remainder*. 17 ÷ 4 = 4 R 1.',
    },
    {
      head: 'It depends what you ask',
      text: 'How many full nests? 4. Nests for everyone? 5. Ducks left over? 1.',
    },
    {
      head: 'Does it make sense?',
      text: '17 is near 16, and 16 ÷ 4 = 4. So about 4 or 5 nests is right, and 40 can’t be.',
    },
  ],
]

/** HF-46, EW-04. */
export const REAL = {
  title: 'Does anybody really forget the last bus?',
  cards: [
    {
      head: '1,128 soldiers',
      text: '36 fit on a bus. How many buses? In 1982, 13-year-olds all over the country were asked.',
    },
    {
      head: 'Most of them could divide',
      text: '7 in 10 did the division: 31, and 12 left over.',
    },
    {
      head: 'But the last 12?',
      text: 'Few of them said 32. The rest left 12 soldiers standing there.',
    },
  ],
  foot: ['A number is only an answer once it fits the story.'],
} as const
/** The same line, after what the bigger table of this round holds (EW-04). */
export function footOf(f: Festival): Bit[] {
  const given = { fill: '#fff3c4', ink: '#3a2c3f' }
  const seats = f.wares.filter((w) => w.need === 'seat').at(-1)?.size ?? 0
  return [
    { chip: '36', ...given },
    ' fit on a bus, and ',
    { chip: String(seats), ...given },
    ` at a table here. ${REAL.foot[0]}`,
  ]
}
