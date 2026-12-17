import { saveKey as key } from '../brands/active'
import type { Game } from '../engine/game'
import { initial, goal, valid } from '../mechanics/puzzle'
export function owned(
  save: { mint: boolean; comet: boolean; pieces: number; board: string },
  i: number,
) {
  return (
    i === 0 ||
    (i === 1 && save.mint) ||
    (i === 2 && save.comet) ||
    (i === 3 && save.pieces === 8 && save.board === goal)
  )
}
export function read(storage?: Pick<Storage, 'getItem'>) {
  const save = {
    version: 1,
    best: 0,
    distance: 0,
    coins: 0,
    sound: true,
    music: true,
    high: true,
    trained: false,
    skin: 0,
    mint: false,
    comet: false,
    pieces: 0,
    board: initial,
  }
  try {
    const raw = JSON.parse((storage ?? localStorage).getItem(key) ?? 'null')
    if (raw?.version === 1 && raw.sound === false && raw.music === undefined) save.music = false
    if (raw?.version === 1)
      for (const k of Object.keys(save) as (keyof typeof save)[]) {
        if (
          k === 'board'
            ? valid(raw[k])
            : typeof save[k] === 'boolean'
              ? typeof raw[k] === 'boolean'
              : Number.isSafeInteger(raw[k]) && raw[k] >= 0
        )
          Object.assign(save, { [k]: raw[k] })
      }
  } catch {}
  if (save.pieces > 8) save.pieces = 0
  if (save.pieces < 8) save.board = initial
  if (!owned(save, save.skin)) save.skin = 0
  return save
}
export type Save = ReturnType<typeof read>
export function write(save: Save) {
  try {
    localStorage.setItem(key, JSON.stringify(save))
  } catch {}
}
export function record(save: Save, game: Game) {
  if (game.committed || game.state !== 'GAME_OVER') return
  game.committed = true
  game.newRecord = Math.floor(game.score) > save.best
  save.best = Math.max(save.best, Math.floor(game.score))
  save.distance = Math.max(save.distance, Math.floor(game.distance))
  save.coins += game.coins
  write(save)
}
