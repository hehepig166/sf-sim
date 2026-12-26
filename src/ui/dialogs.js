import { notation, attackIcon } from './notation.js'
import { icon } from './icons.js'

export const signed = value => value == null ? 'KD' : value > 0 ? '+' + value : String(value)

export function moveTable(data) {
  const rows = Object.entries(data.moves).map(([id,m]) => {
    const advantage = key => m.airborne ? m[key+'Range'].map(signed).join('…') : signed(m[key])
    const active = m.hits?.map(hit => hit.active).join(' + ') ?? m.active ?? '—'
    const stop = m.hits?.map(hit => hit.hitstop).join(' + ') ?? m.hitstop
    const values = [notation(id),m.name,m.startup,active,m.airborne ? m.landingRecovery+' land' : m.recovery,
      advantage('hit'),advantage('block'),stop,
      m.specialCancel ? m.confirm : '—',m.damage]
    return '<tr>'+values.map(v => '<td>'+v+'</td>').join('')+'</tr>'
  })
  return `<p>Ryu · ${data.version} · Classic inputs, facing right. All frame counts assume close range and first contact.</p>
    <div class="scroll"><table>
    <thead><tr><th>Input</th><th>Move</th><th>Start</th><th>Active</th><th>Recover</th><th>Hit</th><th>Block</th><th>Stop</th><th>Confirm</th><th>Damage</th></tr></thead>
    <tbody>${rows.join('')}</tbody></table></div>
    <p>Jump advantage depends on contact height. Separate active and stop values show each strike.</p>
    <h3>Target combos</h3>
    <div class="targets">${notation('5HP')} › ${notation('5HK')} High Double Strike</div>
    <div class="targets">${notation('5MP')} › ${notation('5LK')} › ${notation('5HK')} Fuwa Triple Strike</div>
    <p>Blue is light, yellow is medium and red is heavy. KD means knockdown. Damage is the base value. Projectiles have no fixed active duration here.</p>
    <p>Confirm includes hitstop. Use Free practice to compare recovery on hit, block and whiff. Uppercut recovery includes 12 landing frames. Heavy uppercut uses <a href="https://dood.gg/en/street-fighter-6/ryu/Shoryuken/" target="_blank" rel="noreferrer">−36 on block</a>.</p>
    <p>Data from <a href="https://github.com/D4RKONION/FAT" target="_blank" rel="noreferrer">FAT</a> with <a href="https://shoryu.site/character/ryu" target="_blank" rel="noreferrer">first-contact corrections</a>${data.source.patch?.includes('dood.gg') ? ' and <a href="https://dood.gg/en/street-fighter-6/patch-notes/" target="_blank" rel="noreferrer">December updates</a>' : ''}.</p>`
}

export const help = `
  <h3>Read the commands</h3>
  <div class="legend-buttons">${['L','M','H'].map((weight,n) =>
    '<div>'+attackIcon(weight+'P')+attackIcon(weight+'K')+['Light','Medium','Heavy'][n]+'</div>').join('')}</div>
  <p>Fists are punches and feet are kicks. Read arrows from left to right. Press the attack with the last direction at the plus sign.</p>
  <h3>Movement and attacks</h3>
  <p>Move with <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or the arrows. Up jumps, down crouches. Double-tap left or right to dash. Hold two directions for a diagonal. Motions reverse after crossing sides.</p>
  <ul><li><kbd>U</kbd> <kbd>I</kbd> <kbd>O</kbd> · light, medium and heavy punches</li>
  <li><kbd>J</kbd> <kbd>K</kbd> <kbd>L</kbd> · light, medium and heavy kicks</li></ul>
  <p>For a Drive Rush cancel, press <kbd>Shift</kbd> or both medium buttons at neutral or forward. Double-tapping forward also works. Each cancel costs three bars. Reset refills them.</p>
  <p>Slide on the direction pad and tap attacks with another finger. On a standard gamepad, use the D-pad or left stick, X/Y/RB for punches, A/B/RT for kicks, LB for Drive cancel and Back to reset.</p>
  <h3>Practice</h3>
  <p><kbd>H</kbd> inputs &nbsp; <kbd>F</kbd> frame meter &nbsp; <kbd>P</kbd> input pad &nbsp; <kbd>B</kbd> boxes</p>
  <p><kbd>Space</kbd> pause &nbsp; <kbd>.</kbd> step one frame &nbsp; <kbd>R</kbd> reset</p>
  <p>The left column counts held frames, newest first. A circle means neutral. A link waits for recovery. A cancel interrupts it. Turn on Frames for timing windows, then drag the meter to inspect a demo or attempt.</p>
  <p>Spacing, projectile travel, air contact, input buffers and cancel boundaries are estimates.</p>`

export function settings(index, data) {
  return `<label>Frame data
    <select id="snapshots">${index.versions.map(v =>
      '<option '+(data.version === v ? 'selected' : '')+'>'+v+'</option>').join('')}</select></label>
    <label>Show practice boxes (B)<input type="checkbox" id="boxes"></label>
    <p>Red shows melee attacks, blue shows vulnerable areas and gray shows body spacing. Orange marks contact. These are estimates for the stick figures.</p>
    <p>Changing the snapshot restarts this drill. The December update changes standing heavy punch and kick on block.</p>
    <p>Timing runs at 60 frames per second at full speed. Use ${icon('step')} in the stage toolbar to step through a paused attempt.</p>`
}
