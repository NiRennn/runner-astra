import { useBrand } from '../brands/active'
export function Loading({ progress }: { progress: number }) {
  const { assets, label, title } = useBrand()
  return (
    <div id="brand-loading" role="status" aria-live="polite">
      {assets.loading && <img className="cover" src={assets.loading} alt="" />}
      <div className="launch-lockup">
        <img src={assets.logo || '/bolt.svg'} alt={label} />
        <strong>{title}</strong>
        <div
          role="progressbar"
          aria-label="Загрузка игры"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <i style={{ transform: 'scaleX(' + progress / 100 + ')' }} />
        </div>
        <span>{progress === 100 ? 'Стартуем!' : 'Загрузка · ' + progress + '%'}</span>
      </div>
    </div>
  )
}
