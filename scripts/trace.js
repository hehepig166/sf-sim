// Emit the same spatial decisions, contacts and timing as a live drill.
import { readFileSync } from 'node:fs'
import { inspect, lastImpact } from '../src/engine/contact.js'
import { actionTick } from '../src/engine/track.js'
import { attackFrame } from '../src/engine/geometry.js'
import { Session } from '../src/engine/session.js'
import { drills, policy } from '../src/drills.js'

const read = file => JSON.parse(readFileSync(new URL('../data/'+file+'.json',import.meta.url)))
const index = read('index')
const [number='1',version=index.current,option] = process.argv.slice(2)
if (!drills[number-1] || !index.versions.includes(version) || (option && option!=='--boxes')) {
  throw new Error('Use node scripts/trace.js <drill 1–'+drills.length+'> <published date> [--boxes]')
}
const data = read('ryu/'+version)
const s = new Session(data.moves,drills[number-1].route,policy,'hit',data.movement)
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
  const shape = a && option==='--boxes' ? attackFrame(s.position,a.id,a.move,tick) : null
  const boxes = shape ? {height:-shape.actor.y,attacks:shape.attacks} : undefined
  console.log(JSON.stringify({ version, drill:Number(number), ...row, tick, press, contact, transition, x,y,foe,facing,boxes }))
}
if (s.result?.kind !== 'success') throw new Error('Drill failed')
