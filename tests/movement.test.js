import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { drills, policy } from '../src/drills.js'
import { inspect, totals } from '../src/engine/contact.js'
import { stage, relative } from '../src/engine/movement.js'
import { Session } from '../src/engine/session.js'

const read = file => JSON.parse(readFileSync(new URL('../data/'+file+'.json',import.meta.url)))
const index = read('index')
const data = read('ryu/'+index.current)
const make = (route=[],outcome='hit',d=data) => new Session(d.moves,route,policy,outcome,d.movement)
const wait = (s,n) => { for (let i=0; i<n; i++) s.tick() }
const near = (actual, expected) => assert.ok(Math.abs(actual-expected)<1e-6, actual+' vs '+expected)

test('walks run independently of the attempt clock and stop on the released direction', () => {
  const s = make()
  const x = s.position.x
  s.direction(4)
  wait(s,20)
  near(s.position.x,x-20*data.movement.walkBack*stage.unit)
  s.direction(2)
  const crouch = s.position.x
  wait(s,5)
  assert.ok(s.position.crouch)
  near(s.position.x,crouch)
  s.direction(6)
  wait(s,8)
  near(s.position.x,crouch+8*data.movement.walkForward*stage.unit)
  wait(s,300)
  assert.equal(s.body.gap,stage.body)
  assert.equal(s.position.foe,stage.edge)
  assert.equal(s.frame,0)
  s.direction(5)
  s.tick()
  assert.equal(s.position.pose,'idle')
})

test('a dash needs two taps with neutral in between, locks attacks and ends on time', () => {
  for (const [dir,length] of [[4,23],[6,19]]) {
    const s = make()
    for (const key of [dir,5,dir,5]) s.direction(key)
    wait(s,length)
    assert.equal(s.position.pose,'dash')
    s.press('5HP')
    assert.equal(s.last,undefined)
    s.tick()
    assert.equal(s.position.pose,'idle')
    if (dir === 4) near(s.position.x,-stage.spawn/2-data.movement.dashBackDistance*stage.unit)
    s.press('5HP')
    assert.equal(s.last.id,'5HP')
  }
  const s = make()
  s.direction(4)
  s.direction(5)
  wait(s,stage.dashGap+1)
  s.direction(4)
  s.tick()
  assert.equal(s.position.pose,'walk')
})

test('a forward jump changes sides on landing and reverses horizontal commands', () => {
  const s = make()
  s.direction(9)
  wait(s,4)
  assert.equal(s.position.pose,'takeoff')
  s.direction(5)
  for (let i=0;i<38;i++) {
    const prev = s.position
    s.tick()
    assert.equal(s.position.pose,'jump')
    assert.ok(s.position.y>0)
    assert.ok(Math.abs(s.position.x-prev.x)<16)
  }
  wait(s,3)
  assert.equal(s.position.pose,'land')
  assert.equal(s.position.y,0)
  assert.equal(s.position.facing,-1)
  assert.deepEqual([2,1,4].map(dir=>relative(dir,s.position.facing)),[2,3,6])
  near(s.body.gap,stage.body)
  s.tick()
  assert.equal(s.position.pose,'idle')
})

test('jumping attacks can miss above the dummy or connect late with landing recovery', () => {
  const s = make()
  s.direction(8)
  wait(s,14)
  s.press('5HK')
  assert.equal(s.last.id,'8HK')
  assert.equal(s.last.outcome,'whiff')
  s.reset()
  s.direction(8)
  wait(s,30)
  s.direction(5)
  s.press('5HK')
  assert.equal(s.last.outcome,'hit')
  const {contact,stop,end} = s.last
  wait(s,contact)
  const atHit = s.position.y
  wait(s,stop)
  assert.equal(s.position.y,atHit)
  s.press('5MP')
  assert.equal(s.actions.length,1)
  wait(s,end-s.frame-3)
  assert.equal(s.position.pose,'land')
  s.press('5MP')
  assert.equal(s.last.start,end)
  assert.equal(s.last.outcome,'hit')
})

test('backing out causes a real whiff, disables cancels and delays projectiles', () => {
  const s = make()
  s.direction(4)
  wait(s,80)
  s.direction(5)
  const x = s.position.x
  s.press('2MK')
  wait(s,10)
  assert.equal(s.last.outcome,'whiff')
  assert.equal(s.specialWindow,null)
  s.press('236HP')
  assert.equal(s.actions.length,1)
  wait(s,30)
  near(s.position.x,x)
  s.press('236HP')
  assert.ok(s.last.contact > s.last.release)
  assert.equal(s.last.end,47)
  assert.equal(totals(s.actions,s.last.release).hits,0)
  assert.equal(totals(s.actions,s.last.contact).hits,1)
})

test('guided mode grades an off-route cancel after it replaces recovery', () => {
  const s = make(['2MK','236HP'])
  s.press('2MK')
  wait(s,11)
  s.press('214LK')
  assert.equal(s.last.transition,'cancel')
  assert.equal(s.last.start,17)
  assert.equal(s.actions[0].end-s.last.start,21)
  assert.equal(s.result.kind,'wrong')
  assert.equal(totals(s.actions,s.last.contact).hits,2)
})

test('multi-hit actions freeze twice and an early cancel removes the second hit', () => {
  const s = make()
  s.press('4HK')
  const [first,second] = s.last.events
  assert.equal(inspect(s.actions,first.frame+1).attacker,'hitstop')
  assert.equal(inspect(s.actions,second.frame+1).attacker,'hitstop')
  assert.equal(totals(s.actions,second.frame).hits,2)
  wait(s,first.frame+1)
  s.press('236HP')
  assert.equal(s.last.transition,'cancel')
  assert.equal(s.last.start,first.frame+1+first.stop)
  assert.equal(totals(s.actions,s.last.contact).hits,2)
})

test('target continuations expire and both branches use independent timing and damage', () => {
  const s = make()
  s.press('5MP')
  wait(s,12)
  s.press('5LK')
  wait(s,16)
  s.press('5HK')
  assert.equal(s.last.target,'5MP~LK~HK')
  assert.deepEqual(totals(s.actions,55),{hits:3,damage:1620})
  s.reset()
  s.press('5HP')
  wait(s,42)
  s.press('5HK')
  assert.equal(s.last.target,undefined)
  assert.equal(s.last.move,data.moves['5HK'])
})

test('Drive cancel spends three bars, freezes, advances and scales the follow-up', () => {
  for (const method of ['button','forward twice']) {
    const s = make()
    s.press('2MK')
    wait(s,10)
    if (method === 'button') s.press('DR')
    else for (const d of [6,5,6,5]) s.direction(d)
    assert.equal(s.drive,3)
    assert.equal(s.last.rush.start,19)
    assert.equal(s.last.rush.moveAt,28)
    assert.equal(s.last.rush.ready,37)
    assert.equal(s.last.defenderEnd,48)
    const start = s.position.x
    wait(s,25)
    assert.ok(s.position.x>start)
    s.press('5MP')
    assert.equal(s.last.start,37)
    assert.equal(s.last.advantage,11)
    assert.deepEqual(totals(s.actions,42),{hits:2,damage:908})
    s.reset()
    assert.equal(s.drive,6)
  }
})

test('every spatial demo on both patches uses live contact and records a seekable path', () => {
  for (const version of index.versions) for (const drill of drills) {
    const s = make(drill.route,'hit',read('ryu/'+version))
    s.playDemo()
    assert.deepEqual(s.actions.map(a=>a.id),drill.route)
    assert.ok(s.actions.every(a=>a.outcome==='hit'))
    assert.equal(s.position.foe,stage.spawn/2)
    wait(s,s.finish)
    assert.ok(s.position.foe>stage.spawn/2)
    assert.equal(s.path.filter(Boolean).length,s.finish+1)
    wait(s,30)
    assert.equal(s.frame,0)
    assert.equal(s.position.foe,stage.spawn/2)
  }
})

test('taps shorter than one simulation tick still move once or start a jump', () => {
  const s = make()
  const x = s.position.x
  s.direction(6)
  s.direction(5)
  wait(s,2)
  near(s.position.x,x+stage.unit*data.movement.walkForward)
  s.direction(8)
  s.direction(5)
  wait(s,5)
  assert.equal(s.position.pose,'jump')
})

test('a forward jump survives releasing up and then forward within one tick', () => {
  const s = make()
  for (const d of [6,9,6,5]) s.direction(d)
  wait(s,46)
  assert.equal(s.position.facing,-1)
})

test('a legal follow-up after a wrong opener retains the first mismatch', () => {
  const s = make(['5MP','2MP'])
  s.press('2MK')
  wait(s,11)
  s.press('236HP')
  assert.equal(s.last.transition,'cancel')
  assert.deepEqual(s.result,{kind:'wrong',id:'2MK',expected:'5MP'})
})
