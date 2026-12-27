import { stage } from './movement.js'

// Durations and distances for the original grab animation are tuning parameters.
// Only the miss duration and the advantage after a successful throw are listed.
export function ingridActions(reference) {
  const read = id => reference.find(m=>m.id===id)
  const strike = id => {
    const {name,startup,active,recovery,total,range,block,damage,hitstop,blockstun,hit,driveGain} = read(id)
    return {name,startup,active,recovery,total,range:parseFloat(range),block,damage:parseInt(damage),
      hitstop:hitstop ?? 0,blockstun,knockdown:parseInt(hit?.split('+')[1]) || null,
      driveCost:driveGain<0 ? -driveGain/10000 : 0,starterPenalty:0}
  }
  function grab(id,backThrow) {
    return {...strike(id),grab:true,backThrow,throwDuration:backThrow ? 44 : 38,
      punishDamage:Number(read(id).damage.match(/\((\d+)\)/)[1])}
  }
  function vanish(id,flight,height) {
    const move = strike(id)
    return {...move,vanish:true,flight,height,invulnerable:[13,27],
      recovery:move.total-move.startup-move.active+1,starterPenalty:id==='2KKK' ? 20 : 0}
  }
  function veil(id) {
    const move = strike(id)
    return {...move,passive:true,veil:[move.startup,move.startup+move.active-1]}
  }
  const retreat = read('4KKK'), parry = read('MPMK')
  return {
    LPLK:grab('LPLK',false), '4LPLK':grab('4LPLK',true),
    HPHK:{...strike('HPHK'),impact:true,armor:[1,27],knockdown:35,starterPenalty:20},
    MPMK:{name:parry.name,parry:true,passive:true,startup:1,active:parseInt(parry.active),
      recovery:parseInt(parry.recovery),total:parseInt(parry.total),driveCost:.5},
    '22K':veil('22K'),'22KK':veil('22KK'),
    '4KKK':{name:retreat.name,vanish:true,passive:true,travel:-1.74,invulnerable:[13,26],
      startup:retreat.startup,active:14,recovery:retreat.recovery,total:retreat.total},
    '6KKK':vanish('6KKK',[21,46],48),
    '2KKK':{...vanish('2KKK',[20,48],186),bounce:{follow:['236MK'],height:94}}
  }
}

const clamp = x => Math.max(0,Math.min(1,x))
const ease = x => clamp(x)**2*(3-2*clamp(x))
// Sample the opponent on reappearance. Only the retreat travels a fixed distance.
// The attack's range is measured from the new root.
export function vanishShift(move,gap) {
  return move.passive ? move.travel*stage.unit : Math.max(0,gap-stage.body)
}

export function vanishHeight(move,tick) {
  if (!move.flight) return 0
  const [lift,land] = move.flight
  const v = clamp((tick-lift+1)/(land-lift+2))
  return 4*v*(1-v)*move.height
}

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

export function passiveAction(id,move,start,press,held) {
  const recovery = start+move.total-move.recovery
  return {id,move,start,press,held:move.parry && held,release:start+move.startup-1,
    recovery,end:start+move.total,contact:Infinity,events:[],defenderEnd:0,outcome:'passive',advantage:null}
}
