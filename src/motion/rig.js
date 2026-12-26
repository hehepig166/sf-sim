const mix = (a, b, t) => a + (b - a) * t
export const ease = t => t * t * (3 - 2 * t)

// The targets are hip, horizontal lean, fists, ankles and shoulder rotation.
// An optional final ankle coordinate tilts the foot in radians.
export function target(hip, lean, frontFist, rearFist, frontAnkle, rearAnkle, turn = 16) {
  return { hip, lean, frontFist, rearFist, frontAnkle, rearAnkle, turn }
}

export function interpolate(a, b, t) {
  const state = {}
  for (const key in a) {
    if (Array.isArray(a[key])) {
      state[key] = [mix(a[key][0], b[key][0], t), mix(a[key][1], b[key][1], t)]
      if (a[key].length > 2 || b[key].length > 2) {
        state[key].push(mix(a[key][2] ?? 0, b[key][2] ?? 0, t))
      }
    } else {
      state[key] = mix(a[key], b[key], t)
    }
  }
  return state
}

export function sequence(t, stops) {
  for (let i = 1; i < stops.length; i++) {
    const [at, current] = stops[i]
    if (t > at) continue
    const [prev, last] = stops[i-1]
    return interpolate(last, current, ease((t - prev) / (at - prev)))
  }
  return stops.at(-1)[1]
}
