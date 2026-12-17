import { base } from '../default/config.ts'
import type { BrandConfig } from '../schema'
const art = '/brands/kinopoisk/'
export const cinema: BrandConfig = {
  ...base,
  landscape: { ...base.landscape, first: 'metro' },
  billboards: [art + 'space.svg', art + 'sunset.svg'],
  id: 'kinopoisk',
  title: 'Киномарафон',
  label: 'Кинопоиск',
  environment: 'night',
  mechanic: 'cinema',
  theme: {
    primary: '#ff781f',
    secondary: '#191633',
    accent: '#ffbf60',
    fog: '#48345f',
    cap: '#ff751b',
    hoodie: '#373055',
    wagon: '#ec621e',
  },
  assets: {
    ...base.assets,
    logo: art + 'logo.svg',
    loading: art + 'premiere.svg',
    billboard: art + 'poster.svg',
    banner: art + 'strip.svg',
    train: art + 'strip.svg',
    backpack: art + 'badge.svg',
    coin: art + 'ticket.svg',
    puzzle: art + 'poster.svg',
    sky: art + 'sky.svg',
  },
}
