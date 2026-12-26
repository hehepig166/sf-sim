import test, { afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { drills, policy } from '../src/drills.js'
import { Session } from '../src/engine/session.js'
import { language, setLanguage, t, noticeText } from '../src/ui/i18n.js'
import { help, moveTable, settings } from '../src/ui/dialogs.js'
import { directionIcon, notation } from '../src/ui/notation.js'

const read = name => JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)))
const index = read('index')
afterEach(() => setLanguage('en'))

test('English is the fallback and either language is selectable', () => {
  const data = read('ryu/'+index.current)
  assert.equal(language,'en')
  assert.match(settings(index,data), /value="en" selected>English/)
  setLanguage('zh-CN')
  assert.match(settings(index,data), /value="zh-CN" selected>简体中文/)
  assert.match(help(), /斗气冲刺取消/)
  assert.equal(t('New move'),'New move')
  setLanguage('unknown')
  assert.equal(language,'en')
  assert.match(help(), /Drive Rush cancel/)
})

test('Chinese covers every drill, move and target branch in both snapshots', () => {
  setLanguage('zh-CN')
  for (const drill of drills) assert.match(t(drill.title),/\p{Script=Han}/u)
  for (const version of index.versions) {
    const data = read('ryu/'+version)
    const table = moveTable(data)
    assert.match(table,/重升龙拳/)
    assert.match(table,/下蹲中脚/)
    for (const move of Object.values(data.moves)) {
      assert.ok(table.includes(t(move.name)))
      for (const entry of [move,...Object.values(move.targets ?? {})]) {
        assert.match(t(entry.name),/\p{Script=Han}/u,entry.name)
      }
    }
  }
})

test('changing language relabels an existing notice and command without changing the session', () => {
  const {moves,movement} = read('ryu/'+index.current)
  const s = new Session(moves,[],policy,'block',movement)
  s.press('5LP')
  for (let i=0;i<8;i++) s.tick()
  s.press('5LP')
  const english = notation('236HP')
  const original = JSON.stringify(s)
  assert.equal(noticeText(s.notice),'Guarded · 1f gap')
  setLanguage('zh-CN')
  assert.equal(noticeText(s.notice),'被防御 · 间隔 1 帧')
  assert.match(notation('236HP'),/aria-label="重拳"/)
  assert.match(notation('236HP'),/aria-label="前"/)
  assert.match(directionIcon(6),/aria-label="右"/)
  assert.match(notation('236HP'),/aria-label="同时按下"/)
  const paths = html => html.match(/<path [^>]*>/g)
  assert.deepEqual(paths(notation('236HP')),paths(english))
  setLanguage('en')
  assert.equal(notation('236HP'),english)
  assert.equal(JSON.stringify(s),original)
})
