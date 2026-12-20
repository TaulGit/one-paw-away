import test from 'node:test'
import assert from 'node:assert/strict'
import { levels } from '../src/levels.js'
import {
  ready,
  launch,
  step,
  trace,
  preview,
  tally,
  dist,
  degrees,
  sample,
  starsCount,
  PAW,
  CATCH,
  HZ,
  LIMIT,
  W,
  H,
} from '../src/physics.js'
import { Flight, NineLeaps, dailyLevels, dayCode, REACH_TIME } from '../src/session.js'
import { record, restore, fresh, earned, nextStage, chapterDone } from '../src/progress.js'

function finish(f, hz = 60, assist = false) {
  let i = 0
  while (!f.p.end && ++i < hz * 12) {
    if (assist && f.phase === 'hold') f.fire()
    f.update(1 / hz)
  }
  return f.p
}
test('all 32 authored gold paths work without needing the emergency catch', () => {
  assert.equal(levels.length, 32)
  for (const [idx, l] of levels.entries()) {
    assert.equal(l.id, idx)
    const run = trace(l, l.move)
    assert.equal(run.p.end, 'win', l.name)
    assert.equal(run.p.collected, 7, l.name)
    assert.ok(run.p.tick < LIMIT)
    assert.equal(l.stars.length, 3)
    assert.equal(run.events.filter((e) => e.type === 'reach').length, 0)
    if (l.gates.length) assert.ok(run.p.teleports > 0)
    for (const n of run.nodes) assert.ok(n.x >= 0 && n.x <= W && n.y >= 0 && n.y <= H)
  }
})
test('forecast and actual flight use identical ticks, including portals and drums', () => {
  for (const l of levels) {
    const [a, t, b] = l.move
    const p = ready(l),
      snap = structuredClone(p)
    const future = preview(l, p, a, t || LIMIT)
    assert.deepEqual(p, snap)
    launch(p, a)
    for (let i = 0; i < (t || LIMIT); i++) step(l, p)
    assert.deepEqual(future.p, p)
    if (t) {
      const second = preview(l, p, b, LIMIT)
      launch(p, b)
      for (let i = 0; i < LIMIT && !p.end; i++) step(l, p)
      assert.deepEqual(second.p, p)
    }
  }
})
test('all guided jumps and saved replays are frame-rate independent', () => {
  const profile = fresh()
  for (const l of levels) {
    const f = new Flight(l, { guide: true })
    f.begin()
    f.aim(l.move[0] + 0.045)
    f.fire()
    assert.equal(finish(f, 30, true).end, 'win', l.name)
    assert.equal(f.p.collected, 7)
    assert.ok(record(profile, f))
    const data = restore(JSON.parse(JSON.stringify(profile)))
    assert.equal(data.records[l.id].stars, 3)
    for (const hz of [24, 60, 90, 144]) {
      const g = new Flight(l, { replay: data.records[l.id] })
      const p = finish(g, hz)
      assert.equal(p.end, 'win', l.name)
      assert.equal(p.collected, 7)
      assert.equal(p.tick, f.p.tick, l.name)
      assert.deepEqual(sample(p), sample(f.p))
    }
  }
  assert.equal(earned(profile), 96)
  assert.equal(nextStage(profile), 32)
  for (let i = 0; i < 4; i++) assert.ok(chapterDone(profile, i))
  assert.ok(Buffer.byteLength(JSON.stringify(profile)) < 8192)
})
test('one mid-air turn, freeze does not advance hazards, resume costs nothing', () => {
  const l = levels[24],
    f = new Flight(l)
  f.fire(l.move[0])
  for (let i = 0; i < 55; i++) f.update(1 / HZ)
  assert.ok(f.begin())
  const last = { ...f.p }
  f.aim(-1.5)
  f.update(30)
  assert.deepEqual(f.p, last)
  f.resume()
  assert.ok(!f.p.used)
  f.update(0.01)
  f.begin()
  assert.ok(f.fire(-1.4))
  assert.ok(!f.begin())
  assert.ok(!f.fire(-1.42))
  assert.equal(f.actions.length, 3)
})
test('one paw is a real distance threshold, tapping on time wins and a late tap fails', () => {
  const l = { ...levels[0], start: { x: 100, y: 520 }, goal: { x: 100 + CATCH + PAW - 1, y: 100 }, stars: [] }
  const f = new Flight(l)
  f.fire(-Math.PI / 2)
  for (let i = 0; i < 240 && !f.p.reach; i++) f.update(1 / HZ)
  assert.equal(f.phase, 'reach')
  assert.ok(f.p.closest > 24 && f.p.closest < 26)
  const freeze = f.p.tick
  f.update(REACH_TIME - 0.04)
  assert.equal(f.p.tick, freeze)
  assert.ok(f.grasp())
  assert.ok(!f.grasp())
  assert.equal(f.p.end, 'win')
  assert.equal(tally(f.p, 0).total, 1350)
  assert.equal(finish(new Flight(l, { replay: { move: f.actions, grasp: true } })).grasp, true)
  const g = new Flight(l)
  g.fire(-Math.PI / 2)
  finish(g)
  assert.equal(g.p.end, 'loss')
  assert.ok(!g.grasp())
  const far = trace({ ...l, goal: { x: 100 + CATCH + PAW + 1, y: 100 } }, [-Math.PI / 2], true)
  assert.equal(far.p.end, 'loss')
  assert.equal(far.p.missed, false)
})
test('the daily set is deterministic across reloads, mirror-safe and changes at UTC+8 midnight', () => {
  const epoch = Date.UTC(2026, 11, 20, 16)
  assert.equal(dayCode(epoch - 1), '2026-12-20')
  assert.equal(dayCode(epoch), '2026-12-21')
  assert.notDeepEqual(dailyLevels(dayCode(epoch - 1)), dailyLevels(dayCode(epoch)))
  for (let i = 0; i < 42; i++) {
    const day = dayCode(epoch + 864e5 * i),
      a = dailyLevels(day)
    assert.deepEqual(a, dailyLevels(day))
    assert.equal(new Set(a.map((l) => l.id)).size, 9)
    for (const l of a) assert.equal(trace(l, l.move).p.collected, 7)
  }
})
test('daily scoring rejects double settlements and misses reset the combo', () => {
  const run = new NineLeaps('2026-12-20')
  for (let i = 0; i < 9; i++) {
    const level = run.level
    const f = new Flight(level, { practice: false })
    assert.equal(run.settle(f), null)
    Object.assign(f.p, trace(level, i === 2 ? [Math.PI / 2] : level.move).p)
    const out = run.settle(f)
    assert.equal(run.settle(f), null)
    if (i === 2) assert.equal(out.total, 0)
    if (i === 3) assert.equal(out.combo, 0)
    assert.ok(out.total <= 2900)
  }
  assert.ok(run.done)
  assert.ok(run.score < 60000)
  assert.equal(
    run.score,
    run.results.reduce((n, x) => n + x.total, 0)
  )
})
test('trajectory extremes terminate with finite coordinates and legal scores', () => {
  let n = 0
  for (const l of levels) {
    for (let i = 0; i < 92; i++) {
      const a = degrees(i * 13.1)
      const { p } = trace(l, [a, (i * 47) % 208, -a / 2], i % 2 === 0)
      assert.ok(p.end === 'win' || p.end === 'loss')
      assert.ok(Number.isFinite(p.x + p.y + p.vx + p.vy))
      assert.ok(p.closest >= 0 && p.tick <= LIMIT && p.portalUntil <= LIMIT + 30)
      assert.ok(starsCount(p.collected) <= 3)
      if (p.end === 'loss') assert.equal(tally(p, 5).total, 0)
      n++
    }
  }
  assert.equal(n, 2944)
})
