import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ingridSnapshot } from '../scripts/ingrid-data.js'

const read = version => JSON.parse(readFileSync(new URL('../data/ingrid/'+version+'.json',import.meta.url)))
const october = read('2026-10-22')
const december = read('2026-12-17')
const { moves,reference } = december
const row = id => reference.find(r => r.id===id)

test('Ingrid preserves 73 distinct factual rows, including variants outside the playable set', () => {
  assert.equal(december.character,'Ingrid')
  assert.equal(reference.length,73)
  assert.equal(new Set(reference.map(r => r.id)).size,73)
  assert.equal(reference.filter(r => r.category==='normal').length,18)
  assert.equal(reference.filter(r => r.category==='target').length,4)
  for (const r of reference) {
    assert(r.id && r.name && r.category)
    assert(Object.values(r).every(v => v===null || typeof v==='string' || Number.isFinite(v)),r.id)
    assert(!('extraInfo' in r))
  }
  assert.equal(row('214HP (1 stock)').damage,'1100 (800*300)')
  assert.equal(row('214HP (2 stock)').damage,'1350 (450x3)')
  assert.equal(row('214HP (air 1 stock)').startup,22)
  assert.equal(row('214HP (1 stock)').startup,18)
  assert.equal(row('236HK').active,'3(4)2(14)4')
  assert.equal(row('236HK').damage,'1300 (200x2*500*400)')
  assert.equal(moves['236HK'],undefined)
})

test('each scheduled move agrees with its row and has a consistent duration', () => {
  assert.equal(Object.keys(moves).length,27)
  for (const [id,m] of Object.entries(moves)) {
    const ref = row(id)
    assert.equal(ref.startup,m.startup,id)
    assert.equal(ref.name,m.name,id)
    assert(m.projectile || m.range>0,id)
    if (m.airborne) {
      assert.equal(m.total,null)
      assert.equal(m.landingRecovery,december.movement.jumpLanding)
      assert.equal(m.crossUp===true,['8LK','8MK'].includes(id))
      assert.deepEqual(m.hitRange,ref.hit.split('~').map(n => parseInt(n,10)))
    } else {
      assert.equal(m.total,m.startup-1+(m.active ?? 1)+m.recovery,id)
      assert.equal(m.block,ref.block,id)
      assert.equal(m.hit ?? 'KD +'+m.knockdown,ref.hit,id)
    }
  }
  assert.equal(moves['5HP'].blockRecovery,20)
  assert.equal(moves['5HP'].whiffRecovery,20)
  assert.equal(moves['2MP'].whiffRecovery,15)
  assert.equal(moves['6HP'].whiffRecovery,24)
  assert.equal(moves['6HP'].specialCancel,false)
  assert.equal(moves['236HP'].whiffRecovery,33)
  assert.equal(moves['236HP'].active,null)
  assert.equal(row('236HP').active,59)
})

test('separate hit windows retain their gaps, damage and hitstop', () => {
  const windows = id => moves[id].hits.map(h => [h.startup,h.startup+h.active-1,h.damage,h.hitstop])
  assert.deepEqual(windows('5HK'),[[9,13,400,7],[15,17,400,11]])
  assert.deepEqual(windows('236MK'),[[13,17,500,8],[35,44,700,12]])
  for (const id of ['236LK','236MK']) {
    const m = moves[id]
    assert.equal(m.riseFrames[1]+m.landingRecovery,m.total)
  }
  const light = moves['236LK']
  assert.deepEqual([light.damage,light.lateActiveFrom,light.lateDamage],[1000,4,800])
})

test('target follow-ups have separate confirmation, startup and recovery from regular buttons', () => {
  for (const [id,button,startup,confirm,special] of [
    ['5MP','MK',12,17,16],['4MK','HP',20,17,undefined],['4HP','HP',23,19,22]
  ]) {
    const m = moves[id].targets[id+'~'+button]
    assert.equal(m.name,row(id+' > 5'+button).name)
    assert.equal(m.startup,startup)
    assert.equal(m.confirm,confirm)
    assert.equal(m.specialConfirm,special)
    assert.equal(m.startup-1+m.active+m.recovery,m.total)
  }
})

test('December adjusts two rows and leaves October reproducible from the same source', () => {
  const expected = structuredClone(october)
  const low = expected.reference.find(r => r.id==='2MK')
  const flare = expected.reference.find(r => r.id==='214MP')
  assert.deepEqual([low.hit,low.hitstun,flare.active,flare.recovery,flare.total],[1,23,6,21,47])
  Object.assign(low,{hit:2,hitstun:24})
  Object.assign(flare,{active:8,recovery:19})
  expected.moves['2MK'].hit = 2
  expected.version = '2026-12-17'
  expected.source.patch = 'https://dood.gg/en/street-fighter-6/patch-notes/'
  assert.deepEqual(december,expected)
  const bytes = JSON.stringify({Ingrid:{moves:{normal:{}}}})
  assert.throws(() => ingridSnapshot(bytes,expected.version,'a'.repeat(40)),/Recheck/)
})
