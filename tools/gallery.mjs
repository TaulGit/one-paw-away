// Render two additional store stills from the actual offline UI and our chapter art.
// The fixture creates no SDK connection and performs no network or score writes.
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'
import { mkdir, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { paintSky } from '../src/paint.js'

const names = ['album', 'story', 'ninth', 'nineTotal']
const specs = names.map((id) => id + '-412-800')
execFileSync(process.execPath, ['tools/proof.mjs', ...specs], { stdio: 'inherit', windowsHide: true })
const [album, story, play, finish, river, moon, night] = await Promise.all([
  ...specs.map((name) => loadImage('.audit/' + name + '.png')),
  ...['post0', 'post2', 'night'].map((name) => loadImage('assets/' + name + '.webp')),
])
if (!GlobalFonts.registerFromPath('art/font/MaShanZheng-Regular.ttf', 'Paw')) throw Error('Font missing')
await mkdir('promo', { recursive: true })
const width = 1024,
  height = 556
const canvas = createCanvas(width, height)
const c = canvas.getContext('2d')
const white = '#fff3d9',
  gold = '#ffce72',
  blue = '#a5e9ec'
function caption(text, x, y, size, color = white) {
  c.save()
  c.font = size + 'px Paw'
  c.textAlign = 'center'
  c.lineJoin = 'round'
  c.lineWidth = size * 0.098
  c.strokeStyle = '#061731'
  c.shadowColor = '#020b1ada'
  c.shadowBlur = 9
  c.shadowOffsetY = 3
  c.strokeText(text, x, y)
  c.shadowColor = 'transparent'
  c.fillStyle = color
  c.fillText(text, x, y)
  c.restore()
}
function wash(x, y, w, h, colors, across = false) {
  const brush = c.createLinearGradient(x, y, x + (across ? w : 0), y + (across ? 0 : h))
  for (const [stop, color] of colors) brush.addColorStop(stop, color)
  c.fillStyle = brush
  c.fillRect(x, y, w, h)
}
function screen(view, box, x, y, w, r = 0, radius = 18) {
  const [left, top, sw, sh] = box
  const h = (w * sh) / sw
  c.save()
  c.translate(x, y)
  c.rotate((r * Math.PI) / 180)
  c.beginPath()
  c.roundRect(-w / 2, -h / 2, w, h, radius)
  c.shadowColor = '#000819eb'
  c.shadowBlur = 24
  c.shadowOffsetY = 10
  c.fillStyle = '#061632'
  c.fill()
  c.shadowColor = 'transparent'
  c.clip()
  c.drawImage(view, left, top, sw, sh, -w / 2, -h / 2, w, h)
  c.lineWidth = 2
  c.strokeStyle = '#ffc579aa'
  c.stroke()
  c.restore()
}
function sky() {
  c.drawImage(night, 0, 0, width, height)
  c.fillStyle = '#03152a90'
  c.fillRect(0, 0, width, height)
  const layer = createCanvas(width, height)
  paintSky(layer.getContext('2d'), width, height, 1.76, 'home')
  c.drawImage(layer, 0, 0)
}
function sparkle(x, y, len) {
  c.save()
  c.translate(x, y)
  c.fillStyle = '#ffe296'
  c.shadowBlur = 10
  c.shadowColor = '#ffb230'
  c.beginPath()
  c.moveTo(0, -len)
  for (let n = 0; n < 4; n++) {
    c.quadraticCurveTo(0, 0, len, 0)
    c.rotate(Math.PI / 2)
  }
  c.fill()
  c.restore()
}
function tag(text, x, y, space = 118) {
  caption(text, x, y, 25, blue)
  for (const side of [-1, 1]) {
    sparkle(x + space * side, y - 9, 8)
    sparkle(x + (space + 14) * side, y - 9, 3)
  }
}
sky()
c.drawImage(river, -44, 13, 552, 552)
wash(
  0,
  0,
  510,
  height,
  [
    [0, '#04172b00'],
    [0.71, '#04172b00'],
    [1, '#04172b'],
  ],
  true
)
wash(0, 0, 512, 232, [
  [0, '#04172b'],
  [0.36, '#04172be3'],
  [1, '#04172b00'],
])
wash(0, 383, 536, 173, [
  [0, '#04172b00'],
  [0.89, '#04172bd6'],
  [1, '#04172b'],
])
tag('就差一爪  /  收集', 221, 54)
caption('月光手札', 220, 130, 73)
caption('每过一幕，留下一页回忆', 220, 177, 30, gold)
caption('摘满 96 颗星，点亮 5 条尾迹', 219, 514, 26, gold)
screen(album, [13, 64, 386, 668], 573, 282, 278, -2.8, 18)
screen(story, [13, 95, 386, 607], 859, 279, 285, 3.5, 18)
await writeFile('promo/05.jpg', canvas.toBuffer('image/jpeg', 94))

sky()
c.drawImage(moon, -63, 93, 449, 449)
wash(
  0,
  0,
  387,
  height,
  [
    [0, '#05153100'],
    [0.87, '#05153100'],
    [1, '#051531'],
  ],
  true
)
wash(0, 0, 402, 230, [
  [0, '#06172d'],
  [0.49, '#06172dea'],
  [1, '#06172d00'],
])
wash(0, 411, 402, 145, [
  [0, '#06172d00'],
  [0.66, '#06172dc0'],
  [1, '#06172d'],
])
tag('就差一爪  /  挑战', 185, 56)
caption('每日九跳', 185, 134, 73)
caption('九条路，每条只跳一次', 185, 182, 30, gold)
caption('连过九关，你能拿几分？', 185, 514, 26, gold)
screen(play, [0, 0, 412, 800], 513, 278, 286.34, 0, 0)
screen(finish, [13, 170, 386, 457], 840, 278, 320, 0, 19)
await writeFile('promo/06.jpg', canvas.toBuffer('image/jpeg', 94))
