import { stage } from './movement.js'

const pairs = {'236LP':['LP','MP'],'236MP':['LP','HP'],'236HP':['MP','HP']}
export function shotButtons(id,move) {
  return move.shotId ? pairs[move.shotId] : [id.slice(-2)]
}

// Speeds are in source units per tick. The launch offsets, initial travel
// time and horizontal pause are estimates. Age zero is the release frame.
function trajectory(id,move) {
  const high = (move.shotId ?? id)==='236HP'
  const speeds = move.shotSpeeds
  const speed = move.shotId ? (move.heldShot ? speeds.odHeld : speeds.od)
    : move.heldShot ? speeds.held : speeds.travel
  return {high,speed,start:speeds.start,resume:high ? 39 : 18,offset:high ? 130 : 151}
}

// Number of active ticks before passing the far wall. An unheld high
// projectile also has a hard upper bound of 39 + 20 active frames.
export function shotLifetime(root,id,move) {
  const {high,speed,start,resume,offset} = trajectory(id,move)
  const distance = (stage.edge-root.x*root.facing+17-offset)/stage.unit
  if (distance<0) return 0
  if (distance<10*start) return Math.floor(distance/start)+1
  const exit = resume+Math.floor((distance-10*start)/speed)
  return high && !move.heldShot ? Math.min(59,exit) : exit
}

export function shotBox(root,id,elapsed,move) {
  if (elapsed<0) return
  const {high,speed,start,resume,offset} = trajectory(id,move)
  if (high && !move.heldShot && elapsed>=59) return
  const launch = Math.min(10,elapsed)
  const flight = Math.max(0,elapsed-resume+1)
  const travel = stage.unit*(launch*start+flight*speed)
  const x = root.x+root.facing*(offset+travel)
  if (x*root.facing>stage.edge+17) return
  const y = high ? -222-10.4*launch+(move.heldShot ? 0 : flight*14) : -136
  return {left:x-17,top:y-17,right:x+17,bottom:y+17}
}
