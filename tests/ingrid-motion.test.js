import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { characterData } from '../src/characters.js'
import { modelFor, inspectFrame } from '../src/ui/inspector.js'
import { samplePose } from '../src/motion/index.js'
import { actionTick, progressAt } from '../src/engine/track.js'
import { strike } from '../src/engine/timing.js'

const read = date => JSON.parse(readFileSync(new URL('../data/ingrid/'+date+'.json',import.meta.url)))
const {moves} = read('2026-12-17')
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

function checkReach(p,label) {
  for (const side of ['front','rear']) {
    assert.ok(distance(p.hip,p[side+'Ankle']) <= 132,label+' leg')
    assert.ok(distance(p[side+'Shoulder'],p[side+'Fist']) <= 106,label+' arm')
    assert.ok(p[side+'Knee'][1] <= -9,label+' knee')
    assert.ok(p[side+'Toe'][1] <= -5,label+' toe')
  }
}

test('joint targets stay within reach and above the floor while interpolating', () => {
  const poses = ['idle','walk','dash','takeoff','jump','land',...Object.keys(moves),
    '214LP','214MP','214HP','214PP','HPHK','MPMK','LPLK','4LPLK','4KKK','6KKK','2KKK']
  for (const pose of poses) {
    for (let i=0;i<=100;i++) checkReach(sample(pose,i/100),pose)
  }
})

test('every inspectable Ingrid move stays within reach throughout both snapshots', () => {
  for (const date of ['2026-10-22','2026-12-17']) {
    const d = characterData(read(date))
    for (const row of d.reference) {
      const model = modelFor(d,row)
      if (!model) continue
      const {duration} = inspectFrame(model,1,d.movement)
      for (let tick=1;tick<=duration;tick++) {
        const {actor} = inspectFrame(model,tick,d.movement)
        checkReach(samplePose(actor),row.id+' '+tick)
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
  const point = sample('214MP',.4)
  assert.ok(point.frontFist[0] > 135 && point.rearFist[0] < point.hip[0])
  const air = sample('214MP',.4,{airborne:true})
  assert.ok(air.frontAnkle[1] < -30 && air.rearAnkle[1] < -30)
})

test('a step lifts the front foot and the shoulder follows a planted contact', () => {
  const mid = sample('5MP',.23)
  assert.ok(mid.frontAnkle[1] < -10)
  assert.equal(mid.rearAnkle[1],-9)
  for (const id of ['5MP','5HP','5MK','2HP','2HK','6HP']) {
    const first = sample(id,.4)
    const follow = sample(id,.6)
    assert.deepEqual(first.contact,follow.contact,id)
    assert.notDeepEqual(first.hip,follow.hip,id)
  }
})

test('the advancing impact kick coils, steps through, then keeps the toe extended while the hips turn', () => {
  const at = t => sample('HPHK',t)
  assert.ok(at(.1).hip[0] < at(0).hip[0])
  assert.ok(at(.23).rearAnkle[1] < -9)
  assert.ok(at(.30).frontAnkle[1] < -50)
  for (let i=40;i<=60;i++) {
    const p = at(i/100)
    assert.deepEqual(p.contact,p.frontToe)
    assert.ok(p.contact[0] >= 260)
    assert.deepEqual(p.rearAnkle,at(.4).rearAnkle)
  }
  assert.deepEqual(at(1).hip,at(0).hip)
})

test('a missed throw retracts while connected throws pull and release on opposite sides', () => {
  for (const id of ['LPLK','4LPLK']) {
    const move = characterData(read('2026-12-17')).moves[id]
    const connected = {...move,throwConnected:true}
    const at = tick => sample(id,progressAt(connected,tick),{move:connected,moveTick:tick})
    const moment = q => at(move.startup+Math.round(q*move.throwDuration))
    const grip = moment(0)
    assert.deepEqual(grip.contact,grip.frontFist)
    assert.deepEqual(grip.frontFist,sample(id,.4,{move}).frontFist)
    assert.ok(grip.frontFist[0] > 130 && grip.rearFist[0] > 120)
    assert.ok(moment(.2).frontFist[0] < grip.frontFist[0])
    if (id === '4LPLK') {
      assert.ok(moment(.46).frontFist[1] < -260)
      assert.ok(moment(.61).rearFist[0] < -110)
    } else assert.ok(moment(.54).frontFist[0] > 165)
    assert.deepEqual(moment(1).hip,sample('idle',0).hip)
    for (let tick=1;tick<=move.startup+move.throwDuration;tick++) checkReach(at(tick),id+' '+tick)
    for (let tick=1;tick<=move.total;tick++) {
      const miss = sample(id,progressAt(move,tick),{move,moveTick:tick})
      assert.ok(miss.frontFist[0]>0)
    }
  }
})

test('Vanishing Sun lands with both feet forward or with the hip below the tucked legs', () => {
  const roster = characterData(read('2026-12-17')).moves
  for (const id of ['6KKK','2KKK']) {
    const move = roster[id]
    const at = tick => sample(id,progressAt(move,tick),{move,moveTick:tick})
    const [first,last] = move.flight
    assert.equal(at(first-1).rearAnkle[1],-9)
    for (let tick=first;tick<=last;tick++) {
      assert.ok(at(tick).rearAnkle[1]<-9 && at(tick).frontAnkle[1]<-9)
    }
    assert.equal(at(last+1).rearAnkle[1],-9)
    for (let t=move.startup;t<move.startup+move.active;t++) {
      const p=at(t)
      if (id==='6KKK') {
        assert.deepEqual(p.contact,p.frontToe)
        assert.ok(Math.min(p.frontAnkle[0],p.rearAnkle[0])>p.hip[0]+115)
        assert.ok(p.collar[0]<p.hip[0]-50)
      } else {
        assert.deepEqual(p.contact,p.hip)
        assert.ok(Math.max(p.frontToe[1],p.rearToe[1])<p.hip[1])
        assert.ok(p.hip[0]>p.head[0])
      }
    }
  }
  assert.ok(sample('4KKK',.38).head[0] < sample('idle',0).head[0])
})

test('Stellar Ring sweeps up from a crouch and extends beyond the arm only during activity',()=>{
  const data=characterData(read('2026-12-17'))
  const id='2HP', move=data.moves[id]
  assert.ok(onTick(id,5).frontFist[1]<onTick(id,5).head[1])
  assert.ok(onTick(id,12).turn>0 && onTick(id,14).turn<0)
  assert.ok(inspectFrame({id,move},12,data.movement).actor.x>40)
  for (let t=1;t<=move.total;t++) {
    const {actor,attacks,vulnerable}=inspectFrame({id,move},t,data.movement)
    const p=samplePose(actor)
    assert.equal(!!p.ring,t>=12 && t<=14)
    assert.equal(p.frontAnkle[1],-9)
    if (!p.ring) continue
    assert.ok(Math.max(...vulnerable.map(r=>r.right))<attacks[0].right-55)
    assert.ok(Math.abs(actor.x+p.ring.x+p.ring.radius-attacks[0].right)<8)
  }
})

test('parry holds a steady guard and unstocked OD Sun Flare raises a knee and casts with both hands', () => {
  const brace = sample('MPMK',.4)
  assert.deepEqual(brace,sample('MPMK',.6,{time:2}))
  assert.ok(brace.frontFist[1] < brace.head[1])
  assert.deepEqual(sample('MPMK',1).hip,sample('idle',0).hip)
  for (const airborne of [false,true]) {
    const od = sample('214PP',.4,{airborne})
    const normal = sample('214MP',.4,{airborne})
    assert.ok(od.frontFist[0] > 80 && od.rearFist[0] > 80)
    assert.ok(od.frontAnkle[1] < normal.frontAnkle[1]-30)
  }
})

test('the target heel descends through contact and medium Sun Rise folds between the kicks',()=>{
  const move=moves['5MP'].targets['5MP~MK']
  const heel=t=>sample('5MK',progressAt(move,t),{target:'5MP~MK',move,moveTick:t})
  assert.ok(heel(10).frontToe[1]<heel(12).frontToe[1])
  assert.ok(heel(12).frontToe[1]<heel(14).frontToe[1])
  const at=t=>onTick('236MK',t)
  assert.equal(at(17).frontToe[0],at(13).frontToe[0])
  assert.ok(at(25).frontToe[0]<at(17).frontToe[0]-100)
  assert.ok(at(25).turn<0 && at(35).turn>0)
})
