import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Session } from '../src/engine/session.js'
import { actionTick, uppercutOffset } from '../src/engine/track.js'
import { attackFrame, collision, movingHurtboxes, overlaps } from '../src/engine/geometry.js'
import { stage } from '../src/engine/movement.js'
import { strike, phase } from '../src/engine/timing.js'
import { totals } from '../src/engine/contact.js'
import { drills, policy } from '../src/drills.js'
import { cameraFor } from '../src/ui/stage.js'

const read = file => JSON.parse(readFileSync(new URL('../data/'+file+'.json',import.meta.url)))
const index = read('index')
const data = read('ryu/'+index.current)
const {moves,movement} = data
function create(gap=stage.spawn, facing=1, opening='hit') {
  const s = new Session(moves,[],policy,opening,movement)
  Object.assign(s.body,{x:-facing*gap/2,foe:facing*gap/2,facing})
  return s
}
function wait(s,n) {
  for (let i=0;i<n;i++) s.tick()
}
function air(button,at,gap,guard='hit',facing=1) {
  const s = create(gap,facing,guard)
  s.direction(facing===1 ? 9 : 7)
  wait(s,at)
  s.direction(5)
  s.press(button)
  wait(s,s.last.contact)
  return s
}

test('the camera keeps a constant scale and floor for a whole jump on desktop and mobile', () => {
  for (const [w,h] of [[1440,790],[390,600],[844,310]]) {
    const s = create()
    const start = cameraFor(w,h,s.position)
    s.direction(9)
    for (let i=0;i<46;i++) {
      s.tick()
      const {scale,floor} = cameraFor(w,h,s.position)
      assert.equal(scale,start.scale)
      assert.equal(floor,start.floor)
      assert.ok(floor-(s.position.y+245)*scale>0)
    }
  }
})

test('touching edges do not count, both sides have the same reach and inactive ticks cannot hit', () => {
  const a = {left:0,top:0,right:5,bottom:10}
  assert.equal(overlaps(a,{...a,left:5,right:10}),false)
  assert.equal(overlaps(a,{...a,top:10,bottom:15}),false)
  for (const facing of [1,-1]) {
    const p = create(225,facing).position
    for (const t of [1,3,7,13]) assert.equal(collision(p,'5LP',moves['5LP'],t),undefined)
    assert.equal(collision(p,'5LP',moves['5LP'],4).side,facing)
    assert.equal(collision(create(226,facing).position,'5LP',moves['5LP'],4),undefined)
    assert.equal(collision(p,'2LP',moves['2LP'],4),undefined)
    assert.equal(collision(create(170,facing).position,'4HK',moves['4HK'],16),undefined)
  }
})

test('lights fall out of reach with distance, including early queues and corner recoil', () => {
  for (const facing of [1,-1]) for (const id of ['5LP','2LP','2LK']) {
    for (const [gap,expected] of [[148,3],[164,3],[186,2],[217,1]]) {
      for (const corner of [false,true]) {
        const s = create(gap,facing)
        if (corner) {
          s.body.foe = facing*stage.edge
          s.body.x = s.body.foe-facing*gap
        }
        for (let n=0;n<=expected;n++) {
          s.press(id)
          const a = s.last
          wait(s,a.contact-s.frame)
          const contact = collision(s.position,id,a.move,actionTick(a,s.frame))
          assert.equal(!!contact,n<expected)
          assert.equal(a.outcome,n<expected ? 'hit' : 'whiff')
          if (n<expected) assert.equal(totals(s.actions,s.frame).hits,n+1)
          else assert.equal(s.specialWindow,null)
        }
      }
    }
  }
})

test('walking in after a missed jab restores range', () => {
  const s = create(238)
  s.press('2LP')
  assert.equal(s.last.outcome,'whiff')
  wait(s,s.finish)
  const gap = s.body.gap
  s.direction(6)
  wait(s,8)
  assert.ok(s.body.gap < gap)
  s.direction(5)
  s.press('5LP')
  assert.equal(s.last.outcome,'hit')
})

test('close light routes survive the new spacing, with and without the low kick', () => {
  for (const [ids,damage] of [
    [['2LP','2LP','5LP','214LK'],1290], [['2LP','2LP','5LP','623HP'],1590],
    [['2LK','5LP','5LP','214LK'],1190]
  ]) {
    const s = new Session(moves,ids,policy,'hit',movement)
    s.playDemo()
    assert.deepEqual(totals(s.actions,s.finish),{hits:4,damage})
  }
})

test('only the two rear kicks cross up, switch guard and push away from the impact side', () => {
  for (const facing of [1,-1]) {
    const front = facing===1 ? 'right' : 'left'
    const back = facing===1 ? 'left' : 'right'
    for (const id of ['5LK','5MK']) {
      const s = air(id,30,164,front,facing)
      assert.equal(s.last.outcome,'hit')
      const e = s.last.events[0]
      assert.ok(e.crossUp)
      assert.equal(e.side,-facing)
      const foe = s.position.foe
      wait(s,e.stop)
      assert.equal(s.position.foe,foe)
      wait(s,12)
      assert.equal(s.position.facing,-facing)
      assert.ok((s.position.foe-foe)*facing<0)
      assert.equal(totals(s.actions,s.frame).hits,1)
      assert.equal(air(id,30,164,back,facing).last.outcome,'block')
      assert.equal(air(id,30,320,front,facing).last.outcome,'block')
    }
    for (const id of ['5LP','5MP','5HP','5HK']) {
      assert.equal(air(id,30,164,'hit',facing).last.outcome,'whiff')
    }
  }
})

test('the medium heel covers a rear distance that the light kick misses', () => {
  const p = {facing:1,x:130,y:45,heading:1,foe:0,toLand:2}
  assert.equal(collision(p,'8LK',moves['8LK'],6),undefined)
  assert.equal(collision(p,'8MK',moves['8MK'],7).crossUp,true)
})

test('early air swings miss and deep hits allow a grounded link with reversed facing', () => {
  const early = air('5MK',15,164)
  assert.equal(early.last.outcome,'whiff')
  const s = air('5MK',32,164)
  assert.ok(s.last.advantage>=8 && s.last.advantage<=13)
  wait(s,s.last.end-s.frame-1)
  assert.equal(s.position.facing,-1)
  s.press('5MP')
  assert.equal(s.last.transition,'link')
  assert.equal(s.last.outcome,'hit')
})

test('all uppercuts rise only after the contact freeze and land for twelve grounded ticks', () => {
  for (const id of ['623LP','623MP','623HP']) {
    const s = create()
    s.press(id)
    const a = s.last, m = a.move
    const [lift,last] = m.airborneFrames
    const [first,safe] = m.antiAirFrames
    assert.equal(first,1)
    const at = t => attackFrame(s.position,id,m,t).actor
    assert.equal(at(lift-1).y,0)
    assert.ok(at(lift).y<0)
    assert.ok(at(last).y<0)
    assert.equal(uppercutOffset(id,m,last+1).y,0)
    assert.equal(m.total-last,12)
    assert.equal(movingHurtboxes(at(safe),m,safe,true).length,0)
    assert.ok(movingHurtboxes(at(safe),m,safe,false).length)
    assert.ok(movingHurtboxes(at(safe+1),m,safe+1,true).length)
    wait(s,a.contact)
    for (let i=0;i<a.stop;i++) {
      s.tick()
      assert.equal(actionTick(a,s.frame),m.startup)
      assert.equal(phase(a,s.frame),'hitstop')
    }
    wait(s,a.end-s.frame-12)
    const x = s.body.x
    for(let i=0;i<12;i++) {
      const t = actionTick(a,s.frame)
      assert.equal(at(t).y,0)
      assert.equal(at(t).x,x)
      assert.equal(phase(a,s.frame),'recovery')
      s.tick()
    }
    assert.equal(phase(a,s.frame),'idle')
  }
})

test('a late heavy uppercut catches a high target for reduced damage and cannot reach behind', () => {
  const m = moves['623HP']
  const p = {x:0,y:0,facing:1,foe:164}
  const high = {actor:{x:164,y:-227,facing:-1,pose:'jump',progress:.5}}
  const probe = t => collision(p,'623HP',m,t,high)
  assert.equal(probe(7),undefined)
  assert.equal(probe(8),undefined)
  const late = probe(9)
  assert.ok(late)
  const a = strike(moves,'623HP',0,0,'hit',{contacts:[late]})
  assert.deepEqual([a.contact,a.stop,a.events[0].damage],[8,13,800])
  assert.equal(collision({...p,foe:-20},'623HP',m,7),undefined)
})

test('every planned melee contact agrees with the visible geometry on the actual tick', () => {
  for (const version of index.versions) for (const {route} of drills) {
    const d = read('ryu/'+version)
    const s = new Session(d.moves,route,policy,'hit',d.movement)
    s.playDemo()
    for (const a of s.actions) {
      if (a.move.projectile) continue
      for (const e of a.events) {
        const hit = collision(s.path[e.frame],a.id,a.move,actionTick(a,e.frame))
        assert.ok(hit,route.join(' '))
        assert.equal(hit.side,e.side)
      }
    }
  }
})

test('an active kick above a standing dummy can reach an airborne target', () => {
  const p = {x:0,y:210,foe:164,facing:1,toLand:21}
  const high = {actor:{x:164,y:-210,facing:-1,pose:'jump',progress:.5}}
  const m = moves['8MK']
  assert.equal(collision(p,'8MK',m,7),undefined)
  assert.equal(collision(p,'8MK',m,7,high).tick,7)
  assert.equal(collision(p,'8MK',m,6,high),undefined)
})

test('a late kick loses its remaining active frames on landing', () => {
  const s = air('5MK',32,164)
  const a = s.last
  wait(s,a.recovery-s.frame)
  const t = actionTick(a,s.frame)
  assert.ok(t < a.move.startup+a.move.active)
  assert.equal(s.position.pose,'land')
  assert.equal(phase(a,s.frame),'recovery')
  assert.deepEqual(attackFrame(s.position,a.id,a.move,t).attacks,[])
})
