import { Game } from './src/app.js'
import { levels, quietLevels } from './src/levels.js'
import { Flight, NineLeaps } from './src/session.js'
import { trace } from './src/physics.js'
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
