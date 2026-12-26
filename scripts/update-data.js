// Regenerate a pinned frame snapshot. New dates are staged for review, never activated here.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const commands = [
  '5LP', '5MP', '5HP', '5LK', '5MK', '5HK',
  '2LP', '2MP', '2HP', '2LK', '2MK', '2HK',
  '236LP', '236MP', '236HP', '623LP', '623MP', '623HP', '214LK',
];
const strength = { L: 'Light', M: 'Medium', H: 'Heavy' };
const special = { 236: 'Hadoken', 623: 'Shoryuken', 214: 'Tatsumaki' };
const file = version => new URL(`../data/ryu/${version}.json`, import.meta.url);
const url = commit =>
  `https://raw.githubusercontent.com/D4RKONION/FAT/${commit}/src/js/constants/framedata/SF6FrameData.json`;

function nameFor(id) {
  const motion = id.slice(0, -2);
  const weight = strength[id.at(-2)];
  if (special[motion]) return `${weight} ${special[motion]}`;
  return `${motion === '5' ? 'Standing' : 'Crouching'} ${weight} ${id.endsWith('P') ? 'Punch' : 'Kick'}`;
}

// These are conditional values for known moves, not a general notation parser.
function pair(value, allowed, field) {
  if (Number.isInteger(value)) return [value];
  const match = allowed && /^(\d+)\((\d+)\)$/.exec(value);
  assert(match, `Unrecognized ${field}: ${value}`);
  return [+match[1], +match[2]];
}

export function normalize(row) {
  const { numCmd: id, startup, dmg: damage, onBlock: block, xx = [] } = row;
  assert(commands.includes(id), `Unsupported move ${id}`);
  const projectile = id.startsWith('236');
  const active = projectile ? null : row.active;
  const conditional = ['5MP', '2MP', '2HK'].includes(id);
  const landing = /^(\d+)\+(\d+)$/.exec(row.recovery);
  const [recovery, other] = landing
    ? [Number(landing[1]) + Number(landing[2])]
    : pair(row.recovery, conditional, `${id} recovery`);
  const [total, otherTotal] = pair(row.total, conditional, `${id} total`);
  const [hitstop] = pair(row.hitstop, id.startsWith('623'), `${id} hitstop`);
  const kd = /^KD \+(\d+)$/.exec(row.onHit);
  assert(Array.isArray(xx) && xx.every(x => ['ch', 'sp', 'su', 'su3'].includes(x)), `${id} cancel type`);
  const specialCancel = xx.includes('sp');
  const confirm = specialCancel ? row.hcWinSpCa : null;
  const penalty = /^(\d+)% Start$/.exec(row.dmgScaling);
  assert(row.dmgScaling === undefined || (penalty && +penalty[1] <= 100), `${id} unexpected scaling`);
  assert(projectile ? row.projectile && row.active == null : Number.isInteger(active) && active > 0,
    `${id} expected a single active window or projectile`);
  assert([startup, recovery, hitstop, damage].every(n => Number.isInteger(n) && n > 0), `${id} timing/damage`);
  assert(Number.isInteger(block) && (kd || Number.isInteger(row.onHit)), `${id} advantage`);
  assert(!specialCancel || (Number.isInteger(confirm) && confirm > 0), `${id} special confirm`);
  assert.equal(total, startup - 1 + (active ?? 1) + recovery, `${id} total`);
  assert.equal(otherTotal, other === undefined ? undefined : total + other - recovery, `${id} alternate total`);

  const move = {
    name: nameFor(id), startup, active, recovery, total, hitstop,
    hit: kd ? null : row.onHit, block, damage, specialCancel, confirm,
    starterPenalty: penalty ? +penalty[1] : 0,
  };
  if (other !== undefined) move[id === '2HK' ? 'blockRecovery' : 'whiffRecovery'] = other;
  if (kd) move.knockdown = +kd[1];
  if (projectile) move.projectile = true;
  if (xx.includes('ch')) move.chain = true;
  return move;
}

export function snapshot(bytes, version, commit) {
  const rows = Object.values(JSON.parse(bytes).Ryu.moves.normal);
  const moves = {};
  for (const id of commands) {
    const matches = rows.filter(row => row.numCmd === id);
    assert.equal(matches.length, 1, `Expected one Ryu row for ${id}`);
    moves[id] = normalize(matches[0]);
  }
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const source = { name: 'FAT', commit, url: url(commit), sha256 };
  // First apply source-specific corrections, then the selected balance changes.
  const patches = JSON.parse(readFileSync(new URL('../data/ryu/patches.json', import.meta.url)));
  for (const [kind, patch] of [['correction', patches[commit]], ['patch', patches[version]]]) {
    if (!patch) continue;
    if (kind === 'patch') assert.equal(commit, patch.baseCommit, 'Mismatched patch base');
    source[kind] = patch.url;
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
  return { version, character: 'Ryu', source, moves };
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
  for (const [id, move] of Object.entries(result.moves)) {
    const before = previous.moves[id] ?? {};
    for (const field of new Set([...Object.keys(before), ...Object.keys(move)])) {
      if (before[field] !== move[field]) console.log(id, field, before[field], '→', move[field]);
    }
  }
  writeFileSync(file(version), JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
  console.log(`Review data/ryu/${version}.json before adding it to data/index.json.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv.slice(2));
