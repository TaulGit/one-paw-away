import { Game } from './app.js'

const game = new Game()
game.bind()
void game.prepare()

// The SDK is non-blocking. The standalone page is playable in memory only.
const loader = document.getElementById('gameSDK')
if (!loader || window.GameSDK || window.self === window.top) void game.platform.init()
else {
  const connect = () => {
    if (!game.platform.sdk) void game.platform.init()
  }
  loader.addEventListener('load', connect, { once: true })
  loader.addEventListener('error', connect, { once: true })
  setTimeout(connect, 5500)
}
