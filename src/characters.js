import { drills, policy } from './drills.js'
import { ingridActions } from './engine/ingrid-actions.js'
import { extendIngrid } from './engine/ingrid-specials.js'
import { sunFlareMoves } from './engine/crests.js'

const ingridDrills = [
  {title:'Low kick into Sun Rise',route:['2MK','236MK']},
  {title:'Light kick link',route:['2MP','5LK','236LK']},
  {title:'Three jabs into Sun Rise',route:['5LP','5LP','5LP','236MK']},
  {title:'Light chain into a link',route:['5LP','5LP','5LK','236MK']},
  {title:'Sun Flare cancel',route:['2MP','214MP']},
  {title:'Pretty Heel Kick',route:['5MP','5MK']},
  {title:'Glowing Touch',route:['4MK','5HP']},
  {title:'Luminous Uppercut',route:['4HP','5HP']},
  {title:'Crouching punch into Sun Rise',route:['2MP','236MK']},
  {title:'Standing kick into Sun Flare',route:['5MK','214MP']},
  {title:'Heavy punch into Sun Flare',route:['2HP','214MP']},
  {title:'Crouching jab chain',route:['2LP','2LP','2LP','236MK']},
  {title:'Low light starter',route:['2LK','5LP','5LK','236MK']},
  {title:'Heavy kick link',route:['5HK','5LP','5LK','236MK']},
  {title:'Heel Kick into Sun Rise',route:['5MP','5MK','236MK']},
  {title:'Medium punch link',route:['2MP','5MP','5MK','236MK']},
  {title:'Heel Kick into Sun Flare',route:['5MP','5MK','214MP']},
  {title:'Uppercut into Sun Rise',route:['4HP','5HP','236MK']},
  {title:'OD Sun Rise finish',route:['5MK','236KK']},
  {title:'OD Sun Shot finish',route:['5MP','5MK','236PP']},
  {title:'Sun Flare into Cosmic Ray',route:['5MP','5MK','214MP','236236P']},
  {title:'OD Sun Shot into Cosmic Ray',route:['2HP','236PP','236236P']},
  {title:'OD Sun Rise into Cosmic Ray',route:['5MK','236KK','236236P']},
  {title:'Heel Kick into Shining Sun',route:['5MP','5MK','236236K']}
]

export const roster = ['ryu','ingrid']

// Apply character-specific practice rules without editing the source snapshot.
export function characterData(source) {
  const character = source.character.toLowerCase()
  const base = {...source, movement:{...source.movement,character}}
  if (character==='ryu') return {...base,drills,policy}
  if (character!=='ingrid') throw new Error('Unknown character')
  return {
    ...base,drills:[
      ...ingridDrills,
      ...(source.moves['2MK'].hit>=2 ? [{title:'Low kick into Sun Flare',route:['2MK','214MP']}] : []),
      {id:'beam-forward',title:'Heavy beam into forward teleport',crests:2,route:['214HP','6KKK']},
      {id:'beam-down',title:'OD beam into hip drop',crests:2,route:['214PP','2KKK','236MK']}
    ],
    policy:{...policy,commandNormals:['6MP','6HP','4MK','4HP'], motions:['236236P','236236K','236P','236K','214P','22K']},
    moves:extendIngrid({...source.moves,...sunFlareMoves(source.reference),...ingridActions(source.reference),
      '236LP':{...source.moves['236LP'],sunShot:true},
      '236MP':{...source.moves['236MP'],sunShot:true},
      '236HP':{...source.moves['236HP'],sunShot:true},
      '2MK':{...source.moves['2MK'],cancelWait:2}},source.reference,source.version)
  }
}
