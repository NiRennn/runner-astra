import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
const geos = new Map<string, T.BufferGeometry>(),
  mats = new Map<number, T.MeshLambertMaterial>()
function geo(key: string, f: () => T.BufferGeometry) {
  if (!geos.has(key)) geos.set(key, f())
  return geos.get(key)!
}
export function group(parent?: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent?.add(g)
  return g
}
export function fabric(c: number) {
  if (!mats.has(c)) mats.set(c, new T.MeshLambertMaterial({ color: c }))
  return mats.get(c)!
}
function part(
  p: T.Object3D,
  geometry: T.BufferGeometry,
  c: number,
  x: number,
  y: number,
  z: number,
  w = 1,
  h = 1,
  d = 1,
) {
  const m = new T.Mesh(geometry, fabric(c))
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  p.add(m)
  return m
}
export function box(
  p: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0,
) {
  if (r)
    return part(
      p,
      geo([w, h, d, r].join(), () => new RoundedBoxGeometry(w, h, d, 2, r)),
      c,
      x,
      y,
      z,
    )
  return part(
    p,
    d >= 8
      ? geo('longBox', () => new T.BoxGeometry(1, 1, 1, 1, 1, 8))
      : geo('box', () => new T.BoxGeometry()),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  )
}
export function ball(
  p: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
  detail = 18,
) {
  return part(
    p,
    geo('ball' + detail, () => new T.SphereGeometry(0.5, detail, Math.ceil(detail * 0.72))),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  )
}
export function cyl(
  p: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d = w,
  ratio = 1,
  n = 16,
) {
  return part(
    p,
    geo('c' + ratio + ',' + n, () => new T.CylinderGeometry(0.5 * ratio, 0.5, 1, n)),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  )
}
export function ring(
  p: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  r: number,
  t: number,
) {
  return part(
    p,
    geo('r' + r + ',' + t, () => new T.TorusGeometry(r, t, 8, 28)),
    c,
    x,
    y,
    z,
  )
}
export function line(p: T.Object3D, c: number, coords: number[][], r: number) {
  const path = new T.CatmullRomCurve3(coords.map((a) => new T.Vector3(...a)))
  return part(
    p,
    geo('l' + coords + r, () => new T.TubeGeometry(path, 16, r, 7, false)),
    c,
    0,
    0,
    0,
  )
}
// Static scenery shares one draw per primitive in each recycled section.
export function batch(root: T.Group) {
  const bins = new Map<T.BufferGeometry, T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>[]>()
  root.updateMatrixWorld(true)
  root.traverse((m) => {
    if (!(m instanceof T.Mesh)) return
    if (!bins.has(m.geometry)) bins.set(m.geometry, [])
    bins.get(m.geometry)!.push(m)
  })
  root.clear()
  for (const [geometry, list] of bins) {
    const mesh = new T.InstancedMesh(geometry, white, list.length)
    list.forEach((m, i) => {
      mesh.setMatrixAt(i, m.matrixWorld)
      mesh.setColorAt(i, m.material.color)
    })
    root.add(mesh)
  }
  return root
}
const white = new T.MeshLambertMaterial()
let shade: T.MeshBasicMaterial | null = null
export function shadow(p: T.Object3D, x: number, z: number, w: number, d: number) {
  if (!shade) {
    const cvs = document.createElement('canvas')
    cvs.width = cvs.height = 96
    const ctx = cvs.getContext('2d')!,
      g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
    g.addColorStop(0, 'rgba(33,22,55,.69)')
    g.addColorStop(0.64, 'rgba(33,22,55,.41)')
    g.addColorStop(1, 'rgba(33,22,55,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 96, 96)
    shade = new T.MeshBasicMaterial({
      map: new T.CanvasTexture(cvs),
      transparent: true,
      depthWrite: false,
    })
  }
  const m = new T.Mesh(
    geo('plane', () => new T.PlaneGeometry()),
    shade,
  )
  m.position.set(x, 0.053, z)
  m.rotation.x = -Math.PI / 2
  m.scale.set(w, d, 1)
  p.add(m)
  return m
}
export function disposeParts() {
  for (const g of geos.values()) g.dispose()
  for (const m of mats.values()) m.dispose()
  geos.clear()
  mats.clear()
  white.dispose()
  shade?.map?.dispose()
  shade?.dispose()
  shade = null
}
