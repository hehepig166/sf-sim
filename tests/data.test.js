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
      assert.equal(move.range === null, !!move.projectile, id);
      assert(move.projectile || (Number.isFinite(move.range) && move.range > 0), id);
      if (move.airborne) {
        for (const field of ['total', 'recovery', 'hit', 'block']) assert.equal(move[field], null, id);
        assert.equal(move.landingRecovery, data.movement.jumpLanding, id);
        assert(move.hitstun > 0 && move.blockstun > 0, id);
        assert(move.hitRange[0] <= move.hitRange[1] && move.blockRange[0] <= move.blockRange[1], id);
        continue;
      }
      assert.equal(move.total, move.startup - 1 + (move.active ?? 1) + move.recovery, id);
      assert.equal(move.active === null, !!move.projectile, id);
      assert.equal(move.hit === null, Number.isInteger(move.knockdown), id);
      assert.equal(move.specialCancel, Number.isInteger(move.confirm), id);
      assert([move.startup, move.recovery, move.damage].every(n => Number.isInteger(n) && n > 0), id);
      if (move.grab) assert.equal(move.hitstop, 0);
      else assert(Number.isInteger(move.hitstop) && move.hitstop > 0, id);
    }
    assert.equal(Object.keys(data.moves).length, 32);
    assert.equal(Object.values(data.moves).filter(m => m.airborne).length, 6);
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
  assert.equal(m['4HP'].recovery, 26);
  assert.equal(m['4HP'].whiffRecovery, 25);
  assert.equal(m['4HP'].confirm, 17);
  assert.equal(m['6HK'].specialCancel, false);
  assert.equal(m['6HK'].airTatsuConfirm, 19);
  assert.equal(m['8MP'].airTatsuConfirm, 32);
  assert.equal(m['8MP'].specialCancel, false);
  assert.equal(m['5HP'].block, -2);
  assert.equal(m['5HK'].block, 1);
  assert.equal(m['236HP'].active, null);
  assert.equal(m['236HP'].total, 47);
  assert.equal(m['623HP'].recovery, 46);
  assert.equal(m['214LK'].knockdown, 35);
  const { blockRecovery, ...kick } = m['5HK'];
  assert.equal(blockRecovery, 22);
  const targets = structuredClone(m['5HP'].targets);
  assert.equal(targets['5HP~HK'].block, -8);
  targets['5HP~HK'].block = 3;
  assert.deepEqual(december.moves, {
    ...m, '5HP': { ...m['5HP'], targets, block: -3, blockRecovery: 19 }, '5HK': { ...kick, block: 3 },
  });
  assert.equal(december.source.sha256, october.source.sha256);
  assert.match(december.source.patch, /patch-notes/);
});

const punch = {
  numCmd: '5MP', range: 1.01, startup: 6, active: 4, recovery: '11(13)', total: '20(22)',
  onHit: 7, onBlock: -1, dmg: 600, hitstop: 11, xx: ['sp', 'su'], hcWinSpCa: 16,
};

const uppercut = {
  numCmd: '623HP', range: '1.186 (1st)', startup: 7, active: 10, recovery: '34+12', total: 62, onHit: 'KD +37',
  onBlock: -39, dmg: 1400, hitstop: '20(13)', xx: ['su3'], hcWinSpCa: 22, dmgScaling: '30% Start',
  extraInfo: [
    'Airborne on frames 9-50', 'Invincible to airborne strikes on frames 1-8',
    '600 less damage (800) on active frames 3-10',
  ],
};

test('normalization distinguishes conditional recovery, landing time and projectile startup', () => {
  const { moves } = read('ryu/2026-10-22');
  const { targets, ...single } = moves['5MP'];
  assert.deepEqual(normalize(punch), single);
  assert.deepEqual(normalize(uppercut), { ...moves['623HP'], block: -39 }); // raw source before corrections
  assert.deepEqual(normalize({
    numCmd: '236MP', projectile: true, startup: 14, recovery: 33, total: 47,
    onHit: 0, onBlock: -7, dmg: 700, hitstop: 8,
  }), moves['236MP']);
});

test('unexpected notation, split windows, missing and duplicate rows fail before publication', () => {
  for (const change of [
    { active: '2(13)2' }, { total: 99 }, { total: '20(23)' }, { onHit: 'KD +20*35' },
    { range: '?' }, { dmg: '800 (400*400)' }, { dmgScaling: '20% Combo' }, { hcWinSpCa: undefined },
  ]) assert.throws(() => normalize({ ...punch, ...change }));
  for (const normal of [{}, { first: { numCmd: '5LP' }, second: { numCmd: '5LP' } }]) {
    const stats = {
      nJump: '45 (4+38+3)', fJump: '45 (4+38+3)', bJump: '45 (4+38+3)',
      fWalk: '0.047', bWalk: '0.032', fDash: '19', bDash: '23', fDashDist: '1.252', bDashDist: '0.923',
      fJumpDist: '1.9', bJumpDist: '1.52',
    };
    const fake = JSON.stringify({ Ryu: { stats, moves: { normal } } });
    assert.throws(() => snapshot(fake, '2026-10-22', ''), /Expected one Ryu row for 5LP/);
  }
});

test('movement durations and distances are distinct and both versions agree', () => {
  const { movement } = read('ryu/2026-12-17');
  assert.deepEqual(movement, read('ryu/2026-10-22').movement);
  assert.deepEqual(movement, {
    walkForward: 0.047, walkBack: 0.032, dashForward: 19, dashBack: 23,
    dashForwardDistance: 1.252, dashBackDistance: 0.923,
    jumpPrep: 4, jumpAir: 38, jumpLanding: 3,
    jumpForwardDistance: 1.9, jumpBackDistance: 1.52, jumpHeight: 2.12,
  });
});

test('two-contact attacks preserve the inactive gap, freeze and damage of each hit', () => {
  const { moves } = read('ryu/2026-12-17');
  for (const [id, first, second, damage, stops] of [
    ['6MP', 20, 21, 600, [8, 10]], ['6HP', 20, 22, 800, [10, 12]],
    ['4HK', 10, 20, 800, [10, 12]], ['8MP', 8, 10, 700, [8, 10]],
  ]) {
    const move = moves[id];
    assert.deepEqual(move.hits.map(h => h.startup), [first, second]);
    assert.deepEqual(move.hits.map(h => h.hitstop), stops);
    assert.equal(move.hits.reduce((sum, h) => sum + h.damage, 0), damage);
    assert.equal(move.damage, damage);
  }
  const axe = {
    numCmd: '4HK', startup: '10*20', active: '5(5)3', recovery: 21, total: 43, xx: ['sp', 'su'],
    onHit: '0 (KD +14)', onBlock: -4, dmg: '800 (400*400)', hitstop: '10*12', hcWinSpCa: 37,
    hitstun: '20*24 (34)', blockstun: '14*20 (30)', range: '0.766~1.564',
  };
  assert.deepEqual(normalize(axe), moves['4HK']);
  assert.equal(moves['4HK'].range, 0.766);
  assert.equal(moves['4HK'].hit, 0);
  assert.throws(() => normalize({ ...axe, active: '5(4)3' }));
  assert.throws(() => normalize({ ...axe, dmg: '800 (400*300)' }));
});

test('jump advantage remains a range independent of the landing duration', () => {
  const row = {
    numCmd: '8HP', airmove: true, startup: 9, active: 6, onHit: '8~15', onBlock: '4~11',
    dmg: 800, hitstun: 19, blockstun: 15, hitstop: 13, range: 1.06,
  };
  assert.deepEqual(normalize(row), read('ryu/2026-12-17').moves['8HP']);
  assert.deepEqual(normalize(row, 5).hitRange, [8, 15]);
  assert.equal(normalize(row, 5).landingRecovery, 5);
  assert.throws(() => normalize({ ...row, onHit: '8' }));
  assert.throws(() => normalize({ ...row, onBlock: '11~4' }));
  assert.throws(() => normalize({ ...row, recovery: 2 }));
});

test('uppercuts keep first-contact values and use one-based, inclusive frame intervals', () => {
  for (const version of index.versions) {
    const { moves } = read('ryu/' + version);
    for (const [id, air, invulnEnd, late, recovery, stop] of [
      ['623LP', [7, 35], 14, 4, 33, 15],
      ['623MP', [8, 45], 9, 4, 42, 15],
      ['623HP', [9, 50], 8, 3, 46, 20],
    ]) {
      const m = moves[id];
      assert.deepEqual(m.airborneFrames, air);
      assert.deepEqual(m.antiAirFrames, [1, invulnEnd]);
      assert.equal(m.landingRecovery, 12);
      assert.equal(m.recovery, recovery);
      assert.equal(m.hitstop, stop);
      assert.equal(m.lateActiveFrom, late);
      assert.equal(m.lateDamage, 800);
      assert.equal(m.lateHitstop, 13);
    }
    assert.deepEqual(['623LP', '623MP', '623HP'].map(id => moves[id].block), [-23, -32, -36]);
    assert.deepEqual(Object.keys(moves).filter(id => moves[id].crossUp), ['8LK', '8MK']);
  }
});

test('conditional timing notes are read from the source and checked for drift', () => {
  const varied = normalize({
    ...uppercut, hitstop: '20(11)',
    extraInfo: ['Airborne on frames 8-50', 'Invincible to airborne strikes on frames 1-9',
      '500 less damage (900) on active frames 4-10'],
  });
  assert.deepEqual(varied.airborneFrames, [8, 50]);
  assert.deepEqual(varied.antiAirFrames, [1, 9]);
  assert.deepEqual([varied.lateActiveFrom, varied.lateDamage, varied.lateHitstop], [4, 900, 11]);
  for (const change of [
    { extraInfo: [] }, { hitstop: 20 }, { recovery: 46 }, { recovery: '33+13' },
    { extraInfo: [...uppercut.extraInfo, 'Airborne on frames 7-50'] },
    { extraInfo: uppercut.extraInfo.map(note => note.replace('3-10', '3-11')) },
  ]) assert.throws(() => normalize({ ...uppercut, ...change }));
  assert.throws(() => normalize({ numCmd: '8LK', airmove: true, active: 10, startup: 6,
    hitstop: 9, dmg: 300, range: 0.55, extraInfo: [] }), /cross-up flag/);
});
