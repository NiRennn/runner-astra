import type { ComponentProps } from 'react'
import { useGameStore } from '../store'
import type { Action } from '../engine/types'
type Props = Omit<ComponentProps<'button'>, 'onClick'> & { command: Action }
export function Button({ command, ...props }: Props) {
  const action = useGameStore((s) => s.action)
  return <button type="button" {...props} data-do={command} onClick={() => action(command)} />
}
