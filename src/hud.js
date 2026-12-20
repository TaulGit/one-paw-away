import { icon, round, stars, pad } from './icons.js'
import { starsCount, HZ } from './physics.js'
import { missText } from './session.js'

export function header(f, run) {
  const h = run
    ? '<b>' + run.results.length + '/9</b> ' + run.score + ' 分'
    : f.replay
      ? '回放 · ' + f.level.name
      : (f.level.quiet ? '' : '<b>' + pad(f.level.id + 1) + '</b>') + f.level.name
  const now = run && !f.p.end ? h.replace(run.results.length + '/9', run.results.length + 1 + '/9') : h
  return (
    round(f.replay ? 'exitReplay' : 'pause', f.replay ? '退出回放' : '暂停', f.replay ? 'close' : 'pause') +
    '<div class="title"><h2>' +
    now +
    '</h2>' +
    (f.level.quiet ? '<span class="quiet-tag">轻 爪 试 炼</span>' : stars(starsCount(f.p.collected))) +
    '</div>' +
    (run
      ? round('scoreInfo', '计分规则', 'trophy')
      : f.replay
        ? round('againReplay', '重放', 'replay')
        : round('reset', '重试', 'replay'))
  )
}

const hint = (title, desc = '', long = false) =>
  '<div class="prompt"><div class="big-tip ' +
  (long ? 'wide-copy' : '') +
  '">' +
  title +
  '</div>' +
  (desc ? '<span class="minor">' + desc + '</span>' : '') +
  '</div>'
export function tips(f, profile, attempt, run) {
  const { p, phase, guide, level: l } = f
  if (f.replay) return hint('重温这一跳', '点左上角或按 Esc 退出')
  let copy
  const guideKey = !run && !p.flying
  if (phase === 'loss') copy = hint(missText(p), run ? '下一跳继续' : '再划一下，立刻重跳')
  else if (phase === 'win')
    copy = hint(f.level.quiet ? '小满还在做梦' : p.grasp ? '这一爪，刚刚好！' : '碰到小满啦')
  else if (phase === 'reach') copy = hint('点一下，伸爪！', '趁金色光圈还在')
  else if (phase === 'hold') copy = hint(icon('paw') + '已定格 · 滑动改向', '松手再扑，可点右侧继续飞')
  else if (phase === 'aim')
    copy = hint(
      '松手起跳',
      l.quiet ? '目标是金环，避开红色中心' : guide ? '对准金色虚线，拐点自动停住' : '拖得远一点，角度调得更准'
    )
  else if (phase === 'fly') {
    copy = p.used
      ? hint('转向已用', '靠近月牙时留意金色光圈')
      : hint(
          '<span class="acc">' + icon('paw') + '按住定格</span>',
          guide ? '拐点会自动停住' : '还能转向一次'
        )
  } else if (guide) copy = hint('跟着金线滑动', '对准后松手，拐点自动定格')
  else if (run) copy = hint(l.name, '滑动起跳 · 空中可转向一次')
  else if (attempt >= 2) copy = hint('试试左侧的引路键', '或沿上次的轨迹微调')
  else if (l.quiet) copy = hint('擦金环，别碰红圈', '出现倒计时就点一下伸爪')
  else if (l.id === 0) copy = hint('向月牙滑动，松手跳', '在任意空白处划都可以')
  else if (l.id === 1) copy = hint('空中按住，转向再扑', '按下时，时间会停住')
  else
    copy = hint(l.hint, profile.records[l.id]?.move ? '右侧可重看最佳一跳' : '滑动起跳 · 空中按住转向', true)
  const left = guideKey
    ? round('guide', guide ? '关闭引路' : '引路', 'path').replace(
        'class="orb"',
        'class="orb' + (guide ? ' guide-active' : '') + '" data-tag="引路"'
      )
    : round('help', '操作说明', 'help')
  const right =
    phase === 'hold'
      ? round('unhold', '继续原来的方向', 'play')
      : !run && !p.flying && profile.records[l.id]?.move
        ? round('best', '最佳回放', 'play')
        : round('settings', '设置', 'settings')
  return left + copy + right
}

export function historyLine(f) {
  return { nodes: f.nodes, closest: f.p.closest, nearX: f.p.nearX, nearY: f.p.nearY }
}
export function recordNotice(profile, flight, wasBest, unlock) {
  if (unlock) return '手札中解锁了「' + unlock.name + '」尾迹'
  if (wasBest) return '刷新了这关的最佳记录'
  const r = profile.records[flight.level.id]
  if (!r || (r.tick === flight.p.tick && r.stars === starsCount(flight.p.collected))) return ''
  return '最佳 ' + r.stars + ' 星 · ' + (r.tick / HZ).toFixed(2) + ' 秒'
}
