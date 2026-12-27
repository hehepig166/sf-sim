// Use Classic directions relative to the attacker. Opposing keys give neutral.
export function direction(left, down, right, up = false) {
  return (5+3*(Number(up)-Number(down))) + Number(right) - Number(left)
}

// Longest matches first. Walking into a quarter circle can produce an uppercut.
// A half circle after walking deliberately breaks that sequence.
const uppercuts = ['63236','6323','6236','3236','623','323','636','626']
export class CommandReader {
  constructor(policy) {
    this.policy = policy
    this.changes = []
    this.used = -1
  }

  set(dir, frame) {
    const prev = this.changes.at(-1)
    if (prev?.dir === dir) return
    if (prev) prev.last = Math.max(prev.frame,frame-1)
    this.changes.push({ dir, frame })
    if (this.changes.length > 16) this.changes.shift()
  }

  matches(pattern, frame, uppercut) {
    const steps = this.changes.filter(c => c.dir !== 5).slice(-pattern.length)
    if (steps.map(c => c.dir).join('') !== pattern) return false
    const { motionSpan, buttonGrace, uppercutGrace } = this.policy
    const end = steps.at(-1)
    if (end.frame <= this.used || frame-end.frame > (uppercut ? uppercutGrace : buttonGrace)) return false
    // Measure the first transition from the last held tick. Neutral gaps count.
    if (uppercut) return steps.slice(1).every((c,i) => c.frame-(i === 0 ? steps[i].last : steps[i].frame) <= uppercutGrace)
    return end.frame-steps[0].last <= motionSpan*(pattern.length>3 ? 2 : 1)
  }

  press(button, frame) {
    const dir = this.changes.at(-1)?.dir ?? 5
    const punch = button[1] === 'P'
    let motion
    if (this.policy.motions) {
      const match = this.policy.motions.find(m => m.endsWith(button[1]) && this.matches(m.slice(0,-1),frame,false))
      motion = match?.slice(0,-1)
    } else if (punch && uppercuts.some(pattern => this.matches(pattern,frame,true))) motion = '623'
    else if (this.matches(punch ? '236' : '214',frame,false)) motion = punch ? '236' : '214'
    if (!motion && this.policy.commandNormals.includes(String(dir)+button)) return String(dir)+button
    if (!motion) return (dir < 4 ? '2' : '5') + button
    this.used = frame
    if (motion==='236236') return motion+button[1]
    return motion==='22' ? '22K' : motion + button
  }
}
