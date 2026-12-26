import { cancelWindow, nextWindow, phase, preview, strike } from './timing.js'
import { lastImpact, supports } from './contact.js'
import { targetFor } from './targets.js'
import { Movement, flight, reach } from './movement.js'

// The drill observes combat. It has no veto over movement, attacks or cancels.
// Passing movement rates enables spatial play. Tests can run stationary
// frame calculations without a stage.
export class Session {
  constructor(moves, route, policy, opening = 'hit', movement) {
    this.moves = moves
    this.route = route
    this.policy = policy
    this.opening = route.length ? 'hit' : opening
    this.movement = movement
    this.example = preview(moves,route,policy)
    this.reset()
  }

  reset() {
    this.body = this.movement && new Movement(this.movement)
    this.drive = 6
    this.clearRun()
  }

  clearRun() {
    this.actions = []
    this.path = []
    this.frame = 0
    this.demo = false
    this.replay = false
    this.result = null
    this.notice = ''
  }

  get last() { return this.actions.at(-1) }
  get expected() { return this.route[this.actions.length] }
  get window() {
    return this.expected && this.last
      ? nextWindow(this.last,this.moves,this.expected,this.policy) : null
  }
  get finish() {
    if (!this.last) return 0
    return Math.max(this.last.rush?.end ?? this.last.end,this.last.defenderEnd)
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
    if (this.body.set(dir,this.locked)) this.rush()
  }

  rush() {
    const prev = this.last, w = this.specialWindow
    if (!w || this.frame < w.open || this.frame > w.close || this.drive < 3) {
      this.notice = this.drive < 3 ? 'Drive empty · Reset to refill' : 'No Drive cancel here'
      return
    }
    // The rush waits for the full active period of 2MK. Hold both clocks
    // through the common freeze, then allow a normal after nine rush ticks.
    const start = Math.max(this.frame,w.ready+({'2MK':2,'5LK':1}[prev.id] ?? 0))
    const event = prev.events.findLast(e => e.frame < start)
    event.until += 9
    prev.defenderEnd = event.until
    prev.rush = {start,moveAt:start+9,ready:start+18,end:start+33}
    this.drive -= 3
    this.notice = ''
  }

  tick() {
    if (this.demo) {
      this.frame++
      if (this.frame >= this.finish+30) this.frame = 0
      return
    }
    if (this.last && this.frame < this.finish+30) ++this.frame
    if (this.body) {
      const actor = this.actions.findLast(a => a.start <= this.frame)
      const state = phase(actor,this.frame)
      const impact = lastImpact(this.actions,this.frame)
      const age = impact ? this.frame-impact.event.frame-impact.event.stop : 0
      const push = age>0 && age<=5 ? (impact.action.knockdown ? 8 : 2) : 0
      this.body.step({locked:this.locked, frozen:state === 'hitstop',push,
        rush:state === 'rush' ? this.frame-actor.rush.moveAt : null})
      if (this.last && this.frame <= this.finish) this.path[this.frame] = this.body.snapshot()
    }
    if (!this.last) return
    if (this.frame === this.last.contact && this.last.outcome === 'whiff') {
      this.notice = 'Whiff · Out of range'
      if (this.route.length) this.result = {kind:'whiff'}
    }
    if (this.frame === this.finish+15) this.notice = ''
    if (!this.route.length || this.result) return
    if (!this.expected && this.frame >= this.last.events.at(-1).frame) {
      this.result = {kind:'success'}
    } else if (this.window && this.frame > this.window.close) {
      this.result = {kind:'miss',id:this.expected}
    }
  }

  press(input) {
    if (this.demo) this.reset()
    if (input === 'DR') return this.rush()
    this.notice = ''
    const body = this.body
    if (body?.locked && !body.airborne && !(body.pose === 'land' && this.last?.move.airborne)) return
    const id = body?.airborne ? '8'+input.slice(-2) : input
    if (!this.moves[id]) {
      this.notice = id+' is outside this move set'
      return
    }
    if (this.last && this.frame >= this.finish) this.clearRun()
    if (this.last && !this.locked && this.result && id === this.route[0]) this.clearRun()
    const prev = this.last
    if (prev && this.frame <= prev.start) return
    const expected = this.expected, w = this.window
    const accepted = this.execute(id)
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

  execute(id) {
    const {frame,policy,body,moves} = this
    const prev = this.last
    const branch = targetFor(prev,id,moves,policy)
    const target = branch && frame <= branch.window.close ? branch : null
    const move = target?.move ?? moves[id]
    let start = frame, transition, enhanced = false
    let outcome = this.opening
    if (prev) {
      if (prev.rush) {
        if (frame < prev.rush.ready-policy.linkBuffer) return false
        start = Math.max(frame,prev.rush.ready)
        transition = 'rush'
        enhanced = id.length === 3
      } else {
        const c = target?.window ?? cancelWindow(prev,{...move,special:id.length>3},policy,frame)
        if (c && frame >= c.open && frame <= c.close) {
          start = Math.max(frame,c.ready)
          transition = c.kind
        } else if (frame >= prev.end-policy.linkBuffer) {
          start = Math.max(frame,prev.end)
          transition = 'link'
        } else {
          this.notice = 'Recovering · '+(prev.end-frame)+'f left at press'
          return false
        }
      }
      outcome = prev.guard ? prev.outcome : 'hit'
    } else if (!supports(outcome,id)) {
      this.notice = 'Choose normal hit for '+id
      return false
    }
    const options = {move,enhanced}
    if (body) {
      if (move.airborne) {
        if (body.jump?.attacked || !body.airborne) return false
        options.air = body.jumpContact(move)
        if (!options.air) return false
        body.jump.attacked = true
        if (options.air.miss) outcome = 'whiff'
      } else {
        const gap = body.gap-(transition === 'rush' ? Math.max(0,start-frame)*7 : 0)
        if (move.projectile) options.flight = flight(id,gap)
        else if (gap > reach(move)) outcome = 'whiff'
      }
    }
    if (prev && outcome !== 'whiff') {
      const prior = prev.events.findLast(e => e.frame < start)
      const gap = start+move.startup-1+(options.flight ?? 0)+(options.air?.delay ?? 0)-(prior?.until ?? 0)
      if (prev.knockdown && gap < 0) {
        this.notice = 'Dummy down'
        return false
      }
      if (gap >= 0) {
        if (!prev.guard) outcome = 'block'
        this.notice = 'Guarded · '+(gap+1)+'f gap'
      }
    }
    const action = strike(moves,id,start,frame,outcome,options)
    if (target && transition === 'target') action.target = target.key
    if (transition) action.transition = transition
    this.actions.push(action)
    if (body) this.path[frame] = body.snapshot()
    return true
  }
}
