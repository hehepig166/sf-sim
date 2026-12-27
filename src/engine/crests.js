import { juggleData } from './juggle.js'
import { beamProfile } from './beams.js'

// Crest count is derived from action ticks so seeking a replay is reversible.
// Frame numbers follow the pinned FAT charge notes, inclusive from 1.
const holdToExtend = [23,85,131]
const finalGain = [47,93,139,182]
const earlyGain = [42,88,134]

export function crestBalance(actions,frame,initial) {
  let count = initial
  for (const a of actions) {
    if (a.start>frame) break
    const tick = frame-a.start+1
    if (a.levels) {
      for (let i=0;i<a.levels;i++) {
        if (tick >= (i+1<a.levels ? earlyGain[i] : finalGain[i])) count = Math.min(4,count+1)
      }
    }
    if (a.sunLevels) count -= a.sunLevels.filter(at=>at<=frame).length
    if (a.move.cost && tick>=2) count--
    if (a.move.cost===2 && tick>=a.move.startup) count--
  }
  return Math.max(0,Math.min(4,count))
}

// Only a connected first kick can spend a crest. Keep the actual spend
// frames for replay even if the button is released later.
export function extendSun(a,frame,available) {
  if (!a?.sunLevels || !a.held || !available) return
  const held = frame-a.press+1
  if (held!==30 && held!==60) return
  a.sunLevels.push(frame)
  a.events.at(-1).damage += 400
  a.advantage = a.sunLevels.length===1 ? 17 : 20
  a.defenderEnd = a.events.at(-1).until = a.end+a.advantage
}

export function charge(id,move,start,press,crests,held) {
  const end = start+move.total
  return {id,move,start,press,levels:1,held,limit:Math.max(1,4-crests),
    end,recovery:end-1,release:end,contact:Infinity,events:[],
    defenderEnd:0,outcome:'charge',advantage:null}
}

export function extendCharge(a,frame) {
  if (a?.held && a.levels<a.limit && frame-a.start+1===holdToExtend[a.levels-1]) {
    a.levels++
    a.end+=46
    a.release=a.end
    a.recovery=a.end-1
  }
}

function expand(field) {
  return String(field).split('*').flatMap(part=>{
    const [value,n=1] = part.split('x').map(Number)
    return Array(n).fill(value)
  })
}

// Only the overall active span and per-hit properties are published for
// these bursts. Spread the contact opportunities over the span as a model.
function flare(row,cost,airborne=false) {
  const {startup,active,total,recovery,block} = row
  const parts = typeof row.damage==='number' ? [row.damage] : expand(row.damage.match(/\((.+)\)/)[1])
  const stops = expand(row.hitstop)
  const blockStuns = expand(String(row.blockstun).split(' ')[0])
  // OD starts one level higher. Equivalent strengths share a profile.
  const profile = beamProfile(1+cost+Number(row.driveGain<0),airborne)
  const move = {
    name:row.name,cost,...profile,startup,active,recovery,total,block,
    superConfirm:airborne ? null : parseInt(row.confirm),
    driveCost:row.driveGain<0 ? -row.driveGain/10000 : 0,
    knockdown:parseInt(String(row.hit).split('+')[1]),hit:null,starterPenalty:30,
    damage:parts.reduce((a,b)=>a+b),hitstop:stops[0]
  }
  move.juggleData = juggleData(row)
  // Heights, horizontal carry and the grounded part of knockdown are
  // estimates. A wall stops the carry without pushing the caster back.
  const tier = profile.beam.tier
  if (airborne) {
    move.arc = {height:[0,72,82,114,148][tier],carry:tier===4 ? .70 : 1.55,grounded:30}
    const [,forward,neutral=forward] = /^(\d+)(?:\((\d+)\))?/.exec(row.recovery)
    Object.assign(move,{airborne,hover:8,landingRecovery:+forward,neutralRecovery:+neutral,
      blockstun:parseInt(row.blockstun),recovery:null,starterPenalty:cost===2 ? 30 : 20})
  } else if (tier>1) {
    move.arc = {height:[0,0,86,132,154][tier],carry:tier===2 ? 2.5 : 1.93,grounded:tier===2 ? 38 : 32}
  } else move.bounce = {height:70,carry:1.4}
  if (parts.length>1) {
    move.hits=parts.map((damage,i) => {
      const from = Math.floor(i*active/parts.length)
      return {startup:startup+from,active:Math.floor((i+1)*active/parts.length)-from,
        hitstop:stops[i],damage,blockstun:blockStuns[i]}
    })
  }
  return move
}

export function sunFlareMoves(reference) {
  const row = id => reference.find(m=>m.id===id)
  const medium = flare(row('214MP'),0)
  const air = flare(row('214MP (air)'),0,true)
  const heavy = {...medium,name:'HP Sun Flare',variants:[
    flare(row('214HP (1 stock)'),1),flare(row('214HP (2 stock)'),2)
  ]}
  const od = {...flare(row('214PP'),0),variants:[
    flare(row('214PP (1 stock)'),1),flare(row('214PP (2 stock)'),2)
  ],air:{...flare(row('214PP (air)'),0,true),variants:[
    flare(row('214PP (air 1 stock)'),1,true),flare(row('214PP (air 2 stock)'),2,true)
  ]}}
  const build = {name:row('214LP').name,charge:true,total:48,startup:48,active:0,recovery:1,damage:0}
  return {
    '214LP':{...build,air:{...build,airborne:true,hover:13,name:row('214LP (air)').name}},
    '214MP':{...medium,air},'214PP':od,
    '214HP':{...heavy,air:{...air,name:'HP Solar Burst',variants:[
      flare(row('214HP (air 1 stock)'),1,true),flare(row('214HP (air 2 stock)'),2,true)
    ]}}
  }
}

export function withCrests(move,count) {
  return move.variants?.[Math.min(count,2)-1] ?? move
}
