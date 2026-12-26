import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { strike, nextWindow, cancelWindow, preview } from '../src/engine/timing.js'
import { inspect, totals } from '../src/engine/contact.js'
import { CommandReader } from '../src/engine/input.js'
import { Session } from '../src/engine/session.js'
import { drills, policy } from '../src/drills.js'

const load = version => JSON.parse(readFileSync(new URL('../data/ryu/'+version+'.json',import.meta.url))).moves
const moves = load('2026-12-17')
const oct = load('2026-10-22')
const start = (id,outcome='hit',source=moves) => strike(source,id,0,0,outcome)
const at = (s,t,id) => {
  for (let n = s.frame; n < t; n++) s.tick()
  assert.equal(s.frame,t)
  s.press(id)
}

test('both sides of block recovery change independently across versions', () => {
  for (const [version,id,p1,p2] of [[oct,'5HP',45,43],[moves,'5HP',46,43],[oct,'5HK',50,51],[moves,'5HK',48,51]]) {
    const a = start(id,'block',version)
    assert.deepEqual([a.end,a.defenderEnd],[p1,p2])
    assert.equal(inspect([a],p2-1).defender,'blockstun')
    assert.equal(inspect([a],p2).defender,'idle')
    assert.equal(inspect([a],p2).damage,0)
  }
  const a = start('5MP','whiff')
  assert.equal(a.stop,0)
  assert.equal(a.end,22)
  assert.equal(a.defenderEnd,0)
  assert.equal(nextWindow(a,moves,'236HP',policy),null)
  assert.equal(start('2HK','block').end,53)
})

test('counter starters open specific links without changing hitstop', () => {
  const link = (outcome,id) => nextWindow(start('5HP',outcome),moves,id,policy)
  assert.equal(link('hit','2MP'),null)
  assert.equal(link('counter','2MP').close,45)
  assert.equal(link('punish','2MP').close,47)
  assert.equal(link('counter','2MK'),null)
  assert.equal(link('punish','2MK').close,45)
  const s = new Session(moves,[],policy,'punish')
  s.press('5HK')
  assert.equal(s.last,undefined) // unsupported crumple
  s.press('5HP')
  at(s,45,'2MK')
  assert.equal(s.last.outcome,'hit')
  assert.deepEqual(totals(s.actions,52),{hits:2,damage:1460})
})

test('a defender can block a gap even if execution was legal', () => {
  const s = new Session(moves,[],policy)
  s.press('5HP')
  at(s,44,'2MP')
  assert.equal(s.last.start,45)
  assert.equal(s.last.outcome,'block')
  assert.equal(inspect(s.actions,49).defender,'idle')
  assert.equal(inspect(s.actions,50).damage,0)
  const slow = { ...moves, '236HP':{ ...moves['236HP'], startup:22, total:57 } }
  const a = start('5LP')
  assert.equal(nextWindow(a,slow,'236HP',policy),null)
  const w = cancelWindow(a,{ ...slow['236HP'],special:true },policy)
  const f = new Session(slow,[],policy)
  f.press('5LP')
  at(f,8,'236HP')
  assert.equal(f.last.start,w.ready)
  assert.equal(f.last.outcome,'block')
})

test('grounded damage anchors count only landed moves and the first counter bonus', () => {
  for (const [i,damage] of [1060,1200,1760,1920,2200,1800,1290,2320].entries()) {
    const actions = preview(moves,drills[i].route,policy)
    const t = actions.at(-1).contact
    assert.equal(totals(actions,t-1).hits,actions.length-1)
    assert.deepEqual(totals(actions,t),{hits:actions.length,damage})
  }
  for (const outcome of ['counter','punish']) {
    const s = new Session(moves,[],policy,outcome)
    s.press('5HP')
    at(s,17,'623HP')
    assert.equal(totals(s.actions,s.last.contact).damage,2360)
  }
})

test('light chains, late links and starters have separate boundaries', () => {
  for (const [id,damage] of [['214LK',1290],['623HP',1590]]) {
    const s = new Session(moves,[],policy)
    s.press('2LP')
    at(s,10,'2LP')
    assert.equal(s.last.start,19)
    at(s,29,'5LP')
    at(s,48,id)
    assert.deepEqual(totals(s.actions,s.last.contact),{hits:4,damage})
  }
  const s = new Session(moves,[],policy)
  s.press('2LP')
  at(s,22,'5LP')
  assert.equal(s.last.start,23)
  assert.equal(s.last.outcome,'hit')
  assert.equal(nextWindow(start('2LK'),moves,'2LP',policy).kind,'chain')
  assert.equal(nextWindow(start('2LK'),moves,'5LK',policy),null)
  const blocked = new Session(moves,[],policy,'block')
  blocked.press('5LP')
  at(blocked,8,'5LP')
  assert.deepEqual(blocked.notice,{kind:'guarded',frames:1})
})

test('one more attack cannot erase a pending drill hit or recovery', () => {
  const drill = new Session(moves,['5MP','2MP'],policy)
  drill.press('5MP')
  at(drill,32,'2MP')
  at(drill,34,'2MP')
  at(drill,37,'2MP')
  assert.equal(drill.result.kind,'success')
  const free = new Session(moves,[],policy)
  free.press('5HP')
  at(free,3,'214MK')
  at(free,3,'5LP')
  assert.equal(free.last.id,'5HP')
  assert.equal(free.frame,3)
})

test('the thrower can recover during projectile impact freeze', () => {
  const a = start('236HP')
  const view = inspect([a],a.contact+1)
  assert.equal(view.attacker,'recovery')
  assert.equal(view.defender,'hitstop')
  assert.equal(a.end,47)
  assert.equal(a.defenderEnd,45)
})

test('uppercut priority, neutral gaps and grace boundaries', () => {
  function read(sequence, delay=0, times) {
    const reader = new CommandReader(policy)
    for (const [i,d] of [...sequence].entries()) reader.set(Number(d),times?.[i] ?? i)
    return reader.press('HP',(times?.at(-1) ?? sequence.length-1)+delay)
  }
  for (const seq of ['6323','623','6236','626','323','636','3236']) assert.equal(read(seq),'623HP',seq)
  assert.equal(read('641236'),'236HP')
  assert.equal(read('623',7,[0,90,94]),'623HP')
  assert.equal(read('623',8),'2HP')
  assert.equal(read('623',0,[0,4,34]),'2HP')
  assert.equal(read('6523',0,[0,1,30,31]),'2HP')
  assert.equal(read('236',9),'236HP')
  assert.equal(read('236',10),'6HP')
})

test('Drive Rush changes the first normal only and burnout extends each guard', () => {
  const s = new Session(moves,[],policy,'rush')
  s.press('5MP')
  assert.equal(s.last.advantage,11)
  at(s,31,'5HP')
  assert.equal(s.last.outcome,'hit')
  assert.equal(s.last.advantage,4)
  assert.equal(totals(s.actions,s.last.contact).damage,1400)
  const guard = new Session(moves,[],policy,'burnout')
  guard.press('5MP')
  assert.equal(guard.last.advantage,3)
  at(guard,11,'236HP')
  assert.equal(guard.last.advantage,-5)
  assert.equal(guard.last.guard,true)
  assert.equal(totals(guard.actions,guard.last.contact).hits,0)
})
