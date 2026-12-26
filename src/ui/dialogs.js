import { notation, attackIcon } from './notation.js'
import { icon } from './icons.js'

export const signed = value => value == null ? 'KD' : value > 0 ? '+' + value : String(value)

export function moveTable(data) {
  const rows = Object.entries(data.moves).map(([id,m]) => {
    const values = [notation(id),m.name,m.startup,m.active ?? '—',m.recovery,signed(m.hit),signed(m.block),m.hitstop,
      m.specialCancel ? m.confirm : '—',m.damage]
    return '<tr>'+values.map(v => '<td>'+v+'</td>').join('')+'</tr>'
  })
  return `<p>Ryu · ${data.version} · Classic inputs, facing right. All frame counts assume close range and first contact.</p>
    <div class="scroll"><table>
    <thead><tr><th>Input</th><th>Move</th><th>Start</th><th>Active</th><th>Recover</th><th>Hit</th><th>Block</th><th>Stop</th><th>Confirm</th><th>Damage</th></tr></thead>
    <tbody>${rows.join('')}</tbody></table></div>
    <p>Blue is light, yellow is medium and red is heavy. KD means knockdown. Damage is the base value. Projectiles have no fixed active duration here.</p>
    <p>Confirm includes hitstop. Use Free practice to compare recovery on hit, block and whiff. Sources disagree on heavy uppercut on block (−39 or −36). We display −39.</p>
    <p>Data from <a href="https://github.com/D4RKONION/FAT" target="_blank" rel="noreferrer">FAT</a> with <a href="https://shoryu.site/character/ryu" target="_blank" rel="noreferrer">first-contact corrections</a>${data.source.patch?.includes('dood.gg') ? ' and <a href="https://dood.gg/en/street-fighter-6/patch-notes/" target="_blank" rel="noreferrer">December updates</a>' : ''}.</p>`
}

export const help = `
  <h3>Read the commands</h3>
  <div class="legend-buttons">${['L','M','H'].map((weight,n) =>
    '<div>'+attackIcon(weight+'P')+attackIcon(weight+'K')+['Light','Medium','Heavy'][n]+'</div>').join('')}</div>
  <p>Fists are punches and feet are kicks. Read arrows from left to right. Press the attack with the last direction at the plus sign.</p>
  <h3>Play on the left</h3>
  <p>Face right. Use <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or the arrow keys for back, down and forward. Hold two directions together for a diagonal.</p>
  <ul><li><kbd>U</kbd> <kbd>I</kbd> <kbd>O</kbd> · light, medium and heavy punches</li>
  <li><kbd>J</kbd> <kbd>K</kbd> <kbd>L</kbd> · light, medium and heavy kicks</li></ul>
  <p>On touchscreens, slide one finger across the direction pad and tap attacks with another.</p>
  <p>A standard gamepad uses its D-pad or left stick. Punch with X, Y, RB and kick with A, B, RT (Xbox labels). Back resets.</p>
  <h3>Try Fireball finish</h3>
  <p>Tap <kbd>I</kbd>. About half a second later, hold <kbd>S</kbd> and tap <kbd>I</kbd>. Keep holding <kbd>S</kbd>, add <kbd>D</kbd>, release <kbd>S</kbd> and tap <kbd>O</kbd>. Slow down to 0.5× to learn the rhythm.</p>
  <h3>Read the timing</h3>
  <p>A link waits for recovery. A cancel interrupts it. The two rows show your action and the dummy’s response. A drill starts with a preview and switches to your live timing when you press a button. Drag across the meter to inspect a completed run or preview.</p>
  <p><kbd>Space</kbd> pause or resume &nbsp; <kbd>.</kbd> step one frame &nbsp; <kbd>R</kbd> reset</p>
  <p>The simulator assumes grounded normal hits at close range. Input leniency and cancel boundaries are estimates. Light chains are approximate. Distance, air hits and resources are outside this model.</p>`

export function settings(index, data) {
  return `<label>Frame data
    <select id="snapshots">${index.versions.map(v =>
      '<option '+(data.version === v ? 'selected' : '')+'>'+v+'</option>').join('')}</select></label>
    <p>Changing the snapshot restarts this drill. The December update changes standing heavy punch and kick on block.</p>
    <p>Timing runs at 60 frames per second at full speed. Use ${icon('step')} in the stage toolbar to step through a paused attempt.</p>`
}
