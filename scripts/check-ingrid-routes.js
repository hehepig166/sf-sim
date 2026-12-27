// Replay community drills through direction changes, button edges and the
// free-practice session. The demo supplies press times only, never move IDs
// to the session. Use two different attack buttons for each OD input.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { characterData } from '../src/characters.js'
import { Buttons } from '../src/engine/buttons.js'
import { CommandReader } from '../src/engine/input.js'
import { Session } from '../src/engine/session.js'
import { totals } from '../src/engine/contact.js'
import { relative, stage } from '../src/engine/movement.js'

export function checkRoute(data,route,facing=1,gap=stage.spawn) {
  const demo = new Session(data.moves,route,data.policy,'hit',data.movement)
  const live = new Session(data.moves,[],data.policy,'hit',data.movement)
  const reader = new CommandReader(data.policy), buttons = new Buttons()
  live.body.x = -gap*facing/2
  live.body.foe = gap*facing/2
  live.body.facing = facing
  // Enter an opening motion in neutral before the first attack starts frame 0.
  let clock = -2*(route[0].match(/^\d+/)[0].length-1)
  const wait = frame => {
    if (frame<clock) throw new Error('Overlapping commands')
    while (clock<frame) { live.tick(); clock++ }
  }
  const direction = d => {
    const physical = relative(d,facing)
    live.direction(physical)
    reader.set(relative(physical,live.body.facing),clock)
  }
  for (const [i,{id,press}] of demo.example.entries()) {
    const path = [...id.match(/^\d+/)[0]].map(Number)
    path.forEach((d,n)=>{
      wait(press-(path.length-n-1)*2)
      direction(d)
    })
    const keys = id.match(/[LMH]?[PK]/g).map((key,n)=>key.length===2 ? key : 'LMH'[n]+key)
    keys.forEach((key,n)=>{
      buttons.update(keys.slice(0,n+1))
      buttons.press(live,reader,key,clock)
    })
    buttons.update([])
    direction(5)
    const a = live.actions[i]
    if (a?.id!==id || a.outcome!=='hit') {
      throw new Error(route.join(' ')+' at F'+press+' expected '+id+', got '+[a?.id,a?.outcome,live.notice?.kind].filter(Boolean).join(' '))
    }
  }
  wait(live.finish)
  return totals(live.actions,live.frame)
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const read = file => JSON.parse(readFileSync(new URL('../data/'+file,import.meta.url)))
  for (const version of read('index.json').versions) {
    const data=characterData(read('ingrid/'+version+'.json'))
    const ranged = [
      {route:['214HP','6KKK'],crests:2},
      {route:['214PP','2KKK','236MK'],crests:2}
    ]
    for (const {route,crests} of [...data.drills,...ranged]) {
      try {
        const setup=crests ? {...data,policy:{...data.policy,initialCrests:crests}} : data
        const gap=crests ? 2*stage.edge : stage.spawn
        const result=checkRoute(setup,route,1,gap)
        const reverse=checkRoute(setup,route,-1,gap)
        if (result.hits!==reverse.hits || result.damage!==reverse.damage) throw new Error('Facing mismatch')
        console.log(version,route.join(' → '),result.hits+' hits',result.damage)
      } catch (error) {
        console.error(version,error.message)
        process.exitCode = 1
      }
    }
  }
}
