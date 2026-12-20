// Two compositions share one replay. The landscape camera follows the jumping
// cat, while the phone version keeps the whole board visible up to the catch.
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas'
import { Painter, spriteNames, paintSky, gleam } from '../../src/paint.js'
import { blend, clamp, smooth, fps } from './takes.mjs'

const ink = '#061631',
  cream = '#fff1ce',
  gold = '#ffce74',
  red = '#ffac83',
  mint = '#98f8e8'
const { sin, cos, PI } = Math
const TAU = 2 * PI
const easeBack = (n) => 1 - Math.pow(1 - clamp(n), 3) * cos(5 * clamp(n))
function arc(c, x, y, r, color, w = 1, fraction = 1) {
  c.beginPath()
  c.arc(x, y, r, -PI / 2, -PI / 2 + TAU * fraction)
  c.lineWidth = w
  c.strokeStyle = color
  c.stroke()
}
function label(c, s, x, y, size, color = cream, align = 'center') {
  c.save()
  c.font = size + 'px Brush'
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.textAlign = align
  c.textBaseline = 'middle'
  c.strokeStyle = ink
  c.lineWidth = size * 0.108
  c.shadowColor = '#00142cd9'
  c.shadowBlur = size * 0.14
  c.shadowOffsetY = size * 0.07
  c.strokeText(s, x, y)
  c.shadowColor = 'transparent'
  c.fillStyle = color
  c.fillText(s, x, y)
  c.restore()
}
function gesture(c, x, y, k, u, tap = false) {
  c.save()
  c.translate(x, y)
  c.scale(k, k)
  const t = tap ? u : u * 0.45
  c.globalAlpha = 1 - smooth((u - 0.6) / 0.39)
  c.lineCap = 'round'
  arc(c, 0, 0, 16 + 28 * t, cream + '88', 1.8)
  arc(c, 0, 0, 12 + 13 * t, cream, 2.6)
  if (tap)
    for (let j = 0; j < 8; j++) {
      const a = (TAU * j) / 8,
        r = t * 34 + 22
      gleam(c, cos(a) * r, sin(a) * r, (1 - t) * 6, gold)
    }
  c.rotate(-0.3)
  c.beginPath()
  c.moveTo(-3, 20)
  c.lineTo(-3, 0)
  c.bezierCurveTo(-3, -7, 7, -7, 7, 0)
  c.lineTo(7, 10)
  c.quadraticCurveTo(12, 5, 16, 11)
  c.quadraticCurveTo(22, 7, 24, 13)
  c.quadraticCurveTo(32, 11, 32, 19)
  c.lineTo(28, 36)
  c.lineTo(6, 36)
  c.lineTo(-10, 21)
  c.bezierCurveTo(-17, 14, -8, 10, -3, 20)
  c.closePath()
  c.lineJoin = 'round'
  c.lineWidth = 3
  c.strokeStyle = ink
  c.stroke()
  c.fillStyle = '#fff8db'
  c.fill()
  c.restore()
}
function caption(take) {
  const { id, f, end, hold, reach, shot } = take
  if (end != null) {
    if (id === 0) return ['嘘，惊醒它了！', red]
    if (id === 1) return ['慢了一步……', red]
    if (id === 2) return ['刚好，牵住了！', gold]
    return ['小满，回家啦！', gold]
  }
  if (reach != null) return ['', gold]
  if (id === 0) return ['碰到月牙就赢了吗？', cream]
  if (id === 1) return ['换条路，擦过金环', cream]
  if (id === 2) return ['金圈亮起，点一下', gold]
  if (f.phase === 'hold') return ['空中停住，滑动改向', mint]
  if (hold !== null && hold >= shot.hold) return ['再扑一次！', mint]
  return ['最后一关，只有 0.66 秒', cream]
}
function vignette(c, w, h) {
  const shade = c.createLinearGradient(0, 0, 0, h)
  shade.addColorStop(0, '#011326ce')
  shade.addColorStop(0.19, '#09152700')
  shade.addColorStop(0.76, '#08122500')
  shade.addColorStop(1, '#041227e0')
  c.fillStyle = shade
  c.fillRect(0, 0, w, h)
}
function flare(c, x, y, r, alpha) {
  if (alpha <= 0) return
  c.save()
  c.globalAlpha *= alpha
  const gradient = c.createRadialGradient(x, y, 0, x, y, r)
  gradient.addColorStop(0, '#fff9c6')
  gradient.addColorStop(0.18, '#ffc78398')
  gradient.addColorStop(1, '#ffd89900')
  c.fillStyle = gradient
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
  c.restore()
}
function burst(c, x, y, m, t) {
  if (t < 0 || t > 1.7) return
  c.save()
  for (let j = 0; j < 42; j++) {
    const a = j * 2.462 + 0.2,
      age = t - (j % 6) * 0.043
    if (age < 0) continue
    const r = (30 + (j % 8) * 11) * (1 - Math.exp(-2.8 * age))
    const u = x + cos(a) * r * m,
      v = y + (sin(a) * r + 46 * age * age - 49 * age) * m
    c.globalAlpha = clamp(1 - age * 0.79)
    gleam(
      c,
      u,
      v,
      m * (0.9 + (j % 6) * 0.7) * (0.8 + 0.2 * sin(8 * t + j)),
      j % 4 === 0 ? '#fff9d6' : j % 3 === 0 ? '#ff9f86' : '#ffe193'
    )
  }
  c.restore()
}
async function images() {
  const result = {}
  if (!GlobalFonts.registerFromPath('art/font/MaShanZheng-Regular.ttf', 'Brush'))
    throw Error('Missing Brush font')
  await Promise.all(
    [...spriteNames, 'home', 'wide', 'sky0', 'sky3'].map(async (name) => {
      result[name] = await loadImage('assets/' + name + '.webp')
    })
  )
  return result
}
export async function makeView(phone, scale = 1) {
  const art = await images()
  const w = phone ? 540 : 1024,
    h = phone ? 960 : 556
  const actual = phone ? scale * 2 : scale
  const canvas = createCanvas(Math.round(w * actual), Math.round(h * actual))
  const c = canvas.getContext('2d')
  const board = createCanvas(1260, 1800)
  const painter = new Painter(board, art)
  const sky = createCanvas(canvas.width, canvas.height)
  const skyContext = sky.getContext('2d')
  function dust(frame, type = 'play') {
    paintSky(skyContext, w, h, frame / fps, type)
    c.drawImage(sky, 0, 0, w, h)
  }
  function draw(take) {
    const { id, frame, i, shot, f, drag, end, reach, tap } = take
    c.resetTransform()
    c.clearRect(0, 0, canvas.width, canvas.height)
    c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
    c.imageSmoothingEnabled = true
    c.imageSmoothingQuality = 'high'
    if (id === 4) {
      const bg = phone ? art.home : art.wide
      const mag = Math.max(w / bg.width, h / bg.height)
      c.drawImage(bg, (w - mag * bg.width) / 2, (h - mag * bg.height) / 2, bg.width * mag, bg.height * mag)
      dust(frame, 'home')
      const t = smooth((i - 5) / 13)
      c.globalAlpha = t
      label(c, '轻爪试炼', phone ? 270 : 249, (phone ? 712 : 324) + (1 - t) * 14, phone ? 45 : 54, gold)
      label(c, '悄悄靠近，别吵醒小满', phone ? 270 : 250, phone ? 782 : 389, phone ? 30 : 29)
      c.globalAlpha = 1
      flare(c, w * 0.54, h * 0.4, w * 0.87, 0.73 * (1 - smooth(i / 9)))
      return canvas
    }

    const level = f.level,
      p = f.p,
      g = level.goal
    const last = id === 3
    const win = p.end === 'win'
    const near = smooth((g.y + 212 - p.y) / 183)
    const rest = end === null ? 0 : smooth(end / 14)
    const finish = win ? rest : 0
    const target = blend(210, (p.x + g.x) / 2, near * 0.32)
    const lens = last ? 2.16 : 2.56
    const pullback = last && !phone ? smooth((337 - p.y) / 89) * smooth((p.y - 174) / 46) : 0
    const zoom = phone
      ? (w / 420) * (1 + 0.21 * near + 0.49 * finish)
      : blend(blend(blend(2.59, lens, near), 3.52, finish), 2.2, pullback)
    const centerX = blend(target, g.x, finish)
    const centerY = phone
      ? blend(300, g.y + 31, near * 0.38 + finish * 0.52)
      : blend(
          blend(
            Math.max(p.y - (last ? 54 : 36), blend(p.y - (last ? 20 : 26), g.y + (last ? 61 : 32), near)),
            g.y + 5,
            finish
          ),
          184,
          pullback
        )
    const dx = w * 0.5 - centerX * zoom
    const dy = h * 0.5 - centerY * zoom
    const goalX = dx + g.x * zoom,
      goalY = dy + g.y * zoom
    const bg = art['sky' + level.chapter]
    const bgs = phone ? Math.max(w / bg.width, h / bg.height) : w / bg.width
    const by = phone ? (h - bg.height * bgs) / 2 : -(bg.height * bgs - h) * clamp((centerY + 28) / 695)
    c.drawImage(bg, 0, by, w, bg.height * bgs)
    c.fillStyle = '#04162d43'
    c.fillRect(0, 0, w, h)
    dust(frame)
    vignette(c, w, h)
    painter.render(f, { ghost: true, trail: [0, 1, 2, 4][id] }, 1 / fps)
    c.drawImage(board, dx, dy, 420 * zoom, 600 * zoom)
    if (win) {
      burst(c, goalX, goalY, zoom, end / fps)
      flare(c, goalX, goalY, zoom * 130, 0.62 * (1 - smooth(end / 9)))
    }
    const tag = '轻爪试炼   /   ' + level.name
    label(c, tag, phone ? w / 2 : 35, phone ? 43 : 37, phone ? 26 : 24, '#bdece6', phone ? 'center' : 'left')
    if (id < 3) {
      const number = ['第一次', '第二次', '第三次'][id]
      label(
        c,
        number,
        phone ? w / 2 : w - 32,
        phone ? 84 : 40,
        phone ? 23 : 25,
        gold,
        phone ? 'center' : 'right'
      )
    } else {
      label(
        c,
        '终 章',
        phone ? w / 2 : w - 32,
        phone ? 84 : 40,
        phone ? 23 : 25,
        gold,
        phone ? 'center' : 'right'
      )
    }

    const [title, color] = caption(take)
    if (title) {
      const t = end === null ? smooth((i + 5) / 11) : easeBack(end / 12)
      c.save()
      c.globalAlpha = clamp(t) * smooth((shot.frames - i) / 6)
      c.translate(w / 2, (phone ? 850 : 483) + (1 - t) * 18)
      if (end !== null) c.scale(0.76 + 0.24 * t, 0.76 + 0.24 * t)
      const size = end === null ? (phone ? 38 : 46) : phone ? 49 : 62
      label(c, title, 0, 0, size, color)
      c.restore()
    }
    if (end != null && !win) {
      const line = id === 0 ? '避开红圈，别撞醒小满' : '只差 ' + (p.closest / 26).toFixed(1) + ' 爪'
      c.globalAlpha = smooth((end - 4) / 8) * smooth((shot.frames - i) / 6)
      label(c, line, w / 2, phone ? 908 : 536, phone ? 25 : 23)
      c.globalAlpha = 1
    }
    if (drag) {
      const size = phone ? 1.15 : 1.25
      const x = phone ? (drag.turn ? w * 0.49 : last ? w * 0.65 : w * 0.55) : drag.turn ? w * 0.52 : w * 0.67
      const y = phone ? (drag.turn ? h * 0.68 : h * 0.77) : drag.turn ? h * 0.64 : h * 0.7
      const l = (phone ? 126 : 110) * drag.u
      gesture(c, x + l * cos(drag.angle), y + l * sin(drag.angle), size, drag.u)
    }
    if (reach !== null && end === null) {
      const cx = phone ? 270 : last ? 144 : 831,
        cy = phone ? 829 : 282
      const sec = Math.max(0, f.window)
      arc(c, cx, cy, phone ? 45 : 51, ink + 'ab', 7)
      arc(c, cx, cy, phone ? 45 : 51, gold, 6, sec / f.allowance)
      label(c, sec.toFixed(2), cx, cy, phone ? 28 : 33, gold)
      label(c, '秒', cx, cy + (phone ? 68 : 77), 24)
      if (shot.tapAfter && shot.tapAfter - reach <= 7) {
        const k = (shot.tapAfter - reach) / 7
        gesture(c, phone ? 391 : last ? 215 : 727, (phone ? 795 : 361) + 25 * k, 1.3, 0)
      }
    }
    if (tap !== null && tap < 13)
      gesture(c, phone ? 391 : last ? 215 : 727, phone ? 795 : 361, 1.3, tap / 13, true)
    if (id < 2) {
      const fade = 1 - smooth((shot.frames - i) / 6)
      if (fade > 0) {
        c.fillStyle = 'rgba(3,14,33,' + fade * 0.82 + ')'
        c.fillRect(0, 0, w, h)
      }
    }
    if (id >= 2 && shot.frames - i <= 8)
      flare(c, goalX, goalY, w * 0.9, 0.92 * (1 - smooth((shot.frames - i) / 8)))
    return canvas
  }
  return { canvas, draw, painter }
}
