import { Tuning, Scenery, Posters } from './Tuning'
import { useEffect, useRef, useState } from 'react'
import { catalog } from '../brands/active'
import {
  mechanics,
  parseBrand,
  type Asset,
  type BrandConfig,
  type ThemeColor,
} from '../brands/schema'
import { description } from '../mechanics/missions'
import { readDraft, saveDraft, projectCodes } from './drafts'
import { Assets } from './Assets'
import './editor.css'

const palette: Record<ThemeColor, string> = {
  primary: 'Кнопки',
  secondary: 'Панели',
  accent: 'Акценты',
  fog: 'Туман',
  cap: 'Кепка',
  hoodie: 'Худи',
  wagon: 'Транспорт',
}
const modes = {
  classic: 'Классический забег',
  cinema: 'Билеты и удвоение',
  basket: 'Список покупок',
}
const paths = {
  upload: 'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',
  download: 'M12 3v13m-5-5 5 5 5-5M4 16v4h16v-4',
  desktop: 'M2 4h20v13H2zM8 21h8m-4-4v4',
  phone: 'M6 2h12v20H6zM11 19h2',
  reset: 'M4 4v6h6M4 10a8 8 0 1 1 1 7',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
}
function Glyph({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  )
}
function download(brand: BrandConfig) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(brand, null, 2)], { type: 'application/json' }),
  )
  link.download = brand.id + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
export default function Editor() {
  const query = new URLSearchParams(location.search)
  const requested = query.get('brand') ?? ''
  const [projects, setProjects] = useState<string[]>([])
  const localPreset = (id: string) => ({ ...catalog[0], id: id.slice(6), label: id.slice(6) })
  const [slot, setSlot] = useState(
    catalog.find((b) => b.id === requested)?.id ??
      (/^local-[a-z][a-z0-9-]{0,39}$/.test(requested) ? requested : 'default'),
  )
  const preset = catalog.find((b) => b.id === slot) ?? localPreset(slot)
  const copy = useRef<HTMLDialogElement>(null)
  const [copyError, setCopyError] = useState('')
  function selectProject(id: string) {
    if (slot === id) return
    setReady(false)
    connect(false)
    setSlot(id)
    setError('')
    history.replaceState(null, '', '/editor?brand=' + id)
  }
  async function duplicate(code: string) {
    try {
      if (!/^[a-z][a-z0-9-]{0,39}$/.test(code) || catalog.some((b) => b.id === code))
        throw Error('Задайте уникальный код латиницей, начиная с буквы.')
      const id = 'local-' + code
      if (await readDraft(id)) throw Error('Этот код уже занят.')
      await saveDraft(id, parseBrand({ ...brand, id: code, label: code }))
      setProjects(await projectCodes())
      copy.current?.close()
      selectProject(id)
    } catch (e) {
      setCopyError(String(e))
    }
  }
  const [brand, set] = useState(preset)
  const [status, setStatus] = useState('Загрузка…')
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('Стиль')
  const [phone, setPhone] = useState(true)
  const [generation, reload] = useState(0)
  const stage = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const reset = useRef<HTMLDialogElement>(null)
  const [connected, connect] = useState(false)
  useEffect(() => {
    const box = stage.current!
    const resize = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      const w = phone ? 390 : Math.max(800, width - 16)
      const h = phone ? 844 : Math.max(450, height - 16)
      box.style.setProperty('--game-width', w + 'px')
      box.style.setProperty('--game-height', h + 'px')
      box.style.setProperty('--zoom', String(Math.min((width - 16) / w, (height - 16) / h)))
    })
    resize.observe(box)
    return () => resize.disconnect()
  }, [phone])
  useEffect(() => {
    document.title = 'Rail Studio · Редактор'
    projectCodes()
      .then(setProjects)
      .catch(() => {})
    function receive(event: MessageEvent) {
      if (
        event.origin === location.origin &&
        event.source === frame.current?.contentWindow &&
        event.data?.type === 'rail-ready'
      )
        connect(true)
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [])
  useEffect(() => {
    let current = true
    readDraft(slot)
      .then((b) => {
        if (current) set(b ?? preset)
      })
      .catch(() => {
        if (current) set(preset)
      })
      .finally(() => {
        if (current) setReady(true)
      })
    return () => {
      current = false
    }
  }, [slot])
  useEffect(() => {
    if (!ready) return
    let current = true
    setStatus('Сохранение…')
    try {
      const clean = parseBrand(brand)
      saveDraft(slot, clean)
        .then(() => {
          if (current) setStatus('Сохранено локально')
        })
        .catch(() => {
          if (current) setStatus('Экспортируйте JSON')
        })
    } catch {
      setStatus('Незаполненные поля')
    }
    return () => {
      current = false
    }
  }, [ready, slot, brand])
  useEffect(() => {
    if (!connected || !ready) return
    const id = setTimeout(() => {
      try {
        frame.current?.contentWindow?.postMessage(
          { type: 'rail-brand', brand: parseBrand(brand) },
          location.origin,
        )
      } catch {}
    }, 70)
    return () => clearTimeout(id)
  }, [brand, ready, connected])
  function patch(update: Partial<BrandConfig>) {
    setError('')
    set((prev) => ({ ...prev, ...update }))
  }
  function asset(k: Asset, url: string) {
    setError('')
    set((prev) => ({ ...prev, assets: { ...prev.assets, [k]: url } }))
  }
  function assets(...items: Asset[]) {
    return <Assets values={brand.assets} items={items} change={asset} error={setError} />
  }
  function colors(...keys: ThemeColor[]) {
    return (
      <div className="swatches">
        {keys.map((k) => (
          <label key={k}>
            <input
              type="color"
              value={brand.theme[k]}
              onChange={(e) => patch({ theme: { ...brand.theme, [k]: e.target.value } })}
            />
            <span>
              {palette[k]}
              <small>{brand.theme[k].toUpperCase()}</small>
            </span>
          </label>
        ))}
      </div>
    )
  }
  return (
    <div className="studio">
      <header>
        <div className="signature">
          <span>
            <i />
            <i />
            <i />
          </span>
          Rail Studio
        </div>
        <span className="status">{status}</span>
        <button disabled={!ready} onClick={() => file.current?.click()}>
          <Glyph name="upload" />
          Импорт
        </button>
        <input
          ref={file}
          type="file"
          accept=".json"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            try {
              if (f.size > 128 * 1024 * 1024) throw Error('Слишком большой файл')
              const b = parseBrand(JSON.parse(await f.text()))
              set(b)
              setError('')
            } catch (err) {
              setError(String(err))
            }
          }}
        />
        <button
          disabled={!ready}
          className="export"
          onClick={() => {
            try {
              download(parseBrand(brand))
              setError('')
            } catch (err) {
              setError(String(err))
            }
          }}
        >
          <Glyph name="download" />
          Экспорт JSON
        </button>
      </header>
      <aside>
        <div className="chooser">
          <label>
            Проект
            <select value={slot} onChange={(e) => selectProject(e.target.value)}>
              {catalog.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                  {b.id === 'default' ? '' : ' · демо'}
                </option>
              ))}
              {projects.map((id) => (
                <option key={id} value={id}>
                  {id.slice(6)} · свой
                </option>
              ))}
            </select>
          </label>
          <button
            title="Создать копию"
            aria-label="Создать копию"
            disabled={!ready}
            onClick={() => {
              setCopyError('')
              copy.current?.showModal()
            }}
          >
            +
          </button>
          <button
            title="Сбросить изменения"
            aria-label="Сбросить изменения"
            onClick={() => reset.current?.showModal()}
          >
            <Glyph name="reset" />
          </button>
        </div>
        <nav>
          {['Стиль', 'Сцена', 'Игра', 'Звук'].map((n) => (
            <button key={n} aria-pressed={tab === n} onClick={() => setTab(n)}>
              {n}
            </button>
          ))}
        </nav>
        {error && (
          <div role="alert" onClick={() => setError('')}>
            {error}
          </div>
        )}
        <fieldset disabled={!ready} key={slot + tab}>
          {tab === 'Стиль' && (
            <>
              <h2>Оформление</h2>
              <label>
                Название игры
                <input
                  type="text"
                  maxLength={40}
                  value={brand.title}
                  onChange={(e) => patch({ title: e.target.value })}
                />
              </label>
              {assets('logo')}
              <h2>Загрузка</h2>
              {assets('loading')}
              <button
                onClick={() => {
                  connect(false)
                  reload(generation + 1)
                }}
              >
                Показать заставку
              </button>
              <h2>Палитра</h2>
              {colors('primary', 'secondary', 'accent')}
              <h2>Бренд</h2>
              <label>
                Название бренда
                <input
                  type="text"
                  maxLength={40}
                  value={brand.label}
                  onChange={(e) => patch({ label: e.target.value })}
                />
              </label>
              <label>
                Код для сборки
                <input
                  type="text"
                  maxLength={40}
                  value={brand.id}
                  onChange={(e) =>
                    patch({ id: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })
                  }
                />
              </label>
              {assets('font')}
            </>
          )}
          {tab === 'Сцена' && (
            <>
              <h2>Трасса</h2>
              <div className="switch">
                {(['rail', 'road'] as const).map((v) => (
                  <button
                    key={v}
                    aria-pressed={brand.route === v}
                    onClick={() => patch({ route: v })}
                  >
                    {v === 'rail' ? 'Поезда' : 'Грузовики'}
                  </button>
                ))}
              </div>
              <Scenery value={brand.landscape} change={(landscape) => patch({ landscape })} />
              <h2>Окружение</h2>
              <div className="switch">
                {(['day', 'night'] as const).map((v) => (
                  <button
                    key={v}
                    aria-pressed={brand.environment === v}
                    onClick={() => {
                      if (v !== brand.environment)
                        patch({
                          environment: v,
                          assets: {
                            ...brand.assets,
                            sky: brand.assets.sky.startsWith('data:')
                              ? brand.assets.sky
                              : v === preset.environment
                                ? preset.assets.sky
                                : '',
                          },
                          theme: { ...brand.theme, fog: v === 'day' ? '#fff4dd' : '#48345f' },
                        })
                    }}
                  >
                    {v === 'day' ? 'День' : 'Ночь'}
                  </button>
                ))}
              </div>
              {colors('fog', 'wagon')}
              {assets('sky')}
              <h2>Рекламные поверхности</h2>
              {assets('billboard')}
              <Posters
                urls={brand.billboards}
                change={(billboards) => patch({ billboards })}
                error={setError}
              />
              {assets('banner', 'train')}
              <h2>Персонаж</h2>
              <p>Цвета стартового скина</p>
              {colors('cap', 'hoodie')}
              {assets('backpack')}
            </>
          )}
          {tab === 'Игра' && (
            <>
              <Tuning race={brand.race} change={(race) => patch({ race })} />
              <h2>Механика забега</h2>
              {mechanics.map((m) => (
                <button
                  key={m}
                  className="mode"
                  aria-pressed={brand.mechanic === m}
                  onClick={() => patch({ mechanic: m })}
                >
                  <b>{modes[m]}</b>
                  <small>{description[m] || 'Монеты, препятствия и бонусы'}</small>
                </button>
              ))}
              <h2>Предметы</h2>
              {assets('coin', 'puzzle')}
              <p>Прогресс предпросмотра хранится отдельно от игры.</p>
            </>
          )}
          {tab === 'Звук' && (
            <>
              <h2>Музыка и эффекты</h2>
              {assets('music', 'collect')}
              <p>MP3 до 8 МБ. Для запуска музыки нажмите «Играть» в предпросмотре.</p>
            </>
          )}
        </fieldset>
      </aside>
      <section className="workbench">
        <div className="tools">
          <b>Предпросмотр</b>
          <div className="switch">
            <button
              aria-pressed={phone}
              title="Телефон"
              aria-label="Телефон"
              onClick={() => setPhone(true)}
            >
              <Glyph name="phone" />
            </button>
            <button
              aria-pressed={!phone}
              title="Широкий экран"
              aria-label="Широкий экран"
              onClick={() => setPhone(false)}
            >
              <Glyph name="desktop" />
            </button>
          </div>
          <button
            title="Перезапустить игру"
            aria-label="Перезапустить игру"
            onClick={() => {
              connect(false)
              reload(generation + 1)
            }}
          >
            <Glyph name="reset" />
          </button>
          <button
            title="Во весь экран"
            aria-label="Во весь экран"
            onClick={() =>
              frame.current?.requestFullscreen?.().catch(() => setError('Полный экран недоступен'))
            }
          >
            <Glyph name="expand" />
          </button>
        </div>
        <div ref={stage} className="stage">
          {ready && (
            <iframe
              ref={frame}
              key={slot + generation}
              className={phone ? 'phone' : 'wide'}
              title="Предпросмотр игры"
              src={'/?preview=1&brand=' + slot}
            />
          )}
        </div>
        <footer>
          <span>
            {brand.label} · {modes[brand.mechanic]}
          </span>
          {status === 'Сохранено локально' && (
            <a href={'/?draft=1&brand=' + slot} target="_blank" rel="noreferrer">
              Открыть черновик ↗
            </a>
          )}
        </footer>
      </section>
      <dialog ref={copy}>
        <h2>Копия проекта</h2>
        <p>
          Оформление и механика сохранятся. Для нового проекта задайте уникальный код латиницей.
        </p>
        <form
          className="copy"
          onSubmit={(e) => {
            e.preventDefault()
            void duplicate(String(new FormData(e.currentTarget).get('code')).trim().toLowerCase())
          }}
        >
          <label>
            Код проекта
            <input required maxLength={40} type="text" name="code" placeholder="my-brand" />
          </label>
          {copyError && <span role="alert">{copyError}</span>}
          <button type="button" onClick={() => copy.current?.close()}>
            Отмена
          </button>
          <button type="submit" className="export">
            Создать
          </button>
        </form>
      </dialog>
      <dialog ref={reset}>
        <h2>Вернуть исходный проект?</h2>
        <p>Локальные изменения этого проекта будут заменены.</p>
        <form method="dialog">
          <button>Отмена</button>
          <button
            className="export"
            onClick={() => {
              set(preset)
              setError('')
            }}
          >
            Сбросить
          </button>
        </form>
      </dialog>
    </div>
  )
}
