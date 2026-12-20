import { levels } from './levels.js'
import {
  W,
  HZ,
  ready,
  launch,
  step,
  reach,
  sample,
  trace,
  preview,
  tally,
  starsCount,
  dist,
  offset,
  degrees,
  clamp,
} from './physics.js'

export const chapters = [
  {
    name: '灯河',
    title: '那晚的许愿灯',
    color: '#77e6f0',
    text: '小满说，等最后一盏灯熄了，我们就回家。我只低头系了一下围巾，再抬头，它已经坐在月牙上。',
  },
  {
    name: '竹海',
    title: '隔着一片竹海',
    color: '#8ff5c1',
    text: '鼓声太响，我听不见小满。直到一只萤火虫停在铃铛上，跟着它的光，我看见了围巾另一头的线。',
  },
  {
    name: '云阙',
    title: '线的另一头',
    color: '#deb5ff',
    text: '线那头也传来一声铃响。原来每次我往上扑，小满也在用力往下够。我们都以为，是自己差了一点点。',
  },
  {
    name: '破晓',
    title: '这次，一起跳',
    color: '#ffbc8b',
    text: '天快亮了。我数到三，我们一起松开爪，落回那片温热的瓦上。最后一盏灯刚好熄灭。',
  },
]
export const trails = [
  { name: '灯火', need: 0, main: '#ff934b', tip: '#fff5a4' },
  { name: '流萤', need: 12, main: '#25c9a3', tip: '#dbff99' },
  { name: '紫藤', need: 32, main: '#af78ff', tip: '#ffcdfb' },
  { name: '朝霞', need: 60, main: '#ff5866', tip: '#fff2c0' },
  { name: '银河', need: 96, main: '#5bcaff', tip: '#ffffff' },
]

export function dayCode(now = Date.now()) {
  return new Date(now + 28800000).toISOString().slice(0, 10)
}

// Everyone gets the same nine boards each day. Mirroring is a physics symmetry.
export function dailyLevels(day) {
  let n = Number(day.replaceAll('-', '')) ^ 0xaa32e
  function random() {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
  const ids = []
  for (const [base, size] of [
    [0, 4],
    [4, 4],
    [8, 4],
    [12, 4],
    [16, 4],
    [20, 4],
    [24, 3],
    [27, 3],
    [30, 2],
  ]) {
    ids.push(base + Math.floor(random() * size))
  }
  const flip = (p) => ({ ...p, x: W - p.x, ...(p.dx ? { dx: -p.dx } : {}) })
  return ids.map((id) => {
    const l = levels[id]
    if (random() < 0.5) return l
    return {
      ...l,
      mirror: true,
      start: flip(l.start),
      goal: flip(l.goal),
      stars: l.stars.map(flip),
      gates: l.gates.map(flip),
      props: l.props.map(flip),
      move: l.move.map((v, i) => (i === 1 ? v : Math.PI - v)),
    }
  })
}

export class NineLeaps {
  constructor(day = dayCode()) {
    this.day = day
    this.levels = dailyLevels(day)
    this.results = []
    this.streak = 0
    this.score = 0
  }
  get level() {
    return this.levels[this.results.length]
  }
  get done() {
    return this.results.length === this.levels.length
  }
  settle(flight) {
    if (this.done || !flight.p.end || flight.level !== this.level || flight.guide || flight.replay)
      return null
    const p = flight.p,
      points = tally(p, this.streak)
    const won = p.end === 'win'
    this.results.push({ ...points, won, count: won ? starsCount(p.collected) : 0 })
    this.score += points.total
    this.streak = won ? this.streak + 1 : 0
    return points
  }
}

export const REACH_TIME = 1.08
export const isAiming = (phase) => phase === 'aim' || phase === 'hold'

export class Flight {
  constructor(
    level,
    { practice = true, ghost = null, guide = false, replay = null, slow = false, onEvent } = {}
  ) {
    this.level = level
    this.practice = practice
    this.ghost = ghost
    this.guide = practice && !replay && guide
    this.slow = practice && slow
    this.replay = replay
    this.onEvent = onEvent
    this.p = ready(level)
    this.phase = 'ready'
    this.time = 0
    this.resultAge = 0
    this.window = 0
    this.allowance = (level.seconds || REACH_TIME) * (this.slow ? 1.25 : 1)
    this.accum = 0
    this.rawAngle = this.angle = -Math.PI / 2
    this.nodes = [sample(this.p)]
    this.actions = []
    this.forecast = null
    this.mark = null
    this.autoPaused = false
    this.notify = this.notify.bind(this)
    this.guideLine = this.guide ? trace(this.level, this.level.move, !!level.quiet).nodes : null
    if (replay) this.fire(replay.move[0])
  }
  notify(name, p, detail) {
    if (name === 'reach') {
      this.phase = 'reach'
      this.window = this.allowance
    } else if (name === 'win' || name === 'loss') {
      this.phase = name
      this.forecast = null
      this.resultAge = 0
    }
    this.onEvent?.(name, p, detail)
  }
  grasp() {
    if (this.phase !== 'reach') return false
    return reach(this.p, this.notify)
  }
  begin() {
    if (this.replay || this.p.end) return false
    if (this.phase === 'reach') return this.grasp()
    if (this.p.used) return false
    if (this.p.flying) {
      if (this.phase !== 'hold') {
        this.notify('hold', this.p)
        this.phase = 'hold'
        this.rawAngle = this.angle = Math.atan2(this.p.vy, this.p.vx)
        this.accum = 0
      }
    } else this.phase = 'aim'
    return true
  }
  cancelAim() {
    if (this.phase === 'aim') this.phase = 'ready'
    if (!this.p.flying) this.forecast = null
  }
  resume() {
    if (this.phase === 'hold') {
      this.phase = 'fly'
      this.forecast = null
      this.autoPaused = true
    }
  }
  aim(angle) {
    if (!isAiming(this.phase)) return
    // A voluntary guide magnetizes close angles. The first tutorial shot is generous.
    this.rawAngle = angle
    const target = this.level.move[this.p.flying ? 2 : 0]
    const strength = this.guide ? 10 : this.practice && !this.level.id ? 6 : 0
    this.angle =
      Number.isFinite(target) && strength && Math.abs(offset(angle, target)) < degrees(strength)
        ? target
        : angle
    this.forecast = preview(
      this.level,
      this.p,
      this.angle,
      this.guide ? 330 : this.practice && this.level.id < 3 ? 215 : 130
    )
  }
  fire(angle = this.angle) {
    if (this.p.end || !Number.isFinite(angle)) return false
    const first = !this.p.flying
    if (!launch(this.p, angle)) return false
    this.actions.push(...(first ? [angle] : [this.p.tick, angle]))
    this.phase = 'fly'
    this.forecast = null
    this.accum = 0
    this.notify(first ? 'launch' : 'pounce', this.p)
    return true
  }
  update(dt) {
    this.time += dt
    if (this.p.end) {
      this.resultAge += dt
      return
    }
    if (this.phase === 'reach') {
      this.window -= dt
      if (this.replay && this.window < this.allowance - 0.38 && this.replay.grasp !== false) this.grasp()
      else if (this.window <= 0) {
        this.p.reach = false
        this.phase = 'fly'
        if (this.level.quiet) {
          this.p.end = 'loss'
          this.p.reason = 'late'
          this.notify('loss', this.p, 'late')
        } else this.notify('late', this.p)
      }
      return
    }
    if (this.phase !== 'fly') return
    const p = this.p
    let pace = this.slow ? 0.72 : 1
    if (dist(this.level.goal, p) < 98 && !p.missed) pace *= 0.68
    this.accum += dt * HZ * pace
    while (this.accum >= 1 && this.phase === 'fly') {
      const move = this.replay?.move || (this.guide && this.level.move)
      if (move && p.tick === move[1] && !p.used && !this.autoPaused) {
        if (this.replay) {
          const debt = this.accum
          this.fire(move[2])
          this.accum = debt
        } else if (dist(this.guideLine[p.tick], p) < 28) {
          this.autoPaused = true
          this.begin()
          this.aim(move[2])
          break
        }
      }
      this.accum--
      step(this.level, p, this.notify)
      this.nodes.push(sample(p))
    }
  }
}

export function missText(p) {
  if (p.reason === 'wake') return '嘘，惊醒它了'
  if (p.reason === 'late') return '慢了一步'
  if (p.closest <= 26) return '只差 ' + Math.max(0.1, p.closest / 26).toFixed(1) + ' 爪'
  if (p.closest < 104) return '还差 ' + (p.closest / 26).toFixed(1) + ' 爪'
  return (
    { thorn: '碰到乌云了', low: '掉进云海了', high: '扑得太高了', faded: '星光用尽了' }[p.reason] ||
    '再试一次'
  )
}
export function steering(base, delta, dt) {
  return base + clamp(delta, -1, 1) * dt * 1.32
}
