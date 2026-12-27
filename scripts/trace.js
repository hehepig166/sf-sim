// Emit the same spatial decisions, contacts and timing as a live drill.
import { readFileSync } from 'node:fs'
import { inspect, lastImpact } from '../src/engine/contact.js'
import { actionTick } from '../src/engine/track.js'
import { attackFrame } from '../src/engine/geometry.js'
import { Session } from '../src/engine/session.js'
import { characterData, roster } from '../src/characters.js'

const read = file => JSON.parse(readFileSync(new URL('../data/'+file+'.json',import.meta.url)))
const index = read('index')
const [number='1',version=index.current,...flags] = process.argv.slice(2)
const character = flags.find(f=>f.startsWith('--character='))?.slice(12) ?? 'ryu'
const usage = 'Use node scripts/trace.js <drill> <published date> [--character=ryu|ingrid] [--boxes]'
if (!roster.includes(character) || !index.versions.includes(version) ||
    flags.some(f=>f!=='--boxes' && f!=='--character='+character)) throw new Error(usage)
const data = characterData(read(character+'/'+version))
const {drills,policy} = data
if (!drills[number-1]) throw new Error(usage)
const {route,crests=0} = drills[number-1]
const s = new Session(data.moves,route,{...policy,initialCrests:crests},'hit',data.movement)
const last = s.example.at(-1)
for (let frame=0; frame<=Math.max(last.end,last.defenderEnd); frame++) {
  if (frame) s.tick()
  const press = s.example.find(a => a.press === frame)?.id
  if (press) s.press(press)
  const row = inspect(s.actions,frame)
  const impact = lastImpact(s.actions,frame)
  const contact = impact?.event.frame === frame ? impact.action.id : undefined
  const transition = s.last.start === frame ? s.last.transition : undefined
  const {x,y,foe,facing} = s.position
  const a = row.move && s.actions.findLast(action => action.start <= frame)
  const tick = a ? actionTick(a,frame) : undefined
  const shape = a && flags.includes('--boxes') ? attackFrame(s.position,a.id,a.move,tick) : null
  const boxes = shape ? {height:-shape.actor.y,attacks:shape.attacks} : undefined
  console.log(JSON.stringify({ character, version, drill:Number(number), ...row, tick, press, contact, transition, x,y,foe,facing,boxes }))
}
if (s.result?.kind !== 'success') throw new Error('Drill failed')
