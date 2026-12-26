import { stage } from './movement.js'

// Unheld versions. Distances use the public start and end speeds. The launch
// offsets, pause duration and trajectory are estimates in training units.
export function shotBox(root,id,elapsed) {
  if (elapsed<0) return
  const heavy = id==='236HP'
  if (heavy && elapsed>=59) return
  const start = heavy ? .038 : id==='236MP' ? .065 : .043
  const cruise = heavy ? .125 : .11
  const resume = heavy ? 39 : 18
  const travel = stage.unit*(Math.min(10,elapsed)*start+Math.max(0,elapsed-resume+1)*cruise)
  const x = root.x+root.facing*((heavy ? 130 : 151)+travel)
  const y = heavy ? -222-104*Math.min(1,elapsed/10)+Math.max(0,elapsed-38)*14 : -136
  return {left:x-17,top:y-17,right:x+17,bottom:y+17}
}
