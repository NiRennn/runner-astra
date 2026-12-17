import { useRef, type ReactNode } from 'react'
import { useGameStore } from '../store'
import { owned } from '../store/storage'
import { prices } from '../mechanics/puzzle'
import { Icon } from './Icon'
export function SkinAction({ children }: { children: ReactNode }) {
  const save = useGameStore((s) => s.save)
  const index = useGameStore((s) => s.preview)
  const buy = useGameStore((s) => s.buy)
  const move = useGameStore((s) => s.move)
  const dialog = useRef<HTMLDialogElement>(null)
  const cost = prices[index]
  return (
    <>
      {owned(save, index) ? (
        children
      ) : index !== 3 ? (
        <button className="primary purchase" disabled={save.coins < cost} onClick={buy}>
          Купить{' '}
          <i>
            <Icon name="coin" />
          </i>
          {cost}
        </button>
      ) : (
        <>
          <button
            className="primary secret"
            disabled={save.pieces < 8}
            onClick={() => dialog.current?.showModal()}
          >
            {save.pieces === 8 ? 'Пятнашки' : '🧩 ' + save.pieces + ' / 8'}
          </button>
          <dialog ref={dialog} aria-label="Пятнашки">
            <h2>Пятнашки</h2>
            Собери картинку по порядку от 1 до 8
            <div className="puzzle">
              {[...save.board].map((n, i) =>
                n === '0' ? (
                  <span key={n} />
                ) : (
                  <button
                    key={n}
                    onClick={() => move(i)}
                    style={{
                      backgroundPosition:
                        ((+n - 1) % 3) * 50 + '% ' + Math.floor((+n - 1) / 3) * 50 + '%',
                    }}
                  >
                    <span>{n}</span>
                  </button>
                ),
              )}
            </div>
            <button onClick={() => dialog.current?.close()}>Назад</button>
          </dialog>
        </>
      )}
    </>
  )
}
