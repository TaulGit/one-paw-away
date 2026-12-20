// Export the local art, typography and layout of static, reproducible game states.
// No player input, SDK, login, remote host, cloud calls or network resources.
import { serve } from './serve.mjs'
import { mkdir, readFile, writeFile, mkdtemp, rm } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { promisify } from 'node:util'
import { execFile } from 'node:child_process'
import sharp from 'sharp'

const browser = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/chromium',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((s) => s && existsSync(s))
if (!browser) throw Error('Set CHROME_PATH to a Chromium build')
const root = process.argv.includes('--dist') ? 'dist' : '.'
const orig = await readFile(join(root, 'index.html'), 'utf8')
const art = orig.replace(/<script.*?<\/script>/g, '')
const fixture = await readFile('tools/states.mjs', 'utf8')
const { server, url } = await serve(root, 0, (params) => {
  if (params.has('w'))
    return (
      '<!doctype html><style>*{margin:0;border:0;overflow:hidden}</style><iframe src="/print?scene=' +
      params.get('scene').replace(/[^a-z0-9]/gi, '') +
      '" width="' +
      Number(params.get('w')) +
      '" height="' +
      Number(params.get('h')) +
      '"></iframe>'
    )
  return art.replace('</body>', '<script type="module">' + fixture + '</script></body>')
})
await mkdir('.audit', { recursive: true })
const specs = process.argv.slice(2).filter((x) => !x.startsWith('--'))
if (!specs.length)
  specs.push(
    'home-1366-768',
    'home-390-844',
    'first-390-844',
    'turn-390-844',
    'map-390-844',
    'result-390-844'
  )
const output = []
const run = promisify(execFile)
async function shot(spec) {
  const [name, w, h] = spec.split('-')
  if (!/^[a-zA-Z0-9]+-\d+-\d+$/.test(spec)) throw Error(spec)
  const file = resolve('.audit', spec + '.png')
  const session = await mkdtemp(join(tmpdir(), 'one-paw-layout-'))
  try {
    await run(
      browser,
      [
        '--headless=new',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-gpu',
        '--disable-extensions',
        '--disable-background-networking',
        '--hide-scrollbars',
        '--force-device-scale-factor=1',
        '--user-data-dir=' + session,
        '--window-size=' + Math.max(Number(w), 800) + ',' + Math.max(Number(h), 780),
        '--virtual-time-budget=2900',
        '--screenshot=' + file,
        url + 'print?scene=' + name + '&w=' + w + '&h=' + h,
      ],
      { timeout: 30000, windowsHide: true }
    )
    const css = await sharp(file)
      .extract({ left: 0, top: 0, width: Number(w), height: Number(h) })
      .png()
      .toBuffer()
    await writeFile(file, css)
    const { width, height } = await sharp(css).metadata()
    console.log(spec, width, height)
    const size = width > height ? Math.min(740, width) : Math.min(width, 330)
    output.push({
      input: await sharp(file).resize(size).png().toBuffer(),
      width: size,
      height: Math.round((height * size) / width),
    })
  } finally {
    if (session.startsWith(join(tmpdir(), 'one-paw-layout-')))
      await rm(session, { recursive: true, force: true, maxRetries: 4, retryDelay: 250 })
  }
}
try {
  for (const spec of specs) await shot(spec)
  let x = 0,
    y = 0,
    row = 0,
    width = 0
  for (const p of output) {
    if (x + p.width > 1430) {
      y += row + 6
      x = 0
      row = 0
    }
    p.left = x
    p.top = y
    x += p.width + 6
    width = Math.max(width, x)
    row = Math.max(row, p.height)
  }
  await sharp({ create: { width, height: y + row, channels: 3, background: '#202329' } })
    .composite(output.map(({ input, left, top }) => ({ input, left, top })))
    .png()
    .toFile('.audit/proof.png')
} finally {
  server.close()
}
