import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { readFileSync, readdirSync } from 'node:fs'
import { base } from './src/brands/default/config.ts'
import { cinema } from './src/brands/kinopoisk/config.ts'
import { shop } from './src/brands/pyaterochka/config.ts'
import { assets, parseBrand } from './src/brands/schema.ts'

export default defineConfig(({ mode, command }) => {
  const all = [base, cinema, shop].map(parseBrand)
  const studio = ['production', 'development', 'test'].includes(mode)
  const selected =
    mode === 'custom'
      ? parseBrand(JSON.parse(readFileSync(process.env.RAIL_BRAND_FILE || 'brand.json', 'utf8')))
      : all.find((b) => b.id === mode)
  if (!studio && !selected) throw Error('Неизвестный режим сборки ' + mode)
  // Keep large binary uploads out of the JavaScript bundle. SVG stays in image context.
  const uploads = new Map<string, Buffer>()
  if (command === 'build' && selected) {
    function emitUpload(url: string, key: string) {
      const match =
        /^data:(?:audio|image|font)\/(mpeg|mp3|wav|ogg|jpeg|png|webp|woff2);base64,/.exec(url)
      if (!match) return url
      const ext = match[1] === 'mpeg' ? 'mp3' : match[1]
      const name = 'uploads/' + key + '.' + ext
      uploads.set(name, Buffer.from(url.slice(match[0].length), 'base64'))
      return '/' + name
    }
    for (const key of assets) selected.assets[key] = emitUpload(selected.assets[key], key)
    selected.billboards = selected.billboards.map((url, i) => emitUpload(url, 'board-' + i))
  }
  const brands = selected ? [selected] : all
  return {
    define: { __BRANDS__: JSON.stringify(brands), __STUDIO__: studio },
    plugins: [
      react(),
      {
        name: 'brand-package',
        transformIndexHtml(html) {
          const title = brands[0].title
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
          return html.replace(/<title>.*?<\/title>/, () => '<title>' + title + '</title>')
        },
        generateBundle() {
          if (!selected) return
          const files = new Set([
            ...[...Object.values(selected.assets), ...selected.billboards]
              .filter((x) => x.startsWith('/'))
              .map((x) => x.slice(1)),
            ...readdirSync('public').filter((x) => x.endsWith('.txt')),
            'bolt.svg',
            'sky.svg',
            'puzzle.svg',
          ])
          for (const fileName of files)
            this.emitFile({
              type: 'asset',
              fileName,
              source: uploads.get(fileName) ?? readFileSync('public/' + fileName),
            })
        },
      },
    ],
    build: {
      copyPublicDir: studio,
      outDir: studio ? 'dist' : 'releases/' + mode,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: 'three-core', test: /three\.core\.js$/ },
              { name: 'three-renderer', test: /three\.module\.js$/ },
            ],
          },
        },
      },
    },
  }
})
