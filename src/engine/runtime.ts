import { useGameStore as store } from '../store'
import type { Action } from './types'
import { useBrand } from '../brands/active'
import { World } from './rendering/world'
import { Game, states } from './game'
import { input } from './input'
import { Sound } from './audio/sound'
import { owned } from '../store/storage'
import { skinNames } from './config'
import { loop } from './loop'
const { MENU, RUNNING, PAUSED, GAME_OVER } = states
declare global {
  interface Window {
    rail?: { g: Game; world: World; action: (key: Action) => void }
  }
}
export function launch(canvas: HTMLCanvasElement) {
  const params = new URLSearchParams(location.search)
  const { preferences, publish, finish } = store.getState()
  const audio = new Sound(),
    events = new AbortController(),
    signal = events.signal
  const debug = params.has('debug')
  let dirty = true,
    last = performance.now(),
    frames = 0
  const world = new World(canvas, debug, () => {
    dirty = true
  })
  const g: Game = new Game((key, x, y) => {
    if (key === 'piece') return store.getState().piece()
    if (key === 'trained') {
      preferences({ trained: true })
      return
    }
    if (store.getState().save.sound) audio.play(key)
    if (x !== undefined && y !== undefined) world.burst(key, x, y)
    if (key === 'crash') {
      finish(g)
    }
  })
  function configure(brand: ReturnType<typeof useBrand.getState>) {
    dirty = true
    world.configure(brand)
    audio.configure(brand.assets.music, brand.assets.collect)
    if (g.mission.mode !== brand.mechanic) {
      g.mission.reset(brand.mechanic)
      for (const item of g.objects)
        if (item.kind === 'apple' || item.kind === 'pear' || item.kind === 'orange')
          item.kind = 'coin'
      publish(g)
    }
  }
  configure(useBrand.getState())
  const unsubscribeBrand = useBrand.subscribe(configure)
  store.setState({ action, debug: '', error: '' })
  function show(settings = false) {
    dirty = true
    const { save, preview } = store.getState()
    const index = g.state === MENU ? preview : save.skin
    world.runner.body.visible = index !== 3 || owned(save, index)
    world.runner.setSkin(index)
    publish(g)
    store.setState({ screen: settings ? 'SETTINGS' : g.state })
  }
  function action(key: Action) {
    const { save, screen } = store.getState()
    let settings = screen === 'SETTINGS'
    const state = g.state
    if (key === 'hide') {
      if (state === RUNNING) {
        g.pause()
        show()
      }
      audio.stop()
      audio.soundtrack(false)
      return
    }
    if (save.sound) audio.unlock()
    if (key === 'toggle') {
      if (settings) key = 'menu'
      else if (state === PAUSED) key = 'resume'
      else if (state === RUNNING) key = 'pause'
      else return
    }
    if (key === 'enter') {
      if (state === MENU && !owned(save, store.getState().preview)) return
      if (settings || (state !== GAME_OVER && state !== MENU)) return
      key = 'start'
    }
    if (key === 'left' || key === 'right' || key === 'jump' || key === 'down') {
      g.action(key)
      return
    }
    if (key === 'prevSkin' || key === 'nextSkin') {
      store
        .getState()
        .browse(
          (store.getState().preview + skinNames.length + (key === 'nextSkin' ? 1 : -1)) %
            skinNames.length,
        )
    } else if (key === 'music') {
      preferences({ music: !save.music })
    } else if (key === 'sound') {
      preferences({ sound: !save.sound })
      if (save.sound) audio.stop()
      else audio.unlock()
    } else if (key === 'quality') {
      preferences({ high: !save.high })
      resize()
    } else if (key === 'pause') {
      g.pause()
      audio.stop()
    } else if (key === 'resume') g.resume()
    else if (key === 'settings') settings = true
    else if (key === 'menu') {
      settings = false
      g.menu()
    } else if (key === 'start' || key === 'restart') {
      settings = false
      const seed = params.has('seed') ? Number(params.get('seed')) : Math.random() * 4294967296
      store.setState({ preview: save.skin })
      g.start(seed, !save.trained || params.has('seed'), 8 - save.pieces, useBrand.getState().race)
    }
    audio.soundtrack(store.getState().save.music && g.state !== PAUSED && !document.hidden)
    if (store.getState().save.sound && key !== 'pause') audio.play('click')
    show(settings)
  }
  function resize() {
    world.resize(store.getState().save.high)
    dirty = true
  }
  const unsubscribe = store.subscribe((state, prev) => {
    if (state.save.board !== prev.save.board) show()
    if (
      state.save !== prev.save &&
      !owned(prev.save, state.save.skin) &&
      owned(state.save, state.save.skin)
    ) {
      world.celebrate()
      if (state.save.sound) audio.play('bonus')
    }
  })
  window.addEventListener(
    'focus',
    () => {
      if (g.state !== PAUSED && !document.hidden) audio.soundtrack(store.getState().save.music)
    },
    { signal },
  )
  input(canvas, action, signal)
  window.addEventListener('resize', resize, { signal })
  canvas.addEventListener(
    'webglcontextlost',
    () => {
      dispose()
      store.setState({
        screen: 'ERROR',
        error: 'Потеряно соединение с графическим устройством. Обновите страницу.',
      })
    },
    { signal },
  )
  g.menu()
  resize()
  show()
  if (import.meta.env.DEV && params.has('test')) window.rail = { g, world, action }
  const stop = loop(
    (dt) => g.step(dt),
    (dt) => {
      if (g.state === PAUSED && !dirty) return
      dirty = false
      if (g.state === RUNNING) publish(g)
      world.draw(g, dt)
      if (debug) {
        frames++
        const now = performance.now()
        if (now - last > 500) {
          const { memory, render } = world.renderer.info
          const stats =
            Math.round((1000 * frames) / (now - last)) +
            ' FPS · объектов ' +
            g.objects.length +
            '\n' +
            render.calls +
            ' вызовов · ' +
            render.triangles +
            ' треуг.\n' +
            memory.geometries +
            ' геом. · ' +
            memory.textures +
            ' текст.'
          store.setState({ debug: stats })
          frames = 0
          last = now
        }
      }
    },
  )
  function dispose() {
    if (signal.aborted) return
    unsubscribeBrand()
    unsubscribe()
    stop()
    delete window.rail
    store.setState({ action: () => {} })
    events.abort()
    world.dispose()
    audio.dispose()
  }
  window.addEventListener(
    'pagehide',
    (e) => {
      if (!e.persisted) dispose()
    },
    { signal },
  )
  return dispose
}
