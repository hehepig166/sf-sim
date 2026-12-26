import test from 'node:test'
import assert from 'node:assert/strict'
import { FrameClock } from '../src/engine/clock.js'

test('render cadence, duplicate callbacks and slow motion do not move an input boundary', () => {
  for (const hz of [30, 59, 60, 75, 120, 144]) {
    for (const rate of [.25,.5,.75,1]) {
      const clock = new FrameClock()
      let frames = 0
      const pressAt = 450 / rate
      for (let i=0; i*1000/hz < pressAt; i++) frames += clock.sample(i*1000/hz,rate)
      frames += clock.sample(pressAt-.001,rate)
      assert.equal(frames,26)
      assert.equal(clock.sample(pressAt,rate),1)
      assert.equal(clock.sample(pressAt,rate),0)
      assert.equal(clock.sample(pressAt-2,rate),0)
      assert.equal(clock.sample(1000/rate,rate),33)
    }
  }
})
test('pause preserves the fractional tick, including a long idle interval', () => {
  const c = new FrameClock()
  assert.equal(c.sample(10),0)
  assert.equal(c.sample(10010,0),0)
  assert.equal(c.sample(10017),1)
  assert.equal(c.sample(11017),60)
})
