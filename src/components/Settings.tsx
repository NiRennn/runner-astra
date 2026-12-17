import { Button } from './Button'
import { Icon } from './Icon'
import { useGameStore } from '../store'
export function AudioButtons() {
  const music = useGameStore((s) => s.save.music)
  const sound = useGameStore((s) => s.save.sound)
  return (
    <>
      <Button
        command="music"
        className="icon"
        aria-label="Музыка"
        title="Музыка"
        aria-pressed={music}
      >
        <Icon name={music ? 'music' : 'musicOff'} />
      </Button>
      <Button
        command="sound"
        className="icon"
        aria-label="Звуковые эффекты"
        title="Звуковые эффекты"
        aria-pressed={sound}
      >
        <Icon name={sound ? 'sound' : 'mute'} />
      </Button>
    </>
  )
}
export function Settings() {
  const high = useGameStore((s) => s.save.high)
  return (
    <div id="prefs">
      <div className="row">
        <AudioButtons />
      </div>
      <Button command="quality">Графика · {high ? 'Высокая' : 'Низкая'}</Button>
    </div>
  )
}
