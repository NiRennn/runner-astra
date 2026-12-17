import type { Move, Item, Obstacle, Emit } from '../types'
import { C, shapes, clamp, rampLength, roof, car } from '../config'
export function overlaps(p: Player, o: Obstacle, distance: number) {
  const s = shapes[o.kind]
  return (
    Math.abs(p.x - o.x) < s.width / 2 + C.halfWidth &&
    Math.abs(distance - o.d) < s.length / 2 + C.halfDepth
  )
}
// The ramp belongs to its car. Sample the leading edge of the feet, so
// the train front and the top of the ramp meet at the same instant.
export function surface(o: Obstacle, d: number) {
  if (o.ramp && d < o.d - car / 2) return roof * clamp(1 + (d - o.d + car / 2) / rampLength, 0, 1)
  return roof
}
function onTrack(p: Player, o: Obstacle, d: number) {
  return (
    Math.abs(p.x - o.x) < shapes.train.width / 2 + C.halfWidth &&
    d >= o.d - car / 2 - (o.ramp ? rampLength : 0) &&
    d <= o.d + car / 2 + 2 * C.halfDepth
  )
}
export function collides(p: Player, o: Obstacle, distance: number) {
  if (o.kind === 'train') {
    const front = distance + C.halfDepth
    return onTrack(p, o, front) && p.y + 1e-6 < surface(o, front)
  }
  const s = shapes[o.kind]
  return (
    overlaps(p, o, distance) && p.y < s.top && p.y + (p.slide > 0 ? C.crouch : C.height) > s.bottom
  )
}
export class Player {
  x = 0
  target = 0
  y = 0
  grounded = true
  floor = 0
  lastFloor = 0
  slope = 0
  vy = 0
  slide = 0
  landing = 0
  buffer = 0
  dive = false
  sound: Emit
  constructor(sound: Emit) {
    this.sound = sound
  }
  blocked(obs: Item[], d: number) {
    return obs.some((o) => o.kind === 'arch' && !o.hit && overlaps(this, o, d))
  }
  action(key: Move, obs: Item[], d: number) {
    if (key === 'left' || key === 'right') {
      this.target = clamp(this.target + (key === 'left' ? -1 : 1) * C.lane, -C.lane, C.lane)
      return
    }
    if (key === 'jump') {
      if (!this.grounded || this.vy > 0 || this.blocked(obs, d)) {
        this.buffer = C.buffer
        return
      }
      this.slide = this.buffer = this.landing = 0
      this.vy = C.jump + this.slope * 0.52
      this.sound('jump')
    }
    if (key === 'down') {
      this.buffer = 0
      if (!this.grounded) {
        this.vy = -15
        this.dive = true
      } else {
        this.vy = 0
        this.dive = false
        if (this.slide > 0) return
        this.slide = C.slide
        this.sound('down')
      }
    }
  }
  update(dt: number, obs: Item[], d: number) {
    const max = (dt * C.lane) / C.shift
    this.x += clamp(this.target - this.x, -max, max)
    this.landing = Math.max(0, this.landing - 6 * dt)
    const front = d + C.halfDepth
    let floor = 0
    for (const o of obs) {
      if (o.kind !== 'train' || o.hit || !onTrack(this, o, front)) continue
      const top = surface(o, front)
      // Only a ramp can lift the feet. A train's vertical face remains solid.
      const rise =
        o.ramp && front < o.d - car / 2 + C.max * dt ? (roof * C.max * dt) / rampLength : 0
      if (top <= this.y + rise + 1e-6) floor = Math.max(floor, top)
    }
    const wasGrounded = this.grounded
    this.slope = wasGrounded ? Math.max(0, (floor - this.floor) / dt) : 0
    this.floor = floor
    if (this.vy > 0 || floor < this.y - 1e-6) this.grounded = false
    if (!this.grounded) {
      this.y += (this.vy - C.gravity * dt * 0.5) * dt
      this.vy -= C.gravity * dt
      if (this.y <= floor + 1e-7) {
        this.landing = 1
        this.grounded = true
        this.vy = 0
        if (this.dive) {
          this.dive = false
          this.action('down', obs, d)
        }
      }
    }
    if (this.grounded) this.lastFloor = this.y = floor
    if (this.slide > 0) {
      // Stay tucked until clear of the overhead bar.
      if (this.slide > C.slide * 0.18 || !this.blocked(obs, d))
        this.slide = Math.max(0, this.slide - dt)
    }
    if (this.buffer > 0) {
      this.buffer -= dt
      if (this.grounded && !this.blocked(obs, d)) this.action('jump', obs, d)
    }
  }
}
