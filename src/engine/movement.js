// Original training coordinates. Widths, pushback and projectile speeds are
// adjustable approximations. Only locomotion rates come from the move snapshot.
export const stage = { unit:112, body:148, edge:492, spawn:196, dashGap:10 }
const clampX = x => Math.max(-stage.edge,Math.min(stage.edge,x))
const horizontal = dir => (dir-1)%3-1

export function relative(dir, facing) {
  return facing === 1 ? dir : dir-2*horizontal(dir)
}

export function reach(move) {
  return stage.body + stage.unit*(move.range-.32)
}

export function flight(id, gap) {
  const speed = {'236LP':25,'236MP':30,'236HP':36}[id]
  return speed ? Math.ceil(Math.max(0,gap-235)/speed) : 0
}

export class Movement {
  constructor(rates) {
    this.rates = rates
    this.dir = 5
    this.x = -stage.spawn/2
    this.foe = stage.spawn/2
    this.y = 0
    this.facing = 1
    this.time = 0
    this.distance = 0
    this.pose = 'idle'
    this.progress = 0
    this.heading = 1
  }

  get gap() { return Math.abs(this.foe-this.x) }
  get airborne() { return this.jump != null && this.y > 0 }
  get locked() { return !!(this.jump || this.dash) }
  get crouch() { return this.dir < 4 && !this.locked }

  set(dir, locked) {
    const prev = this.dir
    this.dir = dir
    if (dir === prev || dir === 5) return false
    // A short tap can begin and end between two animation frames.
    // Releasing up before the horizontal key must preserve a diagonal jump.
    if (!locked && !this.locked && !(this.pending >= 7 && dir < 7)) this.pending = dir
    const doubled = (dir === 4 || dir === 6) && prev === 5 &&
      this.tap?.dir === dir && this.time-this.tap.time <= stage.dashGap
    this.tap = doubled ? null : {dir,time:this.time}
    if (!doubled) return false
    const forward = horizontal(dir) === this.facing
    if (locked) return forward
    if (!this.locked) {
      const {dashForward,dashBack,dashForwardDistance,dashBackDistance} = this.rates
      this.dash = { age:0, length:forward ? dashForward : dashBack,
        dx:horizontal(dir)*stage.unit*(forward ? dashForwardDistance : dashBackDistance) }
      this.heading = forward ? 1 : -1
    }
    return false
  }

  move(dx, push = false) {
    const intended = clampX(this.x+dx)
    const overlap = stage.body-(this.foe-intended)*this.facing
    if (push && overlap>0) this.foe = clampX(this.foe+overlap*this.facing*.55)
    this.x = clampX(intended-this.facing*Math.max(0,stage.body-(this.foe-intended)*this.facing))
  }

  jumpPoint(age) {
    const {jumpPrep,jumpAir,jumpHeight} = this.rates
    const t = Math.max(0,Math.min(1,(age-jumpPrep+1)/(jumpAir+1)))
    const {origin,dx,landing,shift} = this.jump
    const settle = Math.max(0,1-(jumpPrep+jumpAir-age)/8)
    const x = clampX(origin+dx*t)
    return {x:x+(landing-clampX(origin+dx))*settle,y:4*t*(1-t)*stage.unit*jumpHeight,
      shift:shift*settle}
  }

  takeoff(dx) {
    // Separate the bodies over the descent, including when the jump crosses.
    const aim = clampX(this.x+dx)
    const facing = Math.sign(this.foe-aim) || this.facing
    const space = Math.max(0,stage.body-Math.abs(this.foe-aim))
    const landing = clampX(aim-facing*space*.5)
    const foe = clampX(landing+facing*Math.max(stage.body,Math.abs(this.foe-aim)))
    this.jump = {origin:this.x,age:0,dx,shift:foe-this.foe,applied:0,
      landing:foe-facing*Math.max(stage.body,Math.abs(this.foe-aim))}
  }

  // Only one jumping normal per jump. The downward reach check makes early
  // attacks pass over a grounded dummy. The animation never chooses a hit.
  jumpContact(move) {
    const {jumpAir,jumpPrep} = this.rates
    const landing = jumpAir+jumpPrep-this.jump.age
    if (move.startup > landing) return null
    const active = Math.min(landing,move.startup-1+move.active)
    for (let t=move.startup-1; t<active; t++) {
      const {x,y,shift} = this.jumpPoint(this.jump.age+t)
      const gap = (this.foe+shift-this.jump.applied-x)*this.facing
      if (gap >= -24 && gap <= reach(move) && y <= 135) return {landing,delay:t+1-move.startup}
    }
    return {landing,miss:true,delay:0}
  }

  step({locked, frozen, push, rush}) {
    ++this.time
    if (frozen) return
    if (push) {
      const next = clampX(this.foe+push*this.facing)
      this.x = clampX(this.x + (next-this.foe)-push*this.facing)
      this.foe = next
    }
    const {jumpPrep,jumpAir,jumpLanding,jumpForwardDistance,jumpBackDistance,walkForward,walkBack} = this.rates
    const dir = this.pending ?? this.dir
    this.pending = undefined
    const dx = horizontal(dir)
    this.pose = 'idle'
    this.progress = 0
    if (this.jump && ++this.jump.age >= jumpPrep+jumpAir+jumpLanding) this.jump = null
    if (this.dash && this.dash.age >= this.dash.length) this.dash = null
    if (!this.locked && !locked && dir >= 7) {
      this.heading = this.facing*dx
      this.takeoff(dx*stage.unit*(this.heading===1 ? jumpForwardDistance : jumpBackDistance))
    }
    if (this.jump) {
      const age = this.jump.age
      if (age >= jumpPrep && age <= jumpPrep+jumpAir) {
        const point = this.jumpPoint(age)
        this.x = point.x
        this.y = point.y
        this.foe = clampX(this.foe+point.shift-this.jump.applied)
        this.jump.applied = point.shift
      }
      if (age < jumpPrep) {
        this.pose = 'takeoff'
        this.progress = (age+1)/jumpPrep
      } else if (age < jumpPrep+jumpAir) {
        this.pose = 'jump'
        this.progress = (age-jumpPrep)/jumpAir
      } else {
        this.y = 0
        this.facing = Math.sign(this.foe-this.x) || this.facing
        this.move(0)
        this.pose = 'land'
        this.progress = (age-jumpPrep-jumpAir)/jumpLanding
      }
    } else if (this.dash) {
      const {age,length,dx} = this.dash
      this.progress = ++this.dash.age/length
      this.pose = 'dash'
      this.move(dx*((1-age/length)**2-(1-this.progress)**2),true)
    } else if (rush != null) {
      this.move(Math.max(2,10-rush*.23)*this.facing)
      this.pose = 'dash'
      this.heading = 1
      this.progress = Math.min(.93,(rush+1)/16)
    } else if (!locked && (dir === 4 || dir === 6)) {
      const old = this.x
      this.heading = this.facing*dx
      this.move(dx*stage.unit*(this.heading === 1 ? walkForward : walkBack),true)
      this.distance += Math.abs(this.x-old)
      this.pose = 'walk'
      this.progress = this.distance/64%1
    }
  }

  snapshot() {
    const {x,y,foe,pose,heading,progress,facing,crouch} = this
    return {x,y,foe,pose,heading,progress,facing,crouch}
  }
}
