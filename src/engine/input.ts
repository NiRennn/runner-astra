import type { Action } from './types'
const keys: Partial<Record<string, Action>> = {
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  KeyW: 'jump',
  ArrowUp: 'jump',
  Space: 'jump',
  KeyS: 'down',
  ArrowDown: 'down',
  Escape: 'toggle',
  KeyP: 'toggle',
  Enter: 'enter',
}
export function input(
  canvas: HTMLCanvasElement,
  action: (key: Action) => void,
  signal: AbortSignal,
) {
  let pointer: PointerEvent | null = null
  function cancel() {
    pointer = null
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (document.querySelector('dialog[open]')) return
      const key = keys[e.code]
      if (e.ctrlKey || e.altKey || e.metaKey || !key) return
      if (
        (e.code === 'Enter' || e.code === 'Space') &&
        e.target instanceof Element &&
        e.target.matches('button:focus-visible')
      )
        return
      e.preventDefault()
      if (!e.repeat) action(key)
    },
    { signal },
  )
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary) return
      canvas.setPointerCapture(e.pointerId)
      pointer = e
    },
    { signal },
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (!pointer || e.pointerId !== pointer.pointerId) return
      const dx = e.clientX - pointer.clientX,
        dy = e.clientY - pointer.clientY
      if (Math.max(Math.abs(dx), Math.abs(dy)) < Math.min(32, innerWidth * 0.063)) return
      cancel()
      action(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'jump' : 'down')
    },
    { signal },
  )
  for (const event of ['pointercancel', 'lostpointercapture', 'pointerup'])
    canvas.addEventListener(event, cancel, { signal })
  function blur() {
    cancel()
    action('hide')
  }
  window.addEventListener('blur', blur, { signal })
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) blur()
    },
    { signal },
  )
}
