// The people of the sample town, drawn in code. One puppet draws anyone, from any side, at any point of a step.
// Units: about 106 high for a grown-up, feet at (0,0), y up is negative. Light comes from the upper left, as in the Bakery.
import { makeThings } from './carry.js'
import { makeWear } from './wear.js'
export const People = (() => {
  const TAU = Math.PI * 2,
    SIN = 0.53 // SIN: how much "nearer" shows as "lower" from the town's camera
  const SKIN = {
    // base, shade, line, blush
    ada: ['#a35d3f', '#7f432c', '#3b140b', '#d45d50'],
    deep: ['#7b4a33', '#5c3423', '#2d120a', '#b8564a'],
    tan: ['#c98a5e', '#a56a43', '#532a15', '#dd7560'],
    olive: ['#e0ae80', '#bd8759', '#6a3a1f', '#e58370'],
    fair: ['#f4cfae', '#d8a581', '#7b4630', '#ef9583'],
    gold: ['#edc396', '#cc9a69', '#70432a', '#ea8f7c'],
  }
  let fine = 1 // finer lines when a figure is drawn big
  const ink = (c, col, w = 2.4) => {
    c.strokeStyle = col
    c.lineWidth = w * fine
    c.lineJoin = c.lineCap = 'round'
    c.stroke()
  }
  const P = (d) => new Path2D(d)
  const fill = (c, p, f) => {
    c.fillStyle = f
    if (p) c.fill(p)
    else c.fill()
  }
  const line = (c, d, col, w) => {
    c.strokeStyle = col
    c.lineWidth = w < 2.75 ? w * fine : w
    c.lineJoin = c.lineCap = 'round'
    c.stroke(typeof d === 'string' ? P(d) : d)
  }
  const pen = { line, ink, fill, P, fine: () => fine },
    wear = makeWear(pen),
    things = makeThings(pen)
  const rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647
  function scallop(cx, cy, r, n, rot = 0) {
    let d = ''
    for (let i = 0; i <= n; i++) {
      const a = rot + (i / n) * TAU,
        x = (cx + Math.cos(a) * r).toFixed(1),
        y = (cy + Math.sin(a) * r).toFixed(1),
        q = ((r * 3.5) / n).toFixed(1)
      d += i ? `A${q} ${q} 0 0 1 ${x} ${y}` : `M${x} ${y}`
    }
    return d + 'z'
  }
  // a capsule limb with an outline
  function limb(c, x0, y0, x1, y1, x2, y2, w, col, lineCol, shade) {
    const p = new Path2D()
    p.moveTo(x0, y0)
    p.quadraticCurveTo(x1, y1, x2, y2)
    line(c, p, lineCol, w + 4.6 * fine)
    line(c, p, col, w)
    if (shade) {
      c.save()
      c.translate(w * 0.2, w * 0.14)
      line(c, p, shade, w * 0.5)
      c.restore()
      c.save()
      c.translate(-w * 0.12, -w * 0.06)
      line(c, p, col, w * 0.7)
      c.restore()
    }
  }

  // Head outline: front, three-quarter, side. All face right; the caller mirrors.
  const HEAD = {
    0: 'M-24 -12C-24 -27 -13 -35 0 -35S24 -27 24 -12V-2C23.4 10 13 19.5 0 19.5S-23.4 10 -24 -2z',
    1: 'M-23.5 -12C-23.5 -27 -12 -35 1 -35S24.5 -27 24.6 -12L25 -3C24.6 9 17 19.3 5 19.5C-8 19.5 -23 11 -23.5 -2z',
    2: 'M-23 -12C-23 -27 -12 -35 1 -35S23 -28 23.8 -13L24.4 -7C27.2 -4 28.6 -1.6 28 .2C27.6 1.4 25.6 1.8 24.8 2C24.6 9 22 18.6 11 19.4C-6 20 -22.6 11 -23 -2z',
  }

  function eye(c, x, y, k, L, blink, side) {
    // k squashes the far eye
    if (blink) {
      line(c, `M${x - 6 * k} ${y}q${6 * k} 4.5 ${12 * k} 0`, L, 2.4)
      return
    }
    c.save()
    c.translate(x, y)
    c.scale(k, 1)
    c.beginPath()
    c.ellipse(0, 0, 6.6, 6.4, 0, 0, TAU)
    fill(c, 0, '#fff')
    c.save()
    c.clip()
    const px = side * 1.7
    c.beginPath()
    c.arc(px, 0.5, 4.7, 0, TAU)
    fill(c, 0, L)
    c.beginPath()
    c.arc(px - 1.6, -1.3, 1.6, 0, TAU)
    fill(c, 0, '#fff')
    c.restore()
    line(c, 'M-7.2 -1.2C-6 -5 -3.5 -6.8 0 -6.8S6 -5 7.2 -1.2', L, 2.2)
    c.restore()
  }

  function face(c, s, v, o) {
    const sk = SKIN[s.skin],
      L = '#190c0a',
      brow = s.brow || s.hair || '#260d08',
      m = '#4a1b10',
      glad = o.mood === 'glad',
      sigh = o.mood === 'sigh',
      hm = o.mood === 'hm'
    const at = [
        [[-11.8, 1], [11.8, 1], 0, 0],
        [[-3, 1], [16.4, 0.74], 1, 7.6],
        [[10.5, 0.8], null, 1.2, 16.5],
      ][v],
      [a, b, look, cx] = at,
      ey = -3,
      wrinkle = s.old
    // blush
    c.fillStyle = sk[3]
    c.globalAlpha = 0.75
    for (const [x, rx] of v === 0
      ? [
          [-14.6, 4.4],
          [14.6, 4.4],
        ]
      : v === 1
        ? [
            [-7, 4.6],
            [20.5, 2.6],
          ]
        : [[11, 4.2]]) {
      c.beginPath()
      c.ellipse(x, 6.4, rx, 2.9, 0, 0, TAU)
      c.fill()
    }
    c.globalAlpha = 1
    eye(c, a[0], ey, a[1], L, o.blink || sigh, look)
    if (b) eye(c, b[0], ey, b[1], L, o.blink || sigh, look)
    const by = ey - 11.4 - (glad ? 1.4 : 0)
    for (const e of [a, b])
      if (e) {
        const d = v === 0 ? (e === a ? 1 : -1) : 1,
          x = e[0] + (v === 0 ? d * 1.7 : 0)
        line(
          c,
          `M${x - d * 4.6 * e[1]} ${by + 2.5}q${d * 4 * e[1]} -4.4 ${d * 9.2 * e[1]} -2.4`,
          brow,
          s.thickBrow ? 3.6 : 2.8,
        )
      }
    if (s.lash)
      for (const [e, d] of v === 0
        ? [
            [a, -1],
            [b, 1],
          ]
        : [[a, -1]])
        if (!o.blink) line(c, `M${e[0] + d * 6.8 * e[1]} ${ey - 2}l${d * 2.6} -1.6`, L, 1.9)
    if (s.glasses) {
      for (const e of [a, b])
        if (e) {
          c.beginPath()
          c.ellipse(e[0], ey + 0.4, 8.4 * e[1], 8.4, 0, 0, TAU)
          line(
            c,
            ((p) => {
              p.ellipse(e[0], ey + 0.4, 8.4 * e[1], 8.4, 0, 0, TAU)
              return p
            })(new Path2D()),
            s.glasses,
            1.8,
          )
        }
      if (b)
        line(
          c,
          `M${a[0] + 8.2} ${ey - 1}Q${(a[0] + b[0]) / 2} ${ey - 3} ${b[0] - 8.2 * b[1]} ${ey - 1}`,
          s.glasses,
          1.8,
        )
    }
    if (v < 2) line(c, `M${cx - 2.4} 2.8q-2 3.6 1.4 4`, sk[1], 1.8)
    if (wrinkle)
      for (const e of [a, b])
        if (e) line(c, `M${e[0] - 3 * e[1]} ${ey + 8.6}q${3 * e[1]} 1.6 ${6 * e[1]} 0`, sk[1], 1.2)
    const mx = v === 2 ? 16.5 : cx,
      my = 11,
      w = v === 2 ? 0.6 : v === 1 ? 0.85 : 1
    if (glad) {
      const p = P(
        `M${mx - 8 * w} ${my - 1.6}Q${mx} ${my + 0.6} ${mx + 8 * w} ${my - 1.6}Q${mx + 6 * w} ${my + 6.4} ${mx} ${my + 6.4}T${mx - 8 * w} ${my - 1.6}z`,
      )
      fill(c, p, '#5a1a14')
      c.save()
      c.clip(p)
      c.fillStyle = '#fff'
      c.fillRect(mx - 9, my - 3, 18, 4.2)
      c.fillStyle = '#d45d50'
      c.beginPath()
      c.ellipse(mx, my + 6.6, 4 * w, 2.6, 0, 0, TAU)
      c.fill()
      c.restore()
      line(c, p, m, 1.8)
    } else if (sigh) {
      // a long breath out
      c.beginPath()
      c.ellipse(mx, my + 1.4, 2.9 * w, 2.3, 0, 0, TAU)
      fill(c, 0, '#5a1a14')
      ink(c, m, 1.6)
    } else if (hm)
      line(c, `M${mx - 5 * w} ${my + 1.9}Q${mx} ${my + 0.2} ${mx + 5 * w} ${my + 1.7}`, m, 1.9)
    else line(c, `M${mx - 6 * w} ${my - 0.6}Q${mx} ${my + 4.4} ${mx + 6 * w} ${my - 0.8}`, m, 1.9)
    if (s.moustache) {
      const q = P(
        `M${mx} 6.6q${-4 * w} -2.6 ${-8 * w} 1.2q${-2.4 * w} 2.4 ${-4 * w} 1.4q${2 * w} 4.4 ${7 * w} 2.6q${3.4 * w} -1.2 ${5 * w} -2.6q${1.6 * w} 1.4 ${5 * w} 2.6q${5 * w} 1.8 ${7 * w} -2.6q${-1.6 * w} 1 ${-4 * w} -1.4q${-4 * w} -3.8 ${-8 * w} -1.2z`,
      )
      fill(c, q, s.moustache)
      line(c, q, s.hairLine || '#4a3a35', 1.6)
    }
  }
  // the edge of the hair over the face for each view: a hole the face shows through
  const WINDOW = {
    round: [
      'M-19.5 24V0C-20 -14 -14 -20.5 -1.5 -21.5Q0 -24 1.5 -21.5C14 -20.5 20 -14 19.5 0V24z',
      'M-12.5 24V3C-14 -9 -9 -18.5 4 -20.5C10 -21.6 18 -21 30 -17V24z',
      'M-3 24V4C-6 -4 -4 -14 6 -18C13 -20.6 24 -20 34 -15V24z',
      'M22 24V6q1.4 -9 10 -12V24z',
    ],
    fringe: [
      'M-19 24V-8Q-17 -13 -11 -12.4Q-5.5 -11.2 -.5 -13.4Q7 -11 11 -12.6Q17.5 -13 19 -8V24z',
      'M-11.5 24V-4Q-11 -12 -4 -12.4Q3 -11 8 -13.4Q17 -11.4 30 -14V24z',
      'M-2 24V-2Q-3 -11 4 -12.4Q15 -11 34 -13V24z',
      'M22 24V4q1.4 -9 10 -12V24z',
    ],
    scarf: [
      'M-17.5 5C-18.5 -12 -12 -20.5 0 -20.5S18.5 -12 17.5 5C16 13.5 9 17.6 0 17.6S-16 13.5 -17.5 5z',
      'M-10 4C-11.5 -10 -5 -20 7 -20S25 -12 23.4 4C22 13.5 16 17.6 8 17.6S-8.6 13 -10 4z',
      'M0 4C-2 -9 5 -18.6 14 -18.6Q26 -18 34 -9V6Q27 17.4 16 17.4C8 17.4 1 12 0 4z',
      null,
    ],
  }
  const HAIRCAP = [
    'M-25.6 4C-28 -20 -18 -37.6 0 -37.6S28 -20 25.6 4Q24 10 19 9V24H-19V9Q-24 10 -25.6 4z',
    'M-25.4 6C-28 -20 -17 -37.6 1 -37.6C17 -37.6 27 -26 26 -10L25 24H-12V8Q-16 13 -20 12Q-24.4 11 -25.4 6z',
    'M-25 8C-27.4 -20 -16 -37.6 1 -37.6C15 -37.6 25.6 -29 25 -14V24H-3V6Q-8 15 -14 14.6Q-24 14 -25 8z',
    'M-25.4 5C-28 -20 -18 -37.6 0 -37.6S28 -20 25.6 2Q25 8 20 10Q10 16 0 16T-20 11Q-25 9 -25.4 5z',
    'M-25.6 5C-28 -20 -18 -37.6 0 -37.6S28 -20 25.6 5Q25 11 18 12.6Q9 16 0 16T-18 12.6Q-25 11 -25.6 5z',
  ]

  function head(c, s, o, view, hx, hy) {
    // view 0 front, 1 three-quarter, 2 side, 3 three-quarter back, 4 back; faces right
    const sk = SKIN[s.skin],
      H = s.hair || '#1d1413',
      HL = s.hairLine || '#0f0908',
      HI = s.hairHi || '#4a3733',
      phi = (view * Math.PI) / 4,
      q = rnd(5)
    c.save()
    c.translate(hx, hy)
    c.rotate(o.tilt || 0)
    const at = (az, r, y) => {
      const a = phi + az
      return { x: r * Math.sin(a), y: y + Math.cos(a) * r * 0.18, d: Math.cos(a) }
    }
    const extras = []
    if (s.style === 'puffs')
      for (const az of [-1.45, 1.45])
        extras.push({
          ...at(az, 31, -29),
          draw(x, y) {
            const p = P(scallop(x, y, 15.5, 11, 0.2))
            fill(c, p, H)
            line(c, p, HL, 2)
            let d = ''
            for (let i = 0; i < 8; i++) {
              const a = q() * 6.28,
                r = 3 + q() * 9,
                X = x + Math.cos(a) * r,
                Y = y + Math.sin(a) * r
              d += `M${X - 2.4} ${Y}a2.4 2.4 0 0 1 4.8 .3`
            }
            line(c, d, HI, 1.4)
            line(c, `M${x - 11} ${y - 6}q2.4 -5 7 -6.4`, '#6b524d', 1.9)
            line(c, `M${x * 0.72 - 4} ${y + 9.5}q4 3 8 -1`, '#c0392f', 2.6)
            if (az > 0 && s.flour) {
              c.fillStyle = '#fff'
              const g = rnd(7)
              for (let i = 0; i < 34; i++) {
                const a = g() * 6.28,
                  r = g() * 8.5
                c.globalAlpha = 0.7 + 0.3 * g()
                c.beginPath()
                c.arc(
                  x - 2 + Math.cos(a) * r,
                  y - 3 + Math.sin(a) * r * 0.8,
                  0.5 + g() * 1.1 * (1.4 - r / 9),
                  0,
                  TAU,
                )
                c.fill()
              }
              c.globalAlpha = 1
            }
          },
        })
    if (s.style === 'bun')
      extras.push({
        ...at(Math.PI, 13, -38),
        d: -0.1,
        draw(x, y) {
          c.beginPath()
          c.ellipse(x, y, 10.5, 9.5, 0, 0, TAU)
          fill(c, 0, H)
          ink(c, HL, 2.2)
          line(c, `M${x - 6} ${y - 1}q5 -6 11 -3`, HI, 1.7)
        },
      })
    for (const az of s.style !== 'braid' ? [] : s.two ? [-1.9, 1.9] : [Math.PI + 0.5])
      extras.push({
        ...at(az, s.two ? 21 : 17, 0),
        draw(x, y) {
          for (let i = 0; i < (s.braid || 4); i++) {
            c.beginPath()
            c.ellipse(x + Math.sin(i) * 0.8, y + 12 + i * 8, 5.8 - i * 0.5, 5.4, 0, 0, TAU)
            fill(c, 0, H)
            ink(c, HL, 2)
          }
          line(c, `M${x - 3} ${y + 8.5 + (s.braid || 4) * 8}h6`, '#e0403f', 3)
        },
      })
    if (s.style === 'tail')
      extras.push({
        ...at(Math.PI, 24, -14),
        draw(x, y) {
          const b = o.sway || 0,
            p = P(
              `M${x - 5} ${y - 9}C${x - 15} ${y - 3} ${x - 14 + b} ${y + 17} ${x - 3 + b} ${y + 27}C${x + 10 + b} ${y + 17} ${x + 14} ${y - 2} ${x + 5} ${y - 9}z`,
            )
          fill(c, p, H)
          line(c, p, HL, 2.2)
          line(c, `M${x - 6} ${y + 1}q-3 8 .5 14`, HI, 1.7)
          line(c, `M${x - 4} ${y - 8}h8`, s.tie || '#5ea4d8', 4)
        },
      })
    if (s.style === 'afro') {
      const p = P(scallop(0, -15, 34, 16, 0.1))
      fill(c, p, H)
      line(c, p, HL, 2.2)
      let d = ''
      for (let i = 0; i < 16; i++) {
        const a = q() * 6.28,
          r = 22 + q() * 9,
          X = Math.cos(a) * r,
          Y = -15 + Math.sin(a) * r
        d += `M${X - 2.4} ${Y}a2.4 2.4 0 0 1 4.8 .3`
      }
      line(c, d, HI, 1.4)
    }
    if (s.style === 'bob') {
      const p =
        view < 3
          ? P(
              [
                'M-28 12C-32 -20 -20 -38 0 -38S32 -20 28 12Q24 17 15 15H-15Q-24 17 -28 12z',
                'M-29 13C-32 -20 -20 -38 0 -38S28 -20 24 10Q0 18 -12 17Q-24 18 -29 13z',
                'M-28 13C-31 -20 -18 -38 1 -38S20 0 10 13Q-6 20 -28 13z',
              ][view],
            )
          : null
      if (p) {
        fill(c, p, H)
        line(c, p, HL, 2.4)
      }
    }
    for (const e of wear.hangs(s, at, o.sway))
      extras.push({ ...e, draw: (x, y) => e.draw(c, x, y) })
    extras.filter((e) => e.d < 0).forEach((e) => e.draw(e.x, e.y))
    // the head itself
    const hp = P(HEAD[view > 2 ? 0 : view])
    fill(c, hp, sk[0])
    c.save()
    c.clip(hp)
    c.fillStyle = sk[1]
    c.globalAlpha = 0.55
    c.fill(P('M13 -36C22 -20 22 4 8 21L40 30V-36z'))
    c.globalAlpha = 1
    c.restore()
    line(c, hp, sk[2], 2.5)
    // ears
    if (!['scarf'].includes(s.style) && !s.noEar)
      for (const az of [-Math.PI / 2, Math.PI / 2]) {
        const a = phi + az,
          d = Math.cos(a)
        if (d < -0.05 && view > 0) continue
        const x = Math.sin(a) * (view === 0 || view === 4 ? 24.5 : 21),
          near = Math.abs(x) < 22
        o.ears = o.ears || []
        const p = new Path2D()
        p.ellipse(x, 1, near ? 4.8 : 4, 6.2, 0, 0, TAU)
        const dr = () => {
          fill(c, p, sk[0])
          line(c, p, sk[2], 2.2)
          line(c, `M${x - 1} ${-1}q2.6 1 1 4`, sk[1], 1.6)
        }
        ;(o.late = o.late || []).push(dr)
      }
    c.save()
    c.clip(hp)
    if (view < 3) face(c, s, view, o)
    c.restore()
    if (s.beard && view < 4) {
      const p = P(
        [
          'M-24.5 -2C-20 4 -15 5 -11 5.4Q0 1.5 11 5.4C15 5 20 4 24.5 -2C25.5 12 14 24.5 0 24.5S-25.5 12 -24.5 -2z',
          'M-13 -3C-10 4 -6 6 -2 5.6Q8 1.6 17 5.4Q22 4.6 25.6 0C26.6 12 17 24.5 5 24.5C-7 24.5 -14 13 -13 -3z',
          'M1 -3C4 4 8 6 12 5.6Q19 3.6 25 5C26.6 14 21 24.5 12 24.5C2 24.5 0 12 1 -3z',
          'M19 2q3 3 6.4 -2Q26 11 17 18z',
        ][view],
      )
      c.save()
      if (s.trim) {
        c.translate(0, 4.6)
        c.scale(0.97, 0.8)
      }
      fill(c, p, s.beard)
      line(c, p, s.hairLine || '#7c3512', 2.2)
      if (view < 3) {
        const mx = [0, 8, 17.5][view],
          w = [1, 0.85, 0.6][view]
        // No smile for somebody who isn't smiling: a breath out, or a mouth that turns down.
        if (o.mood === 'hm')
          line(c, `M${mx - 5.4 * w} 13.4Q${mx} 11.2 ${mx + 5.4 * w} 13.3`, '#5a1a14', 2.6)
        const g = P(
          o.mood === 'sigh'
            ? `M${mx - 3 * w} 12a${3 * w} 2.4 0 1 0 ${6 * w} 0a${3 * w} 2.4 0 1 0 ${-6 * w} 0z`
            : `M${mx - 6 * w} 9.6Q${mx} 12 ${mx + 6 * w} 9.6Q${mx + 4 * w} 15 ${mx} 15T${mx - 6 * w} 9.6z`,
        )
        if (o.mood !== 'hm') fill(c, g, '#5a1a14')
      }
      c.restore()
    }
    // hair over the head
    if (s.style !== 'bald') {
      const hv = s.neat && view === 3 ? 4 : view,
        win = WINDOW[s.style === 'scarf' ? 'scarf' : s.fringe ? 'fringe' : 'round'][hv] || '',
        cap =
          s.style === 'scarf'
            ? [
                'M-27 6C-29 -20 -18 -38 0 -38S29 -20 27 6Q26 22 14 27H-14Q-26 22 -27 6z',
                'M-27 8C-29 -20 -17 -38 2 -38S29 -18 27 6Q25 22 14 27H-13Q-26 22 -27 8z',
                'M-26 8C-28 -20 -16 -38 2 -38C18 -38 27 -26 25.6 -8Q27 14 18 24Q10 28 -8 27Q-25 22 -26 8z',
                'M-27 8C-29 -20 -18 -38 0 -38S29 -20 27 6Q26 22 14 27H-14Q-26 22 -27 8z',
                'M-27 8C-29 -20 -18 -38 0 -38S29 -20 27 8Q26 22 14 27H-14Q-26 22 -27 8z',
              ][view]
            : HAIRCAP[hv]
      c.save()
      if (s.neat && view < 3) {
        // none of it in front of the face
        const cl = new Path2D(),
          x = [-18.6, -11.6, -2.2][view],
          top = s.fringe ? -12.6 : s.hat === 'round' ? -22 : -16.4
        cl.rect(-80, -90, 160, 180)
        cl.rect(x, 0, view ? 90 : 37.2, 60)
        if (view) cl.rect([0, 21, 17][view], top, 60, -top)
        c.clip(cl, 'evenodd')
      }
      const both = new Path2D()
      both.addPath(P(cap))
      if (win) both.addPath(P(win))
      c.save()
      if (s.style !== 'scarf' && view < 3) {
        const cl = new Path2D()
        cl.rect(
          -40,
          -60,
          80,
          s.style === 'bob' ? 74 : s.long ? 70 : view === 0 ? 58 : s.neat ? 66 : 72,
        )
        c.clip(cl)
      }
      c.fillStyle = H
      c.save()
      c.clip(P(cap))
      c.fill(both, 'evenodd')
      c.restore()
      c.save()
      const cw = new Path2D()
      cw.addPath(P(cap))
      c.clip(cw)
      if (win) {
        c.save()
        c.clip(P('M-60 -60H60V60H-60z'))
        c.restore()
      }
      c.globalAlpha = 0.35
      c.fillStyle = HL
      const sh = new Path2D()
      sh.addPath(P('M14 -40C24 -22 25 4 16 30L44 30V-40z'))
      if (win) {
        const cl = new Path2D()
        cl.rect(-60, -60, 120, 120)
        cl.addPath(P(win))
        c.clip(cl, 'evenodd')
      }
      c.fill(sh)
      c.globalAlpha = 1
      c.restore()
      // outline of the hair where it meets the face, kept inside the head
      if (win) {
        c.save()
        c.clip(P(cap))
        line(c, P(win), HL, 2.2)
        c.restore()
      }
      const cl2 = new Path2D()
      if (view < 3 && s.style !== 'scarf') {
        cl2.rect(-60, -60, 120, view === 0 ? (s.style === 'bob' ? 73 : 57) : 60 + [0, 9, 8][view])
        c.clip(cl2)
      }
      line(c, P(cap), HL, 2.4)
      c.restore()
      line(c, view === 4 || view === 3 ? 'M-17 -22q5 -9 14 -11' : 'M-18 -20q4 -9 12 -12', HI, 2.2)
      if (s.style === 'puffs') {
        line(
          c,
          view === 0
            ? 'M0 -36V-23'
            : view === 4
              ? 'M0 -36V8'
              : view === 1
                ? 'M8 -36Q11 -30 10 -22'
                : 'M0 0',
          s.part || '#8a4b33',
          1.5,
        )
      }
      if (s.style === 'scarf' && view < 4)
        line(
          c,
          ['M-20 14Q0 30 20 12', 'M-17 17Q4 29 22 10', 'M-14 19Q8 29 21 12', 'M-10 22Q10 24 20 10'][
            view
          ],
          HL,
          1.8,
        )
      c.restore()
    }
    if (s.neat && view < 3) {
      // its ends, cut clean: beside the face, or behind the ear
      const bob = s.style === 'bob',
        d = (
          bob
            ? [
                'M-25.4 -14C-29 -4 -29.6 6 -28 12Q-24 17 -16.4 14.6Q-20 8 -19.4 -5',
                'M-24 -12C-29.6 -2 -30 8 -29 13Q-21 18.4 -9.6 15.6Q-13.4 9 -12.4 -2',
                'M-24 -12C-29 -2 -29.4 8 -28 13Q-14 19.4 -.6 15.4Q-4.4 9 -3 -1',
              ]
            : [
                '',
                'M-25.2 -8C-26 0 -25.8 5 -23 8.4Q-18 11 -13 8Q-13.6 3 -12.4 -3',
                'M-25 -8C-26 0 -25.6 6 -22.4 9.6Q-13 12.6 -4 8.4Q-4.6 3 -3 -3',
              ]
        )[view]
      if (d)
        for (const u of view ? [1] : [1, -1]) {
          c.save()
          c.scale(u, 1)
          fill(c, P(d), H)
          line(c, d, HL, 2.3)
          c.restore()
        }
    }
    ;(o.late || []).forEach((f) => f())
    o.late = null
    if (s.tuft && view < 5) {
      const p = P('M-5 -36C-9 -45 -1 -50 7 -47C3 -45 5 -40 8 -36z')
      fill(c, p, H)
      line(c, 'M-5 -36C-9 -45 -1 -50 7 -47C3 -45 5 -40 8 -36', HL, 2.4)
    }
    if (s.hat === 'straw') {
      const by = -17,
        r = s.brim || 1,
        dy = (r - 1) * 8, // a wide one droops
        lo = by + (view < 3 ? 4 : 9) + dy * 0.3
      const br = P(
          `M${-37 * r} ${by + dy}C${-36 * r} ${by - 9} ${-18 * r} ${by - 12 - dy} 0 ${by - 12 - dy}S${36 * r} ${by - 9} ${37 * r} ${by + dy}C${36 * r} ${by + 7 + dy * 0.6} ${20 * r} ${lo} 0 ${lo}S${-36 * r} ${by + 7 + dy * 0.6} ${-37 * r} ${by + dy}z`,
        ),
        cr = P(
          `M-22 ${by - 3}C-23 -40 -14 -47 0 -47S23 -40 22 ${by - 3}Q0 ${by + 4} -22 ${by - 3}z`,
        )
      fill(c, br, '#f3cf7f')
      line(c, br, '#7d4a0c', 2.4)
      fill(c, cr, '#f7dc98')
      c.save()
      c.clip(cr)
      c.fillStyle = '#d9a94f'
      c.globalAlpha = 0.6
      c.fill(P('M10 -50C20 -36 20 -24 14 -10H40V-50z'))
      c.globalAlpha = 1
      line(c, `M-24 ${by - 8}Q0 ${by - 1} 24 ${by - 8}`, s.band || '#cf6146', 6)
      c.restore()
      line(c, cr, '#7d4a0c', 2.4)
      line(c, 'M-14 -38q4 -5 10 -6', '#fff3cf', 2.2)
    }
    if (s.hat === 'cap') {
      const k = s.capCol || ['#5ea4d8', '#3a78ad', '#16335c'],
        cr = P('M-26 -14C-27 -32 -16 -43 0 -43S27 -32 26 -14Q0 -8 -26 -14z')
      fill(c, cr, k[0])
      c.save()
      c.clip(cr)
      c.fillStyle = k[1]
      c.fill(P('M10 -45C22 -32 22 -20 16 -6H40V-45z'))
      c.restore()
      line(c, cr, k[2], 2.4)
      if (view < 4) {
        const b = P(
          [
            'M-21 -14C-18 -22 18 -22 21 -14C22 -6 -22 -6 -21 -14z',
            'M-6 -13C0 -21 26 -22 34 -14C36 -7 0 -5 -6 -13z',
            'M10 -15C18 -20 38 -19 42 -13C41 -7 14 -9 10 -15z',
            'M22 -16C30 -18 36 -15 36 -12C32 -9 25 -11 22 -16z',
          ][view],
        )
        fill(c, b, k[1])
        line(c, b, k[2], 2.4)
      }
      line(c, 'M-17 -31q4 -6 10 -7.6', '#bfe3f7', 2.2)
      c.beginPath()
      c.arc(0, -43.4, 2.2, 0, TAU)
      fill(c, 0, k[1])
      ink(c, k[2], 1.8)
    }
    if (s.hat === 'officer') {
      // a flat white top over a dark band, with a gold badge and a black peak
      const top = P('M-31 -31C-33 -44 -16 -47 0 -47S33 -44 31 -31Q0 -22 -31 -31z'),
        band = P('M-25 -31Q0 -23 25 -31V-17Q0 -9 -25 -17z')
      fill(c, band, '#2c3f66')
      line(c, band, '#14203a', 2.4)
      line(c, 'M-24 -21Q0 -13 24 -21', '#f1c34a', 2)
      fill(c, top, '#fffdf6')
      c.save()
      c.clip(top)
      c.fillStyle = '#dfe3ea'
      c.fill(P('M12 -48C24 -40 26 -34 20 -26H40V-48z'))
      c.restore()
      line(c, top, '#14203a', 2.4)
      if (view < 4) {
        const peak = P(
          [
            'M-22 -18C-17 -8 17 -8 22 -18C14 -22 -14 -22 -22 -18z',
            'M-6 -16C2 -7 30 -9 35 -16C28 -22 4 -22 -6 -16z',
            'M12 -17C18 -9 36 -10 41 -15C36 -20 18 -22 12 -17z',
            'M23 -18C30 -14 38 -15 39 -17C34 -21 26 -21 23 -18z',
          ][view],
        )
        fill(c, peak, '#2b2f3c')
        line(c, peak, '#12141c', 2.2)
        c.beginPath()
        c.arc([0, 13, 22, 25][view], -25, 3.6, 0, TAU)
        fill(c, 0, '#f1c34a')
        ink(c, '#7a4b04', 1.6)
      }
    }
    if (s.hat === 'visor') {
      const k = s.capCol,
        cr = P('M-26 -12Q0 -24 26 -12V-19Q0 -31 -26 -19z')
      fill(c, cr, k[0])
      line(c, cr, k[2], 2.2)
      if (view < 3) {
        const b = P(
          [
            'M-20 -16C-16 -9 16 -9 20 -16C14 -25 -14 -25 -20 -16z',
            'M-4 -16C2 -8 30 -10 35 -15C28 -24 4 -25 -4 -16z',
            'M12 -17C18 -10 36 -11 41 -14C36 -20 18 -23 12 -17z',
          ][view],
        )
        fill(c, b, k[0])
        line(c, b, k[2], 2.2)
      }
    }
    if (s.hat === 'top') {
      // a silk hat: a tall crown a little narrower at its waist than at its tip, a band, and a brim that dips before and behind and
      // rolls up at the sides
      const by = -22,
        w = [23.6, 24.4, 25.2, 24.4, 23.6][view], // a hat is longer than it is wide
        cx = view === 2 ? 0.6 : 0,
        base = by - (view === 2 ? 3 : 0),
        cr = P(
          `M${cx - w} ${base}C${cx - w + 0.6} -36 ${cx - w + 1.6} -44 ${cx - w - 0.6} -55.5C${cx - w - 0.4} -61.4 ${cx + w + 0.4} -61.4 ${cx + w + 0.6} -55.5C${cx + w - 1.6} -44 ${cx + w - 0.6} -36 ${cx + w} ${base}Q${cx} ${base + 7} ${cx - w} ${base}z`,
        ),
        br = P(
          [
            'M-37 -30.5C-39.6 -28 -36.6 -22.6 -29 -19.6C-20 -16.2 -9 -15.4 0 -15.4S20 -16.2 29 -19.6C36.6 -22.6 39.6 -28 37 -30.5C34.4 -32.4 31 -27.4 22 -26.4H-22C-31 -27.4 -34.4 -32.4 -37 -30.5z',
            'M-37.4 -27C-39.4 -24.4 -36 -19.8 -28 -18C-18 -15.8 -4 -15.8 6 -15.2C18 -14.4 31 -14.6 37.4 -18.6C40.6 -21 38.4 -24.4 35.4 -24.6C31 -24.4 28 -26 22 -26.4H-22C-30 -26.4 -34.6 -29.6 -37.4 -27z',
            'M-37.6 -15.8C-34 -21.6 -20 -27.6 0 -27.6S36.4 -21.8 40 -15.6C40.6 -13.4 38.4 -12.6 36 -13.2C26 -16 14 -17.6 0 -17.6S-24 -16 -33.6 -13.4C-36.4 -12.8 -38.6 -13.6 -37.6 -15.8z',
            'M-37.4 -18.6C-40.6 -21 -38.4 -24.4 -35.4 -24.6C-31 -24.4 -28 -26 -22 -26.4H22C30 -26.4 34.6 -29.6 37.4 -27C39.4 -24.4 36 -19.8 28 -18C18 -15.8 4 -15.8 -6 -15.2C-18 -14.4 -31 -14.6 -37.4 -18.6z',
            'M-37 -30.5C-39.6 -28 -36.6 -22.6 -29 -19.6C-20 -16.2 -9 -15.4 0 -15.4S20 -16.2 29 -19.6C36.6 -22.6 39.6 -28 37 -30.5C34.4 -32.4 31 -27.4 22 -26.4H-22C-31 -27.4 -34.4 -32.4 -37 -30.5z',
          ][view],
        ),
        brim = () => {
          fill(c, br, '#34303b')
          line(c, br, '#0c0a10', 2.4)
          // the light along its rolled edge
          line(
            c,
            [
              'M-34.6 -27.6Q-33 -23.4 -26 -21M34.6 -27.6Q33 -23.4 27 -21.2',
              'M-34.8 -24.4Q-32 -21.4 -24 -20',
              'M-31 -19.4Q-20 -24.4 -4 -25',
              'M-34 -21Q-26 -18.4 -16 -18.4',
              'M-34.6 -27.6Q-33 -23.4 -26 -21M34.6 -27.6Q33 -23.4 27 -21.2',
            ][view],
            '#7c7689',
            1.7,
          )
        }
      if (view !== 2) brim()
      fill(c, cr, '#2b2832')
      c.save()
      c.clip(cr)
      c.fillStyle = '#15131a'
      c.fill(P(`M${cx + 11} -64C${cx + 15} -48 ${cx + 15} -34 ${cx + 11} -10H50V-64z`))
      line(
        c,
        `M${cx - w - 3} ${base - 5.4}Q${cx} ${base + 1.6} ${cx + w + 3} ${base - 5.4}`,
        s.band || '#a02c2c',
        9,
      )
      c.globalAlpha = 0.22
      c.fillStyle = '#15131a'
      c.fill(P(`M${cx + 13} -44V-10H50V-44z`))
      c.globalAlpha = 1
      c.restore()
      line(c, cr, '#0c0a10', 2.4)
      // the flat of its tip, seen a little from above
      const tip = new Path2D()
      tip.ellipse(cx, -56.6, w - 2.6, 2.7, 0, 0, TAU)
      fill(c, tip, '#4a4555')
      line(c, `M${cx - w + 6} -48Q${cx - w + 7.4} -42 ${cx - w + 6.6} -36.5`, '#8b8598', 2.6)
      if (view === 2) brim()
    }
    if (s.hat === 'night') {
      // a nightcap: a soft roll round the brow, and a long point that flops over to one side with a bobble on its end
      const [k0, k1, k2] = s.capCol,
        roll = s.band || '#fff6e0',
        m = view > 2 ? -1 : 1, // from behind it falls to the other side
        cr = P(
          `M${-23 * m} -27C${-24 * m} -44 ${-10 * m} -58 ${6 * m} -57C${24 * m} -56 ${35 * m} -42 ${36 * m} -22C${30 * m} -25 ${26 * m} -31 ${23 * m} -27z`,
        )
      fill(c, cr, k0)
      c.save()
      c.clip(cr)
      for (const [x, y, u, v] of [[-16, -24, -8, -58], [-1, -24, 9, -60], [14, -24, 27, -52]]) line(c, `M${x * m} ${y}Q${(x - 1) * m} ${(y + v) / 2} ${u * m} ${v}`, k1, 4) // prettier-ignore
      c.restore()
      line(c, cr, k2, 2.4)
      c.beginPath()
      c.arc(36 * m, -18, 6, 0, TAU)
      fill(c, 0, roll)
      ink(c, k2, 2.2)
      line(c, 'M-22 -27Q0 -33 22 -27', k2, 11.5)
      line(c, 'M-22 -27Q0 -33 22 -27', roll, 7.4)
    }
    if (s.hat === 'round') {
      // a doppa: a low cap of four panels stitched along their ridges, a white pepper on each, and a row of arches round its band.
      // It sits high, on top of the hair
      const [k0, k1, k2] = s.cloth || ['#2b2a33', '#1a1920', '#0a090d'],
        thread = s.band || '#fff6e0',
        square = view % 2 === 0, // a panel to us, or a ridge
        cr = P(
          square
            ? 'M-23 -31C-23.4 -38 -21.4 -42.4 -16.6 -44.4C-10 -46.6 -5 -48.4 0 -49.4C5 -48.4 10 -46.6 16.6 -44.4C21.4 -42.4 23.4 -38 23 -31Q0 -23.6 -23 -31z'
            : 'M-23.4 -31C-24.6 -36.6 -23.8 -40 -20.6 -42C-13 -45 -6 -47.6 0 -49.4C6 -47.6 13 -45 20.6 -42C23.8 -40 24.6 -36.6 23.4 -31Q0 -23.6 -23.4 -31z',
        ),
        band = P(
          'M-23.8 -32.4Q0 -25 23.8 -32.4C24.6 -29 24.8 -26 24.4 -22.6Q0 -14.6 -24.4 -22.6C-24.8 -26 -24.6 -29 -23.8 -32.4z',
        ),
        pepper = (x, y, k, r, m = 1) => {
          c.save()
          c.translate(x, y)
          c.rotate(r)
          c.scale(k * m, 1)
          fill(
            c,
            P(
              'M-1.4 5.8C-6.6 5.8 -8 .6 -5.4 -2.6C-3.2 -5.2 .8 -4.6 3 -7C4.8 -8.8 7.4 -7 6.2 -4.8C5.6 -3.8 4.4 -4 4 -3C5.4 1 3.6 5.8 -1.4 5.8z',
            ),
            thread,
          )
          c.beginPath()
          c.ellipse(-1.6, 1, 2.9, 2.4, -0.5, 0, TAU)
          fill(c, 0, k0)
          c.beginPath()
          c.arc(-1.6, 1, 1, 0, TAU)
          fill(c, 0, thread)
          c.restore()
        }
      c.save()
      c.translate(0.4, 0)
      c.rotate([0, -0.03, -0.06, -0.03, 0][view]) // a little to the back
      fill(c, cr, k0)
      c.save()
      c.clip(cr)
      c.fillStyle = k1
      c.fill(P('M11 -54C17 -44 17 -34 13 -22H40V-54z'))
      if (square) {
        line(c, 'M0 -49.4Q-12 -43 -16.6 -28M0 -49.4Q12 -43 16.6 -28', k2, 2)
        pepper(0, -36.4, 1.15, 0)
        pepper(-19.6, -35, 0.5, -0.2)
        pepper(19.6, -35, 0.5, 0.2, -1)
      } else {
        line(c, 'M0 -49.4Q1.4 -40 0 -26', k2, 2)
        pepper(-11.4, -36, 0.95, -0.12)
        pepper(12, -36, 0.95, 0.12, -1)
      }
      c.restore()
      line(c, cr, k2, 2.4)
      fill(c, band, k0)
      c.save()
      c.clip(band)
      c.fillStyle = k1
      c.fill(P('M14 -36Q17 -28 14 -14H40V-36z'))
      // the arches, closer together as the band turns away
      for (let i = -4; i <= 4; i++) {
        const a = (i + (square ? 0 : 0.5)) * 0.349
        if (Math.abs(a) > 1.5) continue
        const x = Math.sin(a) * 24,
          y = -19.6 - (x / 24) ** 2 * 3.8,
          q = Math.max(0.7, 3.3 * Math.cos(a))
        line(
          c,
          `M${x - q} ${y}V${y - 3}Q${x - q} ${y - 6.4} ${x} ${y - 6.6}Q${x + q} ${y - 6.4} ${x + q} ${y - 3}V${y}`,
          thread,
          1.5,
        )
      }
      line(c, 'M-25 -22.6Q0 -14.4 25 -22.6', thread, 2.6)
      c.restore()
      line(c, band, k2, 2.4)
      c.restore()
    }
    if (s.hat === 'wrap') {
      // a long cloth wound high and full over all of the hair, and a second one rolled round its foot and knotted in front
      const [y0, y1, y2] = s.scarf,
        g0 = s.band || '#3f9b57',
        g1 = s.bandShade || '#2c7a42',
        g2 = s.bandLine || '#123a1d',
        lean = [0, -3.5, -6, -3.5, 0][view],
        L = (x, y) => `${(x + (lean * Math.max(0, -16 - y)) / 42).toFixed(1)} ${y}`, // it leans to the back
        // the roll, from left to right: over the brow, above the ears, down to the nape
        roll = [
          [-23.4, -9, -21, -18, -11, -24.4, 0, -24.4, 11, -24.4, 21, -18, 23.4, -9],
          [-22.4, 0, -19, -9, -10, -20, 4, -23, 12, -24.6, 20, -22, 23.6, -17.4],
          [-21.4, 4, -18, -4, -9, -10, 1, -13.6, 9, -16.4, 15, -22, 22.4, -21.6],
          [-23.4, 1.6, -17, 5.6, -9, 5.4, -1, 0, 6, -5.4, 15, -12.6, 23.4, -17],
          [-23.4, -6, -17, 1.6, -9, 4.4, 0, 4.4, 9, 4.4, 17, 1.6, 23.4, -6],
        ][view],
        foot = `M${roll.slice(0, 2)}C${roll.slice(2)}`,
        cr = P(
          `${foot}C${L(31, -26)} ${L(33, -42)} ${L(26, -50)}C${L(23, -54.6)} ${L(17, -56.6)} ${L(12, -55.8)}C${L(7, -60.6)} ${L(-5, -61)} ${L(-9, -57)}C${L(-15, -58.6)} ${L(-23, -55)} ${L(-26, -49)}C${L(-33, -41)} ${L(-31, -25)} ${roll.slice(0, 2)}z`,
        ),
        kx = Math.sin(phi) * 23, // the knot, over the brow
        ky = [-29, -29, -28][view] ?? 0
      fill(c, cr, y0)
      c.save()
      c.clip(cr)
      c.fillStyle = y1
      c.fill(P(`M${L(12, -64)}C${L(22, -48)} ${L(21, -30)} ${L(14, 10)}H60V-64z`))
      // its folds, gathered into the knot, or from behind laid one over the other
      const folds =
        view < 3
          ? [
              [-31, -30, -18, -33],
              [-29, -44, -14, -42],
              [-17, -57, -8, -47],
              [-1, -62, 0, -48],
              [17, -57, 10, -46],
              [30, -44, 17, -41],
              [32, -28, 20, -32],
            ].map(([x, y, mx, my]) => `M${L(x, y)}Q${L(mx + kx * 0.45, my)} ${kx} ${ky}`)
          : [
              `M${L(-32, -22)}Q${L(-2, -14)} ${L(31, -44)}`,
              `M${L(-32, -36)}Q${L(-4, -26)} ${L(27, -52)}`,
              `M${L(-28, -49)}Q${L(-6, -38)} ${L(14, -57)}`,
              `M${L(31, -22)}Q${L(18, -20)} ${L(6, -27)}`,
              `M${L(32, -35)}Q${L(22, -31)} ${L(13, -34)}`,
            ]
      for (const d of folds) {
        c.save()
        c.translate(1.6, 1.4)
        line(c, d, y1, 3.4)
        c.restore()
        line(c, d, y2, 1.7)
      }
      line(c, `M${L(-24, -44)}Q${L(-22, -50)} ${L(-15, -53)}`, '#ffe9a6', 2.6)
      c.restore()
      line(c, cr, y2, 2.4)
      // the roll, and the twist in it
      line(c, foot, g2, 9.4 + 4.6 * fine)
      line(c, foot, g0, 9.4)
      const on = (t) => {
        const i = t < 0.5 ? 0 : 3,
          q = t < 0.5 ? t * 2 : t * 2 - 1,
          b = [(1 - q) ** 3, 3 * q * (1 - q) ** 2, 3 * q * q * (1 - q), q ** 3]
        return [0, 1].map((k) => b.reduce((n, v, j) => n + v * roll[(i + j) * 2 + k], 0))
      }
      for (let i = 0; i < 8; i++) {
        const [x, y] = on((i + 0.5) / 8),
          [X, Y] = on((i + 0.7) / 8),
          n = Math.hypot(X - x, Y - y) || 1,
          tx = (X - x) / n,
          ty = (Y - y) / n,
          at2 = (f, r) => `${(x + tx * f - ty * r).toFixed(1)} ${(y + ty * f + tx * r).toFixed(1)}`
        line(c, `M${at2(-0.6, 4.2)}Q${at2(-0.4, 0)} ${at2(3.6, -4.2)}`, g1, 3)
        line(c, `M${at2(-2, 4.2)}Q${at2(-1.6, 0)} ${at2(2.4, -4.2)}`, g2, 1.5)
      }
      if (view < 3) {
        const m = [1, 0.86, 0.6][view]
        c.save()
        c.translate(kx, ky)
        c.scale(m, 1)
        // the ends of the roll, tucked through and spread
        for (const u of [-1, 1]) {
          c.save()
          c.scale(u, 1)
          c.rotate(0.86)
          const end = P(
            'M-3 1C-9.6 -5 -11 -15.6 -4.4 -18.6C1 -21 10.6 -17 9.6 -9.6C9 -5 5.6 -1.6 3 1z',
          )
          fill(c, end, g0)
          c.save()
          c.clip(end)
          c.fillStyle = g1
          c.fill(P(u > 0 ? 'M3 2C4 -8 6 -14 14 -18V6z' : 'M-2 2C-6 -6 -6 -14 -14 -20V6z'))
          c.restore()
          line(c, end, g2, 2.2)
          line(c, 'M0 -4Q-3.6 -9 -3 -13.6M2.4 -4.6Q4 -8.4 3.6 -12', g2, 1.5)
          c.restore()
        }
        const kn = P('M-6 -2C-6 -8 6 -8 6 -2C7 5.4 -7 5.4 -6 -2z')
        fill(c, kn, g0)
        line(c, kn, g2, 2.2)
        line(c, 'M-3.4 -3.4Q-1 -0.4 -3 3', g1, 1.8)
        c.restore()
      }
    }
    wear.head(c, s, view, phi)
    extras.filter((e) => e.d >= 0).forEach((e) => e.draw(e.x, e.y))
    c.restore()
  }

  // Draws one person. a: {phi: way they face (0 to us, + to the right), step: 0..1 or null, blink, mood, wave, thumb, shrug, point, t}
  function draw(c, s, a = {}) {
    fine = a.fine || 1
    let phi = a.phi || 0
    phi = Math.atan2(Math.sin(phi), Math.cos(phi))
    const flip = phi < -0.01 && phi > -Math.PI + 0.01,
      view = Math.min(4, Math.round(Math.abs(phi) / (Math.PI / 4))),
      ph = ((flip ? -1 : 1) * view * Math.PI) / 4 // eight ways to face
    const sk = SKIN[s.skin],
      k = s.size || 1,
      walk = a.step != null,
      st = (a.step || 0) * TAU,
      legH = s.leg || 15,
      bodyH = s.body || 33,
      W = s.wide || 18
    c.save()
    c.scale(k, k)
    const sit = s.chair,
      over = [],
      bob = sit
        ? Math.sin((a.t || 0) * 2.2) * 0.4
        : walk
          ? Math.abs(Math.sin(st)) * 2.6
          : Math.sin((a.t || 0) * 2.2) * 0.5,
      X = (u, w) => u * Math.cos(ph) + w * Math.sin(ph),
      D = (u, w) => w * Math.cos(ph) - u * Math.sin(ph)
    const top = -(legH + bodyH) - bob,
      parts = [],
      shirt = s.shirt,
      trou = s.legs || ['#4a6fa5', '#36547f', '#1d2f50'],
      shoe = s.shoe || ['#6b4028', '#2e160c']
    // a wheelchair, and legs as they rest in it
    if (sit) {
      const Q = s.chair,
        R = 15.5,
        wu = W + 3.5,
        Y = (u, w, y) => -y + D(u, w) * SIN * 0.42,
        spin = walk ? (a.step || 0) * 3.927 : 0,
        wide = Math.abs(Math.sin(ph))
      const back = () => {
        const p = P(
          `M${X(-W * 0.95, -11)} ${Y(-W * 0.95, -11, 13)}L${X(W * 0.95, -11)} ${Y(W * 0.95, -11, 13)}L${X(W * 0.95, -13)} ${Y(W * 0.95, -13, 37)}L${X(-W * 0.95, -13)} ${Y(-W * 0.95, -13, 37)}z`,
        )
        if (wide < 0.97) {
          fill(c, p, Q[0])
          line(c, p, Q[2], 2.6)
        }
        for (const u of [-1, 1]) {
          line(
            c,
            `M${X(u * W * 0.95, -11)} ${Y(u * W * 0.95, -11, 12)}L${X(u * W * 0.95, -13)} ${Y(u * W * 0.95, -13, 40)}L${X(u * W * 0.95, -19)} ${Y(u * W * 0.95, -19, 40)}`,
            Q[2],
            5,
          )
          line(
            c,
            `M${X(u * W * 0.95, -11)} ${Y(u * W * 0.95, -11, 12)}L${X(u * W * 0.95, -13)} ${Y(u * W * 0.95, -13, 40)}L${X(u * W * 0.95, -19)} ${Y(u * W * 0.95, -19, 40)}`,
            '#aebcc6',
            2.4,
          )
        }
      }
      parts.push(
        { d: D(0, -12) * 1.0, f: back },
        {
          d: -7.5,
          f() {
            const p = P(
              `M${X(-W, -11)} ${Y(-W, -11, 13)}L${X(W, -11)} ${Y(W, -11, 13)}L${X(W, 9)} ${Y(W, 9, 13)}L${X(-W, 9)} ${Y(-W, 9, 13)}z`,
            )
            fill(c, p, Q[1])
            line(c, p, Q[2], 2.4)
          },
        },
      )
      for (const u of [-1, 1]) {
        const cx = X(u * wu, -3),
          cy = Y(u * wu, -3, R),
          rx = R * wide + 2.1,
          d = D(u * wu, -3)
        parts.push({
          d: Math.abs(d) < 4 ? (d < 0 ? -9 : 9) : d * 1.1,
          f() {
            c.beginPath()
            c.ellipse(cx, cy, rx, R, 0, 0, TAU)
            if (wide < 0.35) {
              fill(c, 0, '#46545f')
              ink(c, '#13212c', 2.4)
              line(c, `M${cx - 0.4} ${cy - R * 0.6}V${cy + R * 0.5}`, '#8b9aa6', 1.6)
              return
            }
            c.fillStyle = 'rgba(255,255,255,.14)'
            c.fill()
            ink(c, '#13212c', 6.2)
            c.beginPath()
            c.ellipse(cx, cy, rx - 0.4, R - 0.4, 0, 0, TAU)
            ink(c, '#46545f', 2.6)
            c.beginPath()
            c.ellipse(cx, cy, (R - 4.4) * wide + 1, R - 4.4, 0, 0, TAU)
            ink(c, '#c9d3da', 1.7)
            let q = ''
            for (let i = 0; i < 4; i++) {
              const t = spin * (Math.sin(ph) > 0 ? 1 : -1) + (i * TAU) / 8,
                x = Math.cos(t) * (R - 3) * wide,
                y = Math.sin(t) * (R - 3)
              q += `M${cx - x} ${cy - y}L${cx + x} ${cy + y}`
            }
            line(c, q, '#8b9aa6', 1.3)
            c.beginPath()
            c.ellipse(cx, cy, 3 * wide + 1, 3, 0, 0, TAU)
            fill(c, 0, Q[0])
            ink(c, Q[2], 1.6)
          },
        })
        const fx = X(u * 9, 15.5),
          fy = Y(u * 9, 15.5, 4.5)
        parts.push({
          d: D(u * 9, 15) * 0.8 + (Math.cos(ph) > 0.2 ? 6 : 0),
          f() {
            const rw = 4.6 * wide + 1.7
            c.beginPath()
            c.ellipse(fx, fy, rw, 4.6, 0, 0, TAU)
            fill(c, 0, '#46545f')
            ink(c, '#13212c', 2.2)
          },
        })
        const hx = X(u * 7, 1),
          hy = Y(u * 7, 1, 17),
          kx = X(u * 7.4, 14),
          ky = Y(u * 7.4, 14, 17),
          tx = X(u * 7.4, 18.5),
          ty = Y(u * 7.4, 18.5, 6)
        parts.push({
          d: D(u * 7, 14) * 0.7 + (Math.cos(ph) > 0.2 ? 7 : -3),
          f() {
            limb(c, kx, ky, (kx + tx) / 2, (ky + ty) / 2, tx, ty, 8, trou[0], trou[2], trou[1])
            limb(
              c,
              hx,
              hy,
              (hx + kx) / 2,
              (hy + ky) / 2 - 1,
              kx,
              ky,
              9.4,
              trou[0],
              trou[2],
              trou[1],
            )
            const sx = tx + Math.sin(ph) * 3,
              sy = ty + 2.4 + Math.cos(ph) * 1.2
            c.beginPath()
            c.ellipse(sx, sy, 6 + Math.abs(Math.sin(ph)) * 2.2, 4, 0, 0, TAU)
            fill(c, 0, shoe[0])
            ink(c, shoe[1], 2.3)
          },
        })
      }
    }
    if (sit && s.lap) {
      // a skirt over the knees
      const near = Math.max(...[-1, 1].map((u) => D(u * 7, 14)))
      parts.push({
        d: near * 0.7 + (Math.cos(ph) > 0.2 ? 7 : -3) + 0.1,
        f() {
          const p = new Path2D(),
            Y = (u, w, y) => -y + D(u, w) * SIN * 0.42
          for (const u of [-1, 0, 1])
            p.addPath(
              P(
                `M${X(u * 7, 0)} ${Y(u * 7, 0, 18)}L${X(u * 7.4, 14)} ${Y(u * 7.4, 14, 17)}L${X(u * 8, 17)} ${Y(u * 8, 17, 11)}`,
              ),
            )
          line(c, p, shirt[2], 11 + 4.6 * fine)
          line(c, p, shirt[0], 11)
          line(
            c,
            `M${X(-6, 18)} ${Y(-6, 18, 15)}L${X(-6.4, 19)} ${Y(-6.4, 19, 8.6)}M${X(5, 18)} ${Y(5, 18, 15)}L${X(5.4, 19)} ${Y(5.4, 19, 8.6)}`,
            shirt[1],
            2.4,
          )
        },
      })
    }
    // legs
    if (!sit)
      for (const u of [-1, 1]) {
        const sw = walk ? Math.sin(st + (u > 0 ? 0 : Math.PI)) * 9 : 0,
          up = walk ? Math.max(0, Math.cos(st + (u > 0 ? 0 : Math.PI))) * 5 : 0,
          hx = X(u * 7, 0),
          hy = -(legH + 3) - bob,
          fx = X(u * 7.2, sw),
          fy = D(u * 7.2, sw) * SIN * 0.55 - up - 3
        parts.push({
          d: D(u * 7, sw) * 0.4 - 8,
          f() {
            limb(
              c,
              hx,
              hy,
              (hx + fx) / 2 + Math.sin(ph) * 2,
              (hy + fy) / 2,
              fx,
              fy - 2,
              8.4,
              s.bare ? sk[0] : trou[0],
              s.bare ? sk[2] : trou[2],
              s.bare ? sk[1] : trou[1],
            )
            if (s.pads)
              things.knee(c, s, hx * 0.44 + fx * 0.56 + Math.sin(ph) * 2, hy * 0.44 + fy * 0.56, ph)
            if (s.boots) {
              const bx = fx + (hx - fx) * 0.42,
                y = fy + (hy - fy) * 0.42
              for (const [col, w] of [
                [shoe[1], 10.4 + 4.6 * fine],
                [shoe[0], 10.4],
              ])
                line(c, `M${bx} ${y}L${fx} ${fy - 1}`, col, w)
              line(c, `M${bx - 4} ${y - 2.6}Q${bx} ${y - 1} ${bx + 4} ${y - 2.6}`, s.boots, 2)
            }
            const tx = fx + Math.sin(ph) * 3.4,
              ty = fy + Math.cos(ph) * 1.4
            c.beginPath()
            c.ellipse(tx, ty, 6.2 + Math.abs(Math.sin(ph)) * 2.4, 4.3, 0, 0, TAU)
            fill(c, 0, shoe[0])
            ink(c, shoe[1], 2.3)
            line(c, `M${tx - 3.4} ${ty - 1.4}q2 -1.6 4 -1.2`, 'rgba(255,255,255,.45)', 1.4)
          },
        })
      }
    // body
    const wf = 1 - 0.14 * Math.abs(Math.sin(ph)),
      w0 = W * 0.74 * wf,
      w1 = (s.dress ? W * 1.28 : W * 1.04) * wf,
      hem = -(s.dress ? legH - 3 : legH - 1) - bob * 0.6,
      neck = top + 2
    const bp = P(
      `M${-w0 * 0.62} ${neck}C${-w0 * 1.2} ${neck + 1.5} ${-w0 * 1.24} ${neck + 9} ${-w1 * 0.98} ${hem - 8}Q${-w1 * 1.06} ${hem} ${-w1 * 0.8} ${hem + 1.4}Q0 ${hem + 4} ${w1 * 0.8} ${hem + 1.4}Q${w1 * 1.06} ${hem} ${w1 * 0.98} ${hem - 8}C${w0 * 1.24} ${neck + 9} ${w0 * 1.2} ${neck + 1.5} ${w0 * 0.62} ${neck}z`,
    )
    const span = (b, r) => {
      const lo = Math.max(-Math.PI / 2, ph - b),
        hi = Math.min(Math.PI / 2, ph + b)
      return hi - lo > 0.12 ? [Math.sin(lo) * r, Math.sin(hi) * r] : null
    }
    const body = { c, X, D, ph, W, neck, hem, w0, w1, bob, walk, st }
    parts.push(...things.over(s, body))
    parts.push({
      d: 0,
      f() {
        fill(c, bp, shirt[0])
        c.save()
        c.clip(bp)
        c.fillStyle = shirt[1]
        c.fill(
          P(
            `M${w1 * 0.42} ${neck - 4}Q${w1 * 0.72} ${(neck + hem) / 2} ${w1 * 0.36} ${hem + 8}H${w1 * 2}V${neck - 4}z`,
          ),
        )
        if (s.stripes) {
          for (let y = neck + 7; y < hem; y += 8)
            line(c, `M${-w1 - 3} ${y}Q0 ${y + 4} ${w1 + 3} ${y}`, s.stripes, 3.2)
        }
        if (s.check)
          for (let i = -6; i < 6; i++) {
            const g = ph + (i + 0.5) * 0.52
            if (Math.cos(g) > 0.1)
              line(c, `M${Math.sin(g) * w0} ${neck}L${Math.sin(g) * w1} ${hem + 4}`, s.check, 2.6)
          }
        if (s.overall) {
          const o = s.overall
          c.fillStyle = o[0]
          c.fillRect(-40, (neck + hem) / 2 + 1, 80, 40)
          c.fillStyle = o[1]
          c.fillRect(w1 * 0.42, (neck + hem) / 2 + 1, 40, 40)
          const q = span(0.75, w1 * 0.95)
          if (q) {
            c.fillStyle = o[0]
            c.fillRect(q[0], neck + 9, q[1] - q[0], 30)
            line(
              c,
              `M${q[0]} ${(neck + hem) / 2 + 1}V${neck + 9}H${q[1]}V${(neck + hem) / 2 + 1}`,
              o[2],
              2,
            )
          }
          line(
            c,
            `M-40 ${(neck + hem) / 2 + 1}H${q ? q[0] : 40}M${q ? q[1] : 40} ${(neck + hem) / 2 + 1}H40`,
            o[2],
            2,
          )
          for (const u of [-0.55, 0.55]) {
            const xf = X(u * w0, w0 * 0.7),
              xb = X(u * w0, -w0 * 0.7)
            if (Math.cos(ph) > -0.3)
              line(c, `M${X(u * w0, 0)} ${neck}L${xf} ${neck + 11}`, o[2], 4.6)
            if (Math.cos(ph) < 0.3)
              line(c, `M${X(u * w0, 0)} ${neck}L${-xb * 0.4} ${neck + 18}`, o[2], 4.6)
            if (Math.cos(ph) > -0.3)
              line(c, `M${X(u * w0, 0)} ${neck}L${xf} ${neck + 11}`, o[0], 2.4)
            if (Math.cos(ph) < 0.3)
              line(c, `M${X(u * w0, 0)} ${neck}L${-xb * 0.4} ${neck + 18}`, o[0], 2.4)
          }
        }
        if (s.vest) {
          const q = span(0.42, w1)
          c.fillStyle = s.vest[0]
          const v = new Path2D()
          v.rect(-50, neck - 6, 100, 80)
          if (q)
            v.addPath(
              P(
                `M${q[0]} ${neck - 6}L${q[0] * 0.7 + q[1] * 0.3} ${hem + 9}H${q[0] * 0.3 + q[1] * 0.7}L${q[1]} ${neck - 6}z`,
              ),
            )
          c.fill(v, 'evenodd')
          c.fillStyle = s.vest[1]
          c.save()
          c.clip(v, 'evenodd')
          c.fill(
            P(
              `M${w1 * 0.42} ${neck - 4}Q${w1 * 0.72} ${(neck + hem) / 2} ${w1 * 0.36} ${hem + 8}H${w1 * 2}V${neck - 4}z`,
            ),
          )
          c.restore()
          if (q)
            line(
              c,
              `M${q[0]} ${neck - 3}L${q[0] * 0.7 + q[1] * 0.3} ${hem + 6}M${q[1]} ${neck - 3}L${q[0] * 0.3 + q[1] * 0.7} ${hem + 6}`,
              s.vest[2],
              1.9,
            )
        }
        if (s.apron) {
          const q = span(1.0, w1 * 1.04),
            b = span(0.62, w0 * 1.12),
            A = s.apron,
            ay = neck + 15
          if (q && Math.cos(ph) > -0.2) {
            const bb = b || q,
              p = P(
                `M${bb[0]} ${neck + 7}H${bb[1]}Q${bb[1]} ${ay} ${q[1]} ${ay + 3}V${hem - 1}Q${(q[0] + q[1]) / 2} ${hem + 2.4} ${q[0]} ${hem - 1}V${ay + 3}Q${bb[0]} ${ay} ${bb[0]} ${neck + 7}z`,
              )
            fill(c, p, A[0])
            c.save()
            c.clip(p)
            c.fillStyle = A[1]
            c.fill(
              P(
                `M${w1 * 0.42} ${neck}Q${w1 * 0.72} ${(neck + hem) / 2} ${w1 * 0.3} ${hem + 8}H${w1 * 2}V${neck}z`,
              ),
            )
            c.restore()
            line(c, p, A[2], 2)
            line(
              c,
              `M${bb[0]} ${neck + 7}L${X(-w0 * 0.6, 0)} ${neck - 1}M${bb[1]} ${neck + 7}L${X(w0 * 0.6, 0)} ${neck - 1}`,
              A[2],
              2.4,
            )
          }
          if (Math.cos(ph) < 0.2) {
            const bx = X(0, -w1 * 0.9),
              y = ay + 4
            line(c, `M${-w1 * 1.1} ${y}Q0 ${y + 3} ${w1 * 1.1} ${y}`, A[2], 4.6)
            line(c, `M${-w1 * 1.1} ${y}Q0 ${y + 3} ${w1 * 1.1} ${y}`, A[0], 2.6)
            if (Math.cos(ph) < -0.2) {
              for (const g of [-1, 1]) {
                const p = P(
                  `M${bx} ${y + 2}q${g * 9} -7 ${g * 9} 0t${-g * 9} 0M${bx} ${y + 2}l${g * 5} 9`,
                )
                line(c, p, A[2], 4.4)
                line(c, p, A[0], 2.2)
              }
            }
          }
        }
        c.restore()
        line(c, bp, shirt[2], 2.5)
        things.on(c, s, body)
        if (s.collar && Math.cos(ph) > -0.3) {
          const x = X(0, w0 * 0.62)
          line(
            c,
            P(`M${-w0 * 0.6} ${neck + 0.6}L${x} ${neck + 7.6}L${w0 * 0.6} ${neck + 0.6}`),
            shirt[2],
            6.4,
          )
          line(
            c,
            P(`M${-w0 * 0.6} ${neck + 0.6}L${x} ${neck + 7.6}L${w0 * 0.6} ${neck + 0.6}`),
            s.collar,
            3.4,
          )
        }
        if (s.pins)
          for (const [u, y] of [
            [-0.62, 13],
            [-0.5, 18],
            [-0.68, 23],
            [0.62, 14],
            [0.52, 20],
          ]) {
            const x = X(u * w1, w1 * 0.7)
            if (D(u * w1, w1 * 0.7) < w1 * 0.2) continue
            line(c, `M${x - 1.4} ${neck + y + 4}L${x + 1} ${neck + y - 1}`, '#e8eef2', 1.4)
            c.beginPath()
            c.arc(x + 1.2, neck + y - 1.4, 1.5, 0, TAU)
            fill(c, 0, s.pins)
          }
        if (s.brushes && Math.cos(ph) > 0.05) {
          // a pocket across the front, and the brushes in it
          const m = 0.45 + 0.55 * Math.cos(ph),
            x = X(0, w1 * 0.72),
            y = neck + 21
          s.brushes.forEach((col, i) => {
            const bx = x + (i * 4.6 - 6.9) * m,
              h = [9, 12, 10.5, 8][i % 4]
            line(c, `M${bx} ${y + 3}V${y - h + 5}`, '#6b3d18', 3.4)
            line(c, `M${bx} ${y + 3}V${y - h + 5}`, '#d99a4e', 1.6)
            line(c, `M${bx} ${y - h + 4}V${y - h}`, shirt[2], 4.8)
            line(c, `M${bx} ${y - h + 3.4}V${y - h}`, col, 3)
          })
          const p = P(
            `M${x - 10.4 * m} ${y}H${x + 10.4 * m}V${y + 7}Q${x + 10 * m} ${y + 10} ${x + 7 * m} ${y + 10}H${x - 7 * m}Q${x - 10 * m} ${y + 10} ${x - 10.4 * m} ${y + 7}z`,
          )
          fill(c, p, shirt[0])
          line(c, p, shirt[2], 1.9)
        }
        if (s.bow && Math.cos(ph) > -0.1) {
          // a bow tie with a small leaf on each wing
          const m = 0.5 + 0.5 * Math.cos(ph)
          c.save()
          c.translate(X(0, w0 * 0.7), neck + 7.4)
          c.scale(m, 1)
          const p = P(
            'M0 -1.6C-3 -4.6 -7 -5.6 -9.4 -4.4C-10.2 -1.6 -10.2 1.6 -9.4 4.4C-7 5.6 -3 4.6 0 1.6C3 4.6 7 5.6 9.4 4.4C10.2 1.6 10.2 -1.6 9.4 -4.4C7 -5.6 3 -4.6 0 -1.6z',
          )
          fill(c, p, s.bow[0])
          line(c, p, s.bow[2], 1.9)
          for (const u of [-1, 1])
            fill(
              c,
              P(`M${u * 3.4} 1.4Q${u * 4.4} -2.6 ${u * 8} -2Q${u * 7.4} 2 ${u * 3.4} 1.4z`),
              s.bow[1],
            )
          c.beginPath()
          c.ellipse(0, 0, 2.3, 2.7, 0, 0, TAU)
          fill(c, 0, s.bow[0])
          ink(c, s.bow[2], 1.7)
          c.restore()
        }
        if (s.flower && Math.cos(ph) > -0.1) {
          // A flower in the lapel.
          const x = X(-w0 * 0.52, w0 * 0.7),
            y = neck + 9.5
          line(c, `M${x} ${y}q-1.4 3 -0.4 6`, '#3f7f3f', 1.8)
          for (const [col, r] of [
            ['#5e1f33', 3],
            [s.flower, 2.1],
          ]) {
            c.fillStyle = col
            for (let i = 0; i < 5; i++) {
              const q = (i / 5) * TAU - TAU / 4
              c.beginPath()
              c.arc(x + Math.cos(q) * 2.7, y + Math.sin(q) * 2.7, r, 0, TAU)
              c.fill()
            }
          }
          c.fillStyle = '#ffd84a'
          c.beginPath()
          c.arc(x, y, 1.7, 0, TAU)
          c.fill()
        }
        if (s.tape) {
          const a = X(-9, 8),
            b = X(9, 8)
          if (Math.cos(ph) > -0.2)
            for (const [x, l] of [
              [a, 20],
              [b, 15],
            ]) {
              line(
                c,
                `M${x * 0.8} ${neck + 1}Q${x * 1.1} ${neck + 8} ${x} ${neck + l}`,
                '#7d4a0c',
                5.6,
              )
              line(
                c,
                `M${x * 0.8} ${neck + 1}Q${x * 1.1} ${neck + 8} ${x} ${neck + l}`,
                '#ffdc5e',
                3.2,
              )
            }
        }
      },
    })
    if (s.pack) {
      const K = s.pack,
        x = X(0, -W * 0.95),
        d = D(0, -W * 0.95),
        w = W * (0.42 + 0.42 * Math.abs(Math.cos(ph)))
      parts.push({
        d: d * 0.9,
        f() {
          const p = new Path2D()
          p.roundRect(x - w, neck + 3, w * 2, 26, 8)
          fill(c, p, K[0])
          c.save()
          c.clip(p)
          c.fillStyle = K[1]
          c.fillRect(x + w * 0.35, neck, 40, 40)
          c.restore()
          line(c, p, K[2], 2.5)
          if (Math.cos(ph) < -0.2) {
            const q = new Path2D()
            q.roundRect(x - w * 0.62, neck + 15, w * 1.24, 10, 3.4)
            fill(c, q, K[3])
            line(c, q, K[2], 2)
            line(c, `M${x - 3.4} ${neck + 3}q3.4 -5.4 6.8 0`, K[2], 2.4)
          }
        },
      })
      if (Math.cos(ph) > -0.2)
        parts.push({
          d: 0.5,
          f() {
            for (const u of [-0.62, 0.62]) {
              const x0 = X(u * w0, 3)
              line(
                c,
                `M${x0} ${neck + 1}Q${X(u * w0 * 1.3, w0 * 0.8)} ${neck + 8} ${X(u * w0 * 1.35, w0 * 0.4)} ${neck + 19}`,
                K[2],
                5.4,
              )
              line(
                c,
                `M${x0} ${neck + 1}Q${X(u * w0 * 1.3, w0 * 0.8)} ${neck + 8} ${X(u * w0 * 1.35, w0 * 0.4)} ${neck + 19}`,
                K[0],
                3,
              )
            }
          },
        })
    }
    // arms
    const carry = a.carry
    for (const u of [-1, 1]) {
      const sw = walk && !carry ? Math.sin(st + (u > 0 ? Math.PI : 0)) * 9.5 : 0,
        sx = X(((u * w0) / wf) * 0.98, 0),
        sy = neck + 7
      let hx = X(u * (W * 1.12), sw + 1),
        hy = neck + 26 - Math.abs(sw) * 0.32 + D(0, sw) * SIN * 0.4,
        ex = X(u * W * 1.24, sw * 0.3 - 1),
        ey = neck + 17
      if (sit && !(a.wave && u > 0)) {
        const g = walk ? Math.sin(st * 1) * 8 : 2
        hx = X(u * (W + 5.5), g)
        hy = -29 + Math.abs(g) * 0.35 + D(u * (W + 5.5), g) * SIN * 0.42
        ex = X(u * (W + 10), -7)
        ey = neck + 17
      }
      if (s.cane && u > 0 && !carry) {
        hx = X(W * 1.3, 7 + sw * 0.5)
        hy = neck + 24 + D(W * 1.3, 7 + sw * 0.5) * SIN * 0.35
        ex = X(W * 1.32, -2)
        ey = neck + 16
        const gx = X(W * 1.36, 8 + sw * 1.15),
          gy =
            D(W * 1.36, 8 + sw * 1.15) * SIN * 0.5 -
            1 -
            (walk ? Math.max(0, Math.cos(st + Math.PI)) * 2.5 : 0)
        parts.push({
          d: D(W * 1.3, 8) + 2.6,
          f() {
            for (const [col, w] of [
              ['#4a2114', 5.8],
              ['#c98a4a', 2.8],
            ]) {
              line(c, `M${hx} ${hy - 1}L${gx} ${gy}`, col, w)
              line(
                c,
                `M${hx - 4 * Math.cos(ph) - 1} ${hy - 3}Q${hx} ${hy - 6.5} ${hx + Math.sin(ph) * 5 + 1.5} ${hy - 2.4}`,
                col,
                w,
              )
            }
          },
        })
      }
      const held = carry || a.shrug ? null : things.held(s, { ...body, sw })
      if (held?.u === u && !(a.wave && u > 0)) {
        ;[hx, hy, ex, ey] = held.at
        parts.push({ d: held.d, f: () => held.draw(c) })
      }
      if (carry) {
        hx = X(u * (carry === 'push' ? 11 : 8.5), W * 1.12)
        hy = neck + 20 + D(u * 8.5, W * 1.12) * SIN * 0.32
        ex = X(u * W * 1.35, 4)
        ey = neck + 20
      }
      if (a.wave && u > 0) {
        hx = X(u * W * 2.12, 6) + Math.sin((a.t || 0) * 9) * 3.6
        hy = neck - 6
        ex = X(u * W * 1.9, 2)
        ey = neck + 13
      }
      if (a.thumb && u > 0) {
        hx = X(u * W * 1.9, 7)
        hy = neck + 3
        ex = X(u * W * 1.75, 3)
        ey = neck + 20
      }
      if (a.shrug) {
        hx = X(u * W * 2.05, 5)
        hy = neck + 9
        ex = X(u * W * 1.5, 0)
        ey = neck + 26
      }
      if (a.point && u > 0) {
        hx = X(u * W * 2.2, 8)
        hy = neck + 16
        ex = X(u * W * 1.6, 4)
        ey = neck + 9
      }
      const d = D(u * W, sw) + (carry ? 6 : 0),
        sl = s.sleeve || shirt
      if (s.board && u < 0 && !carry)
        // a clipboard, held flat to the side
        parts.push({
          d: (Math.abs(d) < 3 ? 1.5 : d) + (Math.cos(ph) > -0.2 ? 0.2 : -0.2),
          f() {
            const m = Math.max(0.62, Math.abs(Math.sin(ph))),
              p = new Path2D()
            c.save()
            c.translate(hx + X(2.4, 0), hy - 3.5)
            c.scale(m, 1)
            c.rotate(0.1)
            p.roundRect(-8, -9.5, 16, 20, 1.8)
            fill(c, p, '#b8763c')
            line(c, p, '#4a2510', 2.2)
            c.fillStyle = '#fffdf6'
            c.fillRect(-5.6, -6.4, 11.2, 14.4)
            line(c, 'M-3.4 -2.4H3.4M-3.4 1H3.4M-3.4 4.4H1', '#9aa0ad', 1.4)
            line(c, 'M-3 -8.8H3', '#4a5160', 3.6)
            c.restore()
          },
        })
      if (s.balloon && u > 0) {
        // on its string, over the head and to the side
        const B = s.balloon,
          drift = Math.sin((a.t || 0) * 1.4) * 1.6 + (walk ? Math.sin(st) * 2 : 0),
          x = X(W * 2.5, 0) + Math.sin(ph) * 5 + drift,
          y = top - 63
        ;(D(1, 0) > -0.1 ? over : parts).push({
          d: -30,
          f() {
            line(
              c,
              `M${hx} ${hy}C${hx + 5} ${hy - 26} ${x - 5} ${y + 46} ${x} ${y + 17}`,
              '#6a5a66',
              1.5,
            )
            const p = P(
              `M${x} ${y + 15.6}C${x - 9} ${y + 11} ${x - 14} ${y + 4} ${x - 14} ${y - 2}A14 14.6 0 0 1 ${x + 14} ${y - 2}C${x + 14} ${y + 4} ${x + 9} ${y + 11} ${x} ${y + 15.6}z`,
            )
            const knot = P(`M${x} ${y + 15}l-3 4.4h6z`)
            fill(c, knot, B[1])
            line(c, knot, B[2], 1.8)
            fill(c, p, B[0])
            c.save()
            c.clip(p)
            c.fillStyle = B[1]
            c.fill(P(`M${x + 6} ${y - 18}Q${x + 11} ${y} ${x - 1} ${y + 17}H${x + 20}V${y - 18}z`))
            c.restore()
            line(c, p, B[2], 2.4)
            line(c, `M${x - 8.4} ${y - 3}Q${x - 8} ${y - 9} ${x - 3} ${y - 11}`, '#ffffff', 2.4)
          },
        })
      }
      ;((a.wave || a.thumb || a.point) && u > 0 ? over : parts).push({
        d: Math.abs(d) < 3 ? 1.5 : d,
        f() {
          const cut = s.short ? 0.42 : 0.8,
            qx = (t) => (1 - t) * (1 - t) * sx + 2 * t * (1 - t) * ex + t * t * hx,
            qy = (t) => (1 - t) * (1 - t) * sy + 2 * t * (1 - t) * ey + t * t * hy
          limb(c, qx(0.3), qy(0.3), qx(0.6), qy(0.6), hx, hy, 6.4, sk[0], sk[2], sk[1])
          limb(
            c,
            sx,
            sy,
            qx(cut / 2) * 2 - (sx + qx(cut)) / 2,
            qy(cut / 2) * 2 - (sy + qy(cut)) / 2,
            qx(cut),
            qy(cut),
            8.4,
            sl[0],
            sl[2],
            sl[1],
          )
          if (s.cuff)
            line(
              c,
              `M${qx(cut - 0.04)} ${qy(cut - 0.04)}L${qx(cut + 0.05)} ${qy(cut + 0.05)}`,
              s.cuff,
              8.4,
            )
          if (a.thumb && u > 0) {
            // up, and so big that it can be seen from far off
            c.beginPath()
            c.roundRect(hx - 2.9, hy - 13, 5.8, 14, 2.9)
            fill(c, 0, sk[0])
            ink(c, sk[2], 2.2)
          }
          if (a.point && u > 0) {
            // one finger, out and down toward what is in front of them
            line(c, `M${hx} ${hy}l9.5 6`, sk[2], 6.6)
            line(c, `M${hx} ${hy}l9.5 6`, sk[0], 3.4)
          }
          c.beginPath()
          c.arc(hx, hy, a.thumb && u > 0 ? 5.8 : 4.6, 0, TAU)
          fill(c, 0, sk[0])
          ink(c, sk[2], 2.2)
        },
      })
    }
    if (s.towel) {
      const x = X(W * 0.62, 2),
        d = D(W * 0.62, 2)
      parts.push({
        d: 9 + d * 0.02,
        f() {
          const p = P(
            `M${x - 6} ${neck - 1}Q${x} ${neck - 5} ${x + 6} ${neck - 0.6}L${x + 7.4} ${neck + 19}L${x - 5.4} ${neck + 19.6}z`,
          )
          fill(c, p, '#e0403f')
          line(
            c,
            `M${x - 2.4} ${neck - 2}l.6 21M${x + 2.6} ${neck - 2}l1.4 21M${x - 5} ${neck + 14}h12`,
            '#fdeecb',
            1.6,
          )
          line(c, p, '#6b0f19', 2.2)
        },
      })
    }
    if (carry === 'bread') {
      const x = X(0, W * 1.2),
        d = D(0, W * 1.2),
        y = neck + 22 + d * SIN * 0.3
      parts.push({
        d: d >= -1 ? d + 7 : -20,
        f() {
          for (const [bx, by, r] of [
            [-7, -7, 0.4],
            [1, -9.5, 0],
            [8, -7, -0.35],
          ]) {
            c.save()
            c.translate(x + bx, y + by)
            c.rotate(r)
            c.beginPath()
            c.ellipse(0, 0, 5.4, 9.5, 0, 0, TAU)
            fill(c, 0, '#dc8f3d')
            ink(c, '#6d340f', 2.1)
            line(c, 'M-2 -4l4 2M-2 0l4 2', '#fde6b4', 1.8)
            c.restore()
          }
          const p = P(`M${x - 15} ${y - 3}H${x + 15}L${x + 11.5} ${y + 11}H${x - 11.5}z`)
          fill(c, p, '#d9a566')
          c.save()
          c.clip(p)
          c.fillStyle = '#b87238'
          c.fill(P(`M${x + 5} ${y - 4}h14v18h-16z`))
          line(
            c,
            `M${x - 14} ${y + 3}h28M${x - 6} ${y - 2}v13M${x + 3} ${y - 2}v13`,
            '#b87238',
            1.7,
          )
          c.restore()
          line(c, p, '#5e3112', 2.4)
        },
      })
    }
    parts.sort((p, q) => p.d - q.d).forEach((p) => p.f())
    const hw = 1.6 * (walk ? Math.sin(st * 2) : 0),
      hy = top - 14 - (s.kid ? 1 : 0)
    c.save()
    c.scale(flip ? -1 : 1, 1)
    head(
      c,
      s,
      {
        ...a,
        tilt: (a.tilt || 0) + (walk ? Math.sin(st) * 0.025 : 0),
        sway: walk ? Math.sin(st) * 4 : 0,
        ears: null,
      },
      view,
      Math.sin(Math.abs(ph)) * 2.2,
      hy + hw * 0.3,
    )
    c.restore()
    over.forEach((p) => p.f())
    fine = 1
    c.restore()
  }

  const YL = ['#fbc31c', '#d99a08', '#7d4a0c'],
    WH = ['#ffffff', '#c3cde4', '#7a86a6']
  const CAST = {
    ada: {
      name: 'Ada',
      skin: 'ada',
      style: 'puffs',
      flour: 1,
      lash: 1,
      shirt: YL,
      collar: '#ffdc5e',
      cuff: '#ffdc5e',
      apron: WH,
      towel: 1,
      legs: ['#6a4630', '#4d3020', '#2c170c'],
      shoe: ['#8a4a2c', '#3a180b'],
      short: 1,
      brow: '#260d08',
    },
    pizza: {
      name: 'Hypatia',
      skin: 'gold',
      style: 'scarf',
      hair: '#3f9e8f',
      hairLine: '#174b44',
      hairHi: '#8ed6c9',
      brow: '#3a2118',
      lash: 1,
      shirt: ['#e0564a', '#b23a33', '#64170f'],
      apron: ['#fff6dd', '#e6d0a3', '#8a6a3c'],
      dress: 1,
      legs: ['#6b3a34', '#4f2824', '#2b1210'],
    },
    fabric: {
      name: 'Ramanujan',
      skin: 'tan',
      style: 'short',
      hair: '#b9b4b4',
      hairLine: '#5b5250',
      hairHi: '#efecec',
      thickBrow: 1,
      brow: '#8d8583',
      moustache: '#d9d4d3',
      glasses: '#6b4a1c',
      old: 1,
      shirt: ['#fff6e6', '#dfcfb3', '#6e5a44'],
      vest: ['#8f6cc4', '#6d4da0', '#36205c'],
      tape: 1,
      legs: ['#5a5470', '#423d55', '#211d30'],
      wide: 18,
      chair: ['#8f6cc4', '#6d4da0', '#36205c'],
    },
    juice: {
      name: 'Zhenyi',
      noEar: 1,
      skin: 'fair',
      style: 'bob',
      fringe: 1,
      hair: '#2a2230',
      hairLine: '#0e0a12',
      hairHi: '#5b4d68',
      lash: 1,
      shirt: ['#8fce6a', '#66a746', '#2c5a1c'],
      apron: ['#ff9a3d', '#dd7420', '#7a360b'],
      short: 1,
      hat: 'visor',
      capCol: ['#fff6dd', '#e6d0a3', '#8a6a3c'],
    },
    produce: {
      name: 'Emmy',
      skin: 'fair',
      style: 'braid',
      hair: '#d98a4a',
      hairLine: '#7a3f14',
      hairHi: '#f6c08a',
      old: 1,
      hat: 'straw',
      band: '#4f9f57',
      shirt: ['#ee6a5f', '#c44a42', '#6b1a17'],
      stripes: '#ffd9c9',
      overall: ['#5b8f5a', '#437042', '#1f3d20'],
      legs: ['#5b8f5a', '#437042', '#1f3d20'],
      wide: 19.5,
      shoe: ['#f0b429', '#6d4606'],
    },
    coins: {
      name: 'Marjorie',
      skin: 'deep',
      style: 'afro',
      hair: '#8b8288',
      hairLine: '#443a40',
      hairHi: '#c9c1c6',
      brow: '#4a3c40',
      lash: 1,
      old: 1,
      glasses: '#c8942e',
      shirt: ['#f7e3b0', '#dcc081', '#76592a'],
      overall: ['#3f7f94', '#2c6075', '#12303c'],
      legs: ['#3f7f94', '#2c6075', '#12303c'],
      shoe: ['#e0a33a', '#6d4606'],
      wide: 19,
    },
    tags: {
      name: 'Jamshid',
      skin: 'olive',
      style: 'short',
      hair: '#2a2023',
      hairLine: '#100a0c',
      hairHi: '#6b5a5c',
      brow: '#1f1618',
      beard: '#6b4c40',
      trim: 1,
      shirt: ['#fff6e0', '#e3d3ac', '#6e5a30'],
      vest: ['#a4443c', '#7f302b', '#421512'],
      legs: ['#4a5d8a', '#35456b', '#1a2440'],
      shoe: ['#8a5a30', '#3a2210'],
      wide: 20,
    },
    bulk: {
      name: 'David',
      skin: 'deep',
      style: 'short',
      hair: '#a39c9c',
      hairLine: '#4a4242',
      hairHi: '#d6d0d0',
      brow: '#6e6464',
      thickBrow: 1,
      old: 1,
      shirt: ['#d9a441', '#b07f26', '#5e400c'],
      overall: ['#7a5a8f', '#5c4270', '#2c1c3a'],
      legs: ['#7a5a8f', '#5c4270', '#2c1c3a'],
      shoe: ['#8a5a30', '#3a2210'],
      wide: 20,
    },
    walker1: {
      name: 'Benjamin',
      skin: 'deep',
      style: 'short',
      hair: '#1d1413',
      hat: 'cap',
      capCol: ['#f0b429', '#cc8d14', '#6d4606'],
      shirt: ['#5ea4d8', '#3a78ad', '#16335c'],
      collar: '#fff',
      legs: ['#e2c79a', '#c0a06d', '#6b4e28'],
      leg: 18,
    },
    walker2: {
      name: 'Isambard',
      skin: 'fair',
      style: 'short',
      hair: '#c8622a',
      hairLine: '#7c3512',
      hairHi: '#f0a066',
      beard: '#d9743a',
      shirt: ['#4f9f8f', '#377a6d', '#143d36'],
      overall: null,
      legs: ['#7a5a44', '#5b412f', '#2f1e13'],
      wide: 20,
      leg: 17,
    },
    walker3: {
      name: 'Sophie',
      skin: 'tan',
      style: 'tail',
      hair: '#3a2118',
      hairLine: '#1c0d07',
      hairHi: '#7a5040',
      lash: 1,
      kid: 1,
      size: 0.84,
      body: 27,
      leg: 13,
      wide: 16,
      dress: 1,
      bare: 1,
      shirt: ['#f2a0b5', '#d47a92', '#7a2c44'],
      stripes: '#ffe6ee',
      short: 1,
      shoe: ['#fff', '#6e7488'],
      tie: '#fbc31c',
    },
    walker4: {
      name: 'Katherine',
      skin: 'deep',
      style: 'bun',
      hair: '#3a3034',
      hairLine: '#171013',
      hairHi: '#77686c',
      lash: 1,
      glasses: '#c0392f',
      shirt: ['#f6a13a', '#d67f1c', '#7a3f08'],
      collar: '#fff6dd',
      legs: ['#3f6f8f', '#2c526c', '#14293a'],
      shoe: ['#e0564a', '#64170f'],
      wide: 17,
      chair: ['#e0564a', '#b23a33', '#4f130d'],
      bag: 1,
    },
    walker5: {
      name: 'Omar',
      skin: 'olive',
      style: 'short',
      hair: '#54392a',
      hairLine: '#24140c',
      hairHi: '#8a644a',
      thickBrow: 1,
      brow: '#3a251a',
      beard: '#7a5238',
      trim: 1,
      shirt: ['#fff3da', '#dfcba4', '#6e5a34'],
      vest: ['#c0564a', '#95392f', '#4f1812'],
      legs: ['#6b6f86', '#4e5268', '#262938'],
      cane: 1,
      wide: 18.5,
      leg: 16,
    },
  }
  return { draw, CAST, SKIN }
})()
