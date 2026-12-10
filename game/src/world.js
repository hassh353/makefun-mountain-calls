// The pass: nine named regions in a 3x3 grid, joined by gate passes.
// Region numbers run 1 (south-west trailhead) to 9 (north-east summit).
import { makeRng } from './rng.js';

export const W = 66;
export const H = 30;
export const RW = 22; // region width
export const RH = 10; // region height

export const REGION_NAMES = [
  'Pine Gate', 'Goat Hollow', 'Salt Flats',
  'Lantern Caves', 'The Narrows', 'Wind Shelf',
  'Ember Ridge', 'Frozen Choir', 'Summit Shrine',
];
const REGION_FLOOR = ['.', '.', ',', '.', '.', '^', '.', '*', '.'];
const REGION_WALL = ['T', '#', '#', '#', '#', '#', '#', '#', '#'];

export const QUESTS = {
  relic: {
    title: 'Recover the Sun Relic',
    goal: 'Take the Sun Relic (&) from the Summit Shrine, then return to Pine Gate (>).',
    clue: (place) => `A true clue, carved at the trailhead: "The Sun Relic rests in ${place}. Cold bites the high regions: find the Ember Cloak first, and rope the chasm."`,
  },
  curse: {
    title: 'Break the Pass Curse',
    goal: 'Stand on the curse stone (O) in the Summit Shrine and press E three turns, then return to Pine Gate (>).',
    clue: (place) => `A true clue, carved at the trailhead: "The curse stone stands in ${place}. The Ward Bell stills its guardians; the Ember Cloak turns the cold."`,
  },
  beast: {
    title: 'Drive Out the Crag Beast',
    goal: 'Slay the Crag Beast (B) in the Summit Shrine, then return to Pine Gate (>).',
    clue: (place) => `A true clue, carved at the trailhead: "The Crag Beast dens in ${place}. It armours its front: push it onto scree, or strike its flank. Rope the chasm."`,
  },
};

export const GEAR = {
  rope: { glyph: 'r', name: 'Climbing Rope', use: 'cross chasms (~)' },
  lantern: { glyph: 'l', name: 'Storm Lantern', use: 'see in the Lantern Caves' },
  cloak: { glyph: 'c', name: 'Ember Cloak', use: 'no cold damage on high ground' },
  bell: { glyph: 'b', name: 'Ward Bell', use: 'guardians hit softer; curse breaks faster' },
  spear: { glyph: 's', name: 'Goat Spear', use: '+1 damage, reach over scree' },
};

export function regionOf(x, y) {
  const col = Math.min(2, Math.floor(x / RW));
  const row = Math.min(2, Math.floor(y / RH)); // row 0 = north
  return (2 - row) * 3 + col + 1;
}
export function regionBox(n) {
  const col = (n - 1) % 3;
  const row = 2 - Math.floor((n - 1) / 3);
  return { x0: col * RW, y0: row * RH, x1: col * RW + RW - 1, y1: row * RH + RH - 1 };
}

const key = (x, y) => x + ',' + y;

export function buildWorld(seedText) {
  const rng = makeRng(seedText);
  const questKind = rng.pick(['relic', 'curse', 'beast']);
  const tiles = [];
  for (let y = 0; y < H; y++) {
    tiles.push(new Array(W).fill('#'));
  }
  // Carve each region's interior, leaving a one-tile mountain border between regions.
  for (let n = 1; n <= 9; n++) {
    const b = regionBox(n);
    for (let y = b.y0 + 1; y < b.y1; y++) {
      for (let x = b.x0 + 1; x < b.x1; x++) {
        tiles[y][x] = REGION_FLOOR[n - 1];
      }
    }
    // Seeded obstacles: pines, boulders, thorn, ice, scree, ponds.
    const scatter = [
      [REGION_WALL[n - 1], 14], ['%', 4], [';', 5], ['=', 3],
    ];
    for (const [glyph, count] of scatter) {
      for (let i = 0; i < count; i++) {
        const x = rng.int(b.x0 + 2, b.x1 - 2);
        const y = rng.int(b.y0 + 2, b.y1 - 2);
        if (tiles[y][x] === REGION_FLOOR[n - 1]) tiles[y][x] = glyph;
      }
    }
  }
  // Gate passes between neighbouring regions (the only crossings).
  const gates = [];
  const carveGate = (x, y) => { tiles[y][x] = '+'; gates.push({ x, y }); };
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 2; col++) {
      const gx = (col + 1) * RW - 1;
      const gy = row * RH + rng.int(3, RH - 4);
      carveGate(gx, gy); carveGate(gx + 1, gy);
      tiles[gy][gx - 1] = '.'; tiles[gy][gx + 2] = '.';
    }
  }
  for (let col = 0; col < 3; col++) {
    for (let row = 0; row < 2; row++) {
      const gy = (row + 1) * RH - 1;
      // The gate up into region 9 must land west of its chasm (x = 55),
      // or the rope would gate nothing.
      const gx = col * RW + (col === 2 && row === 0 ? rng.int(4, 8) : rng.int(4, RW - 5));
      carveGate(gx, gy); carveGate(gx, gy + 1);
      tiles[gy - 1][gx] = '.'; tiles[gy + 2][gx] = '.';
    }
  }
  // A chasm cuts region 9: the shrine side is reachable only with the rope.
  const b9 = regionBox(9);
  const chasmX = b9.x0 + 11;
  for (let y = b9.y0 + 1; y < b9.y1; y++) tiles[y][chasmX] = '~';
  tiles[b9.y0 + 5][chasmX] = '~'; // the roped crossing point, still a chasm tile
  const shrine = { x: b9.x1 - 3, y: b9.y0 + 5 };
  // Keep the shrine approach clear of seeded obstacles on every seed.
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -2; dx <= 1; dx++) tiles[shrine.y + dy][shrine.x + dx] = '.';
  }
  tiles[shrine.y][shrine.x] = questKind === 'curse' ? 'O' : '.';
  tiles[shrine.y - 1][shrine.x] = 'A';
  tiles[shrine.y + 1][shrine.x] = 'A';

  const start = { x: 3, y: H - 4 };
  tiles[start.y][start.x] = '>';
  tiles[start.y][start.x + 2] = 'i'; // clue signpost
  tiles[start.y - 2][start.x + 1] = 'F'; // trailhead campfire

  // Gear is seeded into the low and middle regions, before the danger it answers.
  const gearSpots = [
    ['rope', 2], ['lantern', 3], ['spear', 5], ['cloak', 6], ['bell', 4],
  ];
  const items = [];
  for (const [kind, region] of gearSpots) {
    const spot = freeSpot(tiles, rng, region);
    items.push({ kind, x: spot.x, y: spot.y, taken: false });
  }
  // Supplies: stones to throw and trail bread.
  for (const region of [1, 2, 3, 5, 6, 7, 8]) {
    const s = freeSpot(tiles, rng, region);
    items.push({ kind: 'stones', x: s.x, y: s.y, taken: false });
    if (region % 2 === 1) {
      const b = freeSpot(tiles, rng, region);
      items.push({ kind: 'bread', x: b.x, y: b.y, taken: false });
    }
  }
  return {
    seedText, questKind, tiles, gates, items, start, shrine,
    clue: QUESTS[questKind].clue(REGION_NAMES[8] + ' (region 9)'),
    seen: new Set(),
  };
}

function freeSpot(tiles, rng, region) {
  const b = regionBox(region);
  for (let tries = 0; tries < 200; tries++) {
    const x = rng.int(b.x0 + 2, b.x1 - 2);
    const y = rng.int(b.y0 + 2, b.y1 - 2);
    if ('.,^*'.includes(tiles[y][x])) return { x, y };
  }
  return { x: b.x0 + 3, y: b.y0 + 3 };
}

export function tileAt(world, x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return '#';
  return world.tiles[y][x];
}
export const SOLID = new Set(['#', 'T', 'A']);
export { key };
