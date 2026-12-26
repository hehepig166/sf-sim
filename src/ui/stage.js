import { lastImpact } from '../engine/contact.js'
import { reach } from '../engine/movement.js'
import { drawFighter, samplePose } from '../motion/index.js'
import { poseProgress, defenderPhase, phase } from '../engine/timing.js'

function grid(ctx, width, height, scale, center, floor) {
  const cell = scale*96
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

// The same attack extends the same distance on a hit and a miss.
function extension(a, progress) {
  if (a.move.airborne || a.move.projectile) return 0
  const hand = samplePose({pose:a.id,progress:.4}).contact[0]
  const step = Math.min(58,Math.max(0,reach(a.move)-hand-66))
  return step*ease(progress/.4)*(1-ease((progress-.6)/.26))
}

export function makeStage(canvas) {
  const ctx = canvas.getContext('2d')
  let width, height, ratio
  new ResizeObserver(() => {
    width = canvas.clientWidth
    height = canvas.clientHeight
    ratio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
  }).observe(canvas)

  return (session,time) => {
    if (!width || !height) return
    const {frame,actions,position:p} = session
    if (session.demo) time = frame / 60
    const actor = actions.findLast(a => a.start<=frame)
    const state = phase(actor,frame)
    const a = state === 'idle' || state === 'rush' ? null : actor
    const progress = a ? poseProgress(a,Math.min(frame,a.rush?.start ?? frame)) : p.progress
    const impact = lastImpact(actions,frame)
    const hit = impact?.action, event = impact?.event
    const struck = defenderPhase(hit,frame) !== 'idle'
    const age = struck ? frame-event.frame-event.stop : 0
    const reaction = struck ? (hit.knockdown ? clamp(age/Math.max(1,event.until-event.frame-event.stop))
      : .4+.6*ease((frame-event.until+6)/6)) : 0
    const gap = Math.abs(p.foe-p.x)
    const scale = Math.min(width/Math.max(612,gap+350),height/((session.route.length ? 520 : 470)+p.y*1.12))
    const floor = height*.82
    const middle = (p.x+p.foe)/2
    const margin = Math.max(0,width/(2*scale)-gap/2-175)
    const camera = middle-Math.max(-margin,Math.min(margin,middle*.68))
    const center = width/2-camera*scale
    ctx.setTransform(ratio,0,0,ratio,0,0)
    ctx.clearRect(0,0,width,height)
    grid(ctx,width,height,scale,center,floor)
    ctx.translate(center,floor)
    ctx.scale(scale,scale)
    const x = p.x + (a ? p.facing*extension(a,progress) : 0)
    shadow(ctx,x,112-p.y*.21)
    shadow(ctx,p.foe,112)
    drawFighter(ctx,{x:p.foe,facing:-p.facing,time:time+.53,color:'#c43d22',
      pose:struck ? (hit.guard ? 'block' : hit.knockdown ? 'knockdown' : 'hit') : 'idle',progress:reaction})
    drawFighter(ctx,{x,y:-p.y,facing:p.facing,pose:a?.id ?? p.pose,progress,time,crouch:p.crouch,direction:p.heading,color:'#222320'})
    if (a?.move.projectile && frame >= a.release && frame <= a.contact+4) {
      const t = clamp((frame-a.release+1)/(a.contact-a.release+1))
      ctx.fillStyle = '#232420'
      ctx.beginPath()
      ctx.arc(x+(p.foe-x-46*p.facing)*t+152*p.facing*(1-t),-131,17*(1-ease((frame-a.contact)/5)),0,2*Math.PI)
      ctx.fill()
    }
  }
}
