import type { Player } from '../physics/player'
import * as T from 'three'
import { C, roof } from '../config'
export class Camera extends T.PerspectiveCamera {
  constructor() {
    super(50, 1, 0.08, 230)
  }
  lift = 0
  private vertical = 0
  private sway = 0
  private fresh = true
  reset() {
    this.vertical = this.sway = this.lift = this.position.x = 0
    this.fresh = true
  }
  resize(w: number, h: number) {
    this.aspect = w / h
  }
  follow(player: Player, menu: boolean, speed: number, dt: number, hit: number, reduced: boolean) {
    const ratio = this.aspect
    const desired = menu ? 49 : 57 + (speed - C.start) * (reduced ? 0.18 : 0.32)
    const fov = this.fresh ? desired : T.MathUtils.damp(this.fov, desired, 6, dt)
    this.fresh = false
    const tan = Math.tan((fov * Math.PI) / 360)
    const z = menu ? Math.max(4.99, 1.98 / ratio) : Math.max(6.6, 3.66 / (ratio * tan))
    this.fov = fov
    this.updateProjectionMatrix()
    if (menu) this.lift = 0
    const base = Math.min(player.y, player.lastFloor)
    this.lift = T.MathUtils.damp(this.lift, base, 10, dt)
    this.vertical = T.MathUtils.damp(this.vertical, player.y, 10, dt)
    this.sway = T.MathUtils.damp(this.sway, reduced || menu ? 0 : player.target - player.x, 7, dt)
    this.rotation.z = this.sway * 0.012
    const height = menu ? z * 0.324 : 3.55 + (z - 6.6) * 0.202 + 0.28 * this.lift
    const target = menu || ratio < 0.85 ? 0 : player.x * 0.34
    this.position.x += (target - this.position.x) * (menu ? 1 : 1 - Math.exp(-6 * dt))
    // Keep the lens under the crossbeams on tall portrait screens, even at the apex of a roof jump.
    this.position.y = Math.min(
      9.7,
      height + (menu ? 0 : this.lift * 0.68 + this.vertical * 0.32) + (reduced ? 0 : hit * 0.11),
    )
    this.position.z = z
    this.rotation.x = menu
      ? -0.062
      : -Math.atan(height / z) + Math.atan((0.62 - (0.11 * this.lift) / roof) * tan)
  }
}
