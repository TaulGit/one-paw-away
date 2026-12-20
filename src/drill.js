import { Flight } from './session.js'
import { Painter } from './paint.js'
import { quietLevels } from './levels.js'
import { icon } from './icons.js'

// A separate copy of the real skimming route. Hold the first reach indefinitely,
// then train the opening and closing trial windows on the same trajectory.
const passes = [
  { title: '找到金圈', seconds: 0 },
  { title: '趁金圈还在', seconds: quietLevels[0].seconds },
  { title: '最后一扑', seconds: quietLevels[3].seconds },
]
export class ReachDrill {
  constructor(page, images, score) {
    this.page = page
    this.painter = new Painter(page.querySelector('#drill-view'), images)
    this.score = score
    this.pad = page.querySelector('.drill-pad')
    this.button = page.querySelector('#drill-button')
    this.tip = page.querySelector('#drill-tip')
    this.start(0)
  }
  start(index) {
    this.index = index
    const pass = passes[index]
    this.painter.clear()
    this.early = false
    this.lastMessage = ''
    this.page.querySelector('#drill-title').textContent = pass.title
    const heading = this.page.querySelector('#drill-progress')
    heading.setAttribute('aria-label', '第 ' + (index + 1) + ' 轮，共 3 轮')
    heading.innerHTML = passes
      .map(
        (_, i) =>
          '<span class="' +
          (i < index ? 'done' : i === index ? 'active' : '') +
          '">' +
          icon('paw') +
          '</span>'
      )
      .join('')
    this.flight = new Flight(
      { ...quietLevels[0], seconds: pass.seconds || quietLevels[0].seconds },
      {
        practice: false,
        onEvent: (event, p, info) => {
          this.painter.event(event, p, info)
          this.score.event(event, p)
        },
      }
    )
    this.flight.fire(this.flight.level.move[0])
    this.refresh()
  }
  tap() {
    const f = this.flight
    if (f.phase === 'reach') f.grasp()
    else if (f.phase === 'fly') this.early = true
    else if (f.p.end && f.resultAge > 0.28) {
      if (f.phase === 'win' && this.index === passes.length - 1) return true
      this.start(this.index + (f.phase === 'win' ? 1 : 0))
    }
    this.refresh()
    return false
  }
  update(dt, settings) {
    const f = this.flight
    if (this.index !== 0 || f.phase !== 'reach') f.update(dt)
    this.refresh()
    this.painter.render(f, settings, dt)
  }
  refresh() {
    const f = this.flight
    const key = this.index + '-' + f.phase + '-' + this.early
    if (this.lastMessage === key) return
    this.lastMessage = key
    const time = passes[this.index].seconds
    const next = passes[this.index + 1]
    let button, tip
    if (f.phase === 'reach') {
      button = '点一下，伸爪！'
      tip = time ? '在光圈消失前轻点画面' : '第一轮不限时，点画面或按空格'
    } else if (f.phase === 'loss') {
      button = '再试一次'
      tip = '慢了一点，金圈一亮就点'
    } else if (f.phase === 'win') {
      button = next ? '下一轮 · ' + next.seconds + ' 秒' : '完成练习'
      tip = next ? '牵住了！下一轮要看准时机' : '三轮全中！到关卡里试试吧'
      this.page.querySelector('#drill-progress .active')?.classList.add('done')
    } else {
      button = this.early ? '再等一下……' : '等金圈亮起'
      tip = time ? '这次有 ' + time + ' 秒伸爪' : '阿团会自己起跳，准备伸爪'
    }
    this.pad.dataset.phase = f.phase
    this.button.textContent = button
    this.tip.textContent = tip
  }
}
