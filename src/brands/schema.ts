export const mechanics = ['classic', 'cinema', 'basket'] as const
export type Mechanic = (typeof mechanics)[number]
export const assets = [
  'logo',
  'billboard',
  'banner',
  'train',
  'backpack',
  'coin',
  'puzzle',
  'sky',
  'music',
  'collect',
  'font',
] as const
export type Asset = (typeof assets)[number]
export const colors = ['primary', 'secondary', 'accent', 'fog', 'cap', 'hoodie', 'wagon'] as const
export type ThemeColor = (typeof colors)[number]
export interface BrandConfig {
  version: 1
  id: string
  title: string
  label: string
  theme: Record<ThemeColor, string>
  route: 'rail' | 'road'
  environment: 'day' | 'night'
  mechanic: Mechanic
  assets: Record<Asset, string>
}
export function parseBrand(data: unknown): BrandConfig {
  const b = data as BrandConfig
  if (
    !b ||
    b.version !== 1 ||
    typeof b.id !== 'string' ||
    !/^[a-z][a-z0-9-]{0,39}$/.test(b.id) ||
    !['rail', 'road'].includes(b.route ?? 'rail') ||
    !mechanics.includes(b.mechanic) ||
    !['day', 'night'].includes(b.environment)
  )
    throw Error('Проверьте версию конфигурации, код проекта и режим')
  for (const field of [b.title, b.label])
    if (typeof field !== 'string' || !field.trim() || field.length > 40)
      throw Error('Название должно содержать от 1 до 40 символов')
  const theme = {} as BrandConfig['theme'],
    resources = {} as BrandConfig['assets']
  for (const k of colors) {
    const value = b.theme?.[k]
    if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value))
      throw Error('Некорректный цвет ' + k)
    theme[k] = value
  }
  for (const k of assets) {
    const url = b.assets?.[k]
    const mime =
      k === 'music' || k === 'collect'
        ? 'audio/(mpeg|mp3|wav|ogg)'
        : k === 'font'
          ? 'font/woff2'
          : 'image/(png|jpeg|webp|svg\\+xml)'
    if (
      typeof url !== 'string' ||
      (url !== '' &&
        !(
          /^\/[a-z\d_-]+(?:\/[a-z\d_-]+)*\.[a-z\d]+$/i.test(url) ||
          new RegExp('^data:' + mime + ';base64,[A-Za-z0-9+/]+=*$').test(url)
        ))
    )
      throw Error('Некорректный ресурс ' + k)
    resources[k] = url
  }
  return {
    id: b.id,
    route: b.route ?? 'rail',
    title: b.title,
    label: b.label,
    version: 1,
    theme,
    environment: b.environment,
    mechanic: b.mechanic,
    assets: resources,
  }
}
