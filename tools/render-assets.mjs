// Renders studio stills from the procedural 3D models into public/assets/*.webp
// Usage: npm run render:assets   (needs: pip install playwright pillow; a local Chrome)
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const only = process.argv[2]
const server = await createServer({ server: { port: 5199 }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage()
page.on('console', (m) => m.type() === 'error' && console.error('[page]', m.text()))
page.on('pageerror', (e) => console.error('[pageerror]', e.message))
await page.goto('http://localhost:5199/tools/render/index.html')
await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 })
const ids = (await page.evaluate(() => window.__sceneIds)).filter((id) => !only || id.includes(only))
for (const id of ids) {
  const url = await page.evaluate((i) => window.__renderScene(i), id)
  const png = resolve('tools/.tmp', id + '.png')
  mkdirSync(dirname(png), { recursive: true })
  writeFileSync(png, Buffer.from(url.split(',')[1], 'base64'))
  const out = resolve('public/assets', id + '.webp')
  mkdirSync(dirname(out), { recursive: true })
  execFileSync('python3', ['-c', `from PIL import Image;Image.open(r"${png}").convert("RGB").save(r"${out}","WEBP",quality=82,method=6)`])
  console.log('✓', id)
}
await browser.close()
await server.close()
