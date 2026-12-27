import { FrameClock } from '../engine/clock.js'
import { vanishShift } from '../engine/ingrid-actions.js'
import { attackFrame, movingHurtboxes, pushbox } from '../engine/geometry.js'
import { stage } from '../engine/movement.js'
import { shotLifetime } from '../engine/sun-shot.js'
import { riseOffset, activeIndex } from '../engine/track.js'
import { withCrests } from '../engine/crests.js'
import { drawFighter, samplePose } from '../motion/index.js'
import { drawBeam, drawShot, outline, grabbedDummy, defenseColor } from './stage.js'
import { icon } from './icons.js'
import { language, moveLabel, t } from './i18n.js'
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
  const air = /^(214[LMHP]P) \(air(?: ([12]) stock)?\)$/.exec(row.id)
  if (air) return {id:air[1],move:withCrests(data.moves[air[1]].air,Number(air[2]??0))}
  const variant = /^(214[HP]P) \(([12]) stock\)$/.exec(row.id)
  if (variant) return {id:variant[1],move:withCrests(data.moves[variant[1]],Number(variant[2]))}
  if (Object.hasOwn(data.moves,row.id)) return {id:row.id,move:data.moves[row.id]}
}

// Inspect a single action without contact or freeze. Air normals use the
// descending part of a neutral jump as a fixed example.
export function inspectFrame({id,move},tick,movement) {
  const root = {character:movement.character,x:0,y:0,facing:1,heading:0}
  const duration = move.sunShot ? move.startup+shotLifetime(root,id,move)-1
    : move.throwConnected ? move.startup+move.throwDuration : move.total ?? move.startup+move.active+5
  // Use a stationary target for both attacking teleports.
  const targetGap = 380
  if (move.vanish && tick>move.invulnerable[1]) root.x = vanishShift(move,targetGap)
  if (move.riseFrames || move.groundRush) root.x = riseOffset(id,move,tick).x
  if (move.airborne) {
    root.toLand = duration-tick+1
    // Example cast on neutral jump frame 17. Hold the starting height
    // during the same stall used by the live movement clock.
    if (move.beam) {
      const remaining = movement.jumpPrep+movement.jumpAir-(17-1)
      root.toLand = remaining-Math.max(0,tick-1-move.hover)
    } else if (move.hover) root.toLand = Math.min(25,38-tick+1)
    const u = Math.max(0,root.toLand)/(movement.jumpAir+1)
    root.y = 4*u*(1-u)*movement.jumpHeight*stage.unit
  }
  const {actor,attacks} = attackFrame(root,id,move,tick)
  if (id==='2HP') actor.whiff = true
  // The isolated preview has no opposing body to constrain the advancing foot.
  const center = move.impact ? actor.x+samplePose(actor).hip[0] : root.x
  const phase = previewPhase(move,tick)
  const dummy = move.vanish && !move.passive ? {x:targetGap,y:0,facing:-1,pose:'idle'}
    : move.throwConnected
    ? tick>=move.startup ? grabbedDummy({move,contact:move.startup,grabRoot:{...root,foe:stage.spawn}},tick)
      : {x:stage.spawn,y:0,facing:-1,pose:'idle'}
    : null
  return {actor,dummy,attacks,phase,duration,vulnerable:movingHurtboxes(actor,move,tick),body:pushbox(center,actor.y)}
}

function previewPhase(move,tick) {
  if (move.sunShot) {
    const recover = move.heldShot ? move.recovery : move.whiffRecovery ?? move.recovery
    if (tick>move.startup+recover) return 'ready'
  }
  if (move.veil && tick>=move.veil[0] && tick<=move.veil[1]) return 'parry'
  if (move.throwConnected && tick>move.startup) return 'throwing'
  if (move.passive && tick>=move.startup && tick<move.startup+move.active) return move.parry ? 'parry' : 'evade'
  return move.charge ? 'charge' : tick<move.startup ? 'startup'
    : activeIndex(move,tick)>=0 ? 'active' : tick<move.startup+move.active ? 'startup' : 'recovery'
}

function paint(canvas,sample) {
  const {actor,body,attacks,vulnerable} = sample
  const ctx = canvas.getContext('2d')
  const {width,height} = canvas
  const moving = sample.dummy || actor.move.riseFrames || actor.move.groundRush || actor.move.sunShot || actor.move.vanish || actor.move.impact
  // Fit the entire longest grounded cast at one scale across all strengths.
  const beamWidth = actor.move.airborne ? 730 : 1240
  const scale = Math.min(width/(actor.move.sunShot ? 1180 : actor.move.beam ? beamWidth : moving ? 650 : 490),height/(actor.move.airborne ? 565 : moving ? 465 : 342))
  const floor = height*.94
  ctx.clearRect(0,0,width,height)
  const origin = actor.move.sunShot ? .16 : actor.move.beam ? (actor.move.airborne ? .20 : .13) : actor.move.passive && actor.move.vanish ? .68 : actor.move.vanish ? .20
    : sample.dummy && actor.move.backThrow ? .60 : moving ? .26 : .36
  ctx.setTransform(scale,0,0,scale,width*origin,floor)
  ctx.fillStyle='#d2d3cf'
  ctx.fillRect(-500,0,1700,2)
  drawBeam(ctx,attacks)
  if (sample.dummy) drawFighter(ctx,{...sample.dummy,color:'#c43d22'})
  drawFighter(ctx,{...actor,time:0,color:'#222320'})
  if (actor.move.sunShot && attacks.length) drawShot(ctx,attacks[0],actor.move)
  if (!actor.hidden) outline(ctx,body,'#717480')
  for (const b of vulnerable) outline(ctx,b,defenseColor(actor))
  for (const b of attacks) outline(ctx,b,b.grab ? '#8a48bc' : '#d51e42')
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
  if (model?.move.grab) {
    entries.total = cn ? '挥空总帧' : 'Whiff total'
    entries.recovery = cn ? '挥空收招' : 'Whiff rec.'
  }
  const shot = model?.move.sunShot && model.move
  if (shot) {
    const high = (shot.shotId ?? row.id)==='236HP'
    const extra = high && !shot.heldShot
    row = {...row,startup:shot.startup,total:extra ? shot.total+' ('+(shot.total+2)+')' : shot.total,
      active:extra ? 59 : null,recovery:extra ? shot.recovery+' ('+shot.whiffRecovery+')' : shot.recovery,
      hit:shot.knockdown ? 'KD +'+shot.knockdown : shot.hit,block:shot.block}
  }
  const beam = model?.move.beam
  if (beam) {
    const length = beam.full ? (cn ? '全屏' : 'Full screen')
      : beam.tier===1 ? (cn ? '短' : 'Short') : (cn ? '中' : 'Extended')
    const range = beam.angle ? (cn ? '向下约' : 'Down ~')+beam.angle+'°' : length
    row = {...row,range}
  }
  const fields = Object.entries(entries).map(([k,label])=>`<div><dt>${t(label)}</dt><dd>${format(k,row[k])}</dd></div>`)
  const badge = model ? t('In practice') : t('Data only')
  const tip = model?.move.sunShot ? (cn ? '时间轴包含出招后的飞行时间。' : 'Timeline includes flight after recovery')
    : model?.move.grab ? (cn ? '紫色为投判定。命中动作时长为估算值。' : 'Purple grab · Estimated throw duration')
    : model?.move.impact ? (cn ? '金色为霸体（第 1–27 帧）。' : 'Gold armor · Frames 1–27')
    : model?.move.veil ? (cn ? '绿色为反击窗口。可在设置中启用木桩轻拳。' : 'Green counter window · Enable dummy jabs in Settings')
    : model?.move.parry ? (cn ? '绿色为格挡窗口。' : 'Green parry window')
    : cn ? '蓝色为受击框，红色为攻击框，灰色为碰撞框。' : 'Blue hurtboxes · Red attacks · Gray body'
  return `<strong>${moveLabel(shot || row)}</strong><div class="source-line">${row.id} · ${badge}</div>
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
  const clock = new FrameClock()
  function animate(now) {
    const steps = clock.sample(now,Number($('preview-speed').value))
    if (steps) draw((Number(seek.value)-1+steps)%Number(seek.max)+1)
    timer = requestAnimationFrame(animate)
  }
  function playing(on) {
    cancelAnimationFrame(timer)
    timer = null
    $('preview-play').innerHTML = icon(on?'pause':'play')
    $('preview-play').setAttribute('aria-label',t(on?'Pause':'Play'))
    if (on) {
      clock.last = performance.now()
      clock.fraction = 0
      timer = requestAnimationFrame(animate)
    }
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
  function choose(entry,connect=true,strength='L',heldShot=false) {
    if (entry?.model?.move.sunShot) {
      const base = entry.model.move
      const move = {...(base.shots?.[strength] ?? base),heldShot}
      entry = {...entry,model:{...entry.model,move}}
    }
    if (entry?.model?.move.grab && connect) {
      entry = {...entry,model:{...entry.model,move:{...entry.model.move,throwConnected:true,active:1}}}
    }
    playing(false)
    current = entry
    $('move-detail').hidden = !entry
    $('move-rows').hidden = !entry
    if (!entry) return
    for (const b of table.querySelectorAll('button')) b.setAttribute('aria-pressed',Number(b.dataset.row)===entry.i)
    $('model').hidden = !entry.model
    const detail = $('move-facts')
    detail.innerHTML = facts(entry.row,entry.model)+moreFacts(entry.row)
    if (entry.model?.move.sunShot) {
      const {id,move} = entry.model
      const options = document.createElement('div')
      options.className = 'shot-options'
      const option = (text,pressed,select) => {
        const button = document.createElement('button')
        button.setAttribute('aria-pressed',pressed)
        button.innerHTML = text
        button.onclick = select
        options.append(button)
      }
      if (id==='236PP') {
        for (const [path,pair] of [['L','LPMP'],['M','LPHP'],['H','MPHP']]) {
          option(notation(pair),strength===path,()=>choose(rows[entry.i],true,path,heldShot))
        }
      }
      option(t('Held')+' '+t('{}f',move.startup),heldShot,()=>choose(rows[entry.i],true,strength,!heldShot))
      detail.append(options)
    }
    if (entry.model?.move.grab) {
      const toggle = document.createElement('button')
      toggle.id = 'throw-mode'
      toggle.textContent = connect ? (language==='zh-CN' ? '查看挥空' : 'Show whiff') : (language==='zh-CN' ? '查看命中' : 'Show throw')
      toggle.onclick = () => choose(rows[entry.i],!connect)
      detail.append(toggle)
    }
    const clips = data.gallery?.clips.filter(clip=>clip.ids.includes(entry.row.id)) ?? []
    if (clips.length) {
      const bar = document.createElement('div')
      bar.className = 'source-line clip-links'
      bar.textContent = language==='zh-CN' ? '原站参考' : 'Reference'
      for (const {url,label} of clips) {
        const link = document.createElement('a')
        link.href = url
        link.target = '_blank'
        link.rel = 'noreferrer'
        link.textContent = label+' ↗'
        bar.append(link)
      }
      detail.append(bar)
    }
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
      const terms = [row.id,row.name,moveLabel(row),row.id.replace(/^8/,'9')]
      if (row.id==='4LPLK') terms.push('back throw','后投','反向投','背投')
      if (row.id==='LPLK') terms.push('forward throw','前投')
      if (row.id==='214MP') terms.push('214HP')
      if (row.id==='236PP') terms.push('236LPMP','236LPHP','236MPHP')
      return (mode==='all' || (mode==='play' ? model : mode===row.category)) &&
        terms.some(term=>term.toLowerCase().replaceAll(' ','').includes(query))
    })
    $('matches').textContent = visible.length ? visible.length+' / '+rows.length : t('No matching moves')
    table.innerHTML = visible.map(({row,i,model})=>`<tr>
      <td><div class="move-cmd">${command(row)}</div></td>
      <td><button data-row="${i}">${model ? icon('play') : ''}${moveLabel(row)}</button></td>
      ${Object.keys(columns).map(key=>'<td>'+format(key,row[key])+'</td>').join('')}</tr>`).join('')
    $('move-rows').scrollTop = 0
    const pair = { '236lphp':'M', '236mphp':'H' }[query]
    choose(visible[0],true,pair)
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
  return () => cancelAnimationFrame(timer)
}
