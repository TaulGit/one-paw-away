// Contact sheet in store order. The video panels use decoded frames.
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'
import { execFileSync } from 'node:child_process'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { basename } from 'node:path'

const config = JSON.parse(await readFile('star-letter.json', 'utf8'))
const ff =
  process.env.FFMPEG ||
  execFileSync('python', ['-c', 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'], {
    encoding: 'utf8',
    windowsHide: true,
  }).trim()
const w = 640,
  h = 348,
  gap = 8
const canvas = createCanvas(w * 2 + gap, h * 4 + gap * 3)
const ctx = canvas.getContext('2d')
ctx.fillStyle = '#031126'
ctx.fillRect(0, 0, canvas.width, canvas.height)
ctx.imageSmoothingQuality = 'high'
if (!GlobalFonts.registerFromPath('art/font/MaShanZheng-Regular.ttf', 'Paw')) throw Error('Font unavailable')
if (config.promoMedia.length !== 8) throw Error('Review contact sheet order')
for (const [i, item] of config.promoMedia.entries()) {
  const filename = basename(new URL(item.url).pathname)
  const video = item.type === 'video'
  const file = 'promo/' + filename
  const x = (i % 2) * (w + gap),
    y = Math.floor(i / 2) * (h + gap)
  const source = video
    ? execFileSync(
        ff,
        [
          '-hide_banner',
          '-v',
          'error',
          '-ss',
          i ? '11.46' : '0.63',
          '-i',
          file,
          '-frames:v',
          '1',
          '-f',
          'image2pipe',
          '-vcodec',
          'png',
          'pipe:1',
        ],
        { maxBuffer: 6 * 1024 * 1024, windowsHide: true }
      )
    : file
  const image = await loadImage(source)
  ctx.drawImage(image, x, y, w, h)
  if (video) {
    ctx.save()
    ctx.translate(x + w - 138, y + h - 56)
    ctx.beginPath()
    ctx.roundRect(0, 0, 120, 40, 20)
    ctx.fillStyle = '#05162bdb'
    ctx.fill()
    ctx.lineWidth = 1
    ctx.strokeStyle = '#ffe3a0be'
    ctx.stroke()
    ctx.fillStyle = '#ffe3a0'
    ctx.beginPath()
    ctx.moveTo(16, 10)
    ctx.lineTo(16, 30)
    ctx.lineTo(32, 20)
    ctx.fill()
    ctx.font = '24px Paw'
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.fillText(i ? '23 秒' : '21.8 秒', 73, 21)
    ctx.restore()
  }
}
await mkdir('docs', { recursive: true })
await writeFile('docs/promo.jpg', canvas.toBuffer('image/jpeg', 93))
