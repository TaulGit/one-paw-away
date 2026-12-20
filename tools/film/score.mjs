// An original pentatonic score, event sounds and short stereo room. No samples.
import { fps, total } from './takes.mjs'
export const rate = 48000
const duration = total / fps
const { sin, cos, exp, PI } = Math
const tau = PI * 2
const midi = (n) => 440 * 2 ** ((n - 69) / 12)

export function compose(events) {
  const out = new Float32Array(rate * duration * 2)
  let seed = 3271
  function noise() {
    seed = (Math.imul(seed, 214013) + 2531011) >>> 0
    return seed / 2147483648 - 1
  }
  // Equal-power pan with a soft attack and a bounded release on all voices.
  function mix(at, len, volume, pan, sound) {
    const start = Math.round(at * rate)
    const n = Math.min(out.length / 2 - start, Math.ceil(len * rate))
    const left = volume * cos(((1 + pan) * PI) / 4),
      right = volume * sin(((1 + pan) * PI) / 4)
    for (let i = 0; i < n; i++) {
      const t = i / rate,
        v = sound(t) * Math.min(1, i / 95, (n - i) / 500)
      out[(i + start) * 2] += v * left
      out[(i + start) * 2 + 1] += v * right
    }
  }
  function pluck(at, n, v = 0.17, p = 0, len = 1.15, metal = false) {
    const w = tau * midi(n)
    const ratio = metal ? 2.703 : 2.004
    mix(at, len, v, p, (t) => {
      const a = t * w + 0.045 * sin(31 * t),
        u = t / len
      return (
        sin(a) * exp(-4 * u) +
        0.48 * sin(a * ratio) * exp(-7 * u) +
        0.16 * sin(a * (metal ? 4.19 : 3.011)) * exp(-10 * u) +
        0.14 * noise() * exp(-175 * t)
      )
    })
  }
  function pad(at, n, pan, len = 2.5) {
    const w = midi(n) * tau
    mix(at, len, 0.052, pan, (t) => {
      const env = sin((t * PI) / len) ** 1.7
      return env * (0.8 * sin(w * t) + 0.47 * sin(w * t * 1.003 + 0.9) + 0.16 * sin(w * t * 2))
    })
  }
  function pulse(at, v) {
    mix(at, 0.34, v, 0, (t) => exp(-15 * t) * sin(tau * (64 * t + 1.1 * (1 - exp(-52 * t)))))
  }
  function air(at, len, v, p) {
    let y = 0
    mix(at, len, v, p, (t) => {
      y = y * 0.85 + noise() * 0.15
      return y * sin((PI * t) / len) ** 2
    })
  }
  // Stagger the melody around the two failed attempts. The last run brings in
  // the upper harmony and resolves to D as the two cats reunite.
  const score = [
    [50, 57, 62, [74, 76, 78, 81, 83, 81, -1, -1]],
    [47, 54, 62, [-1, -1, 71, 69, 66, -1, 69, -1]],
    [43, 50, 59, [71, 74, 76, 78, 81, -1, 78, 76]],
    [45, 52, 61, [74, -1, 76, 74, 69, -1, -1, -1]],
    [50, 57, 62, [66, 69, 74, 76, 78, -1, 76, 74]],
    [47, 54, 62, [83, 81, 78, -1, -1, 76, 78, -1]],
    [43, 50, 59, [74, -1, 81, 83, 86, -1, 83, 81]],
    [45, 52, 57, [78, 76, 74, 69, 71, 74, 76, 78]],
    [47, 54, 62, [81, 83, 86, 88, -1, 86, 83, 81]],
    [43, 50, 59, [78, -1, 76, 78, 81, -1, 83, 81]],
    [45, 52, 61, [76, 74, 71, 69, 74, 76, 78, 81]],
    [50, 57, 62, [86, -1, -1, 81, 86, -1, -1, -1]],
  ]
  for (const [bar, [bass, fifth, third, line]] of score.entries()) {
    const a = bar * 1.9
    const v = bar === 1 || bar === 3 ? 0.65 : 1
    pad(a, bass, -0.45)
    pad(a + 0.05, third, 0.57)
    pluck(a, bass, 0.29 * v, -0.14, 1.8)
    pluck(a + 0.95, fifth, 0.18 * v, 0.2, 1.6)
    for (let step = 0; step < line.length; step++) {
      const t = a + step * 0.2375 + (step % 2 ? 0.013 : 0)
      const note = line[step]
      if (note > 0) {
        pluck(t, note, (step % 2 ? 0.101 : 0.151) * v, 0.19 * sin(t * 1.8), 1.28)
        if (bar >= 6 && step % 2 === 0) pluck(t + 0.009, note - 12, 0.075, -0.38, 1.57)
      }
      if (step % 4 === 0 && bar >= 4 && bar < 11) pulse(t, 0.086)
      if (step % 2 === 1 && bar > 3 && bar < 11) air(t, 0.093, 0.031, (step % 4 === 1 ? 1 : -1) * 0.55)
    }
  }
  for (const [frame, event, detail] of events) {
    const a = frame / fps
    if (event === 'launch' || event === 'pounce') {
      air(a - 0.08, 0.36, 0.23, -0.3)
      const h = event === 'launch' ? 294 : 392
      mix(a, 0.29, 0.139, 0.12, (t) => sin(tau * h * (t + 1.1 * t * t)) * exp(-10 * t))
      pluck(a + 0.022, event === 'launch' ? 81 : 86, 0.1, -0.29, 0.73, true)
    } else if (event === 'hold') {
      pluck(a, 83, 0.18, -0.15, 1.14, true)
      pluck(a + 0.09, 88, 0.11, 0.45, 0.7, true)
    } else if (event === 'reach') {
      pluck(a, 90, 0.125, 0.42, 1.1, true)
      for (const delta of [0, 0.22, 0.44, 0.66, 0.88, 1.1, 1.32]) {
        const b = a + delta
        if (events.some(([n, e]) => n > frame && n / fps <= b && (e === 'loss' || e === 'win'))) break
        mix(b, 0.088, 0.14, 0, (t) => sin(tau * (704 + delta * 190) * t) * exp(-47 * t))
      }
    } else if (event === 'loss') {
      pulse(a, 0.31)
      const pitch = detail === 'wake' ? 63 : 73
      pluck(a, pitch, 0.19, -0.22, 0.47)
      pluck(a + 0.145, pitch - 5, 0.164, 0.23, 0.54)
      pluck(a + 0.285, pitch - 12, 0.16, 0, 0.82)
    } else if (event === 'win') {
      air(a - 0.11, 0.49, 0.18, 0.2)
      for (const [i, n] of [74, 78, 81, 86, 90, 93].entries())
        pluck(a + i * 0.071, n, 0.19 - i * 0.017, i % 2 === 0 ? -0.38 : 0.38, 1.36, true)
      pulse(a, 0.24)
    }
  }
  air(19.68, 0.64, 0.26, 0)
  pluck(20, 74, 0.2, 0, 1.78, true)
  // Ping-pong early reflections. Apply a soft peak limiter before the final fade.
  for (let i = 0; i < out.length; i += 2) {
    if (i > rate * 0.31) {
      out[i] += 0.14 * out[i - Math.round(rate * 0.137) * 2 + 1]
      out[i + 1] += 0.16 * out[i - Math.round(rate * 0.151) * 2]
    }
    const gain = Math.min(1, (i / rate) * 70, (out.length - i) / (rate * 1.84))
    out[i] = Math.tanh(out[i] * 1.67) * gain
    out[i + 1] = Math.tanh(out[i + 1] * 1.67) * gain
  }
  return Buffer.from(out.buffer)
}
