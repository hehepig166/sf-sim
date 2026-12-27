import { probeDefense } from './defense.js'
import { passiveAction } from './ingrid-actions.js'
import { cancelWindow, nextWindow, preview, strike } from './timing.js'
import { supports } from './contact.js'
import { collision } from './geometry.js'
import { targetFor } from './targets.js'
import { canJuggle } from './juggle.js'
import { shotButtons } from './sun-shot.js'
import { stepWorld, project, projectShot, shotFlight } from './spatial.js'
import { charge, crestBalance, extendCharge, extendSun, withCrests } from './crests.js'
import { Movement, flight, relative } from './movement.js'
import { chordTicks } from './buttons.js'

// Evaluate a projectile at its arrival, including a previous shot that can
// hit after the next cast has begun. A hold can change both arrival and guard.
function planShot(moves,actions,id,move,start,press,opening,shot) {
  const {root,flight,life} = shot
  const prev = actions.at(-1)
  let outcome = flight==null ? 'whiff' : opening
  if (outcome==='left' || outcome==='right') {
    outcome = root.facing===(outcome==='left' ? -1 : 1) ? 'block' : 'hit'
  }
  let gapNotice
  if (prev && prev.outcome!=='whiff' && outcome!=='whiff') {
    const arrival = start+move.startup-1+flight
    const prior = prev.events.findLast(e=>e.frame<(prev.shotRoot ? arrival : start))
    if (prior && arrival>=prior.until) {
      if (!prev.guard) outcome='block'
      gapNotice = {kind:'guarded',frames:arrival-prior.until+1}
    } else if (prior && prev.knockdown) outcome='whiff'
  }
  const a = strike(moves,id,start,press,outcome,{move,flight})
  a.shotRoot = root
  a.shotOpening = opening
  a.gapNotice = gapNotice
  a.shotEnd = outcome==='whiff' ? a.release+life : a.events.at(-1).frame+1
  for (const e of a.events) e.side = root.facing
  return a
}

// Lock a hold only after the actual punch or pair survives all of startup.
function releaseShot(moves,actions) {
  const a = actions.at(-1)
  const move = {...a.move,heldShot:true}
  const previous = actions.slice(0,-1)
  const shot = shotFlight(a.shotRoot,a.id,move,previous,a.release)
  Object.assign(a,planShot(moves,previous,a.id,move,a.start,a.press,a.shotOpening,shot))
  a.held = false
}

// The drill observes combat. It has no veto over movement, attacks or cancels.
// Passing movement rates enables spatial play. Tests can run stationary
// frame calculations without a stage.
export class Session {
  constructor(moves, route, policy, opening = 'hit', movement) {
    this.moves = moves
    this.route = route
    this.policy = policy
    this.driveMode = policy.driveMode ?? 'manual'
    this.opening = route.length ? 'hit' : opening
    this.movement = movement
    this.example = preview(moves,route,policy)
    this.reset()
  }

  reset() {
    this.body = this.movement && new Movement(this.movement)
    this.drive = 6
    this.clearRun(this.policy.initialCrests ?? 0)
  }

  // Training rules apply to both fighters. Waiting during a combo, including
  // hitstop and knockdown, never pays for a second cancel.
  recoverDrive() {
    if (this.demo || this.driveMode==='manual' || this.drive>=6) return
    if (this.driveMode!=='infinite' && this.frame<this.finish) return
    this.driveBeforeRecovery ??= this.drive
    this.drive = this.driveMode==='gradual' ? Math.min(6,Math.round((this.drive+.01)*1000)/1000) : 6
  }

  spendDrive(cost) {
    if (this.driveMode!=='infinite') this.drive = Math.round((this.drive-cost)*1000)/1000
  }

  // Scrubbing an attempt must also undo spending later in the recording.
  get displayedDrive() {
    if (!this.demo) return this.drive
    if (this.driveMode==='infinite') return 6
    let balance = this.driveBeforeRecovery ?? this.drive
    for (const a of this.actions) {
      if (a.press>this.frame) balance += a.move.driveCost ?? 0
      if (a.rush?.press>this.frame) balance += 3
      if (a.move.parry) {
        const first = a.start+this.moves[a.id].active
        balance += .025*Math.max(0,a.recovery-Math.max(first,this.frame+1))
      }
    }
    return Math.round(balance*1000)/1000
  }

  get crests() {
    return crestBalance(this.actions,this.frame,this.startCrests)
  }

  clearRun(initial=this.crests) {
    this.driveBeforeRecovery = undefined
    this.startCrests = initial
    this.actions = []
    this.pending = null
    this.path = []
    this.frame = 0
    this.demo = false
    this.replay = false
    this.result = null
    this.notice = null
  }

  get last() { return this.actions.at(-1) }
  get expected() { return this.route[this.actions.length] }
  get window() {
    return this.expected && this.last
      ? nextWindow(this.last,this.moves,this.expected,this.policy) : null
  }
  get finish() {
    if (!this.last) return 0
    let end = Math.max(this.last.rush?.end ?? this.last.end,this.last.defenderEnd)
    for (const a of this.actions) {
      if (a.shotRoot) end = Math.max(end,a.shotEnd,a.defenderEnd)
    }
    return end
  }
  get position() {
    if (!this.body) return null
    if (this.demo && this.path.length) return this.path[Math.min(this.frame,this.path.length-1)]
    return this.body.snapshot()
  }
  get locked() {
    return this.last && this.frame < (this.last.rush?.end ?? this.last.end)
  }
  get specialWindow() {
    return this.last && cancelWindow(this.last,{special:true},this.policy,this.frame)
  }

  playDemo() {
    this.reset()
    // Run the same spatial and timing checks as a live attempt. Preserve each
    // tick so seeking never teleports the fighters to the final positions.
    for (const step of this.example) {
      if (step.press > this.finish) throw new Error('Unreachable demo press at '+step.press)
      while (this.frame < step.press) this.tick()
      this.press(step.id)
      if (this.last?.press !== step.press || this.last.outcome !== 'hit') {
        throw new Error('Failed demo input '+step.id+' at '+step.press)
      }
    }
    while (this.frame < this.finish) this.tick()
    this.frame = 0
    this.demo = true
    this.result = null
  }

  direction(dir) {
    if (!this.body || this.demo) return
    if (this.body.set(dir,this.locked)) {
      // A forward double tap at the end of recovery can buffer a dash.
      const a = this.last
      if (a && !a.launch && !a.move.airborne && !a.rush && !this.specialWindow &&
          this.frame>=a.end-this.policy.linkBuffer) {
        this.pending = {at:this.last.end,dash:true}
      } else this.rush()
    }
    // Back can arrive on either side of the light-button chord. Both throws
    // share startup and reach. Keep the original press and collision result.
    const a = this.last
    if (a?.id==='LPLK' && this.moves['4LPLK'] && this.frame-a.press<=chordTicks &&
        this.frame<a.contact && [1,4].includes(relative(dir,this.body.facing))) {
      const contacts = [{index:0,tick:a.contact-a.start+1,side:a.events[0].side}]
      Object.assign(a,strike(this.moves,'4LPLK',a.start,a.press,a.outcome,{contacts}))
    }
  }

  rush() {
    const prev = this.last, w = this.specialWindow
    if (!w || this.frame < w.open || this.frame > w.close || this.drive < 3) {
      this.notice = {kind:this.drive < 3 ? 'driveEmpty' : 'noCancel'}
      return
    }
    // The rush waits for the full active period of 2MK. Hold both clocks
    // through the common freeze, then allow a normal after nine rush ticks.
    const delay = prev.move.cancelWait ? 0 : ({'2MK':2,'5LK':1}[prev.id] ?? 0)
    const start = Math.max(this.frame,w.ready+delay)
    const event = prev.events.findLast(e => e.frame < start)
    event.until += 9
    prev.defenderEnd = event.until
    prev.rush = {start,press:this.frame,moveAt:start+9,ready:start+18,end:start+33}
    this.spendDrive(3)
    this.notice = null
  }

  tick() {
    if (this.demo) {
      this.frame++
      if (this.frame >= this.finish+30) this.frame = 0
      return
    }
    if (this.last && this.frame < this.finish+30) ++this.frame
    if (this.last?.shotRoot && this.last.held && this.frame===this.last.release) {
      releaseShot(this.moves,this.actions)
    }
    extendCharge(this.last,this.frame)
    if (this.last?.sunLevels) extendSun(this.last,this.frame,this.crests)
    const parry = this.last
    if (parry?.move.parry && parry.held && this.frame===parry.recovery && this.drive>=.025) {
      this.spendDrive(.025)
      parry.recovery++
      parry.end++
      parry.move = {...parry.move,active:parry.move.active+1,total:parry.move.total+1}
    }
    if (this.body) {
      stepWorld(this.body,this.actions,this.frame,this.locked)
      // The predicted contact assumes an idle opponent. After reappearance
      // the target can leave the strike or move back in on a later tick.
      const a = this.last
      if (a?.move.vanish && a.contact===this.frame && a.outcome!=='whiff') {
        const tick = this.frame-a.start+1
        if (!collision(this.body,a.id,a.move,tick)) {
          const miss = tick===a.move.startup+a.move.active-1
          const contacts = [{index:0,tick:miss ? tick : tick+1,side:this.body.facing,lift:a.caught}]
          Object.assign(a,strike(this.moves,a.id,a.start,a.press,miss ? 'whiff' : a.outcome,{move:a.move,contacts}))
        }
      }
      if (this.last && this.frame <= this.finish) this.path[this.frame] = this.body.snapshot()
    }
    if (this.pending && this.pending.at===this.frame) {
      const {dash,input,held,strength} = this.pending
      this.pending = null
      if (dash) this.body.beginDash(true)
      else this.press(input,held,strength)
    }
    this.recoverDrive()
    if (!this.last) return
    // A projectile can land after a later action has already missed.
    const impact = this.actions.findLast(a=>a.shotRoot && a.contact===this.frame && a.outcome!=='whiff')
    if (impact && (impact.gapNotice || this.notice?.kind==='whiff')) this.notice = impact.gapNotice ?? null
    if (this.frame === (this.last.shotEnd ?? this.last.contact) && this.last.outcome === 'whiff') {
      this.notice = this.last.missReason ?? {kind:'whiff'}
      if (this.route.length) this.result = {kind:'whiff'}
    }
    if (this.frame === this.finish+15) this.notice = null
    if (!this.route.length || this.result) return
    if (!this.expected && this.frame >= this.last.events.at(-1)?.frame) {
      this.result = {kind:'success'}
    } else if (this.window && this.frame > this.window.close) {
      this.result = {kind:'miss',id:this.expected}
    }
  }

  press(input,held=false,strength) {
    if (this.demo) this.reset()
    if (input === 'DR') return this.rush()
    this.notice = null
    const body = this.body
    // Resolve a buffered button in the state where it will actually start.
    // At the end of a launcher the same input switches from ground to air.
    const launch = this.last?.launch
    const dash = body?.dash
    const ready = dash ? this.frame+dash.length-dash.age+1 : launch
    if (ready>this.frame && ready-this.frame<=this.policy.linkBuffer && ready<=this.finish) {
      this.pending = {at:ready,input,held,strength}
      return
    }
    if (body?.locked && !body.airborne && !(body.pose === 'land' && this.last?.move.airborne)) return
    if (body?.airborne && ['HPHK','LPLK','4LPLK','MPMK','4KKK','6KKK','2KKK','22K','22KK'].includes(input)) return
    const airCast = body?.airborne && this.moves[input]?.air
    if (airCast) {
      const age = body.jump.age+1
      const [first,last] = airCast.charge ? [17,33] : [13,29]
      if (body.heading<0 || age<first || age>last) {
        this.notice = {kind:'airWindow',id:first+'–'+last}
        return
      }
    }
    let id = body?.airborne && !airCast ? '8'+input.slice(-2) : input
    // A target's second HP can be pressed while still holding back.
    if (id==='4HP' && this.last) {
      const follow = targetFor(this.last,'5HP',this.moves,this.policy)
      if (follow && this.frame<=follow.window.close) id='5HP'
    }
    if (!this.moves[id]) {
      this.notice = {kind:'unsupported',id}
      return
    }
    if (this.last && this.frame >= this.finish) this.clearRun()
    if (this.last && !this.locked && this.result && id === this.route[0]) this.clearRun()
    const prev = this.last
    if (prev && this.frame <= prev.start) return
    const expected = this.expected, w = this.window
    const accepted = this.execute(id,held,strength)
    if (accepted) this.pending = null
    if (!this.route.length || this.result?.kind === 'success') return
    if (!accepted && id !== expected) return
    const mismatch = this.actions.findIndex((a,i) => a.id !== this.route[i])
    if (mismatch >= 0) {
      this.result = {kind:'wrong',id:this.actions[mismatch].id,expected:this.route[mismatch] ?? this.route[0]}
    } else if (w && this.frame < w.open) {
      this.result = {kind:'early',id,by:w.open-this.frame}
    } else if (w && this.frame > w.close) {
      this.result = {kind:'late',id,by:this.frame-w.close}
    } else if (accepted) {
      this.result = this.last.guard ? {kind:'gap'} : null
    }
  }

  execute(id,held,strength) {
    const {frame,policy,body,moves} = this
    const prev = this.last
    const branch = targetFor(prev,id,moves,policy)
    const target = branch && frame <= branch.window.close ? branch : null
    const airCast = body?.airborne && moves[id].air
    // A buffered cast can begin after the last gain of a charge.
    const balance = prev?.move.charge ? crestBalance(this.actions,prev.end,this.startCrests) : this.crests
    let move = target?.move ?? moves[id].shots?.[strength] ?? withCrests(airCast || moves[id],balance)
    if (airCast && body.heading===0 && move.neutralRecovery) move = {...move,landingRecovery:move.neutralRecovery}
    let start = frame, transition, enhanced = false
    let outcome = this.opening
    if (prev) {
      if (prev.launch && frame>=prev.launch && move.airborne) {
        transition = 'air'
      } else if (prev.rush) {
        // Preserve the follow-up through the freeze and mandatory dash
        // ticks. The input can queue as soon as the cancel is committed.
        if (frame<=prev.rush.press || move.parry) return false
        start = Math.max(frame,prev.rush.ready)
        if (start<prev.rush.end) {
          transition = 'rush'
          enhanced = id.length === 3 && !move.veil
          if (enhanced) move = {...move,rushCarry:Math.max(2,10-(start-prev.rush.moveAt)*.23)}
        }
      } else {
        const c = target?.window ?? cancelWindow(prev,{...move,special:!move.grab && !move.parry && (id.length>3 || !!move.veil)},policy,frame)
        if (c && frame >= c.open && frame <= c.close) {
          start = Math.max(frame,c.ready)
          transition = c.kind
        } else if (frame >= prev.end-policy.linkBuffer) {
          start = Math.max(frame,prev.end)
          transition = 'link'
        } else {
          const link = canJuggle(prev.juggle,move) && nextWindow(prev,moves,id,policy)
          this.notice = link ? {kind:'early',frames:link.open-frame}
            : {kind:'recovering',frames:prev.end-frame}
          return false
        }
      }
      if (prev.events.length && prev.outcome!=='whiff') outcome = prev.guard ? prev.outcome : 'hit'
    }
    if ((!prev?.events.length || prev.outcome==='whiff') && !supports(outcome,id)) {
      this.notice = {kind:'normalOnly',id}
      return false
    }
    if (move.sunShot && this.actions.some(a=>a.shotRoot && a.shotEnd>start &&
        !!a.move.shotId===!!move.shotId)) {
      this.notice = {kind:'shotActive'}
      return false
    }
    if (move.driveCost>this.drive) {
      this.notice = {kind:'driveLow',frames:move.driveCost}
      return false
    }
    // Limit the impact step in close quarters, with the same offset throughout freeze.
    if (move.impact && body) move = {...move,step:Math.min(54,Math.max(-114,body.gap-276))}
    if (body && policy.jab && !prev && (move.impact || move.parry || move.veil)) {
      move = probeDefense(body,id,move)
    }
    if (move.passive) {
      this.spendDrive(move.driveCost ?? 0)
      this.actions.push(passiveAction(id,move,start,frame,held))
      if (body) this.path[frame] = body.snapshot()
      return true
    }
    if (airCast) {
      if (body.jump.attacked) return false
      body.jump.hover = move.hover
    }
    if (move.charge) {
      if (airCast) body.jump.attacked = true
      this.actions.push(charge(id,move,start,frame,balance,held && !airCast))
      if (body) this.path[frame] = body.snapshot()
      return true
    }
    if (move.sunShot && body) {
      const shot = projectShot(body,this.actions,frame,start,id,move)
      const action = planShot(moves,this.actions,id,move,start,frame,outcome,shot)
      action.holdButtons = shotButtons(id,move)
      action.held = held
      if (transition && !(prev.shotRoot && prev.contact>=start)) action.transition = transition
      this.spendDrive(move.driveCost ?? 0)
      this.actions.push(action)
      this.path[frame] = body.snapshot()
      return true
    }
    const options = {move,enhanced}
    if (body) {
      if (move.projectile) {
        options.flight = flight(id,body.gap)
      } else {
        if (move.airborne && ((body.jump?.attacked && !move.airTarget) || !body.airborne)) return false
        const {contacts,landing} = project(body,this.actions,frame,start,id,move)
        if (move.airborne) {
          if (landing<move.startup) return false
          options.air = {landing}
        }
        if (move.airTarget && !contacts.length) return false
        if (!contacts.length) outcome = 'whiff'
        else if (outcome !== 'whiff') options.contacts = contacts
      }
    }
    if (outcome==='left' || outcome==='right') {
      const side = options.contacts?.[0].side ?? body?.facing ?? 1
      outcome = side === (outcome==='left' ? -1 : 1) ? 'block' : 'hit'
    }
    if (prev?.events.length && prev.outcome!=='whiff' && outcome !== 'whiff') {
      const arrival = start+(options.contacts?.[0].tick ?? move.startup)-1+(options.flight ?? 0)
      const cutoff = prev.shotRoot ? arrival : start
      const prior = prev.events.findLast(e => e.frame < cutoff)
      const gap = prior ? arrival-prior.until : null
      if (move.grab) {
        // A grounded throw cannot catch the dummy during stun or wake-up protection.
        if (gap!=null && gap<2) outcome = 'whiff'
      } else if (prev.knockdown && gap!=null && gap < 0 && transition!=='target' && transition!=='cancel') {
        const allowed = canJuggle(prev.juggle,move,options.contacts?.[0].index,enhanced)
        if (allowed && arrival<prev.juggle.land) {
          options.juggleCount = prev.juggle.count
        } else {
          // The attacker recovered, so the move can still come out and miss.
          outcome = 'whiff'
          if (prev.move.beam && !prev.move.airborne && !prev.move.super && move.vanish) {
            this.notice = !prev.move.beam.full ? {kind:id==='2KKK' ? 'beamDown' : 'beamCrests'}
              : !allowed ? {kind:'beamForward'}
              : {kind:'late',frames:arrival-prev.juggle.land+1}
          } else this.notice = {kind:'down'}
        }
      }
      if (gap!=null && gap >= 0 && !move.grab) {
        if (!prev.guard) outcome = 'block'
        this.notice = {kind:'guarded',frames:gap+1}
      }
    }
    const action = strike(moves,id,start,frame,outcome,options)
    if (outcome==='whiff' && prev?.knockdown) {
      action.missReason = this.notice
      action.defenderEnd = prev.defenderEnd
    }
    this.spendDrive(move.driveCost ?? 0)
    if (move.super===1 && action.knockdown && action.events.length===3) {
      action.held = held
      action.sunLevels = []
    }
    if (body && action.move.throwConnected) action.grabRoot = body.snapshot()
    if (body && move.airborne) body.jump.attacked = true
    if (body && move.projectile) action.events[0].side = body.facing
    if (target && transition === 'target') action.target = target.key
    if (transition) action.transition = transition
    this.actions.push(action)
    if (body) this.path[frame] = body.snapshot()
    return true
  }
}
