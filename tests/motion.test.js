import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { samplePose } from '../src/motion/index.js'
import { poseProgress, strike } from '../src/engine/timing.js'

const load = name => JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url)))
const { moves } = load('ryu/' + load('index').current)

test('every published move extends into contact and stays still during hitstop', () => {
  for (const pose of Object.keys(moves)) {
    const action = strike(moves, pose, 0)
    const sample = frame => samplePose({ pose, progress: poseProgress(action, frame), time: frame / 60 })
    for (const event of action.events) {
      const contact = sample(event.frame)
      assert.ok(contact.contact[0] > (moves[pose].airborne ? 120 : 140), pose)
      if (action.move.projectile) continue // Only the recipient freezes.
      for (let frame = event.frame + 1; frame <= event.frame + event.stop; frame++) {
        assert.deepEqual(sample(frame), contact, pose)
      }
    }
    assert.deepEqual(samplePose({ pose, progress: 1 }), samplePose({ pose, progress: 0 }))
  }
})

test('the low kick reaches below the guard and the uppercut rises through it', () => {
  const impact = pose => samplePose({ pose, progress: .4 }).contact
  assert.ok(impact('2MK')[1] > -25)
  assert.ok(impact('2MP')[1] > impact('5MP')[1])
  assert.ok(samplePose({ pose: '623HP', progress: .6 }).contact[1] < impact('623HP')[1])
})

const movement = ['walk', 'dash', 'takeoff', 'jump', 'land', 'knockdown']

test('knees and feet stay above the ground throughout interpolation', () => {
  for (const pose of ['idle', 'block', 'hit', ...movement, ...Object.keys(moves)]) {
    for (let i = 0; i <= 100; i++) {
      const p = samplePose({ pose, progress: i / 100, crouch: true, time: i / 60 })
      for (const side of ['front', 'rear']) {
        assert.ok(p[side + 'Knee'][1] <= -9, pose)
        assert.ok(p[side + 'Ankle'][1] <= -9, pose)
        assert.ok(p[side + 'Toe'][1] <= -5, pose)
      }
    }
  }
})

test('steps plant the support foot in both directions and the walk cycles cleanly', () => {
  for (const direction of [-1, 1]) {
    const sample = progress => samplePose({ pose:'walk', direction, progress })
    assert.deepEqual(sample(0), sample(1))
    for (const half of [0, .5]) {
      const front = (direction === 1) === (half === .5)
      const support = front ? 'rearAnkle' : 'frontAnkle'
      const swing = front ? 'frontAnkle' : 'rearAnkle'
      const foot = sample(half)[support]
      for (const offset of [.125, .25, .375, .5]) {
        const p = sample(half + offset)
        assert.deepEqual(p[support].slice(0,2), [foot[0] - 64 * offset * direction, -9])
        if (offset < .5) assert.ok(p[swing][1] < -9)
      }
    }
  }
  const dash = direction => samplePose({ pose:'dash', direction, progress:.4 })
  assert.ok(dash(-1).head[0] < dash(1).head[0])
})

test('jump tucks both legs, landing absorbs impact and knockdown ends in guard', () => {
  const sample = (pose,progress) => samplePose({ pose, progress })
  assert.deepEqual(sample('jump',0).hip, sample('takeoff',1).hip)
  assert.deepEqual(sample('jump',1).hip, sample('land',0).hip)
  const apex = sample('jump',.41)
  assert.ok(apex.frontAnkle[1] < -40 && apex.rearAnkle[1] < -40)
  assert.ok(sample('land',.25).hip[1] > sample('idle',0).hip[1])
  assert.ok(sample('knockdown',.46).head[1] > -35)
  assert.deepEqual(sample('knockdown',1).hip, sample('idle',0).hip)
})

test('multi-hit poses show a distinct second impact and freeze independently of time', () => {
  for (const pose of ['6MP','6HP','4HK','8MP']) {
    const first = samplePose({ pose, progress:.4 })
    const second = samplePose({ pose, progress:.55 })
    assert.notDeepEqual(first.contact, second.contact, pose)
    assert.ok(second.contact[0] > 140, pose)
    assert.deepEqual(samplePose({ pose, progress:.55, time:1 }), second)
  }
})

test('the dummy stays frozen on hit and on block', () => {
  for (const pose of ['hit', 'block']) {
    for (const crouch of [false, true]) {
      const sample = time => samplePose({ pose, crouch, progress:.4, time })
      assert.deepEqual(sample(0), sample(.2))
    }
  }
})
