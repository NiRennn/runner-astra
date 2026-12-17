import type { Game } from '../game'
import type { Player } from '../physics/player'
import type { Hazard } from '../types'
import * as T from 'three'
import { Camera } from './camera'
import { Runner } from './runner'
import { Bend } from './bend'
import { SpeedLines } from './speed'
import { placeAt, scenery, riverbank, type Place } from './districts'
import { scenic } from '../settings'
import { city } from './city'
import { model, coins, disposeModels } from './models'
import { shadow, disposeParts, ball } from './parts'
import { C, shapes, rampLength, car } from '../config'
import { Branding } from './branding'
import type { BrandConfig } from '../../brands/schema'
const dummy = new T.Object3D()
// Cover the distant skyline with the same colour as fully fogged geometry.
function horizon() {
  const geo = new T.PlaneGeometry(600, 80, 1, 4)
  const pos = geo.getAttribute('position')
  const colors = []
  for (let i = 0; i < pos.count; i++) {
    const opacity = 1 - T.MathUtils.smoothstep(pos.getY(i), 0, 40)
    colors.push(1, 1, 1, opacity)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  return new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      color: 0xfff4dd,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
  )
}
export class World {
  private haze = horizon()
  private fog = new T.Fog(0xfff4dd, 12, 72)
  renderer
  debug
  reduced
  scene
  camera
  idle
  sun
  runner
  pool
  city
  tokens
  fx
  bubble
  boxGeo
  outline
  high = true
  foot = 0
  lastPlayer?: Player
  private road = false
  private landscape = scenic
  private bend = new Bend()
  private lines = new SpeedLines()
  private unlock = -1
  private beacon = new T.MeshBasicMaterial({ color: 0xffe946 })
  private beaconShape = new T.SphereGeometry(0.098, 8, 6)
  celebrate() {
    this.unlock = 0
  }
  private branding: Branding
  private sky = new T.HemisphereLight(0xfffaff, 0xffd9ec, 1.77)
  configure(brand: BrandConfig) {
    this.road = brand.route === 'road'
    this.landscape = brand.landscape
    for (const segment of this.city) {
      segment.getObjectByName('road')!.visible = this.road
      segment.getObjectByName('rail')!.visible = !this.road
    }
    const night = brand.environment === 'night'
    this.sky.color.setHex(night ? 0x9f96ff : 0xfffaff)
    this.sky.groundColor.setHex(night ? 0xd176a1 : 0xffd9ec)
    this.sky.intensity = night ? 1.6 : 1.77
    this.sun.color.setHex(night ? 0xffbc92 : 0xfff2d5)
    this.sun.intensity = night ? 1.85 : 2.04
    this.fog.color.set(brand.theme.fog)
    this.haze.material.color.copy(this.fog.color)
    this.runner.outfit(brand.theme.cap, brand.theme.hoodie)
    this.branding.configure(brand)
    this.branding.bindMaterials((m) => this.bend.bind(m))
    this.bend.attach(this.tokens)
  }
  constructor(canvas: HTMLCanvasElement, debug: boolean, redraw: () => void) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
    this.debug = debug
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    this.scene = new T.Scene()
    this.camera = new Camera()
    this.idle = 1
    const sky = this.sky
    const sun = new T.DirectionalLight(0xfff2d5, 2.04)
    this.scene.add(sky, sun)
    sun.castShadow = true
    Object.assign(sun.shadow.camera, {
      left: -12,
      right: 12,
      top: 11,
      bottom: -11,
      near: 0.1,
      far: 44,
    })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.mapSize.set(1536, 1536)
    sun.shadow.normalBias = 0.023
    sun.shadow.bias = -0.00032
    sun.position.set(-11, 21, 5)
    sun.target.position.z = -4
    this.scene.add(sun.target)
    this.sun = sun
    this.renderer.shadowMap.type = T.PCFShadowMap
    this.scene.fog = this.fog
    this.scene.add(this.haze)
    this.runner = new Runner(this.scene)
    this.runner.body.traverse((o) => {
      o.castShadow = true
    })
    this.pool = new Map<string, { n: number; list: T.Mesh<T.BufferGeometry, T.Material>[] }>()
    this.city = new Array<T.Group>()
    const tiles = [city(0), city(1), city(2)]
    for (let i = 0; i < 7; i++) {
      const segment = i < 3 ? tiles[i] : tiles[i % 3].clone()
      this.scene.add(segment)
      this.city.push(segment)
    }
    for (const name of ['bridge', 'tunnel', 'metro', 'port', 'alpine', 'canyon'] as const) {
      const section = scenery(name)
      this.city.forEach((tile, i) => tile.add(i === 0 ? section : section.clone()))
    }
    const bank = riverbank()
    this.city.forEach((tile, i) => tile.add(i === 0 ? bank : bank.clone()))
    this.scene.add(this.lines.mesh)
    this.tokens = coins(128)
    this.tokens.frustumCulled = false
    this.scene.add(this.tokens)
    this.branding = new Branding(this.tokens, redraw)
    this.branding.pack(this.runner.body)
    this.city.forEach((segment, i) => {
      this.branding.city(segment, i)
      this.bend.attach(segment)
    })
    this.fx = new Array<T.Mesh & { vx: number; vy: number; vz: number; life: number }>()
    for (let i = 0; i < 48; i++) {
      const m = ball(
        this.scene,
        [0xffd200, 0xfff9cd, 0xffad00, 0x0dfce9][i % 4],
        0,
        0,
        0,
        1,
        1,
        1,
        6,
      )
      m.visible = false
      this.fx.push(Object.assign(m, { vx: 0, vy: 0, vz: 0, life: 0 }))
    }
    this.bubble = new T.Mesh(
      new T.SphereGeometry(1, 24, 16),
      new T.MeshBasicMaterial({
        color: 0x13efff,
        transparent: true,
        opacity: 0.23,
        depthWrite: false,
      }),
    )
    this.scene.add(this.bubble)
    this.boxGeo = new T.BoxGeometry()
    this.outline = new T.MeshBasicMaterial({
      wireframe: true,
      color: 0x00ff66,
      depthTest: false,
      transparent: true,
    })
    this.resize(true)
  }
  resize(high: boolean) {
    this.high = high
    this.renderer.shadowMap.enabled = high
    const { clientWidth: w, clientHeight: h } = this.renderer.domElement
    this.camera.resize(w, h)
    this.renderer.setPixelRatio(
      Math.min(devicePixelRatio, high ? 1.65 : 1, Math.sqrt((high ? 2600000 : 890000) / (w * h))),
    )
    this.renderer.setSize(w, h, false)
  }
  take(kind: string) {
    if (!this.pool.has(kind)) this.pool.set(kind, { n: 0, list: [] })
    const bin = this.pool.get(kind)!
    let m = bin.list[bin.n++]
    if (!m) {
      m =
        kind === 'shadow'
          ? shadow(this.scene, 0, 0, 1, 1)
          : kind === 'outline'
            ? new T.Mesh(this.boxGeo, this.outline)
            : model(kind)
      if (['solar', 'express', 'train', 'truck'].includes(kind)) {
        this.branding.train(m, kind === 'truck')
        for (const s of [-1, 1]) {
          const lamp = new T.Mesh(this.beaconShape, this.beacon)
          lamp.name = 'beacon'
          lamp.position.set(s * 0.74, 3.396, kind === 'truck' ? 7.92 : 8.06)
          m.add(lamp)
        }
      }
      this.bend.attach(m)
      if (kind === 'outline') m.renderOrder = 10
      this.scene.add(m)
      bin.list.push(m)
    }
    m.visible = true
    return m
  }
  burst(kind: string, x: number, y: number) {
    if (this.reduced || (!this.high && kind === 'step')) return
    let n = kind === 'step' ? 2 : kind === 'coin' ? 6 : 17
    for (const m of this.fx) {
      if (m.visible) continue
      m.visible = true
      m.position.set(x, y, 0)
      m.vx = (Math.random() - 0.5) * 4
      m.vy = Math.random() * 2.9
      m.vz = Math.random() * 2.2
      m.life = kind === 'step' ? 0.129 : 0.338
      if (!--n) break
    }
  }
  // A passed object stays in the scene. Only fade the meshes crossing
  // the camera's line of sight to the runner.
  visibility(
    m: T.Mesh<T.BufferGeometry, T.Material>,
    x: number,
    z: number,
    width: number,
    length: number,
    top: number,
    p: Player | undefined,
  ) {
    const cam = this.camera.position
    let alpha = 1
    if (p && z + length / 2 > 0 && p.y < top) {
      const start = Math.max(0, (z - length / 2) / cam.z)
      const end = Math.min(0.99, (z + length / 2) / cam.z)
      if (start <= end) {
        const dx = cam.x - p.x
        const t = Math.max(start, Math.min(end, dx ? (x - p.x) / dx : start))
        const dist = Math.abs(p.x + dx * t - x)
        const height = p.y + 0.33 + (cam.y - p.y - 0.33) * start
        const across = T.MathUtils.smoothstep(dist, width / 2 - 0.14, width / 2 + 0.63)
        const vertical = T.MathUtils.smoothstep(height, top - 0.24, top + 0.5)
        const passed = T.MathUtils.smoothstep(z + length / 2, 0, 1.34)
        alpha = 1 - 0.91 * passed * (1 - across) * (1 - vertical)
      }
    }
    if (alpha < 1) {
      if (!m.userData.fade) {
        m.userData.opaque = m.material
        m.userData.fade = m.material.clone()
        this.bend.bind(m.userData.fade)
        m.userData.fade.transparent = true
        m.userData.fade.depthWrite = false
      }
      m.material = m.userData.fade
      m.material.opacity = alpha
    } else if (m.userData.opaque) m.material = m.userData.opaque
  }
  obstacle(kind: Hazard | 'solar' | 'express', x: number, z: number, p?: Player, moving = false) {
    const vehicle = kind === 'train' || kind === 'express' || kind === 'solar'
    const m = this.take(this.road && vehicle ? 'truck' : kind)
    m.castShadow = true
    m.receiveShadow = true
    m.position.set(x, 0, z)
    const s = kind === 'solar' || kind === 'express' ? shapes.train : shapes[kind]
    this.visibility(m, x, z, s.width, s.length, s.top, p)
    for (const panel of m.children)
      panel.visible = m.material.opacity > 0.98 && (panel.name !== 'beacon' || moving)
    if (this.high) {
      const sh = this.take('shadow')
      sh.position.set(x, 0.054, z)
      sh.scale.set(s.width * 1.52, s.length * 1.55 + 0.87, 1)
    }
    if (this.debug) this.collider(x, (s.bottom + s.top) / 2, z, s.width, s.top - s.bottom, s.length)
  }
  collider(x: number, y: number, z: number, w: number, h: number, d: number) {
    const m = this.take('outline')
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
  }
  coin(x: number, y: number, z: number, t: number) {
    dummy.position.set(x, y, z)
    dummy.rotation.y = this.branding.flatCoin
      ? 0.35 * Math.sin(t * 3 + z * 0.12)
      : t * 2.83 + z * 0.058
    dummy.updateMatrix()
    this.tokens.setMatrixAt(this.tokens.count++, dummy.matrix)
  }
  draw(g: Game, elapsed: number) {
    const menu = g.state === 'MENU',
      p = g.player,
      paused = g.state === 'PAUSED',
      dt = paused ? 0 : elapsed
    this.idle += dt
    const t = menu ? this.idle : g.time
    if (this.lastPlayer !== p) {
      this.lastPlayer = p
      this.camera.reset()
      this.branding.shuffle()
      this.unlock = -1
      this.foot = 0
      for (const m of this.fx) m.visible = false
    }
    this.camera.follow(
      p,
      menu,
      g.speed,
      dt,
      Math.max(0, 1 - g.crash * 3) * Math.sin(g.crash * 33),
      this.reduced,
    )
    const effects = !menu && !this.reduced
    this.bend.update(
      g.distance,
      menu || !this.landscape.curves
        ? 0
        : (this.reduced ? 0.6 : 1) * T.MathUtils.smoothstep(g.distance, 0, 22),
    )
    this.lines.update(
      g.time,
      effects && this.landscape.streaks ? T.MathUtils.smoothstep(g.speed, 13, 26) : 0,
    )
    this.beacon.color.setHex(this.reduced || Math.sin(g.time * 11) > 0 ? 0xffed81 : 0xff5d11)
    this.runner.pose(p, menu, t, g.phase, g.crash)
    if (this.unlock >= 0 && menu) {
      this.unlock += dt
      const u = Math.min(1, this.unlock / 1.05)
      if (!this.reduced) {
        this.runner.root.rotation.y += T.MathUtils.smoothstep(u, 0, 1) * 2 * Math.PI
        this.runner.root.position.y += Math.sin(u * Math.PI) * 0.34
      }
      if (u === 1) this.unlock = -1
    }
    for (let i = 0; i < this.city.length; i++) {
      const seg = this.city[i]
      seg.position.z = ((g.distance - i * 24 + 168 - 32) % 168) - 168 + 32
      seg.visible =
        seg.position.z > (this.high ? -103 : -68) && seg.position.z < this.camera.position.z + 13
      if (!seg.visible) continue
      const chunk = Math.round((g.distance - seg.position.z) / 24)
      const place: Place = menu ? this.landscape.first : placeAt(this.landscape, chunk)
      const open = place !== 'bridge' && place !== 'tunnel'
      for (const group of seg.children) {
        if (group.name === 'rail' || group.name === 'road') continue
        group.visible =
          group.name === place ||
          (open && group.name === 'banner') ||
          (group.name === 'riverbank' &&
            !menu &&
            open &&
            placeAt(this.landscape, chunk - 1) === 'bridge')
      }
      this.branding.assign(i, chunk, open)
    }
    // Fade out before the nearest edge of a newly visible tile or train ramp.
    const distance = this.high ? 66 : 46
    this.fog.near = this.camera.position.z + 5
    this.fog.far = this.camera.position.z + distance
    this.haze.position.set(0, 12, -distance - 5)
    for (const bin of this.pool.values()) bin.n = 0
    this.tokens.count = 0
    if (menu) {
      const back = Math.max(0, 3.8 / this.camera.aspect - 5) + (this.road ? 1.15 : 0)
      this.obstacle('train', -C.lane, -11.25 - back)
      this.obstacle('express', C.lane, -13.7 - back)
      for (let i = 0; i < 10; i++) this.coin(0, 0.76, -2 - i * 1.67, t)
    } else {
      for (const o of g.objects) {
        const z = g.distance - o.d
        if (o.hit || z < -96) continue
        if (o.obstacle) {
          const train = o.x > 0 ? 'express' : o.x < 0 ? 'train' : 'solar'
          this.obstacle(o.kind === 'train' ? train : o.kind, o.x, z, p, o.meet !== undefined)
          if (o.ramp) {
            const ramp = this.take('ramp')
            const center = z + (car + rampLength) / 2
            ramp.receiveShadow = ramp.castShadow = true
            ramp.position.set(o.x, 0, center)
          }
        } else if (o.kind === 'coin') this.coin(o.x, o.y, z, t)
        else {
          const m = this.take(o.kind)
          m.position.set(o.x, o.y + 0.095 * Math.sin(5 * t), z)
          m.rotation.set(0, 0.39 * Math.sin(4 * t), 0.15 * Math.sin(3 * t))
        }
      }
      if (this.debug) {
        const h = p.slide ? C.crouch : C.height
        this.collider(p.x, p.y + h / 2, 0, 2 * C.halfWidth, h, 2 * C.halfDepth)
      }
    }
    for (const bin of this.pool.values())
      for (let j = bin.n; j < bin.list.length; j++) bin.list[j].visible = false
    this.tokens.instanceMatrix.needsUpdate = true
    this.bubble.visible = g.shield || g.immune > 0
    this.bubble.position.set(p.x, p.y + (p.slide ? 0.51 : 1), 0)
    this.bubble.scale.set(0.84, p.slide ? 0.66 : 1.09, 0.86)
    if (
      g.state === 'RUNNING' &&
      !p.slide &&
      p.grounded &&
      Math.floor(g.phase / Math.PI) !== this.foot
    ) {
      this.burst('step', p.x, p.y + 0.14)
      this.foot = Math.floor(g.phase / Math.PI)
    }
    for (const m of this.fx)
      if (m.visible) {
        m.life -= dt
        if (m.life <= 0 || menu || g.time < dt) {
          m.visible = false
          continue
        }
        m.position.x += m.vx * dt
        m.position.z += m.vz * dt
        m.position.y += m.vy * dt
        m.vy -= dt * 7
        m.scale.setScalar(m.life * 0.24)
      }
    this.renderer.render(this.scene, this.camera)
  }
  dispose() {
    this.scene.traverse((m) => {
      m.userData.fade?.dispose()
      if (m instanceof T.InstancedMesh) m.dispose()
    })
    this.bend.dispose()
    this.lines.dispose()
    this.beacon.dispose()
    this.beaconShape.dispose()
    this.branding.dispose()
    this.runner.dispose()
    this.haze.geometry.dispose()
    this.haze.material.dispose()
    this.bubble.geometry.dispose()
    this.bubble.material.dispose()
    this.boxGeo.dispose()
    this.outline.dispose()
    this.sun.shadow.dispose()
    disposeParts()
    disposeModels()
    this.renderer.dispose()
  }
}
