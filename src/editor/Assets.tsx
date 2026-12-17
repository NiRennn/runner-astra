import type { Asset, BrandConfig } from '../brands/schema'

const fields: Record<Asset, [string, string]> = {
  loading: ['Фон загрузки', 'Заставка во весь экран'],
  logo: ['Логотип', '4:1 · Меню и финиш'],
  billboard: ['Билборд', '1:1 · Вдоль трассы'],
  banner: ['Вывеска', '4:1 · Фасады'],
  train: ['Транспорт', '4:1 · Кабина и борта'],
  backpack: ['Нашивка', '1:1 · Рюкзак'],
  coin: ['Коллекционный предмет', '1:1 · Трасса и счётчик'],
  sky: ['Небо', 'Фон на весь экран'],
  puzzle: ['Пятнашки', '1:1 · Картинка из 8 частей'],
  music: ['Фоновая музыка', 'MP3 · По кругу'],
  collect: ['Подбор предмета', 'MP3 · Короткий эффект'],
  font: ['Шрифт', 'WOFF2 · Кириллица'],
}
export async function encode(file: File, kind: Asset) {
  if (file.size > 8 * 1024 * 1024) throw Error('Максимальный размер файла 8 МБ')
  const audio = kind === 'music' || kind === 'collect'
  const mime = kind === 'font' ? 'font/woff2' : audio ? 'audio/mpeg' : file.type
  if (!audio && kind !== 'font' && !/^image\/(png|jpeg|webp|svg\+xml)$/.test(mime))
    throw Error('Нужен PNG, JPG, WebP или SVG')
  const url = await new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result).replace(/^data:.*?;/, 'data:' + mime + ';'))
    r.onerror = () => reject(r.error)
    r.readAsDataURL(file)
  })
  if (kind === 'font') await new FontFace('Check', 'url("' + url + '")').load()
  else if (audio)
    await new Promise<void>((resolve, reject) => {
      const el = new Audio()
      el.onloadedmetadata = () => resolve()
      el.onerror = () => reject(Error('Не удалось прочитать аудиофайл'))
      el.src = url
    })
  else {
    const img = new Image()
    img.src = url
    await img.decode()
    if (!img.naturalWidth || img.naturalWidth > 4096 || img.naturalHeight > 4096)
      throw Error('Размер изображения до 4096 пикселей по каждой стороне')
  }
  return url
}
export function Assets({
  items,
  values,
  change,
  error,
}: {
  items: Asset[]
  values: BrandConfig['assets']
  change: (key: Asset, url: string) => void
  error: (message: string) => void
}) {
  return (
    <div className="asset-list">
      {items.map((k) => {
        const [name, hint] = fields[k]
        const audio = k === 'music' || k === 'collect',
          font = k === 'font',
          src = values[k]
        return (
          <div className="resource" key={k}>
            <label>
              <span className="thumb">
                {src && !audio && !font ? (
                  <img src={src} alt="" />
                ) : audio ? (
                  '♫'
                ) : font ? (
                  'Aa'
                ) : (
                  '+'
                )}
              </span>
              <span>
                <b>{name}</b>
                <small>{hint}</small>
              </span>
              <span className="browse">{src ? 'Заменить' : 'Загрузить'}</span>
              <input
                aria-label={name}
                type="file"
                accept={
                  audio ? '.mp3' : font ? '.woff2' : 'image/jpeg,image/png,image/webp,image/svg+xml'
                }
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (!file) return
                  try {
                    change(k, await encode(file, k))
                  } catch (err) {
                    error(err instanceof Error ? err.message : 'Ошибка файла')
                  }
                }}
              />
            </label>
            {src && (
              <button
                title={'Убрать · ' + name}
                aria-label={'Убрать · ' + name}
                onClick={() => change(k, '')}
              >
                ×
              </button>
            )}
            {audio && src && <audio controls preload="none" src={src} />}
          </div>
        )
      })}
    </div>
  )
}
