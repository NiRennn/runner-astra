import { useBrand } from '../brands/active'
import { useGameStore } from '../store'
import { ticketGoal } from '../mechanics/missions'
export function Mission({ result = false }: { result?: boolean }) {
  const mode = useBrand((s) => s.mechanic)
  const progress = useGameStore((s) => s.stats.progress)
  const completed = useGameStore((s) => s.stats.completed)
  if (mode === 'classic') return null
  if (result)
    return (
      <p>
        {mode === 'cinema' ? 'Удвоений за билеты' : 'Полных корзин'} · {completed}
      </p>
    )
  return mode === 'cinema' ? (
    <b>
      ×2 · {progress}/{ticketGoal}
    </b>
  ) : (
    <b className="basket" aria-label="Список покупок">
      {['🍎', '🍐', '🍊'].map((icon, i) => (
        <span key={icon} style={{ opacity: progress & (1 << i) ? 1 : 0.45 }}>
          {icon}
        </span>
      ))}
      ×{completed}
    </b>
  )
}
