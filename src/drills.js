// The drills, timing policy and source measurements can be revised independently.
export const drills = [
  {
    title: 'Low kick cancel',
    route: ['2MK', '236HP']
  },
  {
    title: 'Medium link',
    route: ['5MP', '2MP']
  },
  {
    title: 'Fireball finish',
    route: ['5MP', '2MP', '236HP']
  },
  {
    title: 'Spinning finish',
    route: ['5MP', '2MP', '214LK']
  },
  {
    title: 'Uppercut finish',
    route: ['5HP', '623HP']
  },
  {
    title: 'High double strike',
    route: ['5HP','5HK']
  },
  {
    title: 'Light chain',
    route: ['2LP','2LP','5LP','214LK']
  },
  {
    title: 'Uppercut link',
    route: ['5MP','2MP','623HP']
  }
]

export const policy = {
  // Recognize directional attacks before falling back to a neutral button.
  commandNormals: ['6MP','6HP','6HK','4HP','4HK'],
  linkBuffer: 4,
  cancelBuffer: 4,
  motionSpan: 12,
  buttonGrace: 9,
  uppercutGrace: 7,
  chainBuffer: 4,
  chainRecoveryCut: 4
}
