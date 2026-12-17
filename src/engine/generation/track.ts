import { regular, type Race } from '../settings'
import type { Row, Token, Item, Spec, Pattern, Hazard } from '../types'
import { C, jumpTime, shapes, speedAt, rampLength, car, roof, roofGap } from '../config'
import {
  elevated,
  exitLane,
  roofStart,
  roofEnd,
  validRoof,
  addTrains,
  placeRoofToken,
} from './roofs'
const kinds: Record<string, Hazard> = { t: 'train', w: 'wall', j: 'low', s: 'arch' }
const lanes = [-1, 0, 1]
// Each row specifies a safe lane, including any required action on that lane.
const specs: [string, number, ...Spec[]][] = [
  ['shift', 0, ['.w.', -1]],
  ['leap', 0, ['jjj', -1]],
  ['duck', 0, ['sss', -1]],
  ['rest', 0, ['...', 0]],
  ['platform', 0, ['w.t', 0]],
  ['freight', 0, ['t.t', 0]],
  ['fence', 0, ['wjw', 0]],
  ['sign', 0, ['wsw', 0]],
  ['switch', 0, ['.ww', -1], ['w.w', 0]],
  ['bridge', 0.17, ['wjw', 0], ['.wt', -1]],
  ['slalom', 0.08, ['ww.', 1], ['w.w', 0], ['.ww', -1]],
  ['tunnel', 0.32, ['tst', 0]],
  ['yard', 0.38, ['jtj', 1], ['sww', -1]],
  ['steps', 0.48, ['jwj', -1], ['wsw', 0], ['ww.', 1]],
  ['express', 0.59, ['t.w', 0], ['.tw', -1]],
  ['cross', 0.73, ['wws', 1], ['jww', -1], ['.sw', 0]],
  ['board', 0, ['trt', 0, [0, 1]]],
  ['climb', 0, ['rt.', -1, [0]]],
  ['transfer', 0, ['ttr', 1, [0, 0]]],
  ['flyover', 0, ['trt', 0, [-1, 0]]],
  ['return', 0.1, ['.tr', 1, [1, 0]]],
  ['port', 0.1, ['rtt', -1, [0, 1]]],
  ['straight', 0, ['trt', 0, [0]]],
  ['zigzag', 0.34, ['trt', 0, [1, 0, -1]]],
  ['harbor', 0.45, ['rtt', -1, [-1, 0, 1]]],
  ['terminal', 0.55, ['ttr', 1, [0, -1, -1]]],
  ['quay', 0, ['.ww', -1], ['w.w', 0], ['ww.', 1]],
  ['weave', 0.08, ['wjs', 0], ['.ww', -1], ['wsw', 0]],
  ['crossing', 0.18, ['ssw', 0], ['ww.', 1], ['w.w', 0], ['jww', -1]],
  ['double', 0.28, ['jjw', 0], ['wjj', 1], ['sss', 1]],
  ['rush', 0.85, ['tjt', 0], ['sss', 0], ['wwj', 1]],
]
const reach =
  (C.jump - Math.sqrt(C.jump ** 2 - 2 * C.gravity * (shapes.low.top + 0.12))) / C.gravity
const pad = (s: { length: number }) => s.length / 2 + C.halfDepth
function rowSize(cells: string) {
  let r = 0
  for (const c of cells) if (kinds[c]) r = Math.max(r, pad(shapes[kinds[c]]))
  return r
}
export function entry(row: Row) {
  return elevated(row) ? C.halfDepth : rowSize(row.cells)
}
export function exit(row: Row) {
  return elevated(row)
    ? roofEnd(row) + C.halfDepth
    : row.d + rowSize(row.cells) + (row.incoming === undefined ? 0 : approach)
}
function actionTime(c: string) {
  return c === 'j' ? jumpTime : c === 's' ? C.slide : 0
}
function required(a: Row, b: Row) {
  const moves = Math.abs(b.lane - exitLane(a)) * C.shift
  const reset = actionTime(a.cells[a.lane + 1]) / 2 + actionTime(b.cells[b.lane + 1]) / 2
  const fall = elevated(a) ? Math.sqrt((2 * roof) / C.gravity) : 0
  return (
    C.margin +
    Math.max(
      C.reaction + Math.max(moves, actionTime(b.cells[b.lane + 1]) / 2),
      reset,
      fall + actionTime(b.cells[b.lane + 1]) / 2,
    )
  )
}
// Conservative proof: clear the entire previous row, then react, translate,
// and center each vertical action on the next row. No shield or shortcuts.
export function validPair(a: Row, b: Row, v: number) {
  if (!lanes.includes(b.lane) || !/^[.twjsr]{3}$/.test(b.cells)) return false
  const c = b.cells[b.lane + 1]
  if (b.cells.includes('r') || elevated(b)) {
    if (c !== 'r' || !/^([.t]*r[.t]*)$/.test(b.cells) || !validRoof(b)) return false
  }
  if (!'.jsr'.includes(c) || v < C.start || v > C.max) return false
  if (
    'js'.includes(c) &&
    pad(shapes[kinds[c]]) / C.start + C.dt > actionTime(c) / 2 - (c === 'j' ? reach : 0)
  )
    return false
  return (b.d - exit(a) - entry(b)) / v >= required(a, b)
}
export const approach = 22
const initial = { cells: '...', lane: 0, d: 0 }
export function layout(
  pattern: Pattern,
  prev: Row = initial,
  difficulty = 1,
  forceSpeed?: number,
  rules: Race = regular,
) {
  let last = prev
  const rows = []
  for (const [cells, lane, destinations] of pattern.rows) {
    const row: Row = { cells, lane, d: 0 }
    if (destinations) {
      row.route = [lane, ...destinations]
      row.gap = roofGap
    }
    // bound speed through the next row under constant acceleration
    const v = forceSpeed ?? speedAt(exit(last) + C.view, rules)
    if (v < pattern.min || v > pattern.max || !pattern.entries.includes(exitLane(prev))) return null
    const seconds =
      required(last, row) +
      0.22 * (1 - difficulty) +
      0.035 +
      Math.max(0, 50 - rules.challenge) * 0.009
    row.d = exit(last) + entry(row) + seconds * v
    if (!validPair(last, row, v)) return null
    rows.push(row)
    last = row
  }
  return rows
}
export const patterns = specs.map<Pattern>(([name, level, ...rows]) => ({
  name,
  onRoof: !!rows[0][2],
  level,
  rows,
  min: C.start + level * (C.max - C.start) * 0.65,
  max: C.max,
  entries: lanes,
  length(prev, difficulty, v) {
    const r = layout(this, prev, difficulty, v)
    return r ? r.at(-1)!.d - (prev?.d ?? 0) : 0
  },
}))
// Travel time from the starting line, including the capped-speed section.
function elapsed(d: number, forceSpeed: number | undefined, rules: Race) {
  if (forceSpeed) return d / forceSpeed
  const capDistance = (rules.max ** 2 - rules.start ** 2) / (2 * rules.accel)
  return (speedAt(d, rules) - rules.start) / rules.accel + Math.max(0, d - capDistance) / rules.max
}
export class Track {
  seed: number
  training: boolean
  forceSpeed?: number
  last: Row
  index: number
  prev: string
  roofSeconds: number
  bonusAt: number
  bonusIndex: number
  private expressAt = 100
  readonly rules: Race
  constructor(seed: number, training = true, forceSpeed?: number, rules: Race = regular) {
    this.rules = rules
    this.seed = seed >>> 0
    this.forceSpeed = forceSpeed
    this.last = { ...initial }
    this.training = training
    this.index = 0
    this.prev = ''
    this.roofSeconds = 0
    this.bonusAt = 70
    this.bonusIndex = 0
  }
  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  next() {
    const { rules } = this
    const prev = this.last,
      v = this.forceSpeed ?? speedAt(prev.d, rules)
    const diff = Math.min(
      1,
      Math.max(0, (v - rules.start) / (rules.max - rules.start) + (rules.challenge - 50) / 100),
    )
    const intro = this.training && this.index < 3
    const firstRoof = this.index === (this.training ? 3 : 0)
    const total = elapsed(exit(prev), this.forceSpeed, rules)
    const deficit = total * rules.roofShare - this.roofSeconds
    // Keep alternating rail challenges and roof runs, correcting for the
    // actual duration of past segments instead of counting patterns.
    const wantRoof = firstRoof || (!intro && deficit > (elevated(prev) ? 3.5 : 0))
    const choices = patterns.filter(
      (p) =>
        p.name !== this.prev &&
        p.level <= diff &&
        v >= p.min &&
        v <= p.max &&
        p.onRoof === wantRoof &&
        (p.name !== 'rest' || (this.index > 4 && this.random() < 0.3)),
    )
    const p = intro
      ? patterns[this.index]
      : firstRoof
        ? patterns.find((p) => p.name === 'board')!
        : choices[Math.floor(this.random() * choices.length)]
    const rows = layout(p, prev, diff, this.forceSpeed, rules)
    if (!rows) throw Error('Недопустимый участок ' + p.name)
    // Reserve the entire approach on the last row, outside the route and roof landings.
    const last = rows.at(-1)!
    if (!intro && !elevated(last) && rules.traffic > 0 && last.d >= this.expressAt) {
      const other = lanes.filter((l) => l !== last.lane)
      last.incoming = other[(this.seed >>> 12) % 2]
      const chars = [...last.cells]
      chars[last.incoming + 1] = 't'
      last.cells = chars.join('')
      last.d += car / 2 + C.halfDepth
      this.expressAt = last.d + 80 + (100 - rules.traffic) * 3
    }
    if (this.index === 0) {
      const safeEnd = C.safe * v + 0.5 * rules.accel * C.safe ** 2
      const extra = Math.max(0, safeEnd + 4 + entry(rows[0]) - rows[0].d)
      for (const row of rows) row.d += extra
    }
    const objects: Item[] = []
    if (this.index === 0 && rows[0].lane !== 0) {
      for (let d = 5; d < 23; d += 2.5) objects.push({ kind: 'coin', x: 0, y: 0.84, d })
    }
    for (const row of rows) {
      const { d, lane, cells } = row,
        x = lane * C.lane
      if (intro && this.index === 2) row.endsIntro = true
      const up = elevated(row)
      if (up) {
        this.roofSeconds +=
          elapsed(roofEnd(row), this.forceSpeed, rules) -
          elapsed(roofStart(row), this.forceSpeed, rules)
        addTrains(row, objects)
      } else
        for (const l of lanes) {
          const kind = kinds[cells[l + 1]]
          if (kind)
            objects.push({
              kind,
              x: l * C.lane,
              d,
              obstacle: true,
              ...(l === row.incoming ? { meet: d } : {}),
            })
        }
      const prevEnd = exit(this.last)
      const start =
        row === rows[0] && this.index === 0 && lane !== 0
          ? 32
          : prevEnd + Math.abs(lane - exitLane(this.last)) * C.shift * v + 1.6
      const end = exit(row)
      const step = 2.05 + v * 0.035
      for (let pos = d + Math.floor((end - d) / step) * step; pos >= start; pos -= step) {
        const t = (pos - d) / (this.forceSpeed ?? speedAt(d, rules))
        let y = 0.84
        if (cells[lane + 1] === 'j')
          y += Math.max(0, C.jump ** 2 / (2 * C.gravity) - 0.5 * C.gravity * t * t)
        if (cells[lane + 1] === 's' && Math.abs(t) < C.slide / 2 + C.dt) y = 0.49
        let kind: Token['kind'] = 'coin'
        if (
          pos > this.bonusAt &&
          (up
            ? pos > d + rampLength + car / 2 && pos < d + rampLength + car
            : t < -Math.max(jumpTime, C.slide) / 2 - 0.06)
        ) {
          kind = (['magnet', 'shield', 'double'] as const)[this.bonusIndex++ % 3]
          this.bonusAt = pos + v * (rules.bonus + this.random() * 3)
        }
        const token: Token = { kind, x, y, d: pos }
        if (up) placeRoofToken(row, token, this.forceSpeed, rules)
        objects.push(token)
      }
      this.last = row
    }
    this.index++
    this.prev = p.name
    return { rows, objects, name: p.name }
  }
}
