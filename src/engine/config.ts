export const C = {
  lane: 2.5,
  start: 12,
  max: 28,
  accel: 0.23,
  shift: 0.16,
  gravity: 20,
  jump: 9,
  slide: 0.8,
  buffer: 0.115,
  halfWidth: 0.27,
  halfDepth: 0.25,
  height: 1.75,
  crouch: 0.78,
  dt: 1 / 120,
  reaction: 0.42,
  margin: 0.13,
  safe: 4,
  view: 115,
  behind: 26,
  magnet: 8,
  double: 10,
  immune: 1.25,
  range: 7,
  meter: 2,
  coin: 25,
}
export const shapes = {
  low: { width: 2.08, length: 0.48, bottom: 0, top: 0.87 },
  arch: { width: 2.15, length: 0.55, bottom: 1.56, top: 2.74 },
  wall: { width: 2.14, length: 1.24, bottom: 0, top: 3.55 },
  train: { width: 2.26, length: 16, bottom: 0, top: 3.53 },
}
export const rampLength = 11
export const roof = shapes.train.top
export const car = shapes.train.length
export const roofGap = 5
export const skinNames = ['Искра', 'Мята', 'Комета', 'Фантом']
export const speedAt = (d: number, rules: Pick<typeof C, 'max' | 'start' | 'accel'> = C) =>
  Math.min(rules.max, Math.sqrt(rules.start ** 2 + 2 * rules.accel * d))
export const jumpTime = (2 * C.jump) / C.gravity
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
export const points = (d: number, coins: number, double: boolean) =>
  (d * C.meter + coins * C.coin) * (double ? 2 : 1)
