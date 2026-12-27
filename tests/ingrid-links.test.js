import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { characterData } from '../src/characters.js'
import { Buttons } from '../src/engine/buttons.js'
import { totals } from '../src/engine/contact.js'
import { collision } from '../src/engine/geometry.js'
import { CommandReader } from '../src/engine/input.js'
import { relative, stage } from '../src/engine/movement.js'
import { Session } from '../src/engine/session.js'
import { actionTick } from '../src/engine/track.js'

const read = name => JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)))
const versions = read('index').versions.map(v=>characterData(read('ingrid/'+v)))
const wait = (s,frame)=>{
  assert.ok(frame>=s.frame)
  for (let n=frame-s.frame;n>0;n--) s.tick()
  assert.equal(s.frame,frame)
}

function practice(data,side=1,{crests=0,corner=false,spawn=stage.spawn,opening='hit'}={}) {
  const s = new Session(data.moves,[],{...data.policy,initialCrests:crests},opening,{...data.movement,corner,spawn})
  if (side===-1) Object.assign(s.body,{x:-s.body.x,foe:-s.body.foe,facing:-1})
  const reader = new CommandReader(data.policy), buttons = new Buttons()
  const direction = dir=>{
    s.direction(relative(dir,side))
    reader.set(dir,s.body.time)
  }
  const tap = (...keys)=>{
    keys.forEach((key,i)=>{
      buttons.update(keys.slice(0,i+1))
      buttons.press(s,reader,key,s.body.time)
    })
    buttons.update([])
  }
  const command = (motion,...keys)=>{
    for (const dir of motion) {
      direction(+dir)
      s.tick()
    }
    tap(...keys)
    direction(5)
  }
  return {s,direction,tap,command}
}

// Verify the actual world positions recorded during playback, in addition
// to the schedule projected at button press.
function finish(s,hits) {
  wait(s,s.finish)
  assert.ok(s.actions.every(a=>a.outcome==='hit'))
  for (const a of s.actions) for (const e of a.events) {
    if (e.linked) continue
    const body = s.path[e.frame]
    assert.ok(collision(body,a.id,a.move,actionTick(a,e.frame)),a.id+' at '+e.frame)
  }
  assert.equal(totals(s.actions,s.frame).hits,hits)
}

test('every cancel input queues a normal through freeze and a beam through heavy launcher recovery',()=>{
  for (const data of versions) for (const side of [-1,1]) for (const input of ['DR','pair','66']) {
    const {s,direction,tap,command} = practice(data,side)
    direction(2)
    tap('MP')
    direction(5)
    wait(s,s.last.contact+1)
    if (input==='66') for (const dir of [6,5,6,5]) direction(dir)
    else if (input==='pair') tap('MP','MK')
    else tap('DR')
    const rush = s.last.rush
    assert.equal(s.drive,3)
    wait(s,rush.start+2)
    direction(2)
    tap('HP')
    assert.equal(s.last.start,rush.ready)
    assert.equal(s.last.transition,'rush')
    assert.equal(s.last.advantage,5)
    wait(s,s.last.contact)
    command('236','HK')
    const launcher = s.last
    assert.equal(launcher.id,'236HK')
    assert.equal(actionTick(launcher,launcher.launch),77)
    wait(s,launcher.launch-7)
    command('214','MP')
    assert.equal(s.last,launcher)
    wait(s,launcher.launch)
    assert.equal(s.last.start,launcher.launch)
    assert.equal(s.last.move.airborne,true)
    assert.equal(s.last.id,'214MP')
    finish(s,7)
    assert.equal(totals(s.actions,s.frame).damage,2623)
    assert.equal(s.drive,3)
  }
})

test('rush buffering preserves the start frame, guard gaps and the next ordinary link',()=>{
  for (const data of versions) for (const offset of [1,10,17,24]) {
    const {s} = practice(data)
    s.press('2LP')
    wait(s,s.last.contact)
    s.press('DR')
    const {ready,press} = s.last.rush
    wait(s,press+offset)
    s.press('5LP')
    assert.equal(s.last.start,ready)
    wait(s,s.last.end-2)
    s.press('5MP')
    finish(s,3)
    const {s:late} = practice(data)
    late.press('2MP')
    wait(late,late.last.contact)
    late.press('DR')
    wait(late,late.last.rush.ready+1)
    late.press('2HP')
    assert.equal(late.last.outcome,'block')
    assert.equal(late.notice.kind,'guarded')
  }
})

test('a single air command can be entered four ticks early, but a block or whiff never launches',()=>{
  for (const data of versions) for (const side of [1,-1]) {
    for (const offset of [-5,-4,-1,0,3]) for (const id of ['214MP','214HP','214PP']) {
      const {s} = practice(data,side,{crests:2})
      s.press('236HK')
      const a = s.last
      wait(s,a.launch+offset)
      s.press(id)
      wait(s,a.launch+4)
      if (offset<-4) {
        assert.equal(s.last,a)
        continue
      }
      assert.equal(s.last.id,id)
      assert.ok(s.last.move.airborne)
      assert.equal(s.last.start,Math.max(a.launch,a.launch+offset))
      finish(s,4+s.last.events.length)
      const {contact,stop,caught} = s.last
      assert.ok(caught>0)
      for (let t=contact;t<=contact+stop;t++) assert.equal(s.path[t].foeLift,caught)
      assert.equal(s.crests,id==='214MP'?2:0)
      assert.equal(s.drive,id==='214PP'?4:6)
    }
    for (const opening of ['block','whiff']) {
      const {s} = practice(data,side,{opening})
      s.press('236HK')
      assert.equal(s.last.launch,null)
      wait(s,s.last.end-10)
      s.press('214MP')
      assert.equal(s.last.id,'236HK')
      assert.equal(s.body.airborne,false)
    }
  }
})

test('a wall keeps the zero-crest OD beam close enough for both medium kicks',()=>{
  for (const data of versions) for (const side of [-1,1]) for (const corner of [false,true]) {
    const {s} = practice(data,side,{corner})
    s.press('214PP')
    const beam = s.last
    assert.equal(beam.juggle.count,2)
    wait(s,beam.end-4)
    s.press('236MK')
    assert.equal(s.last.id,'236MK')
    if (corner) {
      finish(s,4)
      assert.ok(s.path[s.last.contact].foeLift>0)
    } else assert.equal(s.last.outcome,'whiff')
  }
})

test('dash follow-ups use the beam launch count, time in the air and actual distance',()=>{
  for (const data of versions) for (const side of [-1,1]) for (const crests of [1,2]) {
    const {s,direction,command} = practice(data,side,{crests})
    command('214','LP','MP')
    const beam = s.last
    assert.equal(beam.juggle.count,crests===1 ? 2 : 0)
    wait(s,beam.end-2)
    for (const dir of [6,5,6,5]) direction(dir)
    wait(s,beam.end+data.movement.dashForward-5)
    command('236',crests===1 ? 'MK' : 'HK')
    wait(s,beam.end+data.movement.dashForward+1)
    assert.equal(s.last.id,crests===1 ? '236MK' : '236HK')
    assert.ok(s.last.contact<beam.juggle.land)
    if (crests===2) {
      const launch = s.last.launch
      wait(s,launch-5)
      command('214','MP')
      wait(s,launch)
      assert.ok(s.last.move.airborne)
    }
    finish(s,crests===1 ? 5 : 9)
    assert.equal(s.crests,0)
    assert.equal(s.drive,4)
  }
})

test('the same follow-up misses from far away, after landing, or over the juggle limit',()=>{
  for (const data of versions) for (const setup of ['range','late','limit']) {
    const {s} = practice(data,1,{crests:setup==='limit'?1:2,spawn:setup==='range'?1000:164,corner:setup==='limit'})
    s.press('214PP')
    const beam = s.last
    wait(s,setup==='late' ? beam.juggle.land-26 : beam.end)
    s.press('236HK')
    assert.equal(s.last.id,'236HK')
    assert.equal(s.last.outcome,'whiff')
    assert.equal(s.last.launch,null)
  }
})

test('an air beam can carry the juggle into a landing follow-up at the wall',()=>{
  for (const data of versions) for (const side of [1,-1]) {
    const {s} = practice(data,side,{crests:1,corner:true})
    s.press('236HK')
    wait(s,s.last.launch)
    s.press('214HP')
    const beam = s.last
    wait(s,beam.end-4)
    s.press('236MK')
    assert.equal(s.last.start,beam.end)
    assert.ok(s.last.contact<beam.juggle.land)
    finish(s,8)
  }
})

test('air beam contact must precede landing and the light version charges even without a hit',()=>{
  for (const data of versions) for (const [button,offset,outcome] of [
    ['214MP',4,'hit'],['214MP',5,'whiff'],['214LP',0,'charge']
  ]) {
    const {s} = practice(data)
    s.press('236HK')
    const launcher = s.last
    wait(s,launcher.launch+offset)
    s.press(button)
    assert.equal(s.last.outcome,outcome)
    assert.equal(s.last.move.airborne,true)
    if (outcome!=='charge') assert.equal(s.last.contact<launcher.juggle.land,outcome==='hit')
    wait(s,s.finish)
    assert.equal(s.crests,outcome==='charge'?1:0)
  }
})
