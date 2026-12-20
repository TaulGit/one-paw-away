// Original pentatonic score. Schedule small groups of notes on the audio clock.
// The music bus and the action bus have independent gain envelopes.
const notes = [0, 2, 4, 7, 9]
function pitch(index, base = 261.626) {
  return base * 2 ** (Math.floor(index / 5) + notes[((index % 5) + 5) % 5] / 12)
}
const phrases = [
  [2, , 3, 4, 5, , , 4, 3, , , 1, 2, , , , 0, , 1, 2, 4, , 3, , 1, , , , 0, , ,],
  [0, , 2, , 3, 2, 1, , 0, , , 1, 2, , , , 3, , 4, , 6, , 5, 4, 2, , 1, , 0, , ,],
  [5, , , 4, 2, , 3, , 4, , , 5, 6, , , , 7, , 6, 5, 3, , , 2, 4, , 3, , 2, , ,],
  [0, 1, 2, , 4, , 5, , 6, , 5, 4, 3, , , , 2, , 3, 4, 5, , 7, , 6, , , 4, 5, , ,],
]
const bass = [
  [0, 3, 4, 1],
  [4, 0, 3, 2],
  [1, 4, 2, 3],
  [0, 2, 4, 3],
]
const roots = [261.626, 293.665, 233.082, 329.628]
export class Score {
  constructor(settings) {
    this.settings = settings
    this.chapter = 0
    this.beat = 0
    this.mode = 'home'
  }
  open() {
    try {
      if (!this.ctx) {
        const Context = window.AudioContext || window.webkitAudioContext
        if (!Context) return
        const c = (this.ctx = new Context())
        const master = c.createGain()
        master.gain.value = 0.8
        master.connect(c.destination)
        this.music = c.createGain()
        this.sound = c.createGain()
        this.music.connect(master)
        this.sound.connect(master)
        const echo = c.createDelay(1)
        const feedback = c.createGain()
        echo.delayTime.value = 0.29
        feedback.gain.value = 0.18
        this.music.connect(echo)
        echo.connect(feedback)
        feedback.connect(echo)
        feedback.connect(master)
        this.next = c.currentTime + 0.05
        this.adjust()
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
    } catch {
      this.ctx = null
    }
  }
  adjust() {
    if (!this.ctx || !this.music) return
    const settings = this.settings(),
      now = this.ctx.currentTime
    const bg = this.mode === 'paused' ? 0.04 : this.mode === 'hold' ? 0.095 : 0.21
    this.music.gain.setTargetAtTime(settings.music ? bg : 0, now, 0.06)
    this.sound.gain.setTargetAtTime(settings.sound ? 0.48 : 0, now, 0.012)
  }
  set(mode, chapter = this.chapter) {
    if (this.mode === mode && this.chapter === chapter) return
    if (chapter !== this.chapter) {
      this.beat = 0
      this.chapter = chapter
    }
    this.mode = mode
    this.adjust()
  }
  sleep() {
    if (this.ctx?.state === 'running') void this.ctx.suspend().catch(() => {})
  }
  tone(bus, freq, time, duration, amp = 0.3, end = freq, shape = 'sine', attack = 0.008) {
    if (!this.ctx || !bus) return
    const c = this.ctx
    const g = c.createGain(),
      o = c.createOscillator()
    o.type = shape
    o.frequency.setValueAtTime(freq, time)
    if (end !== freq) o.frequency.exponentialRampToValueAtTime(end, time + duration * 0.8)
    g.gain.setValueAtTime(0.0001, time)
    g.gain.exponentialRampToValueAtTime(amp, time + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, time + duration)
    o.connect(g)
    g.connect(bus)
    o.start(time)
    o.stop(time + duration + 0.01)
  }
  pluck(i, time, volume, long = false) {
    const hz = pitch(i, roots[this.chapter])
    const d = long ? 2.05 : 1.15
    this.tone(this.music, hz * 1.002, time, d, volume, hz, 'sine', 0.012)
    this.tone(this.music, hz * 2, time, 0.44, volume * 0.27)
    this.tone(this.music, hz * 3.01, time, 0.25, volume * 0.12)
  }
  update() {
    if (!this.ctx || this.ctx.state !== 'running' || !this.settings().music) return
    const now = this.ctx.currentTime
    if (this.next < now - 0.12) this.next = now + 0.01
    const ch = this.chapter
    while (this.next < now + 0.15) {
      const b = this.beat % 32,
        bar = Math.floor(b / 8)
      const i = phrases[ch][b],
        t = this.next
      const low = bass[ch][bar] - 6
      if (b % 8 === 0) {
        this.pluck(low, t, 0.39, true)
        this.tone(this.music, pitch(low, roots[ch]) * 0.5, t, 2.5, 0.145, undefined, 'sine', 0.2)
      }
      if (b % 8 === 4) this.pluck(low + 3, t, 0.17)
      if (i !== undefined) {
        const n = this.beat % 128 >= 96 && b > 15 ? i + 2 : i
        this.pluck(n + 2, t, 0.23 + (b % 4 === 0 ? 0.07 : 0))
        if (b % 16 === 0) this.pluck(n + 7, t + 0.011, 0.046)
      }
      if (b % 4 === 3 && this.mode === 'fly') this.pluck(low + 7, t, 0.092)
      this.beat++
      this.next += [0.265, 0.248, 0.31, 0.226][ch] * (this.mode === 'hold' ? 1.4 : 1)
    }
  }
  event(type, p) {
    if (!this.ctx || !this.settings().sound) return
    const now = this.ctx.currentTime
    const tone = (f, d, a, end = f, delay = 0, shape = 'sine') =>
      this.tone(this.sound, f, now + delay, d, a, end, shape)
    const bell = (i, t = 0, v = 0.28) => {
      const f = pitch(i, roots[this.chapter])
      tone(f, 0.58, v, f, t)
      tone(f * 2.01, 0.21, v * 0.28, f * 2.01, t)
    }
    switch (type) {
      case 'click':
        tone(580, 0.075, 0.13, 760)
        break
      case 'launch':
        tone(240, 0.22, 0.28, 750)
        tone(426, 0.12, 0.105, 925, 0.045)
        break
      case 'hold':
        tone(940, 0.29, 0.16, 370)
        bell(7, 0.025, 0.12)
        break
      case 'pounce':
        tone(350, 0.23, 0.24, 1050)
        bell(8, 0.06, 0.13)
        break
      case 'graze':
        tone(832, 0.15, 0.11, 1300)
        break
      case 'bank':
        tone(390, 0.135, 0.25, 620)
        break
      case 'star': {
        const n = (p.collected & 1) + ((p.collected >> 1) & 1) + ((p.collected >> 2) & 1)
        bell(5 + 2 * n)
        bell(8 + 2 * n, 0.078, 0.13)
        break
      }
      case 'drum':
        tone(182, 0.32, 0.6, 77)
        tone(360, 0.11, 0.24, 104, 0, 'triangle')
        break
      case 'warpOut':
        tone(360, 0.28, 0.24, 1070)
        tone(980, 0.33, 0.14, 330, 0.07)
        break
      case 'reach':
        bell(9)
        bell(10, 0.16)
        bell(11, 0.32)
        break
      case 'win':
        ;[3, 5, 7, 8, 10].forEach((n, j) => bell(n, j * 0.085, 0.25))
        break
      case 'loss':
        tone(310, 0.23, 0.26, 185)
        tone(220, 0.3, 0.18, 122, 0.096)
        break
      case 'story':
        ;[2, 4, 5, 7, 9, 10, 12].forEach((n, i) => bell(n, i * 0.125, 0.2))
        break
    }
  }
}
