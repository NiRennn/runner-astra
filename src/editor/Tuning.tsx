import {
  districts,
  features,
  ranges,
  presets,
  type Race,
  type Landscape,
  type District,
} from '../engine/settings'
import { encode } from './Assets'
const labels: Record<keyof Race, [string, string]> = {
  start: ['Начальная скорость', ' м/с'],
  max: ['Предел скорости', ' м/с'],
  accel: ['Ускорение', ' м/с²'],
  challenge: ['Сложность препятствий', '%'],
  bonus: ['Интервал бонусов от', ' с'],
  traffic: ['Встречное движение', '%'],
  roofShare: ['Доля бега по крышам', '%'],
}
export function Tuning({ race, change }: { race: Race; change: (next: Race) => void }) {
  return (
    <>
      <h2>Сложность</h2>
      <div className="switch">
        {Object.entries(presets).map(([label, values]) => (
          <button
            key={label}
            aria-pressed={Object.keys(values).every(
              (key) => values[key as keyof Race] === race[key as keyof Race],
            )}
            onClick={() => change(values)}
          >
            {label}
          </button>
        ))}
      </div>
      {(Object.keys(labels) as (keyof Race)[]).map((k) => {
        const [min, max, step] = ranges[k]
        return (
          <label key={k} className="slider">
            {labels[k][0]}
            <output>
              {k === 'roofShare' ? Math.round(100 * race[k]) : race[k]}
              {labels[k][1]}
            </output>
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={race[k]}
              onChange={(e) => change({ ...race, [k]: e.target.valueAsNumber })}
            />
          </label>
        )
      })}
      <p>
        Баланс применяется со следующего старта. При нулевом встречном движении весь транспорт
        стоит.
      </p>
    </>
  )
}
export function Scenery({
  value,
  change,
}: {
  value: Landscape
  change: (next: Landscape) => void
}) {
  return (
    <>
      <h2>Локация</h2>
      <label>
        Стартовый район
        <select
          value={value.first}
          onChange={(e) => change({ ...value, first: e.target.value as District })}
        >
          {Object.entries(districts).map(([key, title]) => (
            <option key={key} value={key}>
              {title}
            </option>
          ))}
        </select>
      </label>
      {(Object.keys(features) as (keyof typeof features)[]).map((k) => (
        <label key={k} className="flag">
          {features[k]}
          <input
            type="checkbox"
            checked={value[k]}
            onChange={(e) => change({ ...value, [k]: e.target.checked })}
          />
        </label>
      ))}
      {value.rotate && (
        <label className="slider">
          Длина района<output>{value.interval} м</output>
          <input
            type="range"
            value={value.interval}
            min={144}
            max={720}
            step={24}
            onChange={(e) => change({ ...value, interval: e.target.valueAsNumber })}
          />
        </label>
      )}
    </>
  )
}
export function Posters({
  urls,
  change,
  error,
}: {
  urls: string[]
  change: (next: string[]) => void
  error: (s: string) => void
}) {
  return (
    <>
      <p>
        Основной билборд и галерея чередуются в случайном порядке. До 12 дополнительных изображений.
      </p>
      <div className="gallery">
        {urls.map((url, i) => (
          <div key={i}>
            <img src={url} alt={'Плакат ' + (i + 1)} />
            <button
              aria-label={'Удалить плакат ' + (i + 1)}
              onClick={() => change(urls.filter((_, idx) => idx !== i))}
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <label className="add-posters">
        + Добавить плакаты
        <input
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          onChange={async (e) => {
            const files = Array.from(e.target.files ?? [])
            e.target.value = ''
            if (!files.length) return
            if (files.length + urls.length > 12)
              return error('Доступно ещё ' + (12 - urls.length) + ' мест')
            try {
              const images = await Promise.all(files.map((f) => encode(f, 'billboard')))
              const next = [...new Set([...urls, ...images])]
              if (next.reduce((n, url) => n + url.length, 0) > 24 * 1024 * 1024)
                throw Error('Галерея слишком большая. Уменьшите изображения.')
              change(next)
            } catch (e) {
              error(String(e))
            }
          }}
        />
      </label>
    </>
  )
}
