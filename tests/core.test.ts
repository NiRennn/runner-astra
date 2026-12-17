import { parseBrand } from '../src/brands/schema'
import { base } from '../src/brands/default/config'
import { cinema } from '../src/brands/kinopoisk/config'
import { shop } from '../src/brands/pyaterochka/config'
import { fruit, ticketGoal, boostSeconds, basketPoints } from '../src/mechanics/missions'
import type { Emit, Obstacle, Hazard, Token } from '../src/engine/types'
import { useGameStore } from '../src/store'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Track, patterns, layout, validPair, exit } from '../src/engine/generation/track.ts'
import { Autoplay } from './autoplay'
import { presets, regular, scenic } from '../src/engine/settings'
import { placeAt } from '../src/engine/rendering/districts'
import { elevated, roofStart, roofEnd } from '../src/engine/generation/roofs.ts'
import { fixedSteps } from '../src/engine/loop.ts'
import { Game } from '../src/engine/game.ts'
import {
  C,
  points,
  jumpTime,
  shapes,
  roof,
  rampLength,
  car,
  roofGap,
} from '../src/engine/config.ts'
import { Player, collides } from '../src/engine/physics/player.ts'
import { read, record } from '../src/store/storage.ts'
const tick = (g: Game, n: number) => {
  for (let i = 0; i < n; i++) g.step(C.dt)
}
function run(emit?: Emit) {
  const g = new Game(emit)
  g.start(42)
  return g
}
test('детерминированные ряды, бонусы и монеты', () => {
  const sequence = (seed: number) => {
    const t = new Track(seed)
    return Array.from({ length: 65 }, () => t.next())
  }
  assert.deepEqual(sequence(375), sequence(375))
  assert.notDeepEqual(sequence(375), sequence(376))
})
test('все разрешенные стыки, 300 seed на каждой скорости', () => {
  for (const speed of [C.start, 20, C.max]) {
    for (const a of patterns)
      for (const b of patterns) {
        const rows = layout(a, undefined, 1, speed)
        if (a.min > speed) {
          assert.equal(rows, null)
          continue
        }
        assert.ok(rows)
        const prev = rows.at(-1)!,
          next = layout(b, prev, 1, speed)
        if (speed < b.min) {
          assert.equal(next, null)
          continue
        }
        assert.ok(next)
        assert.ok(validPair(prev, next[0], speed))
        assert.equal(b.length(prev, 1, speed), next.at(-1)!.d - prev.d)
      }
    for (let seed = 0; seed < 300; seed++) {
      const t = new Track(Math.imul(seed, 2654435761), false, speed)
      let prev = t.last
      for (let k = 0; k < 50; k++) {
        const { rows, objects } = t.next()
        if (k === 0)
          for (const o of objects)
            if (o.obstacle) assert.ok(o.d - shapes[o.kind].length / 2 > C.safe * speed)
        for (const b of rows) {
          assert.ok(validPair(prev, b, speed))
          prev = b
        }
        for (const coin of objects)
          if (!coin.obstacle) {
            for (const o of objects)
              if (
                o.obstacle &&
                o.x === coin.x &&
                Math.abs(o.d - coin.d) < shapes[o.kind].length / 2
              ) {
                const shape = shapes[o.kind]
                assert.ok(coin.y > shape.top || coin.y < shape.bottom)
              }
          }
      }
    }
  }
})
test('невозможные переходы отклонены', () => {
  const a = { cells: '.tt', lane: -1, d: 20 }
  for (const b of [
    { cells: 'www', lane: 1, d: 110 },
    { cells: 'rtt', lane: -1, route: [-1, 1], gap: 5, d: 110 },
    { cells: 'trt', lane: 0, route: [0, 1], gap: 15, d: 110 },
    { cells: 'tt.', lane: 1, d: 57 },
    { cells: '..t', lane: 1, d: 240 },
    { cells: '...', lane: 0, d: 24 },
  ]) {
    assert.equal(validPair(a, b, C.max), false)
  }
  assert.ok(!validPair({ cells: 'jjj', lane: 0, d: 20 }, { cells: 'sss', lane: 0, d: 46 }, C.max))
})
test('крыши и перелёты занимают около половины пути при каждой скорости', () => {
  for (const speed of [C.start, 20, C.max]) {
    let sum = 0,
      trains = 0,
      all = 0
    for (let seed = 1; seed <= 50; seed++) {
      const t = new Track(Math.imul(seed, 2654435761), false, speed)
      let length = 0
      while (exit(t.last) < 5000) {
        const { rows, objects } = t.next()
        trains += objects.filter((o) => o.kind === 'train').length
        for (const row of rows) if (elevated(row)) length += roofEnd(row) - roofStart(row)
      }
      const ratio = length / exit(t.last)
      assert.ok(ratio > 0.45 && ratio < 0.55, seed + ' ' + ratio)
      sum += length
      all += exit(t.last)
    }
    console.log({ speed, roofPercent: (100 * sum) / all, wagonsPerKm: (trains * 1000) / all })
  }
})
test('контрольный маршрут средствами игрока, без бонусов, 100 км и 100 перезапусков', () => {
  const g = run()
  const bot = new Autoplay()
  let max = 0,
    tail
  g.collect = () => {}
  for (let i = 0; i < 100; i++) {
    g.pause()
    g.start(i)
  }
  for (let i = 0; i < 500000 && g.distance < 100000; i++) {
    bot.tick(g)
    max = Math.max(max, g.objects.length)
    if (i === 300000) tail = g.pool.length + g.objects.length
  }
  assert.ok(g.distance >= 100000)
  assert.ok(max < 180)
  assert.equal(tail, g.pool.length + g.objects.length)
  const { roofTicks, jumps, turns } = bot
  const ratio = (roofTicks * C.dt) / g.time
  assert.ok(ratio > 0.48 && ratio < 0.52)
  assert.ok(jumps > 600 && turns > 300)
  console.log({ max, poolAndActive: tail, roofPercent: ratio * 100, jumps, turns })
})
test('рампа, прыжок через разрыв и спуск с крыши на всех скоростях', () => {
  const front = rampLength,
    edge = front + car * 2
  const cars: Obstacle[] = [front, front + car, edge + roofGap].map((start, i) => ({
    kind: 'train',
    obstacle: true,
    x: 0,
    d: start + car / 2,
    ramp: i === 0,
  }))
  for (const speed of [C.start, 20, C.max]) {
    for (const jump of [false, true]) {
      const p = new Player(() => {})
      let tookOff = false,
        hit = false,
        landed = false
      for (let d = -1; d < edge + roofGap + car + speed; d += speed * C.dt) {
        if (jump && !tookOff && d > edge + roofGap / 2 - (speed * jumpTime) / 2) {
          assert.equal(p.y, roof)
          p.action('jump', cars, d)
          tookOff = true
        }
        p.update(C.dt, cars, d)
        if (d > front && d < front + car) assert.equal(p.y, roof)
        if (cars.some((o) => collides(p, o, d))) {
          hit = true
          break
        }
        if (d > edge + roofGap && p.grounded && p.y === roof) landed = true
      }
      assert.equal(hit, !jump)
      assert.equal(landed, jump)
      if (jump) assert.equal(p.y, 0)
    }
  }
})
test('перепрыгивание на соседнюю крышу, сход в свободную полосу', () => {
  const cars = [0, C.lane].map<Obstacle>((x) => ({ obstacle: true, kind: 'train', x, d: 8 }))
  const p = new Player(() => {})
  p.floor = p.y = roof
  p.action('jump', cars, 0)
  p.action('right', cars, 0)
  for (let i = 0; i < 110; i++) p.update(C.dt, cars, i / 10)
  assert.equal(p.x, C.lane)
  assert.equal(p.y, roof)
  assert.ok(p.grounded)
  p.action('left', cars, 11)
  p.action('left', cars, 11)
  for (let i = 0; i < 115; i++) p.update(C.dt, cars, 11 + i / 10)
  assert.equal(p.x, -C.lane)
  assert.equal(p.y, 0)
})
test('пройденные препятствия и пропущенные монеты сохраняются позади камеры', () => {
  const g = run()
  g.objects = [
    { kind: 'wall', x: C.lane, obstacle: true, d: 1 },
    { kind: 'coin', x: C.lane, y: 0.84, d: 1 },
  ]
  tick(g, 160)
  assert.equal(g.objects.length, 2)
  tick(g, 130)
  assert.equal(g.objects.length, 0)
  assert.equal(g.coins, 0)
})
test('старое сохранение, допустимый и повреждённый номер скина', () => {
  const skin = (v: unknown) => read({ getItem: () => JSON.stringify({ version: 1, skin: v }) }).skin
  assert.equal(skin(undefined), 0)
  assert.equal(skin(2), 0)
  assert.equal(skin(3), 0)
})
test('быстрые противоположные команды в пределах одного шага', () => {
  const g = run()
  g.action('jump')
  g.action('down')
  tick(g, 1)
  assert.equal(g.player.y, 0)
  assert.ok(g.player.slide > 0)
  assert.ok(!g.player.dive)
  g.action('jump')
  tick(g, 1)
  assert.ok(g.player.y > 0)
  assert.equal(g.player.slide, 0)
})
test('вводный участок сохраняет порядок действий без экранных подсказок', () => {
  const events: string[] = [],
    g = run((k) => events.push(k))
  assert.equal('hint' in g, false)
  for (const action of ['left', 'jump', 'down'] as const) {
    const row = g.rows[0]
    while (g.distance < row.d - 0.42 * g.speed && g.state === 'RUNNING') g.step(C.dt)
    g.action(action)
    while (g.rows[0] === row && g.state === 'RUNNING') g.step(C.dt)
  }
  assert.equal(g.state, 'RUNNING')
  assert.ok(events.includes('trained'))
})
test('коллизии по фактической позиции и высоте', () => {
  const p = new Player(() => {})
  for (const kind of Object.keys(shapes) as Hazard[]) {
    const o: Obstacle = { obstacle: true, kind, x: 0, d: 4 }
    p.y = p.slide = 0
    assert.ok(collides(p, o, 4))
    p.y = 2
    assert.equal(collides(p, o, 4), kind !== 'low')
    p.y = 0
    p.slide = 0.2
    assert.equal(collides(p, o, 4), kind !== 'arch')
  }
  p.action('right', [], 0)
  assert.ok(collides(p, { obstacle: true, kind: 'wall', d: 0, x: 0 }, 0))
  for (let i = 0; i < 20; i++) p.update(C.dt, [], 0)
  assert.ok(!collides(p, { obstacle: true, kind: 'wall', d: 0, x: 0 }, 0))
})
test('запрет двойного прыжка, буфер, ускоренное падение, перекладина', () => {
  const g = run(),
    p = g.player
  g.action('jump')
  tick(g, 12)
  const vy = p.vy
  g.action('jump')
  assert.equal(p.vy, vy)
  tick(g, 91)
  g.action('jump')
  tick(g, 7)
  assert.ok(p.vy > 8)
  g.action('down')
  tick(g, 3)
  assert.ok(p.slide)
  const arch: Obstacle[] = [{ obstacle: true, kind: 'arch', x: 0, d: 5 }]
  p.slide = 0.001
  p.update(0.02, arch, 5)
  p.action('jump', arch, 5)
  assert.ok(p.slide)
  assert.equal(p.vy, 0)
  p.update(0.02, arch, 6)
  assert.ok(p.vy > 0)
})
test('очки, обновление бонусов, заморозка и истечение', () => {
  const g = run()
  g.collect({ x: 0, d: 0, y: 0.84, kind: 'coin' })
  assert.equal(g.score, C.coin)
  g.collect({ x: 0, d: 0, y: 0.84, kind: 'double' })
  g.collect({ x: 0, d: 0, y: 0.84, kind: 'coin' })
  assert.equal(g.score, 3 * C.coin)
  assert.equal(g.coins, 2)
  assert.equal(points(8, 3, true), 2 * (8 * C.meter + 3 * C.coin))
  g.collect({ x: 0, d: 0, y: 0.84, kind: 'magnet' })
  tick(g, 15)
  assert.ok(g.magnet < C.magnet)
  assert.ok(g.double < C.double)
  for (const kind of ['magnet', 'double'] as const) g.collect({ x: 0, d: 0, y: 0.84, kind })
  g.pause()
  const was = JSON.stringify(g)
  tick(g, 500)
  assert.equal(JSON.stringify(g), was)
  g.resume()
  g.objects = []
  g.fill = () => {}
  tick(g, 961)
  assert.equal(g.magnet, 0)
  assert.ok(g.double > 1.9)
  tick(g, 240)
  assert.equal(g.double, 0)
})
test('магнит притягивает монеты постепенно и учитывает поезд', () => {
  const g = run()
  g.magnet = 5
  const o: Token = { kind: 'coin', x: 2.5, y: 0.8, d: 4 }
  g.objects = [{ kind: 'train', obstacle: true, x: 2.5, d: 7 }, o]
  g.step(C.dt)
  assert.equal(o.x, 2.5)
  g.objects.shift()
  g.step(C.dt)
  assert.ok(o.x > 0 && o.x < 2.5)
  tick(g, 60)
  assert.equal(g.coins, 1)
})
test('щит один раз, пройденный поезд, единственный результат', () => {
  const events: string[] = [],
    g = run((k) => events.push(k))
  const train: Obstacle = { kind: 'train', d: 8, obstacle: true, x: 0 }
  g.objects = [train]
  g.collect({ x: 0, d: 0, y: 0.84, kind: 'shield' })
  g.collect({ x: 0, d: 0, y: 0.84, kind: 'shield' })
  g.coins = 12
  tick(g, 152)
  assert.equal(g.shield, false)
  assert.ok(train.hit)
  assert.equal(g.state, 'RUNNING')
  g.objects.push({ kind: 'wall', d: g.distance, x: 0, obstacle: true })
  tick(g, 2)
  g.finish('low')
  assert.equal(g.reason, 'wall')
  assert.deepEqual(events.slice(-2), ['break', 'crash'])
  const save = read()
  record(save, g)
  record(save, g)
  assert.equal(save.coins, 12)
  g.start(42)
  const fresh = run()
  assert.deepEqual(JSON.parse(JSON.stringify(g)), JSON.parse(JSON.stringify(fresh)))
})
test('версия и повреждение localStorage', () => {
  const stub = (v: string) => ({
    getItem() {
      return v
    },
  })
  for (const v of [
    '{',
    'null',
    'false',
    '{"version":2,"best":99}',
    '{"version":1,"coins":-2,"best":"a","sound":4}',
  ])
    assert.deepEqual(read(stub(v)), read())
  assert.equal(read(stub('{"version":1,"coins":67}')).coins, 67)
  assert.deepEqual(
    read({
      getItem() {
        throw Error()
      },
    }),
    read(),
  )
})
test('подшаги на 15, 30, 60 и 144 Гц дают одинаковые результаты', () => {
  function sample(fps: number) {
    const g = run()
    g.action('jump')
    g.double = 10
    let peak = 0
    const advance = fixedSteps((dt) => {
      g.step(dt)
      peak = Math.max(peak, g.player.y)
    })
    for (let i = 1; i <= fps * 3; i++) advance(1 / fps)
    return [peak, g.distance, g.score, g.double, g.speed]
  }
  for (const fps of [15, 30, 144]) assert.deepEqual(sample(fps), sample(60))
})
test('Zustand хранит настройки, пропускает повторы HUD и фиксирует результат один раз', () => {
  const g = run()
  const { getState, setState, getInitialState } = useGameStore
  const { preferences, publish, finish } = getState()
  const save = getState().save
  try {
    preferences({ sound: false })
    assert.equal(getState().save.skin, 0)
    assert.equal(getState().save.sound, false)
    assert.notEqual(getState().save, save)
    g.coins = 4
    publish(g)
    const snapshot = getState().stats
    assert.equal(snapshot.coins, 4)
    publish(g)
    assert.equal(getState().stats, snapshot)
    g.finish('wall')
    finish(g)
    finish(g)
    assert.equal(getState().screen, 'GAME_OVER')
    assert.equal(getState().save.coins, save.coins + 4)
    assert.equal(getState().stats.reason, 'wall')
  } finally {
    setState(getInitialState(), true)
  }
})
test('Покупка, сбор восьми фрагментов и открытие секретного скина', () => {
  const { getState, setState, getInitialState } = useGameStore
  const { browse, buy, move, piece } = getState()
  try {
    browse(1)
    buy()
    assert.equal(getState().save.skin, 0)
    setState({ save: { ...getState().save, coins: 1500 } })
    buy()
    buy()
    assert.equal(getState().save.coins, 1000)
    browse(2)
    buy()
    assert.equal(getState().save.coins, 0)
    browse(3)
    move(3)
    const g = new Game((key) => {
      if (key === 'piece') piece()
    })
    for (let i = 0; i < 8; i++) {
      g.menu()
      g.start(11, true, 8 - i)
      const token = g.objects.find((o) => o.kind === 'piece')
      assert.ok(token && !token.obstacle)
      token.x = 0
      token.y = 0.8
      token.d = 0
      g.step(C.dt)
      assert.equal(getState().save.pieces, i + 1)
    }
    assert.equal(getState().save.skin, 2)
    move(5)
    for (const i of [3, 0, 1, 4, 5, 8]) move(i)
    const saved = getState().save
    assert.equal(saved.skin, 3)
    assert.deepEqual(read({ getItem: () => JSON.stringify(saved) }), saved)
  } finally {
    setState(getInitialState(), true)
  }
})
test('Три проекта проходят валидацию, ссылки и некорректные поля отклоняются', () => {
  for (const b of [base, cinema, shop])
    assert.deepEqual(parseBrand(JSON.parse(JSON.stringify(b))), b)
  for (const logo of ['https://example.org/a.png', '/../client.svg', 'data:text/html;base64,QQ=='])
    assert.throws(() => parseBrand({ ...base, assets: { ...base.assets, logo } }))
  assert.throws(() => parseBrand({ ...base, id: '../client' }))
  assert.throws(() => parseBrand({ ...base, theme: { ...base.theme, accent: 'red' } }))
  assert.throws(() => parseBrand({ ...base, mechanic: 'invalid' }))
})
test('Удвоение за билеты действует только в Киномарафоне и сбрасывается при рестарте', () => {
  for (const brand of [cinema, base, shop]) {
    const g = new Game()
    g.mission.reset(brand.mechanic)
    g.start(11)
    for (let n = 0; n < ticketGoal - 1; n++) g.collect({ kind: 'coin', x: 0, d: 0, y: 0.8 })
    assert.equal(g.double, 0)
    g.collect({ kind: 'coin', x: 0, d: 0, y: 0.8 })
    assert.equal(g.double, brand === cinema ? boostSeconds : 0)
    assert.equal(g.mission.completed, brand === cinema ? 1 : 0)
    g.pause()
    g.start(11)
    assert.equal(g.mission.completed, 0)
    assert.equal(g.mission.mode, brand.mechanic)
    assert.equal(g.double, 0)
  }
})
test('В корзине учитываются разные фрукты, бонус начисляется один раз за комплект', () => {
  const g = new Game()
  g.mission.reset('basket')
  g.start(11, true, 8)
  for (const kind of fruit) assert.ok(g.objects.some((o) => o.kind === kind))
  assert.ok(g.objects.some((o) => o.kind === 'piece'))
  for (const kind of ['pear', 'pear', 'orange'] as const) g.collect({ kind, x: 0, d: 0, y: 0.8 })
  assert.equal(g.score, 0)
  g.collect({ kind: 'apple', x: 0, d: 0, y: 0.8 })
  assert.equal(g.score, basketPoints)
  assert.equal(g.mission.completed, 1)
  assert.equal(g.mission.progress, 0)
  assert.equal(g.coins, 0)
})

test('Уровни сложности, крайние настройки, встречные поезда и пауза', () => {
  for (const rules of [
    ...Object.values(presets),
    { ...regular, start: 18, max: 20, traffic: 100, roofShare: 0.65, challenge: 100, accel: 0.5 },
    { ...regular, traffic: 0, roofShare: 0.25, challenge: 0, accel: 0.1 },
  ]) {
    const g = new Game(),
      bot = new Autoplay()
    g.start(11, true, 0, rules)
    g.collect = () => {}
    let moving = false
    assert.equal(g.speed, rules.start)
    for (let i = 0; i < 50000 && g.distance < 5000; i++) {
      if (!moving) {
        const train = g.objects.find(
          (o) => o.obstacle && o.meet !== undefined && o.d - g.distance < 30,
        )
        if (train) {
          const d = train.d
          assert.equal(train.kind, 'train')
          g.pause()
          g.step(C.dt)
          assert.equal(train.d, d)
          g.resume()
          bot.tick(g)
          assert.ok(train.d < d)
          moving = true
        }
      }
      bot.tick(g)
    }
    assert.ok(g.distance >= 5000)
    assert.equal(moving, rules.traffic > 0)
    assert.equal(g.speed, rules.max)
  }
})
test('Смена районов, независимое отключение мостов и тоннелей', () => {
  const plain = { ...scenic, bridges: false, tunnels: false }
  assert.deepEqual(
    [0, 10, 20, 30, 40, 50].map((i) => placeAt(plain, i)),
    ['coast', 'metro', 'alpine', 'port', 'canyon', 'coast'],
  )
  assert.equal(placeAt(scenic, 4), 'bridge')
  assert.equal(placeAt(scenic, 13), 'tunnel')
  assert.equal(placeAt({ ...plain, rotate: false, first: 'port' }, 50), 'port')
})
test('Старые проекты загружаются, неверные настройки и плакаты отклоняются', () => {
  const legacy = {
    ...base,
    race: undefined,
    landscape: undefined,
    billboards: undefined,
    assets: { ...base.assets, loading: undefined },
  }
  const config = parseBrand(legacy)
  assert.deepEqual(config.race, regular)
  assert.deepEqual(config.landscape, scenic)
  assert.deepEqual(config.billboards, [])
  assert.equal(config.assets.loading, '')
  assert.throws(() => parseBrand({ ...base, race: { ...regular, accel: 0 } }))
  assert.throws(() => parseBrand({ ...base, landscape: { ...scenic, first: 'invalid' } }))
  assert.throws(() => parseBrand({ ...base, billboards: ['https://example.org/ad.jpg'] }))
  assert.throws(() => parseBrand({ ...base, billboards: Array(13).fill('/image.svg') }))
})
