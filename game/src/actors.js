// Ordinary encounters are the game: every foe telegraphs its next move,
// so the player chooses between striking, pushing, throwing, waiting for
// focus, or stepping out of the line — and terrain decides which is best.
import { makeRng } from './rng.js';
import { regionBox } from './world.js';

export const FOES = {
  wolf: { glyph: 'w', name: 'pass wolf', hp: 3, dmg: 1, note: 'lunges in a straight line' },
  imp: { glyph: 'g', name: 'crag imp', hp: 2, dmg: 1, note: 'throws stones from range' },
  sentry: { glyph: 'S', name: 'stone sentry', hp: 6, dmg: 2, note: 'armoured front, slow, pushable' },
  beast: { glyph: 'B', name: 'Crag Beast', hp: 11, dmg: 2, note: 'armoured front; scree hurts it' },
};

export function spawnFoes(world) {
  const rng = makeRng(world.seedText + ':foes');
  const plan = [
    ['wolf', 2], ['imp', 3], ['wolf', 4], ['sentry', 5],
    ['imp', 6], ['wolf', 6], ['sentry', 7], ['wolf', 8], ['imp', 8],
  ];
  const foes = [];
  for (const [kind, region] of plan) {
    const b = regionBox(region);
    for (let tries = 0; tries < 100; tries++) {
      const x = rng.int(b.x0 + 3, b.x1 - 3);
      const y = rng.int(b.y0 + 2, b.y1 - 2);
      if ('.,^*'.includes(world.tiles[y][x]) && !foes.some((f) => f.x === x && f.y === y)) {
        foes.push(makeFoe(kind, x, y));
        break;
      }
    }
  }
  if (world.questKind === 'beast') {
    foes.push(makeFoe('beast', world.shrine.x, world.shrine.y));
  } else {
    foes.push(makeFoe('sentry', world.shrine.x - 2, world.shrine.y - 2));
    foes.push(makeFoe('wolf', world.shrine.x - 2, world.shrine.y + 2));
  }
  return foes;
}

export function makeFoe(kind, x, y) {
  const base = FOES[kind];
  return {
    kind, x, y, hp: base.hp, maxHp: base.hp, dmg: base.dmg,
    intent: 'prowl', faceX: -1, faceY: 0, awake: false, cooldown: 0,
  };
}

// What a foe will do next turn, shown to the player before it happens.
export function planIntent(foe, player, clearLine) {
  const dx = player.x - foe.x;
  const dy = player.y - foe.y;
  const dist = Math.abs(dx) + Math.abs(dy);
  if (dist > 9) { foe.intent = 'prowl'; return; }
  foe.awake = true;
  if (dist === 1) foe.intent = foe.kind === 'sentry' || foe.kind === 'beast' ? 'slam' : 'bite';
  else if (foe.kind === 'wolf' && dist === 2 && (dx === 0 || dy === 0) && clearLine(foe, player)) foe.intent = 'lunge!';
  else if (foe.kind === 'imp' && dist <= 5 && clearLine(foe, player)) foe.intent = 'throw!';
  else foe.intent = 'stalk';
}

export const INTENT_LABEL = {
  prowl: 'prowling', stalk: 'stalking you', bite: 'about to BITE',
  slam: 'about to SLAM (2)', 'lunge!': 'about to LUNGE — step aside!',
  'throw!': 'about to THROW — break the line!',
};
