// Regenerate a pinned frame snapshot. New dates are staged for review, never activated here.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const commands = [
  '5LP', '5MP', '5HP', '5LK', '5MK', '5HK',
  '2LP', '2MP', '2HP', '2LK', '2MK', '2HK',
  '6MP', '6HP', '6HK', '4HP', '4HK',
  '8LP', '8MP', '8HP', '8LK', '8MK', '8HK',
  '236LP', '236MP', '236HP', '623LP', '623MP', '623HP', '214LK',
  'LPLK', '4LPLK',
];
const unique = {
  '6MP': 'Collarbone Breaker', '6HP': 'Solar Plexus Strike', '6HK': 'Whirlwind Kick',
  '4HP': 'Short Uppercut', '4HK': 'Axe Kick',
};
const strength = { L: 'Light', M: 'Medium', H: 'Heavy' };
const special = { 236: 'Hadoken', 623: 'Shoryuken', 214: 'Tatsumaki' };
const file = version => new URL(`../data/ryu/${version}.json`, import.meta.url);
const url = commit =>
  `https://raw.githubusercontent.com/D4RKONION/FAT/${commit}/src/js/constants/framedata/SF6FrameData.json`;

function nameFor(id) {
  if (unique[id]) return unique[id];
  const motion = id.slice(0, -2);
  const weight = strength[id.at(-2)];
  if (special[motion]) return `${weight} ${special[motion]}`;
  const position = { 5: 'Standing', 2: 'Crouching', 8: 'Jumping' }[motion];
  return `${position} ${weight} ${id.endsWith('P') ? 'Punch' : 'Kick'}`;
}

// These are conditional values for known moves, not a general notation parser.
function pair(value, allowed, field) {
  if (Number.isInteger(value)) return [value];
  const match = allowed && /^(\d+)\((\d+)\)$/.exec(value);
  assert(match, `Unrecognized ${field}: ${value}`);
  return [+match[1], +match[2]];
}

function capture(value, pattern, label) {
  const parts = pattern.exec(value);
  assert(parts, `Unrecognized ${label}: ${value}`);
  return parts.slice(1).map(Number);
}

// Only four reviewed two-contact attacks are in scope. Each hit starts on
// the original move's clock. The clock pauses during the preceding hitstop.
function twoHits(row) {
  const id = row.numCmd;
  const axe = id === '4HK';
  const [first, second] = axe
    ? capture(row.startup, /^(\d+)\*(\d+)$/, id)
    : [row.startup];
  const windows = axe
    ? capture(row.active, /^(\d+)\((\d+)\)(\d+)$/, id)
    : capture(row.active, /^(\d+)\*(\d+)$/, id);
  const [a, b] = [windows[0], windows.at(-1)];
  const gap = axe ? windows[1] : 0;
  if (axe) assert.equal(first + a + gap, second, '4HK active windows');
  const [damage, left, right] = capture(row.dmg, /^(\d+) \((\d+)\*(\d+)\)$/, id);
  assert.equal(left + right, damage, `${id} damage`);
  const stop = capture(row.hitstop, /^(\d+)\*(\d+)$/, id);
  const stun = /^(\d+)\*(\d+) \((\d+)\)$/;
  const hitstun = capture(row.hitstun, stun, id);
  const blockstun = capture(row.blockstun, stun, id);
  for (const values of [hitstun, blockstun]) {
    assert.equal(values[2], values[1] + a + gap, `${id} combined stun`);
  }
  const hits = [0, 1].map(i => ({
    startup: i ? first + a + gap : first,
    active: i ? b : a, damage: i ? right : left,
    hitstop: stop[i], hitstun: hitstun[i], blockstun: blockstun[i],
  }));
  assert(hits.every(hit => Object.values(hit).every(n => Number.isInteger(n) && n > 0)), id);
  return { hits, startup: first, active: a + gap + b, damage, hitstop: stop[0] };
}

function reach(row, projectile) {
  if (projectile) return null;
  if (typeof row.range === 'number') return row.range;
  if (row.numCmd.startsWith('623')) return capture(row.range, /^(\d+(?:\.\d+)?) \(1st\)$/, row.numCmd)[0];
  const [start, end] = capture(row.range, /^(\d+(?:\.\d+)?)~(\d+(?:\.\d+)?)$/, row.numCmd);
  assert(end >= start, 'Unexpected reach ordering');
  return start;
}

// FAT describes the regular uppercuts' timing exceptions in prose. Require
// one matching fact of each kind so changes cannot silently erase a window.
function uppercut(row, landing) {
  const id = row.numCmd;
  assert(landing && Array.isArray(row.extraInfo), `${id} requires split recovery and timing notes`);
  function note(pattern, label) {
    const entries = row.extraInfo.filter(text => pattern.test(text));
    assert.equal(entries.length, 1, `${id} ${label}`);
    return capture(entries[0], pattern, id);
  }
  const airborneFrames = note(/^Airborne on frames (\d+)-(\d+)\b/i, 'airborne window');
  const antiAirFrames = note(/^Invincible to airborne strikes on frames (\d+)-(\d+)\b/i, 'anti-air window');
  const [loss, lateDamage, lateActiveFrom, last] =
    note(/^(?:Deals )?(\d+) less damage \((\d+)\) on active frames (\d+)-(\d+)\b/i, 'late hit');
  const [, lateHitstop] = pair(row.hitstop, true, `${id} hitstop`);
  const landingRecovery = Number(landing[2]);
  assert(landingRecovery > 0 && airborneFrames[1] + landingRecovery === row.total, `${id} landing`);
  for (const [start, end] of [airborneFrames, antiAirFrames]) {
    assert(start >= 1 && start <= end && end <= row.total, `${id} frame window`);
  }
  assert(lateActiveFrom > 1 && lateActiveFrom <= last && last === row.active, `${id} late active frames`);
  assert(lateDamage > 0 && row.dmg - loss === lateDamage && lateHitstop > 0, `${id} late properties`);
  return { airborneFrames, antiAirFrames, landingRecovery, lateActiveFrom, lateDamage, lateHitstop };
}

export function normalize(row, jumpLanding = 3) {
  const { numCmd: id, xx = [] } = row;
  assert(commands.includes(id), `Unsupported move ${id}`);
  if (id.endsWith('LPLK')) {
    const { moveName: name, startup, active, recovery, total, range } = row;
    assert.equal(row.moveType, 'throw');
    assert.equal(row.atkLvl, 'T');
    assert.equal(startup - 1 + active + recovery, total, id);
    assert([startup, active, recovery, total, range].every(v => Number.isFinite(v) && v > 0), id);
    assert(row.hitstop == null && row.onBlock == null && !xx.length, id);
    const [damage, punishDamage] = capture(row.dmg, /^(\d+)\((\d+)\)$/, id);
    const [knockdown] = capture(row.onHit, /^KD \+(\d+)$/, id);
    assert.equal(row.onPC, 'HKD +' + knockdown, id);
    return { name, startup, active, recovery, total, range, damage, punishDamage, knockdown,
      grab: true, backThrow: id === '4LPLK', hit: null, block: null, hitstop: 0,
      specialCancel: false, confirm: null, starterPenalty: 0 };
  }
  const projectile = id.startsWith('236');
  const airborne = id.startsWith('8');
  assert.equal(!!row.airmove, airborne, `${id} airborne`);
  assert.equal(!!row.projectile, projectile, `${id} projectile`);
  assert(Array.isArray(xx) && xx.every(x => ['ch', 'sp', 'su', 'su3'].includes(x)), `${id} cancel type`);
  const specialCancel = xx.includes('sp') && !airborne;
  const confirm = specialCancel ? row.hcWinSpCa : null;
  assert(!specialCancel || (Number.isInteger(confirm) && confirm > 0), `${id} special confirm`);
  const penalty = /^(\d+)% Start$/.exec(row.dmgScaling);
  assert(row.dmgScaling === undefined || (penalty && +penalty[1] <= 100), `${id} unexpected scaling`);

  const strike = ['6MP', '6HP', '4HK', '8MP'].includes(id) ? twoHits(row) : {
    startup: row.startup, active: row.active ?? null, damage: row.dmg,
    hitstop: pair(row.hitstop, id.startsWith('623'), `${id} hitstop`)[0],
  };
  const { startup, active, hitstop, damage } = strike;
  assert(projectile ? active === null : Number.isInteger(active) && active > 0,
    `${id} expected a reviewed active window or projectile`);
  assert([startup, hitstop, damage].every(n => Number.isInteger(n) && n > 0), `${id} timing/damage`);
  const move = {
    name: nameFor(id), ...strike, range: reach(row, projectile),
    specialCancel, confirm, starterPenalty: penalty ? +penalty[1] : 0,
  };
  assert(projectile || (Number.isFinite(move.range) && move.range > 0), `${id} range`);
  if (projectile) move.projectile = true;
  if (xx.includes('ch')) move.chain = true;
  if (id === '6HK') [move.airTatsuConfirm] = capture(row.hcWinSpCa, /^\*(\d+)$/, id);
  if (id === '8MP') [move.airTatsuConfirm] = capture(row.hcWinSpCa, /^(\d+) total$/, id);

  if (airborne) {
    const crossUp = row.extraInfo?.some(text => /^cross-up$/i.test(text)) ?? false;
    assert.equal(crossUp, id === '8LK' || id === '8MK', `${id} cross-up flag needs review`);
    if (crossUp) move.crossUp = true;
    // Height determines recovery and advantage. Preserve the listed ranges.
    assert(row.recovery == null && row.total == null, `${id} unexpected aerial recovery`);
    const hit = strike.hits?.at(-1) ?? row;
    const hitRange = capture(row.onHit, /^(\d+)~(\d+)(?: \(KD\))?$/, id);
    const blockRange = capture(row.onBlock, /^(\d+)~(\d+)$/, id);
    assert(hitRange[0] <= hitRange[1] && blockRange[0] <= blockRange[1], `${id} advantage`);
    assert([hit.hitstun, hit.blockstun, jumpLanding].every(n => Number.isInteger(n) && n > 0), id);
    return {
      ...move, airborne: true, recovery: null, total: null, hit: null, block: null,
      landingRecovery: jumpLanding, hitRange, blockRange, hitstun: hit.hitstun, blockstun: hit.blockstun,
    };
  }

  const conditional = ['5MP', '2MP', '2HK'].includes(id);
  const landing = /^(\d+)\+(\d+)$/.exec(row.recovery);
  if (id.startsWith('623')) Object.assign(move, uppercut(row, landing));
  const [recovery, other] = landing
    ? [Number(landing[1]) + Number(landing[2])]
    : pair(row.recovery, conditional, `${id} recovery`);
  const [total, otherTotal] = pair(row.total, conditional, `${id} total`);
  const kd = /^KD \+(\d+)$/.exec(row.onHit);
  const hit = id === '4HK' && row.onHit === '0 (KD +14)' ? 0 : row.onHit;
  assert(Number.isInteger(row.onBlock) && (kd || Number.isInteger(hit)), `${id} advantage`);
  assert(Number.isInteger(recovery) && recovery > 0, `${id} recovery`);
  assert.equal(total, startup - 1 + (active ?? 1) + recovery, `${id} total`);
  assert.equal(otherTotal, other === undefined ? undefined : total + other - recovery, `${id} alternate total`);
  if (other !== undefined) move[id === '2HK' ? 'blockRecovery' : 'whiffRecovery'] = other;
  if (kd) move.knockdown = +kd[1];
  return { ...move, recovery, total, hit: kd ? null : hit, block: row.onBlock };
}

function movementFor(stats, jumpHeight) {
  assert.equal(stats.nJump, stats.fJump);
  assert.equal(stats.nJump, stats.bJump);
  const [total, jumpPrep, jumpAir, jumpLanding] =
    capture(stats.nJump, /^(\d+) \((\d+)\+(\d+)\+(\d+)\)$/, 'jump timing');
  assert.equal(total, jumpPrep + jumpAir + jumpLanding);
  const movement = {
    walkForward: +stats.fWalk, walkBack: +stats.bWalk, dashForward: +stats.fDash, dashBack: +stats.bDash,
    dashForwardDistance: +stats.fDashDist, dashBackDistance: +stats.bDashDist,
    jumpPrep, jumpAir, jumpLanding, jumpForwardDistance: +stats.fJumpDist, jumpBackDistance: +stats.bJumpDist,
    jumpHeight,
  };
  assert(Object.values(movement).every(n => Number.isFinite(n) && n > 0), 'Missing movement measurement');
  assert([movement.dashForward, movement.dashBack].every(Number.isInteger), 'Non-integer dash duration');
  return movement;
}

export function snapshot(bytes, version, commit) {
  const ryu = JSON.parse(bytes).Ryu;
  const rows = Object.values(ryu.moves.normal);
  const patches = JSON.parse(readFileSync(new URL('../data/ryu/patches.json', import.meta.url)));
  const movement = movementFor(ryu.stats, patches.jumpHeight);
  const moves = {};
  for (const id of commands) {
    const matches = rows.filter(row => row.numCmd === id);
    assert.equal(matches.length, 1, `Expected one Ryu row for ${id}`);
    moves[id] = normalize(matches[0], movement.jumpLanding);
  }
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const source = { name: 'FAT', commit, url: url(commit), sha256 };
  // First apply source-specific corrections, then the selected balance changes.
  for (const [kind, patch] of [['correction', patches[commit]], ['patch', patches[version]]]) {
    if (!patch) continue;
    if (kind === 'patch') assert.equal(commit, patch.baseCommit, 'Mismatched patch base');
    source[kind] = patch.url;
    if (patch.sources) source.moveCorrections = { ...source.moveCorrections, ...patch.sources };
    for (const [id, changes] of Object.entries(patch.changes)) {
      assert(commands.includes(id), `Unknown patch move ${id}`);
      for (const [key, value] of Object.entries(changes)) {
        assert(['block', 'blockRecovery', 'whiffRecovery', 'recovery', 'total'].includes(key)
          && Number.isInteger(value), `Unsupported patch field ${key}`);
        moves[id][key] = value;
      }
      const { total, startup, active, recovery } = moves[id];
      assert.equal(total, startup - 1 + (active ?? 1) + recovery, `${id} patched total`);
    }
  }
  // These follow-ups have their own hit properties and patch history.
  for (const [key, base] of Object.entries(patches.targets)) {
    const opener = moves[key.split('~')[0]];
    const move = { ...base, ...patches[version]?.targets?.[key] };
    assert(opener && [move.startup, move.confirm, move.active, move.recovery, move.hitstop, move.damage]
      .every(n => Number.isInteger(n) && n > 0), 'Invalid target combo ' + key);
    opener.targets ??= {};
    opener.targets[key] = move;
  }
  return { version, character: 'Ryu', source, movement, moves };
}

async function main(args) {
  const index = JSON.parse(readFileSync(new URL('../data/index.json', import.meta.url)));
  const [version = index.current, revision] = args;
  const checking = index.versions.includes(version);
  assert(args.length <= 2 && /^\d{4}-\d{2}-\d{2}$/.test(version)
    && (checking ? !revision : revision), 'Usage: node scripts/update-data.js [published-date | new-date full-commit-sha]');
  const previous = JSON.parse(readFileSync(file(checking ? version : index.current)));
  const commit = checking ? previous.source.commit : revision;
  assert(/^[a-f0-9]{40}$/.test(commit), 'Expected a 40-character git commit id');
  const response = await fetch(url(commit), { signal: AbortSignal.timeout(120000) });
  if (!response.ok) throw new Error(`FAT HTTP ${response.status}`);
  const result = snapshot(Buffer.from(await response.arrayBuffer()), version, commit);
  if (checking) {
    assert.deepEqual(result, previous);
    console.log(`Verified ${Object.keys(result.moves).length} moves and source checksum for ${version}.`);
    return;
  }
  for (const [id, move] of Object.entries({ movement: result.movement, ...result.moves })) {
    const before = id === 'movement' ? previous.movement : (previous.moves[id] ?? {});
    for (const field of new Set([...Object.keys(before), ...Object.keys(move)])) {
      if (!isDeepStrictEqual(before[field], move[field])) console.log(id, field, before[field], '→', move[field]);
    }
  }
  writeFileSync(file(version), JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
  console.log(`Review data/ryu/${version}.json before adding it to data/index.json.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv.slice(2));
