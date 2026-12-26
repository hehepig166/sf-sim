// Reproduce a built-in drill as JSON lines, one row per simulation tick.
// Compare the event rows with input history and the two in-game frame meters.
import { readFileSync } from 'node:fs'
import { inspect } from '../src/engine/contact.js'
import { Session } from '../src/engine/session.js'
import { drills, policy } from '../src/drills.js'

const read = file => JSON.parse(readFileSync(new URL('../data/'+file+'.json',import.meta.url)))
const index = read('index')
const [number='1',version=index.current] = process.argv.slice(2)
if (!drills[number-1] || !index.versions.includes(version)) {
  throw new Error('Use node scripts/trace.js <drill 1–'+drills.length+'> <published date>')
}
const data = read('ryu/'+version)
const s = new Session(data.moves,drills[number-1].route,policy)
const last = s.example.at(-1)
for (let frame=0; frame<=Math.max(last.end,last.defenderEnd); frame++) {
  if (frame) s.tick()
  const press = s.example.find(a => a.press === frame)?.id
  if (press) s.press(press)
  const row = inspect(s.actions,frame)
  const contact = s.actions.find(a => a.contact === frame)?.id
  console.log(JSON.stringify({ version, drill:Number(number), ...row, press, contact }))
}
if (s.result?.kind !== 'success') throw new Error('Drill failed')
