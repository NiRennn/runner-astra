import type { Row, RoofRow, Item, Token } from '../types'
import { C, jumpTime, roof, rampLength, car, roofGap, clamp, speedAt } from '../config'

// One continuous roof per leg. Each following leg has its own landing lane.
const deck = 2 * car
export function elevated(row: Row): row is RoofRow {
  return !!row.route
}
export function roofStart(row: Row) {
  return row.d + rampLength
}
export function roofEnd(row: RoofRow) {
  return roofStart(row) + row.route.length * deck + (row.route.length - 1) * row.gap
}
export function gapCenter(row: RoofRow, i = 0) {
  return roofStart(row) + deck + row.gap / 2 + i * (deck + row.gap)
}
export function gapIndex(row: RoofRow, d: number) {
  return clamp(Math.round((d - gapCenter(row)) / (deck + row.gap)), 0, row.route.length - 2)
}
export function exitLane(row: Row) {
  return row.route?.at(-1) ?? row.lane
}

export function validRoof(row: Row) {
  const { route, gap } = row
  if (
    !route ||
    route.length < 2 ||
    row.lane !== route[0] ||
    gap === undefined ||
    !Number.isFinite(gap) ||
    gap < roofGap
  )
    return false
  if (
    !route.every(
      (lane, i) =>
        Number.isInteger(lane) && Math.abs(lane) <= 1 && (!i || Math.abs(lane - route[i - 1]) <= 1),
    )
  )
    return false
  // At minimum speed the feet must clear the gap. At maximum speed
  // there must be time to land, react and take off again.
  return (
    gap + 2 * C.halfDepth <= C.start * (jumpTime - 2 * C.margin) &&
    (deck + gap) / C.max >= jumpTime + C.margin + C.reaction * 0.5 &&
    C.shift + 2 * C.margin < jumpTime
  )
}

export function addTrains(row: RoofRow, objects: Item[]) {
  const { route, gap } = row
  const wagon = (lane: number, front: number, ramp = false) =>
    objects.push({
      kind: 'train',
      obstacle: true,
      ramp,
      x: lane * C.lane,
      d: front + car / 2,
    })
  for (let i = 0; i < route.length; i++) {
    const lane = route[i]
    const base = roofStart(row) + i * (deck + gap)
    wagon(lane, base, i === 0)
    wagon(lane, base + car)
    // Short, staggered trains on the adjoining tracks leave the rails
    // visible between convoys. No car straddles the jump window.
    for (const side of [-1, 0, 1]) {
      if (side === lane) continue
      if (i === 0 && row.cells[side + 1] !== 't') continue
      if (i > 0 && Math.abs(side - lane) === 2 && i % 2 === 1) continue
      const offset = side < lane ? (i % 2 ? 12 : 2) : i % 2 ? 3 : 13
      wagon(side, base + offset)
    }
  }
}

export function placeRoofToken(
  row: RoofRow,
  token: Token,
  forceSpeed?: number,
  rules?: import('../settings').Race,
) {
  const i = gapIndex(row, token.d)
  const center = gapCenter(row, i)
  const t = (token.d - center) / (forceSpeed ?? speedAt(center, rules))
  const progress = clamp(0.5 + t / (jumpTime * 0.75), 0, 1)
  const from = row.route[i],
    to = row.route[i + 1]
  token.x = C.lane * (from + (to - from) * progress)
  token.y += roof * clamp((token.d - row.d) / rampLength, 0, 1)
  token.y += Math.max(0, C.jump ** 2 / (2 * C.gravity) - 0.5 * C.gravity * t * t)
}
