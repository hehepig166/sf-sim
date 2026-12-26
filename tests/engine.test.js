import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { drills, policy } from '../src/drills.js'
import { CommandReader, direction } from '../src/engine/input.js'
import { Session } from '../src/engine/session.js'
import { strike, phase, nextWindow, poseProgress } from '../src/engine/timing.js'

const load = name => JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url)))
const index = load('index')
const { moves } = load('ryu/' + index.current)
const advance = (session, until) => {
  while (session.frame < until) {
    const last = session.frame
    session.tick()
    assert.ok(last < session.frame)
  }
}

test('first active tick, freeze, recovery and first actionable tick have distinct boundaries', () => {
  const mp = strike(moves, '5MP', 0)
  assert.deepEqual([0, 4, 5, 6, 16, 17, 19, 20, 30, 31].map(t => phase(mp, t)),
    ['startup','startup','active','hitstop','hitstop','active','active','recovery','recovery','idle'])
  assert.equal(poseProgress(mp, 5), poseProgress(mp, 16))
  assert.equal(strike(moves, '236HP', 0).end, 47)
  assert.equal(nextWindow(strike(moves, '2HK', 0), moves, '5LP', policy), null)
})

test('a 6f move after +7 links on exactly two unbuffered starts, plus four buffered inputs', () => {
  for (const t of [26, 27, 28, 29, 30, 31, 32, 33]) {
    const s = new Session(moves, ['5MP','2MP'], policy)
    s.press('5MP')
    advance(s, t)
    s.press('2MP')
    if (t === 26) assert.deepEqual(s.result, { kind: 'early', by: 1, id: '2MP' })
    else if (t === 33) assert.deepEqual(s.result, { kind: 'late', by: 1, id: '2MP' })
    else {
      assert.equal(s.last.start, Math.max(31, t))
      advance(s, s.last.contact)
      assert.equal(s.result.kind, 'success')
    }
  }
})

test('special cancel cuts recovery, never removes contact freeze or links through a gap', () => {
  const mk = strike(moves, '2MK', 0)
  const w = nextWindow(mk, moves, '236HP', policy)
  assert.deepEqual(w, { kind: 'cancel', open: 3, ready: 17, close: 19 })
  for (const t of [2, 3, 7, 17, 19, 20]) {
    const s = new Session(moves, ['2MK','236HP'], policy)
    s.press('2MK')
    advance(s, t)
    s.press('236HP')
    if (t === 2 || t === 20) assert.equal(s.result.by, 1)
    else assert.equal(s.last.start, Math.max(t, 17))
  }
  assert.equal(nextWindow(strike(moves, '5MK', 0), moves, '236HP', policy), null)
  assert.equal(nextWindow(strike(moves, '2MP', 0), moves, '5MP', policy), null)
})

test('every drill on every published version succeeds when its preview is played through manual inputs', () => {
  for (const version of index.versions) {
    for (const { route } of drills) {
      const s = new Session(load('ryu/' + version).moves, route, policy)
      for (const step of s.example) {
        advance(s, step.press)
        s.press(step.id)
      }
      assert.deepEqual(s.actions, s.example)
      advance(s, s.last.contact)
      assert.equal(s.result.kind, 'success')
      s.playDemo()
      advance(s, s.last.end)
      assert.equal(s.result, null)
    }
  }
})

test('wrong inputs, timeout, restart and unguided timing', () => {
  const s = new Session(moves, drills[2].route, policy)
  s.press('2MP')
  assert.equal(s.result.kind, 'wrong')
  s.press('5MP')
  assert.equal(s.last.id, '2MP')
  advance(s, s.last.end)
  s.press('5MP')
  advance(s, 33)
  assert.equal(s.result.kind, 'miss')
  s.press('5MP')
  assert.equal(s.frame, 0)
  assert.equal(s.result, null)
  const free = new Session(moves, [], policy)
  free.press('5MP')
  free.press('2MP')
  assert.equal(free.actions.length, 1)
  advance(free, 28)
  free.press('2MP')
  assert.equal(free.actions.length, 2)
  advance(free, 80)
  free.press('2HK')
  assert.equal(free.actions.length, 1)
})

test('quarter circles allow a held down, motions expire and are consumed once', () => {
  assert.equal(direction(true, true, true), 2)
  const r = new CommandReader(policy)
  r.set(2, 0)
  r.set(3, 100)
  r.set(6, 104)
  assert.equal(r.press('HP', 109), '236HP')
  assert.equal(r.press('HP', 110), '6HP')
  r.set(2, 112)
  r.set(3, 114)
  assert.equal(r.press('MP', 115), '623MP')
  r.set(2, 120)
  r.set(1, 125)
  r.set(4, 127)
  assert.equal(r.press('LK', 128), '214LK')
  r.set(2, 131)
  r.set(3, 133)
  r.set(6, 135)
  assert.equal(r.press('HP', 145), '6HP')
  r.set(2, 146)
  r.set(5, 147)
  r.set(3, 230)
  r.set(6, 231)
  assert.equal(r.press('HP', 232), '6HP')
})

test('early input can be corrected at the last legal tick without restarting', () => {
  const s = new Session(moves, ['5MP','2MP'], policy)
  s.press('5MP')
  advance(s,26)
  s.press('2MP')
  advance(s,32)
  s.press('2MP')
  advance(s,37)
  assert.equal(s.result.kind,'success')
})
