// When the Mountain Calls — turn engine. One keypress, one turn:
// the player acts, foes answer with the intent they telegraphed.
import { buildWorld, tileAt, SOLID, GEAR, QUESTS, REGION_NAMES, regionOf, W, H } from './world.js';
import { spawnFoes, makeFoe, planIntent, FOES } from './actors.js';
import { render } from './render.js';

const params = new URLSearchParams(location.search);
const seed = params.get('seed') || String(Math.floor(Math.random() * 90000) + 10000);

const state = {
  world: buildWorld(seed),
  player: { x: 0, y: 0, hp: 12, maxHp: 12, stones: 3, focus: 0 },
  gear: new Set(),
  foes: [],
  turn: 0,
  phase: 'out', // out -> return -> won | dead
  curseTurns: 0,
  pushMode: false,
  rockfalls: [],
  log: [],
};
state.player.x = state.world.start.x;
state.player.y = state.world.start.y;
state.foes = spawnFoes(state.world);
say(state.world.clue);
say('Cross nine regions to the Summit Shrine (region 9). Gear gates the danger: read the panel.');

function say(text) {
  state.log.push(text);
  if (state.log.length > 5) state.log.shift();
}
const foeAt = (x, y) => state.foes.find((f) => f.x === x && f.y === y && f.hp > 0);
const itemAt = (x, y) => state.world.items.find((i) => !i.taken && i.x === x && i.y === y);

function passable(x, y, forFoe = false) {
  const t = tileAt(state.world, x, y);
  if (SOLID.has(t)) return false;
  if (t === '~') return !forFoe && state.gear.has('rope');
  if (t === 'O') return true;
  return true;
}
function clearLine(a, b) {
  const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
  for (let i = 1; i < steps; i++) {
    const x = Math.round(a.x + ((b.x - a.x) * i) / steps);
    const y = Math.round(a.y + ((b.y - a.y) * i) / steps);
    if (SOLID.has(tileAt(state.world, x, y))) return false;
  }
  return true;
}
function planAll() {
  for (const f of state.foes) if (f.hp > 0) planIntent(f, state.player, clearLine);
}

function hurtPlayer(amount, why) {
  if (state.phase === 'dead' || state.phase === 'won') return;
  if (state.gear.has('bell') && why.includes('guardian')) amount = Math.max(0, amount - 1);
  state.player.hp -= amount;
  say(`${why} (-${amount} HP)`);
  if (state.player.hp <= 0) {
    state.phase = 'dead';
    say('Death ends the run. The mountain keeps its secret.');
  }
}

function damageFoe(foe, amount, how) {
  foe.hp -= amount;
  say(`${how} the ${FOES[foe.kind].name} (-${amount} HP${foe.hp <= 0 ? ', slain' : ''}).`);
  if (foe.hp <= 0 && foe.kind === 'beast' && state.phase === 'out') completeQuest('The Crag Beast is driven out!');
}

function completeQuest(text) {
  if (state.phase !== 'out') return;
  state.phase = 'return';
  say(text);
  say('THE PASS CHANGES: a storm rolls in. Rockfalls are marked X — never end a turn on one. New wolves hunt the low regions. Get back to Pine Gate (>)!');
  // The changed pass: fresh wolves below, snow on some gates, rockfall weather.
  state.foes.push(makeFoe('wolf', 30, 24), makeFoe('wolf', 12, 14), makeFoe('imp', 48, 24));
  for (const g of state.world.gates) {
    if ((g.x + g.y) % 3 === 0 && tileAt(state.world, g.x, g.y) === '+') state.world.tiles[g.y][g.x] = 'S';
  }
}

function tryMove(dx, dy) {
  const p = state.player;
  const nx = p.x + dx;
  const ny = p.y + dy;
  const foe = foeAt(nx, ny);
  if (state.pushMode) {
    state.pushMode = false;
    if (!foe) { say('Nothing there to push.'); return false; }
    return pushFoe(foe, dx, dy);
  }
  if (foe) {
    // Armoured front: striking a sentry/beast head-on is blunted; flank or push it.
    const frontal = (foe.kind === 'sentry' || foe.kind === 'beast') && foe.faceX === -dx && foe.faceY === -dy;
    let dmg = 1 + (state.gear.has('spear') ? 1 : 0) + p.focus;
    if (frontal) dmg = Math.max(0, dmg - 2);
    p.focus = 0;
    damageFoe(foe, dmg, frontal ? 'Your blow rings off armour on' : 'You strike');
    return true;
  }
  const t = tileAt(state.world, nx, ny);
  if (t === '~' && !state.gear.has('rope')) { say('A chasm. You need the Climbing Rope (r, region 2) to cross.'); return false; }
  if (!passable(nx, ny)) { say('The mountain says no.'); return false; }
  p.x = nx; p.y = ny;
  if (t === '=') { // ice: slide one more tile if clear
    if (passable(nx + dx, ny + dy) && !foeAt(nx + dx, ny + dy)) { p.x += dx; p.y += dy; say('Ice! You slide.'); }
  }
  if (t === ';') hurtPlayer(1, 'Thorn scrub tears you');
  if (t === 'S') say('Snow-choked gate: slow, cold going.');
  pickUp();
  checkQuestTile();
  return true;
}

function pushFoe(foe, dx, dy) {
  const nx = foe.x + dx;
  const ny = foe.y + dy;
  const t = tileAt(state.world, nx, ny);
  if (SOLID.has(t) || foeAt(nx, ny)) {
    damageFoe(foe, 1, 'You shove it against the rock:');
    return true;
  }
  foe.x = nx; foe.y = ny;
  if (t === ';') damageFoe(foe, 2, 'Pushed into thorn:');
  else if (t === '%') damageFoe(foe, 2, 'Pushed onto scree, it tumbles:');
  else if (t === '~') damageFoe(foe, 3, 'Pushed over the chasm edge:');
  else if (t === '=') { foe.x += dx; foe.y += dy; say('It skids across the ice, away from you.'); }
  else say(`You push the ${FOES[foe.kind].name} back a step — its telegraphed move is spoiled.`);
  foe.intent = 'stalk';
  return true;
}

function pickUp() {
  const item = itemAt(state.player.x, state.player.y);
  if (!item) return;
  item.taken = true;
  if (item.kind === 'stones') { state.player.stones += 3; say('Picked up throwing stones (+3). Press T to throw.'); }
  else if (item.kind === 'bread') { state.player.hp = Math.min(state.player.maxHp, state.player.hp + 4); say('Trail bread (+4 HP).'); }
  else {
    state.gear.add(item.kind);
    say(`GEAR: ${GEAR[item.kind].name} — ${GEAR[item.kind].use}.`);
  }
}

function checkQuestTile() {
  const p = state.player;
  const w = state.world;
  if (state.phase === 'out' && w.questKind === 'relic' && p.x === w.shrine.x && p.y === w.shrine.y) {
    completeQuest('You lift the Sun Relic (&) from the shrine!');
  }
  if (state.phase === 'return' && tileAt(w, p.x, p.y) === '>') {
    state.phase = 'won';
    say(`You return through Pine Gate. Quest complete in ${state.turn} turns, ${p.hp} HP to spare.`);
  }
}

function interact() {
  const p = state.player;
  const w = state.world;
  if (tileAt(w, p.x, p.y) === 'O' && state.phase === 'out') {
    state.curseTurns += state.gear.has('bell') ? 2 : 1;
    say(`You chant at the curse stone (${Math.min(3, state.curseTurns)}/3). Guardians stir!`);
    if (state.curseTurns >= 3) completeQuest('The curse breaks with a sound like ice!');
    return true;
  }
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const t = tileAt(w, p.x + dx, p.y + dy);
    if (t === 'F') { p.hp = Math.min(p.maxHp, p.hp + 3); say('You rest at the campfire (+3 HP).'); return true; }
    if (t === 'i') { say(w.clue); return true; }
  }
  say('Nothing to use here. E works on the curse stone, campfires and signposts.');
  return false;
}

function throwStone() {
  const p = state.player;
  if (p.stones <= 0) { say('No stones left. Find more (o).'); return false; }
  const targets = state.foes.filter((f) => f.hp > 0
    && Math.abs(f.x - p.x) + Math.abs(f.y - p.y) <= 5 && clearLine(p, f));
  if (!targets.length) { say('No foe in stone range with a clear line.'); return false; }
  targets.sort((a, b) => (Math.abs(a.x - p.x) + Math.abs(a.y - p.y)) - (Math.abs(b.x - p.x) + Math.abs(b.y - p.y)));
  p.stones -= 1;
  damageFoe(targets[0], 1, 'Your stone cracks');
  return true;
}

function foeTurn() {
  const p = state.player;
  for (const foe of state.foes) {
    if (foe.hp <= 0 || state.phase === 'dead' || state.phase === 'won') continue;
    const dx = Math.sign(p.x - foe.x);
    const dy = Math.sign(p.y - foe.y);
    const dist = Math.abs(p.x - foe.x) + Math.abs(p.y - foe.y);
    if (foe.intent === 'bite' || foe.intent === 'slam') {
      if (dist === 1) hurtPlayer(foe.dmg, `The ${FOES[foe.kind].name} ${foe.intent === 'slam' ? 'slams you' : 'bites you'}${foe.kind === 'sentry' ? ' (guardian)' : ''}`);
    } else if (foe.intent === 'lunge!') {
      const lx = foe.x + Math.sign(p.x - foe.x) * (p.x !== foe.x ? 2 : 0);
      const ly = foe.y + Math.sign(p.y - foe.y) * (p.y !== foe.y ? 2 : 0);
      if (p.x === lx && p.y === ly) hurtPlayer(2, 'The wolf lunges into you');
      else if (passable(lx, ly, true) && !foeAt(lx, ly)) { foe.x = lx; foe.y = ly; say('The wolf lunges past where you stood.'); }
    } else if (foe.intent === 'throw!') {
      if (dist <= 5 && clearLine(foe, p)) hurtPlayer(1, 'An imp stone hits you');
      else say('The imp stone clatters off the rocks.');
    } else if (foe.intent === 'stalk') {
      if ((foe.kind === 'sentry' || foe.kind === 'beast') && state.turn % 2 === 0) {
        // slow: holds ground every other turn
      } else {
        const steps = Math.abs(p.x - foe.x) >= Math.abs(p.y - foe.y) ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
        for (const [mx, my] of steps) {
          if ((mx || my) && passable(foe.x + mx, foe.y + my, true) && !foeAt(foe.x + mx, foe.y + my)
            && !(foe.x + mx === p.x && foe.y + my === p.y)) {
            foe.x += mx; foe.y += my; break;
          }
        }
      }
    }
    foe.faceX = Math.sign(p.x - foe.x) || foe.faceX;
    foe.faceY = Math.sign(p.y - foe.y);
    if (tileAt(state.world, foe.x, foe.y) === ';') damageFoe(foe, 1, 'Thorn tears');
  }
}

function environmentTurn() {
  const p = state.player;
  const region = regionOf(p.x, p.y);
  if (region >= 8 && !state.gear.has('cloak') && state.turn % 3 === 0) {
    hurtPlayer(1, 'High cold bites (find the Ember Cloak, region 6)');
  }
  if (state.phase === 'return') {
    // Rockfalls: telegraphed one turn, then they land.
    for (const r of state.rockfalls) {
      if (p.x === r.x && p.y === r.y) hurtPlayer(2, 'Rockfall!');
    }
    state.rockfalls = [];
    for (let i = 0; i < 5; i++) {
      const x = Math.max(1, Math.min(W - 2, p.x + Math.floor(Math.random() * 13) - 6));
      const y = Math.max(1, Math.min(H - 2, p.y + Math.floor(Math.random() * 9) - 4));
      if (!SOLID.has(tileAt(state.world, x, y))) state.rockfalls.push({ x, y });
    }
  }
}

function endTurn() {
  state.turn += 1;
  foeTurn();
  environmentTurn();
  planAll();
  render(state);
}

const DIRS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  y: [-1, -1], u: [1, -1], b: [-1, 1], n: [1, 1],
};
addEventListener('keydown', (e) => {
  if (state.phase === 'dead' || state.phase === 'won') {
    if (e.key === 'r' || e.key === 'R') location.search = '?seed=' + (Number(seed) + 1);
    return;
  }
  const dir = DIRS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  let acted = false;
  if (dir) {
    e.preventDefault();
    if (e.shiftKey) state.pushMode = true;
    acted = tryMove(dir[0], dir[1]);
  } else if (e.key === '.') {
    state.player.focus = Math.min(2, state.player.focus + 1);
    say(`You wait, watching its intent. Focus +1 (next strike +${state.player.focus}).`);
    acted = true;
  } else if (e.key.toLowerCase() === 'p') {
    state.pushMode = true;
    say('Push mode: choose a direction to shove the foe there.');
    render(state);
    return;
  } else if (e.key.toLowerCase() === 't') acted = throwStone();
  else if (e.key.toLowerCase() === 'e') acted = interact();
  else if (e.key.toLowerCase() === 'r') { location.search = '?seed=' + seed; return; }
  if (acted) endTurn();
  else render(state);
});

// Deterministic staged states for the entry screenshots (?shot=...): the
// game's own code renders them, exactly as a player would reach them.
function stage(shot) {
  const w = state.world;
  const p = state.player;
  if (shot === 'encounter') {
    p.x = 30; p.y = 14; p.hp = 10; p.stones = 4; p.focus = 1;
    state.gear.add('spear'); state.gear.add('lantern');
    state.foes = [makeFoe('wolf', 32, 14), makeFoe('imp', 30, 10), makeFoe('sentry', 27, 15)];
    state.world.tiles[14][33] = ';'; state.world.tiles[15][28] = '%'; state.world.tiles[13][31] = '=';
    say('ENCOUNTER: the wolf will LUNGE along your row, the imp will THROW down the column, the sentry is armoured toward you.');
    say('Choose: step aside, push the wolf into thorn (;), throw a stone (T), or wait for focus (.).');
  } else if (shot === 'quest') {
    p.x = w.shrine.x - 4; p.y = w.shrine.y; p.hp = 9;
    for (const g of ['rope', 'cloak', 'bell', 'spear', 'lantern']) state.gear.add(g);
    say(`Region 9, ${REGION_NAMES[8]}: ${QUESTS[w.questKind].goal}`);
    say('The chasm (~) behind you needed the rope; the cold needed the Ember Cloak.');
  } else if (shot === 'return') {
    p.x = 34; p.y = 24; p.hp = 8;
    for (const g of ['rope', 'cloak', 'bell']) state.gear.add(g);
    completeQuest('Quest done — now get home.');
    state.rockfalls = [{ x: 36, y: 23 }, { x: 32, y: 26 }, { x: 38, y: 25 }];
    state.foes.push(makeFoe('wolf', 37, 24));
    say('THE CHANGED PASS: storm, snow-choked gates (S), rockfalls marked X, fresh wolves. Return to Pine Gate (>), region 1.');
  } else if (shot === 'end') {
    p.x = w.start.x; p.y = w.start.y; p.hp = 7; state.turn = 214;
    for (const g of ['rope', 'cloak', 'bell', 'spear', 'lantern']) state.gear.add(g);
    state.phase = 'won';
    say('RUN COMPLETE: quest done, pass re-crossed in the storm, home at Pine Gate.');
    say('Press R for the next seed: a new quest, a new clue, a new pass.');
  }
  planAll();
}

const shot = params.get('shot');
if (shot) stage(shot);
planAll();
render(state);
export { state };
