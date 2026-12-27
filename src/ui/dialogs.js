import { notation, attackIcon } from './notation.js'
import { inspectorMarkup } from './inspector.js'
import { icon } from './icons.js'
import { language, moveLabel, t } from './i18n.js'

export const signed = value => value == null ? t('KD') : value > 0 ? '+' + value : String(value)

export function moveTable(data) {
  if (data.reference) return inspectorMarkup(data)
  const cn = language === 'zh-CN'
  const rows = Object.entries(data.moves).map(([id,m]) => {
    const advantage = key => m.airborne ? m[key+'Range'].map(signed).join('…') : signed(m[key])
    const active = m.hits?.map(hit => hit.active).join(' + ') ?? m.active ?? '—'
    const stop = m.hits?.map(hit => hit.hitstop).join(' + ') ?? m.hitstop
    const land = cn ? '落地 '+m.landingRecovery : m.landingRecovery+' land'
    const values = [notation(id),moveLabel(m),m.startup,active,m.airborne ? land : m.recovery,
      m.grab ? t('KD')+' +'+m.knockdown : advantage('hit'),m.grab ? '—' : advantage('block'),stop,
      m.specialCancel ? m.confirm : '—',m.damage]
    return '<tr>'+values.map(v => '<td>'+v+'</td>').join('')+'</tr>'
  })
  const columns = cn ? ['指令','招式','启动','持续','收招','命中','被防','顿帧','确认','伤害']
    : ['Input','Move','Start','Active','Recover','Hit','Block','Stop','Confirm','Damage']
  const patch = data.source.patch?.includes('dood.gg')
  return `<p>${t('Ryu')} · ${data.version} · ${cn ? '经典操作，面向右侧。帧数以近距离、首个有效帧命中为准。' : 'Classic inputs, facing right. All frame counts assume close range and first contact.'}</p>
    <div class="scroll"><table>
    <thead><tr>${columns.map(label => '<th>'+label+'</th>').join('')}</tr></thead>
    <tbody>${rows.join('')}</tbody></table></div>
    <p>${cn ? '跳跃攻击的有利帧数取决于命中高度。多段攻击会分段列出持续帧和顿帧。' : 'Jump advantage depends on contact height. Separate active and stop values show each strike.'}</p>
    <h3>${cn ? '派生连击' : 'Target combos'}</h3>
    <div class="targets">${notation('5HP')} › ${notation('5HK')} ${t('High Double Strike')}</div>
    <div class="targets">${notation('5MP')} › ${notation('5LK')} › ${notation('5HK')} ${t('Fuwa Triple Strike')}</div>
    <p>${cn ? '蓝色为轻，黄色为中，红色为重。伤害为基础值。飞行道具没有固定的持续帧数。' : 'Blue is light, yellow is medium and red is heavy. KD means knockdown. Damage is the base value. Projectiles have no fixed active duration here.'}</p>
    <p>${cn ? '确认时间包含顿帧。可在自由练习中比较命中、被防和挥空的收招时间。升龙拳收招包含 12 帧落地硬直。重升龙拳采用' : 'Confirm includes hitstop. Use Free practice to compare recovery on hit, block and whiff. Uppercut recovery includes 12 landing frames. Heavy uppercut uses '}<a href="https://dood.gg/en/street-fighter-6/ryu/Shoryuken/" target="_blank" rel="noreferrer">${cn ? '被防 −36 帧' : '−36 on block'}</a>${cn ? '。' : '.'}</p>
    <p>${cn ? '数据来自 ' : 'Data from '}<a href="https://github.com/D4RKONION/FAT" target="_blank" rel="noreferrer">FAT</a>${cn ? '，已结合' : ' with '}<a href="https://shoryu.site/character/ryu" target="_blank" rel="noreferrer">${cn ? '首帧命中修正' : 'first-contact corrections'}</a>${patch ? `${cn ? '和' : ' and '}<a href="https://dood.gg/en/street-fighter-6/patch-notes/" target="_blank" rel="noreferrer">${cn ? '十二月更新' : 'December updates'}</a>` : ''}${cn ? '。' : '.'}</p>`
}

export function help(character) {
  const system = `<div class="ingrid-buttons">${[
    ['5LPLK','G','Forward throw','前投'],
    ['4LPLK','← + G','Back throw · reverse after switching sides','后投 · 换边后按相反方向'],
    ...(character==='Ingrid' ? [
    ['5HPHK','T','Drive Impact','斗气迸放'],
    ['5MPMK','I + K','Drive Parry · hold both','斗气格挡 · 同时按住'],
    ['6KKK','Y','Vanishing Sun · forward, down or back','瞬移 · 前、下或后方向'],
    ['22K','J','Sun Veil · any kick, two for OD','日光帷幕 · 任意脚，双脚为 OD'],
    ['236P','U / I / O','Sun Shot · hold light or medium 17f, heavy 15f','太阳弹 · 轻中拳按住 17 帧，重拳 15 帧'],
    ['236PP','U + I','OD Sun Shot · LP+MP short, LP+HP long, MP+HP high','OD 太阳弹 · 轻中近停，轻重远停，中重斜上'],
    ['236KK','J + K','OD Sun Rise · any two kicks','OD 日升踢 · 任意双脚'],
    ['236236K','K','Shining Sun · hold a kick for 30 or 60 frames','耀日 · 按住脚 30 或 60 帧'],
    ['236236P','I','Cosmic Ray · any punch','宇宙射线 · 任意拳'],
    ['214PP','U + I','OD Sun Flare · any two punches','OD 太阳耀斑 · 任意双拳']
    ] : [])
  ].map(([id,key,en,zh])=>'<div>'+notation(id)+'<kbd>'+key+'</kbd><span>'+(language==='zh-CN'?zh:en)+'</span></div>').join('')}</div>`
  const legend = `<div class="legend-buttons">${['L','M','H'].map((weight,n) =>
    '<div>'+attackIcon(weight+'P')+attackIcon(weight+'K')+t(['Light','Medium','Heavy'][n])+'</div>').join('')}</div>`
  if (language === 'zh-CN') return `
    <h3>指令读法</h3>
    ${legend}
    <p>拳头代表拳，脚掌代表脚。按从左到右的顺序输入方向。加号两侧的方向和攻击键要同时按下。</p>
    <h3>移动与攻击</h3>
    <p>使用 <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> 或方向键移动。上跳，下蹲，连续按两次左或右冲刺。同时按住两个方向可输入斜向。换边后，招式的左右方向随之反转。</p>
    <ul><li><kbd>U</kbd> <kbd>I</kbd> <kbd>O</kbd> · 轻拳、中拳、重拳</li>
    <li><kbd>J</kbd> <kbd>K</kbd> <kbd>L</kbd> · 轻脚、中脚、重脚</li></ul>
    ${system}
    <p>斗气冲刺取消（绿冲取消）可在回中或按住前方向时按 <kbd>Shift</kbd> 或同时按中拳和中脚，也可连按两次前。每次消耗 3 格斗气，重置可补满。</p>
    <p>触屏操作时，一指在方向区滑动，另一指点按攻击键。标准手柄用方向键或左摇杆移动，X/Y/RB 出拳，A/B/RT 出脚，LB 绿冲取消，Back 重置。</p>
    <h3>练习</h3>
    <p><kbd>H</kbd> 输入记录 &nbsp; <kbd>F</kbd> 帧数表 &nbsp; <kbd>P</kbd> 虚拟按键 &nbsp; <kbd>B</kbd> 判定框</p>
    <p><kbd>Space</kbd> 暂停 &nbsp; <kbd>.</kbd> 前进一帧 &nbsp; <kbd>R</kbd> 重置</p>
    <p>左侧数字表示按住的帧数，最新输入在上方。空心圆表示回中。目押要等上一招收招，取消则可提前中断。打开帧数表可查看输入时机，拖动时间轴可逐帧查看演示或回放。</p>
    <p>距离、飞行道具的移动、空中命中、输入缓冲和取消时机均为估算值。</p>`
  return `
    <h3>Read the commands</h3>
    ${legend}
    <p>Fists are punches and feet are kicks. Read arrows from left to right. Press the attack with the last direction at the plus sign.</p>
    <h3>Movement and attacks</h3>
    <p>Move with <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or the arrows. Up jumps, down crouches. Double-tap left or right to dash. Hold two directions for a diagonal. Motions reverse after crossing sides.</p>
    <ul><li><kbd>U</kbd> <kbd>I</kbd> <kbd>O</kbd> · light, medium and heavy punches</li>
    <li><kbd>J</kbd> <kbd>K</kbd> <kbd>L</kbd> · light, medium and heavy kicks</li></ul>
    ${system}
    <p>For a Drive Rush cancel, press <kbd>Shift</kbd> or both medium buttons at neutral or forward. Double-tapping forward also works. Each cancel costs three bars. Reset refills them.</p>
    <p>Slide on the direction pad and tap attacks with another finger. On a standard gamepad, use the D-pad or left stick, X/Y/RB for punches, A/B/RT for kicks, LB for Drive cancel and Back to reset.</p>
    <h3>Practice</h3>
    <p><kbd>H</kbd> inputs &nbsp; <kbd>F</kbd> frame meter &nbsp; <kbd>P</kbd> input pad &nbsp; <kbd>B</kbd> boxes</p>
    <p><kbd>Space</kbd> pause &nbsp; <kbd>.</kbd> step one frame &nbsp; <kbd>R</kbd> reset</p>
    <p>The left column counts held frames, newest first. A circle means neutral. A link waits for recovery. A cancel interrupts it. Turn on Frames for timing windows, then drag the meter to inspect a demo or attempt.</p>
    <p>Spacing, projectile travel, air contact, input buffers and cancel boundaries are estimates.</p>`
}

export function settings(index, data) {
  const cn = language === 'zh-CN'
  return `<label>${cn ? '语言 / Language' : 'Language / 语言'}
    <select id="language">
      <option lang="en" value="en"${cn ? '' : ' selected'}>English</option>
      <option lang="zh-CN" value="zh-CN"${cn ? ' selected' : ''}>简体中文</option>
    </select></label>
    <label>${t('Character')}<select id="fighter">
      <option value="ryu"${data.character==='Ryu'?' selected':''}>${t('Ryu')}</option>
      <option value="ingrid"${data.character==='Ingrid'?' selected':''}>${t('Ingrid')}</option>
    </select></label>
    ${data.character==='Ingrid' ? '<label>'+t('Starting crests')+'<select id="initial-crests">'+[0,1,2,3,4].map(n=>'<option>'+n+'</option>').join('')+'</select></label>':''}
    ${data.character==='Ingrid' ? '<label>'+t('Dummy jabs during defense')+'<input type="checkbox" id="dummy-jab"></label>':''}
    <label>${cn?'自由练习间距':'Free practice distance'}<select id="reset-gap">
      <option value="0">${cn?'近距离':'Close'}</option>
      <option value="410">${cn?'中距离':'Mid-range'}</option>
      <option value="750">${cn?'远距离':'Far'}</option>
      <option value="corner">${cn?'墙角':'Corner'}</option>
    </select></label>
    <label>${cn?'斗气恢复':'Drive recovery'}<select id="drive-mode">
      <option value="refill">${cn?'连段结束自动补满':'Refill after combo'}</option>
      <option value="gradual">${cn?'自动恢复':'Gradual recovery'}</option>
      <option value="infinite">${cn?'始终满格':'Always full'}</option>
      <option value="manual">${cn?'仅重置时补满':'Reset only'}</option>
    </select></label>
    <label>${t('Frame data')}
    <select id="snapshots">${index.versions.map(v =>
      '<option '+(data.version === v ? 'selected' : '')+'>'+v+'</option>').join('')}</select></label>
    <label>${t('Show practice boxes (B)')}<input type="checkbox" id="boxes"></label>
    <p>${cn ? '红色表示攻击判定框，蓝色表示受击框，灰色表示碰撞框，橙色表示发生接触。判定框为火柴人模型的估算值。' : 'Red shows melee attacks, blue shows vulnerable areas and gray shows body spacing. Orange marks contact. These are estimates for the stick figures.'}</p>
    ${data.character==='Ingrid' ? '<p>'+t('The dummy jabs on frame 10 against a parry or Sun Veil, and on frames 10 and 22 against Drive Impact.')+'</p>':''}
    <p>${data.character==='Ingrid' ? t('Changing character, crests or frame data resets practice.') : cn ? '切换帧数数据版本会重置当前练习。十二月版本调整了站立重拳和站立重脚被防时的帧数。' : 'Changing the snapshot restarts this drill. The December update changes standing heavy punch and kick on block.'}</p>
    <p>${cn ? `正常速度为每秒 60 帧。暂停后，点按下方工具栏的 ${icon('step')} 可前进一帧。` : `Timing runs at 60 frames per second at full speed. Use ${icon('step')} in the stage toolbar to step through a paused attempt.`}</p>`
}
