// English is the default and the fallback for new move data.
export let language = 'en'
export function setLanguage(value) {
  language = value === 'zh-CN' ? value : 'en'
}

const zh = {
  'Dummy jabs during defense':'防守练习时木桩出轻拳',
  'The dummy jabs on frame 10 against a parry or Sun Veil, and on frames 10 and 22 against Drive Impact.':'格挡或日光帷幕时，木桩在第 10 帧出轻拳。斗气迸放时，木桩在第 10 和 22 帧出轻拳。',
  'Back throw · Lights {}f apart · Back + G':'后投 · 轻拳轻脚相隔 {} 帧 · 后 + G',
  'Sun Shot still active':'太阳弹仍在场上','Held':'蓄力',
  'Counter triggered':'触发反击',Parried:'格挡成功','Armor · {}/2':'霸体 · {}/2',
  throwing:'投技中',captured:'被投',crumple:'崩溃',evade:'闪避',parry:'格挡',
  'Need {} Drive bars':'需要 {} 格斗气', 'Hold forward, down or back':'请按住前、下或后方向键',
  INGRID:'英格丽德', Ingrid:'英格丽德', Character:'角色', 'Change character':'切换角色',
  'Sun Crests':'太阳纹章', 'Starting crests':'初始太阳纹章', charge:'蓄力',
  'Changing character, crests or frame data resets practice.':'切换角色、初始纹章或帧数数据版本会重置练习。',
  'Crouching punch into Sun Rise':'下中拳接日升踢','Standing kick into Sun Flare':'站中脚接太阳耀斑',
  'Heavy punch into Sun Flare':'下重拳接太阳耀斑','Crouching jab chain':'下轻拳连打',
  'Low light starter':'下轻脚起手','Heavy kick link':'站重脚目押',
  'Heel Kick into Sun Rise':'俏丽踵击接日升踢','Medium punch link':'中拳目押',
  'Heel Kick into Sun Flare':'俏丽踵击接太阳耀斑','Uppercut into Sun Rise':'上勾拳接日升踢',
  'OD Sun Rise finish':'OD 日升踢收尾','OD Sun Shot finish':'OD 太阳弹收尾',
  'Sun Flare into Cosmic Ray':'太阳耀斑接宇宙射线','OD Sun Shot into Cosmic Ray':'OD 太阳弹接宇宙射线',
  'OD Sun Rise into Cosmic Ray':'OD 日升踢接宇宙射线','Low kick into Sun Flare':'下中脚接太阳耀斑',
  'Heavy beam into forward teleport':'重激光接前瞬移','OD beam into hip drop':'OD 激光接下瞬移',
  'Air beam in {}f':'{} 帧后可接空中光束','Air beam now':'现在接空中光束','Air follow-up':'空中追击',
  'Drive Rush · queued {}':'绿冲 · 已输入{}',
  'Link in {}f':'{} 帧后目押','Link now · {}f':'现在目押 · 剩 {} 帧',
  'Down teleport needs OD with 2 crests':'下瞬移需接在 2 枚纹章的 OD 激光后',
  'Need 2 crests for heavy or 1 for OD':'重激光需 2 枚纹章，OD 需 1 枚',
  'Use forward teleport after a 3-hit beam':'三段激光后接前瞬移',
  'Heel Kick into Shining Sun':'俏丽踵击接耀日',
  'Low kick into Sun Rise':'下中脚接日升踢', 'Light kick link':'目押接轻脚',
  'Three jabs into Sun Rise':'三轻拳接日升踢', 'Light chain into a link':'轻拳连打接目押',
  'Sun Flare cancel':'太阳耀斑取消', 'Pretty Heel Kick':'俏丽踵击', 'Glowing Touch':'闪光触击',
  'Luminous Uppercut':'辉光上勾拳', 'Sun Bright':'日光闪耀', 'Halo Flight':'光环飞跃',
  'Glowing Touch 1':'闪光触击 · 第一击','Glowing Touch 2':'闪光触击 · 第二击',
  'Luminous Uppercut 1':'辉光上勾拳 · 第一击','Luminous Uppercut 2':'辉光上勾拳 · 第二击',
  Throw:'投技','Forward throw':'前投','Back throw':'后投',
  'Shoulder Throw':'背负投','Somersault Throw':'巴投',
  'Satellite Leap':'卫星跳跃','Strange Knuckle':'奇异拳','Gravity Drop':'重力坠击',
  'Drive Impact: Twinkle Kick':'斗气迸放 · 闪耀踢','Drive Reversal: Odd Flight':'斗气反击 · 奇异飞行',
  'Drive Parry':'斗气格挡', Taunt:'挑衅', 'Sun Veil':'日光帷幕','OD Sun Veil':'OD 日光帷幕',
  'Vanishing Sun (forward)':'瞬移 · 前','Vanishing Sun (air)':'瞬移 · 空中','Vanishing Sun (backward)':'瞬移 · 后',
  'Shining Sun':'耀日','Order of the Sun':'太阳敕令','Cosmic Ray':'宇宙射线','Cosmic Ray (Critical Art)':'宇宙射线（CA）',
  'Sunburst Beam':'日爆光束','Sunburst Blow':'日爆冲击','Sun Octopus':'太阳章鱼',
  'Monoid Low Dive':'莫诺伊德 · 俯冲','Monoid Overhead Hammer':'莫诺伊德 · 锤击',
  'Monoid Star Thrust':'莫诺伊德 · 星突','Monoid Beam':'莫诺伊德 · 光束',
  'Monoid Aerial Strike':'莫诺伊德 · 空中攻击','Monoid Super':'莫诺伊德 · 超必杀',
  Normals:'普通技', 'Command normals':'特殊技', 'Target combos':'派生连击', Throws:'投技',
  Drive:'斗气', Specials:'必杀技', 'Super Arts':'超必杀技', Monoid:'莫诺伊德',
  'All moves':'全部招式', 'In practice':'可练习', 'Data only':'仅供查阅', 'Search moves or inputs':'搜索招式或指令',
  'No matching moves':'未找到招式', 'Move category':'招式分类', 'Clip gallery':'原始动画参考',
  'Estimated boxes':'判定框估算', Attack:'攻击框', Hurt:'受击框', Body:'碰撞框', 'Move frame':'招式帧数',
  'Frame details':'详细帧数', 'Previous frame':'上一帧', 'Next frame':'下一帧', Play:'播放',
  Move:'招式', Input:'指令', Hit:'命中', Damage:'伤害', Total:'总帧数', Range:'距离', Confirm:'确认', Cancels:'取消',
  'Solar Burst · Neutral or forward jump, F{}':'空中耀斑 · 原地跳或前跳，第 {} 帧', 'Any punch':'任意拳', 'Any kick':'任意脚',
  'SF Sim · Combo Trainer':'SF Sim · 连招训练',
  'Training mode':'训练模式', 'Free practice':'自由练习', 'Combo drills':'连招训练',
  'Move list':'出招表', Controls:'操作说明', 'Training settings':'训练设置',
  'Enable sound':'开启音效', 'Mute sound':'关闭音效', Fullscreen:'全屏', 'Exit fullscreen':'退出全屏',
  'Practice stage':'练习场', 'Two stick figures on a training grid':'网格练习场上的两名火柴人',
  'Drive available':'可用斗气', 'Unlimited time':'时间无限', RYU:'隆', Ryu:'隆', DUMMY:'陪练',
  'Choose drill':'选择连招', 'Previous drill':'上一组连招', 'Next drill':'下一组连招', Demo:'演示', Stop:'停止',
  'Input history':'输入记录', 'Clear input history':'清空输入记录', 'Clear inputs':'清空输入',
  Inputs:'输入', Frames:'帧数', Pad:'按键', 'Frame meter':'帧数表', 'Input pad':'虚拟按键',
  Startup:'启动', Active:'持续', Hitstop:'顿帧', Recovery:'收招', Stun:'硬直',
  'Inspect demo frame':'查看演示帧', 'Scrub the demo frame by frame':'拖动逐帧查看演示',
  'Pause and inspect the timeline':'暂停并查看时间轴', 'Perform a move to view its frames':'出招后可查看帧数',
  Directions:'方向键', Attacks:'攻击键', 'Drive cancel':'斗气冲刺取消',
  Pause:'暂停', 'Pause (Space)':'暂停 (Space)', Resume:'继续', 'Advance one frame (.)':'前进一帧 (.)', 'Advance one frame':'前进一帧',
  'Playback speed':'播放速度', Reset:'重置', 'Reset attempt (R)':'重置练习 (R)',
  'Dummy behavior':'陪练行为', 'First contact':'首次接触', 'Normal hit':'普通命中',
  'Counter hit':'打康', 'Punish counter':'确反', Block:'防御', 'Hold right':'按住右', 'Hold left':'按住左',
  Whiff:'挥空', 'Drive Rush hit':'绿冲命中', 'Burnout block':'力竭防御',
  'Input history (H)':'输入记录 (H)', 'Frame meter (F)':'帧数表 (F)', 'Input pad (P)':'虚拟按键 (P)',
  Close:'关闭', 'Frame data':'帧数数据版本', 'Show practice boxes (B)':'显示判定框 (B)',

  'Low kick cancel':'下中脚取消', 'Medium link':'中拳目押', 'Fireball finish':'波动拳收尾',
  'Spinning finish':'旋风脚收尾', 'Uppercut finish':'升龙拳收尾', 'High double strike':'上段二连击',
  'Light chain':'轻攻击连打', 'Uppercut link':'目押接升龙',
  'Special cancel':'必杀技取消', Link:'目押', 'Target combo':'派生连击', 'Drive Rush':'斗气冲刺',
  Cancel:'取消', Chain:'连打', Target:'派生', '{}f startup':'启动 {} 帧',
  'Cross-up blocked':'逆向被防', 'Cross-up':'逆向命中', '{}f early':'早了 {} 帧', '{}f late':'晚了 {} 帧',
  'Missed window':'错过输入时机', 'Off route · Expected {}':'出招有误 · 应为{}',
  'unsupported move':'未支持的招式', 'Combo complete':'连招完成', 'Guarded gap':'连招中断 · 对手已防御',
  'Cancel open · {}f':'可取消 · 剩余 {} 帧', 'Drive cancel · −3 bars':'绿冲取消 · 消耗 3 格斗气',
  '{}f skipped':'跳过 {} 帧', HIT:'连击', HITS:'连击', DMG:'伤害',
  'Drive empty · Reset to refill':'斗气不足 · 重置可补满', 'No Drive cancel here':'当前无法绿冲取消',
  'Drive cancel · Release down or back':'绿冲取消 · 松开下或后方向键', 'Whiff · Out of range':'挥空 · 超出距离',
  '{} is outside this move set':'暂不支持招式 {}', 'Recovering · {}f left at press':'按下时还剩 {} 帧收招',
  'Choose normal hit for {}':'请为 {} 选择普通命中', 'Dummy down':'陪练已倒地', 'Guarded · {}f gap':'被防御 · 间隔 {} 帧',
  Paused:'已暂停', Replay:'回放', Crouch:'蹲下', Ready:'就绪', ready:'就绪',
  startup:'启动', active:'持续', hitstop:'顿帧', recovery:'收招', hitstun:'受击硬直',
  blockstun:'防御硬直', knockdown:'倒地', rush:'斗气冲刺', takeoff:'起跳', jump:'空中', land:'落地',
  dash:'冲刺', walk:'走动', 'Demo preview':'演示预览', '{}f to act':'{} 帧后可行动', KD:'击倒',

  'Collarbone Breaker':'锁骨割', 'Solar Plexus Strike':'鸠尾碎', 'Whirlwind Kick':'旋风脚',
  'Short Uppercut':'上勾拳', 'Axe Kick':'踵落', 'High Double Strike':'上段二连击',
  'Fuwa Triple Strike':'不破三连击', 'Fuwa Triple Strike · kick':'不破三连击 · 第二击',
  'Fuwa Triple Strike · finish':'不破三连击 · 第三击',
  'Unable to load the trainer.':'无法加载训练器。', 'Could not read {}':'无法读取 {}',
  'Unlisted data version':'未知的数据版本',
  plus:'同时按下', Neutral:'回中', 'down-back':'左下', down:'下', 'down-forward':'右下',
  back:'左', forward:'右', 'up-left':'左上', up:'上', 'up-right':'右上',
  Light:'轻', Medium:'中', Heavy:'重', '{}f':'{} 帧',
  'relative back':'后', 'relative forward':'前', 'relative down-back':'斜下后', 'relative down-forward':'斜下前'
}
for (const weight of ['Light','Medium','Heavy']) {
  for (const [kind,word] of [['Punch','拳'],['Kick','脚']]) {
    const button = zh[weight]+word
    zh[weight+' '+kind.toLowerCase()] = button
    for (const [pose,prefix] of [['Standing','站立'],['Crouching','下蹲'],['Jumping','跳跃']]) {
      zh[pose+' '+weight+' '+kind] = prefix+button
    }
  }
  zh[weight+' Hadoken'] = zh[weight]+'波动拳'
  zh[weight+' Shoryuken'] = zh[weight]+'升龙拳'
}
for (const [name,cn] of [['Sun Shot','太阳弹'],['Sun Flare','太阳耀斑'],['Solar Burst','空中耀斑'],['Sun Rise','日升踢']]) {
  for (const strength of ['LP','MP','HP','LK','MK','HK','OD']) {
    const prefix = {L:'轻',M:'中',H:'重',O:'OD '}[strength[0]]
    const key = strength+' '+name
    zh[key] = prefix+cn
    for (const n of [1,2]) zh[key+' ('+n+' stock)'] = zh[key]+'（'+n+' 枚纹章）'
  }
}
zh['Light Tatsumaki'] = '轻龙卷旋风脚'

export function t(english, value) {
  const text = language === 'zh-CN' && Object.hasOwn(zh,english) ? zh[english] : english
  return value === undefined ? text : text.replace('{}', () => value)
}

export function moveLabel(move) {
  const name = t(move.name)
  if (move.sunShot) {
    const variant = move.shotId ? ' · '+t({L:'Light',M:'Medium',H:'Heavy'}[move.shotId[3]]) : ''
    return name+variant+(move.heldShot ? ' · '+t('Held') : '')
  }
  if (!move.grab && move.category!=='throw') return name
  return t(move.backThrow || move.id==='4LPLK' ? 'Back throw' : 'Forward throw')+' · '+name
}

// Save the original strings once. Only update marked text and accessibility
// attributes, leaving icon elements, input values and listeners in place.
export function pageTranslator(root) {
  const bindings = []
  for (const el of root.querySelectorAll('[data-i18n]')) {
    for (const node of el.childNodes) {
      if (node.nodeType !== 3 || !node.data.trim()) continue
      const english = node.data.trim()
      bindings.push(() => { node.data = t(english) })
    }
  }
  for (const attr of ['title','aria-label']) {
    for (const el of root.querySelectorAll('['+attr+']')) {
      const english = el.getAttribute(attr)
      bindings.push(() => el.setAttribute(attr,t(english)))
    }
  }
  return () => {
    root.documentElement.lang = language
    for (const update of bindings) update()
  }
}

const messages = {
  early:'{}f early',late:'{}f late',beamCrests:'Need 2 crests for heavy or 1 for OD',
  beamForward:'Use forward teleport after a 3-hit beam',beamDown:'Down teleport needs OD with 2 crests',
  airWindow:'Solar Burst · Neutral or forward jump, F{}',
  backThrowLate:'Back throw · Lights {}f apart · Back + G',
  shotActive:'Sun Shot still active',
  driveLow:'Need {} Drive bars',vanishDirection:'Hold forward, down or back',
  driveEmpty:'Drive empty · Reset to refill', noCancel:'No Drive cancel here',
  release:'Drive cancel · Release down or back', whiff:'Whiff · Out of range',
  unsupported:'{} is outside this move set', recovering:'Recovering · {}f left at press',
  normalOnly:'Choose normal hit for {}', down:'Dummy down', guarded:'Guarded · {}f gap'
}
export function noticeText(notice) {
  return notice ? t(messages[notice.kind],notice.frames ?? notice.id) : ''
}
