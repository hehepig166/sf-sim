// A scalar applies to every hit. FAT uses '*' for successive hits and 'x'
// for repeats, including mixed forms such as "1x3*0".
const values = field => String(field ?? 0).split('*').flatMap(part=>{
  const [n,repeats=1] = part.split('x').map(value=>parseInt(value,10))
  return Array(repeats).fill(n)
})
const at = (list,i) => list?.[i] ?? list?.at(-1) ?? 0

export function juggleData(row) {
  return {limit:values(row.juggleLimit),start:values(row.juggleStart),gain:values(row.juggleIncrease)}
}

export function canJuggle(arc,move,index=0,enhanced=false) {
  if (!arc || move.grab || move.passive || move.charge) return false
  if (move.freeOnly && arc.count>0) return false
  return arc.count<=at(move.juggleData?.limit,index)+(enhanced ? 3 : 0)
}

// A grounded launch uses the last connecting window's start value.
// Hitting an already launched opponent increases the previous count.
export function launchArc(move,contacts,until,incoming) {
  const arc = move.arc ?? (incoming!=null ? move.bounce : null)
  if (!arc) return null
  const rules = move.juggleData
  const count = incoming==null ? at(rules?.start,contacts.at(-1).index)
    : contacts.reduce((n,c)=>n+at(rules?.gain,c.index),incoming)
  return {...arc,count,land:until-(arc.grounded ?? 32)}
}
