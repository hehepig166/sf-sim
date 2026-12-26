import test from 'node:test'
import assert from 'node:assert/strict'
import { METER_SIZE, meterFrame, makeMeter } from '../src/ui/meter.js'
import { characterData } from '../src/characters.js'
import { Session } from '../src/engine/session.js'
import ingrid from '../data/ingrid/2026-12-17.json' with {type:'json'}

test('each column maps to one frame of the latest 80, including after multiple wraps',()=>{
  assert.equal(METER_SIZE,80)
  for (const latest of [-1,0,4,78,79,80,81,159,160,185,320,1025]) {
    const frames = Array.from({length:80},(_,column)=>meterFrame(latest,column))
    const visible = frames.filter(f=>f!=null).sort((a,b)=>a-b)
    const length = Math.min(80,latest+1)
    assert.deepEqual(visible,Array.from({length},(_,i)=>latest-length+1+i))
    for (const frame of visible) assert.equal(frames[frame%80],frame)
  }
})

test('the same P1 and CPU cells serve a jab, a 186-tick hold, scrubbing and a reset',t=>{
  const node = ()=>({children:[],style:{},append(child){this.children.push(child)},addEventListener(){}})
  const elements = {}
  globalThis.document = {createElement:node,getElementById:id=>elements[id]??=node()}
  t.after(()=>{delete globalThis.document})
  const meter = makeMeter()
  const {moves,policy,movement} = characterData(ingrid)
  const s = new Session(moves,[],policy,'hit',movement)
  const update = ()=>meter.update(s,s.frame)
  const to = f=>{ while (s.frame<f) s.tick(); update() }
  update()
  const lanes = [elements.track,elements.target]
  const original = lanes.flatMap(lane=>lane.children)
  const check = n=>{
    for (const lane of lanes) {
      assert.equal(lane.children.length,80)
      assert.equal(lane.children.filter(el=>el.className.includes('previous')).length,n)
    }
    lanes.flatMap(lane=>lane.children).forEach((cell,i)=>assert.equal(cell,original[i]))
    assert.equal(elements.ticks.children.length,9)
  }
  check(0)
  assert.equal(elements.seek.disabled,true)
  s.press('5LP')
  to(3)
  check(0)
  assert.equal(elements.track.children[3].className,'active')
  assert.equal(elements.target.children[3].className,'hitstun')
  assert.equal(elements.track.children[4].className,'')
  s.reset()
  s.press('214LP',true)
  to(79)
  check(0)
  to(80)
  check(79)
  assert.equal(elements.track.children[0].className,'charge')
  assert.equal(elements.track.children[1].className,'charge previous')
  assert.equal(elements.cursor.style.left,'0.625%')
  to(159)
  check(0)
  to(160)
  check(79)
  to(186)
  check(54)
  assert.equal(elements.seek.max,186)
  s.demo=true
  s.frame=21
  update()
  check(0)
  assert.equal(elements.track.children[22].className,'')
  s.reset()
  update()
  check(0)
  assert.ok(original.every(cell=>cell.className===''))
})
