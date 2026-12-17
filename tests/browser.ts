import type { Action } from '../src/engine/types'
declare const rail: NonNullable<Window['rail']>
declare global {
  interface Window {
    hiddenEvents: boolean[]
  }
}
import { chromium } from 'playwright'
import { createServer, preview } from 'vite'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const issues: string[] = []
async function check(prod: boolean) {
  const server = prod
    ? await preview({ preview: { host: '127.0.0.1', port: 5193 } })
    : await createServer({ server: { host: '127.0.0.1', port: 5192 } })
  if ('listen' in server) await server.listen()
  assert.ok(server.resolvedUrls)
  const context = await browser.newContext({
    viewport: { width: 1030, height: 650 },
    hasTouch: true,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(15000)
  const type = prod ? 'preview' : 'dev'
  console.log(type, server.resolvedUrls.local[0])
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) issues.push(m.text())
  })
  page.on('pageerror', (m) => issues.push(m.message))
  page.on('response', (r) => {
    if (r.status() >= 400) issues.push(r.url())
  })
  page.on('requestfailed', (r) => issues.push(r.url() + r.failure()?.errorText))
  const click = (key: Action) => page.locator('[data-do=' + key + ']:visible').click()
  const state = (name: string) => page.locator('main[data-state=' + name + ']').waitFor()
  const shot = (name: string) => page.screenshot({ path: 'checks/' + type + '-' + name + '.png' })
  const press = (key: string) => page.keyboard.press(key)
  try {
    await page.goto(server.resolvedUrls.local[0] + '?seed=11&test')
    await state('MENU')
    await shot('menu')
    await click('nextSkin')
    await shot('mint')
    assert.ok(await page.locator('.purchase').isDisabled())
    await page.evaluate(() =>
      localStorage.setItem('rail-dash-v1', JSON.stringify({ version: 1, coins: 1000 })),
    )
    await page.reload()
    await click('nextSkin')
    await click('nextSkin')
    await shot('comet')
    await page.locator('.purchase').click()
    await page.reload()
    await state('MENU')
    assert.equal(await page.locator('#skinName').textContent(), 'Комета')
    await click('nextSkin')
    assert.equal(await page.locator('#skinName').textContent(), '???')
    assert.ok(await page.locator('.secret').isDisabled())
    await page.evaluate(() => {
      const key = 'rail-dash-v1'
      localStorage.setItem(
        key,
        JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), pieces: 8 }),
      )
    })
    await page.reload()
    await click('nextSkin')
    await page.locator('.secret').click()
    await shot('puzzle')
    for (const n of [7, 4, 1, 2, 5, 6])
      await page
        .locator('.puzzle button')
        .filter({ hasText: String(n) })
        .click()
    assert.equal(await page.locator('#skinName').textContent(), 'Фантом')
    await shot('phantom')
    await click('prevSkin')
    if (!prod) {
      await click('start')
      const roll = await page.evaluate(() => {
        const { g, world } = rail
        g.pause()
        g.start(11)
        g.action('down')
        const frames = []
        for (let i = 0; i < 4; i++) {
          for (let j = 0; j < 24; j++) g.step(1 / 120)
          world.runner.pose(g.player, false, g.time, g.phase, 0)
          if (world.runner.body.scale.toArray().some((v) => v !== 1))
            throw new Error('Масштаб модели изменился во время кувырка')
          frames.push(world.runner.body.rotation.x)
        }
        return frames
      })
      assert.ok(
        roll[0] > 0 &&
          Math.abs(roll[1] - Math.PI) < 0.01 &&
          roll[2] > Math.PI &&
          Math.cos(roll[3]) > 0.95,
      )
      for (const [name, distance] of [
        ['pass', 55.9],
        ['ramp', 99],
        ['roof', 129],
        ['transfer', 180],
        ['air', 191],
        ['landing', 205],
        ['down', 231],
        ['portrait-ramp', 115],
        ['portrait-roof', 180],
      ] as const) {
        if (name.startsWith('portrait-')) await page.setViewportSize({ width: 390, height: 844 })
        const status = await page.evaluate(async (end) => {
          const { gapCenter, elevated } = (await import(
            '/src/engine/generation/roofs.ts' as string
          )) as typeof import('../src/engine/generation/roofs')
          const { g, world } = rail
          g.pause()
          g.start(11)
          const used = new Set()
          let leg = 0,
            airborne = false
          for (let i = 0; i < 2000 && g.distance < end && g.state === 'RUNNING'; i++) {
            const row = g.rows[0]
            const seconds = (row.d - g.distance) / g.speed
            if (seconds > 0 && seconds < 0.55 && g.player.target !== 2.5 * row.lane)
              g.action(g.player.target > 2.5 * row.lane ? 'left' : 'right')
            if (!used.has(row) && seconds < 0.42) {
              used.add(row)
              const cell = row.cells[row.lane + 1]
              if (cell === 'j') g.action('jump')
              if (cell === 's') g.action('down')
              leg = 0
            }
            if (elevated(row) && leg < row.route.length - 1) {
              const toGap = (gapCenter(row, leg) - g.distance) / g.speed
              if (!airborne && toGap < 0.45) {
                g.action('jump')
                airborne = true
              }
              if (airborne && toGap < 0.14) {
                const delta = row.route[leg + 1] - row.route[leg]
                if (delta) g.action(delta > 0 ? 'right' : 'left')
                airborne = false
                leg++
              }
            }
            g.step(1 / 120)
          }
          if (g.state !== 'RUNNING') throw Error('Столкновение на ' + g.distance)
          world.draw(g, 0.3)
          world.draw(g, 0.12)
          g.pause()
          rail.action('resume')
          g.pause()
          return [g.player.y, world.pool.get('wall')?.n ?? 0, world.runner.skinIndex] as const
        }, distance)
        if (name === 'portrait-ramp') {
          assert.ok(status[0] > 0 && status[0] < 3.53)
          assert.equal(
            await page.evaluate(() => {
              const ramp = rail.world.pool
                .get('ramp')!
                .list.find((m) => m.visible && Math.abs(m.position.z) < 1)
              return ramp && !ramp.material.transparent && ramp.material.opacity === 1
            }),
            true,
          )
        }
        assert.equal(await page.locator('#hint').count(), 0)
        if (name === 'pass') assert.ok(status[1] > 0)
        if (name === 'air') assert.ok(status[0] > 4.5)
        if (name === 'landing' || name.endsWith('roof')) assert.equal(status[0], 3.53)
        assert.equal(status[2], 2)
        await shot(name)
      }
      await page.setViewportSize({ width: 1030, height: 650 })
      await page.evaluate(() => rail.action('menu'))
    }
    await click('sound')
    await click('sound')
    await click('sound')
    assert.equal(await page.locator('[data-do=music]').getAttribute('aria-pressed'), 'true')
    await click('music')
    await click('settings')
    assert.equal(await page.locator('[data-do=music]').getAttribute('aria-pressed'), 'false')
    await click('music')
    assert.equal(await page.locator('[data-do=sound]').getAttribute('aria-pressed'), 'false')
    await shot('audio')
    await click('quality')
    await click('menu')
    await click('start')
    await state('RUNNING')
    await press('ArrowLeft')
    await press('Space')
    await press('ArrowDown')
    await press('KeyD')
    await press('Escape')
    await state('PAUSED')
    await click('resume')
    await click('pause')
    await state('PAUSED')
    await page.setViewportSize({ width: 390, height: 844 })
    await click('restart')
    await state('RUNNING')
    await shot('mobile')
    if (!prod) {
      const data = await page.evaluate(() => {
        const { g, action } = window.rail!
        const { fresh, event } = {
          fresh() {
            action('pause')
            action('restart')
          },
          event(code: string, repeat = false) {
            window.dispatchEvent(new KeyboardEvent('keydown', { code, repeat }))
          },
        }
        fresh()
        event('KeyA')
        event('KeyD', true)
        const left = g.player.target
        event('KeyW')
        g.step(0.05)
        const y = g.player.y
        event('KeyS')
        g.step(0.05)
        const slide = g.player.slide
        for (let i = 0; i < 20; i++) event('KeyD')
        const right = g.player.target
        fresh()
        for (const kind of ['magnet', 'shield', 'double', 'coin'] as const) {
          g.objects.push({ kind, x: 0, d: g.distance, y: 0.84 })
          g.step(1 / 120)
        }
        const bonus = [g.magnet, g.shield, g.double, g.coins] as const
        g.objects.push({ kind: 'wall', x: 0, d: g.distance, obstacle: true })
        g.step(1 / 120)
        return { left, right, y, slide, bonus, shield: g.shield, immune: g.immune }
      })
      console.log(data)
      assert.equal(data.left, -2.5)
      assert.equal(data.right, 2.5)
      assert.ok(
        data.y > 0 &&
          data.slide > 0 &&
          data.bonus[0] > 7 &&
          data.bonus[1] &&
          data.bonus[2] > 9 &&
          data.bonus[3] === 1 &&
          !data.shield &&
          data.immune > 0,
      )
      await shot('powers')
      const cdp = await page.context().newCDPSession(page)
      const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) =>
        cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }],
        })
      await touch('touchStart', 206, 550)
      await touch('touchMove', 110, 550)
      assert.equal(await page.evaluate(() => rail.g.player.target), -2.5)
      await touch('touchMove', 310, 550)
      await touch('touchEnd')
      assert.equal(await page.evaluate(() => rail.g.player.target), -2.5)
      await touch('touchStart', 178, 550)
      await touch('touchMove', 266, 550)
      await touch('touchEnd')
      assert.equal(await page.evaluate(() => rail.g.player.target), 0)
      await touch('touchStart', 193, 550)
      await touch('touchMove', 193, 457)
      await touch('touchEnd')
      assert.ok(await page.evaluate(() => rail.g.player.vy > 0 || rail.g.player.y > 0))
      await touch('touchStart', 193, 550)
      await touch('touchMove', 193, 654)
      await touch('touchEnd')
      await page.waitForFunction(() => rail.g.player.slide > 0)
      await page.evaluate(() => {
        window.hiddenEvents = []
        document.addEventListener('visibilitychange', () =>
          window.hiddenEvents.push(document.hidden),
        )
      })
      await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: false })
      const other = await page.context().newPage()
      await other.bringToFront()
      await other.waitForTimeout(140)
      await page.bringToFront()
      await other.close()
      await page.waitForTimeout(130)
      if (!(await page.evaluate(() => window.hiddenEvents.includes(true)))) {
        console.log('emulating hidden document')
        await page.evaluate(() => {
          Object.defineProperty(document, 'hidden', { value: true, configurable: true })
          document.dispatchEvent(new Event('visibilitychange'))
          Reflect.deleteProperty(document, 'hidden')
          document.dispatchEvent(new Event('visibilitychange'))
        })
      }
      console.log('visibility events', await page.evaluate(() => window.hiddenEvents))
      await state('PAUSED')
      const value = () =>
        page.evaluate(() => [rail.g.time, rail.g.coins, rail.g.score, rail.g.double])
      const v = await value()
      await page.waitForTimeout(330)
      assert.deepEqual(await value(), v)
      await click('resume')
      await press('KeyP')
      await state('PAUSED')
      const stats = await page.evaluate(() => {
        const { g, world, action } = rail
        const renderer = world.renderer
        const samples = []
        for (let i = 0; i < 40; i++) {
          action('restart')
          for (let j = 0; j < 1200; j++) {
            g.shield = true
            g.step(1 / 120)
          }
          world.draw(g, 0.016)
          action('pause')
          if (i % 10 === 9)
            samples.push([
              renderer.info.memory.geometries,
              renderer.info.memory.textures,
              g.objects.length + g.pool.length,
              world.scene.children.length,
            ])
        }
        return samples
      })
      console.log('renderer and pools', stats)
      assert.deepEqual(stats[2], stats[3])
      await click('restart')
    } else assert.equal(await page.evaluate(() => !!window.rail), false)
    await state('GAME_OVER')
    await shot('end')
    const best = await page.evaluate(() => JSON.parse(localStorage.getItem('rail-dash-v1')!))
    assert.ok(best.best > 0 && best.coins > 0 && !best.sound && best.music && !best.high)
    await press('Enter')
    await state('RUNNING')
    await press('KeyP')
    await click('menu')
    await page.setViewportSize({ width: 844, height: 390 })
    await shot('landscape')
    await press('Enter')
    await state('RUNNING')
    await press('Escape')
    await click('restart')
    await state('GAME_OVER')
    await click('restart')
    await state('RUNNING')
    console.log(type, 'OK')
  } finally {
    await context.close()
    await server.close()
  }
}
try {
  await check(false)
  await check(true)
  assert.deepEqual(issues, [])
} finally {
  console.log('issues', issues)
  await browser.close()
}
