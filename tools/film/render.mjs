// Render a full-screen challenge with a second layout for phone sharing.
// All captures come from local, deterministic Flight inputs. No browser account.
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, writeFile, mkdtemp, unlink, rmdir } from 'node:fs/promises'
import { join } from 'node:path'
import { makeView } from './view.mjs'
import { play, total, fps } from './takes.mjs'
import { compose, rate } from './score.mjs'

const ff =
  process.env.FFMPEG ||
  execFileSync('python', ['-c', 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'], {
    encoding: 'utf8',
    windowsHide: true,
  }).trim()
const phone = process.argv.includes('--portrait')
const dest = phone ? 'release' : 'promo'
const file = join(dest, phone ? '就差一爪-轻爪试炼-竖版.mp4' : 'challenge.mp4')
await mkdir(dest, { recursive: true })
await mkdir('.audit', { recursive: true })
const tmp = await mkdtemp('.audit/score-')
const sound = join(tmp, 'score.f32')
const events = []
for (const step of play({ onEvent: (frame, kind, p, detail) => events.push([frame, kind, detail]) })) {
  if (step.end === 0) console.log(step.f.level.name, step.frame, step.f.p.reason)
}
await writeFile(sound, compose(events))
const { draw, canvas, painter } = await makeView(phone)
let randomSeed = 1793
Math.random = () => (randomSeed = (Math.imul(randomSeed, 1664525) + 1013904223) >>> 0) / 4294967296
const encoding = spawn(
  ff,
  [
    '-loglevel',
    'error',
    '-y',
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgba',
    '-s',
    canvas.width + 'x' + canvas.height,
    '-r',
    String(fps),
    '-i',
    'pipe:0',
    '-f',
    'f32le',
    '-ar',
    String(rate),
    '-ac',
    '2',
    '-i',
    sound,
    '-map',
    '0:v:0',
    '-map',
    '1:a:0',
    '-pix_fmt',
    'yuv420p',
    '-c:v',
    'libx264',
    '-crf',
    '16',
    '-preset',
    'veryfast',
    '-threads',
    '4',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-movflags',
    '+faststart',
    file,
  ],
  { stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true }
)
const done = once(encoding, 'close')
try {
  let count = 0
  for (const step of play({
    onEvent(frame, k, p, detail) {
      painter.event(k, p, detail)
    },
    onScene() {
      painter.clear()
    },
  })) {
    const pixels = Buffer.from(draw(step).data())
    if (!encoding.stdin.write(pixels)) await once(encoding.stdin, 'drain')
    if (++count % 150 === 0) console.log('Rendered', count, 'of', total)
  }
  encoding.stdin.end()
  if ((await done)[0] !== 0 || count !== total) throw Error('Film encoding did not complete')
  console.log(file, canvas.width + '×' + canvas.height, count, 'frames', total / fps + 's')
} finally {
  if (!encoding.stdin.writableEnded) encoding.stdin.end()
  await done
  await unlink(sound)
  await rmdir(tmp)
}
