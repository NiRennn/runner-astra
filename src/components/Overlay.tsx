import { Button } from './Button'
import { Icon } from './Icon'
import { Settings } from './Settings'
import { Result } from './Result'
const headings = { SETTINGS: 'Настройки', PAUSED: 'Пауза', GAME_OVER: 'Финиш!' }
export function Overlay({ screen }: { screen: keyof typeof headings }) {
  const lost = screen === 'GAME_OVER'
  return (
    <section id="overlay">
      <div className="panel" role="dialog" aria-labelledby="heading">
        <h2 id="heading">{headings[screen]}</h2>
        {lost ? <Result /> : <Settings />}
        {screen === 'PAUSED' && (
          <Button className="primary" command="resume">
            <i>
              <Icon name="play" />
            </i>
            Продолжить
          </Button>
        )}
        {screen !== 'SETTINGS' && (
          <Button className={lost ? 'primary' : undefined} command="restart">
            <i>
              <Icon name="again" />
            </i>
            <span>{lost ? 'Ещё раз' : 'Заново'}</span>
          </Button>
        )}
        <Button command="menu">В меню</Button>
      </div>
    </section>
  )
}
