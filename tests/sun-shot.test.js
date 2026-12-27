import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { characterData } from '../src/characters.js'
import { Buttons } from '../src/engine/buttons.js'
import { lastImpact, totals } from '../src/engine/contact.js'
import { CommandReader } from '../src/engine/input.js'
import { stage } from '../src/engine/movement.js'
import { Session } from '../src/engine/session.js'
import { shotBox, shotLifetime } from '../src/engine/sun-shot.js'
import { inspectFrame } from '../src/ui/inspector.js'

const read = name => JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)))
const versions = read('index').versions.map(v=>characterData(read('ingrid/'+v)))
const pairs = [['LP','MP'],['LP','HP'],['MP','HP']]
const buttons = [['LP'],['MP'],['HP'],...pairs]
const wait = (s,frame)=>{ for (let n=frame-s.frame;n>0;n--) s.tick() }

function practice(data,spawn,side=1) {
  const s = new Session(data.moves,[],data.policy,'hit',{...data.movement,spawn})
  if (side===-1) Object.assign(s.body,{x:spawn/2,foe:-spawn/2,facing:-1})
  return s
}

function fire(s,keys) {
  const reader = new CommandReader(s.policy), inputs = new Buttons()
  for (const [i,n] of [2,3,6].entries()) reader.set(n,i)
  for (const [i,button] of keys.entries()) {
    if (i) s.tick()
    inputs.update(keys.slice(0,i+1))
    inputs.press(s,reader,button,3+i)
  }
  return inputs
}

test('236P uses the actual punch or pair through the last startup frame in both patches',()=>{
  for (const data of versions) for (const side of [1,-1]) for (const keys of buttons) {
    for (const release of [null,...keys]) {
      const s = practice(data,410,side)
      const inputs = fire(s,keys)
      const a = s.last
      const od = keys.length===2
      const path = od ? ['LP','MP','HP'][pairs.indexOf(keys)] : keys[0]
      assert.equal(a.id,od ? '236PP' : '236'+path)
      assert.equal(a.move.shotId ?? a.id,'236'+path)
      assert.equal(a.release,path==='HP' ? 14 : 16)
      assert.equal(s.drive,od ? 4 : 6)
      wait(s,a.release-1)
      assert.ok(!a.move.heldShot)
      if (release) inputs.update(keys.filter(k=>k!==release))
      s.tick()
      inputs.update([])
      assert.equal(!!a.move.heldShot,!release)
      assert.ok(a.events.every(e=>e.side===side))
      wait(s,s.finish)
      assert.deepEqual(totals(s.actions,s.frame),path==='HP' && !release
        ? {hits:0,damage:0} : od ? {hits:2,damage:1000} : {hits:1,damage:700})
    }
  }
})

test('the preview, shot box and travel limits share the selected patch speeds',()=>{
  for (const data of versions) for (const keys of buttons) for (const held of [false,true]) {
    const s = practice(data,750)
    const input = fire(s,keys)
    if (!held) input.update([])
    wait(s,s.last.release)
    const {id,move} = s.last
    const root = {x:0,facing:1}
    const high = (move.shotId ?? id)==='236HP'
    const age = high ? 39 : 18
    const box = tick => shotBox(root,id,tick,move)
    const delta = tick => (box(tick).left-box(tick-1).left)/stage.unit
    const speed = move.shotId ? (held ? .18 : high ? .125 : .13) : held ? .17 : high ? .125 : .11
    assert.ok(Math.abs(delta(1)-(high ? .038 : keys.includes('LP') && !keys.includes('HP') ? .043 : .065))<1e-8)
    assert.deepEqual(box(10),box(age-1))
    assert.ok(Math.abs(delta(age)-speed)<1e-8)
    assert.equal(box(age).top>box(age-1).top,high && !held)
    const life = shotLifetime(root,id,move)
    if (high && !held) assert.equal(life,59)
    assert.ok(box(life-1))
    assert.equal(box(life),undefined)
    const preview = tick=>inspectFrame({id,move},tick+move.startup,data.movement)
    assert.deepEqual(preview(-1).attacks,[])
    assert.deepEqual(preview(age).attacks,[box(age)])
    assert.equal(preview(life-1).duration,move.startup+life-1)
    assert.equal(preview(life-1).phase,'ready')
  }
})

test('high shots can land after extra recovery or fly overhead when held',()=>{
  for (const data of versions) for (const [id,end] of [['236HP',46],['236PP',42]]) {
    const cast = (spawn,held=false)=>{
      const s = practice(data,spawn)
      s.press(id,held,'H')
      wait(s,s.last.release)
      return s.last
    }
    const close = cast(stage.spawn), late = cast(410), miss = cast(750), held = cast(410,true)
    assert.equal(close.end,end)
    assert.equal(late.end,end+2)
    assert.ok(late.contact>late.end)
    assert.equal(late.defenderEnd-late.contact,close.defenderEnd-close.contact)
    assert.equal(miss.end,end+2)
    assert.equal(miss.shotEnd,miss.release+59)
    assert.equal(held.end,end)
    assert.equal(held.outcome,'whiff')
    assert.ok(held.shotEnd>miss.shotEnd)
  }
})

test('a corner-to-corner shot stays live after recovery and a whiffed normal',()=>{
  for (const data of versions) for (const side of [1,-1]) for (const id of ['236LP','236MP']) {
    const s = practice(data,2*stage.edge,side)
    s.press(id)
    const first = s.last
    assert.ok(first.contact-first.release>112)
    wait(s,first.end)
    s.press('5LP')
    assert.equal(s.last.outcome,'whiff')
    assert.ok(s.finish>=first.defenderEnd)
    wait(s,first.contact)
    assert.equal(lastImpact(s.actions,s.frame).action,first)
    assert.deepEqual(totals(s.actions,s.frame),{hits:1,damage:700})
    assert.equal(s.notice,null)
  }
})

test('ordinary and OD shots coexist, duplicate casts cost nothing and recoil changes the second contact',()=>{
  for (const data of versions) for (const side of [1,-1]) for (const odFirst of [false,true]) {
    const s = practice(data,750,side)
    s.press(odFirst ? '236PP' : '236LP')
    const first = s.last
    wait(s,first.end)
    s.press(odFirst ? '236PP' : '236MP',false,'H')
    assert.equal(s.last,first)
    assert.equal(s.notice.kind,'shotActive')
    assert.equal(s.drive,odFirst ? 4 : 6)
    s.press(odFirst ? '236LP' : '236PP')
    const second = s.last
    assert.equal(s.drive,4)
    assert.ok(second.release<first.contact)
    if (odFirst) {
      assert.equal(second.outcome,'whiff')
      wait(s,first.events.at(-1).frame)
      assert.deepEqual(totals(s.actions,s.frame),{hits:2,damage:1000})
    } else {
      assert.equal(second.contact,116)
      wait(s,second.contact-1)
      assert.ok(s.body.gap>750)
      assert.equal(s.notice,null)
      assert.deepEqual(totals(s.actions,s.frame),{hits:1,damage:700})
      s.tick()
      assert.equal(s.notice.kind,'guarded')
      assert.equal(second.guard,true)
    }
  }
})

test('holding a second cast recalculates the gap against an earlier projectile',()=>{
  for (const data of versions) for (const held of [true,false]) {
    const s = practice(data,1050)
    s.press('236LP')
    wait(s,s.last.end)
    s.press('236PP',held)
    wait(s,s.last.release)
    assert.equal(s.last.guard,!held)
    assert.equal(s.notice,null)
    wait(s,s.finish)
    assert.deepEqual(totals(s.actions,s.frame),held ? {hits:3,damage:1500} : {hits:0,damage:0})
  }
})
