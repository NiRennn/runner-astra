import { MeshLambertMaterial, Mesh, type Group, type Scene } from 'three'
import type { Player } from '../physics/player'
import { box, ball, line, group, cyl, ring, shadow, fabric } from './parts'
import { C, clamp } from '../config'
const skin = 0xff995d,
  nose = 0xfd7748,
  hair = 0x3c2031,
  black = 0x20172a,
  gold = 0xffaf08,
  light = 0xffda30,
  red = 0xfe3126,
  dark = 0xb51231,
  navy = 0x202442,
  blue = 0x2151b2,
  aqua = 0x00d7cd,
  white = 0xfff9e6
function badge(p: Group, x: number, y: number, z: number, s: number) {
  const b = group(p, x, y, z)
  b.scale.setScalar(s)
  cyl(b, white, 0, 0, 0, 0.2, 0.025).rotation.x = Math.PI / 2
  for (let i of [-1, 1])
    box(b, red, 0.015 * i, 0.027 * i, 0.016, 0.047, 0.095, 0.013, 0.005).rotation.z = -0.66
}
function head(parent: Group) {
  const p = group(parent, 0, 0.69, 0)
  ball(p, hair, 0, 0.02, -0.05, 0.83, 0.8, 0.8, 32)
  box(p, skin, 0, -0.055, 0.052, 0.728, 0.647, 0.665, 0.281)
  ball(p, skin, 0, -0.145, 0.09, 0.718, 0.448, 0.61, 32)
  const eyes = []
  for (const s of [-1, 1]) {
    const e = group(p, s * 0.148, -0.078, 0.374)
    e.rotation.y = s * 0.25
    eyes.push(e)
    ball(e, white, 0, 0, 0, 0.143, 0.193, 0.06)
    ball(e, hair, -s * 0.005, -0.003, 0.014, 0.112, 0.17, 0.052)
    ball(e, black, -s * 0.005, 0.008, 0.025, 0.091, 0.132, 0.046)
    ball(e, white, -0.018, 0.046, 0.048, 0.035)
    ball(e, white, 0.019, -0.026, 0.047, 0.014)
    line(
      p,
      hair,
      [
        [s * 0.069, 0.047, 0.37],
        [s * 0.158, 0.078, 0.365],
        [s * 0.228, 0.069, 0.327],
      ],
      0.018,
    )
    ball(p, skin, s * 0.355, -0.092, 0, 0.12, 0.19, 0.15)
    ball(p, hair, s * 0.315, 0.062, 0.157, 0.102, 0.231, 0.17)
    for (let j = 0; j < 3; j++)
      ball(p, 0xd95634, s * (0.19 + j * 0.027), -0.18 + (j % 2) * 0.02, 0.35 - j * 0.016, 0.015)
    for (let j = 0; j < 4; j++)
      ball(p, hair, s * (0.27 - j * 0.045), -0.15, -0.17 - j * 0.051, 0.182, 0.18, 0.18)
  }
  ball(p, nose, 0, -0.147, 0.391, 0.078, 0.059, 0.046)
  line(
    p,
    0x762830,
    [
      [-0.093, -0.206, 0.391],
      [-0.016, -0.232, 0.381],
      [0.062, -0.219, 0.383],
      [0.1, -0.19, 0.39],
    ],
    0.011,
  )
  for (let j = -2; j <= 2; j++) {
    ball(
      p,
      hair,
      j * 0.126,
      0.167 + 0.025 * j,
      0.32 - Math.abs(j) * 0.032,
      0.201,
      0.226,
      0.173,
    ).rotation.z = -0.63
  }
  const cap = group(p, 0, 0.18, 0)
  cap.rotation.z = -0.115
  ball(cap, red, 0, 0.043, -0.021, 0.891, 0.607, 0.864, 36)
  cyl(cap, dark, 0, 0.002, 0, 0.894, 0.056, 0.87, 1, 36)
  ball(cap, 0x800e27, 0, -0.032, 0.312, 0.906, 0.084, 0.646, 32)
  ball(cap, red, 0, -0.009, 0.32, 0.93, 0.076, 0.664, 36)
  ball(cap, dark, 0, 0.345, -0.019, 0.098, 0.059, 0.098)
  badge(cap, 0, 0.144, 0.401, 0.998)
  box(cap, dark, 0, 0.024, -0.428, 0.343, 0.115, 0.045, 0.02)
  for (let j = -2; j <= 2; j++) ball(cap, red, j * 0.052, 0.02, -0.452, 0.022)
  for (const s of [-1, 1]) {
    const h = group(p, 0.402 * s, -0.053, -0.01)
    h.rotation.y = (s * Math.PI) / 2
    cyl(h, navy, 0, 0, 0, 0.295, 0.12, 0.295, 1, 26).rotation.x = Math.PI / 2
    cyl(h, aqua, 0, 0, 0.061, 0.245, 0.052, 0.245, 1, 26).rotation.x = Math.PI / 2
    ring(h, white, 0, 0, 0.089, 0.073, 0.012)
  }
  line(
    p,
    navy,
    [
      [-0.43, 0, 0],
      [-0.399, 0.18, -0.147],
      [0, 0.315, -0.36],
      [0.399, 0.18, -0.147],
      [0.43, 0, 0],
    ],
    0.04,
  )
  const ears = group(cap),
    goggles = group(cap)
  for (const s of [-1, 1]) {
    const ear = group(ears, s * 0.3, 0.257, 0.081)
    ear.rotation.z = -s * 0.37
    cyl(ear, red, 0, 0, 0, 0.29, 0.347, 0.183, 0.09, 4)
    cyl(ear, light, 0, 0.008, 0.055, 0.192, 0.25, 0.119, 0.06, 4)
    const lens = group(goggles, s * 0.146, 0.148, 0.374)
    lens.rotation.y = s * 0.34
    cyl(lens, navy, 0, 0, 0, 0.301, 0.104, 0.301, 1, 24).rotation.x = Math.PI / 2
    cyl(lens, aqua, 0, 0, 0.051, 0.23, 0.043, 0.23, 1, 24).rotation.x = Math.PI / 2
    box(lens, white, -0.016, 0.031, 0.077, 0.034, 0.132, 0.012).rotation.z = -0.61
    box(goggles, navy, 0.432 * s, 0.124, 0, 0.045, 0.089, 0.29, 0.02)
  }
  return { p, eyes, ears, goggles }
}
// Hip height at 5% intervals as contact shifts from feet to cap, backpack and feet.
const rollHeights = [
  0.665, 0.66, 0.62, 0.5, 0.48, 0.48, 0.64, 0.87, 1.08, 1.11, 1.05, 0.79, 0.5, 0.43, 0.38, 0.31,
  0.24, 0.28, 0.56, 0.7, 0.665,
]
function rollHeight(progress: number, runHeight: number) {
  const frame = progress * (rollHeights.length - 1)
  const i = Math.min(Math.floor(frame), rollHeights.length - 2)
  const from = i === 0 ? runHeight : rollHeights[i]
  const to = i === rollHeights.length - 2 ? runHeight : rollHeights[i + 1]
  return from + (to - from) * (frame - i)
}
export class Runner {
  root
  body
  shadow
  face
  skinIndex?: number
  private cap = new MeshLambertMaterial({ color: red })
  private jacket = new MeshLambertMaterial({ color: gold })
  outfit(cap: string, jacket: string) {
    this.cap.color.set(cap)
    this.jacket.color.set(jacket)
  }
  dispose() {
    this.cap.dispose()
    this.jacket.dispose()
  }
  limbs: { s: number; arm: Group; elbow: Group; leg: Group; knee: Group; foot: Group }[] = []
  constructor(scene: Scene) {
    this.root = group(scene)
    this.body = group(this.root)
    const b = this.body
    this.shadow = shadow(scene, 0, 0, 1.24, 0.8)
    ball(b, navy, 0, -0.053, 0, 0.465, 0.246, 0.358)
    cyl(b, gold, 0, 0.159, 0, 0.527, 0.422, 0.429, 0.884, 32)
    cyl(b, 0xf68109, 0, -0.023, 0, 0.503, 0.072, 0.428, 1, 32)
    ball(b, gold, 0, 0.334, 0, 0.51, 0.223, 0.43)
    const hood = ring(b, light, 0, 0.411, -0.033, 0.243, 0.104)
    hood.rotation.x = 1.36
    box(b, 0xef8513, 0, 0.064, 0.209, 0.31, 0.117, 0.042, 0.02)
    box(b, gold, 0, 0.077, 0.22, 0.257, 0.117, 0.043, 0.02)
    const pack = group(b, 0, 0.159, -0.24)
    box(pack, navy, 0, 0, 0, 0.49, 0.537, 0.251, 0.118)
    box(pack, blue, 0, 0.017, -0.031, 0.454, 0.487, 0.226, 0.101)
    box(pack, aqua, 0, -0.095, -0.136, 0.378, 0.186, 0.095, 0.041)
    box(pack, navy, 0, -0.064, -0.185, 0.301, 0.018, 0.009)
    box(pack, light, 0.105, -0.088, -0.197, 0.028, 0.064, 0.012)
    const pin = group(pack, 0, 0.105, -0.148)
    pin.rotation.y = Math.PI
    badge(pin, 0, 0, 0, 0.726)
    this.face = head(b)
    for (const s of [-1, 1]) {
      line(
        b,
        blue,
        [
          [s * 0.189, -0.011, 0],
          [s * 0.205, 0.212, 0.12],
          [s * 0.186, 0.38, 0.095],
          [s * 0.178, 0.344, -0.212],
        ],
        0.044,
      )
      line(
        b,
        white,
        [
          [s * 0.07, 0.343, 0.172],
          [s * 0.073, 0.28, 0.189],
          [s * 0.087, 0.197, 0.208],
        ],
        0.011,
      )
      ball(b, navy, s * 0.087, 0.19, 0.208, 0.032)
      const arm = group(b, 0.272 * s, 0.31, 0)
      ball(arm, gold, 0, -0.091, 0, 0.208, 0.344, 0.223)
      const elbow = group(arm, 0, -0.219, 0)
      ball(elbow, light, 0, -0.068, 0, 0.196, 0.293, 0.195)
      cyl(elbow, 0xf27a0b, 0, -0.176, 0, 0.182, 0.062)
      ball(elbow, skin, 0, -0.252, 0, 0.17, 0.198, 0.173)
      ball(elbow, skin, -s * 0.058, -0.239, 0.057, 0.086, 0.117, 0.086)
      const leg = group(b, s * 0.128, -0.06, 0)
      ball(leg, navy, 0, -0.112, 0, 0.225, 0.372, 0.226)
      const knee = group(leg, 0, -0.236, 0)
      ball(knee, 0x29315b, 0, -0.097, 0, 0.201, 0.339, 0.206)
      cyl(knee, white, 0, -0.222, 0, 0.17, 0.099)
      const foot = group(knee, 0, -0.27, 0.046)
      box(foot, dark, 0, -0.066, 0.01, 0.23, 0.077, 0.395, 0.035)
      box(foot, white, 0, -0.041, 0.014, 0.241, 0.077, 0.405, 0.037)
      box(foot, red, 0, 0.025, 0, 0.224, 0.16, 0.366, 0.075)
      box(foot, white, 0, 0.011, 0.147, 0.219, 0.1, 0.132, 0.044)
      box(foot, aqua, 0, 0.043, -0.173, 0.132, 0.067, 0.017, 0.007)
      for (let j = 0; j < 2; j++)
        box(foot, white, 0, 0.102 - j * 0.013, 0.038 + j * 0.048, 0.143, 0.022, 0.021, 0.01)
      this.limbs.push({ s, arm, elbow, leg, knee, foot })
    }
  }
  setSkin(index: number) {
    if (this.skinIndex === index) return
    this.skinIndex = index
    this.face.ears.visible = index === 1 || index === 3
    this.face.goggles.visible = index === 2 || index === 3
    const base = [
      gold,
      light,
      red,
      dark,
      navy,
      blue,
      aqua,
      0xf68109,
      0xef8513,
      0xf27a0b,
      0x800e27,
      0x29315b,
    ]
    const tones = [
      base,
      [
        0x00c4a4, 0x9cffca, 0x244388, 0x112456, 0x192448, 0x037684, 0xff794a, 0x049888, 0x008481,
        0x038878, 0x081e45, 0x244073,
      ],
      [
        0x853eff, 0xd193ff, 0xff488f, 0x932261, 0x26143f, 0xf84a9c, 0x17edff, 0x5221ad, 0x5221ad,
        0x5221ad, 0x75205a, 0x3e2064,
      ],
      [
        0x14224d, 0x68fff7, 0x6837de, 0x161235, 0x110e31, 0x352178, 0xffdb43, 0x342379, 0x342379,
        0x342379, 0x09dccc, 0x483d9b,
      ],
    ][index]
    this.body.traverse((m) => {
      if (!(m instanceof Mesh) || !(m.material instanceof MeshLambertMaterial)) return
      m.userData.original ??= m.material.color.getHex()
      const i = base.indexOf(m.userData.original)
      if (i >= 0)
        m.material =
          index === 0 && i === 0
            ? this.jacket
            : index === 0 && i === 2
              ? this.cap
              : fabric(tones[i])
    })
  }
  pose(player: Player, menu: boolean, t: number, phase: number, crash: number) {
    const { root, body: b, face } = this
    const air = !player.grounded
    const wave = Math.sin(phase),
      idle = Math.sin(t * 2.7),
      lean = player.target - player.x
    const fall = clamp(crash * 3, 0, 1)
    const progress = 1 - clamp(player.slide / C.slide, 0, 1)
    const blend = clamp(Math.min(progress, 1 - progress) / 0.18, 0, 1)
    const tuck = blend * blend * (3 - 2 * blend)
    const pose = (normal: number, curled: number) => normal + (curled - normal) * tuck
    const turn = progress * 2 * Math.PI
    const angle = turn - 0.7 * Math.sin(turn)
    root.position.set(player.x, 0.042 + player.y, 0)
    root.rotation.y = menu ? -0.29 : Math.PI - lean * 0.071
    this.shadow.position.x = player.x
    this.shadow.position.y = player.floor + 0.056
    this.shadow.scale.x = Math.max(0.45, 1.36 - (player.y - player.floor) * 0.22)
    const runHeight =
      0.665 +
      (menu ? 0.016 * idle : air ? 0 : 0.066 * wave * wave) -
      0.35 * fall -
      0.11 * player.landing
    b.position.set(
      0,
      player.slide > 0 ? rollHeight(progress, runHeight) : runHeight,
      -tuck * (0.34 * Math.sin(angle) + 0.1 * Math.cos(angle)),
    )
    b.rotation.set(
      menu
        ? 0.015
        : (player.slide > 0 ? angle : 0) + pose(0.17 - player.vy * 0.023 - fall * 1.25, 0),
      menu ? 0.07 : pose(0.105 * wave, 0),
      menu ? 0.044 : pose(lean * 0.103 + fall * 0.55, 0.08 * Math.sin(turn)),
    )
    face.p.position.set(0, pose(0.69, 0.535), 0.225 * tuck)
    face.p.rotation.set(
      menu ? -0.086 + 0.025 * idle : pose(-0.104, 1.02),
      menu ? 0.3 + 0.072 * idle : 0,
      menu ? -0.08 : -lean * 0.08,
    )
    for (const e of face.eyes) e.scale.y = t % 3.74 < 0.115 ? 0.09 : 1
    for (const { s, arm, elbow, leg, knee, foot } of this.limbs) {
      const stride = s * wave
      const thigh = fall
        ? -1.63
        : air
          ? (s === 1 ? -1.21 : -0.28) + player.vy * 0.027
          : -0.33 - 0.91 * stride
      const kneeBend = air ? 1.09 : 0.27 + 0.98 * Math.max(0, -s * Math.cos(phase))
      leg.rotation.x = menu ? s * 0.146 : pose(thigh, -2.14)
      leg.rotation.z = s * (menu ? 0.13 : pose(0.056, 0.25))
      knee.rotation.x = menu ? 0.07 : pose(kneeBend, 2.38)
      foot.rotation.x = menu ? -s * 0.146 - 0.07 : pose(air ? -0.22 : -kneeBend * 0.48, 0.25)
      arm.rotation.x = menu
        ? s > 0
          ? -0.3 + 0.1 * idle
          : 0.47
        : pose(air ? s * 0.93 : stride * 0.94 + 0.25, -0.85)
      arm.rotation.z =
        s * (menu ? (s < 0 ? 0.78 : 0.22) : pose(air ? 0.69 : fall ? 1.2 : 0.17, 0.42))
      elbow.rotation.x = menu ? (s < 0 ? -1.16 : -0.31) : pose(-1.19, -0.98)
      elbow.rotation.z = menu && s < 0 ? 1.11 : 0
    }
  }
}
