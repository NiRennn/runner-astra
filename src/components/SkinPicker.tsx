import { owned } from '../store/storage'
import { useGameStore } from '../store'
import { skinNames } from '../engine/config'
import { Button } from './Button'
export function SkinPicker() {
  const skin = useGameStore((s) => s.preview)
  const save = useGameStore((s) => s.save)
  const secret = skin === 3 && !owned(save, 3)
  return (
    <div className="skins" role="group" aria-label="Выбор скина">
      <Button command="prevSkin" aria-label="Предыдущий скин">
        <svg viewBox="0 0 24 24">
          <path d="M16 4 8 12l8 8" />
        </svg>
      </Button>
      {secret && <strong className="unknown">?</strong>}
      <output id="skinName" className="visible">
        {secret ? '???' : skinNames[skin]}
      </output>
      <Button command="nextSkin" aria-label="Следующий скин">
        <svg viewBox="0 0 24 24">
          <path d="m8 4 8 8-8 8" />
        </svg>
      </Button>
    </div>
  )
}
