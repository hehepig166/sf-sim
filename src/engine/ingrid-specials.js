import { juggleData } from './juggle.js'
import { beamProfile } from './beams.js'

// Expand the pinned multi-hit notation into one-based windows. The fourth
// damage component is a hit-only follow-through, not a fourth block window.
function rise(row,heavy) {
  const [near,far] = row.range.split('~').map(Number)
  const [a,gap,b,wait,c] = row.active.split(/[()]/).map(Number)
  const [first,third,last] = row.damage.match(/\((\d+)x2\*(\d+)\*(\d+)\)/).slice(1).map(Number)
  const stops = row.hitstop.split('*').map(Number)
  const start = row.startup, middle = start+a+gap, end = middle+b+wait
  const active = end+c-start
  const hits = [start,middle,end].map((startup,i)=>({
    startup,active:[a,b,c][i],damage:i===2 ? third : first,hitstop:stops[i],
    range:[near,(near+far)/2,far][i],blockstun:i===2 ? 20 : 23,hitstun:i===2 ? 30 : 23
  }))
  return {
    name:row.name,startup:start,active,hits,range:near,damage:parseInt(row.damage),
    total:row.total,recovery:row.total-end-c+1,hitstop:stops[0],block:row.block,
    knockdown:parseInt(row.hit.split('+')[1]),starterPenalty:heavy ? 20 : 0,
    driveCost:heavy ? 0 : -row.driveGain/10000,finisher:last,
    ...(heavy ? {riseFrames:[50,78],landingRecovery:16,airRelease:77,arc:{height:174,grounded:20},
      scalingSteps:row.scaling?.includes('Combo (2 hits)') ? 2 : 1} : {groundRush:[14,34]})
  }
}

// Two punches choose the light, medium or high trajectory. Only the
// high pair has the shorter startup and a longer recovery on a miss.
function shot(row,shotId,shotSpeeds) {
  const high = shotId==='236HP'
  const startup = high ? 15 : parseInt(row.startup)
  const total = high ? 42 : parseInt(row.total)
  return {
    name:row.name,shotId,shotSpeeds,sunShot:true,projectile:true,driveCost:-row.driveGain/10000,
    startup,total,recovery:total-startup,whiffRecovery:high ? 29 : total-startup,
    active:null,range:null,starterPenalty:20,block:high ? 2 : 1,knockdown:high ? 53 : 52,
    hitstop:5,damage:parseInt(row.damage),
    hits:[{startup,damage:400,hitstop:5,blockstun:14},{startup:startup+5,damage:600,hitstop:10,blockstun:15}]
  }
}

// Estimated extra separation from close contact in source distance units.
// See docs/ingrid.md for the visual references and calibration limits.
const spacing = {
  '236LK':{hit:2.10,block:.06}, '236MK':{hit:2.32,block:.10},
  '236HK':{hit:1.50,block:.14}, '236KK':{hit:2.14,block:.33},
  '6KKK':{hit:2.63,block:0}, '2KKK':{hit:2.80,block:.33}
}

export function extendIngrid(moves,reference,version) {
  const rows = new Map(reference.map(r=>[r.id,r]))
  const leap = rows.get('8HK > 8HK')
  moves['8HK'] = {...moves['8HK'],targets:{'8HK~HK':{
    name:leap.name,airborne:true,startup:leap.startup,active:9,range:leap.range,
    landingRecovery:3,damage:600,hitstop:5,hitstun:12,hitRange:[0,10],starterPenalty:0,
    // The December update lengthens the acceptance window by four ticks.
    airTarget:true,confirm:version>='2026-12-17' ? 18 : 14,
    hits:[{startup:8,active:3,damage:300,hitstop:5,hitstun:10},
      {startup:13,active:4,damage:300,hitstop:9,hitstun:12}]
  }}}
  const odShot = id => shot(rows.get('236PP'),id,moves[id].shotSpeeds)
  moves['236PP'] = {...odShot('236LP'),shots:{M:odShot('236MP'),H:odShot('236HP')}}
  moves['236HK'] = rise(rows.get('236HK'),true)
  moves['236KK'] = rise(rows.get('236KK'),false)
  for (const [id,distances] of Object.entries(spacing)) moves[id] = {...moves[id],spacing:distances}
  const rising = rows.get('236236K')
  // The table gives total damage and three windows, without a per-hit split.
  // Keep the hold bonus on the last impact, after both input thresholds.
  moves[rising.id] = {
    name:rising.name,super:1,startup:rising.startup,active:40,range:rising.range,
    recovery:79,total:rising.total,hitstop:rising.hitstop,block:rising.block,knockdown:12,
    damage:parseInt(rising.damage),starterPenalty:0,invulnerable:[1,15],
    riseFrames:[48,95],landingRecovery:34,
    hits:[{startup:11,active:5,damage:400,hitstop:rising.hitstop,blockstun:20},
      {startup:30,active:7,damage:500,hitstop:0,blockstun:20},
      {startup:48,active:3,damage:1000,hitstop:0,blockstun:20}]
  }
  const sa = rows.get('236236P')
  moves[sa.id] = {name:sa.name,super:3,startup:sa.startup,active:sa.active,block:sa.block,
    recovery:sa.recovery,total:sa.total,hitstop:sa.hitstop,damage:sa.damage,knockdown:30,
    starterPenalty:0,invulnerable:[1,22],...beamProfile(4,false)}

  // Keep derived rules outside the two immutable source snapshots.
  for (const [id,m] of Object.entries(moves)) {
    const row = rows.get(id)
    if (row?.juggleLimit!=null) moves[id] = {...m,juggleData:juggleData(row)}
    if (!row?.cancels?.split(' ').some(c=>c==='su3' || c==='su')) continue
    const superConfirm = parseInt(row.confirm) || m.confirm
    moves[id] = {...moves[id],superConfirm,levelOneCancel:row.cancels.split(' ').includes('su')}
    if (m.shots) for (const shot of Object.values(m.shots)) shot.superConfirm = superConfirm
  }
  const upper = moves['4HP'].targets['4HP~HP']
  moves['4HP'] = {...moves['4HP'],targets:{'4HP~HP':{...upper,levelOneCancel:true,superConfirm:upper.specialConfirm}}}
  const heel = moves['5MP'].targets['5MP~MK']
  moves['5MP'] = {...moves['5MP'],targets:{'5MP~MK':{...heel,levelOneCancel:true,superConfirm:heel.specialConfirm,scalingSteps:2}}}
  return moves
}
