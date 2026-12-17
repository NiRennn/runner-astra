type Tick = (dt: number) => void
import { C } from './config'
export function fixedSteps(step: Tick) {
  let remaining = 0
  return (elapsed: number) => {
    remaining += elapsed
    while (remaining + 1e-10 >= C.dt) {
      step(C.dt)
      remaining -= C.dt
    }
  }
}
export function loop(step: Tick, paint: Tick) {
  const advance = fixedSteps(step)
  let last: number | undefined, id: number
  function frame(t: number) {
    const elapsed = Math.min(0.25, (t - (last ?? t)) / 1000)
    last = t
    advance(elapsed)
    paint(elapsed)
    id = requestAnimationFrame(frame)
  }
  id = requestAnimationFrame(frame)
  return () => cancelAnimationFrame(id)
}
