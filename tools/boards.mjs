import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'
import { writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { Painter, spriteNames, paintSky } from '../src/paint.js'
import { Flight } from '../src/session.js'
import { levels } from '../src/levels.js'
import { W, H, HZ } from '../src/physics.js'
mkdirSync('.audit', { recursive: true })
if (existsSync('art/font/MaShanZheng-Regular.ttf'))
  GlobalFonts.registerFromPath('art/font/MaShanZheng-Regular.ttf', 'Brush')
const images = {}
for (const id of [...spriteNames, 'sky0', 'sky1', 'sky2', 'sky3'])
  images[id] = await loadImage('assets/' + id + '.webp')
const ids = process.argv.slice(2).map(Number)
if (!ids.length) ids.push(1, 10, 22, 32)
const width = ids.length <= 4 ? 350 : 194,
  height = Math.round(width * 1.73)
const cols = ids.length <= 4 ? ids.length : 8
const sheet = createCanvas(cols * width, Math.ceil(ids.length / cols) * height)
const s = sheet.getContext('2d')
for (const [i, id] of ids.entries()) {
  const level = levels[id - 1]
  const c = createCanvas(840, 1200)
  const paint = new Painter(c, images)
  const f = new Flight(level, { onEvent: (...args) => paint.event(...args) })
  if (ids.length <= 4) {
    if (i === 1 || i === 2) {
      f.fire(level.move[0])
      while (f.p.tick < (level.move[1] || 80) && !f.p.end) f.update(1 / HZ)
      if (i === 2) {
        f.begin()
        f.aim(level.move[2])
      }
    } else if (i === 3) {
      f.begin()
      f.aim(level.move[0])
    }
  }
  paint.clock = 1
  paint.render(f, { trail: i % 4 }, 0.01)
  const x = (i % cols) * width,
    y = Math.floor(i / cols) * height
  const back = createCanvas(width * 2, height * 2),
    b = back.getContext('2d')
  b.drawImage(images['sky' + level.chapter], 0, 0, width * 2, height * 2)
  b.fillStyle = '#01122926'
  b.fillRect(0, 0, width * 2, height * 2)
  const particles = createCanvas(width * 2, height * 2)
  paintSky(particles.getContext('2d'), W, 727, 1, 'play')
  b.drawImage(particles, 0, 0)
  s.drawImage(back, x, y, width, height)
  s.drawImage(c, x, y + width * 0.139, width, (width * H) / W)
  s.font = 'bold ' + width * 0.067 + 'px Brush'
  s.textAlign = 'center'
  s.fillStyle = '#ffeaba'
  s.fillText(String(id).padStart(2, '0') + '  ' + level.name, x + width * 0.5, y + 0.095 * width)
}
writeFileSync('.audit/boards.png', sheet.toBuffer('image/png'))
