import { Mission } from './Mission'
import { useBrand } from '../brands/active'
import { Icon } from './Icon'
import { useGameStore } from '../store'
const reasons = {
  low: 'Не удалось перепрыгнуть барьер',
  train: 'Столкновение с поездом',
  arch: 'Удар о перекладину',
  wall: 'Столкновение с преградой',
}

export function Result() {
  const { reason, score, distance, coins, newRecord } = useGameStore((s) => s.stats)
  const road = useBrand((b) => b.route === 'road')
  const logo = useBrand((b) => b.assets.logo)
  const best = useGameStore((s) => s.save.best)
  return (
    <div id="result">
      {logo && <img className="endLogo" src={logo} alt="" />}
      <Mission result />
      <p id="reason">
        {road && reason === 'train' ? 'Столкновение с грузовиком' : reason && reasons[reason]}
      </p>
      <strong id="total">{score}</strong>
      <small>Очки</small>
      <div className="row">
        <div>
          <i>
            <Icon name="road" />
          </i>
          <span id="meters">{distance} м</span>
        </div>
        <div>
          <i>
            <Icon name="coin" />
          </i>
          <span id="loot">{coins}</span>
        </div>
      </div>
      <p id="medal">{newRecord ? 'Новый рекорд!' : 'Рекорд · ' + best}</p>
    </div>
  )
}
