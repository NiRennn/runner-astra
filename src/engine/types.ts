import type { Fruit } from '../mechanics/missions'
import type { shapes } from './config'
import type { SoundKey } from './audio/sound'
export type Move = 'left' | 'right' | 'jump' | 'down'
export type Action =
  | Move
  | 'toggle'
  | 'enter'
  | 'hide'
  | 'music'
  | 'sound'
  | 'quality'
  | 'settings'
  | 'prevSkin'
  | 'nextSkin'
  | 'pause'
  | 'resume'
  | 'start'
  | 'restart'
  | 'menu'
export type Emit = (key: SoundKey | 'piece' | 'trained', x?: number, y?: number) => void
export type Hazard = keyof typeof shapes
type Base = { x: number; d: number; hit?: boolean; flying?: boolean; ramp?: boolean }
export type Obstacle = Base & { obstacle: true; meet?: number; kind: Hazard; y?: number }
export type Token = Base & {
  obstacle?: false
  kind: Fruit | 'piece' | 'coin' | 'magnet' | 'shield' | 'double'
  y: number
}
export type Item = Obstacle | Token
export type Row = {
  cells: string
  lane: number
  d: number
  endsIntro?: boolean
  incoming?: number
  route?: number[]
  gap?: number
}
export type RoofRow = Row & { route: number[]; gap: number }
export type Spec = [string, number, number[]?]
export interface Pattern {
  name: string
  level: number
  onRoof: boolean
  rows: Spec[]
  min: number
  max: number
  entries: number[]
  length(prev: Row | undefined, difficulty: number, v?: number): number
}
