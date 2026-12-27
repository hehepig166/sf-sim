import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { characterData } from '../src/characters.js'
import { Session } from '../src/engine/session.js'
import { Buttons } from '../src/engine/buttons.js'
import { CommandReader } from '../src/engine/input.js'
import { actionTick } from '../src/engine/track.js'
import { attackFrame, collision } from '../src/engine/geometry.js'
import { totals } from '../src/engine/contact.js'
import { stage } from '../src/engine/movement.js'

const data=characterData(JSON.parse(readFileSync(new URL('../data/ingrid/2026-12-17.json',import.meta.url))))
const make=(p={},opening='hit')=>new Session(data.moves,[],{...data.policy,...p},opening,data.movement)
function wait(s,n) { for (let i=0;i<n;i++) s.tick() }
function at(s,frame,id) {
  assert.ok(s.frame<=frame)
  wait(s,frame-s.frame)
  s.press(id)
}

test('Drive training rules account for neutral ticks, hitstop, parry, reset and replay',()=>{
  for (const mode of ['manual','gradual','refill','infinite']) {
    const s=make({driveMode:mode})
    s.press('236KK')
    const paid=mode==='infinite'?6:4
    wait(s,s.finish-1)
    assert.equal(s.drive,paid)
    wait(s,100)
    assert.equal(s.drive,mode==='gradual'?5:mode==='manual'?4:6)
    wait(s,400)
    assert.equal(s.drive,mode==='manual'?4:6)
    s.demo=true
    s.frame=s.last.contact
    assert.equal(s.displayedDrive,paid)
    wait(s,5)
    assert.equal(s.displayedDrive,paid)
    s.reset()
    assert.equal(s.drive,6)
    s.press('MPMK',true)
    wait(s,31)
    assert.equal(s.drive,mode==='infinite'?6:5)
  }
})

test('two buttons choose each OD trajectory in either order without spending twice',()=>{
  for (const [a,b,id,path] of [['LP','MP','236PP','236LP'],['LP','HP','236PP','236MP'],
    ['MP','HP','236PP','236HP'],['LK','HK','236KK'],['MK','LK','236KK'],['HK','MK','236KK']]) {
    for (const [first,second] of [[a,b],[b,a]]) {
      const s=make(), reader=new CommandReader(data.policy), input=new Buttons()
      ;[2,3,6].forEach((n,i)=>reader.set(n,i))
      input.update([first])
      input.press(s,reader,first,3)
      s.tick()
      input.update([first,second])
      input.press(s,reader,second,4)
      assert.equal(s.actions.length,1)
      assert.equal(s.last.id,id)
      assert.equal(s.last.move.shotId,path)
      assert.equal(s.last.move.startup,id==='236KK'?14:path==='236HP'?15:17)
      assert.equal(s.last.start,0)
      assert.equal(s.drive,4)
    }
  }
})

test('heavy and OD finishers require contact and never create another block window',()=>{
  for (const [id,damage,block] of [['236HK',1300,-25],['236KK',1600,-3]]) {
    for (const opening of ['hit','block','whiff']) {
      const s=make({},opening)
      s.press(id)
      const a=s.last
      assert.equal(a.events.length,opening==='hit'?4:3)
      assert.equal(totals(s.actions,s.finish).damage,opening==='hit'?damage:0)
      if (opening==='block') assert.equal(a.advantage,block)
      if (id==='236HK') assert.equal(!!a.launch,opening==='hit')
    }
  }
  const s=make()
  s.press('2HP')
  at(s,s.last.contact,'236HK')
  assert.equal(s.last.outcome,'block')
})

test('Drive Rush enables the heavy launcher into a second air attack or a descending beam',()=>{
  for (const follow of ['214MP','214HP','5MP','5HK']) {
    const s=make({initialCrests:2,driveMode:'refill'})
    s.press('2MK')
    at(s,9,'DR')
    at(s,s.last.rush.ready,'2HP')
    at(s,s.last.contact+2,'236HK')
    assert.equal(s.last.outcome,'hit')
    assert.equal(actionTick(s.last,s.last.launch),76)
    at(s,s.last.launch,follow)
    assert.ok(s.last.move.airborne)
    assert.equal(s.last.outcome,'hit')
    if (follow==='5HK') {
      at(s,s.last.contact+1,'5HK')
      assert.equal(s.last.move.name,'Satellite Leap')
      assert.equal(s.last.events.length,2)
    }
    assert.equal(s.drive,3)
    wait(s,s.finish-s.frame)
    assert.equal(s.drive,6)
    for (const a of s.actions.filter(a=>a.move.airborne)) for (const e of a.events) {
      assert.ok(collision(s.path[e.frame],a.id,a.move,actionTick(a,e.frame)))
    }
  }
})

test('a short beam, a full beam and a super draw beyond a close defender in either corner',()=>{
  for (const facing of [-1,1]) for (const id of ['214MP','214HP','236236P']) {
    const s=make({initialCrests:2})
    s.body.foe=stage.edge*facing
    s.body.x=s.body.foe-stage.spawn*facing
    s.body.facing=facing
    s.press(id)
    assert.equal(s.last.outcome,'hit')
    const a=s.last
    const far=[]
    for (let f=0;f<a.recovery;f++) {
      const [strip]=attackFrame(s.position,id,a.move,actionTick(a,f)).attacks
      if (strip) {
        const tip=strip.beam.path[1][0]
        assert.ok((tip-s.position.foe)*facing>64)
        far.push((tip-s.position.x)*facing)
      }
      s.tick()
    }
    assert.ok(far.length>=a.move.active)
    assert.ok(Math.max(...far)-Math.min(...far)<1e-6)
  }
})

test('holding Shining Sun spends crests at F30 and F60 only after a confirmed hit',()=>{
  for (const [hold,n,damage] of [[29,2,1900],[30,2,2300],[59,2,2300],[60,2,2700],[60,1,2300],[60,0,1900]]) {
    const s=make({initialCrests:n})
    s.press('236236K',true)
    wait(s,hold-1)
    s.last.held=false
    wait(s,150)
    assert.equal(totals(s.actions,s.finish).damage,damage)
    assert.equal(s.crests,n-(damage-1900)/400)
    s.frame=28
    assert.equal(s.crests,n)
  }
  const guard=make({initialCrests:2},'block')
  guard.press('236236K',true)
  wait(guard,100)
  assert.equal(guard.crests,2)
  assert.equal(guard.last.advantage,-99)
})

test('holding back through either HP target branch preserves the follow-up',()=>{
  for (const open of ['4HP','4MK']) {
    const s=make()
    s.press(open)
    at(s,s.last.contact+1,'4HP')
    assert.equal(s.last.target,open+'~HP')
    assert.equal(s.last.outcome,'hit')
  }
})
