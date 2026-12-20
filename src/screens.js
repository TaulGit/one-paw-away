import { asset } from './assets.js'
import { levels, quietLevels } from './levels.js'
import { HZ, starsCount } from './physics.js'
import { chapters, trails, dayCode, missText } from './session.js'
import { earned, nextStage, chapterDone, finished } from './progress.js'
import { icon, esc, pad, star, stars, action, round } from './icons.js'

const pic = (id, cls = '', alt = '') => '<img src="' + asset(id) + '" class="' + cls + '" alt="' + alt + '">'
export const center = (str, cls = '') => '<p class="center ' + cls + '">' + str + '</p>'
export const muted = (str) => center(str, 'muted')
export const row = (...inner) => '<div class="row">' + inner.join('') + '</div>'
export const gold = (id, label, ico = '') => action(id, label, ico, 'gold')
export const link = (id, label, ico = '') => action(id, label, ico, 'text')
export const hr = '<div class="hr"></div>'
export const tag = (str) => '<div class="tag">' + str + '</div>'
export const heading = (k, title) => tag(k) + '<h2>' + title + '</h2>'
const navKey = (id, label, ico) => action(id, '<i>' + icon(ico) + '</i>' + label, '', 'navkey')
export const modeNav =
  navKey('map', '选关', 'map') + navKey('daily', '每日九跳', 'trophy') + navKey('book', '手札', 'book')
const arrows = ['壹', '贰', '叁', '肆']
export const chapterName = (n) => '第' + arrows[n] + '幕 · ' + chapters[n].name
const time = (t) => (t / HZ).toFixed(2) + ' 秒'
export function menuTitle(profile) {
  const n = nextStage(profile)
  if (n === 0) return '开始追月'
  if (n === levels.length) return earned(profile) === 96 ? '重温旅程' : '再去摘星'
  return '继续追月<small>第 ' + pad(n + 1) + ' 关</small>'
}
export const helpCopy = {
  about:
    '你是白猫阿团。黑猫小满被许愿灯带到了月牙上。越过灯河、竹海和云阙，在天亮前牵住它的爪。碰到月牙就算过关，途中摘下的星星能解锁飞行尾迹。四幕共 32 关，另有 4 关轻爪试炼和每日九跳挑战。',
  controls:
    '点「开始追月」。在屏幕任意空白处朝要飞的方向滑动，松手起跳。飞行中再按住一次即可定格，换个方向滑动并松手再扑。只差一爪时，赶紧轻点屏幕伸爪。碰到月牙过关，失败后可立即重试。电脑也可用左右方向键瞄准、空格发射或定格，R 重试，Esc 暂停。点首页问号可先练习伸爪。',
}
export function helpPage() {
  const instruction = (img, title, body) =>
    '<div class="instruction">' + img + '<div><b>' + title + '</b>' + body + '</div></div>'
  return (
    heading('就差一爪', '关于游戏') +
    '<p>' +
    helpCopy.about +
    '</p>' +
    action(
      'drill',
      '<span>试试伸爪<small>三次短练习 · 不计分</small></span>' + icon('right'),
      'paw',
      'drill-entry'
    ) +
    '<h3>操作说明</h3>' +
    instruction(
      pic('leap'),
      '向前划，松手跳',
      '点「开始追月」。在任意空白处朝想去的方向滑动，虚线就是航迹。滑多远都一样快。'
    ) +
    instruction(
      icon('paw'),
      '空中还能再扑一次',
      '飞行中按住屏幕定格，重新滑动再松手。只轻点一下会保持定格，等你重新瞄准。'
    ) +
    instruction(
      pic('moon'),
      '差一点时，点屏幕伸爪',
      '金色光圈出现时，点任意空白处抓住小满。过关后可看回放，失败后直接再划。'
    ) +
    instruction(
      pic('ink'),
      '看准空隙',
      '两侧光墙和青鼓会反弹，蓝紫光环成对传送。避开刺云和上下边界，每跳最多飞 5 秒。'
    ) +
    instruction(icon('path'), '需要帮忙时', '闯关时点左下角的引路键，跟随金线滑动。走到拐点会自动定格。') +
    hr +
    '<p class="muted">键盘用 ← → 调角度，按住 Shift 微调。空格发射、定格或伸爪，R 重试，Esc 暂停。每日九跳没有引路和重试。</p>' +
    gold('dismiss', '知道啦', 'paw')
  )
}
export function drillPage() {
  return (
    '<div class="drill">' +
    '<div class="drill-head">' +
    tag('轻爪练习') +
    '<h2 id="drill-title">试试伸爪</h2>' +
    '<div id="drill-progress"></div></div>' +
    '<button type="button" data-act="drillTap" class="drill-pad" aria-labelledby="drill-tip drill-button">' +
    '<span class="drill-sky"><canvas id="drill-view" width="630" height="900" aria-hidden="true"></canvas></span>' +
    '<span class="drill-caption" role="status" aria-live="polite">' +
    '<span id="drill-tip"></span><span class="gold" id="drill-button"></span></span></button>' +
    '<div class="drill-links">' +
    link('dismiss', '返回说明', 'book') +
    link('drillAgain', '从头练习', 'replay') +
    '</div></div>'
  )
}
const toggleNames = [
  ['music', '背景音乐', '四幕夜曲'],
  ['sound', '动作音效', '起跳、触鼓和摘星的声音'],
  ['ghost', '上次轨迹', '失误后保留上一跳的虚线'],
  ['slow', '慢速练习', '仅闯关时生效，物理轨迹不变'],
  ['reduced', '减少动态效果', '关闭震动和大部分飘动粒子'],
]
const cloudLabels = {
  connecting: '正在连接神游',
  guest: '本次进度仅保留到离开游戏',
  ready: '已读取云存档',
  saved: '云存档已保存',
  writing: '保存到云端中',
  reading: '正在读取云存档',
  readError: '读档失败，当前进度仅在本次保留',
  writeError: '保存失败，进度暂存在本次游戏',
  unavailable: '神游连接中断，本次进度暂存',
  incompatible: '存档版本不兼容，已保留云端原档',
}
export function signal(platform) {
  const state = platform.state
  const error = ['readError', 'writeError', 'unavailable'].includes(state)
  return (
    '<div class="signal ' +
    (error ? 'error' : '') +
    '">' +
    icon('cloud') +
    esc(cloudLabels[state] || '') +
    (error ? '　' + link('sync', '重试') : '') +
    '</div>'
  )
}
export function settingsPage(platform) {
  const flags = platform.profile.settings
  return (
    heading('偏好', '设置') +
    '<div class="toggles">' +
    toggleNames
      .map(([key, title, desc]) =>
        action(
          'flag-' + key,
          '<span><b>' + title + '</b><small>' + desc + '</small></span><i class="switch"></i>',
          '',
          '',
          'role="switch" aria-checked="' + !!flags[key] + '"'
        )
      )
      .join('') +
    '</div><div id="sync-state">' +
    signal(platform) +
    '</div>' +
    row(link('help', '关于游戏与操作说明', 'help')) +
    gold('dismiss', '完成', 'check')
  )
}
export function mapPage(profile, n) {
  const total = earned(profile),
    id = nextStage(profile)
  const entries = levels.slice(n * 8, n * 8 + 8)
  let obtained = 0
  const keys = entries.map((l) => {
    const rec = profile.records[l.id]
    const open = l.id <= id
    obtained += rec?.stars || 0
    const status = rec ? stars(rec.stars) : icon(open ? 'paw' : 'lock')
    return action(
      'level-' + l.id,
      pad(l.id + 1) + status,
      '',
      'level-key' + (open ? (l.id === id ? ' current' : '') : ' locked'),
      'aria-label="第 ' +
        (l.id + 1) +
        ' 关 ' +
        l.name +
        (rec ? ' ' + rec.stars + ' 星' : '') +
        '"' +
        (open ? '' : ' disabled')
    )
  })
  return (
    heading(finished(profile) + ' / 32 关 · ' + total + ' 颗星', '追月图') +
    '<div class="chapter" style="background-image:linear-gradient(#06162722,#061627da),url(' +
    asset('sky' + n) +
    ')">' +
    round('prev', '上一幕', 'left') +
    '<div><div class="stage-label">' +
    chapterName(n) +
    '</div><p>' +
    obtained +
    ' / 24 星</p></div>' +
    round('next', '下一幕', 'right') +
    '</div>' +
    '<div class="level-grid">' +
    keys.join('') +
    '</div>' +
    (chapterDone(profile, n)
      ? row(
          action('quiet-' + n, profile.seals & (1 << n) ? '轻爪试炼 · 已获月印' : '轻爪试炼 · 取月印', 'moon')
        )
      : '') +
    '<p class="muted map-note">' +
    (id === 32
      ? '四幕已通关，可以重看手札或补齐星星。'
      : id < n * 8
        ? '先通过第 ' + pad(n * 8) + ' 关开启这一幕。'
        : '碰到月牙即过关，星星只记每关最高数。') +
    '</p>' +
    (id !== 32 ? gold('start', '前往第 ' + pad(id + 1) + ' 关', 'play') : gold('book', '翻开手札', 'book'))
  )
}
export function bookPage(profile) {
  const n = earned(profile)
  const album = chapters
    .map((ch, i) => {
      const unlocked = chapterDone(profile, i)
      return action(
        'page-' + i,
        pic('post' + i) + (unlocked ? '' : icon('lock')) + ch.name,
        '',
        '',
        unlocked ? '' : 'disabled'
      )
    })
    .join('')
  const seals = chapters
    .map((ch, i) =>
      action(
        'quiet-' + i,
        icon(profile.seals & (1 << i) ? 'paw' : chapterDone(profile, i) ? 'moon' : 'lock') + ch.name,
        '',
        profile.seals & (1 << i) ? 'seal-key won' : 'seal-key',
        chapterDone(profile, i) ? '' : 'disabled'
      )
    )
    .join('')
  const marks = trails
    .map((s, i) =>
      action(
        'trail-' + i,
        '<i style="--color:' +
          s.main +
          '"></i>' +
          s.name +
          '<small>' +
          (n < s.need ? s.need + ' ' + star(true) : i === profile.settings.trail ? '已装备' : '装备') +
          '</small>',
        '',
        i === profile.settings.trail ? 'chosen' : '',
        n < s.need ? 'disabled' : ''
      )
    )
    .join('')
  return (
    heading('收集 · ' + n + ' / 96 星', '月光手札') +
    '<div class="album">' +
    album +
    '</div><h3>四封回忆</h3><p class="muted">每通过一幕，就能读到阿团的一页回忆。</p>' +
    hr +
    '<h3>飞行尾迹</h3><p class="muted">收集星星解锁，换上喜欢的颜色。星星不会消耗。</p>' +
    '<div class="trails">' +
    marks +
    '</div>' +
    hr +
    '<h3>轻爪试炼</h3><p class="muted">每幕结束后解锁。擦过月牙，恰好差一爪。</p><div class="seals">' +
    seals +
    '</div>' +
    gold('map', '去摘星', 'flare')
  )
}
export function storyPage(n, continueId = null) {
  const chapter = chapters[n]
  return (
    heading(chapterName(n), chapter.title) +
    pic('post' + n, 'memory', chapter.title) +
    '<p>' +
    chapter.text +
    '</p>' +
    (continueId !== null
      ? gold(continueId, n === 3 ? '带小满回家' : '下一幕', n === 3 ? 'home' : 'next') +
        row(link('quiet-' + n, '新挑战 · 轻爪试炼', 'moon'))
      : gold('dismiss', '合上这一页', 'book'))
  )
}
export function quietPage(n) {
  const q = quietLevels[n]
  return (
    heading(chapters[n].name + ' · 轻爪试炼', q.name) +
    pic('moon', 'pair') +
    center('小满睡着了，别撞醒它。') +
    hr +
    '<p>让白猫从<span class="highlight">金色圆环</span>里擦过，避开红圈。飞到最近处时，点一下屏幕伸爪，拿到这一幕的月印。</p>' +
    '<p class="muted">本关金环宽 ' +
    (q.band / 26).toFixed(2) +
    ' 爪，伸爪时间 ' +
    q.seconds +
    ' 秒。金环里越靠中间越稳。</p>' +
    gold('trial-' + n, '轻轻起跳', 'paw')
  )
}
export function pausePage(f, run) {
  return (
    heading(
      run ? '每日九跳 · 第 ' + (run.results.length + 1) + ' 跳' : chapterName(f.level.chapter),
      '时间停住了'
    ) +
    center(f.level.name) +
    muted(run ? '每条路线只有一次起跳机会。' : f.level.hint) +
    gold('dismiss', '继续飞行', 'play') +
    (run
      ? row(action('exit', '退出本轮', 'exit'), action('settings', '设置', 'settings'))
      : row(action('reset', '重新起跳', 'replay'), action('map', '选关', 'map'))) +
    row(
      link('help', '玩法', 'help'),
      run ? '' : link('settings', '设置', 'settings'),
      run ? '' : link('home', '首页', 'home')
    )
  )
}
export function dailyPage(profile, logged) {
  const date = dayCode()
  const score = profile.daily?.day === date ? profile.daily.score : null
  return (
    heading(date.replaceAll('-', ' · '), '每日九跳') +
    pic('post2', 'daily-hero', '小满在云阙等你') +
    center(score === null ? '九条路，每条只跳一次。' : '今天最好 <b class="highlight">' + score + ' 分</b>') +
    muted('每天同一组路线，可从头再战。挑战不提供引路、慢速或单关重试。') +
    '<h3>怎样得分</h3><p class="muted">过关 1000 分，每颗星加 250 分。不转向加 200 分，伸爪成功加 150 分。每擦过一朵乌云加 100 分，上限 300 分。每多连过一关加 100 分，上限 500 分。失误得 0 分，连胜中断。</p>' +
    gold('beginDaily', '开始挑战', 'play') +
    row(action('ranks', '今日榜', 'trophy'), action('share', '约朋友', 'share')) +
    (logged ? '' : muted('登录神游后可上榜和生成挑战链接。'))
  )
}
export function leaderboardPage(result) {
  let body = ''
  if (!result) body = muted('正在读取今日榜…')
  else if (result.error) body = center(esc(result.error))
  else {
    body = center(esc(result.mine), 'highlight') + hr
    if (result.status === 'DELAYED') body += muted('排名还在计算，请稍后刷新。')
    else if (result.status === 'EMPTY') body += muted('今日还没有成绩，等你来跳第一回。')
    else
      body +=
        '<ol>' +
        result.items
          .map(
            (x) =>
              '<li class="rank ' +
              (x.player?.isCurrentPlayer ? 'me' : '') +
              '"><b>' +
              esc(x.rank) +
              '</b><span>' +
              esc(x.player?.displayName || '无名猫') +
              '</span><strong>' +
              esc(x.value) +
              '</strong></li>'
          )
          .join('') +
        '</ol>'
  }
  return (
    heading('每日九跳 · 前十名', '今日榜') +
    body +
    row(action('refresh', '刷新', 'replay'), action('dismiss', '返回', 'left'))
  )
}
export function sharePage(result) {
  const top = heading('每日九跳', '约朋友同跳')
  if (!result) return top + muted('正在生成挑战链接…')
  if (result.error) return top + center(esc(result.error)) + gold('dismiss', '返回')
  return (
    top +
    center(
      result.wechat ? '点页面右上角 ···，选择「发送给朋友」。' : '把链接发给朋友，一起试试今天的九条路线。'
    ) +
    '<input class="share-field" aria-label="挑战链接" readonly value="' +
    esc(result.url) +
    '">' +
    gold('copy', '复制挑战链接', 'share')
  )
}

export function resultPage(f, run, points, profile, notice) {
  const p = f.p,
    won = p.end === 'win',
    n = won ? starsCount(p.collected) : 0,
    id = f.level.id
  if (f.level.quiet)
    return (
      '<div class="result">' +
      tag(chapterName(f.level.chapter) + ' · 轻爪试炼') +
      pic('pair', 'pair') +
      '<h2>月印到手</h2>' +
      center('刚好差 ' + Math.max(0.01, p.closest / 26).toFixed(2) + ' 爪') +
      muted('嘘，让它再睡一会儿。') +
      gold('book', '查看手札', 'book') +
      row(action('reset', '再试一次', 'replay'), action('replay', '看回放', 'play')) +
      row(link('map', '选关', 'map'), link('home', '首页', 'home')) +
      '</div>'
    )
  const title = won ? (p.grasp ? '抓住了！' : n === 3 ? '满载星光！' : '牵到你了！') : missText(p)
  const metric = won
    ? time(p.tick) +
      '　·　' +
      (p.used ? '空中转向' : '一跃直达') +
      (p.grazes ? '　·　擦边 × ' + p.grazes : '')
    : '这次没碰到月牙'
  let html =
    '<div class="result">' +
    tag(run ? '每日九跳 · ' + run.results.length + ' / 9' : '第 ' + pad(id + 1) + ' 关 · ' + f.level.name) +
    pic(won ? 'pair' : 'idle', 'pair') +
    '<h2>' +
    title +
    '</h2>' +
    stars(n) +
    '<p class="meta">' +
    metric +
    '</p>'
  if (run) {
    html +=
      '<div class="number">+' +
      points.total +
      '</div>' +
      muted('累计 ' + run.score + ' 分　·　连过 ' + run.streak + ' 关')
    if (won)
      html +=
        '<div class="points"><span>摘星 +' +
        points.stars +
        '</span><span>技巧 +' +
        points.style +
        '</span><span>连胜 +' +
        points.combo +
        '</span></div>'
    html += gold('advance', run.done ? '查看总分' : '下一跳', 'next')
  } else {
    const done = id === levels.length - 1,
      memory = (id + 1) % 8 === 0
    html +=
      muted(notice || (n === 3 ? '三颗都带回来了。' : '过关啦，随时可以回来摘齐星星。')) +
      gold('advance', memory ? (done ? '看结局' : '打开回忆') : '下一关', memory ? 'book' : 'next') +
      row(action('reset', '再跳一次', 'replay'), action('replay', '看回放', 'play')) +
      row(link('map', '选关', 'map'), link('home', '首页', 'home'))
  }
  return html + '</div>'
}
export function finishPage(run, platform, ticket, tip = '') {
  const won = run.results.filter((r) => r.won).length
  const score = run.score
  const best = platform.profile.daily?.day === run.day ? platform.profile.daily.score : score
  const ready = platform.loggedIn && ticket && !(ticket.receipt || ticket.locked || ticket.busy)
  return (
    heading('每日九跳 · ' + run.day, won === 9 ? '九跃全中！' : '九跃归来') +
    center('<span class="number">' + score + '</span> 分') +
    muted('成功 ' + won + ' 跳　·　个人今日最佳 ' + best + ' 分') +
    '<div class="tiles">' +
    run.results
      .map(
        (r, i) =>
          '<span class="' +
          (r.won ? '' : 'zero') +
          '" title="第 ' +
          (i + 1) +
          ' 跳 · ' +
          r.total +
          ' 分">' +
          (r.won ? icon('paw') : '–') +
          '</span>'
      )
      .join('') +
    '</div>' +
    (tip
      ? center(esc(tip), 'highlight')
      : muted(platform.loggedIn ? '点「提交成绩」参与今日排名。' : '登录神游后可以参与今日榜。')) +
    gold('beginDaily', '再战九跳', 'replay') +
    row(ready ? action('post', '提交成绩', 'cloud') : '', action('ranks', '今日榜', 'trophy')) +
    row(link('share', '约朋友', 'share'), link('home', '首页', 'home'))
  )
}
