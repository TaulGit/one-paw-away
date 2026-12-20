import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, writeFileSync, unlinkSync } from 'node:fs'
import { Painter, spriteNames, paintSky } from '../src/paint.js'
import { Flight } from '../src/session.js'
import { levels, quietLevels } from '../src/levels.js'
if (!GlobalFonts.registerFromPath('art/font/MaShanZheng-Regular.ttf', 'Paw')) throw Error('Font missing')
mkdirSync('promo', { recursive: true })
const art = {}
for (const name of [
  ...spriteNames,
  'night',
  'wide',
  'post0',
  'post1',
  'post2',
  'post3',
  'sky0',
  'sky1',
  'sky2',
  'sky3',
])
  art[name] = await loadImage('assets/' + name + '.webp')
const W = 1024,
  H = 556,
  fps = 30,
  rate = 44100
const list = [
  [levels[1], '空中停一下', '换个方向，再扑一次', 'leap', 0],
  [levels[9], '借一声鼓响', '擦过乌云，弹向月牙', 'drum', 1],
  [levels[21], '穿过月光', '两道光环，一条捷径', 'moon', 2],
  [quietLevels[0], '就差一爪', '别撞醒它，擦过金环再伸爪', 'pair', 3],
]
let seed = 7
Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const canvas = createCanvas(W, H),
  c = canvas.getContext('2d')
const layer = createCanvas(378, 540),
  fx = createCanvas(W, H)
const music = new Float32Array(rate * 28)
function note(t, hz, len, vol) {
  for (let i = 0; i < len * rate; i++) {
    const x = i / rate,
      a = 2 * Math.PI * hz * x
    music[Math.round(t * rate) + i] +=
      vol *
      Math.min(1, x * 85) *
      Math.exp((-5 * x) / len) *
      (Math.sin(a) + 0.21 * Math.sin(a * 2.001) + 0.08 * Math.sin(a * 3.02))
  }
}
const scale = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 784, 880]
for (let j = 0; j < 88; j++) {
  const t = j * 0.28,
    k = [
      2, 3, 5, -1, 4, 3, 1, -1, 0, 2, 3, 5, 6, -1, 5, -1, 7, 6, 5, 3, 4, -1, 2, -1, 1, 3, 4, 2, 0, -1, -1, -1,
    ][j % 32]
  if (k >= 0) {
    note(t, scale[k], 1, 0.19)
    note(t + 0.22, scale[k] * 2, 0.55, 0.04)
  }
  if (j % 4 === 0) note(t, scale[[0, 3, 4, 1, 2, 3, 1, 0][(j >> 2) % 8]] / 2, 1.7, 0.22)
}
function title(s, x, y, size, col) {
  c.save()
  c.textAlign = 'center'
  c.font = size + 'px Paw'
  c.lineJoin = 'round'
  c.lineWidth = size * 0.098
  c.strokeStyle = '#071834'
  c.strokeText(s, x, y)
  c.fillStyle = col
  c.fillText(s, x, y)
  c.restore()
}
function img(name, x, y, w) {
  const im = art[name],
    h = (w * im.height) / im.width
  c.drawImage(im, x - w / 2, y - h / 2, w, h)
}
const ff =
  process.env.FFMPEG ||
  execFileSync('python', ['-c', 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'], {
    encoding: 'utf8',
  }).trim()
const pipe = spawn(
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
    '1024x556',
    '-r',
    '30',
    '-i',
    '-',
    '-pix_fmt',
    'yuv420p',
    '-c:v',
    'libx264',
    '-threads',
    '4',
    '-preset',
    'veryfast',
    '-crf',
    '16',
    'promo/frames.tmp.mp4',
  ],
  { stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true }
)
const done = once(pipe, 'exit')
let frame = 0
async function emit() {
  if (!pipe.stdin.write(Buffer.from(canvas.data()))) await once(pipe.stdin, 'drain')
  frame++
}
async function cover(frames) {
  for (let i = 0; i < frames; i++) {
    c.drawImage(art.wide, 0, 0, W, H)
    title('32 关追月   ·   4 关轻爪试炼', 256, 311, 29, '#ffdc8d')
    title('每日九跳，等你来战', 254, 365, 34, '#fff4d8')
    paintSky(fx.getContext('2d'), W, H, frame / fps, 'home')
    c.drawImage(fx, 0, 0)
    await emit()
  }
}
await cover(51)
for (const [level, headline, sub, id, k] of list) {
  const painter = new Painter(layer, art)
  const [angle, turn, second] = level.move
  let n = 0,
    hold = 0,
    saved = false
  const f = new Flight(level, {
    onEvent: (kind, p, i) => {
      painter.event(kind, p, i)
      const h = {
        star: 784 + 110 * (i || 0),
        drum: 126,
        win: 1046,
        bank: 294,
        pounce: 659,
        warpOut: 988,
        reach: 830,
        launch: 523,
      }[kind]
      if (h) note(frame / fps, h, 0.5, 0.22)
      if (kind === 'win') note(frame / fps + 0.15, 1318, 0.6, 0.15)
    },
  })
  f.begin()
  f.aim(angle)
  while (f.resultAge < 0.67 && n < 232) {
    if (n === 22) f.fire(angle)
    if (f.phase === 'hold' && ++hold === 30) f.fire(second)
    if (f.phase === 'reach' && f.window < 0.39) f.grasp()
    for (let j = 0; j < 4; j++) {
      if (!f.p.used && f.phase === 'fly' && f.p.tick === turn) {
        f.begin()
        f.aim(second)
      }
      f.update(1 / 120)
    }
    c.drawImage(art.night, 0, 0, W, H)
    c.fillStyle = '#03132740'
    c.fillRect(0, 0, W, H)
    c.drawImage(art['sky' + k], 582, 0, 390, H)
    c.fillStyle = '#07152b35'
    c.fillRect(582, 0, 390, H)
    paintSky(fx.getContext('2d'), W, H, frame / fps, 'play')
    c.drawImage(fx, 0, 0)
    c.fillStyle = '#f4cb8566'
    c.fillRect(581, 0, 1, H)
    c.fillRect(972, 0, 1, H)
    title('就差一爪   /   ' + ['灯河', '竹海', '云阙', '轻爪试炼'][k], 290, 73, 28, '#8bdfdc')
    title(headline, 290, 185, 82, '#fff0ce')
    title(sub, 290, 249, 36, '#ffcf7c')
    img(id, 290, 379, k === 0 ? 246 : k === 3 ? 228 : 151)
    painter.render(f, { trail: k }, 1 / 30)
    c.drawImage(layer, 588, 8)
    const capture = k === 3 ? f.phase === 'reach' && f.window < 0.91 : k === 1 ? n === 52 : f.phase === 'hold'
    if (!saved && capture) {
      writeFileSync('promo/0' + (k + 1) + '.jpg', canvas.toBuffer('image/jpeg', 94))
      saved = true
    }
    await emit()
    n++
  }
  console.log(k, n, f.p.end, saved)
  if (!saved || f.p.end !== 'win') throw Error('incomplete flight')
}
await cover(78)
pipe.stdin.end()
if ((await done)[0]) throw Error('encode')
const size = Math.round((frame / fps) * rate)
for (let i = 0; i < size; i++) music[i] = Math.tanh(music[i] * 1.33) * Math.min(1, (size - i) / rate)
execFileSync(
  ff,
  [
    '-y',
    '-loglevel',
    'error',
    '-i',
    'promo/frames.tmp.mp4',
    '-f',
    'f32le',
    '-ar',
    '44100',
    '-ac',
    '1',
    '-i',
    'pipe:0',
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-b:a',
    '128k',
    '-movflags',
    '+faststart',
    'promo/trailer.mp4',
  ],
  { input: Buffer.from(music.buffer, 0, size * 4), windowsHide: true }
)
console.log(frame / fps)
unlinkSync('promo/frames.tmp.mp4')
