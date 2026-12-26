import { lastImpact, dummyState } from '../engine/contact.js'
import { phase } from '../engine/timing.js'
import { t } from './i18n.js'
import { directionIcon, attackIcon } from './notation.js'

// Each column represents one simulation tick. At the right edge writing
// wraps to column zero, leaving the older cells visible until replaced.
export const METER_SIZE = 80

export function meterFrame(latest,column) {
  const frame = latest - (latest-column+METER_SIZE)%METER_SIZE
  return frame>=0 ? frame : null
}

export function makeMeter() {
  const byId = id => document.getElementById(id)
  const seek = byId('seek')
  const history = byId('inputs')
  const track = byId('track')
  const target = byId('target')
  const ticks = byId('ticks')
  const cursor = byId('cursor')
  const cells = Array.from({length:METER_SIZE},(_,i)=>{
    const p1 = document.createElement('span')
    const cpu = document.createElement('span')
    track.append(p1)
    target.append(cpu)
    if (i%10===0) label(i)
    return {p1,cpu}
  })
  label(METER_SIZE)
  function label(n) {
    const mark = document.createElement('span')
    mark.style.left = n*100/METER_SIZE+'%'
    mark.textContent = n
    ticks.append(mark)
  }

  // Native keyboard seeking spans the full recording. Map pointer positions
  // onto the visible ring, keeping that mapping stable throughout a drag.
  let drag, latest = -1
  function scrub(e) {
    if (e.pointerId!==drag?.pointerId) return
    const {left,width} = seek.getBoundingClientRect()
    const column = Math.max(0,Math.min(METER_SIZE-1,Math.floor((e.clientX-left)/width*METER_SIZE)))
    const at = meterFrame(drag.latest,column) ?? drag.latest
    if (at===drag.at) return
    drag.at = at
    seek.value = at
    seek.dispatchEvent(new Event('input',{bubbles:true}))
  }
  // Suppress the extra native range jump produced by a synthesized tap.
  seek.addEventListener('touchstart',e=>e.preventDefault(),{passive:false})
  seek.onpointerdown = e => {
    if (e.button!==0 || drag || latest<0 || seek.disabled) return
    e.preventDefault()
    drag = {pointerId:e.pointerId,latest}
    seek.setPointerCapture(e.pointerId)
    scrub(e)
  }
  seek.onpointermove = scrub
  seek.onlostpointercapture = () => { drag = null }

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

  function fill(actions,through) {
    const first = Math.floor(through/METER_SIZE)*METER_SIZE
    for (const [i,cell] of cells.entries()) {
      const frame = meterFrame(through,i)
      const previous = frame!=null && frame<first
      if (cell.actions===actions && cell.frame===frame && cell.previous===previous) continue
      const action = frame==null ? null : actions.findLast(a=>a.start<=frame)
      const impact = action && lastImpact(actions,frame)
      const dim = previous ? ' previous' : ''
      cell.p1.className = action ? phase(action,frame)+dim : ''
      cell.cpu.className = action ? dummyState(action,impact,frame).phase+dim : ''
      cell.frame = frame
      cell.previous = previous
      cell.actions = actions
    }
  }

  let lastKey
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
    const f = Math.min(session.frame,end)
    const preview = !session.last && !!last
    latest = drag?.latest ?? Math.min(end-1,preview ? METER_SIZE-1 : f)
    // A cancel or change of contact can revise cells already on screen.
    const key = actions.map(a=>[a.id,a.start,a.contact,a.outcome,a.end,a.defenderEnd,a.rush?.start,a.move.jabs].join(':')).join('/')
    if (lastKey!==key) {
      lastKey = key
      for (const cell of cells) cell.frame = undefined
      seek.max = end
      seek.disabled = !last
      seek.title = t(last ? 'Pause and inspect the timeline' : 'Perform a move to view its frames')
    }
    fill(actions,latest)
    const at = end===0 ? 0 : f===end ? (end-1)%METER_SIZE+1 : f%METER_SIZE+.5
    cursor.style.left = 100*at/METER_SIZE+'%'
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
