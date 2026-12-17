import { SkinAction } from './SkinAction'
import { Button } from './Button'
import { Icon } from './Icon'
import { SkinPicker } from './SkinPicker'
import { AudioButtons } from './Settings'
import { useGameStore } from '../store'
export function Menu() {
  const balance = useGameStore((s) => s.save.coins)
  const best = useGameStore((s) => s.save.best)
  return (
    <section id="menu">
      <div className="top">
        <div>
          <div className="stat record">
            <i>
              <Icon name="cup" />
            </i>
            <div>
              <small>Рекорд</small>
              <span className="best">{best.toLocaleString('ru')}</span>
            </div>
          </div>
          <div className="wallet">
            <i>
              <Icon name="coin" />
            </i>
            {balance.toLocaleString('ru')}
          </div>
        </div>
        <div className="row">
          <AudioButtons />
          <Button className="icon" command="settings" aria-label="Настройки">
            <i>
              <Icon name="gear" />
            </i>
          </Button>
        </div>
      </div>
      <h1 aria-label="Rail Dash">
        <span data-word="RAIL">RAIL</span>
        <span data-word="DASH">DASH</span>
      </h1>
      <SkinPicker />
      <div className="bottom">
        <SkinAction>
          <Button className="primary" command="start">
            <i>
              <Icon name="play" />
            </i>
            Играть
          </Button>
        </SkinAction>
      </div>
    </section>
  )
}
