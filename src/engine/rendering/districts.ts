import * as T from 'three'
import { group, box, cyl, ball, batch } from './parts'
import { districts, type Landscape, type District } from '../settings'
const names = Object.keys(districts) as District[]
export type Place = District | 'bridge' | 'tunnel'
export function districtAt(options: Landscape, chunk: number): District {
  const n = options.rotate ? Math.floor((Math.max(0, chunk) * 24) / options.interval) : 0
  return names[(names.indexOf(options.first) + n) % names.length]
}
export function placeAt(options: Landscape, chunk: number): Place {
  const section = chunk % 18
  if (options.bridges && section >= 4 && section <= 6) return 'bridge'
  if (options.tunnels && section >= 12 && section <= 14) return 'tunnel'
  return districtAt(options, chunk)
}
const white = 0xfff6df,
  steel = 0x293855,
  teal = 0x00edfa,
  pink = 0xff3299,
  gold = 0xffc634
function beam(
  p: T.Group,
  c: number,
  x: number,
  y: number,
  z: number,
  dy: number,
  dz: number,
  width = 0.2,
) {
  box(p, c, x, y, z, width, width, Math.hypot(dy, dz)).rotation.x = -Math.atan2(dy, dz)
}
// The last span meets a raised riverbank. Fill the space below the far district
// so the sky cannot show through under the buildings when viewed from a roof.
export function riverbank() {
  const bank = group()
  bank.name = 'riverbank'
  box(bank, 0x446680, 0, -3.65, 0, 180, 7.1, 24)
  box(bank, 0x6f97a1, 0, -0.52, 12.12, 180, 0.82, 0.4)
  box(bank, 0x305270, 0, -5.37, 12.12, 180, 1.21, 0.35)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const x = s * (5 + i * 4.8)
      box(bank, 0x658595, x, -3.25, 12.25, 0.78, 6.35, 0.61)
      box(bank, 0xffd675, x, -0.56, 12.59, 0.48, 0.28, 0.14)
      if (i >= 2) {
        const h = 3 + ((i * 5) % 7)
        cyl(bank, 0x327c75, x, 0, 7, 9, h, 8, 0.35, 7)
        cyl(bank, 0x66af78, x, h * 0.35, 7, 7, h * 0.52, 6, 0.22, 7)
      }
    }
  }
  return batch(bank)
}
function viaduct(p: T.Group) {
  box(p, 0x039cbe, 0, -6, 0, 180, 0.2, 24)
  box(p, steel, 0, -0.52, 0, 10.6, 0.65, 24)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const z = j * 3.4 - 10
      box(p, 0x76e1ee, s * (11 + (j % 3) * 7), -5.86, z, 3, 0.03, 0.19)
      cyl(p, 0x518bb5, 36 * s, -0.5, z, 16, 16 + (j % 4) * 3, 14, 0, 5)
    }
    for (const z of [-6, 6]) {
      box(p, 0x9e352b, 4.87 * s, 4.3, z, 0.72, 18, 0.75, 0.07)
      for (const y of [2, 8, 11]) box(p, 0xff7546, 4.87 * s, y, z, 0.82, 0.24, 0.84)
    }
    for (let j = 0; j < 8; j++) {
      const x = s * 4.85,
        z = j * 3 - 10.5
      const a = 5 + 7 * Math.abs(Math.sin(((z - 1.5) * Math.PI) / 12))
      const b = 5 + 7 * Math.abs(Math.sin(((z + 1.5) * Math.PI) / 12))
      beam(p, 0xf14c2b, x, (a + b) / 2, z, b - a, 3, 0.26)
      box(p, 0xff963a, x, (a + b) / 4, z, 0.096, (a + b) / 2, 0.096)
      box(p, steel, x, 0.64, z, 0.16, 1.32, 0.16)
      box(p, j % 2 ? white : 0xff5523, x, 0.35, z, 0.29, 0.62, 3)
    }
    box(p, steel, s * 4.7, 1.26, 0, 0.2, 0.17, 24)
  }
  for (const z of [-6, 6]) {
    box(p, 0xbc3320, 0, 10.5, z, 10.2, 0.72, 0.74)
    box(p, gold, 0, 10.42, z + 0.38, 8, 0.08, 0.04)
  }
}
function tunnel(p: T.Group) {
  box(p, 0x1b2743, 0, 11.44, 0, 13, 0.8, 24)
  for (const s of [-1, 1]) {
    box(p, 0x253450, s * 6.13, 5.25, 0, 0.6, 11.5, 24)
    box(p, steel, s * 4.93, 0.12, 0, 1.56, 0.36, 24)
    box(p, 0x1199bb, s * 5.79, 1.85, 0, 0.12, 0.89, 24)
    box(p, teal, s * 5.68, 2.4, 0, 0.12, 0.16, 24)
    for (let i = 0; i < 6; i++) {
      const z = -11.62 + i * 4
      box(p, 0x455475, s * 5.6, 4.2, z, 0.65, 8.4, 0.65)
      box(p, 0x455475, s * 4.52, 9.42, z, 0.68, 3.8, 0.65).rotation.z = s * 0.74
      box(p, 0x455475, s * 1.72, 10.65, z, 3.5, 0.57, 0.65)
      box(p, 0xffd998, s * 3, 10.36, z, 1.04, 0.1, 0.48)
      box(p, teal, s * 5.24, 5.27, z, 0.115, 4.52, 0.24)
      box(p, i % 2 ? gold : white, s * 4.43, 0.56, z, 0.14, 0.56, 3.82)
    }
  }
}
function metro(p: T.Group, s: number) {
  for (let j = 0; j < 3; j++) {
    const x = s * 10.4,
      z = -8 + j * 8,
      h = 16 + ((j * 7 + s + 2) % 5) * 4
    const light = [pink, teal, 0xaf70ff, gold][(j + s + 1) % 4]
    box(p, 0x252155, x, h / 2, z, 7, h, 7.88)
    box(p, 0x483a87, x, h - 0.14, z, 7.5, 0.44, 8)
    box(p, light, s * 6.83, h - 1, z, 0.17, 0.4, 7.7)
    for (let i = 0; i < 9; i++) {
      for (let k = 0; k < 4; k++) {
        box(
          p,
          (i + k * j) % 4 === 1 ? light : 0x53559c,
          s * 6.86,
          5 + i * 1.23,
          z - 2.8 + k * 1.89,
          0.12,
          0.68,
          1.29,
        )
      }
    }
    box(p, 0x142444, s * 6.45, 2, z, 1.2, 4, 7.9)
    box(p, light, s * 5.8, 4.1, z, 0.18, 0.23, 7.9)
    for (let i = 0; i < 4; i++)
      box(p, 0x3478b2, s * 5.79, 1.94, z - 2.85 + i * 1.9, 0.12, 2.6, 1.65)
    box(p, light, s * 6.24, 9, z - 3.57, 0.14, 9.7, 0.26)
    box(p, 0x25183c, s * 5.87, 8, z + 2, 1.34, 6, 0.48)
    for (let i = 0; i < 4; i++)
      box(p, light, s * 5.87, 6 + i * 1.28, z + 2.26, 0.72, 0.72, 0.055).rotation.z = 0.785
  }
  for (let i = 0; i < 8; i++) {
    const z = -10 + i * 3
    box(p, 0x171738, s * 4.46, 0.57, z, 0.36, 0.91, 2.97)
    box(p, i % 2 ? teal : pink, s * 4.46, 1.08, z, 0.4, 0.14, 2.98)
  }
}
function alpine(p: T.Group, s: number) {
  box(p, 0xe8faff, s * 17, 0.14, 0, 25, 0.4, 24)
  for (let i = 0; i < 3; i++) {
    const z = i * 8 - 8
    cyl(p, 0x94b8dd, 22 * s, 6, z, 18, 18 + i * 5, 18, 0, 7)
    cyl(p, 0xfafdff, 22 * s, 12 + i * 1.7, z, 7.7, 7.5 + i * 1.7, 7.7, 0, 7)
    const x = s * (i === 1 ? 6.6 : 8)
    cyl(p, 0x6a483d, x, 1.49, z, 0.55, 2.95)
    for (let k = 0; k < 3; k++) {
      const w = 4.2 - k * 0.86
      cyl(p, 0x167067, x, 2 + k * 1.52, z, w, 3.2, w, 0, 9)
      cyl(p, 0xf3fcff, x, 2.52 + k * 1.52, z, w * 0.94, 2.96, w * 0.94, 0, 9)
    }
  }
  for (const z of [-4, 5]) {
    const x = 12 * s
    box(p, 0x96402f, x, 2.71, z, 6, 5.2, 6)
    for (let i = -1; i < 2; i++) box(p, 0xffc861, 8.94 * s, 3.37, z + i * 1.73, 0.14, 1.46, 1.14)
    for (const k of [-1, 1]) box(p, white, x, 6.51, z + k * 1.78, 7, 0.6, 5.08).rotation.x = k * 0.7
    box(p, 0x6e4347, x, 6, z + 2.2, 1, 4, 1)
  }
  for (let i = 0; i < 10; i++) ball(p, 0xd7f2ff, s * 5, 0.44, i * 2.4 - 10.8, 1.5, 1.21, 3.22, 8)
}
function port(p: T.Group, s: number) {
  for (let i = 0; i < 4; i++) {
    const z = i * 6 - 9
    for (let k = 0; k < (i % 3) + 1; k++) {
      const y = 1.48 + 2.58 * k,
        x = 8.5 * s
      const paint = [0xf85443, 0x048e77, 0x3378c8, 0xffb629][(i + k * 2 + s + 1) % 4]
      box(p, paint, x, y, z, 4.6, 2.54, 5.98)
      for (let q = 0; q < 10; q++) box(p, paint, s * 6.14, y, z - 2.7 + q * 0.6, 0.19, 2.34, 0.19)
      for (const u of [-1, 1]) box(p, steel, s * 6.12, y + u * 1.2, z, 0.15, 0.13, 5.94)
    }
    for (const k of [-1, 1])
      box(p, k === -1 ? steel : gold, s * 4.64, 0.52, z + 1.5 * k, 0.7, 1.13, 3)
  }
  for (const z of [-8, 8]) {
    cyl(p, 0xb7d2db, s * 21, 5, z, 8, 10)
    for (const h of [2, 8]) cyl(p, 0xe75d4c, 21 * s, h, z, 8.1, 0.68)
  }
  const x = s * 12
  for (const z of [-1.6, 1.6]) box(p, 0xef7918, x, 8, z, 0.65, 16, 0.68)
  for (let i = 0; i < 5; i++) beam(p, gold, x, 1.6 + i * 3, 0, 3, i % 2 ? 3 : -3, 0.32)
  box(p, gold, x, 16, 0, 1.24, 1, 22)
  box(p, steel, x, 15, -3, 1.5, 2, 2)
  box(p, teal, x - s * 0.79, 15.2, -3, 0.12, 0.94, 1.7)
  cyl(p, steel, x, 11.6, 7, 0.09, 8)
  box(p, 0xad5710, x, 7.86, 7, 0.92, 0.72, 0.77)
}
function canyon(p: T.Group, s: number) {
  box(p, 0xe99850, s * 20, 0, 0, 32, 0.4, 24)
  for (let i = 0; i < 5; i++) {
    const z = i * 4.8 - 9.6,
      h = [8, 13, 16, 10, 6][i]
    for (let j = 0; j < 4; j++)
      cyl(
        p,
        [0xab472c, 0xe58142, 0xba4c2b, 0xffaa59][j],
        s * (12 + (i % 3) * 1.8),
        (h * (j + 0.5)) / 4,
        z,
        10 - j,
        h * 0.27,
        9 - j,
        0.91,
        7,
      )
    ball(p, 0xe47939, s * 5.5, 0.57, z, 2.25, 1.8, 2.18, 6)
  }
  for (const z of [-5, 5]) {
    const x = s * 6.45
    cyl(p, 0x15845c, x, 2.33, z, 0.75, 4.4, 0.76, 0.95, 9)
    ball(p, 0x35a25e, x, 4.47, z, 0.72, 0.81, 0.72)
    for (const k of [-1, 1]) {
      const h = 1.9 + k * 0.44
      box(p, 0x0d8858, x, h, z + k * 0.66, 0.5, 0.5, 1.42, 0.19)
      cyl(p, 0x18a959, x, h + 0.59, z + k * 1.21, 0.49, 1.48)
      ball(p, 0x43b95c, x, h + 1.34, z + k * 1.21, 0.48)
    }
  }
}
export function scenery(name: Exclude<Place, 'coast'>) {
  const p = group()
  if (name === 'bridge') viaduct(p)
  else if (name === 'tunnel') tunnel(p)
  else
    for (const s of [-1, 1]) {
      box(p, 0x394765, s * 6.45, -0.08, 0, 4.6, 0.55, 24)
      ;({ port, alpine, metro, canyon })[name](p, s)
    }
  batch(p)
  p.name = name
  for (const mesh of p.children) mesh.castShadow = mesh.receiveShadow = true
  return p
}
