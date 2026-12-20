// DOM integration tests. No network, no platform iframe, no browser automation.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { JSDOM } from 'jsdom'
import { Game } from '../src/app.js'
import { levels } from '../src/levels.js'
import { nextStage, earned } from '../src/progress.js'
import { HZ } from '../src/physics.js'

function setup() {
  const { window } = new JSDOM(readFileSync('index.html', 'utf8'), { url: 'http://localhost/' })
  globalThis.window = window
  globalThis.document = window.document
  globalThis.matchMedia = () => ({ matches: false })
  globalThis.requestAnimationFrame = () => 1
  globalThis.ResizeObserver = class {
    observe() {}
  }
  window.HTMLCanvasElement.prototype.getContext = () => ({})
  window.HTMLElement.prototype.setPointerCapture = () => {}
  const game = new Game()
  game.canPlay = true
  game.paint = { clear() {}, event() {}, render() {} }
  game.call = () => {}
  game.toast = () => {}
  game.platform.state = 'guest'
  game.bind()
  document.getElementById('start').disabled = false
  game.renderMenu()
  return game
}
const el = (act) =>
  (document.getElementById('overlay').hidden ? document : document.getElementById('page')).querySelector(
    '[data-act="' + act + '"]'
  )
function click(act) {
  const target = el(act)
  assert.ok(target, 'missing button ' + act)
  assert.ok(!target.disabled, act + ' is disabled')
  target.click()
}
function pointer(action, x, y) {
  const e = new window.Event('pointer' + action, { bubbles: true, cancelable: true })
  Object.assign(e, { clientX: x, clientY: y, isPrimary: true, pointerId: 1, button: 0 })
  document.getElementById('field').dispatchEvent(e)
}
function swipe(a) {
  const x = 140 + 115 * Math.cos(a),
    y = 300 + 115 * Math.sin(a)
  pointer('down', 140, 300)
  pointer('move', x, y)
  pointer('up', x, y)
}
function tick(g, n = 1) {
  for (let i = 0; i < n; i++) {
    g.lastSky = g.t
    g.tick(1 / HZ)
  }
}
function play(g) {
  const [a, t, b] = g.flight.level.move
  swipe(a)
  if (t) {
    let frames = 0
    while (g.flight.p.tick < t && !g.flight.p.end && ++frames < 900) tick(g)
    swipe(b)
  }
  for (let i = 0; i < 900 && !g.modal; i++) tick(g)
  assert.equal(g.modal?.name, 'result', g.flight.level.name)
  assert.equal(g.flight.p.end, 'win', g.flight.level.name)
}
function key(code) {
  for (const type of ['keydown', 'keyup'])
    document
      .getElementById('field')
      .dispatchEvent(new window.KeyboardEvent(type, { code, bubbles: true, cancelable: true }))
}
test('journey: touch gestures for 32 levels, replay, all four postcards and 96-star unlock', () => {
  const g = setup()
  click('help')
  click('dismiss')
  click('map')
  assert.ok(el('level-1').disabled)
  click('level-0')
  for (let idx = 0; idx < 32; idx++) {
    assert.equal(g.flight.level.id, idx)
    play(g)
    assert.equal(g.flight.p.collected, 7)
    if (idx === 1) {
      click('replay')
      assert.ok(g.flight.replay)
      tick(g, 500)
      assert.equal(g.modal.name, 'result')
    }
    click('advance')
    if (idx % 8 === 7) {
      assert.equal(g.modal.name, 'story')
      click('continue')
    }
  }
  assert.equal(g.flight, null)
  assert.equal(nextStage(g.profile), 32)
  assert.equal(earned(g.profile), 96)
  for (let i = 0; i < 4; i++) {
    click('book')
    click('quiet-' + i)
    click('trial-' + i)
    click('guide')
    const f = g.flight
    swipe(f.level.move[0])
    for (let j = 0; j < 720 && !f.p.end; j++) {
      if (f.phase === 'hold') swipe(f.level.move[2])
      if (f.phase === 'reach') {
        pointer('down', 220, 340)
        pointer('up', 220, 340)
      }
      tick(g)
    }
    tick(g, 110)
    assert.ok(f.p.grasp, f.level.name)
    assert.equal(g.modal.name, 'result')
    click('home')
  }
  assert.equal(g.profile.seals, 15)
  click('book')
  click('trail-4')
  click('page-3')
  click('dismiss')
  assert.equal(g.profile.settings.trail, 4)
  click('map')
  click('next')
  click('level-0')
  click('best')
  tick(g, 500)
  assert.equal(g.flight.phase, 'ready')
})
test('nine different jumps, no single-round retries, score settlement and return', () => {
  const g = setup()
  click('daily')
  click('beginDaily')
  const run = g.run
  for (let i = 0; i < 9; i++) {
    const f = g.flight
    assert.equal(f.practice, false)
    assert.equal(el('reset'), null)
    key('KeyR')
    assert.equal(g.flight, f)
    play(g)
    click('advance')
  }
  assert.equal(run.done, true)
  assert.equal(g.modal.name, 'finish')
  assert.ok(g.ticket)
  assert.equal(g.profile.daily.score, run.score)
  assert.equal(nextStage(g.profile), 0)
  click('beginDaily')
  click('pause')
  click('exit')
  click('home')
  assert.equal(g.flight, null)
})
test('short tap, freeze, pause, settings, pointer cancel, immediate retry and guidance', () => {
  const g = setup()
  click('start')
  pointer('down', 15, 20)
  pointer('up', 15, 20)
  assert.equal(g.flight.phase, 'ready')
  swipe(Math.PI / 2)
  tick(g, 12)
  pointer('down', 100, 240)
  pointer('up', 100, 240)
  assert.equal(g.flight.phase, 'hold')
  const state = { ...g.flight.p }
  click('pause')
  click('settings')
  click('flag-ghost')
  click('dismiss')
  tick(g, 130)
  assert.deepEqual(g.flight.p, state)
  click('dismiss')
  click('unhold')
  tick(g, 80)
  assert.equal(g.flight.phase, 'ready')
  assert.equal(g.tries, 1)
  pointer('down', 40, 350)
  pointer('cancel', 60, 170)
  assert.equal(g.pointer, null)
  click('guide')
  assert.equal(g.flight.guide, true)
  swipe(levels[0].move[0])
  tick(g, 420)
  assert.equal(g.modal.name, 'result')
})
test('keyboard controls do not require a mouse', () => {
  const g = setup()
  key('Space')
  key('ArrowRight')
  key('Space')
  assert.equal(g.flight.phase, 'fly')
  tick(g, 35)
  key('Space')
  assert.equal(g.flight.phase, 'hold')
  key('ArrowLeft')
  key('Space')
  assert.equal(g.flight.p.used, true)
  key('KeyR')
  key('Escape')
  assert.equal(g.modal.name, 'pause')
  key('Escape')
  assert.equal(g.modal, undefined)
})
