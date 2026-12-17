export const districts = {
  coast: 'Ривьера',
  metro: 'Неоновый центр',
  alpine: 'Снежные Альпы',
  port: 'Грузовой порт',
  canyon: 'Красный каньон',
}
export type District = keyof typeof districts
export const ranges = {
  start: [12, 18, 1],
  max: [20, 28, 1],
  accel: [0.1, 0.5, 0.01],
  challenge: [0, 100, 5],
  roofShare: [0.25, 0.65, 0.05],
  bonus: [4, 14, 1],
  traffic: [0, 100, 5],
} as const
export type Race = Record<keyof typeof ranges, number>
export const regular: Race = {
  start: 12,
  max: 28,
  accel: 0.23,
  challenge: 50,
  roofShare: 0.5,
  bonus: 6,
  traffic: 55,
}
export const presets: Record<string, Race> = {
  Легко: { start: 12, max: 20, accel: 0.12, challenge: 10, roofShare: 0.35, bonus: 4, traffic: 20 },
  Обычно: regular,
  Сложно: {
    start: 16,
    max: 28,
    accel: 0.42,
    challenge: 95,
    roofShare: 0.55,
    bonus: 10,
    traffic: 90,
  },
}
export const features = {
  rotate: 'Смена районов',
  curves: 'Повороты',
  bridges: 'Мосты',
  tunnels: 'Тоннели',
  streaks: 'Эффекты скорости',
}
export type Landscape = { first: District; interval: number } & Record<
  keyof typeof features,
  boolean
>
export const scenic: Landscape = {
  first: 'coast',
  interval: 240,
  rotate: true,
  curves: true,
  bridges: true,
  tunnels: true,
  streaks: true,
}
export function raceOptions(input?: Race) {
  if (input !== undefined && (!input || typeof input !== 'object' || Array.isArray(input)))
    throw Error('Проверьте параметры забега')
  const rules = { ...regular }
  for (const key of Object.keys(ranges) as (keyof Race)[]) {
    const value = input === undefined ? regular[key] : input[key]
    const [min, max] = ranges[key]
    if (!Number.isFinite(value) || value < min || value > max)
      throw Error('Проверьте параметр ' + key)
    rules[key] = value
  }
  return rules
}
export function landscapeOptions(input?: Landscape) {
  const options = { ...scenic }
  if (input === undefined) return options
  if (
    !input ||
    !Object.hasOwn(districts, input.first) ||
    typeof input.first !== 'string' ||
    !Number.isInteger(input.interval) ||
    input.interval < 144 ||
    input.interval > 720 ||
    input.interval % 24
  )
    throw Error('Проверьте настройки районов')
  options.first = input.first
  options.interval = input.interval
  for (const key of Object.keys(features) as (keyof typeof features)[]) {
    if (typeof input[key] !== 'boolean') throw Error('Проверьте настройку ' + key)
    options[key] = input[key]
  }
  return options
}
