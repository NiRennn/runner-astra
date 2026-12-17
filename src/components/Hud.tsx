import { Mission } from './Mission'
import { goal } from '../mechanics/puzzle'
import { Button } from './Button'
import { Icon } from './Icon'
import { useGameStore } from '../store'
export function Hud() {
  const pieces = useGameStore((s) => s.save.pieces)
  const solved = useGameStore((s) => s.save.board === goal)
  const { score, distance, coins, magnet, double, shield } = useGameStore((s) => s.stats)
  return (
    <section id="hud">
      <div className="top">
        <div className="stat">
          <i>
            <Icon name="star" />
          </i>
          <div>
            <span id="score">{score}</span>
            <small id="distance">{distance} м</small>
          </div>
        </div>
        <div className="row">
          <div className="stat">
            <i>
              <Icon name="coin" />
            </i>
            <span id="coins">{coins}</span>
          </div>
          <Button className="icon" aria-label="Пауза" command="pause">
            <i>
              <Icon name="pause" />
            </i>
          </Button>
        </div>
      </div>
      <div id="powers">
        <Mission />
        {!solved && <b className="pieceCount">🧩 {pieces}/8</b>}
        {magnet > 0 && (
          <b id="magnet">
            <i>
              <Icon name="magnet" />
            </i>
            <span>{magnet} с</span>
          </b>
        )}
        {double > 0 && (
          <b id="double">
            ×2 <span>{double} с</span>
          </b>
        )}
        {shield && (
          <b id="shield">
            <i>
              <Icon name="shield" />
            </i>
            Щит
          </b>
        )}
      </div>
    </section>
  )
}
