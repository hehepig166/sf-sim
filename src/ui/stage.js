import { FPS } from '../engine/clock.js'
import { stage } from '../engine/movement.js'
import { dummyJab, defenseAt } from '../engine/defense.js'
import { throwPose } from '../engine/throws.js'
import { shotBox } from '../engine/sun-shot.js'
import { lastImpact } from '../engine/contact.js'
import { attackFrame, hurtboxes, movingHurtboxes, pushbox, overlaps } from '../engine/geometry.js'
import { actionTick } from '../engine/track.js'
import { drawFighter, samplePose } from '../motion/index.js'
import { poseProgress, defenderPhase, phase } from '../engine/timing.js'

function grid(ctx, width, height, scale, center, floor) {
  const cell = scale*stage.unit
  ctx.beginPath()
  for (let x=center%cell; x<width; x+=cell) {
    ctx.moveTo(x,0)
    ctx.lineTo(x,floor)
    ctx.lineTo(x+(x-width/2)*.18,height)
  }
  for (let y=floor; y>0; y-=cell) {
    ctx.moveTo(0,y)
    ctx.lineTo(width,y)
  }
  ctx.moveTo(0,(floor+height)/2)
  ctx.lineTo(width,(floor+height)/2)
  ctx.strokeStyle='#282a1f12'
  ctx.stroke()
  ctx.fillStyle='#cb45222b'
  ctx.fillRect(center-1,0,2,floor)
  ctx.fillStyle='#282a1f32'
  ctx.fillRect(0,floor,width,1.5)
  // Fixed world marks. A longer tick is one major square. The end marks
  // stay at the actual walls even when the camera pans during a combo.
  const end = stage.edge/stage.unit*10
  for (let i=-end;i<=end;i++) {
    const x = center+i*cell/10
    const wall = Math.abs(i)===end
    const h = wall ? 32 : i%20===0 ? 13 : i%5===0 ? 7 : 3
    ctx.fillStyle = wall ? '#cb452288' : '#282a1f32'
    ctx.fillRect(Math.round(x),floor-h/2,wall ? 3 : 1,h)
  }
}

const clamp = t => Math.min(1, Math.max(0, t))
const ease = t => clamp(t)**2 * (3 - 2*clamp(t))

function shadow(ctx, x, r) {
  ctx.save()
  ctx.translate(x, 1)
  ctx.scale(r, 9)
  const g = ctx.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0, '#261f18aa')
  g.addColorStop(1, '#261f1800')
  ctx.fillStyle = g
  ctx.fillRect(-1,-1,2,2)
  ctx.restore()
}

// Fit a complete jump in the viewport once. The camera can pan horizontally
// but jumping, attacking and switching drills never resize the stage.
export function cameraFor(width,height,p) {
  const scale = Math.min(width/620,height/666)
  const half = width/(2*scale)-105
  const middle = (p.x+p.foe)/2
  const limit = Math.max(0,half-Math.abs(p.foe-p.x)/2)
  const focus = middle-Math.max(-limit,Math.min(limit,middle*.68))
  const camera = Math.max(p.x-half,Math.min(p.x+half,focus))
  return {scale,center:width/2-camera*scale,floor:height*.85}
}

// One compact disc per projectile. A second rim distinguishes the OD pair.
export function drawShot(ctx,rect,move) {
  const x = (rect.left+rect.right)/2, y = (rect.top+rect.bottom)/2
  ctx.save()
  ctx.translate(x,y)
  ctx.lineWidth = 2.5
  ctx.strokeStyle = '#73330d'
  ctx.fillStyle = move.heldShot ? '#ff7828' : '#ffc23b'
  ctx.beginPath()
  ctx.arc(0,0,16,0,2*Math.PI)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#fffce9'
  ctx.beginPath()
  for (let i=0;i<8;i++) {
    const r = i%2 ? 4 : 12, theta = i*Math.PI/4
    ctx.lineTo(Math.cos(theta)*r,Math.sin(theta)*r)
  }
  ctx.fill()
  if (move.shotId) {
    ctx.strokeStyle = '#db7804'
    ctx.beginPath()
    ctx.arc(0,0,20,0,2*Math.PI)
    ctx.stroke()
  }
  ctx.restore()
}

function traceBeam(ctx,beam) {
  const [first,...rest] = beam.path
  ctx.beginPath()
  ctx.moveTo(...first)
  for (const point of rest) ctx.lineTo(...point)
  ctx.closePath()
}

// Both views and the collision overlay trace the same clipped outline.
export function drawBeam(ctx,attacks) {
  const beam = attacks[0]?.beam
  if (!beam) return
  ctx.save()
  traceBeam(ctx,beam)
  ctx.fillStyle = '#ffbd4f70'
  ctx.fill()
  ctx.strokeStyle = '#56391a'
  ctx.lineWidth = 3
  ctx.lineJoin = 'round'
  ctx.stroke()
  ctx.clip()
  ctx.beginPath()
  ctx.moveTo(beam.start,beam.height)
  const [end] = beam.path[1]
  ctx.lineTo(end,beam.height+(end-beam.start)*beam.slope)
  ctx.strokeStyle = '#fffdf5'
  ctx.lineWidth = 6
  ctx.stroke()
  ctx.restore()
}

export function outline(ctx,rect,color) {
  ctx.strokeStyle = color
  ctx.fillStyle = color+'20'
  ctx.lineWidth = 1.6
  if (rect.beam) {
    traceBeam(ctx,rect.beam)
    ctx.fill()
    ctx.stroke()
    return
  }
  const w = rect.right-rect.left, h = rect.bottom-rect.top
  ctx.fillRect(rect.left,rect.top,w,h)
  ctx.strokeRect(rect.left,rect.top,w,h)
}

function drawBoxes(ctx,p,actor,attacks,foe,stunned) {
  const target = foe.carry || !p.foeLift && foe.pose==='knockdown' && foe.progress>0 ? []
    : foe.pose==='5LP' ? movingHurtboxes(foe) : hurtboxes(foe.x,foe.y,foe.facing)
  if (!actor.hidden) outline(ctx,pushbox(p.x,actor.y),'#717480')
  if (!foe.carry) outline(ctx,pushbox(p.foe,foe.y),'#717480')
  for (const b of movingHurtboxes(actor)) {
    outline(ctx,b,defenseColor(actor))
  }
  for (const b of target) outline(ctx,b,'#1676cc')
  const behind = (p.foe-p.x)*p.facing<0
  for (const b of attacks) outline(ctx,b,b.grab ? '#8a48bc' : stunned && !!b.rear===behind && target.some(h=>overlaps(h,b)) ? '#ea8600' : '#d51e42')
}

export function defenseColor(actor) {
  const {move,moveTick:t} = actor
  const defense = move && defenseAt(move,t)
  if (defense) return defense==='armor' ? '#bc7100' : '#188073'
  return '#1676cc'
}

export function grabbedDummy(action,frame) {
  const carry = throwPose(action,frame)
  return {x:carry.foe,y:0,facing:-action.grabRoot.facing,pose:'captured',progress:carry.q,carry}
}

export function makeStage(canvas,invalidate=()=>{}) {
  const ctx = canvas.getContext('2d')
  let width, height, ratio, resized
  new ResizeObserver(() => {
    width = canvas.clientWidth
    height = canvas.clientHeight
    ratio = Math.min(window.devicePixelRatio || 1, 2)
    resized = true
    invalidate()
  }).observe(canvas)

  return (session,time,boxes=false) => {
    if (!width || !height) return
    if (resized) {
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      resized = false
    }
    const {frame,actions,position:p} = session
    if (session.demo) time = frame / FPS
    const actor = actions.findLast(a => a.start<=frame)
    const state = phase(actor,frame)
    const a = state === 'idle' || state === 'rush' ? null : actor
    const poseFrame = Math.min(frame,a?.rush?.start ?? frame)
    const progress = a ? poseProgress(a,poseFrame) : p.progress
    const impact = lastImpact(actions,frame)
    const hit = impact?.action, event = impact?.event
    const struck = defenderPhase(hit,frame) !== 'idle'
    const age = struck ? frame-event.frame-event.stop : 0
    const down = struck && hit.knockdown && event === hit.events.at(-1)
    const reaction = struck ? (down ? clamp(age/Math.max(1,event.until-event.frame-event.stop))
      : .4+.6*ease((frame-event.until+6)/6)) : 0
    const {scale,center,floor} = cameraFor(width,height,p)
    ctx.setTransform(ratio,0,0,ratio,0,0)
    ctx.clearRect(0,0,width,height)
    grid(ctx,width,height,scale,center,floor)
    ctx.translate(center,floor)
    ctx.scale(scale,scale)
    const shape = a ? attackFrame(p,a.id,a.move,actionTick(a,poseFrame),progress)
      : {actor:{x:p.x,y:-p.y,character:p.character,facing:p.facing,pose:p.pose,direction:p.heading,progress,crouch:p.crouch},attacks:[]}
    const player = shape.actor
    player.whiff = a?.outcome==='whiff'
    if (a?.transition && frame < a.release && a.transition!=='rush') {
      const prev = actions[actions.indexOf(a)-1]
      const before = a.start-1
      const origin = session.path[before] ?? p
      const duration = Math.min(4,a.move.startup)
      if (frame-before < duration && before<prev.end) {
        const old = attackFrame(origin,prev.id,prev.move,actionTick(prev,before),poseProgress(prev,before)).actor
        if (origin.pose==='land') old.landingProgress = origin.progress
        player.previous = samplePose(old)
        player.blend = ease((frame-before)/duration)
        player.x += (old.x-player.x)*(1-player.blend)
      }
    }
    if (a?.move.airborne && p.pose==='land') player.landingProgress = p.progress
    const lift = down && (hit.move.airborneFrames ?? hit.move.riseFrames)
    const u = lift ? clamp(age/(lift[1]-lift[0]+8)) : 0
    const foe = {x:p.foe,y:-4*u*(1-u)*135,facing:-(Math.sign(p.foe-p.x) || p.facing),
      pose:struck ? (hit.guard ? 'block' : down ? 'knockdown' : 'hit') : 'idle', progress:reaction}
    if (p.foeLift) {
      foe.y = -p.foeLift
      foe.pose = 'hit'
      foe.progress = .7
    }
    const jab = !struck && a?.move.jabs ? dummyJab(p,actionTick(a,frame),a.move) : null
    if (jab) Object.assign(foe,jab.actor)
    if (struck && hit.grabRoot) {
      if (frame<hit.end) Object.assign(foe,grabbedDummy(hit,frame))
      else foe.progress = .62+.38*clamp((frame-hit.end)/hit.advantage)
    }
    if (struck && hit.crumple) {
      foe.pose = 'knockdown'
      foe.progress = .12*ease(age/(hit.end-hit.contact-event.stop))+.88*ease((frame-hit.end)/hit.advantage)
    }
    const foot = player.move?.impact ? player.x+player.facing*samplePose(player).rearAnkle[0] : player.x
    if (!player.hidden) shadow(ctx,foot,112+player.y*.21)
    shadow(ctx,p.foe,112+foe.y*.21)
    drawFighter(ctx,{...foe,time:time+.53,color:'#c43d22'})
    drawBeam(ctx,shape.attacks)
    drawFighter(ctx,{...player,time,color:'#222320'})
    if (p.character==='ingrid') {
      for (const shot of actions) {
        if (!shot.shotRoot || frame<shot.release || frame>=shot.shotEnd+4) continue
        const elapsed = (shot.outcome==='whiff' ? frame : Math.min(frame,shot.contact))-shot.release
        const rect = shotBox(shot.shotRoot,shot.id,elapsed,shot.move)
        if (!rect) continue
        drawShot(ctx,rect,shot.move)
        if (boxes) outline(ctx,rect,frame>=shot.contact && shot.outcome!=='whiff' ? '#ea8600' : '#d51e42')
      }
    }
    if (a?.move.projectile && !a.move.sunShot && frame >= a.release && frame <= a.contact+4) {
      const {x} = player
      const t = clamp((frame-a.release+1)/(a.contact-a.release+1))
      const cx = x+(p.foe-x-46*p.facing)*t+152*p.facing*(1-t)
      ctx.fillStyle = '#232420'
      ctx.beginPath()
      ctx.arc(cx,-131,17*(1-ease((frame-a.contact)/5)),0,2*Math.PI)
      ctx.fill()
    }
    if (boxes && jab) for (const rect of jab.attacks) outline(ctx,rect,'#c4431e')
    if (boxes) drawBoxes(ctx,p,player,a?.move.sunShot ? [] : shape.attacks,foe,struck && hit===a && age<=0)
    // At very wide separation on a narrow display, keep the player visible.
    const screenX = center+p.foe*scale
    if (screenX < 0 || screenX > width) {
      ctx.setTransform(ratio,0,0,ratio,0,0)
      ctx.translate(screenX<0 ? 8 : width-8,floor-96*scale)
      ctx.scale(screenX<0 ? -1 : 1,1)
      ctx.beginPath()
      ctx.moveTo(0,0)
      ctx.lineTo(-12,-8)
      ctx.lineTo(-12,8)
      ctx.fillStyle = '#c43d22'
      ctx.fill()
    }
  }
}
