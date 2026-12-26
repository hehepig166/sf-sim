import { phase, defenderPhase } from '../engine/timing.js'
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
  function display() {
    history.innerHTML = inputs.map(({id,frame}) => typeof id === 'string'
      ? '<b>'+attackIcon(id)+'<small>F'+frame+'</small></b>' : directionIcon(id)).join('')
  }
  function push(id,frame) {
    if (id === 5) return
    inputs.unshift({id,frame})
    inputs.splice(18)
    display()
  }
  function clear() { inputs.length = 0; display() }
  byId('clear').onclick = clear

  function update(session) {
    const actions = session.last ? session.actions : session.example
    const last = actions.at(-1)
    const end = Math.max(last?.end ?? 0,last?.defenderEnd ?? 0)
    const size = Math.ceil(Math.max(60, Math.min(160, end)) / 10) * 10
    const start = Math.max(0,end-size)
    const key = actions.map(a => a.id+a.start+a.outcome+a.end+a.defenderEnd).join('/')
    if (key !== lastKey) {
      lastKey = key
      seek.min = start
      seek.max = start + size
      seek.disabled = !last
      seek.style.cursor = last ? 'ew-resize' : 'default'
      seek.title = last ? 'Pause and inspect the timeline' : 'Perform a move to view its frames'
      const attacker = [], defender = []
      for (let t = start; t < start + size; t++) {
        const a = actions.findLast(a => a.start <= t)
        const hit = actions.findLast(a => a.contact <= t)
        attacker.push('<span class="'+phase(a,t)+'"></span>')
        defender.push('<span class="'+defenderPhase(hit,t)+'"></span>')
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
    const hit = actions.findLast(a => a.contact <= f)
    const state = (name, end) => name === 'idle' ? 'ready' : name+' · '+(end-f)+'f to act'
    byId('readings').textContent = !session.last && last ? 'Demo preview · Drag to inspect'
      : 'P1 '+state(phase(a,f),a?.end)+'   /   CPU '+state(defenderPhase(hit,f),hit?.defenderEnd)
  }
  return { push, clear, update }
}
