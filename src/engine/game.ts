import { Mission, boostSeconds } from '../mechanics/missions'
import type { Item, Row, Move, Emit, Token, Hazard } from './types'
import { C, points, speedAt, shapes } from './config'
import { Player, collides } from './physics/player'
import { regular, type Race } from './settings'
import { Track, exit, approach } from './generation/track'
export const states = {
  LOADING: 'LOADING',
  MENU: 'MENU',
  RUNNING: 'RUNNING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
} as const
export type Phase = keyof typeof states
const { LOADING, MENU, RUNNING, PAUSED, GAME_OVER } = states
const timed = ['magnet', 'double', 'immune'] as const
export class Game {
  mission = new Mission()
  rules = regular
  state: Phase = LOADING
  pool: Item[] = []
  objects: Item[] = []
  rows: Row[] = []
  emit: Emit
  player!: Player
  track!: Track
  reason!: Hazard | ''
  distance!: number
  score!: number
  remaining = 0
  nextPiece = 0
  coins!: number
  time!: number
  phase!: number
  crash!: number
  magnet!: number
  double!: number
  immune!: number
  speed!: number
  committed!: boolean
  newRecord!: boolean
  shield!: boolean
  constructor(emit: Emit = () => {}) {
    this.emit = emit
    this.reset()
  }
  reset() {
    while (this.objects.length) this.pool.push(this.objects.pop()!)
    this.rows.length = 0
    this.mission.reset(this.mission.mode)
    this.player = new Player(this.emit)
    this.distance =
      this.score =
      this.coins =
      this.time =
      this.phase =
      this.crash =
      this.magnet =
      this.double =
      this.immune =
        0
    this.committed = this.newRecord = false
    this.shield = false
    this.reason = ''
    this.speed = this.rules.start
  }
  menu() {
    this.reset()
    this.state = MENU
  }
  start(seed: number, training = true, remaining = 0, rules: Race = regular) {
    if (this.state === RUNNING) return
    this.rules = { ...rules }
    this.reset()
    // Reserve the usual working set without allocating more on every restart.
    while (this.pool.length < 144) this.pool.push({ kind: 'coin', x: 0, d: 0, y: 0 })
    this.remaining = remaining
    this.nextPiece = 65
    this.track = new Track(seed, training, undefined, this.rules)
    this.state = RUNNING
    this.fill()
  }
  fill() {
    while (exit(this.track.last) < this.distance + C.view) {
      const { objects, rows } = this.track.next()
      this.rows.push(...rows)
      for (const o of objects) {
        const item = this.pool.pop() ?? ({ kind: 'coin', x: 0, d: 0, y: 0 } satisfies Token)
        if (item.obstacle) delete item.meet
        item.hit = item.flying = false
        item.y = 0
        item.obstacle = item.ramp = false
        Object.assign(item, o)
        if (item.obstacle && item.meet !== undefined) item.d += approach
        if (this.remaining && item.kind === 'coin' && item.d >= this.nextPiece) {
          item.kind = 'piece'
          this.nextPiece = item.d + 145
        } else if (item.kind === 'coin') {
          item.kind = this.mission.spawn(item.d) ?? 'coin'
        }
        this.objects.push(item)
      }
    }
  }
  pause() {
    if (this.state === RUNNING) this.state = PAUSED
  }
  resume() {
    if (this.state === PAUSED) this.state = RUNNING
  }
  action(key: Move) {
    if (this.state === RUNNING) this.player.action(key, this.objects, this.distance)
  }
  finish(kind: Hazard) {
    if (this.state !== RUNNING) return
    this.state = GAME_OVER
    this.reason = kind
    this.emit('crash')
  }
  collect(o: Token) {
    if (o.kind === 'piece') {
      this.remaining--
      this.emit('piece')
      if (!this.remaining)
        for (const item of this.objects) if (item.kind === 'piece' && item !== o) item.kind = 'coin'
    } else if (o.kind === 'coin') {
      this.coins++
      this.score += points(0, 1, this.double > 0)
      if (this.mission.ticket()) this.double += boostSeconds
    } else if (o.kind === 'shield') this.shield = true
    else if (o.kind === 'magnet' || o.kind === 'double') this[o.kind] = C[o.kind]
    else this.score += this.mission.add(o.kind)
    this.emit(o.kind === 'coin' ? 'coin' : 'bonus', o.x, o.y)
  }
  clearPath(o: Token) {
    const dx = o.x - this.player.x,
      dz = o.d - this.distance
    for (const b of this.objects) {
      if (!b.obstacle || b.hit || b.kind === 'arch') continue
      const s = shapes[b.kind]
      // Intersect the horizontal segment with the solid obstacle footprint.
      let lo = 0,
        hi = 1
      if (Math.abs(dx) < 1e-6) {
        if (Math.abs(o.x - b.x) > s.width / 2) continue
      } else {
        const t = (b.x - this.player.x) / dx,
          r = s.width / 2 / Math.abs(dx)
        lo = Math.max(lo, t - r)
        hi = Math.min(hi, t + r)
      }
      if (Math.abs(dz) < 1e-6) {
        if (Math.abs(o.d - b.d) > s.length / 2) continue
      } else {
        const t = (b.d - this.distance) / dz,
          r = s.length / 2 / Math.abs(dz)
        lo = Math.max(lo, t - r)
        hi = Math.min(hi, t + r)
      }
      if (lo <= hi && Math.min(o.y, this.player.y + 0.9) < s.top) return false
    }
    return true
  }
  pickup(o: Token, dt: number) {
    const p = this.player,
      dx = p.x - o.x,
      dy = p.y + (p.slide ? 0.46 : 0.92) - o.y,
      dz = this.distance - o.d
    if (Math.abs(dx) < 0.65 && Math.abs(dz) < 0.66 && Math.abs(dy) < 0.93) return true
    if (o.kind !== 'coin') return false
    if (
      !o.flying &&
      this.magnet > 0 &&
      Math.abs(dy) < 2.4 &&
      dx * dx + dy * dy + dz * dz < C.range ** 2 &&
      this.clearPath(o)
    )
      o.flying = true
    if (o.flying) {
      const f = Math.min(1, dt * 19)
      o.x += dx * f
      o.y += dy * f
      o.d += dz * f + this.speed * dt * (1 - f)
    }
    return false
  }
  step(dt: number) {
    if (this.state === GAME_OVER) {
      this.crash += dt
      return
    }
    if (this.state !== RUNNING) return
    this.time += dt
    const move = this.speed * dt
    this.distance += move
    this.speed = speedAt(this.distance, this.rules)
    for (const o of this.objects) {
      if (o.obstacle && o.meet !== undefined) {
        // Moving and stationary trains occupy the same interval at the encounter.
        o.d = o.meet + Math.min(approach, (o.meet - this.distance) * 0.52)
      }
    }
    this.score += points(move, 0, this.double > 0)
    this.phase += dt * (10 + this.speed * 0.28)
    const p = this.player
    p.update(dt, this.objects, this.distance)
    for (const key of timed) this[key] = Math.max(0, this[key] - dt)
    for (let i = this.objects.length - 1; i >= 0; i--) {
      const o = this.objects[i]
      let remove =
        o.d < this.distance - (o.obstacle ? shapes[o.kind].length / 2 + C.behind : C.behind)
      if (o.obstacle && !o.hit && collides(p, o, this.distance)) {
        if (!this.immune) {
          if (!this.shield) {
            this.finish(o.kind)
            return
          }
          this.shield = false
          this.immune = C.immune
          this.emit('break', p.x, p.y + 1)
        }
        o.hit = true
      }
      if (
        !o.obstacle &&
        !remove &&
        (o.flying || o.d >= this.distance - 0.66) &&
        this.pickup(o, dt)
      ) {
        this.collect(o)
        remove = true
      }
      if (remove) {
        this.pool.push(o)
        this.objects[i] = this.objects.at(-1)!
        this.objects.pop()
      }
    }
    while (this.rows.length && exit(this.rows[0]) < this.distance) {
      if (this.rows.shift()!.endsIntro) this.emit('trained')
    }
    this.fill()
  }
}
