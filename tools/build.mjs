import { mkdir, copyFile, readFile, readdir, stat, writeFile, rm, lstat } from 'node:fs/promises'
import { resolve, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { helpCopy } from '../src/screens.js'

const root = fileURLToPath(new URL('../', import.meta.url))
process.chdir(root)
const dist = resolve(root, 'dist')
const config = JSON.parse(await readFile('star-letter.json', 'utf8'))
if (resolve(config.gameFile) !== dist || basename(dist) !== 'dist') throw Error('Expected a dist-only build')
const target = await lstat(dist).catch(() => null)
if (target?.isSymbolicLink()) throw Error('Refusing symlink build destination')
if (target) await rm(dist, { recursive: true })
await mkdir(dist, { recursive: true })
for (const path of ['index.html', 'assets', 'src']) {
  if (path === 'index.html') {
    await copyFile(path, 'dist/' + path)
    continue
  }
  await mkdir('dist/' + path)
  for (const file of (await readdir(path)).sort()) {
    if (!(path === 'src' ? /\.(js|css)$/ : /\.(png|webp|woff2)$|^OFL\.txt$/).test(file)) continue
    await copyFile(path + '/' + file, 'dist/' + path + '/' + file)
  }
}
if (config.description !== helpCopy.about || config.controls !== helpCopy.controls)
  throw Error('Sync the description and controls from helpCopy in src/screens.js')
let bytes = 0,
  n = 0
for (const file of await readdir('dist', { recursive: true })) {
  const info = await stat('dist/' + file)
  if (info.isFile()) {
    bytes += info.size
    n++
  }
}
console.log(n + ' files · ' + (bytes / 1048576).toFixed(2) + ' MiB · dist/index.html')
