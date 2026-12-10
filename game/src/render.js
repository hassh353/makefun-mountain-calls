// Rendering: the whole nine-region pass on one screen, coloured ASCII,
// with a panel that names seed, region, quest, clue, gear and intents.
import { W, H, tileAt, GEAR, QUESTS, REGION_NAMES, regionOf } from './world.js';
import { FOES, INTENT_LABEL } from './actors.js';

const COLORS = {
  '#': '#5b6b7f', T: '#3f9e57', '.': '#8a94a6', ',': '#c9b458', '^': '#b8c7dd',
  '*': '#dff3ff', '+': '#ffd75e', S: '#ffffff', '~': '#38b6ff', ';': '#7ee06a',
  '%': '#d08a4e', '=': '#aee9ff', '>': '#ffe27a', F: '#ff9a3d', i: '#ffd75e',
  A: '#e8e4d8', O: '#c77dff', '@': '#ffffff', X: '#ff5252',
  w: '#ff8a5c', g: '#a3e635', S2: '#f2f2f2', B: '#ff3d71',
  r: '#ffd75e', l: '#fff3a0', c: '#ff9a3d', b: '#c77dff', s: '#e8e4d8',
  o: '#c9c9c9', '&': '#ffe27a',
};
const esc = (c) => (c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c);

export function render(state) {
  const { world, player: p } = state;
  const region = regionOf(p.x, p.y);
  const dark = region === 4 && !state.gear.has('lantern');
  const sight = dark ? 3 : 99;
  const foeMap = new Map(state.foes.filter((f) => f.hp > 0).map((f) => [f.x + ',' + f.y, f]));
  const itemMap = new Map(world.items.filter((i) => !i.taken).map((i) => [i.x + ',' + i.y, i]));
  const rockSet = new Set(state.rockfalls.map((r) => r.x + ',' + r.y));

  let html = '';
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dist = Math.max(Math.abs(x - p.x), Math.abs(y - p.y));
      let glyph = tileAt(world, x, y);
      let color = COLORS[glyph] || '#c9d4e5';
      const item = itemMap.get(x + ',' + y);
      if (item) {
        glyph = item.kind === 'stones' ? 'o' : item.kind === 'bread' ? 'e' : GEAR[item.kind].glyph;
        color = COLORS[glyph] || '#ffd75e';
      }
      if (world.questKind === 'relic' && state.phase === 'out' && x === world.shrine.x && y === world.shrine.y) {
        glyph = '&'; color = COLORS['&'];
      }
      const foe = foeMap.get(x + ',' + y);
      if (foe) {
        glyph = FOES[foe.kind].glyph;
        color = COLORS[glyph] || '#ff8a5c';
        if (foe.intent.endsWith('!') || foe.intent === 'slam' || foe.intent === 'bite') color = '#ff5252';
      }
      if (rockSet.has(x + ',' + y)) { glyph = 'X'; color = COLORS.X; }
      if (x === p.x && y === p.y) { glyph = '@'; color = COLORS['@']; }
      const dim = dist > sight ? 'opacity:.18' : '';
      const bg = x === p.x && y === p.y ? 'background:#2b4c7e;border-radius:3px' : '';
      html += `<span style="color:${color};${dim};${bg}">${esc(glyph)}</span>`;
    }
    html += '\n';
  }
  document.getElementById('map').innerHTML = html;

  const gearList = Object.entries(GEAR)
    .map(([kind, g]) => `${state.gear.has(kind) ? '✓' : '·'} ${g.name} (${g.glyph}) — ${g.use}`)
    .join('<br>');
  const near = state.foes
    .filter((f) => f.hp > 0 && Math.abs(f.x - p.x) + Math.abs(f.y - p.y) <= 9)
    .map((f) => `<span style="color:#ff8a5c">${FOES[f.kind].glyph}</span> ${FOES[f.kind].name} HP ${f.hp}/${f.maxHp}: <b>${INTENT_LABEL[f.intent]}</b>`)
    .join('<br>') || 'No foe near. The pass is quiet — for now.';
  const phaseText = {
    out: 'OUTBOUND — reach the Summit Shrine (region 9)',
    return: 'RETURN — the pass has changed; get home to Pine Gate (>)',
    won: '★ RUN COMPLETE ★', dead: '☠ DEAD — death ends the run',
  }[state.phase];

  document.getElementById('panel').innerHTML = `
    <h1>WHEN THE MOUNTAIN CALLS</h1>
    <div class="sub">an ASCII roguelike of nine regions · seed <b>${world.seedText}</b> · turn ${state.turn}</div>
    <div class="phase">${phaseText}</div>
    <p><b>Region ${region}/9 — ${REGION_NAMES[region - 1]}</b>${dark ? ' <span style="color:#c77dff">(dark! find the Storm Lantern)</span>' : ''}<br>
    HP <b>${p.hp}/${p.maxHp}</b> · stones ${p.stones} (T) · focus +${p.focus}</p>
    <p><b>Quest: ${QUESTS[world.questKind].title}</b><br>${QUESTS[world.questKind].goal}</p>
    <p class="clue">${world.clue}</p>
    <p><b>Gear</b><br>${gearList}</p>
    <p><b>Nearby foes &amp; intents</b><br>${near}</p>
    <p class="log">${state.log.map(esc).join('<br>')}</p>
    <p class="keys">Move/bump: arrows, WASD, HJKL, diagonals YUBN · <b>P</b>+dir or Shift+dir: push foe ·
    <b>T</b> throw stone · <b>.</b> wait for focus · <b>E</b> use · <b>R</b> restart seed</p>
    <p class="credit">All art is ASCII drawn in code by the maker; no external asset packs used.
    Legend: @ you · + gate pass · ~ chasm (rope) · ; thorn · % scree · = ice · S snow gate · X rockfall</p>`;
}
