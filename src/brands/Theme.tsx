import { useLayoutEffect } from 'react'
import { useBrand } from './active'
import { base } from './default/config'

export function Theme() {
  const brand = useBrand()
  const { theme, assets } = brand
  useLayoutEffect(() => {
    const root = document.documentElement
    root.classList.toggle(
      'branded',
      brand.id !== 'default' ||
        theme.primary !== base.theme.primary ||
        theme.secondary !== base.theme.secondary ||
        theme.accent !== base.theme.accent,
    )
    document.title = brand.title
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme.secondary)
    for (const k of ['primary', 'secondary', 'accent', 'fog'] as const)
      root.style.setProperty('--' + k, theme[k])
    const [r, g, b] = theme.primary
      .slice(1)
      .match(/../g)!
      .map((x) => parseInt(x, 16))
    root.style.setProperty(
      '--foreground',
      r * 0.299 + g * 0.587 + b * 0.114 > 155 ? '#121b30' : 'white',
    )
    root.style.setProperty('--puzzle', 'url("' + (assets.puzzle || '/puzzle.svg') + '")')
    document.body.style.background = assets.sky
      ? theme.fog + ' url("' + assets.sky + '") center top/100% 100% no-repeat'
      : 'linear-gradient(' +
        (brand.environment === 'night' ? '#10092c' : '#38bafa') +
        ',' +
        theme.fog +
        ' 55%)'
  }, [brand])
  useLayoutEffect(() => {
    if (!assets.font) return
    const font = new FontFace('Brand', 'url("' + assets.font + '")')
    document.fonts.add(font)
    document.body.style.fontFamily = 'Brand,"Russo One",sans-serif'
    font.load().catch(() => {})
    return () => {
      document.fonts.delete(font)
      document.body.style.fontFamily = ''
    }
  }, [assets.font])
  return null
}
