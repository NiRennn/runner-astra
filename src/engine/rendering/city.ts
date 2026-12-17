import type { Group } from 'three'
import { box, ball, cyl, group, batch } from './parts'
import { C } from '../config'
const cream = 0xffefcf,
  red = 0xff4839,
  steel = 0x344965,
  teal = 0x077a83,
  white = 0xfffdf4
const paints = [0xffac69, 0x68d4cb, 0xff7960, 0xffd979, 0x87c3e3, 0xff9262]
function palm(g: Group, x: number, z: number, h: number) {
  const p = group(g, x, 0, z)
  cyl(p, 0xb06649, 0, h / 2, 0, 0.32, h, 0.22, 0.59, 8)
  for (let i = 1; i < 8; i++)
    cyl(p, 0xdb8957, 0, (h * i) / 8, 0, 0.34 - i * 0.014, 0.082, 0.26, 1, 8)
  for (let i = 0; i < 11; i++) {
    const leaf = group(p, 0, h, 0)
    leaf.rotation.y = i * 2.39
    leaf.rotation.x = i % 2 ? 0.27 : -0.39
    const color = [0x0aa568, 0x339936, 0x8bc72b, 0x40b839][i % 4]
    for (let j = 0; j < 4; j++) {
      const m = ball(
        leaf,
        color,
        0,
        [0.153, 0.332, 0.274, -0.016][j],
        0.243 + j * 0.421,
        [0.37, 0.608, 0.48, 0.262][j],
        0.135,
        0.676,
        7,
      )
      m.rotation.x = [-0.59, -0.163, 0.38, 0.931][j]
    }
  }
  for (let j = -1; j < 2; j++) ball(p, 0x9a4c26, j * 0.193, h - 0.149, 0.134, 0.33, 0.417, 0.33, 7)
}
function building(parent: Group, x: number, z: number, i: number) {
  const b = group(parent, x, 0, z)
  b.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2
  const h = 6.9 + ((i * 7) % 4) * 2.46,
    w = 7.95,
    color = paints[i % 6],
    accent = i % 2 ? teal : red
  box(b, color, 0, h / 2, -3, w, h, 6)
  box(b, cream, 0, 1.58, 0, w, 3.16, 0.22)
  box(b, cream, 0, h - 0.23, -3, w + 0.19, 0.42, 6.52)
  box(b, color, 0, h + 0.197, -3, w, 0.41, 6.1)
  box(b, cream, 0, h + 0.433, -3, w + 0.16, 0.135, 6.31)
  box(b, paints[(i + 2) % 6], 1, h + 0.78, -2.62, 3, 1.5, 2)
  box(b, steel, 1, h + 1.6, -2.62, 3.31, 0.16, 2.38)
  box(b, cream, 0, 3.31, 0, w + 0.12, 0.252, 0.58)
  for (let j = 0; j < 3; j++) {
    box(b, teal, (j - 1) * 2.43, 1.49, 0.129, 2.17, 2.3, 0.192)
    box(b, 0x3f94af, (j - 1) * 2.43, 1.49, 0.232, 1.94, 1.95, 0.067)
    box(b, cream, (j - 1) * 2.43, 1.49, 0.29, 0.12, 2.19, 0.08)
  }
  for (let j = 0; j < 16; j++) {
    const c = j % 2 ? accent : white
    box(b, c, (j - 7.5) * 0.49, 2.86, 0.696, 0.49, 0.147, 1.25).rotation.x = 0.32
    box(b, c, (j - 7.5) * 0.49, 2.558, 1.241, 0.49, 0.31, 0.112)
  }
  for (let floor = 4.94; floor < h - 1; floor += 2.46) {
    for (let j = -1; j <= 1; j++) {
      const u = j * 2.53
      box(b, cream, u, floor, 0, 1.56, 1.83, 0.166)
      box(b, 0x236490, u, floor, 0.092, 1.29, 1.55, 0.09)
      box(b, 0x56b9dc, u, floor - 0.2, 0.151, 1.19, 1.038, 0.052)
      box(b, cream, u, floor, 0.187, 0.085, 1.65, 0.08)
      box(b, cream, u, floor - 0.941, 0.18, 1.76, 0.16, 0.53)
      if (i % 3 === 0) {
        box(b, teal, u, floor - 0.73, 0.28, 1.65, 0.36, 0.33)
        for (let k = -1; k <= 1; k++)
          ball(b, 0x58ab31, u + k * 0.51, floor - 0.53, 0.324, 0.61, 0.452, 0.533, 7)
      }
    }
  }
  if (i % 2) {
    box(b, accent, -3.546, 5.57, 0.65, 0.24, 3.27, 1.23)
    for (let k = 0; k < 3; k++)
      box(b, white, -3.546, 4.76 + k * 0.814, 0.88, 0.29, 0.208, 0.71).rotation.x = 0.41
  }
}
function surface() {
  const p = group(),
    L = 24
  box(p, 0xab8063, 0, -0.237, 0, 8.5, 0.34, L)
  for (let j = 0; j < 30; j++) {
    const z = j * 0.8 - 11.6
    for (let s = -1; s < 2; s++) {
      const x = s * C.lane
      box(p, j % 3 === 0 ? 0x895141 : 0x985e45, x, -0.05, z, 2.083, 0.093, 0.316)
      for (let k of [-1, 1]) box(p, 0x4d4350, x + k * 0.676, -0.006, z, 0.271, 0.077, 0.202)
    }
  }
  for (let s = -1; s < 2; s++)
    for (let k of [-1, 1]) {
      const x = s * C.lane + k * 0.676
      box(p, 0x514354, x, 0.021, 0, 0.135, 0.13, L)
      box(p, 0xb5b3ba, x, 0.092, 0, 0.157, 0.046, L)
      box(p, 0xf5dfcb, x - 0.052, 0.116, 0, 0.038, 0.007, L)
    }
  batch(p)
  p.name = 'rail'
  return p
}
function street() {
  const p = group()
  box(p, 0x535f77, 0, -0.12, 0, 8.5, 0.24, 24)
  for (const s of [-1, 1]) {
    box(p, 0xffcf5d, s * 3.86, 0.006, 0, 0.088, 0.012, 24)
    for (let i = 0; i < 6; i++)
      box(p, 0xfff8e6, (s * C.lane) / 2, 0.006, 4 * i - 10, 0.095, 0.012, 2.1)
  }
  batch(p)
  p.name = 'road'
  return p
}
export function city(index: number) {
  const p = group(),
    L = 24
  for (const s of [-1, 1]) {
    box(p, 0x536078, s * 6.4, 0.15, 0, 4.7, 0.58, L)
    box(p, 0xffd9a8, s * 6.4, 0.479, 0, 4.74, 0.146, L)
    box(p, 0xffb211, s * 4.225, 0.558, 0, 0.21, 0.023, L)
    for (let j = 0; j < 3; j++) {
      const z = -8 + j * 8,
        i = index * 3 + j + (s === 1 ? 2 : 0)
      building(p, s * 7.9, z, i)
      if (i % 3 !== 0 || index === 0) palm(p, s * 5.93, z + 1, 4.46 + (i % 3) * 0.55)
      else {
        cyl(p, 0x91513e, s * 5.74, 1.62, z, 0.33, 2.52)
        for (let k = -1; k <= 1; k++)
          ball(
            p,
            k ? 0x50ac2c : 0x94d731,
            s * 5.74,
            3.42 - k * k * 0.354,
            z + k * 0.796,
            2.16,
            2.46,
            2,
            7,
          )
      }
      if (i % 2 === 0) {
        const x = s * 4.88
        cyl(p, teal, x, 2.68, z - 2, 0.135, 4.55)
        cyl(p, steel, x, 0.94, z - 2, 0.245, 1)
        box(p, teal, x - s * 0.377, 4.898, z - 2, 1.07, 0.145, 0.16)
        box(p, steel, x - s * 0.844, 4.809, z - 2, 0.651, 0.152, 0.398)
        box(p, 0xfff0a2, x - s * 0.844, 4.704, z - 2, 0.55, 0.102, 0.331)
      }
      box(p, cream, s * 5.95, 0.785, z - 2.531, 1.18, 0.451, 2.14)
      for (let k = -1; k <= 1; k++)
        ball(
          p,
          k ? 0x48a831 : 0xa1d72f,
          s * 5.95,
          1.106,
          z - 2.531 + k * 0.603,
          1.22,
          0.872,
          0.98,
          7,
        )
    }
    for (let j = 0; j < 16; j++) {
      box(p, teal, s * 4.46, 1.044, j * 1.5 - 12, 0.109, 1.023, 0.124)
      box(p, 0xffefdb, s * 4.46, 1.53, j * 1.5 - 12, 0.151, 0.093, 0.168)
    }
    for (const h of [0.897, 1.396]) box(p, teal, s * 4.46, h, 0, 0.099, 0.098, L)
    if (index % 2 === 1) {
      box(p, steel, s * 4.116, 4.92, 2, 0.202, 9.84, 0.221)
      box(p, steel, s * 3.514, 9.126, 2, 0.125, 1.794, 0.145).rotation.z = -s * 0.808
    }
  }
  if (index % 2 === 1) {
    box(p, steel, 0, 9.78, 2, 8.55, 0.223, 0.32)
    for (let j = -6; j <= 6; j++) {
      const color = [red, 0xffbe05, 0x00dae2, white][(j + 6) % 4]
      cyl(p, color, j * 0.616, 9.387, 2, 0.024, 0.607, 0.011, 24, 4)
    }
  }
  batch(p)
  for (const m of p.children) {
    m.castShadow = m.receiveShadow = true
  }
  const rail = surface(),
    road = street()
  for (const g of [rail, road]) for (const mesh of g.children) mesh.receiveShadow = true
  p.name = 'coast'
  const tile = group()
  tile.add(p, rail, road)
  return tile
}
