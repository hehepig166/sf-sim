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
import { relative } from '../src/engine/movement.js'

export function checkRoute(data,route,facing=1) {
  const demo = new Session(data.moves,route,data.policy,'hit',data.movement)
  const live = new Session(data.moves,[],data.policy,'hit',data.movement)
  const reader = new CommandReader(data.policy), buttons = new Buttons()
  live.body.x *= facing
  live.body.foe *= facing
  live.body.facing = facing
  let clock = 0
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
    const keys = id.match(/[LMH]?[PK]/g).map((key,n)=>key.length===2 ? key : (n?'M':'L')+key)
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
    for (const {route} of data.drills) {
      try {
        const result=checkRoute(data,route)
        const reverse=checkRoute(data,route,-1)
        if (result.hits!==reverse.hits || result.damage!==reverse.damage) throw new Error('Facing mismatch')
        console.log(version,route.join(' → '),result.hits+' hits',result.damage)
      } catch (error) {
        console.error(version,error.message)
        process.exitCode = 1
      }
    }
  }
}
