import { useBrand } from '../brands/active'
import { description } from '../mechanics/missions'
export function BrandTitle() {
  const { title, assets, mechanic, label } = useBrand()
  if (title === 'Rail Dash' && !assets.logo && mechanic === 'classic')
    return (
      <h1 aria-label="Rail Dash">
        <span data-word="RAIL">RAIL</span>
        <span data-word="DASH">DASH</span>
      </h1>
    )
  return (
    <header className="brandTitle">
      {assets.logo && <img src={assets.logo} alt={label} />}
      <div
        role="heading"
        aria-level={1}
        style={{
          fontSize:
            'min(5.5dvh,' +
            Math.min(9, 124 / Math.max(...title.split(' ').map((x) => x.length))) +
            'vw)',
        }}
      >
        {title}
      </div>
      {description[mechanic] && <p>{description[mechanic]}</p>}
    </header>
  )
}
