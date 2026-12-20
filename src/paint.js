import { asset } from './assets.js'
import { W, H, HZ, LIMIT, clamp, position } from './physics.js'
import { chapters, trails } from './session.js'

export const spriteNames = ['idle', 'leap', 'moon', 'pair', 'ink', 'drum', 'star', 'cloud']
const TAU = Math.PI * 2
const { sin, cos, abs, max, min } = Math
const rnd = (i) => Math.abs((Math.sin(i * 131.76 + 23.52) * 1423.34) % 1)
export async function loadSprites() {
  const assets = {}
  await Promise.all(
    spriteNames.map(
      (name) =>
        new Promise((resolve, reject) => {
          const im = new Image()
          im.onload = () => {
            assets[name] = im
            resolve()
          }
          im.onerror = () => reject(Error(name))
          im.src = asset(name)
        })
    )
  )
  return assets
}

export function fit(canvas, w, h, ratio = 2) {
  const a = Math.max(1, Math.round(w * ratio)),
    b = Math.max(1, Math.round(h * ratio))
  if (canvas.width !== a || canvas.height !== b) {
    canvas.width = a
    canvas.height = b
  }
}
function path(c, x, y, r) {
  c.beginPath()
  c.arc(x, y, r, 0, TAU)
}
function dot(c, x, y, r, color) {
  path(c, x, y, r)
  c.fillStyle = color
  c.fill()
}
function ring(c, x, y, r, color, width = 1) {
  path(c, x, y, r)
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
function glow(c, x, y, r, color, intensity = 1) {
  if (intensity <= 0 || r <= 0) return
  const gr = c.createRadialGradient(x, y, 0, x, y, r)
  gr.addColorStop(0, color)
  gr.addColorStop(0.45, color + '58')
  gr.addColorStop(1, color + '00')
  c.save()
  c.globalAlpha *= intensity
  c.fillStyle = gr
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
  c.restore()
}
export function gleam(c, x, y, r, color) {
  c.save()
  c.translate(x, y)
  c.beginPath()
  c.moveTo(0, -r)
  for (let i = 0; i < 4; i++) {
    c.quadraticCurveTo(0.08 * r, -0.08 * r, r, 0)
    c.rotate(TAU / 4)
  }
  c.fillStyle = color
  c.fill()
  c.restore()
}
function sprite(c, im, x, y, w, angle = 0, flip = 1) {
  if (!im) return
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(flip, 1)
  const h = (w * im.height) / im.width
  c.drawImage(im, -w * 0.5, -h * 0.5, w, h)
  c.restore()
}
function line(c, x, y, u, v, color, width = 1) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(u, v)
  c.lineWidth = width
  c.strokeStyle = color
  c.stroke()
}
function text(c, str, x, y, size, color = '#ffefcb', face = 'sans-serif') {
  c.save()
  c.font = 'bold ' + size + 'px ' + face
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineWidth = 4
  c.strokeStyle = '#071429d4'
  c.strokeText(str, x, y)
  c.fillStyle = color
  c.fillText(str, x, y)
  c.restore()
}

// This canvas is independent of the physics viewport. No particle position affects play.
export function paintSky(c, w, h, t, type, reduced = false) {
  c.save()
  c.setTransform(c.canvas.width / w, 0, 0, c.canvas.height / h, 0, 0)
  c.clearRect(0, 0, w, h)
  if (reduced) t = 1
  const home = type === 'home',
    count = home ? 42 : Math.min(132, Math.floor((w * h) / 3950))
  for (let i = 0; i < count; i++) {
    const a = rnd(i + 12)
    const f = (rnd(56 - i) + t * (0.002 + a * 0.009)) % 1
    const x = rnd(i * 3 + 2) * w + sin(t * 0.45 + i) * (3 + 9 * a)
    const y = h * (1 - f)
    const s = (sin(i * 47 + t * (1 + a)) + 1) * 0.5
    const col = i % 4 ? '#ffe6a0' : '#aefffe'
    c.globalAlpha = (0.24 + s * 0.66) * (home ? 0.85 : 0.8) * min(1, 5 * f, 5 * (1 - f))
    if (i % 6 === 0) {
      glow(c, x, y, 7 + 5 * a, col, 0.35)
      gleam(c, x, y, (2 + 3 * s) * (0.6 + a * 0.7), col)
    } else dot(c, x, y, 0.45 + 1.15 * a, col)
  }
  if (!home) {
    // Slow, distant paper lanterns, deliberately kept outside the central aiming lane.
    for (let i = 0; i < 9; i++) {
      const a = rnd(i * 3 + 13)
      const x = (i % 2 ? w * 0.06 : w * 0.94) + sin(t * 0.21 + i * 11) * w * 0.055
      const u = (rnd(i + 32) + t * (0.011 + a * 0.009)) % 1
      const y = h * (1.05 - u * 0.84)
      c.globalAlpha = Math.min(0.62, u * 4, 3 * (1 - u))
      const r = (2.5 + 3 * a) * (w > 900 ? 1.3 : 0.8)
      glow(c, x, y, r * 4, '#ff8736', 0.63)
      c.save()
      c.translate(x, y)
      c.rotate(0.16 * sin(i + t))
      const g = c.createLinearGradient(0, -r, 0, r)
      g.addColorStop(0, '#eb4332')
      g.addColorStop(1, '#ffda65')
      c.fillStyle = g
      c.beginPath()
      c.roundRect(-r * 0.73, -r, r * 1.46, 2 * r, 1.5)
      c.fill()
      line(c, -r * 0.4, r, r * 0.4, r, '#c84c24', 1.4)
      c.restore()
    }
  }
  // A rare shooting star with a tapered tail.
  const u = (t % 8) / 1.18
  if (u < 1 && !reduced) {
    c.globalAlpha = sin(u * Math.PI) * 0.78
    const x = w * (0.77 - 0.44 * u),
      y = h * (0.015 + 0.25 * u)
    const grad = c.createLinearGradient(x, y, x + 100, y - 46)
    grad.addColorStop(0, '#fff7bd')
    grad.addColorStop(1, '#ffd87500')
    line(c, x, y, x + 100, y - 46, grad, 1.6)
    gleam(c, x, y, 5, '#fff8c8')
  }
  c.restore()
}

function rails(c, t, color) {
  for (const x of [3, W - 3]) {
    const side = x < 20 ? 1 : -1
    const grad = c.createLinearGradient(0, 0, 0, H)
    for (const [k, a] of [
      [0, '00'],
      [0.1, '66'],
      [0.45, '97'],
      [0.85, '63'],
      [1, '00'],
    ])
      grad.addColorStop(k, color + a)
    line(c, x, 8, x, H - 8, grad, 1.4)
    for (let j = 0; j < 4; j++) {
      const y = ((j / 4 + t * 0.046) % 1) * H
      const r = 14
      c.save()
      c.globalAlpha = 0.32
      c.beginPath()
      c.moveTo(x, y - r)
      c.lineTo(x + 4 * side, y)
      c.lineTo(x, y + r)
      c.strokeStyle = color
      c.lineWidth = 1.2
      c.stroke()
      c.restore()
    }
    for (const y of [34, H - 34]) gleam(c, x, y, 4, color)
  }
}
function portal(c, x, y, i, t) {
  c.save()
  c.translate(x, y)
  const color = i % 2 ? '#ff98dd' : '#70edff'
  const inside = i % 2 ? '#5c2060' : '#10376c'
  glow(c, 0, 0, 52, color, 0.65)
  dot(c, 0, 0, 25, inside)
  dot(c, 0, 0, 21, '#0b1037')
  ring(c, 0, 0, 26, color, 3)
  ring(c, 0, 0, 23, '#fff2ce', 1.5)
  ring(c, 0, 0, 30, color + '75')
  c.rotate(t * (i ? 1 : -1))
  for (let k = 0; k < 3; k++) {
    c.rotate(TAU / 3)
    c.beginPath()
    c.moveTo(2, 0)
    c.bezierCurveTo(3, 20, 22, 13, 20, -4)
    c.strokeStyle = color + 'b2'
    c.lineWidth = 1.7
    c.stroke()
    gleam(c, 26, 0, 5, '#ffedab')
    dot(c, 16, 7, 1.3, '#fff')
  }
  c.restore()
}

function dashedPath(c, nodes, color, width, pattern = [3, 8]) {
  if (!nodes?.length) return
  c.save()
  c.beginPath()
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i]
    if (!i || n.warp !== nodes[i - 1].warp) c.moveTo(n.x, n.y)
    else c.lineTo(n.x, n.y)
  }
  c.setLineDash(pattern)
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
  c.restore()
}
function ribbon(c, nodes, skin, t) {
  const start = max(1, nodes.length - 42)
  for (let layer = 0; layer < 2; layer++) {
    for (let i = start; i < nodes.length; i++) {
      const a = nodes[i - 1],
        b = nodes[i]
      if (a.warp !== b.warp) continue
      const r = 1 - (nodes.length - i) / 43,
        col = skin.need === 96 ? 'hsl(' + ((t * 102 + i * 3) % 360) + ',90%,77%)' : skin.main
      c.globalAlpha = r * (layer ? 0.85 : 0.4)
      line(c, a.x, a.y, b.x, b.y, layer ? skin.tip : col, 0.5 + (layer ? 4 : 14) * r)
      if (i % 5 === 1 && layer) {
        c.globalAlpha = r
        gleam(c, b.x + sin(i * 0.4) * 11, b.y + cos(i * 0.3) * 10, 1 + 3 * r, skin.tip)
      }
    }
  }
  c.globalAlpha = 1
}
function guides(c, f, t) {
  const l = f.level
  if (f.guideLine) {
    dashedPath(c, f.guideLine, '#fff3a5b0', 3, [5, 6])
    const pt = f.guideLine[l.move[1]]
    if (pt && !f.p.used) {
      const r = 17 + sin(t * 4) * 3
      ring(c, pt.x, pt.y, r, '#f8de81', 2)
      gleam(c, pt.x, pt.y, 8, '#fff5b3')
      text(c, '转向', clamp(pt.x, 34, W - 34), pt.y - 32, 14)
    }
  }
  const forecast = f.forecast
  if (!forecast) return
  const { nodes, p } = forecast
  const color =
    p.end === 'loss' && (p.reason === 'thorn' || p.reason === 'wake')
      ? '#ffa29a'
      : f.p.flying
        ? '#94fff3'
        : '#ffe197'
  dashedPath(c, nodes, color + '82', 1.5, [])
  for (let j = 1; j < nodes.length; j++) {
    const s = nodes[j],
      v = j / nodes.length
    if (j % 2 === 0) {
      c.globalAlpha = 0.95 - 0.45 * v
      dot(c, s.x, s.y, 4 - 1.65 * v, '#082444ca')
      dot(c, s.x, s.y, 3 - 1.65 * v, j % 4 ? '#fffaf0' : color)
    }
  }
  c.globalAlpha = 1
  if (p.end === 'loss' && (p.reason === 'thorn' || p.reason === 'wake')) {
    line(c, p.x - 5, p.y - 5, p.x + 5, p.y + 5, color, 3)
    line(c, p.x + 5, p.y - 5, p.x - 5, p.y + 5, color, 3)
  } else if (p.reach) ring(c, p.x, p.y, 9, '#ffcd6b', 2)
  else if (p.end === 'win') ring(c, l.goal.x, l.goal.y, 47 + sin(t * 6) * 2, '#fff7b4', 2.3)
  c.save()
  c.translate(f.p.x, f.p.y)
  c.rotate(f.angle)
  c.beginPath()
  c.moveTo(61, -7)
  c.lineTo(74, 0)
  c.lineTo(61, 7)
  c.lineTo(64, 0)
  c.closePath()
  c.fillStyle = '#fffbdd'
  c.strokeStyle = '#132744'
  c.lineWidth = 3
  c.stroke()
  c.fill()
  c.restore()
}

// Each short-lived effect owns a copy of its start position. The small fixed cap
// bounds both memory and overdraw on mobile, even after a long run of rebounds.
export class Painter {
  constructor(canvas, images) {
    this.c = canvas.getContext('2d')
    this.im = images
    this.clear()
  }
  clear() {
    this.fx = []
    this.shake = 0
    this.hits = {}
    this.clock = 0
  }
  event(type, p, info) {
    const data = {
      launch: ['#fff2bc', 12],
      pounce: ['#79fffc', 23],
      bank: ['#ffdfa0', 8],
      drum: ['#87fff6', 18],
      star: ['#ffd376', 20],
      warpIn: ['#75deff', 12],
      warpOut: ['#ffa5ec', 12],
      graze: ['#ffb168', 7],
      win: ['#ffde77', 55],
      loss: ['#ff8d68', 18],
      hold: ['#97fffe', 8],
    }[type]
    if (!data) return
    const [color, n] = data
    if (type === 'drum') this.hits[info] = this.clock
    if (type === 'loss' || type === 'drum') this.shake = type === 'loss' ? 4 : 2
    this.fx.push({ type: 'wave', x: p.x, y: p.y, color, life: 0, duration: 0.44 })
    if (type === 'graze') this.fx.push({ type: 'callout', x: p.x, y: p.y, color, life: 0, duration: 0.7 })
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU,
        v = 32 + Math.random() * (type === 'win' ? 280 : 135)
      this.fx.push({
        x: p.x,
        y: p.y,
        type: 'spark',
        color: i % 3 ? color : '#fff8d2',
        r: 1 + Math.random() * 4,
        vx: cos(a) * v,
        vy: sin(a) * v - (type === 'win' ? 52 : 15),
        life: 0,
        duration: 0.25 + Math.random() * (type === 'win' ? 0.93 : 0.44),
      })
    }
    if (this.fx.length > 155) this.fx.splice(0, this.fx.length - 155)
  }
  effects(c, dt, reduced) {
    for (const e of this.fx) {
      e.life += dt
      const u = e.life / e.duration
      if (u >= 1 || reduced) continue
      c.globalAlpha = 1 - u
      if (e.type === 'spark') {
        const s = e.life * (1 - 0.34 * u)
        gleam(c, e.x + e.vx * s, e.y + e.vy * s + 105 * s * s, e.r * (1 - 0.48 * u), e.color)
      } else if (e.type === 'wave') ring(c, e.x, e.y, 16 + u * 50, e.color, 3 - 2 * u)
      else text(c, '擦边', clamp(e.x, 30, W - 30), e.y - 30 - 36 * u, 14)
    }
    c.globalAlpha = 1
    this.fx = this.fx.filter((e) => e.life < e.duration)
  }
  render(f, settings, dt) {
    this.clock += dt
    const reduced = settings.reduced
    const c = this.c,
      im = this.im,
      l = f.level,
      p = f.p,
      t = reduced ? 0 : this.clock
    const skin = trails[settings.trail] || trails[0]
    c.setTransform(c.canvas.width / W, 0, 0, c.canvas.height / H, 0, 0)
    c.clearRect(0, 0, W, H)
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.save()
    if (this.shake > 0 && !reduced) {
      c.translate(sin(t * 147) * this.shake, cos(t * 101) * this.shake * 0.8)
      this.shake = max(0, this.shake - dt * 28)
    }
    rails(c, t, chapters[l.chapter].color)
    if (settings.ghost && f.ghost && !f.guideLine && p.tick < 66) {
      c.save()
      c.globalAlpha = max(0, 0.8 - p.tick / 80)
      dashedPath(c, f.ghost.nodes, '#adcde8a9', 2, [4, 7])
      if (f.ghost.closest < 104) {
        const { nearX: x, nearY: y } = f.ghost
        ring(c, x, y, 5, '#f79c79', 1.7)
        line(c, x, y, l.goal.x, l.goal.y, '#ffbc849c', 1)
      }
      c.restore()
    }
    const g = l.goal
    glow(c, g.x, g.y, 78, '#ffbd54', 0.4)
    const correct = f.forecast?.p.end === 'win'
    ring(c, g.x, g.y, 47 + sin(t * 2) * 2, correct ? '#fff6a1' : '#ffe4ab3a', correct ? 2 : 1)
    for (let j = 0; j < 6; j++) {
      const a = (j / 6) * TAU + t * 0.36
      gleam(c, g.x + cos(a) * 48, g.y + sin(a) * 48, 2 + sin(t * 2 + j) * 1.5, '#ffefa7')
    }
    const face = g.x > W * 0.5 ? 1 : -1
    if (p.end !== 'win') sprite(c, im.moon, g.x + 3 * face, g.y - 2 + sin(t * 2) * 2, 81, 0, face)
    if (l.quiet && p.end !== 'win') {
      ring(c, g.x, g.y, 34 + l.band * 0.5, '#ffcc5c35', l.band)
      ring(c, g.x, g.y, 34 + l.band, '#ffdc78', 1.6)
      ring(c, g.x, g.y, 34, '#ff6a5c', 3)
      dot(c, g.x, g.y, 33, '#ff453917')
      for (let j = 0; j < 2; j++)
        text(c, 'z', g.x + 15 + j * 13, g.y - 12 - j * 13 + sin(t * 2 + j) * 3, 16 + 3 * j)
    }
    if (l.gates.length) {
      for (let i = 0; i < l.gates.length; i += 2)
        dashedPath(c, [l.gates[i], l.gates[i + 1]], '#b2adff54', 1.4, [2, 8])
      l.gates.forEach((q, i) => portal(c, q.x, q.y, i, t))
    }
    l.props.forEach((o, i) => {
      const { x, y } = position(o, p.tick)
      if (o.period) {
        c.save()
        c.setLineDash([3, 6])
        line(c, o.x - o.dx, o.y - o.dy, o.x + o.dx, o.y + o.dy, '#ffab9784', 1.6)
        c.restore()
        for (const k of [-1, 1]) ring(c, o.x + k * o.dx, o.y + k * o.dy, 3, '#ff967a', 1.4)
        if (f.forecast) {
          const q = position(o, f.forecast.p.tick)
          ring(c, q.x, q.y, o.r, '#fc746554')
        }
      }
      if (o.kind === 'drum') {
        const a = this.clock - (this.hits[i] ?? -5)
        glow(c, x, y, o.r * 1.46, '#4ff8f5', 0.5)
        sprite(
          c,
          im.drum,
          x,
          y,
          o.r * 2.05,
          sin(t * 1.4 + i) * 0.14 + (a < 0.42 && !reduced ? sin(a * 28) * (0.42 - a) : 0)
        )
      } else {
        glow(c, x, y, o.r * 1.65, '#ff4940', 0.42)
        sprite(c, im.ink, x, y, o.r * 2.14, sin(t * 2 + i * 3) * 0.095)
        if (!reduced)
          for (let j = 0; j < 4; j++) {
            const a = t * 0.5 + j * 1.6 + i
            dot(c, x + cos(a) * (o.r + 5), y + sin(a) * (o.r + 5), 0.7 + abs(sin(t + j)), '#ff774e')
          }
      }
    })
    l.stars.forEach((s, i) => {
      if (p.collected & (1 << i)) return
      const y = s.y + sin(t * 2.6 + i) * 2,
        r = 29 + sin(t * 3 + i) * 2
      glow(c, s.x, y, r, '#ffbb37', 0.61)
      sprite(c, im.star, s.x, y, 27, sin(t * 2 + i) * 0.09)
      gleam(c, s.x + 10, y - 10, 2 + sin(t * 4 + i) * 1.6, '#fffabe')
    })
    if (f.phase === 'hold' || f.phase === 'reach') {
      c.fillStyle = f.phase === 'reach' ? '#27132825' : '#0015303c'
      c.fillRect(0, 0, W, H)
    }
    guides(c, f, t)
    const { start } = l
    const idle = !p.flying
    c.save()
    c.globalAlpha = idle ? 1 : max(0.26, 1 - p.tick / 45)
    sprite(c, im.cloud, start.x, start.y + 40, 96)
    c.restore()
    if (idle) {
      const facing = (!f.forecast ? g.x >= start.x : cos(f.angle) > 0) ? 1 : -1
      sprite(c, im.idle, p.x, p.y - 4 + sin(t * 3) * 1.6, 74, 0, facing)
      if (!l.id && f.phase === 'ready' && f.practice && !f.guide) {
        const u = reduced ? 0.6 : (t * 0.59) % 1
        const a = l.move[0]
        for (let i = 0; i < 7; i++) {
          const r = 54 + i * 14
          const alpha = 0.16 + 0.75 * max(0, 1 - abs(i - u * 8) / 2)
          c.globalAlpha = alpha
          dot(c, p.x + r * cos(a), p.y + r * sin(a), 3, '#fff2b6')
        }
        c.globalAlpha = 1
        arrowHand(c, p.x + 87 + cos(a) * u * 83, p.y - 30 + sin(a) * u * 83, u)
      }
    } else {
      ribbon(c, f.nodes, skin, t)
      if (p.end === 'win') {
        const u = min(1, f.resultAge * 3.3)
        glow(c, g.x, g.y, 102, '#ffca54', 0.66)
        sprite(c, im.pair, g.x, g.y + 7 - 16 * sin(u * Math.PI), 99)
        for (let j = 0; j < 3; j++)
          heart(c, g.x + 32 * (j - 1), g.y - 43 + sin(j + t * 3) * 3 - (j === 1 ? 10 : 0), j === 1 ? 7 : 5)
      } else {
        const flip = p.vx < 0 ? -1 : 1
        const angle = flip * Math.atan2(p.vy, abs(p.vx)) * 0.79
        c.save()
        if (p.end === 'loss') c.globalAlpha = max(0, 1 - f.resultAge * 3)
        glow(c, p.x, p.y, 39, skin.tip, 0.24)
        sprite(c, im.leap, p.x, p.y, 63, angle, flip)
        c.restore()
      }
      if (f.phase === 'hold') {
        ring(c, p.x, p.y, 39, '#99ffed', 1.75)
        ring(c, p.x, p.y, 43 + sin(t * 3) * 2, '#bcffec64')
        for (let k = 0; k < 8; k++) {
          const a = t + (k * TAU) / 8
          gleam(c, p.x + cos(a) * 39, p.y + sin(a) * 39, 3.8, '#95ffed')
        }
      }
      if (f.phase === 'reach') {
        const k = 1 - f.window / f.allowance
        line(c, p.x, p.y, g.x, g.y, '#ffbc6399', 6)
        line(c, p.x, p.y, g.x, g.y, '#fffac0', 1.6)
        gleam(c, (g.x + p.x) * 0.5, (g.y + p.y) * 0.5, 8 + 3 * sin(k * 16), '#ffe481')
        const a = -Math.PI / 2
        glow(c, p.x, p.y, 84, '#ffb44f', 0.38)
        c.beginPath()
        c.arc(p.x, p.y, 47, a, a + (TAU * f.window) / f.allowance)
        c.strokeStyle = '#ffde70'
        c.lineWidth = 5
        c.stroke()
        const tx = clamp((p.x + g.x) * 0.5, 91, W - 91),
          ty = p.y > 235 ? p.y - 83 : p.y + 100
        text(c, '点一下，伸爪！', tx, ty, 22, '#ffe795', 'Brush, sans-serif')
        text(c, '只差 ' + max(0.1, p.closest / 26).toFixed(1) + ' 爪', tx, ty + 27, 15)
      }
      if (p.flying && !p.end && p.tick > 3 * HZ) {
        const u = (LIMIT - p.tick) / (2 * HZ)
        line(c, 110, H - 8, 310, H - 8, '#172033', 4)
        line(c, 110, H - 8, 110 + 200 * u, H - 8, '#ffbc76', 3)
      }
    }
    this.effects(c, dt, reduced)
    c.restore()
  }
}

function heart(c, x, y, r) {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  c.beginPath()
  c.moveTo(0, 1)
  c.bezierCurveTo(-2, -0.27, -0.7, -1.42, 0, -0.55)
  c.bezierCurveTo(0.7, -1.42, 2, -0.27, 0, 1)
  c.fillStyle = '#ff7360'
  c.strokeStyle = '#ffe7b5'
  c.lineWidth = 0.16
  c.stroke()
  c.fill()
  c.restore()
}

function arrowHand(c, x, y, u) {
  c.save()
  c.globalAlpha = min(1, u * 8, (1 - u) * 8)
  c.translate(x, y)
  ring(c, 0, 0, 11 + u * 9, '#fff7c0aa', 2)
  c.rotate(-0.23)
  c.beginPath()
  c.moveTo(0, 15)
  c.lineTo(0, 2)
  c.bezierCurveTo(0, -4, 7, -4, 7, 1)
  c.lineTo(7, 9)
  c.quadraticCurveTo(11, 6, 13, 10)
  c.quadraticCurveTo(18, 8, 19, 12)
  c.quadraticCurveTo(25, 11, 25, 17)
  c.lineTo(22, 32)
  c.lineTo(6, 32)
  c.lineTo(-8, 18)
  c.quadraticCurveTo(-11, 10, -3, 14)
  c.closePath()
  c.lineWidth = 2
  c.strokeStyle = '#10273f'
  c.stroke()
  c.fillStyle = '#fff2cf'
  c.fill()
  c.restore()
}
