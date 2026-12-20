import { asset } from './assets.js'
const glyphs = {
  play: '<path fill="currentColor" stroke="none" d="M6 4Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z"/>',
  back: '<path d="M14 5 7 12 14 19M7 12H22"/>',
  right: '<path d="M9 5 16 12 9 19"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  next: '<path d="M5 12H20M14 6L20 12L14 18"/>',
  trophy: '<path d="M6 3h12v5c0 9-12 9-12 0ZM6 5H2q0 6 5 6m11-6h4q0 6-5 6M12 15v5m-5 1h10"/>',
  settings:
    '<path d="M3 6h4m5 0h9M3 12h10m5 0h3M3 18h3m5 0h10"/><circle cx="9.5" cy="6" r="2.4"/><circle cx="15.5" cy="12" r="2.4"/><circle cx="8.5" cy="18" r="2.4"/>',
  map: '<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15"/>',
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M8.8 9a3.2 3.2 0 1 1 5.1 2.5q-1.9.9-1.9 2.2m0 3.3v.1"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  book: '<path d="M12 6q-5-4-10-2v14q5-2 10 2 5-4 10-2V4q-5-2-10 2v14"/>',
  replay: '<path d="M4 11a8 8 0 1 1 2 6m-2-6V5m0 6h6"/>',
  pause: '<path d="M8 6v12M16 6v12" stroke-width="4"/>',
  home: '<path d="m2 11 10-9 10 9m-17-2v11h5v-7h4v7h5V9"/>',
  sound: '<path d="M3 9h4l6-5v16l-6-5H3zM16 9q3 3 0 6m3-9q6 6 0 12"/>',
  muted: '<path d="M3 9h4l6-5v16l-6-5H3zM17 10l5 5m-5 0 5-5"/>',
  moon: '<path d="M21 14A9.4 9.4 0 1 1 10 3c-4 7 4 15 11 11Z"/><path d="M17 2v6M14 5h6"/>',
  flare: '<path d="m12 1 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  exit: '<path d="M11 4H4v16h7m-1-8h12m-5-5 5 5-5 5"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  path: '<path d="M5 18h10a4 4 0 0 0 0-8H9a3 3 0 0 1 0-6h7"/><circle cx="4" cy="18" r="2"/><path d="m17 1 1.5 2L21 4l-2.5 1L17 7l-1-2-2-1 2-1Z"/>',
  cloud: '<path d="M6 18C0 18 0 9 6 9 7 2 17 2 18 9 24 9 24 18 18 18Z"/><path d="m9 13 2 2 4-4"/>',
  share:
    '<circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><circle cx="5" cy="12" r="3"/><path d="M8 11l7-5m-7 7 7 5"/>',
  paw: '<g stroke="none" fill="currentColor"><ellipse cx="4" cy="10" rx="2.6" ry="3.2"/><ellipse cx="9" cy="5.3" rx="2.5" ry="3.3"/><ellipse cx="15.3" cy="5.3" rx="2.5" ry="3.3"/><ellipse cx="20" cy="10" rx="2.6" ry="3.2"/><path d="M5 17Q12 5 19 17Q21 23 14 21Q12 20 10 21Q3 23 5 17"/></g>',
}
export function icon(name, cls = '') {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" class="ic ' +
    cls +
    '" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' +
    (glyphs[name] || '') +
    '</svg>'
  )
}
export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]
  )
export const pad = (n) => String(n).padStart(2, '0')
export const star = (on) => '<img class="star ' + (on ? '' : 'off') + '" src="' + asset('star') + '" alt="">'
export const stars = (n) =>
  '<span aria-label="' + n + ' 颗星" class="stars">' + [0, 1, 2].map((i) => star(n > i)).join('') + '</span>'
export const action = (id, label, svg = '', style = 'soft', attrs = '') =>
  '<button type="button" class="' +
  style +
  '" data-act="' +
  id +
  '" ' +
  attrs +
  '>' +
  (svg ? icon(svg) : '') +
  label +
  '</button>'
export const round = (id, label, svg) =>
  action(id, '', svg, 'orb', 'aria-label="' + label + '" title="' + label + '"')
