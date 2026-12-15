// Tactics rules: movement reach, attack ranges, damage forecast with the
// swap landing spelled out, strike resolution, abilities and win checks.
// The forecast is the game: you always see where a swap will put you.

import { BOARD_W, BOARD_H, TERRAIN } from './data.js';
import { G, unitAt, terrainAt, logLine, addFloater, addArc, heroesAlive, foesAlive } from './state.js';

export function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function inBounds(x, y) {
  return x >= 0 && y >= 0 && x < BOARD_W && y < BOARD_H;
}

// Dijkstra over terrain costs; occupied tiles block pathing and landing.
export function reachableTiles(unit) {
  const dist = new Map();
  const key = (x, y) => x + ',' + y;
  dist.set(key(unit.x, unit.y), 0);
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBounds(x, y)) continue;
      const terrain = TERRAIN[terrainAt(x, y)];
      if (terrain.wall) continue;
      const occupant = unitAt(x, y);
      if (occupant && occupant.id !== unit.id) continue;
      const cost = cur.cost + terrain.cost;
      if (cost > unit.move) continue;
      if (dist.has(key(x, y)) && dist.get(key(x, y)) <= cost) continue;
      dist.set(key(x, y), cost);
      queue.push({ x, y, cost });
    }
  }
  return [...dist.entries()].map(([k, cost]) => {
    const [x, y] = k.split(',').map(Number);
    return { x, y, cost };
  });
}

export function attackTiles(unit, from = unit) {
  const tiles = [];
  for (let y = 0; y < BOARD_H; y++) {
    for (let x = 0; x < BOARD_W; x++) {
      const d = Math.abs(x - from.x) + Math.abs(y - from.y);
      if (d >= 1 && d <= unit.range && !TERRAIN[terrainAt(x, y)].wall) tiles.push({ x, y });
    }
  }
  return tiles;
}

export function flankBonus(attacker, defender) {
  const allies = G.units.filter((u) => !u.dead && u.side === attacker.side && u.id !== attacker.id);
  const beside = allies.some((u) => manhattan(u, defender) === 1);
  if (!beside) return 0;
  return attacker.side === 'hero' && G.upgrades.includes('banner') ? 4 : 2;
}

// Full forecast for a strike from `from` (defaults to attacker's tile).
// Includes the swap landing tile and what that tile will do to you.
export function forecast(attacker, defender, from = attacker) {
  const fromTerrain = TERRAIN[terrainAt(from.x, from.y)];
  const defTerrain = TERRAIN[terrainAt(defender.x, defender.y)];
  const high = fromTerrain.high ? 2 : 0;
  const flank = flankBonus(attacker, defender);
  const chain = attacker.chainBonus || 0;
  const meter = attacker.side === 'hero' ? Math.min(3, G.chain || 0) : 0;
  const oath = attacker.side === 'hero' && G.upgrades.includes('oath') &&
    attacker.hp * 2 < attacker.maxHp ? 4 : 0;
  const cover = defTerrain.cover || 0;
  const stone = defender.side === 'hero' && G.upgrades.includes('stone') ? 1 : 0;
  const dmg = Math.max(1, attacker.dmg + high + flank + chain + meter + oath - cover - stone);
  const hit = defTerrain.name === 'Thornwood' ? 85 : 100;
  const lands = attacker.swap ? { x: defender.x, y: defender.y } : { x: from.x, y: from.y };
  const landTerrain = TERRAIN[terrainAt(lands.x, lands.y)];
  const hazard = attacker.swap ? (landTerrain.hazard || 0) : 0;
  const kills = dmg >= defender.hp + defender.shield;
  let counter = 0;
  if (!kills && manhattan(defender, lands) <= defender.range) {
    counter = Math.max(1, Math.floor(defender.dmg / 2) - (landTerrain.cover || 0));
    if (defender.side === 'hero' && G.upgrades.includes('mirror')) counter += 3;
  }
  return { dmg, hit, high, flank, chain, meter, oath, cover, lands, hazard, kills, counter,
           swap: attacker.swap, landName: landTerrain.name };
}

function dealDamage(target, amount, sourceName) {
  let left = amount;
  if (target.shield > 0) {
    const absorbed = Math.min(target.shield, left);
    target.shield -= absorbed;
    left -= absorbed;
    if (absorbed) addFloater(target.x, target.y, 'shield -' + absorbed, '#8ef2ff');
  }
  target.hp -= left;
  target.flash = G.time;
  addFloater(target.x, target.y, '-' + amount, target.side === 'hero' ? '#ff6b6b' : '#ffd94d');
  if (target.hp <= 0 && !target.dead) {
    target.dead = true;
    target.hp = 0;
    addFloater(target.x, target.y, 'DOWN', '#ffffff');
    logLine(target.name + ' is down' + (sourceName ? ' — ' + sourceName : '') + '.');
    if (target.side === 'foe') G.kills++;
  }
  return target.dead;
}

function landingEffects(unit, foeSwapped) {
  const terrain = TERRAIN[terrainAt(unit.x, unit.y)];
  if (terrain.hazard) {
    let dmg = terrain.hazard;
    if (foeSwapped && unit.side === 'foe' && G.upgrades.includes('thorns')) dmg += 4;
    logLine(unit.name + ' lands on spikes: ' + dmg + ' damage.');
    dealDamage(unit, dmg, 'spike bed');
  }
  if (foeSwapped && unit.side === 'foe' && G.upgrades.includes('venom') && !unit.dead) {
    logLine('Venom Exchange: ' + unit.name + ' takes 2 venom damage.');
    dealDamage(unit, 2, 'venom exchange');
  }
  if (unit.side === 'hero' && !unit.dead) {
    const besideAlly = G.units.some((u) => !u.dead && u.side === 'hero' && u.id !== unit.id && manhattan(u, unit) === 1);
    // Exchange Chain meter: landing beside an ally builds the chain,
    // landing alone breaks it. Each stack adds +1 damage (cap +3).
    G.chain = besideAlly ? Math.min(5, (G.chain || 0) + 1) : 0;
    if (besideAlly) addFloater(unit.x, unit.y, 'CHAIN x' + G.chain, '#7CFC9a');
    if (G.upgrades.includes('chain')) unit.chainBonus = besideAlly ? 3 : 0;
    if (G.upgrades.includes('greed') && (terrain.high || terrain.heal) && unit.hp < unit.maxHp) {
      unit.hp = Math.min(unit.maxHp, unit.hp + 4);
      addFloater(unit.x, unit.y, '+4 gilded', '#ffe9a8');
      logLine('Gilded Landing: ' + unit.name + ' heals 4 on the ' + terrain.name + '.');
    }
  }
}

// Resolve a basic strike: damage, then the exchange of tiles, then the
// defender's anchored counter (which never swaps back).
export function applyStrike(attacker, defender) {
  const f = forecast(attacker, defender);
  const roll = Math.random() * 100;
  if (roll > f.hit) {
    addFloater(defender.x, defender.y, 'MISS — thornwood cover', '#cfd8dc');
    logLine(attacker.name + ' misses ' + defender.name + ': thornwood cover (' + f.hit + '% hit).');
    return { hit: false, forecast: f };
  }
  const ax = attacker.x, ay = attacker.y;
  const wasMarked = defender.marked;
  defender.marked = false;
  const died = dealDamage(defender, f.dmg, attacker.name + ' strikes');
  logLine(attacker.name + ' hits ' + defender.name + ' for ' + f.dmg +
    (f.flank ? ' (flank +' + f.flank + ')' : '') + (f.high ? ' (high ground +' + f.high + ')' : '') + '.');
  attacker.chainBonus = 0;
  if (attacker.swap) {
    G.swaps++;
    addArc(attacker, defender, attacker.side === 'hero' ? '#ffd94d' : '#ff6b6b');
    attacker.x = defender.x; attacker.y = defender.y;
    if (!died) {
      defender.x = ax; defender.y = ay;
      logLine('SWAP: ' + attacker.name + ' takes ' + defender.name + "'s tile; " +
        defender.name + ' is thrown to ' + attacker.name + "'s old tile.");
      landingEffects(defender, true);
    } else {
      logLine(attacker.name + ' swaps onto the fallen tile.');
      if (attacker.side === 'hero' && G.upgrades.includes('vamp')) {
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + 5);
        addFloater(attacker.x, attacker.y, '+5 siphon', '#7CFC9a');
      }
    }
    if (!attacker.dead) landingEffects(attacker, false);
  }
  if (wasMarked && !defender.dead) {
    const allies = G.units.filter((u) => !u.dead && u.side === defender.side && u.id !== defender.id);
    if (allies.length) {
      allies.sort((a, b) => manhattan(a, defender) - manhattan(b, defender));
      const other = allies[0];
      addArc(defender, other, '#8ef2ff');
      [defender.x, other.x] = [other.x, defender.x];
      [defender.y, other.y] = [other.y, defender.y];
      logLine('Mark of Exchange: ' + defender.name + ' swaps with ' + other.name + '!');
      G.swaps++;
    }
  }
  if (!died && !defender.dead && !attacker.dead && f.counter > 0 &&
      manhattan(defender, attacker) <= defender.range) {
    logLine(defender.name + ' counters for ' + f.counter + ' (anchored: no swap back).');
    dealDamage(attacker, f.counter, 'counter');
  }
  G.shake = Math.min(6, 2 + f.dmg / 3);
  return { hit: true, forecast: f };
}

// Class abilities. Each returns true when it consumed the action.
export function applyAbility(unit, target) {
  const cd = G.upgrades.includes('focus') ? 2 : 3;
  if (unit.kind === 'blade') {
    let hitAny = false;
    for (const foe of foesAlive()) {
      if (manhattan(unit, foe) === 1) { dealDamage(foe, 6, 'Whirl'); hitAny = true; }
    }
    if (hitAny) logLine(unit.name + ' whirls: 6 damage to every adjacent foe.');
    unit.cooldown = cd;
    return hitAny;
  }
  if (unit.kind === 'warden') {
    for (const hero of heroesAlive()) {
      hero.shield += 8;
      addFloater(hero.x, hero.y, 'SHIELD +8', '#8ef2ff');
    }
    logLine(unit.name + ' raises the Bulwark: every hero shielded 8.');
    unit.cooldown = cd;
    return true;
  }
  if (!target) return false;
  if (unit.kind === 'archer') {
    for (const foe of foesAlive()) {
      if (Math.abs(foe.x - target.x) <= 1 && Math.abs(foe.y - target.y) <= 1) {
        dealDamage(foe, 5, 'Arrow Rain');
      }
    }
    addFloater(target.x, target.y, 'ARROW RAIN', '#ffb3e2');
    logLine(unit.name + ' rains arrows on a 3x3 area: 5 damage.');
    unit.cooldown = cd;
    return true;
  }
  if (unit.kind === 'mender') {
    target.hp = Math.min(target.maxHp, target.hp + 10);
    addFloater(target.x, target.y, '+10 heal', '#7CFC9a');
    addArc(unit, target, '#7CFC9a');
    [unit.x, target.x] = [target.x, unit.x];
    [unit.y, target.y] = [target.y, unit.y];
    G.swaps++;
    logLine(unit.name + ' rescue-swaps with ' + target.name + ' and heals 10.');
    unit.cooldown = cd;
    return true;
  }
  if (unit.kind === 'hexer') {
    target.marked = true;
    addFloater(target.x, target.y, 'MARKED', '#8ef2ff');
    logLine(unit.name + ' marks ' + target.name + ': next hit swaps it with its nearest ally.');
    unit.cooldown = cd;
    return true;
  }
  if (unit.kind === 'lancer') {
    // target is a foe; vault beside it is handled by movement, strike is boosted
    const before = unit.dmg;
    unit.dmg = 7;
    applyStrike(unit, target);
    unit.dmg = before;
    unit.cooldown = cd;
    return true;
  }
  return false;
}

export function battleOutcome() {
  if (foesAlive().length === 0) return 'victory';
  if (heroesAlive().length === 0) return 'defeat';
  return null;
}

export function startOfTurn(unit) {
  if (unit.cooldown > 0) unit.cooldown--;
  const terrain = TERRAIN[terrainAt(unit.x, unit.y)];
  if (terrain.heal && unit.hp < unit.maxHp) {
    unit.hp = Math.min(unit.maxHp, unit.hp + terrain.heal);
    addFloater(unit.x, unit.y, '+' + terrain.heal + ' shrine', '#7CFC9a');
    logLine(unit.name + ' rests on the shrine: +' + terrain.heal + ' HP.');
  }
}
