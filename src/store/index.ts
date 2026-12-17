import { create } from 'zustand'
import { prices, slide, goal } from '../mechanics/puzzle'
import { owned, read, record, write, type Save } from './storage'
import type { Game, Phase } from '../engine/game'
import type { Action } from '../engine/types'

export type Screen = Phase | 'SETTINGS' | 'ERROR'
type Stats = Pick<
  Game,
  'score' | 'distance' | 'coins' | 'shield' | 'magnet' | 'double' | 'reason' | 'newRecord'
>
interface State {
  preview: number
  browse: (index: number) => void
  buy: () => void
  move: (i: number) => void
  piece: () => void
  screen: Screen
  save: Save
  stats: Stats & { progress: number; completed: number }
  debug: string
  error: string
  action: (key: Action) => void
  preferences: (patch: Partial<Pick<Save, 'sound' | 'music' | 'high' | 'trained'>>) => void
  finish: (game: Game) => void
  publish: (game: Game) => void
}

export const useGameStore = create<State>((set, get) => ({
  preview: read().skin,
  browse(preview) {
    const { save } = get()
    if (owned(save, preview)) {
      const next = { ...save, skin: preview }
      write(next)
      set({ save: next, preview })
    } else set({ preview })
  },
  buy() {
    const { save, preview } = get()
    const cost = prices[preview]
    if (!cost || owned(save, preview) || save.coins < cost) return
    const next = {
      ...save,
      coins: save.coins - cost,
      skin: preview,
      [preview === 1 ? 'mint' : 'comet']: true,
    }
    write(next)
    set({ save: next })
  },
  piece() {
    const { save } = get()
    if (save.pieces >= 8) return
    const next = { ...save, pieces: save.pieces + 1 }
    write(next)
    set({ save: next })
  },
  move(i) {
    const { save } = get()
    if (save.pieces !== 8 || save.board === goal) return
    const board = slide(save.board, i)
    if (board === save.board) return
    const next = { ...save, board, skin: board === goal ? 3 : save.skin }
    write(next)
    set({ save: next })
  },
  screen: 'LOADING',
  save: read(),
  error: '',
  debug: '',
  stats: {
    progress: 0,
    completed: 0,
    score: 0,
    distance: 0,
    coins: 0,
    magnet: 0,
    double: 0,
    shield: false,
    reason: '',
    newRecord: false,
  },
  action: () => {},
  preferences(patch) {
    const save = { ...get().save, ...patch }
    write(save)
    set({ save })
  },
  finish(game) {
    if (game.state !== 'GAME_OVER' || game.committed) return
    const save = { ...get().save }
    record(save, game)
    get().publish(game)
    set({ save, screen: 'GAME_OVER' })
  },
  publish(g) {
    const old = get().stats
    const score = Math.floor(g.score),
      distance = Math.floor(g.distance),
      magnet = Math.ceil(g.magnet),
      double = Math.ceil(g.double)
    if (
      g.mission.progress === old.progress &&
      g.mission.completed === old.completed &&
      score === old.score &&
      distance === old.distance &&
      magnet === old.magnet &&
      double === old.double &&
      g.coins === old.coins &&
      g.shield === old.shield &&
      g.reason === old.reason &&
      g.newRecord === old.newRecord
    )
      return
    set({
      stats: {
        progress: g.mission.progress,
        completed: g.mission.completed,
        score,
        distance,
        magnet,
        double,
        coins: g.coins,
        shield: g.shield,
        reason: g.reason,
        newRecord: g.newRecord,
      },
    })
  },
}))
