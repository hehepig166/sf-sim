import { stage } from './movement.js'

// The reference has no numerical reach. The two short ranges bracket an
// estimated 3-unit round opening, distinct from the close drill reset.
// Full reach covers both corners. Air casts still terminate at the floor.
const screen = 2*stage.edge/stage.unit
const profiles = [
  {range:2.75,radius:24},
  {range:3.35,radius:31},
  {range:screen,radius:37,full:true},
  {range:screen,radius:44,full:true}
]

export function beamProfile(tier,airborne) {
  const profile = profiles[tier-1]
  if (!profile) throw new Error('Unknown beam tier '+tier)
  const {range,...shape} = profile
  return {range,beam:{...shape,tier,angle:airborne ? 30 : 0}}
}

// Clip a parallel strip to the floor. Keep the two edges, even when the
// lower one reaches the floor first. The renderer uses these same vertices.
export function beamShape(actor,joints,limit) {
  const {move,x,y,facing} = actor
  const {tier,radius,angle} = move.beam
  const a = joints.frontFist, b = joints.rearFist
  const hand = tier===1 ? a : [(a[0]+b[0])/2,(a[1]+b[1])/2]
  const start = x+hand[0]*facing, height = y+hand[1]
  const slope = Math.tan(angle*Math.PI/180)
  const length = Math.min(limit-hand[0],slope ? (radius-height)/slope : Infinity)
  if (length<=0) return
  const end = start+length*facing, far = height+length*slope
  const path = [[start,height-radius],[end,Math.min(0,far-radius)],[end,Math.min(0,far+radius)]]
  if (slope && far+radius>0) path.push([start-facing*(height+radius)/slope,0])
  path.push([start,height+radius])
  return {left:Math.min(start,end),right:Math.max(start,end),top:height-radius,bottom:Math.min(0,far+radius),
    beam:{path,start,height,radius,slope:slope*facing}}
}

// The enclosing rectangle is only a broad-phase test. Check both sloping
// edges over the part of the path that actually spans the hurtbox.
export function beamOverlaps(strip,box) {
  const {start,height,slope,radius} = strip.beam
  const a = height+(Math.max(strip.left,box.left)-start)*slope
  const b = height+(Math.min(strip.right,box.right)-start)*slope
  return Math.min(a,b)-radius<box.bottom && Math.max(a,b)+radius>box.top
}
