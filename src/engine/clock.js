export const FPS = 60

// Consume complete simulation ticks, retaining the sub-frame remainder.
// A 144 Hz display and a 30 Hz display should grade the same timed presses.
export class FrameClock {
  constructor() {
    this.last = 0
    this.fraction = 0
  }

  sample(now, speed = 1) {
    if (now <= this.last) return 0
    this.fraction += (now - this.last) * FPS * speed / 1000
    this.last = now
    const whole = Math.floor(this.fraction + 1e-9)
    this.fraction -= whole
    return whole
  }
}
