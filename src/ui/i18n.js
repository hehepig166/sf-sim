// English is the default and the fallback for new move data.
export let language = 'en'
export function setLanguage(value) {
  language = value === 'zh-CN' ? value : 'en'
}

const zh = {
  'SF Sim · Combo Trainer':'SF Sim · 连招训练',
  'Training mode':'训练模式', 'Free practice':'自由练习', 'Combo drills':'连招训练',
  'Move list':'出招表', Controls:'操作说明', 'Training settings':'训练设置',
  'Enable sound':'开启音效', 'Mute sound':'关闭音效', Fullscreen:'全屏', 'Exit fullscreen':'退出全屏',
  'Practice stage':'练习场', 'Two stick figures on a training grid':'网格练习场上的两名火柴人',
  'Drive available':'可用斗气', 'Unlimited time':'时间无限', RYU:'隆', Ryu:'隆', DUMMY:'陪练',
  'Previous drill':'上一组连招', 'Next drill':'下一组连招', Demo:'演示', Stop:'停止',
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
zh['Light Tatsumaki'] = '轻龙卷旋风脚'

export function t(english, value) {
  const text = language === 'zh-CN' && Object.hasOwn(zh,english) ? zh[english] : english
  return value === undefined ? text : text.replace('{}', () => value)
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
  driveEmpty:'Drive empty · Reset to refill', noCancel:'No Drive cancel here',
  release:'Drive cancel · Release down or back', whiff:'Whiff · Out of range',
  unsupported:'{} is outside this move set', recovering:'Recovering · {}f left at press',
  normalOnly:'Choose normal hit for {}', down:'Dummy down', guarded:'Guarded · {}f gap'
}
export function noticeText(notice) {
  return notice ? t(messages[notice.kind],notice.frames ?? notice.id) : ''
}
