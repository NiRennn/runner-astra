import { create } from 'zustand'
import { base } from './default/config'
import { parseBrand, type BrandConfig } from './schema'
declare const __BRANDS__: BrandConfig[]
export const catalog = typeof __BRANDS__ === 'undefined' ? [base] : __BRANDS__
const query = new URLSearchParams(typeof location === 'undefined' ? '' : location.search)
const initial = catalog.find((b) => b.id === query.get('brand')) ?? catalog[0]
export const preview =
  typeof __STUDIO__ !== 'undefined' &&
  __STUDIO__ &&
  query.has('preview') &&
  typeof window !== 'undefined' &&
  window.parent !== window
const draftKey = query.get('brand') || initial.id
export const draft = typeof __STUDIO__ !== 'undefined' && __STUDIO__ && query.has('draft')
export const saveKey =
  preview || draft
    ? 'rail-dash-v1:preview:' + draftKey
    : 'rail-dash-v1' + (initial.id === 'default' ? '' : ':' + initial.id)
export const useBrand = create<BrandConfig>(() => initial)
export function listenToEditor() {
  if (!preview) return
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.source !== window.parent || e.data?.type !== 'rail-brand')
      return
    let brand: BrandConfig
    try {
      brand = parseBrand(e.data.brand)
    } catch {
      return
    }
    useBrand.setState(brand, true)
  })
  window.parent.postMessage({ type: 'rail-ready' }, location.origin)
}
