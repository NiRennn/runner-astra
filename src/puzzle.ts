export const prices = [0, 500, 1000]
export const goal = '123456780'
export const initial = '413725086'
export function slide(board: string, i: number) {
  const hole = board.indexOf('0')
  if (
    !Number.isInteger(i) ||
    i < 0 ||
    i > 8 ||
    Math.abs((i % 3) - (hole % 3)) + Math.abs(Math.floor(i / 3) - Math.floor(hole / 3)) !== 1
  )
    return board
  const cells = [...board]
  cells[hole] = cells[i]
  cells[i] = '0'
  return cells.join('')
}
export function valid(board: unknown): board is string {
  if (typeof board !== 'string' || [...board].sort().join('') !== '012345678') return false
  let inversions = 0
  const digits = board.replace('0', '')
  for (let i = 0; i < 8; i++)
    for (let j = i + 1; j < 8; j++) if (digits[i] > digits[j]) inversions++
  return inversions % 2 === 0
}
