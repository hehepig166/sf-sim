import { drills, policy } from './drills.js'
import { ingridActions } from './engine/ingrid-actions.js'
import { sunFlareMoves } from './engine/crests.js'

const ingridDrills = [
  {title:'Low kick into Sun Rise',route:['2MK','236MK']},
  {title:'Light kick link',route:['2MP','5LK','236LK']},
  {title:'Three jabs into Sun Rise',route:['5LP','5LP','5LP','236MK']},
  {title:'Light chain into a link',route:['5LP','5LP','5LK','236MK']},
  {title:'Sun Flare cancel',route:['2MP','214MP']},
  {title:'Pretty Heel Kick',route:['5MP','5MK']},
  {title:'Glowing Touch',route:['4MK','5HP']},
  {title:'Luminous Uppercut',route:['4HP','5HP']}
]

export const roster = ['ryu','ingrid']

// Apply character-specific practice rules without editing the source snapshot.
export function characterData(source) {
  const character = source.character.toLowerCase()
  const base = {...source, movement:{...source.movement,character}}
  if (character==='ryu') return {...base,drills,policy}
  if (character!=='ingrid') throw new Error('Unknown character')
  return {
    ...base,drills:ingridDrills,
    policy:{...policy,commandNormals:['6MP','6HP','4MK','4HP'], motions:['236P','236K','214P','22K']},
    moves:{...source.moves,...sunFlareMoves(source.reference),...ingridActions(source.reference),
      '236LP':{...source.moves['236LP'],sunShot:true},
      '236MP':{...source.moves['236MP'],sunShot:true},
      '236HP':{...source.moves['236HP'],sunShot:true},
      '2MK':{...source.moves['2MK'],cancelWait:2}}
  }
}
