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

test('a second of play advances 60 ticks and has at most 60 distinct paints',()=>{
  for (const hz of [30,60,75,90,120,144,165,240]) {
    const clock = new FrameClock()
    let ticks=0, paints=0
    for (let n=1;n<=hz;n++) {
      const elapsed = clock.sample(n*1000/hz)
      ticks += elapsed
      if (elapsed) paints++
    }
    assert.equal(ticks,60)
    assert.equal(paints,Math.min(60,hz))
  }
})
