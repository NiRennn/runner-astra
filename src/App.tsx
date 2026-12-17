import { Loading } from './components/Loading'
import { useRef, useEffect } from 'react'
import { useGameStore } from './store'
import { launch } from './engine/runtime'
import { Menu } from './components/Menu'
import { Hud } from './components/Hud'
import { Overlay } from './components/Overlay'

function GameCanvas() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!ref.current) return
    try {
      return launch(ref.current)
    } catch (e) {
      console.error(e)
      useGameStore.setState({
        screen: 'ERROR',
        error:
          'Для игры нужен WebGL 2. Проверьте аппаратное ускорение браузера и обновите страницу.',
      })
    }
  }, [])
  return <canvas ref={ref} aria-label="Игровая трасса" />
}
function LaunchError() {
  const message = useGameStore((s) => s.error)
  return (
    <section id="error" role="alert">
      <div className="panel">
        <h2>Не удалось запустить игру</h2>
        <p>{message}</p>
        <button onClick={() => location.reload()}>Обновить</button>
      </div>
    </section>
  )
}
export function App() {
  const screen = useGameStore((s) => s.screen)
  const debug = useGameStore((s) => s.debug)
  return (
    <>
      <GameCanvas />
      <main data-state={screen}>
        {screen === 'LOADING' && <Loading progress={100} />}
        {screen === 'ERROR' && <LaunchError />}
        {screen === 'MENU' && <Menu />}
        {screen === 'RUNNING' && <Hud />}
        {(screen === 'PAUSED' || screen === 'GAME_OVER' || screen === 'SETTINGS') && (
          <Overlay screen={screen} />
        )}
      </main>
      {debug && <pre>{debug}</pre>}
    </>
  )
}
