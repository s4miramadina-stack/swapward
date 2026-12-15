// Battle state: campaign progress, units, turn order and transient
// effects (damage numbers, swap arcs, screen shake). Rules mutate this;
// rendering only reads it.

import { BOARD_W, BOARD_H, CLASSES, ENEMIES, MAPS, HERO_ORDER, HERO_NAMES } from './data.js';
import { makeRng, shuffle } from './rng.js';

export const G = {
  screen: 'title', // title | battle | upgrade | victory | defeat
  mapIndex: 0,
  mode: 'campaign',
  seed: 7,
  units: [],
  grid: [],
  round: 1,
  order: [],       // unit ids in initiative order this round
  turnAt: 0,       // index into order
  selected: null,  // unit id the player is commanding
  hover: null,     // {x, y} tile under the mouse
  mode2: 'move',   // move | attack | ability
  moved: false,
  acted: false,
  undo: null,
  log: [],
  floaters: [],
  arcs: [],
  shake: 0,
  time: 0,
  upgrades: [],
  offers: [],
  kills: 0,
  swaps: 0,
  chain: 0,   // Exchange Chain: consecutive hero swaps landing beside an ally
  sound: true,
  message: '',
  animLock: 0,
  cursor: { x: 1, y: 3 },
};

let nextId = 1;

export function makeUnit(kind, side, x, y) {
  const base = side === 'hero' ? CLASSES[kind] : ENEMIES[kind];
  return {
    id: nextId++, kind, side, x, y,
    name: side === 'hero' ? HERO_NAMES[kind] : base.name,
    hp: base.hp, maxHp: base.hp,
    move: base.move, range: base.range, dmg: base.dmg, speed: base.speed,
    swap: base.swap, shield: 0, cooldown: 0, marked: false,
    chainBonus: 0, intent: null, flash: 0, dead: false, level: 1,
  };
}

export function unitAt(x, y) {
  return G.units.find((u) => !u.dead && u.x === x && u.y === y) || null;
}

export function byId(id) {
  return G.units.find((u) => u.id === id) || null;
}

export function terrainAt(x, y) {
  if (x < 0 || y < 0 || x >= BOARD_W || y >= BOARD_H) return '#';
  return G.grid[y][x];
}

export function logLine(text) {
  G.log.unshift(text);
  if (G.log.length > 7) G.log.pop();
}

export function addFloater(x, y, text, color) {
  G.floaters.push({ x, y, text, color, born: G.time });
}

export function addArc(a, b, color) {
  G.arcs.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, color, born: G.time });
}

function heroBonuses(unit) {
  const has = (id) => G.upgrades.includes(id);
  if (has('edge')) unit.dmg += 1;
  if (has('boots')) unit.move += 1;
  if (has('heart')) { unit.maxHp += 6; unit.hp += 6; }
  if (has('swift')) unit.speed += 2;
  if (has('reach') && ['archer', 'hexer', 'lancer'].includes(unit.kind)) unit.range += 1;
  if (has('aegis')) unit.shield = 6;
}

export function startMap(index, mode = 'campaign', seed = 7) {
  G.mode = mode;
  G.seed = seed;
  G.mapIndex = index;
  const map = mode === 'skirmish' ? skirmishMap(seed) : MAPS[index];
  G.map = map;
  G.grid = map.rows.map((row) => row.split(''));
  G.units = [];
  G.round = 1;
  G.kills = 0;
  G.swaps = 0;
  G.chain = 0;
  G.log = [];
  G.floaters = [];
  G.arcs = [];
  const heroSpots = [[1, 1], [1, 3], [0, 2], [1, 5], [0, 5], [1, 6]];
  const squad = index < 3 ? HERO_ORDER.slice(0, 5) : HERO_ORDER;
  squad.forEach((kind, i) => {
    const [x, y] = heroSpots[i];
    const unit = makeUnit(kind, 'hero', x, y);
    heroBonuses(unit);
    G.units.push(unit);
  });
  const foeSpots = [[8, 1], [9, 3], [8, 5], [9, 6], [8, 3], [9, 1], [8, 6], [9, 5]];
  map.foes.forEach((kind, i) => {
    const [x, y] = foeSpots[i % foeSpots.length];
    const unit = makeUnit(kind, 'foe', x, y);
    if (mode === 'campaign' && index >= 6) { unit.hp += 3; unit.maxHp += 3; }
    G.units.push(unit);
  });
  beginRound();
  G.screen = 'battle';
  G.message = map.objective;
  logLine(map.name);
}

function skirmishMap(seed) {
  const rng = makeRng(seed);
  const glyphs = ['.', '.', '.', '.', 'F', 'H', 'C', 'S', 'W', '+'];
  const rows = [];
  for (let y = 0; y < BOARD_H; y++) {
    let row = '';
    for (let x = 0; x < BOARD_W; x++) {
      row += x < 2 || x > 7 ? '.' : glyphs[Math.floor(rng() * glyphs.length)];
    }
    rows.push(row);
  }
  const kinds = ['husk', 'spitter', 'duelist', 'acolyte', 'brute', 'sniper'];
  const foes = shuffle(rng, kinds).slice(0, 5);
  return { name: 'Skirmish · seed ' + seed, objective: 'Defeat every foe. Every strike swaps tiles!', rows, foes };
}

export function beginRound() {
  G.order = G.units.filter((u) => !u.dead)
    .sort((a, b) => b.speed - a.speed || a.id - b.id)
    .map((u) => u.id);
  G.turnAt = 0;
}

export function activeUnit() {
  while (G.turnAt < G.order.length) {
    const unit = byId(G.order[G.turnAt]);
    if (unit && !unit.dead) return unit;
    G.turnAt++;
  }
  return null;
}

export function heroesAlive() {
  return G.units.filter((u) => u.side === 'hero' && !u.dead);
}

export function foesAlive() {
  return G.units.filter((u) => u.side === 'foe' && !u.dead);
}

export function newCampaign() {
  G.upgrades = [];
  startMap(0, 'campaign');
}
