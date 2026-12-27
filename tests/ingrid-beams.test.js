import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { characterData } from '../src/characters.js'
import { totals } from '../src/engine/contact.js'
import { withCrests } from '../src/engine/crests.js'
import { attackFrame, collision, overlaps } from '../src/engine/geometry.js'
import { reach, stage } from '../src/engine/movement.js'
import { Session } from '../src/engine/session.js'
import { actionTick } from '../src/engine/track.js'
import { samplePose } from '../src/motion/index.js'
import { inspectFrame, modelFor } from '../src/ui/inspector.js'

const versions = ['2026-10-22','2026-12-17'].map(date =>
  characterData(JSON.parse(readFileSync(new URL('../data/ingrid/'+date+'.json',import.meta.url)))))
const current = versions.at(-1)

function cast(id,initialCrests,gap,facing=1,air=false,data=current) {
  const s = new Session(data.moves,[],{...data.policy,initialCrests},'hit',data.movement)
  s.body.x = gap<=stage.edge ? 0 : -facing*gap/2
  s.body.foe = s.body.x+facing*gap
  s.body.facing = facing
  if (air) {
    s.direction(8)
    for (let n=0;n<17;n++) s.tick()
    s.direction(5)
  }
  s.press(id)
  return s
}

test('grounded reach and hit count depend on strength as well as consumed crests',()=>{
  // Opening distance and the two short reaches are calibration estimates.
  const opening = reach({range:3})
  for (const data of versions) for (const dir of [-1,1]) {
    for (const [id,crests,tier] of [
      ['214MP',0,1],['214MP',4,1],['214HP',0,1],['214HP',1,2],
      ['214HP',2,3],['214HP',4,3],['214PP',0,2],['214PP',1,3],['214PP',2,4]
    ]) {
      for (const [gap,minTier] of [[stage.body,1],[opening,2],[600,3],[2*stage.edge,3]]) {
        const s = cast(id,crests,gap,dir,false,data)
        const label = [data.version,id,crests,gap,dir].join(' ')
        assert.equal(s.last.move.beam.tier,tier,label)
        assert.equal(s.last.outcome,tier>=minTier ? 'hit' : 'whiff',label)
        assert.equal(totals(s.actions,s.finish).hits,tier>=minTier ? tier : 0,label)
      }
    }
  }
})

test('a grounded beam stops at its visible tip and cannot connect behind the caster',()=>{
  for (const id of ['214MP','214PP']) for (const dir of [-1,1]) {
    const move = current.moves[id]
    const body = {character:'ingrid',x:0,y:0,facing:dir,heading:0}
    const [strip] = attackFrame(body,id,move,move.startup).attacks
    const tip = dir===1 ? strip.right : -strip.left
    assert.equal(Math.abs(strip.beam.slope),0)
    assert.equal(tip,reach(move)-64)
    for (const [gap,hit] of [[tip+63.9,true],[tip+64.1,false],[-stage.spawn,false]]) {
      assert.equal(!!collision({...body,foe:gap*dir},id,move,move.startup),hit)
    }
  }
})

test('Solar Burst only contacts the downward strip, including the clipped floor edge',()=>{
  const id='214HP', move=withCrests(current.moves[id].air,2)
  for (const dir of [-1,1]) {
    const body={character:'ingrid',x:-300*dir,y:210,facing:dir,heading:0,toLand:13}
    const [strip]=attackFrame(body,id,move,move.startup).attacks
    const {start,height,slope,path}=strip.beam
    assert.ok(Math.abs(slope*dir-Math.tan(Math.PI/6))<1e-9)
    assert.equal(strip.bottom,0)
    assert.ok(path.every(([x,y])=>y<=0 && x>=strip.left && x<=strip.right))
    const probe = (x,y) => ({left:x-1,right:x+1,top:y-1,bottom:y+1})
    const x = start+160*dir
    const center = height+(x-start)*slope
    assert.equal(overlaps(strip,probe(x,center)),true)
    assert.equal(overlaps(strip,probe(x,center+85)),false)
    assert.equal(overlaps(probe(x,center-85),strip),false)
    const floor = start-height/slope
    assert.equal(overlaps(strip,probe(floor,-2)),true)
    assert.equal(overlaps(strip,probe(floor,2)),false)
    assert.equal(cast(id,2,460,dir,true).last.outcome,'hit')
    assert.equal(cast(id,2,2*stage.edge,dir,true).last.outcome,'whiff')
  }
})

test('preview, live play and recorded hitstop agree on beam paths for every level',()=>{
  for (const data of versions) for (const row of data.reference) {
    const model=modelFor(data,row)
    if (!model?.move.beam) continue
    const {id,move}=model
    const s=cast(id,move.cost,stage.spawn,1,move.airborne,data)
    const a=s.last
    assert.equal(a.outcome,'hit',row.id)
    assert.deepEqual(a.move.beam,move.beam)
    while (s.frame<s.finish) s.tick()
    for (const e of a.events) {
      const tick=actionTick(a,e.frame)
      const preview=inspectFrame(model,tick,data.movement)
      const recorded=attackFrame(s.path[e.frame],id,move,tick)
      if (move.airborne && move.beam.full) assert.equal(preview.attacks[0].bottom,0)
      assert.ok(collision(s.path[e.frame],id,move,tick),row.id)
      assert.deepEqual(samplePose(preview.actor).frontFist,samplePose(recorded.actor).frontFist)
      assert.ok(Math.abs(preview.actor.y-recorded.actor.y)<1e-8,row.id)
      const points=recorded.attacks[0].beam.path
      preview.attacks[0].beam.path.forEach(([x,y],i)=>{
        assert.ok(Math.abs(x+recorded.actor.x-points[i][0])<1e-8,row.id)
        assert.ok(Math.abs(y-points[i][1])<1e-8,row.id)
      })
      for (let f=e.frame+1;f<=e.frame+e.stop;f++) {
        assert.deepEqual(attackFrame(s.path[f],id,move,actionTick(a,f)),recorded,row.id)
      }
    }
    for (const tick of [move.startup-1,move.startup+move.active]) {
      assert.equal(inspectFrame(model,tick,data.movement).attacks.length,0)
    }
  }
})

test('beam levels keep distinct silhouettes, a planted support foot and continuous elbows',()=>{
  for (const airborne of [false,true]) {
    const releases = []
    for (const [pose,n] of [['214MP',0],['214HP',1],['214HP',2],['214PP',2]]) {
      const base=current.moves[pose]
      const move=withCrests(airborne ? base.air : base,n)
      const sample=progress=>samplePose({character:'ingrid',pose,move,airborne,progress})
      const at=sample(.4)
      releases.push([at.hip,at.frontFist,at.rearFist,at.frontAnkle])
      const start=sample(0)
      let previous=start
      for (let i=1;i<=100;i++) {
        const p=sample(i/100)
        if (!airborne) assert.deepEqual(p.rearAnkle,start.rearAnkle)
        // A hand passing through its shoulder can flip a joint in a single sample.
        for (const key of ['frontElbow','rearElbow']) {
          const distance=Math.hypot(p[key][0]-previous[key][0],p[key][1]-previous[key][1])
          assert.ok(distance<25,pose+' '+n+' '+key+' at '+i+'%')
        }
        previous=p
      }
    }
    assert.equal(new Set(releases.map(p=>JSON.stringify(p))).size,4)
  }
})
