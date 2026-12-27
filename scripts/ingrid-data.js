// Keep all published measurements in the reference. Only the reviewed rows
// below are converted into actions the practice engine can schedule.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const revision = 'a8101eb02d079971ef7e194ac299b6b1bfcfe7c2'
const endpoint = commit => 'https://raw.githubusercontent.com/D4RKONION/FAT/'+commit+'/src/js/constants/framedata/SF6FrameData.json'
const heightSource = 'https://shoryu.site/character/ingrid'
const attacks = ['LP','MP','HP','LK','MK','HK']
const normals = ['5','2','8'].flatMap(d => attacks.map(button => d+button))
const commands = ['6MP','6HP','4MK','4HP']
const specials = ['236LP','236MP','236HP','236LK','236MK']
const branches = ['5MP > 5MK','4MK > 5HP','4HP > 5HP']

function name(row) {
  const {numCmd:id} = row
  if (!normals.includes(id)) return row.moveName
  const stance = {5:'Standing',2:'Crouching',8:'Jumping'}[id[0]]
  const strength = {L:'Light',M:'Medium',H:'Heavy'}[id[1]]
  return stance+' '+strength+(id[2]==='P' ? ' Punch' : ' Kick')
}

function reference(row) {
  const id = row.numCmd
  const category = commands.includes(id) ? 'command' : row.followUp ? 'target'
    : row.moveName.startsWith('Monoid') ? 'monoid' : row.moveType
  assert(id && category && name(row), 'Missing command, category or move name')
  const result = {id,name:name(row),category}
  const fields = {
    startup:'startup',active:'active',recovery:'recovery',total:'total',hit:'onHit',block:'onBlock',
    damage:'dmg',hitstop:'hitstop',confirm:'hcWinSpCa',range:'range',hitstun:'hitstun',
    blockstun:'blockstun',level:'atkLvl',scaling:'dmgScaling',punish:'onPC',targetConfirm:'hcWinTc',
    fullDamage:'fullDmg',fullStartup:'fullStartup',fullActive:'fullActive',chip:'chp',
    driveHit:'DRoH',driveBlock:'DRoB',driveDamageHit:'DDoH',driveDamageBlock:'DDoB',driveGain:'DGain',
    superGainHit:'SelfSoH',superGainBlock:'SelfSoB',opponentGainHit:'OppSoH',opponentGainBlock:'OppSoB',
    juggleLimit:'jugLimit',juggleIncrease:'jugIncr',juggleStart:'jugStart',perfectParry:'onPP',
    sa2Hit:'SA2oH',sa2Block:'SA2oB'
  }
  for (const [key,field] of Object.entries(fields)) {
    const value = row[field] ?? null
    assert(value === null || typeof value === 'string' || Number.isFinite(value), id+' '+field)
    if (value !== null || ['startup','active','recovery','total','hit','block','damage','hitstop','confirm','range'].includes(key)) result[key] = value
  }
  result.cancels = row.xx?.join(' ') ?? null
  return result
}

function numbers(value,re,field) {
  const match = re.exec(value)
  assert(match,'Review '+field+' format for '+value)
  return match.slice(1).map(n => n === undefined ? undefined : Number(n))
}

function movementFor(stats) {
  assert.equal(stats.nJump,stats.fJump)
  assert.equal(stats.nJump,stats.bJump)
  const [total,jumpPrep,jumpAir,jumpLanding] = numbers(stats.nJump,/^(\d+) \((\d+)\+(\d+)\+(\d+)\)$/,'jump')
  assert.equal(total,jumpPrep+jumpAir+jumpLanding)
  const movement = {
    walkForward:+stats.fWalk, walkBack:+stats.bWalk, dashForward:+stats.fDash, dashBack:+stats.bDash,
    dashForwardDistance:+stats.fDashDist, dashBackDistance:+stats.bDashDist,
    jumpPrep,jumpAir,jumpLanding,jumpForwardDistance:+stats.fJumpDist,jumpBackDistance:+stats.bJumpDist,
    jumpHeight:2.11 // Independently listed by Shoryu. FAT omits jump height.
  }
  assert(Object.values(movement).every(n => Number.isFinite(n) && n>0),'Missing movement data')
  return movement
}

// A gap in parentheses separates two distinct windows. Their start ticks
// exclude hitstop. The low/high reach bounds are per-window estimates.
function twoWindows(row,ranges) {
  const id = row.numCmd
  const [first,gap,second] = numbers(row.active,/^(\d+)\((\d+)\)(\d+)$/,id)
  const [damage,a,b] = id === '5HK'
    ? numbers(row.dmg,/^(\d+) \((\d+)x2\)$/,id)
    : numbers(row.dmg,/^(\d+) \((\d+)\*(\d+)\)$/,id)
  assert.equal(a+(b ?? a),damage)
  const stops = numbers(row.hitstop,/^(\d+)\*(\d+)$/,id)
  const stun = /^(\d+)\*(\d+) \((\d+) total\)$/
  const block = numbers(row.blockstun,stun,id)
  const hit = row.hitstun ? numbers(row.hitstun,stun,id) : null
  for (const values of [hit,block]) if (values) assert.equal(values[2],values[1]+first+gap)
  const hits = [0,1].map(i => ({
    startup:row.startup+(i ? first+gap : 0), active:i ? second : first,
    damage:i ? b ?? a : a, hitstop:stops[i], blockstun:block[i],
    ...(hit ? {hitstun:hit[i]} : {}), range:ranges[i]
  }))
  assert(hits.every(hit => Object.values(hit).every(n => n>0)),id)
  return {hits,active:first+gap+second,damage,hitstop:stops[0]}
}

function action(row,landing,opener) {
  const {numCmd:id,xx=[]} = row
  const airborne = normals.includes(id) && id.startsWith('8')
  const projectile = /^236[LMH]P$/.test(id)
  const rise = /^236[LM]K$/.test(id)
  assert.equal(!!row.airmove,airborne,id)
  assert.equal(!!row.projectile,projectile,id)
  assert.equal(!!row.followUp,!!opener,id)
  const ranges = !projectile && numbers(row.range,/^(\d+(?:\.\d+)?)(?:~(\d+(?:\.\d+)?))?$/,id)
  const specialCancel = xx.includes('sp') && id!=='6HP' // Solar Burst only
  const scaling = row.dmgScaling
  const start = /^(\d+)% Start(?: \/ Combo \(2 hits\))?$/.exec(scaling)
  assert(!scaling || start || scaling==='Combo (2 hits)',id+' scaling')
  const move = {
    name:name(row),startup:row.startup,active:projectile ? null : row.active,
    damage:row.dmg,hitstop:row.hitstop,range:projectile ? null : ranges[0],
    specialCancel,confirm:specialCancel ? row.hcWinSpCa : null,starterPenalty:start ? +start[1] : 0
  }
  if (projectile) move.projectile = true
  if (xx.includes('ch')) move.chain = true
  if (id==='5HK' || id==='236MK') Object.assign(move,twoWindows(row,ranges))
  if (opener) {
    const [first,second] = numbers(row.hitstop,/^(\d+)\*(\d+)$/,id)
    assert.equal(first,opener.hitstop,id)
    move.hitstop = second
    move.confirm = opener.hcWinTc
    if (specialCancel) {
      if (id==='5MP > 5MK') {
        // The source gives 43–44 frames across both hits. Estimate the
        // remaining window after the opener and second startup.
        const [combined] = numbers(row.hcWinSpCa,/^(\d+)~(\d+)$/,id)
        move.specialConfirm = combined-(move.confirm-1)-(move.startup-1)
      } else {
        const [secondOnly] = numbers(row.hcWinSpCa,/^\d+~\d+\(\*(\d+)\)$/,id)
        move.specialConfirm = secondOnly
      }
    }
  }
  if (specialCancel || opener) assert(Number.isInteger(move.confirm) && move.confirm>0,id+' confirm')
  if (id==='236LK') {
    const [damage,lateDamage] = numbers(row.dmg,/^(\d+)\((\d+)\)$/,id)
    assert(row.extraInfo.some(s => s.includes('active frames 4-10')),id)
    Object.assign(move,{damage,lateDamage,lateActiveFrom:4,lateHitstop:row.hitstop,antiAirFrames:[1,14]})
  }
  assert([move.startup,move.hitstop,move.damage].every(n => Number.isInteger(n) && n>0),id)
  assert(projectile || (Number.isInteger(move.active) && move.active>0 && move.range>0),id)
  if (airborne) {
    const hitRange = numbers(row.onHit,/^(\d+)~(\d+)(?: \(KD\))?$/,id)
    const blockRange = numbers(row.onBlock,/^(\d+)~(\d+)$/,id)
    assert([row.hitstun,row.blockstun].every(n => Number.isInteger(n) && n>0),id)
    if (row.extraInfo?.some(s => /^Cross-up$/i.test(s))) move.crossUp = true
    return {...move,airborne:true,recovery:null,total:null,hit:null,block:null,
      landingRecovery:landing,hitRange,blockRange,hitstun:row.hitstun,blockstun:row.blockstun}
  }
  const [total,alternate] = numbers(row.total,/^(\d+)(?:\((\d+)\))?$/,id)
  const [base,extra] = numbers(row.recovery,rise ? /^(\d+)\+(\d+)$/ : /^(\d+)(?:\((\d+)\))?$/,id)
  const recovery = rise ? base+extra : base
  if (rise) {
    const air = row.extraInfo.find(s=>s.startsWith('Airborne on frames '))
    move.riseFrames = numbers(air,/^Airborne on frames (\d+)-(\d+)\b/,id)
    move.landingRecovery = extra
    assert.equal(move.riseFrames[1]+extra,total,id+' landing')
  } else if (extra!==undefined) {
    assert(['5HP','2MP','6HP','236HP'].includes(id),id+' conditional recovery')
    assert.equal(total+extra-base,alternate,id)
    move.whiffRecovery = extra
    if (id==='5HP') move.blockRecovery = extra
  }
  assert.equal(total,move.startup-1+(move.active ?? 1)+recovery,id+' total')
  const kd = /^KD \+(\d+)(?:\(\+\d+\))?$/.exec(row.onHit)
  if (kd) move.knockdown = +kd[1]
  assert((kd || Number.isInteger(row.onHit)) && Number.isInteger(row.onBlock),id)
  return {...move,recovery,total,hit:kd ? null : row.onHit,block:row.onBlock}
}

// Keep measured speeds with the selected patch. The source publishes
// these in notes rather than the table. Stop for review on format changes.
function shotSpeeds(row,od) {
  const pick = (move,pattern) => {
    const match = move.extraInfo.map(line=>line.match(pattern)).filter(Boolean)
    assert.equal(match.length,1,'Review projectile notes for '+move.numCmd)
    return match[0].slice(1).map(Number)
  }
  const [start,travel] = pick(row,/Projectile speed: ([\d.]+) \(start\) \/ ([\d.]+) \(end\)/)
  const [hold] = pick(row,/held (\d+)F during start-up/)
  const [held,base] = pick(row,/\((0\.\d+) instead of (0\.\d+)\)/)
  assert.equal(hold,row.startup)
  assert.equal(base,travel)
  const [odHeld,odTravel] = pick(od,/\((0\.\d+) instead of (0\.\d+)\)/)
  const [horizontal] = pick(od,/Ending projectile speed increased to (0\.\d+) for LP\+MP and LP\+HP/)
  assert.equal(odTravel,horizontal)
  const speeds = {start,travel,held,od:row.numCmd==='236HP' ? travel : odTravel,odHeld}
  assert(Object.values(speeds).every(n=>Number.isFinite(n) && n>0),'Invalid projectile speed')
  return speeds
}

export function ingridSnapshot(bytes,version,commit) {
  const {moves:catalogue,stats} = JSON.parse(bytes).Ingrid
  const rows = Object.values(catalogue.normal)
  const byId = new Map(rows.map(row => [row.numCmd,row]))
  // Apply one reviewed delta before building both public and playable records.
  // A future revision must be assessed separately to avoid applying it twice.
  const patch = version==='2026-12-17'
  if (patch) {
    assert.equal(commit,revision,'Recheck the December changes against the new FAT revision')
    const low = byId.get('2MK')
    const flare = byId.get('214MP')
    assert.deepEqual([low.onHit,low.hitstun,flare.active,flare.recovery,flare.total],[1,23,6,21,47])
    Object.assign(low,{onHit:2,hitstun:24})
    Object.assign(flare,{active:8,recovery:19})
  }
  assert.equal(byId.size,rows.length,'Duplicate Ingrid command')
  const movement = movementFor(stats)
  const moves = {}
  for (const id of [...normals,...commands,...specials]) {
    assert(byId.has(id),'Missing '+id)
    moves[id] = action(byId.get(id),movement.jumpLanding)
    if (moves[id].projectile) moves[id].shotSpeeds = shotSpeeds(byId.get(id),byId.get('236PP'))
  }
  for (const id of branches) {
    const [base,next] = id.split(' > ')
    const key = base+'~'+next.slice(1)
    moves[base].targets = {[key]:action(byId.get(id),movement.jumpLanding,byId.get(base))}
  }
  const sha256 = createHash('sha256').update(bytes).digest('hex')
  const source = {name:'FAT',commit,url:endpoint(commit),sha256,jumpHeight:heightSource}
  if (patch) source.patch = 'https://dood.gg/en/street-fighter-6/patch-notes/'
  return {version,character:'Ingrid',source,movement,moves,reference:rows.map(reference)}
}

async function main(args) {
  const [version='2026-10-22',newCommit] = args
  assert(args.length<=2 && /^\d{4}-\d{2}-\d{2}$/.test(version),'Use [date [full-commit-sha]]')
  const target = new URL('../data/ingrid/'+version+'.json',import.meta.url)
  const saved = existsSync(target) ? JSON.parse(readFileSync(target)) : null
  assert(!(saved && newCommit),'Create a new date to review an update')
  const commit = saved?.source.commit ?? newCommit ?? (['2026-10-22','2026-12-17'].includes(version) && revision)
  assert(/^[0-9a-f]{40}$/.test(commit),'Expected a 40-character FAT revision')
  const response = await fetch(endpoint(commit),{signal:AbortSignal.timeout(120000)})
  if (!response.ok) throw new Error('FAT HTTP '+response.status)
  const candidate = ingridSnapshot(Buffer.from(await response.arrayBuffer()),version,commit)
  if (saved) assert.deepEqual(candidate,saved)
  else writeFileSync(target,JSON.stringify(candidate,null,2)+'\n',{flag:'wx'})
  console.log(saved ? 'Verified' : 'Staged',version,candidate.reference.length,'reference rows,',Object.keys(candidate.moves).length,'practice moves')
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await main(process.argv.slice(2))
