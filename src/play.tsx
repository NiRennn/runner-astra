import { useState, useEffect, type ComponentType } from 'react'
import { Theme } from './brands/Theme'
import { listenToEditor, useBrand } from './brands/active'
import { Loading } from './components/Loading'
import './styles.css'
listenToEditor()

export default function GamePage() {
  const [Game, setGame] = useState<ComponentType>()
  const [progress, setProgress] = useState(0)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let cancelled = false
    const { assets, billboards } = useBrand.getState()
    const urls = [
      ...new Set(
        [
          assets.logo,
          assets.loading,
          assets.sky,
          assets.coin,
          assets.train,
          assets.billboard,
          assets.banner,
          assets.backpack,
          ...billboards,
        ].filter(Boolean),
      ),
    ]
    let done = 0
    function advance() {
      if (!cancelled) setProgress(Math.round((++done * 90) / (urls.length + 1)))
    }
    const images = urls.map((url) => {
      const image = new Image()
      image.src = url
      return image
        .decode()
        .catch(() => {})
        .then(advance)
    })
    const engine = import('./App').then((module) => {
      advance()
      return module.App
    })
    // A bad decorative image must not prevent the game from starting.
    const ready = Promise.race([
      Promise.all(images),
      new Promise((resolve) => setTimeout(resolve, 4500)),
    ])
    const intro = new Promise((resolve) => setTimeout(resolve, 860))
    Promise.all([engine, ready, intro])
      .then(([component]) => {
        if (!cancelled) {
          setProgress(100)
          setGame(() => component)
        }
      })
      .catch(() => setFailed(true))
    return () => {
      cancelled = true
    }
  }, [])
  return (
    <>
      <Theme />
      {failed ? (
        <button onClick={() => location.reload()}>Повторить загрузку</button>
      ) : Game ? (
        <Game />
      ) : (
        <Loading progress={progress} />
      )}
    </>
  )
}
