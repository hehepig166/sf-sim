import { direction } from '../engine/input.js'
import { language, t } from './i18n.js'
import { attackIcon, attackName, directionIcon, directionName } from './notation.js'

const keys = { KeyG:'LPLK', KeyW:8, ArrowUp:8, ShiftLeft:'DR', ShiftRight:'DR', KeyA:4, ArrowLeft:4, KeyS:2, ArrowDown:2, KeyD:6, ArrowRight:6,
  KeyU:'LP',KeyI:'MP',KeyO:'HP',KeyJ:'LK',KeyK:'MK',KeyL:'HK' }
const shortcuts = {KeyT:'HPHK',KeyY:'KKK'}
const pairs = {DR:['MP','MK'],LPLK:['LP','LK'],HPHK:['HP','HK'],KKK:['LK','MK','HK']}
const attack = id => typeof id === 'string'
const shortcut = id => Object.keys(keys).find(code => keys[code] === id)?.slice(-1) ?? ''

export function bindInputs({ hasSystemMoves, onDirection, onAttack, onState, onCommand, onBlur }) {
  const held = new Map()
  const buttons = new Map()
  const directions = document.getElementById('directions')
  const pad = document.querySelector('.padbody')
  let dir = 5

  function apply(stamp) {
    const all = [...held.values()]
    const has = (...ids) => ids.some(id => all.includes(id))
    const next = direction(has(4,1,7), has(2,1,3), has(6,3,9), has(7,8,9))
    if (dir !== next) {
      dir = next
      onDirection(dir,stamp)
    }
    onState(dir,[...new Set(all.filter(attack).flatMap(k => pairs[k] ?? [k]))],stamp)
    for (const [id, el] of buttons) el.classList.toggle('pressed', has(id) || dir === id)
  }
  function press(source, id, stamp) {
    if (held.get(source) === id) return
    held.set(source, id)
    apply(stamp)
    if (attack(id)) onAttack(id,stamp)
  }
  function release(source,stamp) {
    if (held.delete(source)) apply(stamp)
  }
  function clear() {
    held.clear()
    apply()
  }

  for (const [id,name] of [['DR','rush'],['LPLK','throw']]) {
    const button = document.getElementById(name)
    buttons.set(id,button)
    button.onpointerdown = e => {
      button.setPointerCapture(e.pointerId)
      press(e.pointerId,id,e.timeStamp)
    }
    button.onlostpointercapture = e => release(e.pointerId,e.timeStamp)
    button.onclick = e => { if (!e.detail) { press('assist',id); release('assist') } }
  }
  for (const id of [7,8,9,4,6,1,2,3,'LP','MP','HP','LK','MK','HK']) {
    const button = document.createElement('button')
    buttons.set(id,button)
    const parent = attack(id) ? document.getElementById('attacks') : directions
    parent.append(button)
    button.addEventListener('pointerdown', e => {
      e.preventDefault()
      button.setPointerCapture(e.pointerId)
      press(e.pointerId, id,e.timeStamp)
    })
    button.addEventListener('lostpointercapture', e => release(e.pointerId,e.timeStamp))
    button.addEventListener('click', e => {
      if (e.detail !== 0) return
      press('assist', id)
      release('assist')
    })
  }

  function refreshLabels() {
    for (const [id,button] of buttons) {
      if (id === 'DR') continue
      if (id === 'LPLK') {
        button.title = t('Throw')+' (G)'
        button.setAttribute('aria-label',t('Throw'))
        button.innerHTML = attackIcon('LP')+attackIcon('LK')
        continue
      }
      const direction = directionName[id]
      const label = language === 'en'
        ? attack(id) ? id : direction[0].toUpperCase()+direction.slice(1)
        : attack(id) ? attackName(id) : t(direction)
      const key = shortcut(id)
      button.setAttribute('aria-label', label)
      button.title = label + (key ? ' ('+key+')' : '')
      button.innerHTML = '<small>'+key+'</small>'+(attack(id) ? attackIcon(id) : directionIcon(id))
    }
  }
  refreshLabels()

  // Maintain pointer capture through the gaps between direction keys.
  pad.addEventListener('pointermove', e => {
    if (!held.has(e.pointerId) || attack(held.get(e.pointerId))) return
    const rect = directions.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width
    const y = (e.clientY - rect.top) / rect.height
    const dir = direction(x < .34, y > .62, x > .66, y < .32)
    press(e.pointerId, dir,e.timeStamp)
  })
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return
    if (e.target.closest('select, input') && !keys[e.code]?.toString().match(/[PK]/)) return
    if (e.code === 'Space' && e.target.matches('button:focus-visible')) return
    const id = keys[e.code] ?? (hasSystemMoves() && shortcuts[e.code])
    if (!id && !['Space','Period','KeyR','KeyH','KeyF','KeyP','KeyB'].includes(e.code)) return
    e.preventDefault()
    if (e.repeat) return
    if (id) press(e.code, id,e.timeStamp)
    else onCommand(e.code)
  })
  window.addEventListener('keyup', e => release(e.code,e.timeStamp))
  window.addEventListener('blur', () => { clear(); onBlur() })
  const mapped = ['LK','MK','LP','MP','DR','HP',null,'HK']
  let resetHeld = false
  function poll() {
    const pad = Array.from(navigator.getGamepads?.() ?? []).find(p => p?.mapping === 'standard')
    if (!pad && ![...held.keys()].some(k => String(k).startsWith('pad'))) return
    const down = i => !!pad?.buttons[i]?.pressed
    const x = pad?.axes[0] ?? 0, y = pad?.axes[1] ?? 0
    const value = direction(down(14)||x<-.45, down(13)||y>.45, down(15)||x>.45,down(12)||y<-.45)
    if (value !== 5) press('pad-dir',value)
    else release('pad-dir')
    mapped.forEach((id,i) => {
      if (!id) return
      if (down(i)) press('pad-'+i,id)
      else release('pad-'+i)
    })
    if (down(6) && hasSystemMoves()) press('pad-6','HPHK')
    else release('pad-6')
    if (down(8) && !resetHeld) onCommand('KeyR')
    resetHeld = down(8)
  }
  return { clear, poll, refreshLabels }
}
