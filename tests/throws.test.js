import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { characterData } from '../src/characters.js'
import { Session } from '../src/engine/session.js'
import { relative, stage, reach } from '../src/engine/movement.js'
import { Buttons } from '../src/engine/buttons.js'
import { totals } from '../src/engine/contact.js'
import { CommandReader } from '../src/engine/input.js'
import { project } from '../src/engine/spatial.js'
import { moveTable, help } from '../src/ui/dialogs.js'
import { moveLabel, setLanguage } from '../src/ui/i18n.js'

const read = name => JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)))
const roster = read('index').versions.flatMap(date=>['ryu','ingrid'].map(c=>characterData(read(c+'/'+date))))
const wait = (s,n)=>{ for(let i=0;i<n;i++) s.tick() }

function practice(data,facing,opening='hit') {
  const s = new Session(data.moves,[],data.policy,opening,data.movement)
  Object.assign(s.body,{x:-facing*stage.spawn/2,foe:facing*stage.spawn/2,facing})
  const inputs = new Buttons(), reader = new CommandReader(data.policy)
  function direction(dir) {
    const physical = relative(dir,facing)
    s.direction(physical)
    reader.set(relative(physical,s.body.facing),s.body.time)
  }
  function press(...held) {
    inputs.update(held)
    inputs.press(s,reader,held.at(-1),s.body.time)
  }
  return {s,direction,press,release:()=>inputs.update([]),clear:()=>inputs.clear()}
}

test('shortcuts and either order of the light buttons throw backward on either side',()=>{
  for (const data of roster) for (const side of [-1,1]) for (const dir of [1,4]) {
    for (const pair of [['LPLK'],['LP','LK'],['LK','LP']]) {
      const {s,direction,press}=practice(data,side,'block')
      direction(dir)
      press(pair[0])
      if (pair.length===2) {
        s.tick()
        direction(5)
        press(...pair)
      }
      direction(5)
      const a=s.last
      assert.equal(a.id,'4LPLK')
      assert.equal(a.contact,4)
      assert.equal(a.advantage,data.character==='Ryu'?11:20)
      wait(s,a.end-s.frame)
      assert.deepEqual(totals(s.actions,s.frame),{hits:1,damage:1200})
      assert.equal(s.body.facing,-side)
      assert.ok((s.body.x-s.body.foe)*side>=stage.body)
    }
  }
})

test('rolled light presses keep the first tick and back anywhere in the pair',()=>{
  for (const data of roster) for (const side of [-1,1]) for (const delay of [0,1,2]) {
    for (const [first,second] of [['LP','LK'],['LK','LP']]) {
      for (const backAt of ['first','between','second','neither']) {
        const {s,direction,press,release} = practice(data,side)
        if (backAt==='first') direction(4)
        press(first)
        assert.equal(s.last.id,'5'+first)
        release()
        if (backAt==='between') direction(1)
        direction(5)
        wait(s,delay)
        if (backAt==='second') direction(4)
        press(second)
        release()
        direction(5)
        const back = backAt!=='neither'
        assert.equal(s.last.id,back?'4LPLK':'LPLK')
        assert.equal(s.actions.length,1)
        assert.equal(s.frame,delay)
        assert.equal(s.last.contact,4)
        wait(s,s.last.end-s.frame)
        assert.equal(s.body.facing,back?-side:side)
        assert.deepEqual(totals(s.actions,s.frame),{hits:1,damage:1200})
      }
    }
  }
})

test('a release cannot pair a stale light with a late button or form an OD move',()=>{
  for (const data of roster) {
    const {s,direction,press,release} = practice(data,1)
    direction(4)
    press('LP')
    release()
    wait(s,3)
    press('LK')
    assert.equal(s.last.id,'5LP')
    assert.deepEqual(totals(s.actions,s.frame),{hits:1,damage:s.moves['5LP'].damage})
    assert.deepEqual(s.notice,{kind:'backThrowLate',frames:3})
    if (data.character!=='Ingrid') continue
    const alt = practice(data,1)
    for (const dir of [2,3,6]) alt.direction(dir)
    alt.press('LP')
    alt.release()
    alt.s.tick()
    alt.press('MP')
    assert.equal(alt.s.last.id,'236LP')
    assert.equal(alt.s.drive,6)
  }
})

test('clearing input on focus loss prevents a throw from combining across the break',()=>{
  for (const data of roster) {
    const {s,direction,press,clear}=practice(data,1)
    direction(4)
    press('LK')
    clear()
    s.tick()
    press('LP')
    assert.equal(s.last.id,'5LK')
  }
})

test('back during the first two ticks changes the throw without restarting startup',()=>{
  for (const data of roster) for (const side of [-1,1]) for (const delay of [0,1,2,3,5]) {
    const {s,direction,press}=practice(data,side,'punish')
    press('LPLK')
    wait(s,delay)
    direction(4)
    direction(5)
    const back=delay<=2
    assert.equal(s.last.id,back?'4LPLK':'LPLK')
    assert.equal(s.last.contact,4)
    assert.equal(s.actions.length,1)
    wait(s,s.last.end-s.frame)
    assert.equal(s.body.facing,back?-side:side)
    assert.equal(totals(s.actions,s.frame).damage,2040)
  }
})

test('walking out of range, jumping, or a late second button cannot cause a side switch',()=>{
  for (const data of roster) {
    const {s,direction,press}=practice(data,1)
    direction(4)
    while(s.body.gap<=reach(s.moves.LPLK)) s.tick()
    press('LPLK')
    assert.equal(s.last.id,'4LPLK')
    assert.equal(s.last.outcome,'whiff')
    assert.equal(s.last.end,30)
    wait(s,30)
    assert.equal(s.body.facing,1)
    s.reset()
    direction(8)
    wait(s,8)
    press('LPLK')
    assert.equal(s.last,undefined)
    s.reset()
    direction(4)
    press('LP')
    wait(s,3)
    press('LP','LK')
    assert.equal(s.last.id,'5LP')
  }
})

test('a queued action cannot skip the turn on release at the wall',()=>{
  for (const data of roster) for (const side of [-1,1]) {
    const {s,direction,press}=practice(data,side)
    s.body.x=-side*stage.edge
    s.body.foe=s.body.x+side*stage.spawn
    direction(4)
    press('LPLK')
    direction(5)
    const end=s.last.end
    wait(s,end-1)
    const probe=project(s.body,s.actions,s.frame,end,'5HP',data.moves['5HP'])
    assert.equal(probe.contacts[0].side,-side)
    press('LPLK')
    assert.equal(s.last.start,end)
    s.tick()
    assert.equal(s.body.facing,-side)
    assert.equal(s.body.foe,-side*stage.edge)
    assert.equal(s.last.outcome,'whiff')
  }
})

test('both control sheets distinguish forward and back throws in both languages',()=>{
  for (const language of ['en','zh-CN']) {
    setLanguage(language)
    for (const data of roster) {
      const label=language==='en'?'Back throw':'后投'
      assert.ok(help(data.character).includes(label))
      assert.ok(moveLabel(data.moves['4LPLK']).startsWith(label))
      if (data.character==='Ryu') assert.ok(moveTable(data).includes(label))
    }
  }
  setLanguage('en')
})
