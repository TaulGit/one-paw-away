import { build } from 'esbuild'
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const media = { webp: 'image/webp', woff2: 'font/woff2', png: 'image/png' }
const uris = {}
for (const name of await readdir('assets')) {
  const mime = media[name.split('.').at(-1)]
  if (mime) uris[name] = 'data:' + mime + ';base64,' + (await readFile('assets/' + name)).toString('base64')
}
const embedded = Object.fromEntries(
  Object.keys(uris)
    .filter((s) => s.endsWith('.webp') && !['night.webp', 'home.webp', 'wide.webp'].includes(s))
    .map((s) => [s.split('.')[0], uris[s]])
)
function inline(value) {
  return value.replace(/\.\.?\/assets\/([\w.-]+)/g, (_, name) => {
    if (!uris[name]) throw Error('Missing asset: ' + name)
    return uris[name]
  })
}
const bundle = await build({
  entryPoints: ['src/main.js'],
  format: 'iife',
  write: false,
  minify: true,
  bundle: true,
  target: ['chrome100', 'safari16', 'firefox102'],
  plugins: [
    {
      name: 'embedded-art',
      setup(b) {
        b.onLoad({ filter: /[\\/]src[\\/]assets\.js$/ }, () => ({
          contents: 'const images=' + JSON.stringify(embedded) + ';export const asset=n=>images[n]',
        }))
      },
    },
  ],
})
const css = inline(await readFile('src/style.css', 'utf8'))
const source = inline((await readFile('index.html', 'utf8')).replace(/<script[^>]*><\/script>/g, ''))
const license = await readFile('assets/OFL.txt', 'utf8')
const doc = source
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
  .replace('</body>', () => '<script>' + bundle.outputFiles[0].text + '</script></body>')
  .replace('</html>', () => '<!--\n' + license + '\n-->\n</html>')
if (
  /\b(?:src|href|srcset)="(?!data:)/.test(doc.replace(/<script>[\s\S]*?<\/script>/g, '')) ||
  doc.includes('./assets/')
)
  throw Error('Unpacked resource in standalone HTML')
await mkdir('release', { recursive: true })
const file = resolve('release', '就差一爪.html')
await writeFile(file, doc)
console.log('Standalone HTML · ' + (Buffer.byteLength(doc) / 1048576).toFixed(2) + ' MiB')
