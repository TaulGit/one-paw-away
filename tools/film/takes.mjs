// One continuous take per attempt. Four physics steps per output frame.
// The film never edits the cat's position, outcome or countdown.
import { Flight } from '../../src/session.js'
import { degrees } from '../../src/physics.js'
import { quietLevels } from '../../src/levels.js'

export const fps = 30
export const shots = [
  { level: 0, frames: 105, launch: 14, offset: 6, outcome: 'wake' },
  { level: 0, frames: 153, launch: 21, outcome: 'late' },
  { level: 0, frames: 153, launch: 17, tapAfter: 31, outcome: 'paw' },
  { level: 3, frames: 189, launch: 30, hold: 35, tapAfter: 14, outcome: 'paw' },
]
export const outro = 90
export const total = shots.reduce((n, s) => n + s.frames, outro)
export const clamp = (a) => Math.max(0, Math.min(a, 1))
export function smooth(a) {
  a = clamp(a)
  return a * a * (3 - 2 * a)
}
export const blend = (a, b, u) => a + (b - a) * u

// A pointer trace starts in free space. The swipe vector determines the aim,
// while its length only affects the precision of the displayed gesture.
export function* play({ onEvent = () => {}, onScene = () => {} } = {}) {
  let frame = 0,
    last = null
  for (const [id, shot] of shots.entries()) {
    onScene(id)
    const level = quietLevels[shot.level]
    const [first, turn, next] = level.move
    const aim = first + degrees(shot.offset || 0)
    let hold = null,
      reach = null,
      tap = null,
      end = null
    const f = new Flight(level, {
      practice: true,
      ghost: id === 1 || id === 2 ? last : null,
      onEvent(kind, p, detail) {
        if (kind === 'hold') hold = frame
        if (kind === 'reach') reach = frame
        if (kind === 'win' || kind === 'loss') end = frame
        onEvent(frame, kind, p, detail)
      },
    })
    for (let i = 0; i < shot.frames; ++i, ++frame) {
      let drag = null
      const begin = Math.max(1, shot.launch - 18)
      if (i === begin) f.begin()
      if (i >= begin && i < shot.launch) {
        const u = smooth((i - begin) / (shot.launch - begin - 1))
        // The first bad jump goes straight at the sleeping moon. The two
        // following jumps deliberately skim the same edge of the ring.
        const a = aim + degrees(id === 1 ? 6 : 3) * (1 - u)
        f.aim(a)
        drag = { angle: a, u, turn: false }
      }
      if (i === shot.launch) f.fire()
      if (f.phase === 'hold') {
        const u = smooth((frame - hold - 4) / (shot.hold - 9))
        f.aim(blend(Math.atan2(f.p.vy, f.p.vx), next, u))
        drag = { angle: next, u, turn: true }
        if (frame - hold >= shot.hold) {
          f.fire()
          drag = null
        }
      }
      if (f.phase === 'reach' && frame - reach === shot.tapAfter) {
        tap = frame
        f.grasp()
      }
      for (let sub = 0; sub < 4; sub++) {
        if (f.phase === 'fly' && !f.p.used && f.p.tick === turn) f.begin()
        f.update(1 / 120)
      }
      yield {
        frame,
        id,
        i,
        shot,
        f,
        drag,
        hold: hold === null ? null : frame - hold,
        reach: reach === null ? null : frame - reach,
        tap: tap === null ? null : frame - tap,
        end: end === null ? null : frame - end,
      }
    }
    if (f.p.reason !== shot.outcome || f.p.end !== (id < 2 ? 'loss' : 'win'))
      throw Error('Unexpected take ' + id)
    if (id === 2 && (f.p.closest / 26).toFixed(1) !== '0.5') throw Error('Review half-paw caption')
    if (id === 3 && f.allowance !== 0.66) throw Error('Review countdown caption')
    last = { nodes: f.nodes, nearX: f.p.nearX, nearY: f.p.nearY, closest: f.p.closest }
  }
  onScene(4)
  for (let i = 0; i < outro; i++, frame++) yield { frame, id: 4, i, shot: { frames: outro } }
  if (frame !== total) throw Error('Timeline mismatch')
}
