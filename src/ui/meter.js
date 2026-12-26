import { lastImpact, dummyState } from '../engine/contact.js'
import { phase } from '../engine/timing.js'
import { t } from './i18n.js'
import { directionIcon, attackIcon } from './notation.js'

export function makeMeter() {
  const byId = id => document.getElementById(id)
  const seek = byId('seek')
  const history = byId('inputs')
  const track = byId('track')
  const target = byId('target')
  const ticks = byId('ticks')
  const cursor = byId('cursor')
  let lastKey
  const inputs = []
  function push(dir, buttons, tick) {
    const key = dir+buttons.join('')
    if (inputs[0]?.key === key || (!inputs.length && key === '5')) return
    inputs.unshift({key,dir,buttons,tick})
    inputs.splice(24)
    renderHistory()
  }
  function renderHistory() {
    history.innerHTML = inputs.map(({dir,buttons,tick},i) => {
      const arrow = dir === 5 ? '<i class="neutral" aria-label="'+t('Neutral')+'"></i>' : directionIcon(dir)
      const duration = i ? Math.min(999, Math.max(1,inputs[i-1].tick-tick)) : 1
      return '<div><small>'+duration+'</small>'+arrow+buttons.map(attackIcon).join('')+'</div>'
    }).join('')
  }
  function clear() { inputs.length = 0; history.replaceChildren() }
  byId('clear').onclick = clear

  function update(session,tick) {
    if (inputs.length && !byId('history').hidden) {
      const count = history.firstElementChild.firstElementChild
      const value = String(Math.max(1, Math.min(999,tick-inputs[0].tick+1)))
      if (count.textContent !== value) count.textContent = value
    }
    if (byId('meter').hidden) return
    const actions = session.last ? session.actions : session.example
    const last = actions.at(-1)
    const end = Math.max(last?.rush?.end ?? last?.end ?? 0,last?.defenderEnd ?? 0)
    const size = Math.ceil(Math.max(60, Math.min(160, end)) / 10) * 10
    const start = Math.max(0,end-size)
    const key = actions.map(a => [a.id,a.start,a.contact,a.outcome,a.end,a.defenderEnd,a.rush?.start,a.move.jabs].join(':')).join('/')
    if (key !== lastKey) {
      lastKey = key
      seek.min = start
      seek.max = start + size
      seek.disabled = !last
      seek.style.cursor = last ? 'ew-resize' : 'default'
      seek.title = t(last ? 'Pause and inspect the timeline' : 'Perform a move to view its frames')
      const attacker = [], defender = []
      for (let t = start; t < start + size; t++) {
        const a = actions.findLast(a => a.start <= t)
        const hit = lastImpact(actions,t)
        attacker.push('<span class="'+phase(a,t)+'"></span>')
        defender.push('<span class="'+dummyState(a,hit,t).phase+'"></span>')
      }
      track.innerHTML = attacker.join('')
      target.innerHTML = defender.join('')
      const step = size > 120 ? 30 : size > 70 ? 20 : 10
      const labels = [0]
      for (let t=step; t<=size-step*.75; t+=step) labels.push(t)
      labels.push(size)
      ticks.innerHTML = labels.map(t => '<span style="left:'+t/size*100+'%">'+(t+start)+'</span>').join('')
    }
    const f = Math.max(start,Math.min(session.frame,start+size))
    cursor.style.left = 100*(f-start)/size + '%'
    seek.value = f
    const a = actions.findLast(a => a.start <= f)
    const hit = lastImpact(actions,f)
    const state = (name, end) => name === 'idle' ? t('ready') : t(name)+' · '+t('{}f to act',Math.max(0,end-f))
    const p1 = state(phase(a,f),a?.rush?.ready ?? a?.end)
    const response = dummyState(a,hit,f)
    const cpu = state(response.phase,f+response.left)
    const advantage = !a || a.advantage == null || a.rush || f < a.contact ? '' :
      '   /   '+(a.knockdown ? t('KD')+' ' : '')+(a.advantage>0 ? '+' : '')+t('{}f',a.advantage)
    byId('readings').textContent = !session.last && last ? t('Demo preview')
      : 'P1 '+p1+'   /   CPU '+cpu+advantage
  }
  return { push, clear, update, refreshLabels() { lastKey = null; renderHistory() } }
}
