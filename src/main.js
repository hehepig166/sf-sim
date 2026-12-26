import { Session } from './engine/session.js'
import { CommandReader } from './engine/input.js'
import { FrameClock } from './engine/clock.js'
import { inspect } from './engine/contact.js'
import { drills, policy } from './drills.js'
import { icon } from './ui/icons.js'
import { makeStage } from './ui/stage.js'
import { notation } from './ui/notation.js'
import { nextWindow } from './engine/timing.js'
import { makeMeter } from './ui/meter.js'
import { bindInputs } from './ui/controls.js'
import { moveTable, settings, help, signed } from './ui/dialogs.js'

const $ = id => document.getElementById(id)
const pad = n => String(n).padStart(2,'0')
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const dialog = $('dialog')
const meter = makeMeter()
const draw = makeStage($('fighters'))
for (const item of document.querySelectorAll('[data-icon]')) item.outerHTML = icon(item.dataset.icon)

let index, data, session, reader, controls
let choice = 0, free = false, paused = false
const clock = new FrameClock()
let audio, sound = false, dir = 5, tick = 0, speed = 1
let historyFrame = -1, lastStats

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
  const label = value ? 'Resume' : 'Pause'
  $('pause').innerHTML = icon(value ? 'play' : 'pause')
  $('pause').title = label + ' (Space)'
  $('pause').setAttribute('aria-label', label)
}

function reset() {
  reader = new CommandReader(policy)
  reader.set(dir,tick)
  session.reset()
  meter.clear()
  clock.fraction = 0
  setPause(false)
  render()
}

function setup() {
  const drill = drills[choice]
  lastStats = null
  session = new Session(data.moves, free ? [] : drill.route, policy, $('condition').value)
  $('guided').setAttribute('aria-pressed', !free)
  $('free').setAttribute('aria-pressed', free)
  $('lesson').hidden = free
  $('practice').hidden = !free
  $('number').innerHTML = 'DRILL ' + pad(choice+1) + '<span> / ' + pad(drills.length) + '</span>'
  $('title').textContent = drill.title
  $('hint').textContent = drill.hint
  $('steps').innerHTML = drill.route.map((id,n) => {
    const detail = n === 0 ? 'Starter · '+data.moves[id].startup+'f startup' : ''
    return `<li><span class="num">${n+1}</span><div class="move">${data.moves[id].name}
      <small>${detail}</small></div>${notation(id)}</li>`
  }).join('')
  reset()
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
  for (const {id,press} of session.actions) {
    const directions = id.slice(0,-2)
    for (const [n,d] of [...directions].entries()) {
      const at = Math.max(0,press - 2*(directions.length - 1 - n))
      if (at > historyFrame && at <= session.frame) meter.push(Number(d))
    }
    if (press > historyFrame && press <= session.frame) meter.push(id.slice(-2),press)
  }
  historyFrame = session.frame
}

function feedback() {
  const { result, frame, last, demo, expected, window:w } = session
  const name = id => data.moves[id]?.name ?? 'unsupported move'
  if (demo && session.replay) return paused ? 'Replay paused' : 'Replay'
  if (demo) return paused ? 'Demo paused' : ''
  if (result) {
    switch (result.kind) {
      case 'early': return result.by + 'f early · Wait before ' + name(result.id)
      case 'late': return result.by + 'f late · Press ' + name(result.id) + ' sooner'
      case 'miss': return 'Missed ' + name(result.id) + ' · Try again'
      case 'wrong': return 'Expected ' + name(result.expected)
      case 'success': return 'Combo complete · ' + session.route.length + ' hits'
    }
  }
  if (session.notice) return session.notice
  if (paused) return 'Paused'
  if (last && expected && w) {
    const action = w.kind === 'link' ? 'Link' : 'Cancel'
    return action + ' → ' + name(expected) + ' · ' + w.open + '–' + w.close + 'f' + (frame >= w.open ? ' · Now' : '')
  }
  return ''
}

function showStats(action) {
  if (lastStats === action) return
  lastStats = action
  const m = action?.move
  const conditionHint = {burnout:'Adds four frames of blockstun. Chip damage and gauge changes are excluded.',
    rush:'Start after a raw Drive Rush. The opening normal gains four frames of advantage.'}
  $('lastmove').textContent = m?.name ?? 'Free practice'
  $('freehint').textContent = m ? action.id + ' · ' + action.outcome + ' · ' +
    (m.specialCancel && action.outcome !== 'whiff' ? 'Special cancel available' : 'No special cancel')
    : conditionHint[session.opening] ?? 'Try a grounded move. The dummy guards gaps. Counter settings apply to supported normal openers.'
  const stats = m ? {Startup:m.startup, Active:m.active ?? '—', Recovery:action.end-action.recovery,
    'Advantage':action.advantage == null ? '—' : (action.knockdown ? 'KD ' : '')+signed(action.advantage),
    'Hitstop':action.stop, 'Base damage':m.damage} : {}
  $('stats').innerHTML = Object.entries(stats).map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')
}

function render() {
  const { frame, actions, demo, result } = session
  const live = actions.findLast(a => a.start <= frame)
  const {hits,damage,attacker:now} = inspect(actions,frame)
  if (demo && !session.replay) demoInputs()
  const status = paused ? 'Paused' : demo ? (session.replay ? 'Replay' : 'Demo') : now === 'idle' ? 'Ready' : now
  if ($('status').textContent !== status) {
    $('status').textContent = status
    $('status').className = status !== 'Ready' ? 'playing' : ''
  }
  const message = feedback()
  if ($('feedback').textContent !== message) {
    $('feedback').textContent = message
    $('feedback').className = result?.kind === 'success' ? 'good' : ''
  }
  const count = hits ? hits + (hits === 1 ? ' hit' : ' hits') + ' · ' + damage : ''
  if ($('hits').textContent !== count) $('hits').textContent = count
  $('frame').textContent = 'F ' + String(frame).padStart(3,'0')
  if (free) showStats(live)
  else {
    const pressed = result?.kind === 'wrong' && result.expected === session.route[0] ? 0
      : actions.filter(a => a.press <= frame).length
    for (const [n,li] of [...$('steps').children].entries()) {
      const state = n < pressed ? 'done' : n === pressed ? 'current' : ''
      if (n > 0) {
        const prev = actions[n-1]?.id === session.route[n-1] ? actions[n-1] : session.example[n-1]
        const w = nextWindow(prev,data.moves,session.route[n],policy)
        const label = (w.kind === 'link' ? 'Link' : 'Cancel')+' · F'+w.open+'–'+w.close
        const detail = li.querySelector('small')
        if (detail.textContent !== label) detail.textContent = label
      }
      if (li.className === state) continue
      li.className = state
      li.firstElementChild.innerHTML = state === 'done' ? icon('check') : n+1
    }
    const label = session.replay ? 'Stop replay' : demo ? 'Stop demo' : 'Watch demo'
    if ($('demo').textContent !== label) $('demo').innerHTML = icon(demo ? 'stop' : 'play')+label
  }
  meter.update(session)
}

// The fixed clock is advanced before processing input as well as before paint.
// Slow motion changes the wall-clock rate, never the number of ticks in a move.
function advance() {
  ++tick
  session.tick()
  if (session.demo && session.frame >= Math.max(session.last.end+30,session.last.defenderEnd)) session.frame = 0
  const hit = session.actions.find(a => a.contact === session.frame)
  if (hit && hit.outcome !== 'whiff') hitSound(hit.id.includes('H'))
}

function sync(stamp = performance.now()) {
  const now = Math.min(stamp,performance.now())
  const rate = paused || dialog.open || document.hidden ? 0 : speed
  let elapsed = clock.sample(now,rate)
  while (elapsed-- > 0) advance()
}

function loop() {
  const before = session.frame
  if (!dialog.open) controls.poll()
  sync()
  if (session.frame !== before) render()
  draw(session,reduced ? 0 : tick/60,dir < 4 && !session.demo)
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
  dialog.classList.toggle('wide',wide)
  $('dialogtitle').textContent = title
  $('content').innerHTML = content
  dialog.showModal()
  dialog.scrollTop = 0
}

function options() {
  openDialog('Training settings',settings(index,data))
  $('snapshots').onchange = async e => {
    const select = e.target
    select.disabled = true
    try {
      await loadVersion(select.value)
      dialog.close()
    } catch (error) {
      select.disabled = false
      select.value = data.version
      showError(error)
    }
  }
}

function connect() {
  controls = bindInputs({
    onDirection(value,stamp) {
      sync(stamp)
      dir = value
      reader.set(dir,tick)
      if (!session.demo) meter.push(dir)
    },
    onAttack(button,stamp) {
      sync(stamp)
      if (session.demo) {
        setPause(false)
        meter.clear()
        meter.push(dir)
      }
      session.press(reader.press(button,tick))
      meter.push(button,session.frame)
      render()
    },
    onCommand(code) {
      if (code === 'Space') $('pause').click()
      if (code === 'Period') step()
      if (code === 'KeyR') reset()
    },
    onBlur() {
      if (!session.demo && session.last && session.frame < session.last.end) setPause(true)
      render()
    }
  })
  $('condition').onchange = e => { e.target.blur(); setup() }
  $('guided').onclick = () => { free = false; setup() }
  $('free').onclick = () => { free = true; setup() }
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
    session.frame = Math.min(Math.max(session.last.end,session.last.defenderEnd),at)
    render()
  }
  $('seek').onchange = e => e.target.blur()
  $('sound').onclick = () => {
    audio ??= new AudioContext()
    audio.resume()
    sound = !sound
    if (sound) hitSound(false)
    $('sound').innerHTML = icon(sound ? 'sound' : 'mute')
    $('sound').title = sound ? 'Mute sound' : 'Enable sound'
    $('sound').setAttribute('aria-label',$('sound').title)
  }
  $('keys').onclick = () => {
    const hide = document.querySelector('.padbody').classList.toggle('hidekeys')
    $('keys').setAttribute('aria-pressed',!hide)
  }
  $('expand').hidden = !document.fullscreenEnabled
  $('expand').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.querySelector('main').requestFullscreen()
  document.onfullscreenchange = () => {
    $('expand').innerHTML = icon(document.fullscreenElement ? 'shrink' : 'expand')
    $('expand').title = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen'
    $('expand').setAttribute('aria-label',$('expand').title)
  }
  $('settings').onclick = $('version').onclick = options
  $('moves').onclick = $('openlist').onclick = () => openDialog('Move list',moveTable(data), true)
  $('help').onclick = () => openDialog('Controls',help)
  $('close').onclick = () => dialog.close()
  dialog.onclick = e => { if (e.target === dialog) dialog.close() }
  dialog.onclose = () => { clock.last = performance.now() }
  document.onvisibilitychange = () => { clock.last = performance.now() }
}

async function json(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Could not read ' + url)
  return response.json()
}
async function loadVersion(version) {
  if (!index.versions.includes(version)) throw new Error('Unlisted data version')
  data = await json('./data/ryu/'+version+'.json')
  $('patch').innerHTML = data.source.patch?.includes('dood.gg')
    ? '· <a href="https://dood.gg/en/street-fighter-6/patch-notes/" target="_blank" rel="noreferrer">Patch notes</a>' : ''
  $('version').innerHTML = 'Ryu · '+version+icon('down')
  $('error').hidden = true
  setup()
}
function showError(error) {
  $('error').textContent = 'Unable to load the trainer. ' + error.message
  $('error').hidden = false
}
try {
  index = await json('./data/index.json')
  await loadVersion(index.current)
  connect()
  requestAnimationFrame(loop)
} catch (error) { showError(error) }
