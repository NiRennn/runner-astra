import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { readFile, readdir } from 'node:fs/promises'
import { parseBrand } from '../src/brands/schema'
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1250, height: 840 } })
page.setDefaultTimeout(13000)
const issues: string[] = []
page.on('pageerror', (err) => issues.push(err.message))
page.on('response', (r) => {
  if (r.status() >= 400) issues.push(r.url())
})
const shot = async (name: string) => {
  await page.evaluate(() => document.fonts.ready.then(() => true))
  await page.waitForTimeout(380)
  await page.screenshot({ path: 'checks/' + name + '.png' })
}
const serve = (mode = 'production') => preview({ mode, preview: { host: '127.0.0.1', port: 5194 } })
const server = await serve()
try {
  const origin = server.resolvedUrls!.local[0]
  await page.goto(origin + 'editor?brand=kinopoisk')
  const game = page.frameLocator('iframe')
  await game.locator('#menu').waitFor()
  await shot('studio')
  await page.getByLabel('Фон загрузки', { exact: true }).setInputFiles('public/sky.svg')
  await page.locator('.resource img[src^="data:"]').waitFor()
  await page.getByText('Показать заставку').click()
  await game.locator('#brand-loading .cover').waitFor()
  await shot('loading')
  await game.locator('#menu').waitFor()
  await page.getByLabel('Название игры').fill('Новый сезон')
  await game.getByText('Новый сезон').waitFor()
  await page.getByLabel('Логотип', { exact: true }).setInputFiles('public/bolt.svg')
  await game.locator('.brandTitle img[src^="data:"]').waitFor()
  await page.locator('input[type=color]').first().fill('#217144')
  await page.getByLabel('Код для сборки').fill('demo')
  await page.getByRole('button', { name: 'Звук', exact: true }).click()
  await page.getByLabel('Подбор предмета', { exact: true }).setInputFiles('public/coin.mp3')
  await page.locator('audio[src^="data:"]').waitFor()
  await page.getByRole('button', { name: 'Сцена' }).click()
  await page.getByLabel('Билборд', { exact: true }).setInputFiles('public/puzzle.svg')
  await page.locator('.resource img[src^="data:"]').waitFor()
  await page.locator('.add-posters input').setInputFiles(['public/bolt.svg', 'public/sky.svg'])
  await page.locator('.gallery img').nth(3).waitFor()
  await page.getByLabel('Стартовый район').selectOption('alpine')
  await page.getByRole('button', { name: 'Игра', exact: true }).click()
  await page.getByText('Сложно', { exact: true }).click()
  await shot('tuning')
  await page.getByRole('button', { name: 'Сцена', exact: true }).click()
  await page.getByRole('button', { name: 'Широкий экран' }).click()
  await page.getByText('Грузовики', { exact: true }).click()
  await page.getByText('Поезда', { exact: true }).click()
  await game.locator('[data-do=start]').click()
  await game.locator('#hud').waitFor()
  await shot('studio-run')
  await page.reload()
  await game.getByText('Новый сезон').waitFor()
  const pending = page.waitForEvent('download')
  await page.getByText('Экспорт JSON').click()
  const download = await pending
  const file = 'checks/test-brand.json'
  await download.saveAs(file)
  const brand = parseBrand(JSON.parse(await readFile(file, 'utf8')))
  assert.equal(brand.theme.primary, '#217144')
  assert.equal(brand.title, 'Новый сезон')
  assert.equal(brand.billboards.length, 4)
  assert.equal(brand.race.start, 16)
  assert.equal(brand.landscape.first, 'alpine')
  assert.match(brand.assets.billboard, /^data:image/)
  await page.getByTitle('Сбросить изменения').click()
  await page.getByRole('button', { name: 'Сбросить', exact: true }).click()
  await game.getByText('Киномарафон').waitFor()
  await page.locator('header input[type=file]').setInputFiles(file)
  await game.getByText('Новый сезон').waitFor()
  await page.getByRole('button', { name: 'Создать копию' }).click()
  await page.getByLabel('Код проекта', { exact: true }).fill('client')
  await page.getByRole('button', { name: 'Создать', exact: true }).click()
  await page.locator('iframe[src$="local-client"]').waitFor()
  await game.getByText('Новый сезон').waitFor()
  const open = page.waitForEvent('popup')
  await page.getByText('Открыть черновик', { exact: false }).click()
  const draft = await open
  await draft.getByText('Новый сезон').waitFor()
  await draft.close()
  await page.locator('select').selectOption('pyaterochka')
  await game.getByText('Забег за покупками').waitFor()
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('studio-mobile')
  for (const id of ['kinopoisk', 'pyaterochka']) {
    await page.goto(origin + '?brand=' + id)
    await page.locator('#brand-loading .cover').waitFor()
    await shot(id + '-loading')
    await page.locator('#menu').waitFor()
    await shot(id + '-menu')
    await page.locator('[data-do=music]').click()
    await page.locator('[data-do=start]').click()
    await page.locator('#hud').waitFor()
    await shot(id + '-run')
    await page.locator('[data-do=pause]').click()
    await page.locator('#overlay').waitFor()
  }
  const keys = await page.evaluate(() => Object.keys(localStorage))
  console.log('Storage', keys)
  assert.ok(keys.includes('rail-dash-v1:kinopoisk') && keys.includes('rail-dash-v1:pyaterochka'))
  process.env.RAIL_BRAND_FILE = file
  // Use an isolated output rather than replacing the client build.
  await build({ mode: 'custom', logLevel: 'error', build: { outDir: 'checks/custom-build' } })
  const custom = await preview({
    mode: 'custom',
    build: { outDir: 'checks/custom-build' },
    preview: { host: '127.0.0.1', port: 5195 },
  })
  try {
    await page.goto(custom.resolvedUrls!.local[0] + '?brand=pyaterochka')
    await page.locator('#menu').waitFor()
    await page.getByText('Новый сезон').waitFor()
    assert.equal(await page.title(), brand.title)
    assert.deepEqual(
      await readFile('checks/custom-build/uploads/collect.mp3'),
      await readFile('public/coin.mp3'),
    )
    assert.deepEqual(await readdir('checks/custom-build/brands'), ['kinopoisk'])
    assert.ok(!(await readdir('checks/custom-build/assets')).some((x) => x.startsWith('Editor')))
  } finally {
    await custom.close()
  }
  assert.deepEqual(issues, [])
  console.log('Editor and custom build OK')
} finally {
  console.log('Issues', issues)
  await server.close()
  await browser.close()
}
