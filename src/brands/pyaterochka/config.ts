import { base } from '../default/config.ts'
import type { BrandConfig } from '../schema'
const art = '/brands/pyaterochka/'
export const shop: BrandConfig = {
  ...base,
  landscape: { ...base.landscape, first: 'port' },
  billboards: [art + 'pear.svg', art + 'orange.svg'],
  id: 'pyaterochka',
  title: 'Забег за покупками',
  label: 'Пятёрочка',
  route: 'road',
  mechanic: 'basket',
  theme: {
    primary: '#ff403d',
    secondary: '#005941',
    accent: '#acfa6b',
    fog: '#ebffe4',
    cap: '#de272b',
    hoodie: '#039a54',
    wagon: '#008b50',
  },
  assets: {
    ...base.assets,
    logo: art + 'logo.svg',
    loading: art + 'orchard.svg',
    billboard: art + 'poster.svg',
    banner: art + 'strip.svg',
    train: art + 'strip.svg',
    backpack: art + 'badge.svg',
    coin: art + 'coin.svg',
    puzzle: art + 'poster.svg',
  },
}
