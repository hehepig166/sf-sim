import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { characterData } from '../src/characters.js'
import { Session } from '../src/engine/session.js'
import { relative, stage } from '../src/engine/movement.js'
import { collision } from '../src/engine/geometry.js'
import { actionTick } from '../src/engine/track.js'

const read = file => JSON.parse(readFileSync(new URL('../data/'+file+'.json',import.meta.url)))
const {versions} = read('index')
const ingrid = versions.map(date=>characterData(read('ingrid/'+date)))
const fighters = [...ingrid,...versions.map(date=>characterData(read('ryu/'+date)))]
const sides = [1,-1]
const wait = (s,n) => { for (let i=0;i<n;i++) s.tick() }
const near = (v,expected) => assert.ok(Math.abs(v-expected)<1e-6,`${v} vs ${expected}`)

function practice(data,facing,gap=stage.spawn,opening='hit',foe=gap/2) {
  const s = new Session(data.moves,[],data.policy,opening,data.movement)
  Object.assign(s.body,{facing,x:(foe-gap)*facing,foe:foe*facing})
  return s
}

test('a forward jump accepts staggered keys during preparation and locks at liftoff',()=>{
  for (const data of fighters) for (const side of sides) {
    const {jumpPrep,jumpAir,jumpLanding}=data.movement
    for (let delay=0;delay<=jumpPrep+1;delay++) {
      const s=practice(data,side)
      s.direction(8)
      wait(s,delay)
      s.direction(relative(9,side))
      s.direction(8)
      s.direction(5)
      wait(s,jumpPrep+jumpAir+jumpLanding-delay)
      assert.equal(s.position.pose,'land')
      if (delay<=jumpPrep) {
        assert.equal(s.body.facing,-side)
        assert.ok((s.body.x-s.body.foe)*side>=stage.body)
      } else {
        near(s.body.x,-stage.spawn*side/2)
        assert.equal(s.body.facing,side)
      }
    }
  }
})

test('a close jump swaps sides, a distant one keeps its travel and a pinned dummy holds the corner',()=>{
  for (const data of fighters) for (const side of sides) {
    for (const [gap,foe,cross] of [[148,74,true],[260,130,true],[280,140,true],[300,150,false],
      [450,225,false],[164,stage.edge,false],[164,stage.edge-80,true],[164,-stage.edge+164,true]]) {
      const s=practice(data,side,gap,'hit',foe)
      const start=s.body.x
      s.direction(relative(9,side))
      s.direction(5)
      wait(s,45)
      assert.equal(s.body.facing,cross ? -side : side)
      assert.ok(s.body.gap>=stage.body-1e-6)
      assert.ok(Math.max(Math.abs(s.body.x),Math.abs(s.body.foe))<=stage.edge)
      if (foe===stage.edge) near(s.body.foe,side*stage.edge)
      if (gap===450) near(s.body.x-start,side*stage.unit*data.movement.jumpForwardDistance)
    }
  }
})

test('a late jumping medium kick switches the guard side before landing',()=>{
  for (const data of fighters) for (const side of sides) for (const hold of ['left','right']) {
    const s=practice(data,side,260,hold)
    s.direction(relative(9,side))
    wait(s,30)
    s.direction(5)
    s.press('5MK')
    const a=s.last
    assert.equal(a.outcome,(side===1 ? 'right' : 'left')===hold ? 'hit' : 'block')
    assert.equal(a.events[0].crossUp,true)
    wait(s,a.contact)
    assert.ok(collision(s.body,a.id,a.move,actionTick(a,a.contact))?.crossUp)
    wait(s,a.end-s.frame)
    assert.equal(s.body.facing,-side)
  }
})

// Approximate close-start benchmarks in trainer units. Carry is the dummy's
// displacement, separate from the final distance between the two fighters.
const spacing = [
  // move, hit carry, block carry, hit gap, block gap
  ['236LK',267,39,383,155], ['236MK',510,261,408,159],
  ['236HK',413,266,312,164], ['236KK',432,229,388,185],
  ['6KKK',295,0,443,148], ['2KKK',314,37,462,185]
]

test('Ingrid spacing depends on the move and outcome and freezes on every hit',()=>{
  for (const data of ingrid) for (const side of sides) for (const [id,hit,block,open,guard] of spacing) {
    for (const outcome of ['hit','block','whiff']) {
      const s=practice(data,side,stage.body,outcome)
      const initial=s.body.foe
      s.press(id)
      const a=s.last
      assert.equal(a.outcome,outcome)
      wait(s,s.finish)
      const carry=Math.round((s.body.foe-initial)*side)
      near(carry,outcome==='whiff' ? 0 : outcome==='hit' ? hit : block)
      if (outcome==='whiff') continue
      assert.equal(Math.round(s.body.gap),outcome==='hit' ? open : guard,id)
      assert.ok(Math.abs(s.body.foe)<stage.edge)
      for (const e of a.events) {
        const p=s.path[e.frame]
        if (!e.linked) assert.ok(collision(p,id,a.move,actionTick(a,e.frame)),id)
        for (let i=1;i<=e.stop;i++) {
          assert.equal(s.path[e.frame+i].x,p.x)
          assert.equal(s.path[e.frame+i].foe,p.foe)
        }
      }
    }
  }
})

test('Sun Rise carries through contact, stops at the wall and leaves room to jump after walking back in',()=>{
  for (const data of ingrid) for (const side of sides) {
    for (const room of [0,100,stage.edge-stage.spawn/2]) {
      const s=practice(data,side,stage.spawn,'hit',stage.edge-room)
      const {x,foe}=s.body
      s.press('236MK')
      const [first,last]=s.last.events
      wait(s,s.finish)
      near(s.path[first.frame].foe,foe)
      const carried=(s.path[last.frame].foe-foe)*side
      near(Math.round(carried),Math.min(room,202))
      near(s.body.foe,foe+side*Math.min(room,493.84))
      assert.ok((s.body.x-x)*side>=0)
      if (room<=100) {
        near(s.body.gap,stage.body)
        continue
      }
      s.direction(relative(6,side))
      wait(s,30)
      s.direction(relative(9,side))
      s.direction(5)
      wait(s,45)
      assert.equal(s.body.facing,-side)
    }
  }
})

test('the wall absorbs knockdown travel and returns blocked recoil to the attacker',()=>{
  for (const data of ingrid) for (const side of sides) for (const [id,,,,guardGap] of spacing) {
    for (const outcome of ['hit','block']) {
      const s=practice(data,side,stage.body,outcome,stage.edge)
      s.press(id)
      wait(s,s.finish)
      assert.ok(s.path.every(p=>Math.abs(p.foe)<=stage.edge && Math.abs(p.x)<=stage.edge))
      near(s.body.foe,side*stage.edge)
      near(Math.round(s.body.gap),outcome==='hit' ? stage.body : guardGap)
    }
  }
})
