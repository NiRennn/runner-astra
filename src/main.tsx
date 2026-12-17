import { createRoot } from 'react-dom/client'
const root = createRoot(document.getElementById('root')!)
const editor = __STUDIO__ && /^\/editor\/?$/.test(location.pathname)
async function start() {
  if (editor) {
    const { default: Editor } = await import('./editor/Editor')
    root.render(<Editor />)
    return
  }
  if (__STUDIO__ && new URLSearchParams(location.search).has('draft')) {
    const { readDraft } = await import('./editor/drafts')
    const { useBrand } = await import('./brands/active')
    const brand = await readDraft(new URLSearchParams(location.search).get('brand') || 'default')
    if (!brand) throw Error('Черновик доступен в том браузере, в котором он был сохранён.')
    useBrand.setState(brand, true)
  }
  const { default: GamePage } = await import('./play')
  root.render(<GamePage />)
}
start().catch((e) => {
  console.error(e)
  root.render(<p>Игра не загружена. {String(e)}</p>)
})
