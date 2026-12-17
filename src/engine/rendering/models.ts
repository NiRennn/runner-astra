import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { group, ball, cyl, box, ring } from './parts'
import { roof, rampLength, shapes } from '../config'
const red = 0xff3322,
  blue = 0x0096b8,
  navy = 0x162541,
  steel = 0x374460,
  white = 0xfff8e6,
  light = 0xffd321
const paint = new T.MeshLambertMaterial({ vertexColors: true })
const geometries = new Map<string, T.BufferGeometry>()
function flatten(root: T.Group) {
  const parts: T.BufferGeometry[] = []
  root.updateMatrixWorld(true)
  root.traverse((m) => {
    if (!(m instanceof T.Mesh)) return
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    g.applyMatrix4(m.matrixWorld)
    const n = g.attributes.position.count,
      color = new T.BufferAttribute(new Float32Array(n * 3), 3)
    for (let i = 0; i < n; i++)
      color.setXYZ(i, m.material.color.r, m.material.color.g, m.material.color.b)
    g.setAttribute('color', color)
    parts.push(g)
  })
  const merged = mergeGeometries(parts)
  for (const g of parts) g.dispose()
  return merged
}
function ramp(p: T.Group) {
  const length = Math.hypot(roof, rampLength)
  const deck = group(p, 0, roof / 2, 0)
  deck.rotation.x = Math.atan2(roof, rampLength)
  box(deck, steel, 0, -0.116, 0, 2.24, 0.232, length)
  box(deck, 0x039ea7, 0, -0.018, 0, 1.98, 0.058, length)
  for (const s of [-1, 1]) {
    box(deck, light, s * 1.013, 0.018, 0, 0.138, 0.09, length)
  }
  for (let j = 1; j <= 16; j++) {
    const h = (roof * j) / 17
    box(p, navy, 0, h / 2 - 0.113, rampLength * (0.5 - j / 17), 2.13, h, rampLength / 17 + 0.01)
  }
}
function train(p: T.Group, c: number) {
  const edge = c === red ? 0xb3162a : c === blue ? 0x035989 : 0xd85418
  box(p, navy, 0, 0.487, 0, 1.93, 0.487, 15.75, 0.134)
  box(p, white, 0, 1.941, 0, 2.305, 2.85, 15.95, 0.275)
  box(p, c, 0, 1.012, 0, 2.335, 0.89, 16, 0.21)
  box(p, c, 0, 3.126, 0, 2.318, 0.704, 15.971, 0.27)
  box(
    p,
    c === red ? 0xffb49e : c === blue ? 0x94dce6 : 0xffe2a2,
    0,
    roof - 0.08,
    0,
    1.98,
    0.16,
    15.98,
    0.065,
  )
  for (let i = -3; i <= 3; i++) box(p, 0x8597ae, 0, roof, i * 2.15, 1.77, 0.008, 0.047)
  for (const s of [-1, 1]) {
    box(p, c, s * 0.897, roof, 0, 0.18, 0.022, 15.77)
    box(p, white, s * 0.785, roof, 0, 0.046, 0.026, 15.77)
    for (const z of [-5, 0, 5]) {
      box(p, steel, s * 0.61, roof + 0.008, z, 0.197, 0.025, 1.45)
      for (let j = -2; j <= 2; j++)
        box(p, 0x9caab9, s * 0.61, roof + 0.024, z + j * 0.25, 0.198, 0.016, 0.081)
    }
  }
  for (const s of [-1, 1]) {
    const cab = group(p, 0, 0, s * 7.88)
    cab.rotation.y = s < 0 ? Math.PI : 0
    box(cab, edge, 0, 2.398, 0.064, 2.195, 2.038, 0.251, 0.26)
    box(cab, navy, 0, 2.448, 0.121, 2.068, 1.758, 0.246, 0.197)
    box(cab, 0x276086, 0, 2.321, 0.192, 1.875, 1.168, 0.14, 0.12)
    box(cab, 0x4695b2, 0, 2.579, 0.213, 1.828, 0.593, 0.137, 0.09)
    box(cab, navy, 0, 2.351, 0.296, 0.092, 1.236, 0.05)
    box(cab, white, 0, 1.381, 0.147, 2.124, 0.35, 0.148, 0.066)
    box(cab, edge, 0, 0.735, 0.119, 2.082, 0.27, 0.15, 0.046)
    box(cab, steel, 0, 0.513, 0.145, 1.986, 0.245, 0.31, 0.053)
    box(cab, navy, 0, 0.424, 0.276, 0.616, 0.329, 0.381, 0.066)
    for (let j = 0; j < 7; j++) box(cab, light, (j - 3) * 0.108, 3.085, 0.25, 0.057, 0.118, 0.023)
    for (const k of [-1, 1]) {
      box(cab, 0x75c5d4, k * 0.518, 2.516, 0.289, 0.091, 0.67, 0.011).rotation.z = -0.42
      box(cab, navy, k * 0.538, 1.891, 0.298, 0.631, 0.032, 0.031).rotation.z = 0.15
      box(cab, navy, k * 0.784, 1.097, 0.205, 0.486, 0.333, 0.106, 0.066)
      for (const u of [-1, 1])
        cyl(
          cab,
          u === k ? 0xfffeae : 0xff9b05,
          k * 0.784 + u * 0.098,
          1.096,
          0.274,
          0.157,
          0.064,
        ).rotation.x = Math.PI / 2
      for (let j = 0; j < 2; j++)
        box(cab, c, k * 0.514, 1.354 + j * 0.074, 0.239, 0.445 - j * 0.14, 0.035, 0.017)
    }
    cyl(cab, c, 0, 1.376, 0.267, 0.552, 0.067, 0.552, 1, 24).rotation.x = Math.PI / 2
    ring(cab, white, 0, 1.376, 0.307, 0.157, 0.027)
    box(cab, white, 0, 1.376, 0.31, 0.419, 0.057, 0.031)
    box(p, c, s * 1.153, 1.622, 0, 0.023, 0.071, 15.45)
    for (let i = -4; i <= 4; i++) {
      let z = i * 1.652
      if (i % 3 === 0) {
        box(p, edge, s * 1.162, 1.894, z, 0.083, 2.435, 1.457)
        for (let k of [-1, 1]) {
          box(p, c, s * 1.206, 1.894, z + k * 0.351, 0.051, 2.352, 0.664)
          box(p, navy, s * 1.242, 2.38, z + k * 0.351, 0.041, 0.849, 0.472)
          box(p, 0x347194, s * 1.266, 2.38, z + k * 0.351, 0.01, 0.734, 0.386)
        }
      } else {
        box(p, navy, s * 1.149, 2.36, z, 0.072, 1.091, 1.383, 0.034)
        box(p, 0x29618a, s * 1.192, 2.36, z, 0.033, 0.946, 1.223)
        box(p, 0x5ca8c6, s * 1.216, 2.597, z, 0.029, 0.422, 1.223)
        box(p, navy, s * 1.234, 2.38, z, 0.022, 1, 0.063)
      }
    }
    for (const z of [-6.6, -5.64, 5.64, 6.6]) {
      cyl(p, navy, s * 0.954, 0.369, z, 0.58, 0.196).rotation.z = Math.PI / 2
      cyl(p, steel, s * 1.066, 0.369, z, 0.316, 0.048).rotation.z = Math.PI / 2
    }
  }
}
// Same running surface and footprint as a rail car.
function truck(p: T.Group) {
  const tire = 0x1b2233
  box(p, tire, 0, 0.57, 0, 1.9, 0.36, 15.7, 0.1)
  box(p, white, 0, 2.12, -1.45, 2.27, 2.78, 13.07, 0.1)
  box(p, red, 0, roof - 0.045, -1.45, 2.25, 0.09, 13.07, 0.04)
  box(p, 0xfffadd, 0, roof - 0.012, -1.45, 2, 0.033, 13.04)
  box(p, red, 0, 1.8, 6.53, 2.25, 2.72, 2.86, 0.19)
  box(p, red, 0, 3.18, 6.49, 2.24, 0.7, 2.78, 0.22)
  box(p, navy, 0, 2.18, 7.92, 2.02, 1.14, 0.12, 0.06)
  box(p, 0x356687, 0, 2.18, 7.989, 1.9, 0.98, 0.04)
  box(p, 0x5589a1, 0, 2.48, 8.014, 1.89, 0.34, 0.02)
  box(p, white, 0, 3.05, 7.933, 1.94, 0.52, 0.06, 0.029)
  box(p, tire, 0, 1.05, 7.954, 1.2, 0.83, 0.09, 0.04)
  for (let i = 0; i < 5; i++) box(p, steel, 0, 0.76 + i * 0.14, 8.01, 1.12, 0.066, 0.03)
  box(p, steel, 0, 0.48, 7.94, 2.13, 0.21, 0.17, 0.05)
  box(p, white, 0, 0.51, 8.04, 0.46, 0.153, 0.045)
  for (const s of [-1, 1]) {
    box(p, 0x89bacc, s * 0.54, 2.16, 8.022, 0.119, 0.94, 0.015).rotation.z = -0.42
    box(p, navy, s * 0.51, 1.8, 8.049, 0.65, 0.034, 0.022).rotation.z = 0.15
    box(p, white, s * 0.85, 0.91, 7.99, 0.34, 0.29, 0.12, 0.05)
    box(p, light, s * 0.85, 0.7, 8, 0.28, 0.09, 0.08)
    box(p, navy, s * 1.14, 2.11, 7.73, 0.19, 0.52, 0.18, 0.07)
    box(p, navy, s * 1.119, 2.23, 6.81, 0.06, 1.09, 1.54)
    box(p, 0x29618a, s * 1.157, 2.23, 6.81, 0.026, 0.92, 1.37)
    box(p, red, s * 1.144, 1.03, -1.45, 0.04, 0.39, 13)
    box(p, steel, s * 1.15, 3.33, -1.45, 0.04, 0.08, 13)
    for (const z of [-6.6, -5.61, -4.62, 3.84, 6.38]) {
      cyl(p, tire, s * 0.96, 0.46, z, 0.89, 0.35, 0.89, 1, 24).rotation.z = Math.PI / 2
      cyl(p, 0x99a9c5, s * 1.143, 0.46, z, 0.54, 0.055).rotation.z = Math.PI / 2
      cyl(p, steel, s * 1.175, 0.46, z, 0.29, 0.023).rotation.z = Math.PI / 2
    }
  }
}
function hazard(p: T.Group, kind: string) {
  const wall = kind === 'wall',
    high = kind === 'arch'
  if (wall) {
    box(p, navy, 0, 1.73, 0, 2.17, 3.366, 1.239, 0.09)
    for (let i = 0; i < 9; i++)
      box(p, i % 2 ? 0xa43524 : 0xbd4831, (i - 4) * 0.22, 1.766, 0.623, 0.191, 3.023, 0.113)
    for (const s of [-1, 1]) {
      box(p, red, s * 0.987, 1.77, 0.676, 0.133, 3.266, 0.128)
      box(p, white, 0, 1.84, 0.756, 0.21, 2.14, 0.11).rotation.z = s * 0.74
    }
  }
  for (const s of [-1, 1]) {
    box(p, navy, s * 0.918, 0.169, 0, 0.31, 0.21, 0.56)
    box(p, high ? red : steel, s * 0.918, high ? 1.38 : 0.41, 0, 0.157, high ? 2.54 : 0.664, 0.236)
    if (high) box(p, white, s * 0.918, 0.573, 0, 0.17, 0.24, 0.25)
  }
  const y = high ? shapes.arch.bottom + 0.537 / 2 : 0.602
  for (const h of wall ? [0.41, 3.16] : [y]) {
    const z = wall ? 0.743 : 0
    box(p, navy, 0, h, z, 2.171, 0.537, 0.354, 0.058)
    box(p, red, 0, h, z + 0.17, 2.108, 0.447, 0.041)
    for (let i = -2; i <= 2; i++)
      box(p, white, i * 0.406, h, z + 0.201, 0.196, 0.458, 0.026).rotation.z = -0.395
  }
  if (high) {
    box(p, red, 0, 2.36, 0, 2.185, 0.72, 0.421, 0.094)
    for (const x of [-0.61, 0, 0.61]) {
      box(p, white, x, 2.4, 0.239, 0.137, 0.49, 0.055)
      for (const s of [-1, 1])
        box(p, white, x + s * 0.125, 2.275, 0.24, 0.143, 0.41, 0.056).rotation.z = -s * 0.787
    }
  }
  for (const s of [-1, 1]) ball(p, light, s * 0.941, wall ? 3.5 : high ? 2.74 : 0.898, 0.003, 0.174)
}
function token(p: T.Group, kind: string) {
  if (kind === 'apple' || kind === 'pear' || kind === 'orange') {
    const color = kind === 'apple' ? 0xff2529 : kind === 'pear' ? 0xafed1a : 0xff8700
    ball(p, color, 0, -0.055, 0, 0.62, 0.56, 0.58, 20)
    if (kind === 'pear') ball(p, color, 0, 0.125, 0, 0.41, 0.53, 0.42)
    if (kind === 'apple')
      for (const s of [-1, 1]) ball(p, color, s * 0.126, 0.06, 0, 0.39, 0.39, 0.45)
    cyl(p, 0x523424, 0, 0.28, 0, 0.052, 0.23).rotation.z = -0.22
    ball(p, 0x068143, -0.105, 0.34, 0, 0.29, 0.12, 0.1).rotation.z = -0.48
    ball(p, white, -0.13, 0.066, 0.235, 0.065, 0.096, 0.043)
  } else if (kind === 'piece') {
    box(p, 0x09eecf, 0, 0, 0, 0.68, 0.68, 0.2, 0.05)
    for (const s of [-1, 1]) {
      ball(p, 0x09eecf, s * 0.36, 0, 0, 0.29, 0.29, 0.18)
      cyl(p, 0x5234bf, 0, s * 0.31, 0, 0.24, 0.22, 0.24, 1, 24).rotation.x = Math.PI / 2
    }
    box(p, white, 0, 0, 0.11, 0.21, 0.21, 0.03).rotation.z = 0.785
  } else if (kind === 'coin') {
    cyl(p, 0xf59300, 0, 0, 0, 0.588, 0.123, 0.588, 1, 24).rotation.x = Math.PI / 2
    for (const k of [-1, 1]) {
      ring(p, 0xffdb14, 0, 0, k * 0.058, 0.259, 0.034)
      cyl(p, 0xffbb00, 0, 0, k * 0.065, 0.432, 0.019, 0.432, 1, 20).rotation.x = Math.PI / 2
      for (let j = 0; j < 5; j++)
        box(p, 0xfff47b, 0, 0, k * 0.08, 0.079, 0.309, 0.031).rotation.z = (j * Math.PI) / 5
    }
  } else if (kind === 'magnet') {
    for (const s of [-1, 1]) {
      box(p, red, s * 0.225, 0.04, 0, 0.216, 0.558, 0.211, 0.028)
      box(p, white, s * 0.225, 0.32, 0, 0.216, 0.156, 0.211, 0.025)
    }
    box(p, red, 0, -0.214, 0, 0.663, 0.259, 0.214, 0.099)
  } else if (kind === 'shield') {
    for (const k of [1, 0.75]) {
      const a = group(p, 0, 0, 1 - k)
      a.scale.setScalar(k)
      box(a, k === 1 ? white : blue, 0, 0.112, 0, 0.72, 0.515, 0.165, 0.079)
      box(a, k === 1 ? white : blue, 0, -0.083, 0, 0.519, 0.519, 0.159, 0.05).rotation.z = 0.785
    }
    box(p, white, 0, 0, 0.36, 0.19, 0.19, 0.066).rotation.z = 0.785
  } else {
    box(p, 0x9b3aea, 0, 0, 0, 1.1, 0.792, 0.225, 0.111)
    for (let s of [-1, 1]) box(p, white, -0.207, 0, 0.13, 0.087, 0.407, 0.04).rotation.z = s * 0.79
    for (let i = -1; i < 2; i++) box(p, light, 0.197, 0.208 * i, 0.13, 0.307, 0.091, 0.04)
    for (let s of [-1, 1]) box(p, light, 0.197 + 0.109 * s, 0.106 * s, 0.13, 0.091, 0.22, 0.04)
  }
}
export function geometry(kind: string) {
  if (!geometries.has(kind)) {
    const p = group()
    if (kind === 'train' || kind === 'express') train(p, kind === 'train' ? red : blue)
    else if (kind === 'truck') truck(p)
    else if (kind === 'solar') train(p, 0xff950f)
    else if (kind === 'ramp') ramp(p)
    else if (['wall', 'arch', 'low'].includes(kind)) hazard(p, kind)
    else token(p, kind)
    geometries.set(kind, flatten(p))
  }
  return geometries.get(kind)!
}
export function model(kind: string) {
  return new T.Mesh(geometry(kind), paint)
}
export function coins(count: number) {
  return new T.InstancedMesh(geometry('coin'), paint, count)
}
export function disposeModels() {
  for (const g of geometries.values()) g.dispose()
  geometries.clear()
  paint.dispose()
}
