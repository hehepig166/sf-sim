// The drills, timing policy and source measurements can be revised independently.
export const drills = [
  {
    title: 'Fireball finish',
    hint: 'Link the two punches, then roll forward from crouch to cancel into a heavy fireball.',
    route: ['5MP', '2MP', '236HP']
  },
  {
    title: 'Medium link',
    hint: 'Wait for the standing punch to recover. Hold down and tap medium punch again.',
    route: ['5MP', '2MP']
  },
  {
    title: 'Low kick cancel',
    hint: 'Start low. As the kick connects, roll from down to forward and press heavy punch.',
    route: ['2MK', '236HP']
  },
  {
    title: 'Spinning finish',
    hint: 'Link the two punches, then roll from down to back and press light kick.',
    route: ['5MP', '2MP', '214LK']
  },
  {
    title: 'Uppercut finish',
    hint: 'After the heavy punch, tap forward, down, then down-forward and heavy punch.',
    route: ['5HP', '623HP']
  }
]

export const policy = {
  // Excluded command normals must never score as neutral attacks.
  commandNormals: ['6MP','6HP','6HK','4HP','4HK'],
  linkBuffer: 4,
  cancelBuffer: 4,
  motionSpan: 12,
  buttonGrace: 9,
  uppercutGrace: 7,
  chainBuffer: 4,
  chainRecoveryCut: 4
}
