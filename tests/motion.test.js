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
    const contact = sample(action.contact)
    assert.ok(contact.contact[0] > 140, pose)
    for (let frame = action.contact + 1; frame < action.resume; frame++) {
      assert.deepEqual(sample(frame), contact, pose)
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

test('knees and feet stay above the ground throughout interpolation', () => {
  for (const pose of ['idle', 'block', 'hit', ...Object.keys(moves)]) {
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
