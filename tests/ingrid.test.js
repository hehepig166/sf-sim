import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { characterData } from '../src/characters.js'
import { CommandReader } from '../src/engine/input.js'
import { checkRoute } from '../scripts/check-ingrid-routes.js'
import { totals, contacts } from '../src/engine/contact.js'
import { Session } from '../src/engine/session.js'
import { collision } from '../src/engine/geometry.js'
import { actionTick } from '../src/engine/track.js'
import { shotBox } from '../src/engine/sun-shot.js'
import { modelFor, inspectFrame } from '../src/ui/inspector.js'
import { t, setLanguage } from '../src/ui/i18n.js'

const load = (id,version) => characterData(JSON.parse(readFileSync(new URL('../data/'+id+'/'+version+'.json',import.meta.url))))
const dates = ['2026-10-22','2026-12-17']
const current = load('ingrid',dates[1])
function practice(n=0,d=current,opening='hit') {
  return new Session(d.moves,[],{...d.policy,initialCrests:n},opening,d.movement)
}
function wait(s,n) { for (let i=0;i<n;i++) s.tick() }
function jump(n,age,dir=8) {
  const s = practice(n)
  s.direction(dir)
  wait(s,age)
  s.direction(5)
  return s
}

test('the two command readers keep character-specific motions and direction buttons separate', () => {
  function command(policy,pattern,button) {
    const input = new CommandReader(policy)
    ;[...pattern].forEach((key,i)=>input.set(Number(key),i))
    return input.press(button,pattern.length)
  }
  const ryu = load('ryu',dates[1])
  for (const [path,button,ingrid,original] of [
    ['236','MK','236MK','5MK'],['214','HP','214HP','4HP'],
    ['623','LP','2LP','623LP'],['4','MK','4MK','5MK'],['6','HK','5HK','6HK']
  ]) {
    assert.equal(command(current.policy,path,button),ingrid)
    assert.equal(command(ryu.policy,path,button),original)
  }
})

test('all published drills work through physical inputs on both sides and replay with matching contacts', () => {
  for (const date of dates) {
    const d = load('ingrid',date)
    const results = [[3,1460],[3,1700],[5,1470],[5,1470],[2,1500],[2,1300],[2,1500],[2,1600],
      [3,1800],[2,1600],[2,1700],[5,1470],[5,1370],[6,2180],[4,2140],[5,2480],
      [3,1930],[4,2560],[5,2300],[4,2000],[4,3930],[4,4600],[4,3900],[5,2630],[2,1220]]
    if (date===dates[0]) results.pop()
    results.push([4,2050],[7,3410])
    assert.equal(d.drills.length,results.length)
    for (const [i,{route,crests=0}] of d.drills.entries()) {
      const policy = {...d.policy,initialCrests:crests}
      const s = new Session(d.moves,route,policy,'hit',d.movement)
      s.playDemo()
      const [hits,damage] = results[i]
      assert.deepEqual(totals(s.actions,s.finish),{hits,damage},route.join(' '))
      for (const dir of [-1,1]) assert.deepEqual(checkRoute({...d,policy},route,dir),{hits,damage},route.join(' '))
      for (const [index,a] of s.actions.entries()) for (const e of contacts(s.actions,index)) {
        if (e.linked) {
          assert.equal(e.damage,a.move.finisher)
          assert.equal(e.frame,a.events.at(-2).frame+a.events.at(-2).stop+2)
          continue
        }
        const p = s.path[e.frame]
        assert.equal(p.character,'ingrid')
        assert.ok(collision(p,a.id,a.move,actionTick(a,e.frame)),a.id+' at '+e.frame)
      }
    }
  }
})

test('December makes low kick into medium Sun Flare a true combo at reset distance',()=>{
  for (const date of dates) {
    const s = practice(0,load('ingrid',date))
    s.press('2MK')
    wait(s,11)
    s.press('214MP')
    assert.equal(s.last.start,19)
    assert.equal(s.last.contact,39)
    assert.equal(s.last.outcome,date===dates[0]?'block':'hit')
  }
})

test('charging never hits and the hold thresholds determine the crest and release frames',()=>{
  for (const [held,amount,end,gains] of [[0,1,48,[47]],[23,2,94,[42,93]],[85,3,140,[42,88,139]],[131,4,186,[42,88,134,182]]]) {
    const s = practice()
    s.press('214LP',held>0)
    for (let f=1;f<=end;f++) {
      if (f>1) s.tick()
      if (f===held) s.last.held=false
      assert.equal(s.crests,gains.filter(g=>g<=f).length,'F'+f)
      assert.deepEqual(totals(s.actions,s.frame),{hits:0,damage:0})
    }
    assert.equal(s.last.end,end)
    s.tick()
    assert.equal(s.locked,false)
    assert.equal(s.crests,amount)
    s.press('5LP')
    assert.equal(s.crests,amount)
    s.reset()
    assert.equal(s.crests,0)
  }
})

test('a buffered attack after charging uses the completed balance and starts a new string',()=>{
  for (const initial of [0,1,4]) {
    const s = practice(initial)
    s.press('214LP')
    wait(s,44)
    s.press('214HP')
    assert.equal(s.last.start,48)
    assert.equal(s.last.outcome,'hit')
    const cost = initial===0 ? 1 : 2
    assert.equal(s.last.move.cost,cost)
    assert.deepEqual(totals(s.actions,s.finish),{hits:cost+1,damage:cost===1 ? 1100 : 1350})
    wait(s,s.finish-s.frame)
    assert.equal(s.crests,Math.min(4,initial+1)-cost)
  }
  const s = practice(0,current,'block')
  s.press('214LP')
  wait(s,45)
  s.press('5LP')
  assert.equal(s.last.outcome,'block')
})

test('heavy Sun Flare spends crests on F2 and F18 and preserves the starting balance on replay',()=>{
  for (const n of [0,1,2,3,4]) {
    const s = practice(n)
    s.press('214HP')
    assert.equal(s.crests,n)
    s.tick()
    assert.equal(s.crests,Math.max(0,n-1))
    wait(s,15)
    assert.equal(s.crests,Math.max(0,n-1))
    s.tick()
    assert.equal(s.crests,Math.max(0,n-2))
    const cost = Math.min(n,2)
    assert.deepEqual(totals(s.actions,s.finish),{hits:cost+1,damage:[900,1100,1350][cost]})
    s.frame=0
    assert.equal(s.crests,n)
  }
  const capped = practice(4)
  capped.press('214LP',true)
  wait(capped,49)
  assert.equal(capped.crests,4)
  assert.equal(capped.locked,false)
})

test('air casts use a forward or neutral jump and do not become ground attacks or double casts',()=>{
  for (const [age,dir] of [[12,8],[30,8],[17,7]]) {
    const s = jump(2,age,dir)
    s.press('214HP')
    assert.equal(s.notice.kind,'airWindow')
    assert.equal(s.crests,2)
    assert.equal(s.last,undefined)
  }
  for (const dir of [8,9]) {
    const s = jump(1,17,dir)
    s.press('214LP',true)
    assert.equal(s.last.move.name,'LP Solar Burst')
    wait(s,46)
    assert.equal(s.crests,2)
    assert.equal(s.last.end,48)
  }
  for (const n of [0,1,2]) {
    const s = jump(n,17)
    s.press('214HP')
    wait(s,3)
    s.press('5LP')
    assert.equal(s.actions.length,1)
    assert.ok(s.last.move.airborne)
    assert.equal(s.last.move.landingRecovery,n===2?8:10)
    assert.equal(totals(s.actions,s.finish).damage,[900,1100,1350][n])
    wait(s,s.finish)
    assert.equal(s.crests,0)
  }
})

test('unheld shots pause, move at different speeds and the heavy version descends or expires',()=>{
  const root = {x:0,facing:1}
  const at = (id,f) => shotBox(root,id,f,current.moves[id])
  assert.deepEqual(at('236LP',10),at('236LP',16))
  assert.ok(at('236LP',20).left<at('236MP',20).left)
  assert.ok(at('236HP',39).top<at('236HP',48).top)
  assert.equal(at('236HP',59),undefined)
  const s = practice()
  s.body.foe = s.body.x+320
  s.press('236HP')
  assert.ok(s.last.contact>s.last.end)
  wait(s,s.last.contact)
  assert.equal(totals(s.actions,s.frame).damage,700)
})

test('the indexed measurements distinguish data-only rows and every inspectable frame has finite bounds',()=>{
  setLanguage('zh-CN')
  try {
    for (const date of dates) {
      const d = load('ingrid',date)
      let count = 0
      for (const row of d.reference) {
        assert.match(t(row.name),/\p{Script=Han}/u,row.name)
        const model = modelFor(d,row)
        if (!model) continue
        count++
        const {duration} = inspectFrame(model,1,d.movement)
        for (let tick=1;tick<=duration;tick++) {
          const f = inspectFrame(model,tick,d.movement)
          for (const box of [f.body,...f.attacks,...f.vulnerable]) {
            assert.ok(box.left<box.right && box.top<box.bottom,row.id+' '+tick)
          }
        }
      }
      assert.equal(count,59)
    }
  } finally { setLanguage('en') }
})
