import * as T from 'three'
import type { BrandConfig } from '../../brands/schema'
import { geometry } from './models'

type Slot = 'train' | 'banner' | 'billboard' | 'backpack' | 'coin'
class Surface {
  material = new T.MeshBasicMaterial({ alphaTest: 0.32, visible: false })
  private url = ''
  set(url: string, redraw: () => void) {
    if (this.url === url) return
    this.url = url
    const m = this.material
    m.map?.dispose()
    m.map = null
    m.visible = false
    if (!url) return
    const map = new T.TextureLoader().load(
      url,
      (texture) => {
        if (m.map !== texture) return
        m.visible = true
        m.needsUpdate = true
        redraw()
      },
      undefined,
      () => {
        if (m.map !== map) return
        map.dispose()
        m.map = null
        redraw()
      },
    )
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    m.map = map
  }
  dispose() {
    this.material.map?.dispose()
    this.material.map = null
    this.material.dispose()
  }
}
export class Branding {
  private plane = new T.PlaneGeometry()
  private slots = {
    train: new Surface(),
    billboard: new Surface(),
    banner: new Surface(),
    backpack: new Surface(),
    coin: new Surface(),
  }
  private wagon = ''
  private stock
  private painted = new Map<string, number[]>()
  private coinGeo = new T.PlaneGeometry(0.72, 0.72)
  constructor(
    private tokens: T.InstancedMesh<T.BufferGeometry, T.Material>,
    private redraw: () => void,
  ) {
    this.stock = tokens.material
  }
  private mount(
    parent: T.Object3D,
    key: Slot,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    yaw = 0,
  ) {
    const panel = new T.Mesh(this.plane, this.slots[key].material)
    panel.position.set(x, y, z)
    panel.scale.set(w, h, 1)
    panel.rotation.y = yaw
    parent.add(panel)
  }
  city(parent: T.Group, index: number) {
    const side = index % 2 ? 1 : -1
    this.mount(parent, 'billboard', 5.7 * side, 7.05, -4, 3.12, 3.12, -side * 0.51)
    this.mount(parent, 'banner', -6.34 * side, 3.62, 5, 4.92, 1.23, side * 1.17)
  }
  pack(parent: T.Group) {
    this.mount(parent, 'backpack', 0, 0.26, -0.46, 0.355, 0.355, Math.PI)
  }
  train(parent: T.Mesh, truck: boolean) {
    if (truck) {
      this.mount(parent, 'train', 0, 3.05, 7.98, 1.84, 0.46)
      for (const s of [-1, 1])
        this.mount(parent, 'train', 1.148 * s, 2.28, -1.45, 7.7, 1.925, (s * Math.PI) / 2)
      return
    }
    this.mount(parent, 'train', 0, 2.38, 8.225, 1.83, 0.457)
    for (const s of [-1, 1])
      this.mount(parent, 'train', 1.274 * s, 1.09, 2.5, 3.6, 0.9, (s * Math.PI) / 2)
  }
  configure({ theme, assets }: BrandConfig) {
    for (const k of Object.keys(this.slots) as Slot[]) this.slots[k].set(assets[k], this.redraw)
    this.tokens.geometry = assets.coin ? this.coinGeo : geometry('coin')
    this.tokens.material = assets.coin ? this.slots.coin.material : this.stock
    if (this.wagon === theme.wagon) return
    this.wagon = theme.wagon
    // Remember only the original painted vertices, never the glazing or headlights.
    for (const [kind, original] of Object.entries({
      train: 0xff3322,
      express: 0x0096b8,
      solar: 0xff950f,
      truck: 0xff3322,
    })) {
      const buffer = geometry(kind).getAttribute('color')
      const c = new T.Color()
      let indices = this.painted.get(kind)
      if (!indices) {
        indices = []
        for (let i = 0; i < buffer.count; i++)
          if (c.fromBufferAttribute(buffer as T.BufferAttribute, i).getHex() === original)
            indices.push(i)
        this.painted.set(kind, indices)
      }
      if (theme.wagon === '#ff3322') c.setHex(original)
      else
        c.set(theme.wagon).multiplyScalar(
          kind === 'train' || kind === 'truck' ? 1 : kind === 'solar' ? 0.75 : 1.28,
        )
      for (const i of indices) buffer.setXYZ(i, c.r, c.g, c.b)
      buffer.needsUpdate = true
    }
  }
  get flatCoin() {
    return this.tokens.geometry === this.coinGeo
  }
  dispose() {
    for (const surface of Object.values(this.slots)) surface.dispose()
    this.plane.dispose()
    this.coinGeo.dispose()
  }
}
