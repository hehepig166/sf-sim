import { language, t } from './i18n.js'

// Original silhouettes. The accessible name and move label also carry the
// strength for players who cannot distinguish the blue, gold and red discs.
const art = {
  P: `<path d="M30 11 23 8 19 4Q18 3 15 3L8 5Q5 6 5 8L3 17Q3 19 5 20L12 25Q14 26 17 25L23 22 30 22Z"/>
      <path class="cut" d="m6 9 6 2m-7 2 6 2m-7 2 6 2m12-5-4-4-4 1-2 6q0 2 3 2l3-4m-5 7 4 1"/> `,
  K: `<path d="M20 4 17 12Q16 14 13 14L7 13Q4 13 3 16L2 19Q2 21 5 22L13 24 20 28Q24 30 25 26L25 21Q25 18 27 15L31 9Z"/>
      <path class="cut" d="m7 14-1 4m4-4-1 3m4-2-1 2m4 2 5 3m-1-8 2-4"/> `
}
const strength = {L:'Light',M:'Medium',H:'Heavy'}
const angle = {1:225,2:180,3:135,4:270,6:90,7:315,8:0,9:45}
export const directionName = {1:'down-back',2:'down',3:'down-forward',4:'back',6:'forward',7:'up-left',8:'up',9:'up-right'}
export function attackName(button) {
  if (button[0]==='A') return t(button[1]==='P'?'Any punch':'Any kick')
  return t(strength[button[0]] + (button[1] === 'P' ? ' punch' : ' kick'))
}

export function attackIcon(button) {
  const [weight,kind] = button
  const name = attackName(button)
  return `<svg class="attack ${weight}" role="img" aria-label="${name}" viewBox="0 0 40 40">
    <title>${name}</title><circle cx="20" cy="20" r="19" fill="var(--disc)" stroke="#272824" stroke-width="1.5"/>
    <g fill="#1d1e20" transform="translate(4 4) rotate(${kind === 'P' ? 10 : 23} 16 16)">${art[kind]}</g></svg>`
}

export function directionIcon(d, relative=false) {
  const name = directionName[d]
  const label = relative && language === 'zh-CN' && /back|forward/.test(name) ? t('relative '+name) : t(name)
  return `<svg class="motion" viewBox="0 0 24 24" role="img" aria-label="${label}">
    <path fill="currentColor" d="M12 1 23 12 19 16 15 12V23H9V12L5 16 1 12Z" transform="rotate(${angle[d]} 12 12)"/></svg>`
}
const plus = () => `<svg class="plus" role="img" aria-label="${t('plus')}" viewBox="0 0 16 16"><path d="M8 1v14M1 8h14" stroke="currentColor" stroke-width="3.2"/></svg>`

// Directions in sequence, plus signs only between simultaneous inputs.
export function notation(id) {
  const directions = [...(id.match(/^\d+/)?.[0] ?? '')].filter(d => d !== '5').map(d => directionIcon(d,true)).join('')
  const keys = id.endsWith('KKK') ? ['LK','MK','HK'] : id.match(/[LMH]?[PK]/g)
  const attacks = keys.map(key => attackIcon(key.length===1 ? 'A'+key : key))
  return '<span class="cmd">'+[directions,...attacks].filter(Boolean).join(plus())+'</span>'
}
