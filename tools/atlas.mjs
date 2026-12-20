import sharp from 'sharp'
import { mkdir, copyFile } from 'node:fs/promises'
await mkdir('assets', { recursive: true })
await mkdir('platform', { recursive: true })
const source = (name) => sharp('art/' + name + '.png')
async function exportImage(img, id, quality = 87) {
  const meta = await img.webp({ quality, alphaQuality: 100, effort: 5 }).toFile('assets/' + id + '.webp')
  console.log(id, meta.width + 'x' + meta.height, Math.round(meta.size / 1024) + ' KiB')
}
for (const name of ['home', 'wide', 'night'])
  await exportImage(source(name), name, name === 'night' ? 85 : 90)
const cells = {
  cats: [
    ['idle', 36, 105, 556, 433, 240],
    ['leap', 645, 108, 601, 400, 240],
    ['moon', 31, 639, 555, 566, 272],
    ['pair', 616, 681, 629, 479, 400],
  ],
  objects: [
    ['ink', 18, 18, 585, 599, 252],
    ['drum', 635, 34, 586, 586, 256],
    ['star', 67, 664, 487, 520, 144],
    ['cloud', 580, 692, 662, 549, 320],
  ],
}
for (const [sheet, regions] of Object.entries(cells)) {
  if (!(await source(sheet).metadata()).hasAlpha) throw Error('Missing alpha in ' + sheet)
  for (const [name, left, top, width, height, res] of regions) {
    const extracted = await source(sheet).extract({ left, top, width, height }).png().toBuffer()
    await exportImage(sharp(extracted).trim({ threshold: 9 }).resize(res), name, 94)
  }
}
for (let i = 0; i < 4; i++) {
  const left = [2, 446, 890, 1333][i]
  await exportImage(source('skies').extract({ left, top: 0, width: 438, height: 887 }), 'sky' + i, 91)
  await exportImage(
    source('postcards').extract({
      left: (i % 2) * 627 + 4,
      top: (i >> 1) * 627 + 4,
      width: 619,
      height: 619,
    }),
    'post' + i,
    88
  )
}
// Export the upload-ready icon as well as the much smaller web app favicon.
const icon = await source('icon').resize(480, 480).png({ compressionLevel: 9 }).toFile('platform/icon.png')
if (icon.size > 1024 * 1024) throw Error('Entry icon exceeds 1 MiB')
await source('icon').resize(128).png().toFile('assets/icon.png')
await source('wide').resize(1600, 900).jpeg({ quality: 93, mozjpeg: true }).toFile('platform/cover.jpg')
await copyFile('art/font/OFL.txt', 'assets/OFL.txt')
