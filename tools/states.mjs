import { Game } from './src/app.js'
import { levels, quietLevels } from './src/levels.js'
import { Flight, NineLeaps } from './src/session.js'
import { record } from './src/progress.js'

// These screenshots are built from the shipped flight paths and scoring rules.
// Never seed a rank, send a score or depend on an authenticated profile.
function fly(f, stopAtTurn = false) {
  const [angle, turn, next] = f.level.move
  f.fire(angle)
  for (let t = 0; t < 1100 && !f.p.end; t++) {
    if (f.phase === 'reach') f.grasp()
    if (!f.p.used && f.p.tick === turn) {
      if (stopAtTurn) {
        f.begin()
        f.aim(next)
        return
      }
      f.fire(next)
    }
    f.update(1 / 120)
  }
  if (f.p.end !== 'win' || stopAtTurn) throw Error(f.level.name + ' failed to reach scene')
}
const scene = new URL(location.href).searchParams.get('scene')
try {
  const game = new Game()
  await game.prepare()
  await document.fonts.load('24px Brush', '追月')
  if (!game.canPlay) throw Error('Sprite loading failed')
  const theme = document.createElement('style')
  theme.textContent = '*,*:after,*:before{animation:none!important;transition:none!important}'
  document.head.appendChild(theme)
  game.platform.state = 'guest'
  if (['lesson', 'lessonWait', 'lessonWin', 'lessonMiss'].includes(scene)) {
    game.open('help')
    game.open('drill')
    const d = game.modal.drill
    if (scene === 'lessonMiss') d.start(2)
    if (scene === 'lesson') d.update(0.84, game.profile.settings)
    else {
      for (let i = 0; i < 260 && d.flight.phase === 'fly'; i++) d.update(1 / 120, game.profile.settings)
      if (scene === 'lessonWin') d.tap()
      d.update(scene === 'lessonMiss' ? 0.81 : 0.34, game.profile.settings)
    }
  }
  if (scene === 'album') {
    for (const level of levels.slice(0, 16)) {
      const f = new Flight(level)
      fly(f)
      record(game.profile, f)
    }
    const trial = new Flight(quietLevels[0])
    fly(trial)
    if (trial.p.grasp) game.profile.seals |= 1
    game.renderMenu()
    game.open('book')
  }
  if (scene === 'ninth' || scene === 'nineTotal') {
    const run = new NineLeaps('2026-12-20')
    game.run = run
    while (run.results.length < 8) {
      const f = new Flight(run.level, { practice: false })
      fly(f)
      if (!run.settle(f)) throw Error('Unable to score the daily route')
    }
    game.start(run.level)
    fly(game.flight, scene === 'ninth')
    game.paint.clear()
    if (scene === 'nineTotal') {
      if (!run.settle(game.flight)) throw Error('Missing final jump')
      game.flight.settled = true
      game.open('finish')
    }
    game.repaintHud()
  }
  if (['map', 'story', 'book', 'continue', 'settings'].includes(scene)) {
    for (let i = 0; i < 18; i++) game.profile.records[i] = { stars: i % 2 ? 3 : 2 }
    game.renderMenu()
  }
  if (['map', 'daily', 'settings', 'book', 'help'].includes(scene)) game.open(scene, { chapter: 2 })
  if (scene === 'story') game.open('story', { chapter: 1 })
  if (scene === 'quiet' || scene === 'reach' || scene === 'ring') {
    const l = quietLevels[scene === 'ring' ? 2 : 0]
    game.start(l)
    const f = game.flight
    if (scene === 'reach') {
      f.fire(l.move[0])
      while (!f.p.end && !f.p.reach) f.update(1 / 120)
      f.update(0.23)
    } else if (scene === 'ring') {
      f.begin()
      f.aim(l.move[0])
    }
    game.repaintHud()
  }
  const test = {
    first: [0, 0],
    aim: [1, 0],
    drum: [9, 120],
    turn: [21, 136],
    night: [31, 0],
    result: [7, 600],
    wind: [28, 0],
    play: [15, 74],
  }
  if (test[scene]) {
    const [id, count] = test[scene]
    const level = levels[id]
    game.journey(id)
    const f = game.flight
    if (count) {
      f.fire(level.move[0])
      for (let i = 1; i <= count && !f.p.end; i++) {
        if (f.p.tick === level.move[1]) f.fire(level.move[2])
        f.update(1 / 120)
        game.paint.clock += 1 / 120
        for (const effect of game.paint.fx) effect.life += 1 / 120
      }
    }
    if (['turn', 'aim', 'night', 'wind'].includes(scene)) {
      f.begin()
      f.aim(level.move[scene === 'turn' ? 2 : 0])
    }
    if (scene === 'result') {
      f.resultAge = 1
      game.afterFlight(f)
    }
    game.repaintHud()
  }
  game.resize()
  game.t = 0.1
  game.tick(0)
  game.paint.clock = 0.75
  if (game.flight) game.paint.render(game.flight, game.profile.settings, 0.005)
  await document.fonts.ready
} catch (e) {
  document.body.innerText = String(e) + ' ' + e.stack
}
