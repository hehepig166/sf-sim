import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { samplePose } from '../src/motion/index.js'
import { actionTick, progressAt } from '../src/engine/track.js'
import { strike } from '../src/engine/timing.js'

const {moves} = JSON.parse(readFileSync(new URL('../data/ingrid/2026-12-17.json',import.meta.url)))
const sample = (pose,progress,options) => samplePose({character:'ingrid',pose,progress,...options})
const onTick = (pose,tick,options) => {
  const move = moves[pose]
  return sample(pose,progressAt(move,tick),{move,moveTick:tick,...options})
}
const distance = ([x,y],[u,v]) => Math.hypot(u-x,v-y)

test('Ingrid has her own grounded, jumping and directional strikes, with fixed active poses', () => {
  for (const [id,move] of Object.entries(moves)) {
    const opening = onTick(id,move.startup)
    const ryu = samplePose({pose:id,progress:.4})
    assert.notDeepEqual(opening.contact,ryu.contact,id)
    if (move.projectile) continue
    const action = strike(moves,id,0)
    for (const e of action.events) {
      const tick = actionTick(action,e.frame)
      const p = onTick(id,tick)
      assert.ok(p.contact[0] > 100,id)
      for (let i=1;i<=e.stop;i++) {
        assert.deepEqual(onTick(id,actionTick(action,e.frame+i),{time:i/60}),p,id)
      }
    }
  }
  assert.ok(sample('2MK',.4).frontToe[1] > -25)
  assert.ok(sample('4HP',.4).rearFist[1] < -195)
  assert.ok(sample('8HP',.4).contact[1] > sample('8LP',.4).contact[1])
  assert.ok(sample('8MK',.4).rearToe[0] < sample('8LK',.4).rearToe[0])
})

test('joint targets stay within reach and above the floor while interpolating', () => {
  const poses = ['idle','walk','dash','takeoff','jump','land',...Object.keys(moves),'214LP','214MP','214HP']
  for (const pose of poses) {
    for (let i=0;i<=100;i++) {
      const p = sample(pose,i/100)
      for (const side of ['front','rear']) {
        assert.ok(distance(p.hip,p[side+'Ankle']) <= 132,pose+' leg')
        assert.ok(distance(p[side+'Shoulder'],p[side+'Fist']) <= 106,pose+' arm')
        assert.ok(p[side+'Knee'][1] <= -9,pose)
        assert.ok(p[side+'Toe'][1] <= -5,pose)
      }
    }
  }
})

test('the walk plants a support foot, the jump joins the landing and an air strike returns to guard', () => {
  for (const direction of [1,-1]) {
    const walk = t => sample('walk',t,{direction})
    assert.deepEqual(walk(1),walk(0))
    const foot = direction === 1 ? 'frontAnkle' : 'rearAnkle'
    for (const t of [.125,.25,.375,.5]) {
      assert.deepEqual(walk(t)[foot],[walk(0)[foot][0]-64*direction*t,-9])
    }
  }
  assert.deepEqual(sample('jump',0),sample('takeoff',1))
  assert.deepEqual(sample('land',0),sample('jump',1))
  const landing = t => sample('8MK',.6,{landingProgress:t})
  assert.equal(landing(0).rearAnkle[1],-9)
  assert.ok(landing(.37).hip[1] > landing(0).hip[1])
  assert.deepEqual(landing(1).hip,sample('idle',0).hip)
})

test('standing heavy kick changes height and target branches replace the regular button', () => {
  const [first,second] = moves['5HK'].hits.map(hit => onTick('5HK',hit.startup))
  assert.ok(first.contact[1] < second.contact[1])
  assert.ok(first.contact[0] < second.contact[0])
  for (const target of ['5MP~MK','4HP~HP','4MK~HP']) {
    const id = '5'+target.split('~')[1]
    const follow = sample(id,.4,{move:{target},target:true})
    assert.notDeepEqual(follow.contact,sample(id,.4).contact)
  }
})

test('Sun Rise uses the selected move’s flight window and lands with the support leg planted', () => {
  for (const pose of ['236LK','236MK']) {
    const move = moves[pose]
    const [lift,last] = move.riseFrames
    const tick = t => onTick(pose,t)
    assert.equal(tick(lift-1).rearAnkle[1],-9)
    assert.ok(tick(lift).rearAnkle[1] < -9)
    assert.deepEqual(tick(lift).contact,tick(lift).frontToe)
    assert.ok(tick(lift+5).contact[1] < tick(lift).contact[1])
    assert.ok(tick(last).rearAnkle[1] < -9)
    for (let t=last+1;t<=move.total;t++) {
      assert.equal(tick(t).rearAnkle[1],-9)
      assert.equal(tick(t).frontAnkle[1],-9)
    }
  }
  const medium = moves['236MK']
  assert.ok(onTick('236MK',medium.startup).contact[1] > onTick('236MK',medium.hits[1].startup).contact[1])
})

test('casting uses distinct cues for charge, horizontal shots, rising shots and bursts', () => {
  const stock = sample('214LP',.5)
  assert.ok(stock.frontFist[1] < stock.head[1] && stock.rearFist[1] < stock.head[1])
  assert.ok(sample('236HP',.4).contact[1] < sample('236LP',.4).contact[1])
  assert.ok(sample('214MP',.4).rearFist[0] > 135)
  const air = sample('214MP',.4,{airborne:true})
  assert.ok(air.frontAnkle[1] < -30 && air.rearAnkle[1] < -30)
})
