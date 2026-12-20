// All distances are in sky coordinates. Time advances exclusively on integer ticks.
// Aiming, the hint builder and the running game always go through this same integrator.
export const W = 420,
  H = 600,
  HZ = 120,
  SPEED = 320,
  G = 70
export const EDGE = 11,
  PAW = 26,
  CATCH = 34,
  RING = 24,
  LIMIT = 5 * HZ
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export const degrees = (n) => (n * Math.PI) / 180
export const offset = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b))
export const starsCount = (mask) => (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1)
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export const direction = (a, b) => Math.atan2(b.y - a.y, b.x - a.x)

export function position(o, tick) {
  if (!o.period) return o
  const d = Math.sin((tick / (o.period * HZ)) * Math.PI * 2 + (o.phase || 0))
  return { x: o.x + (o.dx || 0) * d, y: o.y + (o.dy || 0) * d }
}

export function ready(level) {
  const p = level.start
  return {
    x: p.x,
    y: p.y,
    vx: 0,
    vy: 0,
    tick: 0,
    flying: false,
    used: false,
    collected: 0,
    grazeMask: 0,
    grazes: 0,
    bounces: 0,
    teleports: 0,
    portalUntil: 0,
    closest: dist(p, level.goal) - CATCH,
    nearX: p.x,
    nearY: p.y,
    missed: false,
    end: '',
    reach: false,
    grasp: false,
    reason: '',
  }
}

export function launch(p, angle) {
  if (p.end || p.reach || p.used || !Number.isFinite(angle)) return false
  p.used = p.flying
  p.flying = true
  p.vx = SPEED * Math.cos(angle)
  p.vy = SPEED * Math.sin(angle)
  return true
}

function finish(p, result, why, notify) {
  p.end = result
  p.reason = why
  notify?.(result, p, why)
}

export function reach(p, notify) {
  if (!p.reach || p.end) return false
  p.grasp = true
  p.reach = false
  finish(p, 'win', 'paw', notify)
  return true
}

export function step(level, p, notify) {
  if (!p.flying || p.end || p.reach) return
  const prevD = dist(p, level.goal)
  p.tick++
  p.x += p.vx / HZ
  p.y += (p.vy + (G * 0.5) / HZ) / HZ
  p.vy += G / HZ
  if (p.x < EDGE || p.x > W - EDGE) {
    p.x = p.x < EDGE ? 2 * EDGE - p.x : 2 * (W - EDGE) - p.x
    p.vx *= -1
    p.bounces++
    notify?.('bank', p)
  }

  let warped = false
  if (level.gates?.length && p.tick >= p.portalUntil) {
    const index = level.gates.findIndex((g) => dist(g, p) <= RING)
    if (index >= 0) {
      const out = level.gates[index ^ 1]
      notify?.('warpIn', p, index)
      p.x = out.x
      p.y = out.y
      p.portalUntil = p.tick + 30
      p.teleports++
      warped = true
      notify?.('warpOut', p, index ^ 1)
    }
  }

  for (let i = 0; i < level.props.length; i++) {
    const o = level.props[i],
      at = position(o, p.tick)
    const dx = p.x - at.x,
      dy = p.y - at.y
    const rr = o.r + (o.kind === 'drum' ? 10 : 7)
    const d2 = dx * dx + dy * dy
    if (d2 >= (rr + 12) * (rr + 12)) continue
    if (o.kind === 'drum') {
      if (d2 > rr * rr) continue
      const d = Math.sqrt(d2) || 1
      const nx = dx / d,
        ny = dy / d
      const vn = p.vx * nx + p.vy * ny
      p.x = at.x + (rr + 0.05) * nx
      p.y = at.y + (rr + 0.05) * ny
      if (vn < 0) {
        p.vx -= 2 * vn * nx
        p.vy -= 2 * vn * ny
        p.bounces++
        notify?.('drum', p, i)
      }
    } else if (d2 <= rr * rr) {
      finish(p, 'loss', 'thorn', notify)
      return
    } else if (!(p.grazeMask & (1 << i))) {
      // A graze is counted once per obstacle, and only banked on a successful jump.
      p.grazeMask |= 1 << i
      p.grazes++
      notify?.('graze', p, i)
    }
  }
  for (let i = 0; i < level.stars.length; i++) {
    if (!(p.collected & (1 << i)) && dist(p, level.stars[i]) < 25) {
      p.collected |= 1 << i
      notify?.('star', p, i)
    }
  }

  const d = dist(p, level.goal)
  if (d - CATCH < p.closest) {
    p.closest = Math.max(0, d - CATCH)
    p.nearX = p.x
    p.nearY = p.y
  }
  if (d <= CATCH) {
    if (level.quiet) finish(p, 'loss', 'wake', notify)
    else finish(p, 'win', 'moon', notify)
    return
  }
  if (!p.missed && !warped && d >= prevD && prevD <= CATCH + (level.band || PAW)) {
    p.reach = true
    p.missed = true
    notify?.('reach', p)
  }
  if (p.tick >= LIMIT || p.y < -14 || p.y > H + 14) {
    p.reach = false
    finish(p, 'loss', p.tick >= LIMIT ? 'faded' : p.y < 0 ? 'high' : 'low', notify)
  }
}

// A sample marks discontinuities so that a teleport never paints a false flight line.
export function sample(p) {
  return {
    x: p.x,
    y: p.y,
    tick: p.tick,
    warp: p.teleports,
    turned: p.used,
    vx: p.vx,
    vy: p.vy,
    stars: p.collected,
  }
}

export function preview(level, state, angle, ticks = 120) {
  const p = { ...state },
    nodes = [sample(p)]
  if (!launch(p, angle)) return { p, nodes }
  for (let i = 1; i <= ticks && !p.end && !p.reach; i++) {
    const warp = p.teleports,
      n = p.bounces
    step(level, p)
    if (i % 3 === 0 || p.end || p.reach || warp !== p.teleports || n !== p.bounces) nodes.push(sample(p))
  }
  return { p, nodes }
}

export function trace(level, move, catchNear = false) {
  const p = ready(level),
    nodes = [sample(p)],
    events = []
  const note = (type, state, i) => events.push({ type, ...sample(state), i })
  launch(p, move[0])
  while (!p.end && p.tick < LIMIT) {
    if (p.tick === move[1]) launch(p, move[2])
    step(level, p, note)
    nodes.push(sample(p))
    if (p.reach) {
      if (catchNear) reach(p, note)
      else p.reach = false
    }
  }
  return { p, nodes, events }
}

export function tally(p, streak) {
  if (p.end !== 'win') return { base: 0, stars: 0, style: 0, combo: 0, total: 0 }
  const base = 1000,
    stars = starsCount(p.collected) * 250
  const style = (p.used ? 0 : 200) + Math.min(3, p.grazes) * 100 + (p.grasp ? 150 : 0)
  const combo = Math.min(streak, 5) * 100
  return { base, stars, style, combo, total: base + stars + style + combo }
}
