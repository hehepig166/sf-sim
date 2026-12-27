import { Session } from './engine/session.js'
import { Buttons } from './engine/buttons.js'
import { CommandReader } from './engine/input.js'
import { FPS, FrameClock } from './engine/clock.js'
import { relative } from './engine/movement.js'
import { inspect, lastImpact } from './engine/contact.js'
import { characterData, roster } from './characters.js'
import { bindInspector } from './ui/inspector.js'
import { icon } from './ui/icons.js'
import { makeStage } from './ui/stage.js'
import { notation } from './ui/notation.js'
import { nextWindow, cancelWindow } from './engine/timing.js'
import { makeMeter } from './ui/meter.js'
import { bindInputs } from './ui/controls.js'
import { moveTable, settings, help } from './ui/dialogs.js'
import { t, moveLabel, language, setLanguage, noticeText, pageTranslator } from './ui/i18n.js'

const languageKey = 'sf-sim.language'
try { setLanguage(localStorage.getItem(languageKey)) } catch {}
const translatePage = pageTranslator(document)
translatePage()

const $ = id => document.getElementById(id)
const pad = n => String(n).padStart(2,'0')
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const dialog = $('dialog')
const meter = makeMeter()
for (const el of document.querySelectorAll('.drive')) el.innerHTML = '<span></span>'.repeat(6)
let paintedTick = -1, repaint = true
const draw = makeStage($('fighters'),() => { repaint = true })
for (const item of document.querySelectorAll('[data-icon]')) item.outerHTML = icon(item.dataset.icon)

let index, data, session, reader, controls, drills, policy
let initialCrests = 0, resetGap, dummyJab = false, disposeInspector
const driveKey = 'sf-sim.driveMode'
let driveMode = 'refill'
try {
  const saved = localStorage.getItem(driveKey)
  if (['manual','gradual','refill','infinite'].includes(saved)) driveMode = saved
} catch {}
const characterKey = 'sf-sim.character'
let choice = 0, free = true, paused = false
const clock = new FrameClock()
const inputs = new Buttons()
let audio, sound = false, dir = 5, tick = 0, speed = 1
let historyFrame = -1, lastStats, boxes = false

function hitSound(heavy) {
  if (!sound) return
  const oscillator = audio.createOscillator(), gain = audio.createGain()
  const now = audio.currentTime
  oscillator.frequency.setValueAtTime(heavy ? 190 : 270,now)
  oscillator.frequency.exponentialRampToValueAtTime(44,now+.1)
  gain.gain.setValueAtTime(.22,now)
  gain.gain.exponentialRampToValueAtTime(.001,now+.13)
  oscillator.connect(gain).connect(audio.destination)
  oscillator.start()
  oscillator.stop(now+.14)
}

function setPause(value) {
  paused = value
  clock.last = performance.now()
  const label = t(value ? 'Resume' : 'Pause')
  $('pause').innerHTML = icon(value ? 'play' : 'pause')
  $('pause').title = label + ' (Space)'
  $('pause').setAttribute('aria-label', label)
}

function reset() {
  reader = new CommandReader(policy)
  reader.set(dir,tick)
  session.reset()
  session.direction(dir)
  meter.clear()
  clock.fraction = 0
  setPause(false)
  render()
}

function setup() {
  const drill = drills[choice]
  lastStats = null
  const crests = free ? initialCrests : drill.crests ?? initialCrests
  const movement = free && resetGap ? {...data.movement,...(resetGap==='corner'
    ? {corner:true} : {spawn:Number(resetGap)})} : data.movement
  session = new Session(data.moves, free ? [] : drill.route, {...policy,initialCrests:crests,driveMode,jab:free && data.character==='Ingrid' && dummyJab}, $('condition').value, movement)
  $('crests').hidden = data.character!=='Ingrid'
  $('guided').setAttribute('aria-pressed', !free)
  $('free').setAttribute('aria-pressed', free)
  $('practice').hidden = !free
  showDrill()
  reset()
}

function showDrill() {
  const drill = drills[choice]
  write('number',pad(choice+1)+' / '+pad(drills.length))
  $('title').textContent = t(drill.title)
  $('drill').replaceChildren(...drills.map((item,i)=>new Option(pad(i+1)+' · '+t(item.title),i,false,i===choice)))
  $('steps').innerHTML = drill.route.map((id,n) => {
    const m = session.example[n]?.move ?? data.moves[id]
    return '<li title="'+t(m.name)+'">'+notation(id)+'<small>'+(n ? '' : t('{}f startup',m.startup))+'</small></li>'
  }).join('')
}

function demo() {
  if (session.demo) return reset()
  reset()
  session.playDemo()
  historyFrame = -1
  render()
}

function demoInputs() {
  if (historyFrame === session.frame) return
  if (historyFrame > session.frame) {
    historyFrame = -1
    meter.clear()
  }
  const record = (d,buttons,t) => {
    if ((historyFrame<0 || t>historyFrame) && t<=session.frame) meter.push(d,buttons,t)
  }
  for (const {id,press} of session.actions) {
    const directions = [...(id.match(/^\d+/)?.[0] ?? '5')].map(Number)
    const keys = id.match(/[LMH]?[PK]/g)
    const buttons = keys.map((key,i)=>key.length===2 ? key : 'LMH'[i]+key)
    directions.slice(0,-1).forEach((d,n) => record(d,[],press-2*(directions.length-1-n)))
    record(directions.at(-1),buttons,press)
    record(5,[],press+2)
  }
  historyFrame = session.frame
}

const labels = {air:'Air follow-up',cancel:'Special cancel',link:'Link',target:'Target combo',chain:'Light chain',rush:'Drive Rush'}
function feedback() {
  const { result, demo } = session
  const name = id => t(data.moves[id]?.name ?? 'unsupported move')
  const hit = lastImpact(session.actions,session.frame)
  if (hit?.event.crossUp && session.frame<hit.event.until) {
    return t(hit.action.guard ? 'Cross-up blocked' : 'Cross-up')
  }
  if (demo) return ''
  const {last,frame} = session
  if (last?.move.absorbed?.length && frame>=last.start+last.move.absorbed[0]-1 && frame<last.end) {
    const n = last.move.absorbed.filter(f=>frame>=last.start+f-1).length
    if (last.move.impact) return t('Armor · {}/2',n)
    return t(last.move.veil ? 'Counter triggered' : 'Parried')
  }
  if (result) {
    switch (result.kind) {
      case 'early': return t('{}f early',result.by)
      case 'late': return t('{}f late',result.by)
      case 'miss': return t('Missed window')
      case 'wrong': return t('Off route · Expected {}',name(result.expected))
      case 'success': return t('Combo complete')
      case 'gap': return t('Guarded gap')
    }
  }
  return noticeText(session.notice)
}

function write(id,text) {
  if ($(id).textContent !== text) $(id).textContent = text
}

function render() {
  if (paused) repaint = true
  const {frame, actions, demo, result, position} = session
  const hideLesson = free || position.y > 0
  if ($('lesson').hidden !== hideLesson) $('lesson').hidden = hideLesson
  $('steps').classList.toggle('mirrored',position.facing === -1)
  const live = actions.findLast(a => a.start <= frame)
  const {hits, damage, attacker} = inspect(actions,frame)
  if (demo && !session.replay) demoInputs()
  const status = paused ? 'Paused' : demo ? (session.replay ? 'Replay' : 'Demo')
    : attacker !== 'idle' ? attacker : position.crouch ? 'Crouch' : position.pose === 'idle' ? 'Ready' : position.pose
  write('status',t(status))
  $('status').classList.toggle('playing',status !== 'Ready')
  write('lastmove',live && frame < session.finish ? moveLabel(live.move) : '')
  write('feedback',feedback())
  $('feedback').classList.toggle('good',result?.kind === 'success')
  const a = actions.findLast(a => a.press <= frame)
  const c = a && cancelWindow(a,{special:true},policy,frame)
  const open = c && frame >= c.open && frame <= c.close
  const cut = a?.transition && actions[actions.indexOf(a)-1].end - a.start
  // Use the same buffered link window for the prompt and the input check.
  const hint = a?.move.beam?.full && !a.move.airborne ? (a.juggle?.count===0 ? '2KKK' : '6KKK')
    : a?.move.bounce && a.move.vanish ? '236MK' : null
  const follow = a?.juggle && (free ? hint : session.route[actions.indexOf(a)+1])
  const link = follow && frame>=a.events.at(-1).frame && nextWindow(a,data.moves,follow,policy)
  const cue = link && frame<=link.close
  const arrow = free && cue && follow.endsWith('KKK')
    ? follow==='2KKK' ? '↓ ' : position.facing===1 ? '→ ' : '← ' : ''
  const airOpen = a?.launch-policy.linkBuffer
  const air = a?.launch && frame>=a.events.at(-1).frame &&
    frame<=a.juggle.land-data.moves['214MP'].air.startup
  const cancel = air ? (frame<airOpen ? t('Air beam in {}f',airOpen-frame) : t('Air beam now'))
    : a?.transition==='rush' && frame<a.start ? t('Drive Rush · queued {}',moveLabel(a.move))
    : cue ? arrow+(frame<link.open ? t('Link in {}f',link.open-frame) : t('Link now · {}f',link.close-frame+1))
    : open ? t('Cancel open · {}f',c.close-frame+1)
    : a?.rush && frame < a.rush.end ? t('Drive cancel · −3 bars')
    : a?.transition && frame < a.start+32 ? t(labels[a.transition])+(cut > 0 ? ' · '+t('{}f skipped',cut) : '') : ''
  write('cancel',cancel)
  $('cancel').classList.toggle('open',!!open || !!cue && frame>=link.open || !!air && frame>=airOpen)
  if (lastStats !== hits+'/'+damage) {
    lastStats = hits+'/'+damage
    $('hits').innerHTML = hits ? '<b>'+hits+' '+t(hits===1?'HIT':'HITS')+'</b>'+damage+' '+t('DMG') : ''
    $('life').style.width = Math.max(0,100-damage/100)+'%'
  }
  const drive = session.displayedDrive
  for (const [i,bar] of [...$('drive').children].entries()) {
    const fill = Math.min(1,Math.max(0,drive-i))
    bar.classList.toggle('spent',fill===0)
    const partial = fill>0 && fill<1 ? 'linear-gradient(to right,var(--side) '+(fill*100)+'%,#d6d7ce 0)' : ''
    if (bar.style.background!==partial) bar.style.background = partial
  }
  if (!$('crests').hidden) {
    const n = session.crests
    const label = t('Sun Crests')+' '+n+'/4'
    if ($('crests').title!==label) {
      $('crests').title = label
      $('crests').setAttribute('aria-label',label)
      $('crests').innerHTML = '<bdi>'+'◆'.repeat(n)+'</bdi>'+'◇'.repeat(4-n)
    }
  }
  write('frame','F '+String(frame).padStart(3,'0'))
  if (!free) {
    let pressed = 0
    while (actions[pressed]?.press <= frame && actions[pressed].id === session.route[pressed]) ++pressed
    for (const [n,li] of [...$('steps').children].entries()) {
      const state = n < pressed ? 'done' : n === pressed ? 'current' : ''
      if (li.className !== state) li.className = state
      if (!n) continue
      const prev = n<=pressed ? actions[n-1] : session.example[n-1]
      const w = nextWindow(prev,data.moves,session.route[n],policy)
      const label = w ? t(({link:'Link',cancel:'Cancel',chain:'Chain',target:'Target'})[w.kind])+' F'+w.open+'–'+w.close : '—'
      if (li.lastElementChild.textContent !== label) li.lastElementChild.textContent = label
    }
    const label = t(demo ? 'Stop' : 'Demo')
    if ($('demo').textContent !== label) $('demo').innerHTML = icon(demo ? 'stop' : 'play')+label
  }
  meter.update(session,demo && !session.replay ? frame : tick)
}

function advance() {
  ++tick
  const facing = session.body.facing
  session.tick()
  if (facing !== session.body.facing) {
    reader = new CommandReader(policy)
    reader.set(relative(dir,session.body.facing),tick)
  }
  const hit = lastImpact(session.actions,session.frame)
  if (hit?.event.frame === session.frame) hitSound(hit.action.id.includes('H'))
}

function sync(stamp = performance.now()) {
  const now = Math.min(stamp,performance.now())
  const rate = paused || dialog.open || document.hidden ? 0 : speed
  let elapsed = clock.sample(now,rate)
  while (elapsed-- > 0) advance()
}

function loop() {
  // Sample controls at display speed, but present a simulation tick only once.
  // An input callback may already have advanced the clock since the last paint.
  if (!dialog.open) controls.poll()
  sync()
  const advanced = tick !== paintedTick
  if (advanced) render()
  // Coalesce a resize with the next tick while running. Paused inspectors
  // still need to present a resize or box toggle without advancing play.
  if (advanced || (repaint && (paused || dialog.open))) {
    draw(session,reduced ? 0 : tick/FPS,boxes)
    paintedTick = tick
    repaint = false
  }
  requestAnimationFrame(loop)
}

function step() {
  setPause(true)
  if (!session.last && !free) {
    session.playDemo()
    meter.clear()
    historyFrame = -1
  }
  advance()
  render()
}

function openDialog(title, content, wide = false) {
  controls.clear()
  inputs.clear()
  dialog.classList.toggle('wide',wide)
  $('dialogtitle').textContent = t(title)
  $('content').innerHTML = content
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}

function labelTool(id,label) {
  $(id).title = t(label)
  $(id).setAttribute('aria-label',$(id).title)
}

// Refresh the presentation without starting a new session or clearing history.
function changeLanguage(value) {
  setLanguage(value)
  try { localStorage.setItem(languageKey,language) } catch {}
  translatePage()
  labelTool('sound',sound ? 'Mute sound' : 'Enable sound')
  labelTool('expand',document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen')
  setPause(paused)
  controls.refreshLabels()
  meter.refreshLabels()
  showDrill()
  lastStats = null
  render()
  options()
  $('language').focus()
}

function options() {
  openDialog('Training settings',settings(index,data))
  $('language').onchange = e => changeLanguage(e.target.value)
  $('fighter').onchange = e => changeCharacter(e.target.value)
  if ($('dummy-jab')) {
    $('dummy-jab').checked = dummyJab
    $('dummy-jab').onchange = e => {
      dummyJab = e.target.checked
      setup()
      dialog.close()
    }
  }
  if ($('initial-crests')) {
    $('initial-crests').value = session.policy.initialCrests
    $('initial-crests').disabled = !free && drills[choice].crests!=null
    $('initial-crests').onchange = e => {
      initialCrests = Number(e.target.value)
      setup()
      dialog.close()
    }
  }
  $('reset-gap').value = String(resetGap ?? 0)
  $('reset-gap').disabled = !free
  $('reset-gap').onchange = e => {
    resetGap = e.target.value==='0' ? null : e.target.value
    setup()
    dialog.close()
  }
  $('drive-mode').value = driveMode
  $('drive-mode').onchange = e => {
    driveMode = session.driveMode = e.target.value
    try { localStorage.setItem(driveKey,driveMode) } catch {}
    if (driveMode==='refill' || driveMode==='infinite') session.recoverDrive()
    render()
  }
  $('boxes').checked = boxes
  $('boxes').onchange = e => { boxes = e.target.checked; repaint = true }
  $('snapshots').onchange = async e => {
    const select = e.target
    loading(true)
    try {
      await loadVersion(select.value)
      loading(false)
      dialog.close()
    } catch (error) {
      loading(false)
      select.value = data.version
      showError(error)
    }
  }
}

function loading(busy) {
  $('character').disabled = busy
  for (const el of dialog.querySelectorAll('select')) el.disabled = busy
}

async function changeCharacter(fighter) {
  loading(true)
  try {
    await loadVersion(data.version,fighter)
    try { localStorage.setItem(characterKey,fighter) } catch {}
    const url = new URL(location.href)
    if (url.searchParams.has('character')) {
      url.searchParams.set('character',fighter)
      history.replaceState(null,'',url)
    }
    if (dialog.open) dialog.close()
  } catch (error) {
    $('character').value = data.character.toLowerCase()
    if ($('fighter')) $('fighter').value = $('character').value
    showError(error)
  } finally {
    loading(false)
  }
}

function connect() {
  const flags = {history:true,meter:false,pad:matchMedia('(pointer:coarse), (max-width:680px)').matches}
  for (const [name,initial] of Object.entries(flags)) {
    const toggle = $('toggle-'+name)
    const key = 'sf-sim.'+name
    let visible = initial
    try { visible = JSON.parse(localStorage.getItem(key)) ?? initial } catch {}
    function show() {
      $(name).hidden = !visible
      toggle.setAttribute('aria-pressed',visible)
      render()
    }
    toggle.onclick = () => {
      visible = !visible
      try { localStorage.setItem(key,JSON.stringify(visible)) } catch {}
      show()
    }
    show()
  }
  controls = bindInputs({
    hasSystemMoves:()=>!!data.moves.HPHK,
    onDirection(value,stamp) {
      sync(stamp)
      dir = value
      if (session.demo && dir !== 5) reset()
      session.direction(dir)
      reader.set(relative(dir,session.body.facing),tick)
    },
    onState(value,buttons,stamp) {
      sync(stamp)
      inputs.update(buttons)
      const hold = session.last?.move.parry ? ['MP','MK'] : ['LP']
      const holding = session.last?.sunLevels ? buttons.some(b=>b.endsWith('K')) : hold.every(b=>buttons.includes(b))
      if (session.last?.held && !session.last.holdButtons && !holding) session.last.held = false
      if (session.demo && buttons.length) reset()
      if (!session.demo) {
        meter.push(value,buttons,tick)
      }
    },
    onAttack(button,stamp) {
      sync(stamp)
      inputs.press(session,reader,button,tick)
      render()
    },
    onCommand(code) {
      if (code === 'Space') $('pause').click()
      if (code === 'Period') step()
      if (code === 'KeyR') reset()
      if (code === 'KeyB') { boxes = !boxes; repaint = true }
      const panel = {KeyH:'history',KeyF:'meter',KeyP:'pad'}[code]
      if (panel) $('toggle-'+panel).click()
    },
    onBlur() {
      inputs.clear()
      if (!session.demo && session.locked) setPause(true)
      render()
    }
  })
  $('character').onchange = e => { e.target.blur(); changeCharacter(e.target.value) }
  $('condition').onchange = e => { e.target.blur(); setup() }
  $('guided').onclick = () => { free = false; setup() }
  $('free').onclick = () => { free = true; setup() }
  $('drill').onchange = e => { choice = Number(e.target.value); e.target.blur(); setup() }
  $('prev').onclick = () => { choice = (choice+drills.length-1)%drills.length; setup() }
  $('next').onclick = () => { choice = (choice+1)%drills.length; setup() }
  $('demo').onclick = demo
  $('reset').onclick = reset
  $('pause').onclick = () => { sync(); setPause(!paused); render() }
  $('step').onclick = step
  $('speed').onchange = e => { sync(); speed = Number(e.target.value); e.target.blur() }
  $('seek').oninput = e => {
    const at = Number(e.target.value)
    if (session.last && !session.demo) {
      session.demo = true
      session.replay = true
      session.result = null
    }
    if (!session.demo) {
      session.playDemo()
      historyFrame = -1
      meter.clear()
    }
    setPause(true)
    session.frame = Math.min(session.finish,at)
    render()
  }
  $('seek').onkeydown = e => { if (e.key==='Escape') e.target.blur() }
  $('sound').onclick = () => {
    audio ??= new AudioContext()
    audio.resume()
    sound = !sound
    if (sound) hitSound(false)
    $('sound').innerHTML = icon(sound ? 'sound' : 'mute')
    labelTool('sound',sound ? 'Mute sound' : 'Enable sound')
  }
  $('expand').hidden = !document.fullscreenEnabled
  $('expand').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
  document.onfullscreenchange = () => {
    $('expand').innerHTML = icon(document.fullscreenElement ? 'shrink' : 'expand')
    labelTool('expand',document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen')
  }
  $('settings').onclick = options
  $('moves').onclick = () => {
    openDialog('Move list',moveTable(data), true)
    if (data.reference) disposeInspector = bindInspector(data)
  }
  $('help').onclick = () => openDialog('Controls',help(data.character))
  $('close').onclick = () => dialog.close()
  dialog.onclick = e => { if (e.target === dialog) dialog.close() }
  dialog.onclose = () => {
    disposeInspector?.()
    disposeInspector = null
    clock.last = performance.now()
  }
  document.onvisibilitychange = () => { clock.last = performance.now() }
}

async function json(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(t('Could not read {}',url))
  return response.json()
}
async function loadVersion(version,fighter=data.character.toLowerCase()) {
  if (!index.versions.includes(version)) throw new Error(t('Unlisted data version'))
  if (!roster.includes(fighter)) throw new Error('Unknown character')
  const [source,gallery] = await Promise.all([
    json('./data/'+fighter+'/'+version+'.json'),
    fighter==='ingrid' ? json('./data/ingrid/gallery.json').catch(()=>null) : null
  ])
  const next = characterData(source)
  next.gallery = gallery
  const drillId = data ? drills[choice]?.id : new URLSearchParams(location.search).get('drill')
  if (data?.character!==next.character) choice = initialCrests = 0
  data = next
  drills = data.drills
  if (drillId) {
    const selected = drills.findIndex(d=>d.id===drillId)
    if (selected>=0) {
      choice = selected
      if (!session) free = false
    }
  }
  if (choice>=drills.length) choice = 0
  policy = data.policy
  $('character').value = fighter
  $('error').hidden = true
  setup()
}
function showError(error) {
  $('error').textContent = t('Unable to load the trainer.')+' '+error.message
  $('error').hidden = false
}
try {
  index = await json('./data/index.json')
  let fighter = new URLSearchParams(location.search).get('character')
  if (!fighter) try { fighter = localStorage.getItem(characterKey) } catch {}
  await loadVersion(index.current,roster.includes(fighter) ? fighter : 'ryu')
  connect()
  requestAnimationFrame(loop)
} catch (error) { showError(error) }
