import { C, jumpTime, roof } from '../src/engine/config'
import { elevated, gapCenter, roofStart, roofEnd } from '../src/engine/generation/roofs'
import { entry } from '../src/engine/generation/track'
import type { Game } from '../src/engine/game'
import type { Row } from '../src/engine/types'

// Follow the reference route with normal player commands, in both Node and Chrome.
export class Autoplay {
  private row?: Row
  private acted = false
  private leg = 0
  roofTicks = 0
  jumps = 0
  turns = 0
  tick(g: Game) {
    const row = g.rows[0]
    if (row !== this.row) {
      this.row = row
      this.acted = false
      this.leg = 0
    }
    const time = (row.d - g.distance) / g.speed
    // Finish switching before the front of a long train, not its center.
    if (time > 0 && time < 0.57 + entry(row) / g.speed && g.player.target !== row.lane * C.lane)
      g.action(g.player.target < row.lane * C.lane ? 'right' : 'left')
    const cmd = row.cells[row.lane + 1]
    if (elevated(row)) {
      if (this.leg < row.route.length - 1) {
        const seconds = (gapCenter(row, this.leg) - g.distance) / g.speed
        if (!this.acted && seconds < jumpTime / 2) {
          if (!g.player.grounded || g.player.y !== roof)
            throw Error('Не удалось оттолкнуться от крыши на ' + g.distance)
          g.action('jump')
          this.acted = true
          this.jumps++
        }
        if (this.acted && seconds < 0.14) {
          const dx = row.route[this.leg + 1] - row.route[this.leg]
          if (dx) {
            g.action(dx > 0 ? 'right' : 'left')
            this.turns++
          }
          this.leg++
          this.acted = false
        }
      }
      if (g.player.y >= roof && g.distance >= roofStart(row) && g.distance < roofEnd(row))
        this.roofTicks++
    } else if (!this.acted && time < (cmd === 'j' ? jumpTime : C.slide) / 2) {
      this.acted = true
      if (cmd === 'j' || cmd === 's') g.action(cmd === 'j' ? 'jump' : 'down')
    }
    g.step(C.dt)
    if (g.state !== 'RUNNING')
      throw Error('Маршрут прерван на ' + g.distance + ' ' + g.reason + ' ' + JSON.stringify(row))
  }
}
