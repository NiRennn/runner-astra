import { useEffect, useState, type CSSProperties } from 'react'
import { useGameStore } from '../store'
import { owned } from '../store/storage'
import { skinNames } from '../engine/config'
export function Unlock() {
  const [skin, setSkin] = useState<number>()
  useEffect(() => {
    let timer: number | undefined
    const unsubscribe = useGameStore.subscribe(({ preview, save }, before) => {
      if (preview !== before.preview) setSkin(undefined)
      if (save !== before.save && !owned(before.save, save.skin) && owned(save, save.skin)) {
        setSkin(save.skin)
        clearTimeout(timer)
        timer = window.setTimeout(() => setSkin(undefined), 2100)
      }
    })
    return () => {
      unsubscribe()
      clearTimeout(timer)
    }
  }, [])
  if (skin === undefined) return null
  return (
    <div className="unlock" key={skin} role="status">
      {Array.from({ length: 36 }, (_, i) => (
        <i
          key={i}
          style={
            {
              '--angle': i * 137 + 'deg',
              '--r': 24 + (i % 11) * 2 + 'vmin',
              '--delay': (i % 6) * 0.04 + 's',
            } as CSSProperties
          }
        />
      ))}
      <div>
        Новый скин<strong>★ {skinNames[skin]} ★</strong>
      </div>
    </div>
  )
}
