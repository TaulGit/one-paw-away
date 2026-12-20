// Rebuild the README views using the same isolated rendering fixtures as the kit.
import { execFileSync } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'
const chapters = ['first', 'turn', 'reach', 'result']
const drill = ['help', 'lessonWait', 'lessonWin']
const spec = (id) => id + '-390-844'
const shots = ['home-1366-768', 'play-1280-720', ...[...chapters, ...drill].map(spec)]
execFileSync(process.execPath, ['tools/proof.mjs', '--dist', ...shots], {
  windowsHide: true,
  stdio: 'inherit',
})
await mkdir('docs', { recursive: true })
async function strip(names, w, h, filename) {
  const panels = await Promise.all(
    names.map(async (id, i) => ({
      input: await sharp('.audit/' + spec(id) + '.png')
        .resize(w)
        .png()
        .toBuffer(),
      left: i * (w + 8),
      top: 0,
    }))
  )
  await sharp({
    create: { width: (w + 8) * names.length - 8, height: h, channels: 3, background: '#06182f' },
  })
    .composite(panels)
    .jpeg({ quality: 92 })
    .toFile('docs/' + filename + '.jpg')
}
await strip(chapters, 390, 844, 'gameplay')
await strip(drill, 312, 676, 'lesson')
for (const [spec, name] of [
  [shots[0], 'home'],
  [shots[1], 'desktop'],
])
  await sharp('.audit/' + spec + '.png')
    .jpeg({ quality: 92 })
    .toFile('docs/' + name + '.jpg')
