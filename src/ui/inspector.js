import { attackFrame, movingHurtboxes, pushbox } from '../engine/geometry.js'
import { stage } from '../engine/movement.js'
import { riseOffset, activeIndex } from '../engine/track.js'
import { withCrests } from '../engine/crests.js'
import { drawFighter } from '../motion/index.js'
import { outline } from './stage.js'
import { icon } from './icons.js'
import { language, t } from './i18n.js'
import { notation } from './notation.js'

const categories = {all:'All moves',play:'In practice',normal:'Normals',command:'Command normals',
  target:'Target combos',throw:'Throws',drive:'Drive',special:'Specials',super:'Super Arts',taunt:'Taunt',monoid:'Monoid'}
const columns = {startup:'Startup',active:'Active',recovery:'Recovery',hit:'Hit',block:'Block',damage:'Damage'}
const terms = {
  HKD:'强制击倒',KD:'击倒',Crumple:'崩溃倒地',total:'合计',land:'落地',notes:'见注释',each:'每次',
  Teleport:'瞬移','per projectile':'每个飞行道具',Start:'起始',Immediate:'即时',Minimum:'最低',
  Multiplier:'倍率',Perfect:'完美','Mid-Combo':'连段中',Combo:'连段',hits:'击',extra:'额外',special:'必杀技'
}
const termPattern = new RegExp(Object.keys(terms).join('|'),'g')
function format(key,v) {
  if (v==null) return '—'
  const value = (['hit','block'].includes(key) && v>0 ? '+' : '')+String(v)
  return language==='zh-CN' ? value.replace(termPattern,term=>terms[term]) : value
}

// A source row may describe a whole command sequence, a held variant or a
// different form. Only associate a preview with a supported action.
export function modelFor(data,row) {
  if (row.category==='target') {
    const [open,id] = row.id.split(' > ')
    const target = open+'~'+id.slice(1)
    const move = data.moves[open]?.targets?.[target]
    if (move) return {id,move:{...move,target}}
    return
  }
  const air = /^(214[LMH]P) \(air(?: ([12]) stock)?\)$/.exec(row.id)
  if (air) return {id:air[1],move:withCrests(data.moves[air[1]].air,Number(air[2]??0))}
  const variant = /^214HP \(([12]) stock\)$/.exec(row.id)
  if (variant) return {id:'214HP',move:withCrests(data.moves['214HP'],Number(variant[1]))}
  if (Object.hasOwn(data.moves,row.id)) return {id:row.id,move:data.moves[row.id]}
}

// Inspect a single action without contact or freeze. Air normals use the
// descending part of a neutral jump as a fixed example.
export function inspectFrame({id,move},tick,movement) {
  const duration = move.total ?? move.startup+move.active+5
  const root = {character:movement.character,x:0,y:0,facing:1,heading:0}
  if (move.riseFrames) root.x = riseOffset(id,move,tick).x
  if (move.airborne) {
    root.toLand = duration-tick+1
    if (move.hover) root.toLand = Math.min(25,(move.charge ? 38 : duration)-tick+1)
    const u = Math.max(0,root.toLand)/(movement.jumpAir+1)
    root.y = 4*u*(1-u)*movement.jumpHeight*stage.unit
  }
  const {actor,attacks} = attackFrame(root,id,move,tick)
  const phase = previewPhase(move,tick)
  return {actor,attacks,phase,duration,vulnerable:movingHurtboxes(actor,move,tick),body:pushbox(root.x,actor.y)}
}

function previewPhase(move,tick) {
  return move.charge ? 'charge' : tick<move.startup ? 'startup'
    : activeIndex(move,tick)>=0 ? 'active' : tick<move.startup+move.active ? 'startup' : 'recovery'
}

function paint(canvas,sample) {
  const {actor,body,attacks,vulnerable} = sample
  const ctx = canvas.getContext('2d')
  const {width,height} = canvas
  const moving = actor.move.riseFrames || actor.move.sunShot
  const scale = Math.min(width/(moving ? 650 : 490),height/(actor.move.airborne ? 565 : moving ? 465 : 342))
  const floor = height*.94
  ctx.clearRect(0,0,width,height)
  ctx.setTransform(scale,0,0,scale,width*(moving ? .26 : .36),floor)
  ctx.fillStyle='#d2d3cf'
  ctx.fillRect(-500,0,1400,2)
  drawFighter(ctx,{...actor,time:0,color:'#222320'})
  outline(ctx,body,'#717480')
  for (const b of vulnerable) outline(ctx,b,'#1676cc')
  for (const b of attacks) outline(ctx,b,'#d51e42')
  ctx.resetTransform()
}

export function inspectorMarkup(data) {
  const filter = Object.entries(categories).map(([key,label])=>'<option value="'+key+'">'+t(label)+'</option>').join('')
  return `<div class="inspector">
    <div class="catalog-tools">
      <input id="find-move" type="search" placeholder="${t('Search moves or inputs')}" aria-label="${t('Search moves or inputs')}">
      <select id="move-category" aria-label="${t('Move category')}">${filter}</select>
      <span id="matches"></span>
    </div>
    <div id="move-detail">
      <div id="model">
        <canvas width="640" height="364" id="move-preview"></canvas>
        <div class="lane" id="move-strip" aria-hidden="true"></div>
        <div class="transport">
          <button id="back-one" aria-label="${t('Previous frame')}">${icon('left')}</button>
          <button id="preview-play"></button>
          <button id="forward-one" aria-label="${t('Next frame')}">${icon('right')}</button>
          <input id="move-tick" type="range" min="1" aria-label="${t('Move frame')}">
          <output id="move-clock"></output>
          <select id="preview-speed" aria-label="${t('Playback speed')}">
            <option value="0.25">¼×</option><option value="0.5" selected>½×</option><option value="1">1×</option>
          </select>
        </div>
      </div>
      <div id="move-facts"></div>
    </div>
    <div class="scroll" id="move-rows"><table>
      <thead><tr><th>${t('Input')}</th><th>${t('Move')}</th>${Object.values(columns).map(label=>'<th>'+t(label)+'</th>').join('')}</tr></thead>
      <tbody></tbody>
    </table></div>
    <p class="source-line">${t('Ingrid')} · ${data.version} · <a href="https://fat.fullmeter.com/framedata/SF6/Ingrid" target="_blank" rel="noreferrer">FAT</a>
      · <a href="https://lowekeyflexin.github.io/sf6-moves/ingrid/" target="_blank" rel="noreferrer">${t('Clip gallery')} ↗</a></p>
  </div>`
}

function command(row) {
  const input = row.id.split(' (')[0]
  if (/^[1-9LMHPK >]+$/.test(input)) {
    return input.split(' > ').map(part=>notation(/^\d/.test(part) ? part : '5'+part)).join(' › ')
  }
  return input
}

const moreFields = {
  hitstun:['Hitstun','受击硬直'],blockstun:['Blockstun','防御硬直'],level:['Hit level','攻击属性'],
  scaling:['Scaling','伤害修正'],punish:['Punish counter','确反'],targetConfirm:['Target confirm','派生确认'],
  fullDamage:['Sequence damage','全段伤害'],fullStartup:['Sequence startup','全段启动'],fullActive:['Sequence active','全段持续'],
  chip:['Chip damage','削血伤害'],perfectParry:['Perfect parry','精准格挡'],
  driveHit:['Drive hit','斗气命中'],driveBlock:['Drive block','斗气被防'],
  driveDamageHit:['Drive drain on hit','命中削减斗气'],driveDamageBlock:['Drive drain on block','被防削减斗气'],
  driveGain:['Drive gain','斗气增加'],superGainHit:['Super gain on hit','命中增加超必杀量表'],
  superGainBlock:['Super gain on block','被防增加超必杀量表'],opponentGainHit:['Opponent gain on hit','对手受击量表增加'],
  opponentGainBlock:['Opponent gain on block','对手防御量表增加'],juggleLimit:['Juggle limit','浮空上限'],
  juggleIncrease:['Juggle increase','浮空增量'],juggleStart:['Juggle start','浮空初值'],
  sa2Hit:['SA2 hit','SA2 命中'],sa2Block:['SA2 block','SA2 被防']
}
function moreFacts(row) {
  const fields = Object.entries(moreFields).filter(([key])=>row[key]!=null)
  if (!fields.length) return ''
  return '<details class="extra-data"><summary>'+t('Frame details')+'</summary><dl>'+
    fields.map(([key,labels])=>'<div><dt>'+labels[language==='zh-CN'?1:0]+'</dt><dd>'+format(key,row[key])+'</dd></div>').join('')+
    '</dl></details>'
}

function facts(row,model) {
  const cn = language==='zh-CN'
  const entries = {total:'Total',hitstop:'Hitstop',range:'Range',confirm:'Confirm',cancels:'Cancels',...columns}
  const fields = Object.entries(entries).map(([k,label])=>`<div><dt>${t(label)}</dt><dd>${format(k,row[k])}</dd></div>`)
  const badge = model ? t('In practice') : t('Data only')
  const tip = cn ? '蓝色为受击框，红色为攻击框，灰色为碰撞框。' : 'Blue hurtboxes · Red attacks · Gray body'
  return `<strong>${t(row.name)}</strong><div class="source-line">${row.id} · ${badge}</div>
    <dl>${fields.join('')}</dl>
    ${model ? `<div class="source-line">${t('Estimated boxes')} · ${tip}</div>` : ''}
    ${row.id==='214MP' ? `<p>${cn?'无纹章时，重太阳耀斑与中太阳耀斑相同。':'With zero crests, heavy Sun Flare matches medium.'}</p>` : ''}`
}

export function bindInspector(data) {
  const $ = id => document.getElementById(id)
  const rows = data.reference.map((row,i)=>({row,i,model:modelFor(data,row)}))
  const table = $('move-rows').querySelector('tbody')
  const seek = $('move-tick')
  let current, timer
  function playing(on) {
    clearInterval(timer)
    timer = null
    $('preview-play').innerHTML = icon(on?'pause':'play')
    $('preview-play').setAttribute('aria-label',t(on?'Pause':'Play'))
    if (on) timer = setInterval(()=>draw(Number(seek.value)%Number(seek.max)+1),1000/(60*Number($('preview-speed').value)))
  }
  function draw(n) {
    const sample = inspectFrame(current.model,n,data.movement)
    seek.max = sample.duration
    seek.value = n
    $('move-clock').textContent = n+'/'+sample.duration
    $('move-clock').title = t(sample.phase)
    $('move-clock').className = sample.phase
    $('move-strip').style.setProperty('--at',100*(n-.5)/sample.duration+'%')
    paint($('move-preview'),sample)
  }
  function choose(entry) {
    playing(false)
    current = entry
    $('move-detail').hidden = !entry
    $('move-rows').hidden = !entry
    if (!entry) return
    for (const b of table.querySelectorAll('button')) b.setAttribute('aria-pressed',Number(b.dataset.row)===entry.i)
    $('model').hidden = !entry.model
    $('move-facts').innerHTML = facts(entry.row,entry.model)+moreFacts(entry.row)
    if (entry.model) {
      const {move} = entry.model
      draw(move.charge ? 24 : move.startup)
      const duration = Number(seek.max)
      $('move-strip').innerHTML = Array.from({length:duration},(_,n)=>
        '<span class="'+previewPhase(move,n+1)+'"></span>').join('')
    }
  }
  function filter() {
    const query = $('find-move').value.trim().toLowerCase().replaceAll(' ','')
    const mode = $('move-category').value
    const visible = rows.filter(({row,model}) => {
      const terms = [row.id,row.name,t(row.name),row.id.replace(/^8/,'9')]
      if (row.id==='214MP') terms.push('214HP')
      return (mode==='all' || (mode==='play' ? model : mode===row.category)) &&
        terms.some(term=>term.toLowerCase().replaceAll(' ','').includes(query))
    })
    $('matches').textContent = visible.length ? visible.length+' / '+rows.length : t('No matching moves')
    table.innerHTML = visible.map(({row,i,model})=>`<tr>
      <td><div class="move-cmd">${command(row)}</div></td>
      <td><button data-row="${i}">${model ? icon('play') : ''}${t(row.name)}</button></td>
      ${Object.keys(columns).map(key=>'<td>'+format(key,row[key])+'</td>').join('')}</tr>`).join('')
    $('move-rows').scrollTop = 0
    choose(visible[0])
  }
  table.onclick = e => {
    const button = e.target.closest('tr')?.querySelector('button')
    if (button) choose(rows[button.dataset.row])
  }
  $('move-category').onchange = filter
  $('find-move').oninput = filter
  seek.oninput = () => { playing(false); draw(Number(seek.value)) }
  $('preview-speed').onchange = () => { if (timer) playing(true) }
  $('preview-play').onclick = () => playing(!timer)
  $('back-one').onclick = () => { playing(false); draw(Math.max(1,Number(seek.value)-1)) }
  $('forward-one').onclick = () => { playing(false); draw(Math.min(Number(seek.max),Number(seek.value)+1)) }
  filter()
  return () => clearInterval(timer)
}
