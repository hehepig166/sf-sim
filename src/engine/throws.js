import { stage } from './movement.js'

// Durations and distances for the original grab animation are tuning parameters.
// Only the miss duration and the advantage after a successful throw are listed.
export const throwDuration = back => back ? 44 : 38

const clamp = x => Math.max(0,Math.min(1,x))
const ease = x => clamp(x)**2*(3-2*clamp(x))
// Relative training coordinates for the captured dummy. Keep both roots inside
// the walls, even on a back throw with the player standing in the corner.
export function throwPose(action,frame) {
  const {move,contact,grabRoot} = action
  const {x,foe,facing} = grabRoot
  const q = clamp((frame-contact)/move.throwDuration)
  const dist = (foe-x)*facing
  const path = move.backThrow
    ? [[0,dist,0,0],[.2,100,0,0],[.36,57,77,-.9],[.46,0,125,-1.62],
       [.61,-138,65,-2.04],[.82,-236,0,-Math.PI*.5],[1,-250,0,-Math.PI*.5]]
    : [[0,dist,0,0],[.2,100,0,0],[.38,138,52,.2],[.54,178,28,.53],
       [.68,230,49,.95],[.84,282,0,Math.PI*.5],[1,296,0,Math.PI*.5]]
  const i = path.findIndex(([p],i)=>i && p>=q)
  const a=path[i-1], b=path[i], u=ease((q-a[0])/(b[0]-a[0]))
  const lerp = k => a[k]+(b[k]-a[k])*u
  const to = x+lerp(1)*facing
  const target = Math.max(-stage.edge,Math.min(stage.edge,to))
  return {x:x+(target-to),foe:target, lift:lerp(2), rotation:lerp(3)*facing, q}
}

export function positionThrow(body,action,frame) {
  if (!action?.grabRoot || frame<action.contact || frame>action.end) return
  const {x,foe} = throwPose(action,frame)
  body.x = x
  body.foe = foe
  if (frame===action.end) body.facing = Math.sign(foe-x)
}
