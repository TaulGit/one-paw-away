// The CLI saves the full game manifest. Keep promoMedia alongside the other fields,
// and refuse to overwrite a newer set of media that was edited on the platform.
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFile, writeFile, readdir, rename } from 'node:fs/promises'
import { isDeepStrictEqual } from 'node:util'
import sharp from 'sharp'

const mode = process.argv[2] || 'local'
const check = (ok, reason) => {
  if (!ok) throw new Error(reason)
}
check(['local', 'prepare', 'draft'].includes(mode), 'Use local, prepare or draft')
const manifest = 'star-letter.json'
const before = await readFile(manifest, 'utf8')
const config = JSON.parse(before)
const ordered = ['trailer.mp4', '01.jpg', '02.jpg', '03.jpg', '04.jpg', '05.jpg', '06.jpg', 'challenge.mp4']
const kind = (file) => (file.endsWith('.mp4') ? 'video' : 'image')
const cli = (...args) => {
  const res = spawnSync('star-letter', args, { encoding: 'utf8', windowsHide: true, timeout: 90000 })
  check(!res.error && res.status === 0, 'CLI failed: star-letter ' + args.join(' '))
  const reply = JSON.parse(res.stdout)
  check(reply.ok && reply.data, 'No CLI data for ' + args[0])
  return reply.data
}

async function artwork(path, format, width, height, limit) {
  const bytes = await readFile(path)
  const img = sharp(bytes, { failOn: 'warning' })
  const meta = await img.metadata()
  check(
    meta.format === format && meta.width === width && meta.height === height,
    path + ': wrong format/size'
  )
  check(bytes.length <= limit, path + ': too large')
  await img.raw().toBuffer()
  console.log(path, width + '×' + height, bytes.length + ' bytes')
}

async function trailer(file, size = '1024x556') {
  const bytes = await readFile(file)
  check(bytes.length <= 100000000, 'Video exceeds 100 MB')
  check(bytes.indexOf('moov') >= 0 && bytes.indexOf('moov') < bytes.indexOf('mdat'), 'Missing MP4 fast start')
  const ff =
    process.env.FFMPEG ||
    execFileSync('python', ['-c', 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'], {
      encoding: 'utf8',
      windowsHide: true,
    }).trim()
  const { status, stdout, stderr } = spawnSync(
    ff,
    [
      '-hide_banner',
      '-nostats',
      '-xerror',
      '-progress',
      'pipe:1',
      '-i',
      file,
      '-map',
      '0:v:0',
      '-map',
      '0:a:0',
      '-af',
      'volumedetect',
      '-f',
      'null',
      '-',
    ],
    { encoding: 'utf8', windowsHide: true, timeout: 90000 }
  )
  check(status === 0 && stdout.includes('progress=end'), 'Could not decode all video and audio')
  check(
    new RegExp('Video: h264.*yuv420p.*' + size + '.*30 fps').test(stderr) && /Audio: aac/.test(stderr),
    'Invalid stream format'
  )
  const value = (key) =>
    Number(
      stdout
        .trim()
        .split(/\r?\n/)
        .findLast((s) => s.startsWith(key + '='))
        ?.split('=')[1]
    )
  const frames = value('frame')
  const seconds = value('out_time_us') / 1000000
  const db = Number(/max_volume: ([-.\d]+) dB/.exec(stderr)?.[1])
  check(
    seconds > 0 && seconds <= 60 && Math.abs(frames / 30 - seconds) < 0.08,
    'Invalid duration or frame count'
  )
  check(db > -50 && db < 0, 'Check audio volume')
  console.log(
    file,
    size + ' H.264/AAC',
    frames + ' frames',
    seconds + 's',
    db + ' dB',
    bytes.length + ' bytes'
  )
}

check(ordered.length <= 8, 'Too many items')
if (process.argv.includes('--portrait')) await trailer('release/就差一爪-轻爪试炼-竖版.mp4', '1080x1920')
await artwork(config.entryIcon, 'png', 480, 480, 1048576)
await artwork(config.cover, 'jpeg', 1600, 900, 5000000)
for (const file of ordered) {
  if (kind(file) === 'video') await trailer('promo/' + file)
  else await artwork('promo/' + file, 'jpeg', 1024, 556, 5000000)
}

const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
function cdn(value) {
  const u = new URL(value)
  check(
    u.origin === 'https://gz-vchar-pub.nosdn.127.net' && !u.search && !u.hash && !u.username && !u.password,
    'Unexpected CDN address; check the platform before continuing'
  )
  return u
}
async function compareFile(file, url, type) {
  const u = cdn(url)
  const response = await fetch(u, { redirect: 'error', signal: AbortSignal.timeout(30000) })
  check(response.status === 200, file + ': unavailable on CDN')
  if (type)
    check(response.headers.get('content-type')?.split(';')[0] === type, file + ': unexpected MIME type')
  const content = Buffer.from(await response.arrayBuffer())
  check(digest(content) === digest(await readFile(file)), file + ': content is different on CDN')
}
const snapshot = (arr) => (arr || []).map(({ type, url }) => ({ type, url }))
async function confirmCollection(collection, allowAppend) {
  check(collection.length <= ordered.length, 'Unexpected additional media; preserve it and review the order')
  const result = []
  for (const [i, name] of ordered.entries()) {
    const path = 'promo/' + name
    const type = kind(name)
    let record = collection[i]
    if (!record) {
      check(allowAppend, 'Missing from promoMedia: ' + name)
      console.log('Uploading', path)
      record = { type, url: cli('upload', path).cdnUrl }
    }
    check(
      record.type === type && cdn(record.url).pathname.endsWith('/' + name),
      'Review promoMedia order: ' + name
    )
    await compareFile(path, record.url, type === 'video' ? 'video/mp4' : 'image/jpeg')
    result.push(record)
  }
  return result
}
function details() {
  const current = cli('game', 'detail', String(config.gameId))
  check(current.gameId === config.gameId && current.title === config.title, 'Check the game and account')
  return current
}
if (mode === 'prepare') {
  const remote = snapshot(details().promoMedia)
  const existing = snapshot(config.promoMedia)
  check(
    isDeepStrictEqual(remote, existing.slice(0, remote.length)),
    'Remote media changed. Merge the live list first.'
  )
  config.promoMedia = await confirmCollection(existing, true)
  check(
    isDeepStrictEqual(snapshot(details().promoMedia), remote) &&
      before === (await readFile(manifest, 'utf8')),
    'Game changed during preparation. Review it before saving.'
  )
  if (existing.length < config.promoMedia.length) {
    await writeFile(manifest + '.tmp', JSON.stringify(config, null, 2), { flag: 'wx' })
    await rename(manifest + '.tmp', manifest)
  }
  console.log('Prepared the manifest. No draft saved and no public release requested.')
}
if (mode === 'draft') {
  const r = details()
  check(
    r.displayStatus === 'draft' && !r.liveVersionId && r.editingVersionId,
    'Game status changed; review before continuing'
  )
  for (const field of [
    'title',
    'tags',
    'summary',
    'description',
    'controls',
    'gameCategory',
    'priceType',
    'gameType',
    'screen',
    'visibility',
    'capabilityDeclaration',
  ]) {
    check(isDeepStrictEqual(r[field], config[field]), 'Mismatch: ' + field)
  }
  check(
    isDeepStrictEqual(
      r.activities?.map((a) => a.activityId),
      config.activityIds
    ),
    'Check activities'
  )
  check(r.entryIcon && r.cover && r.gameFile, 'Missing icon, cover or game entry')
  check(isDeepStrictEqual(snapshot(config.promoMedia), snapshot(r.promoMedia)), 'Draft media list differs')
  await confirmCollection(snapshot(r.promoMedia), false)
  await compareFile(config.cover, r.cover, 'image/jpeg')
  const root = cdn(r.gameFile)
  check(root.pathname.endsWith('/index.html'), 'Unexpected entry file')
  const files = (await readdir(config.gameFile, { recursive: true, withFileTypes: true })).filter((x) =>
    x.isFile()
  )
  const { join, relative } = await import('node:path')
  const paths = files.map((x) => relative(config.gameFile, join(x.parentPath, x.name)).replaceAll('\\', '/'))
  const references = new Set([r.gameFile, ...r.assets])
  check(references.size === paths.length && r.assets.length + 1 === paths.length, 'Wrong asset count')
  for (let i = 0; i < paths.length; i += 5) {
    await Promise.all(
      paths.slice(i, i + 5).map(async (name) => {
        const url = new URL(name, root).href
        check(references.has(url), 'Missing reference: ' + name)
        const mime = name.endsWith('.js')
          ? 'text/javascript'
          : name.endsWith('.css')
            ? 'text/css'
            : name.endsWith('.html')
              ? 'text/html'
              : null
        await compareFile(join(config.gameFile, name), url, mime)
      })
    )
  }
  console.log(
    'Verified draft',
    r.gameId,
    'edit',
    r.editingVersionId,
    paths.length + ' runtime files, cover and ' + ordered.length + ' promo items'
  )
}
