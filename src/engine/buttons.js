// Resolve simultaneous buttons without making a single attack wait for its
// partner. During the first two ticks no ordinary attack has made contact.
export const chordTicks = 2
const back = dir => dir===4 || dir===1

function combined(keys,dir,reader,tick,firstDir) {
  const both = strength => keys.includes(strength+'P') && keys.includes(strength+'K')
  if (both('L')) return back(dir) || back(firstDir) ? '4LPLK' : 'LPLK'
  if (both('H')) return 'HPHK'
  if (both('M')) return 'MPMK'
  if (keys.filter(k=>k.endsWith('K')).length===3 && [2,4,6].includes(dir)) return dir+'KKK'
  if (reader.matches('236',tick,false)) {
    if (keys.every(k=>k.endsWith('K')) && !reader.matches('236236',tick,false)) return '236KK'
    if (keys.every(k=>k.endsWith('P')) && !reader.matches('236236',tick,false)) return '236PP'
  }
  if (keys.filter(k=>k.endsWith('K')).length===2 && reader.matches('22',tick,false)) return '22KK'
  if (keys.filter(k=>k.endsWith('P')).length>1 && reader.matches('214',tick,false)) return '214PP'
}

// Actions are immutable once scheduled except for charge, parry and rush
// extensions. Preserve the previous action and the path up to this tick.
function checkpoint(s) {
  const actions = s.actions.slice()
  if (s.last) actions[actions.length-1] = {...s.last,events:s.last.events.map(e=>({...e}))}
  return {...s,body:s.body?.copy(),actions,path:s.path.slice()}
}

export class Buttons {
  update(down) {
    this.down = down
    if (this.shot && !this.shot.holdButtons.every(key=>down.includes(key))) {
      this.shot.held = false
      this.shot = null
    }
    if (this.first?.keys.some(key=>!down.includes(key))) this.first = null
  }

  press(s,reader,button,tick) {
    const dir = reader.changes.at(-1)?.dir ?? 5
    const ingrid = !!s.moves.HPHK
    const attack = (id,strength) => {
      const window = id==='MPMK' && s.specialWindow
      const cancel = window && s.frame>=window.open && s.frame<=window.close
      if (id==='DR' || (id==='MPMK' && (!ingrid || cancel))) {
        if (![5,6].includes(dir)) s.notice = {kind:'release'}
        else s.press('DR')
      } else {
        const shot = s.moves[id]?.sunShot
        s.press(id,shot || id==='214LP'||id==='MPMK'||id==='236236K',strength)
        if (shot && s.last?.holdButtons) this.shot = s.last
      }
    }
    if (button==='DR') {
      this.first = null
      return attack(button)
    }
    const throwInput = s.moves.LPLK && ['LP','LK','LPLK'].includes(button)
    if (!ingrid && !throwInput) {
      if ((button==='MP' && this.down.includes('MK')) || (button==='MK' && this.down.includes('MP'))) return attack('DR')
      this.first = null
      return attack(reader.press(button,tick))
    }
    if (button==='LPLK' || button==='HPHK' || button==='KKK') {
      this.first = null
      if (button==='KKK' && ![2,4,6].includes(dir)) {
        s.notice = {kind:'vanishDirection'}
        return
      }
      return attack(button==='KKK' ? dir+button : button==='LPLK' && back(dir) ? '4LPLK' : button)
    }
    const prior = this.first
    if (prior && prior.reader===reader && tick-prior.tick<=chordTicks && !prior.keys.includes(button)) {
      const keys = prior.keys.concat(button)
      const used = reader.used
      reader.used = prior.used
      const chord = combined(keys,dir,reader,tick,prior.dir)
      if (chord) {
        // An OD kick pair can still turn into KKK before the chord closes.
        const pending = chord==='236KK' || chord==='22KK'
        if (pending) prior.keys = keys
        else this.first = null
        const currentDir = s.body?.dir
        Object.assign(s,pending ? checkpoint(prior.state) : prior.state)
        if (['214PP','236PP','236KK','22KK'].includes(chord) || chord.endsWith('KKK')) reader.used = tick
        const strength = keys.includes('LP') ? (keys.includes('MP') ? 'L' : 'M') : 'H'
        attack(chord,strength)
        for (let t=prior.tick;t<tick;t++) s.tick()
        if (currentDir!=null && currentDir!==s.body.dir) s.direction(currentDir)
        return
      }
      reader.used = used
      // Two kicks may still become a three-button command this tick.
      if (keys.every(k=>k.endsWith('K'))) {
        prior.keys = keys
        return
      }
    }
    this.first = {keys:[button],reader,tick,dir,used:reader.used,state:checkpoint(s)}
    attack(reader.press(button,tick))
  }
}
