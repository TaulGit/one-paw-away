// Contact sheets let the editor check both crops without encoding the film.
import { createCanvas } from '@napi-rs/canvas'
import { mkdir, writeFile } from 'node:fs/promises'
import { play } from './takes.mjs'
import { makeView } from './view.mjs'
const samples = [6, 29, 50, 82, 118, 157, 193, 238, 287, 320, 350, 376, 430, 470, 510, 542, 579, 637]
await mkdir('.audit', { recursive: true })
for (const phone of [false, true]) {
  const { draw, painter } = await makeView(phone, 0.5)
  const w = phone ? 200 : 388,
    h = phone ? 356 : 211
  const cols = phone ? 6 : 3
  const sheet = createCanvas((w + 2) * cols, (h + 2) * Math.ceil(samples.length / cols)),
    c = sheet.getContext('2d')
  let n = 0
  for (const t of play({
    onEvent(frame, k, p, i) {
      painter.event(k, p, i)
    },
    onScene() {
      painter.clear()
    },
  })) {
    if (samples.includes(t.frame)) {
      const output = draw(t)
      c.drawImage(output, (n % cols) * (w + 2), Math.floor(n / cols) * (h + 2), w, h)
      n++
    } else {
      painter.clock += 1 / 30
      for (const fx of painter.fx) fx.life += 1 / 30
      painter.shake = 0
    }
  }
  await writeFile('.audit/film-' + (phone ? 'phone' : 'landscape') + '.jpg', sheet.toBuffer('image/jpeg', 94))
}
