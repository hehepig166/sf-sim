import { drawFighter, samplePose } from '../motion/index.js'
import { poseProgress } from '../engine/timing.js'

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

// Distance is illustrative. Move the striking limb into the target zone,
// then settle back to the same practice marks after each exchange.
function travel(action, spacing) {
  const [reach] = samplePose({pose:action.id, progress:.4}).contact
  const offset = action.move.projectile ? 70 : action.id.endsWith('K') ? 42 : 6
  return spacing - reach - offset
}

export function makeStage(canvas) {
  const ctx = canvas.getContext('2d')
  let width, height, ratio
  new ResizeObserver(() => {
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) return
    ratio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
  }).observe(canvas)

  return (session, time, crouch) => {
    if (!width || !height) return
    const {frame, actions} = session
    if (session.demo) time = frame / 60
    const i = actions.findLastIndex(a => a.start <= frame && frame < a.end)
    const action = actions[i]
    const hit = actions.findLast(a => a.contact <= frame && a.outcome !== 'whiff')
    const age = hit ? frame - hit.contact : Infinity
    const freeze = hit?.stop ?? 0
    const reaction = hit && frame < hit.defenderEnd ? .4 + .6 * ease((frame - hit.defenderEnd + 6)/6) : 0
    const scale = Math.min(width/745, height/461)
    const spacing = 252
    const progress = action ? poseProgress(action, frame) : 0
    const pose = action?.id ?? 'idle'
    let shift = 0
    if (action) {
      const from = i > 0 && action.start < actions[i-1].end ? travel(actions[i-1],spacing) : 0
      const to = action.outcome === 'whiff' ? -40 : travel(action,spacing)
      const approach = ease(progress/.4)
      shift = (from + (to - from) * approach) * (1 - ease((progress-.68)/.32))
    }
    const x1 = -spacing/2 + shift
    const x2 = spacing/2 + (reaction ? 12*(1-ease((age-freeze)/15)) : 0)
    ctx.setTransform(ratio,0,0,ratio,0,0)
    ctx.clearRect(0,0,width,height)
    ctx.translate(width/2,height*.84)
    ctx.scale(scale,scale)
    shadow(ctx,x1,124)
    shadow(ctx,x2,124)
    drawFighter(ctx, {x:x2, facing:-1, time:time+.53, color:'#c43d22',
      pose:reaction ? (hit.guard ? 'block' : 'hit') : 'idle', progress:reaction})
    const fighter = drawFighter(ctx,{x:x1, pose, crouch, progress, time, color:'#222320'})
    if (action?.move.projectile && progress >= .32 && progress < .72) {
      const growth = Math.min(1, (progress-.32)/.08)
      const age = Math.max(0,frame-action.contact)
      const x = x1 + fighter.frontFist[0] + 30 + 9*Math.min(age,6)
      ctx.fillStyle = '#232420'
      ctx.beginPath()
      ctx.arc(x,-131,17*growth,0,2*Math.PI)
      ctx.fill()
    }
  }
}
