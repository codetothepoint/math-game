// The panel every stall's lesson is shown on (specs/towns-and-stalls.md TS-34, specs/stalls/w04-bakery.md BK-133): where its
// buttons are, and which way it is split, for any window. Pure: what is drawn on it is the stall's.
/** `back`: there is a step before this one. `more`: this step offers the deeper lesson. */
export function panelFrame({ W, H, safe }, { back, more }) {
  const side = W > H * 1.25,
    bw = 112,
    bh = 52,
    left = safe.left,
    right = W - safe.right,
    nav = H - safe.bottom - 20 - bh,
    tx = side ? W * 0.56 + 16 : left + 28,
    tw = right - 28 - tx
  const buttons = {
    close: { x: right - 62, y: safe.top + 14, w: 48, h: 48 },
    turn: { x: right - 24 - bw, y: nav, w: bw, h: bh },
    ...(back
      ? { back: { x: side ? right - 24 - bw * 2 - 12 : left + 24, y: nav, w: bw, h: bh } }
      : {}),
    ...(more
      ? {
          more: {
            x: side ? tx : W / 2 - 90,
            y: nav - (side ? (H < 340 ? 52 : 88) : 62),
            w: side ? Math.min(tw, 240) : 180,
            h: 48,
          },
        }
      : {}),
  }
  return { side, left, right, nav, bh, tx, tw, buttons }
}
