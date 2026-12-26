import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { normalize, snapshot } from '../scripts/update-data.js';

const read = path => JSON.parse(readFileSync(new URL('../data/' + path + '.json', import.meta.url)));
const index = read('index');

test('each published version contains the full first-phase subset and traceable source', () => {
  assert(index.versions.includes(index.current));
  assert.equal(new Set(index.versions).size, index.versions.length);
  for (const version of index.versions) {
    const data = read('ryu/' + version);
    assert.equal(data.version, version);
    assert.equal(data.character, 'Ryu');
    assert.match(data.source.sha256, /^[a-f0-9]{64}$/);
    assert.match(data.source.commit, /^[a-f0-9]{40}$/);
    assert(data.source.url.includes(data.source.commit));
    for (const [id, move] of Object.entries(data.moves)) {
      assert.equal(move.total, move.startup - 1 + (move.active ?? 1) + move.recovery, id);
      assert.equal(move.active === null, !!move.projectile, id);
      assert.equal(move.hit === null, Number.isInteger(move.knockdown), id);
      assert.equal(move.specialCancel, Number.isInteger(move.confirm), id);
      assert([move.startup, move.recovery, move.hitstop, move.damage].every(n => Number.isInteger(n) && n > 0), id);
    }
    assert.equal(Object.keys(data.moves).length, 19);
  }
});

test('October first-contact facts and reviewed December changes stay isolated', () => {
  const october = read('ryu/2026-10-22');
  const december = read('ryu/2026-12-17');
  const m = october.moves;
  assert.equal(m['5MP'].hit, 7);
  assert.equal(m['2MP'].startup, 6);
  assert.equal(m['2MK'].confirm, 13);
  assert.equal(m['2HP'].recovery, 22);
  assert.equal(m['2HP'].whiffRecovery, 21);
  assert.equal(m['5HP'].block, -2);
  assert.equal(m['5HK'].block, 1);
  assert.equal(m['236HP'].active, null);
  assert.equal(m['236HP'].total, 47);
  assert.equal(m['623HP'].recovery, 46);
  assert.equal(m['214LK'].knockdown, 35);
  const { blockRecovery, ...kick } = m['5HK'];
  assert.equal(blockRecovery, 22);
  assert.deepEqual(december.moves, {
    ...m, '5HP': { ...m['5HP'], block: -3, blockRecovery: 19 }, '5HK': { ...kick, block: 3 },
  });
  assert.equal(december.source.sha256, october.source.sha256);
  assert.match(december.source.patch, /patch-notes/);
});

const punch = {
  numCmd: '5MP', startup: 6, active: 4, recovery: '11(13)', total: '20(22)',
  onHit: 7, onBlock: -1, dmg: 600, hitstop: 11, xx: ['sp', 'su'], hcWinSpCa: 16,
};

test('normalization distinguishes conditional recovery, landing time and projectile startup', () => {
  const { moves } = read('ryu/2026-10-22');
  assert.deepEqual(normalize(punch), moves['5MP']);
  assert.deepEqual(normalize({
    numCmd: '623HP', startup: 7, active: 10, recovery: '34+12', total: 62, onHit: 'KD +37',
    onBlock: -39, dmg: 1400, hitstop: '20(13)', xx: ['su3'], hcWinSpCa: 22, dmgScaling: '30% Start',
  }), moves['623HP']);
  assert.deepEqual(normalize({
    numCmd: '236MP', projectile: true, startup: 14, recovery: 33, total: 47,
    onHit: 0, onBlock: -7, dmg: 700, hitstop: 8,
  }), moves['236MP']);
});

test('unexpected notation, split windows, missing and duplicate rows fail before publication', () => {
  for (const change of [
    { active: '2(13)2' }, { total: 99 }, { total: '20(23)' }, { onHit: 'KD +20*35' },
    { dmg: '800 (400*400)' }, { dmgScaling: '20% Combo' }, { hcWinSpCa: undefined },
  ]) assert.throws(() => normalize({ ...punch, ...change }));
  for (const normal of [{}, { first: { numCmd: '5LP' }, second: { numCmd: '5LP' } }]) {
    const fake = JSON.stringify({ Ryu: { moves: { normal } } });
    assert.throws(() => snapshot(fake, '2026-10-22', ''), /Expected one Ryu row for 5LP/);
  }
});
