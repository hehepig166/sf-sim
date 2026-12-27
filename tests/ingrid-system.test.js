import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { characterData } from '../src/characters.js'
import { Session } from '../src/engine/session.js'
import { CommandReader } from '../src/engine/input.js'
import { Buttons } from '../src/engine/buttons.js'
import { totals, inspect } from '../src/engine/contact.js'
import { defenseAt, dummyJab } from '../src/engine/defense.js'
import { attackFrame, collision, movingHurtboxes, overlaps } from '../src/engine/geometry.js'
import { stage, reach } from '../src/engine/movement.js'
import { phase, defenderPhase } from '../src/engine/timing.js'
import { throwPose } from '../src/engine/ingrid-actions.js'
import { inspectFrame } from '../src/ui/inspector.js'

const dates = ['2026-10-22','2026-12-17']
const versions = dates.map(date=>characterData(JSON.parse(readFileSync(new URL('../data/ingrid/'+date+'.json',import.meta.url)))))
const d = versions.at(-1)
function practice(opening='hit',options={},data=d) {
  return new Session(data.moves,[],{...data.policy,...options},opening,data.movement)
}
function tick(s,n) { for (let i=0;i<n;i++) s.tick() }

test('throws catch guard, punish for 2040, and only back throw changes facing, even at the wall',()=>{
  for (const data of versions) for (const dir of [-1,1]) for (const back of [true,false]) {
    for (const outcome of ['hit','block','punish']) {
      const s = practice(outcome,{},data)
      const b = s.body
      b.facing = dir
      b.x = dir*(back ? -stage.edge : stage.edge-stage.spawn)
      b.foe = b.x+dir*stage.spawn
      s.press(back?'4LPLK':'LPLK')
      const a = s.last
      assert.equal(a.contact,4)
      assert.equal(phase(a,3),'startup')
      assert.equal(phase(a,4),'active')
      assert.equal(phase(a,5),'throwing')
      assert.equal(defenderPhase(a,5),'captured')
      assert.equal(defenderPhase(a,a.end),'knockdown')
      assert.equal(a.advantage,back?20:21)
      assert.deepEqual(totals(s.actions,a.contact),{hits:1,damage:outcome==='punish'?2040:1200})
      tick(s,a.end)
      assert.equal(b.facing,back?-dir:dir)
      assert.ok((b.foe-b.x)*b.facing>=stage.body)
      for (let i=4;i<=a.end;i++) {
        const p = throwPose(a,i)
        assert.ok(Math.abs(p.foe)<=stage.edge && Math.abs(p.x)<=stage.edge)
        assert.equal(s.path[i].foe,p.foe)
        assert.equal(s.path[i].x,p.x)
      }
    }
  }
})

test('missed grab has three active ticks, 23 recovery ticks and no side change',()=>{
  const s = practice()
  s.body.foe = s.body.x+reach(d.moves.LPLK)+.1
  s.press('4LPLK')
  const a = s.last
  assert.equal(a.outcome,'whiff')
  assert.equal(a.end,30)
  assert.deepEqual([3,4,5,6,7,29,30].map(t=>phase(a,t)),['startup','active','active','active','recovery','recovery','idle'])
  tick(s,30)
  assert.equal(s.body.facing,1)
  assert.deepEqual(totals(s.actions,30),{hits:0,damage:0})
  assert.equal(s.drive,6)
})

test('impact checks two active frames, freezes on contact, costs one bar and crumples on punish',()=>{
  for (const [condition,damage,advantage] of [['block',0,-3],['hit',800,35],['punish',960,21],['whiff',0,null]]) {
    const s = practice(condition)
    s.press('HPHK')
    const a = s.last
    assert.equal(a.contact,25)
    assert.equal(a.end,condition==='whiff'?62:87)
    assert.equal(a.advantage,advantage)
    assert.equal(s.drive,5)
    assert.equal(totals(s.actions,a.end).damage,damage)
    assert.equal(phase(a,25),'active')
    if (condition!=='whiff') {
      assert.equal(phase(a,50),'hitstop')
      assert.equal(phase(a,51),'active')
      assert.equal(phase(a,52),'recovery')
    }
    if (condition==='punish') {
      assert.equal(defenderPhase(a,51),'crumple')
      tick(s,a.end)
      s.press('5LP')
      assert.equal(s.last.outcome,'hit')
    }
  }
  const s = practice()
  s.drive = .5
  s.press('HPHK')
  assert.equal(s.last,undefined)
  assert.equal(s.notice.kind,'driveLow')
  assert.equal(s.drive,.5)
})

test('the impact step shortens up close without changing the extended range',()=>{
  const m = d.moves.HPHK
  for (const gap of [stage.body,stage.spawn,260,reach(m)-2,reach(m)+1]) {
    const s = practice()
    s.body.foe = s.body.x+gap
    s.press('HPHK')
    const {actor,attacks} = attackFrame(s.position,'HPHK',s.last.move,26)
    assert.equal(s.last.outcome,gap>reach(m)?'whiff':'hit')
    if (gap===stage.spawn) {
      assert.ok(Math.abs(attacks[0].right-s.body.foe)<22)
      assert.ok(actor.x<s.body.x)
    }
  }
})

test('defense practice checks the exact rendered jab against each active defensive window',()=>{
  for (const [id,frames,amount] of [['22K',[10],1000],['22KK',[10],1200],['HPHK',[10,22],800],['MPMK',[10],0]]) {
    const s = practice('hit',{jab:true})
    s.press(id)
    const {move} = s.last
    assert.deepEqual(move.absorbed,frames)
    for (const f of frames) {
      assert.equal(inspect(s.actions,f-1).defender,'active')
      assert.equal(inspect(s.actions,f-2).defender,'startup')
      assert.equal(inspect(s.actions,f).defender,'recovery')
      const jab = dummyJab(s.position,f,move)
      const {actor} = attackFrame(s.position,id,move,f)
      assert.ok(jab.attacks.some(a=>movingHurtboxes(actor).some(b=>overlaps(a,b))))
      assert.ok(defenseAt(move,f))
    }
    assert.equal(totals(s.actions,s.finish).damage,amount)
    if (id==='HPHK') assert.ok(s.last.crumple)
    if (id==='22KK') assert.equal(s.drive,4)
  }
  for (const [id,start,end] of [['22K',6,20],['22KK',1,20],['MPMK',1,12],['HPHK',1,27]]) {
    const move = d.moves[id]
    for (let f=1;f<=move.total;f++) assert.equal(!!defenseAt(move,f),f>=start && f<=end)
  }
})

test('Sun Veil cannot hit an idle or distant dummy, and a held parry drains Drive until release',()=>{
  for (const id of ['22K','22KK']) for (const jab of [true,false]) {
    const s = practice('hit',{jab})
    if (jab) s.body.foe = s.body.x+375
    s.press(id)
    assert.equal(s.last.end,55)
    assert.deepEqual(s.last.events,[])
    assert.equal(totals(s.actions,55).damage,0)
  }
  const s = practice()
  s.press('MPMK',true)
  tick(s,31)
  assert.equal(s.drive,5)
  assert.equal(s.last.recovery,32)
  s.last.held=false
  tick(s,1)
  assert.equal(phase(s.last,s.frame),'recovery')
  assert.equal(s.last.end,65)
  assert.equal(s.drive,5)
  s.demo = true
  s.frame = 0
  assert.equal(s.displayedDrive,5.5)
  s.frame = 31
  assert.equal(s.displayedDrive,5)
})

test('all three Vanishing Sun variants respect the exact invulnerable and landing windows',()=>{
  for (const [id,active,damage,land] of [['4KKK',null,0],['6KKK',36,1000,46],['2KKK',43,1100,48]]) {
    const s=practice()
    const move=d.moves[id]
    s.press(id)
    for (let t=1;t<=move.total;t++) {
      const f=inspectFrame({id,move},t,d.movement)
      assert.equal(f.vulnerable.length===0,t>=13 && t<=(active?27:26))
      assert.equal(f.actor.hidden,f.vulnerable.length===0)
      if (active) {
        assert.equal(f.actor.x,t<28 ? 0 : f.dummy.x-stage.body)
      }
      assert.equal(!!f.attacks.length, !!active && t>=active && t<active+4)
      if (land) assert.equal(f.actor.y<0,t>=move.flight[0] && t<=land)
    }
    const origin=s.body.x
    tick(s,s.finish)
    assert.equal(totals(s.actions,s.finish).damage,damage)
    if (!active) assert.ok(Math.abs((origin-s.body.x)/stage.unit-1.74)<1e-6)
  }
})

test('offensive teleports reach either corner and lock once before active frames',()=>{
  for (const data of versions) for (const id of ['6KKK','2KKK']) for (const side of [-1,1]) {
    for (const gap of [stage.body,stage.spawn,450,600,2*stage.edge]) for (const opening of ['hit','block']) {
      const s=practice(opening,{},data), b=s.body
      b.x=-side*gap/2
      b.foe=side*gap/2
      b.facing=side
      s.press(id)
      const {move,contact,outcome}=s.last
      assert.equal(outcome,opening)
      assert.equal(contact,move.startup-1)
      tick(s,26)
      assert.equal(b.gap,gap)
      s.tick()
      assert.equal(b.gap,stage.body)
      tick(s,contact-s.frame)
      assert.equal(b.gap,stage.body)
      assert.equal(collision(b,id,move,move.startup)?.side,side)
      assert.equal(s.path[contact].x,s.path[27].x)
      assert.equal(b.foe,side*gap/2)
      const probe=b.copy()
      probe.foe=probe.x+side*(reach(move)+1)
      assert.equal(collision(probe,id,move,move.startup),undefined)
    }
    const s=practice('hit',{},data), b=s.body
    b.x=-side*stage.edge
    b.foe=side*100
    b.facing=side
    s.press(id)
    tick(s,26)
    b.foe+=side*50
    s.tick()
    const x=b.x
    assert.equal(b.gap,stage.body)
    b.foe+=side*150
    tick(s,s.last.contact-s.frame)
    assert.equal(b.x,x)
    assert.equal(collision(b,id,s.last.move,s.last.move.startup),undefined)
    tick(s,3)
    assert.equal(s.last.outcome,'whiff')
    assert.equal(s.last.end,s.last.move.total)
    assert.equal(totals(s.actions,s.finish).damage,0)
  }
})

test('OD Sun Flare and OD Solar Burst use two bars and up to two crests',()=>{
  for (const aerial of [true,false]) for (const initialCrests of [0,1,2,4]) {
    const s=practice('hit',{initialCrests})
    if (aerial) { s.direction(8);tick(s,17);s.direction(5) }
    s.press('214PP')
    const cost = Math.min(2,initialCrests)
    assert.equal(s.drive,4)
    assert.equal(s.last.move.cost,cost)
    tick(s,s.finish)
    assert.equal(s.crests,initialCrests-cost)
    assert.deepEqual(totals(s.actions,s.finish),{hits:cost+2,damage:[1100,1350,1800][cost]})
    assert.ok(Number.isFinite(s.finish))
  }
})

test('chords replace either first edge without delaying single attacks or losing a motion',()=>{
  for (const [dir,buttons,id] of [['5',['LP','LK'],'LPLK'],['4',['LK','LP'],'4LPLK'],
    ['5',['HK','HP'],'HPHK'],['5',['MP','MK'],'MPMK'],['214',['LP','MP'],'214PP'],
    ['252',['LK','HK'],'22KK'],['6',['HK','MK','LK'],'6KKK'],['2',['LK','MK','HK'],'2KKK'],
    ['236',['LK','MK','HK'],'6KKK'],['252',['MK','HK','LK'],'2KKK']]) {
    const s = practice(), reader = new CommandReader(d.policy), input = new Buttons()
    ;[...dir].forEach((n,t)=>reader.set(Number(n),t))
    buttons.forEach((button,i)=>{
      input.update(buttons.slice(0,i+1))
      input.press(s,reader,button,4+i)
      assert.ok(s.last)
      if (i<buttons.length-1) s.tick()
    })
    assert.equal(s.last.id,id)
    assert.equal(s.actions.length,1)
    assert.equal(s.last.start,0)
    if (id.endsWith('KKK')) assert.equal(s.drive,6)
    assert.equal(s.frame,buttons.length-1)
  }
  const s=practice(), reader=new CommandReader(d.policy), input=new Buttons()
  input.update(['LP'])
  input.press(s,reader,'LP',0)
  assert.equal(s.last.id,'5LP')
  tick(s,3)
  input.update(['LP','LK'])
  input.press(s,reader,'LK',3)
  assert.equal(s.last.id,'5LP')
})

test('the first missed teleport tick can still catch a target returning during the active window',()=>{
  for (const id of ['6KKK','2KKK']) {
    const s=practice()
    s.press(id)
    const first=s.last.contact
    tick(s,27)
    const start=s.body.foe
    s.body.foe+=145
    tick(s,first+2-s.frame)
    assert.equal(totals(s.actions,s.frame).hits,0)
    s.body.foe=start
    s.tick()
    assert.equal(s.last.contact,first+3)
    assert.equal(totals(s.actions,s.frame).hits,1)
    assert.equal(s.last.end,s.last.move.total+s.last.move.hitstop)
  }
})

test('Stellar Ring uses the published reach and keeps its exposed whiff area until recovery ends',()=>{
  for (const data of versions) for (const facing of [-1,1]) {
    const move=data.moves['2HP']
    const b=practice('hit',{},data).body
    b.facing=facing
    b.x=0
    for (const dist of [-.1,.1]) {
      b.foe=facing*(reach(move)+dist)
      for (let t=11;t<=15;t++) assert.equal(!!collision(b,'2HP',move,t),dist<0 && t>=12 && t<=14)
    }
    for (const tick of [14,15,move.total,move.total+1]) {
      const {actor}=attackFrame(b,'2HP',move,tick)
      const whiff=movingHurtboxes({...actor,whiff:true})
      assert.equal(whiff.length-movingHurtboxes(actor).length,Number(tick>=15 && tick<=move.total))
    }
  }
})

test('two-crest Flare juggles stay airborne on contact and reject grounded or late follow-ups',()=>{
  for (const data of versions) for (const facing of [-1,1]) {
    for (const [opener,follow,hits] of [['214HP','6KKK',4],['214PP','2KKK',7]]) {
      const s=practice('hit',{initialCrests:2},data)
      s.body.x=-facing*stage.edge
      s.body.foe=facing*stage.edge
      s.body.facing=facing
      s.press(opener)
      tick(s,s.last.end)
      s.press(follow)
      assert.equal(s.last.id,follow)
      tick(s,s.last.contact-s.frame)
      assert.ok(s.body.foeLift>0)
      const freeze=s.body.foeLift
      tick(s,s.last.stop)
      assert.equal(s.body.foeLift,freeze)
      if (follow==='2KKK') {
        tick(s,s.last.end-s.frame)
        s.press('236MK')
        assert.equal(s.last.id,'236MK')
      }
      tick(s,s.finish-s.frame)
      assert.equal(totals(s.actions,s.frame).hits,hits)
      assert.equal(s.crests,0)
      assert.equal(s.drive,opener==='214HP'?6:4)
    }
    const s=practice('hit',{initialCrests:2},data)
    s.press('214HP')
    tick(s,s.last.end)
    s.press('2KKK')
    assert.equal(s.last.id,'2KKK')
    assert.equal(s.last.outcome,'whiff')
    assert.equal(s.notice.kind,'beamForward')
    s.reset()
    s.press('214HP')
    tick(s,s.last.juggle.land-data.moves['6KKK'].startup+1-s.frame)
    s.press('6KKK')
    assert.equal(s.last.id,'6KKK')
    assert.equal(s.last.outcome,'whiff')
    assert.deepEqual(s.notice,{kind:'late',frames:1})
    const down=practice('hit',{},data)
    down.press('2KKK')
    tick(down,down.last.end)
    down.press('236MK')
    assert.equal(down.notice.kind,'down')
  }
})

test('Sun Flare links accept both boundaries and distinguish early from late teleports',()=>{
  for (const data of versions) for (const [id,crests,follow,open,close] of [
    ['214HP',2,'6KKK',58,70],['214PP',1,'6KKK',58,70],['214PP',2,'2KKK',62,78]
  ]) {
    for (const frame of [open-1,open,close,close+1]) {
      const s=practice('hit',{initialCrests:crests},data)
      s.press(id)
      const beam=s.last
      tick(s,frame)
      s.press(follow)
      if (frame<open) {
        assert.deepEqual(s.notice,{kind:'early',frames:1})
        assert.equal(s.last,beam)
        s.tick()
        s.press(follow)
      }
      const warp=s.last
      assert.equal(warp.id,follow)
      assert.equal(warp.start,Math.max(beam.end,frame))
      assert.equal(warp.transition,'link')
      tick(s,warp.contact-s.frame)
      if (frame>close) {
        assert.equal(warp.outcome,'whiff')
        assert.deepEqual(s.notice,{kind:'late',frames:1})
        assert.equal(defenderPhase(beam,s.frame),'knockdown')
      } else {
        assert.equal(s.notice,null)
        assert.equal(warp.outcome,'hit')
        assert.ok(s.body.foeLift>0)
        assert.equal(totals(s.actions,s.frame).hits,beam.events.length+1)
      }
    }
  }
})

test('unpowered beam attempts still teleport and show the reason on a miss',()=>{
  for (const [id,n,follow,reason] of [
    ['214HP',0,'6KKK','beamCrests'],['214HP',1,'6KKK','beamCrests'],
    ['214PP',0,'2KKK','beamDown'],['214PP',1,'2KKK','beamForward']
  ]) {
    const s=practice('hit',{initialCrests:n})
    s.body.x=-160
    s.body.foe=160
    s.press(id)
    assert.equal(s.last.outcome,'hit')
    tick(s,s.last.end)
    s.press(follow)
    assert.equal(s.last.id,follow)
    assert.equal(s.last.outcome,'whiff')
    tick(s,s.last.contact-s.frame)
    assert.equal(s.body.gap,stage.body)
    assert.equal(s.notice.kind,reason)
    assert.equal(totals(s.actions,s.frame).hits,0)
  }
})
