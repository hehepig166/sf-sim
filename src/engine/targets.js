// Ryu target follow-ups replace the ordinary kick. Timing here is inferred
// from the target confirm data, independently of the special-cancel window.
export function targetFor(prev,id,moves,policy) {
  if (!prev || prev.rush || prev.outcome === 'whiff' || !id.startsWith('5')) return
  const key = (prev.target ?? prev.id)+'~'+id.slice(1)
  const target = moves[key.split('~')[0]]?.targets?.[key]
  if (!target) return
  const {confirm,...move} = target
  const close = prev.contact+confirm-1
  return {key,move,window:{kind:'target',open:Math.max(prev.start+1,prev.contact-policy.cancelBuffer),ready:close,close}}
}
