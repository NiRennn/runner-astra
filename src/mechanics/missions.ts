import type { Mechanic } from '../brands/schema'
export const fruit = ['apple', 'pear', 'orange'] as const
export type Fruit = (typeof fruit)[number]
export const ticketGoal = 15,
  basketPoints = 500,
  boostSeconds = 6
export const description: Record<Mechanic, string> = {
  classic: '',
  cinema: 'Каждые ' + ticketGoal + ' билетов дают ×2 на ' + boostSeconds + ' с',
  basket: 'Собери три разных фрукта за +' + basketPoints + ' очков',
}
export class Mission {
  mode: Mechanic = 'classic'
  progress = 0
  completed = 0
  private next = 0
  private index = 0
  reset(mode: Mechanic) {
    this.mode = mode
    this.progress = this.completed = this.index = 0
    this.next = 12
  }
  spawn(distance: number) {
    if (this.mode !== 'basket' || distance < this.next) return
    this.next = distance + 24
    return fruit[this.index++ % fruit.length]
  }
  ticket() {
    if (this.mode !== 'cinema' || ++this.progress < ticketGoal) return false
    this.completed++
    this.progress = 0
    return true
  }
  add(item: Fruit) {
    if (this.mode !== 'basket') return 0
    this.progress |= 1 << fruit.indexOf(item)
    if (this.progress !== 7) return 0
    this.completed++
    this.progress = 0
    return basketPoints
  }
}
