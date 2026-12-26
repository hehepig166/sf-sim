import { cancelWindow, nextWindow, preview, strike } from './timing.js'
import { supports } from './contact.js'

// The timeline records the press, execution and contact separately. A queued
// strike cannot receive a second command until it actually starts.
export class Session {
  constructor(moves, route, policy, opening = 'hit') {
    this.moves = moves
    this.route = route
    this.policy = policy
    this.opening = route.length ? 'hit' : opening
    this.example = preview(moves, route, policy)
    this.reset()
  }

  reset() {
    this.actions = []
    this.frame = 0
    this.demo = false
    this.replay = false
    this.result = null
    this.notice = ''
  }

  playDemo() {
    this.reset()
    this.actions = this.example
    this.demo = true
  }

  get last() { return this.actions.at(-1) }
  get expected() { return this.route[this.actions.length] }
  get window() {
    return this.expected && this.last
      ? nextWindow(this.last, this.moves, this.expected, this.policy) : null
  }

  tick() {
    if (!this.last || this.frame >= Math.max(this.last.end+30,this.last.defenderEnd)) return
    ++this.frame
    if (this.demo || this.result || !this.route.length) return
    if (!this.expected && this.frame >= this.last.contact) {
      this.result = { kind: 'success' }
    } else if (this.window && this.frame > this.window.close) {
      this.result = { kind: 'miss', id: this.expected }
    }
  }

  press(id) {
    this.notice = ''
    if (this.demo) this.reset()
    if (!this.route.length) return this.practice(id)
    if (this.result) {
      if (this.result.kind === 'miss' && id === this.expected && id !== this.route[0] &&
          this.frame < this.last.end + 30) {
        this.result = { kind: 'late', id, by: this.frame - this.window.close }
        return
      }
      if (this.result.kind === 'early' && id === this.expected && this.frame <= this.window.close) {
        this.result = null
      } else if (this.last && this.frame < this.last.end) return
      else this.reset()
    }
    if (!this.expected) return
    if (id !== this.expected) {
      this.result = { kind:'wrong', id, expected:this.expected }
      if (!this.last && this.moves[id]) this.actions.push(strike(this.moves,id,0))
      return
    }
    if (!this.last) {
      this.actions.push(strike(this.moves,id,0))
      return
    }
    const w = this.window
    if (this.frame < w.open) this.result = { kind:'early', id, by:w.open-this.frame }
    else if (this.frame > w.close) this.result = { kind:'late', id, by:this.frame-w.close }
    else this.actions.push(strike(this.moves,id,Math.max(w.ready,this.frame),this.frame))
  }

  practice(id) {
    const move = this.moves[id]
    if (!move) {
      this.notice = id+' is outside this move set'
      return
    }
    const prev = this.last
    if (prev && this.frame <= prev.start) return
    if (prev && this.frame < prev.end + Math.max(0, prev.advantage)) {
      const cancel = cancelWindow(prev,{ ...move, special:id.length>3 },this.policy)
      const canCancel = cancel && this.frame >= cancel.open && this.frame <= cancel.close
      const buffered = this.frame >= prev.end-this.policy.linkBuffer
      if (canCancel || buffered) {
        const start = Math.max(this.frame,canCancel ? cancel.ready : prev.end)
        const gap = start + move.startup - 1 - prev.defenderEnd
        if (prev.knockdown && gap < 0) {
          this.notice = 'Knockdown · Grounded hits only'
          return
        }
        const outcome = prev.guard || prev.outcome === 'whiff' ? prev.outcome
          : gap >= 0 ? 'block' : 'hit'
        if ((prev.guard || outcome === 'block') && gap >= 0) this.notice = 'Guarded · '+(gap+1)+'f gap'
        this.actions.push(strike(this.moves,id,start,this.frame,outcome))
        return
      }
      if (this.frame < prev.end) {
        this.notice = 'Still committed · '+(prev.end-this.frame)+'f to recover'
        return
      }
    }
    if (!supports(this.opening,id)) {
      this.notice = 'Choose normal hit for '+id
      return
    }
    this.reset()
    this.actions.push(strike(this.moves,id,0,0,this.opening))
  }
}
