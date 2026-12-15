// SWAPWARD entry point: game flow (turn order, foe turns, victory and
// relic choice), mouse + keyboard input, the render loop, and staged
// screenshot scenes (?shot=cover|title|boss|upgrade) that render the real
// game in a real mid-battle state.

import { UPGRADES } from './data.js';
import { W, H, tileAtPixel } from './layout.js';
import { G, startMap, newCampaign, activeUnit, beginRound, unitAt, logLine, addFloater } from './state.js';
import { reachableTiles, attackTiles, applyStrike, applyAbility, battleOutcome, startOfTurn, manhattan } from './rules.js';
import { planIntents, runFoeTurn } from './ai.js';
import { drawBoard } from './draw-board.js';
import { drawTurnStrip, drawSidePanel, drawButtons, drawTitle, drawUpgrade, drawEnd,
         BUTTONS, TITLE_BUTTONS, UPGRADE_RECTS } from './draw-hud.js';
import { sfx } from './audio.js';
import { makeRng, shuffle } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

function refresh() {
  planIntents();
}

function checkOutcome() {
  const outcome = battleOutcome();
  if (!outcome) return false;
  if (outcome === 'defeat') {
    G.screen = 'defeat';
    sfx.defeat();
    return true;
  }
  sfx.victory();
  if (G.mode === 'skirmish' || G.mapIndex >= 11) {
    G.screen = 'victory';
  } else {
    const rng = makeRng(1000 + G.mapIndex * 37 + G.kills);
    const pool = UPGRADES.filter((u) => !G.upgrades.includes(u.id));
    G.offers = shuffle(rng, pool).slice(0, 3);
    G.screen = 'upgrade';
  }
  try {
    localStorage.setItem('swapward-progress', JSON.stringify(
      { map: G.mapIndex, upgrades: G.upgrades }));
  } catch { /* storage is optional */ }
  return true;
}

function beginUnitTurn(unit) {
  G.moved = false;
  G.acted = false;
  G.undo = null;
  G.mode2 = 'move';
  startOfTurn(unit);
  if (unit.side === 'foe') {
    G.animLock = performance.now() + 700;
    setTimeout(() => {
      if (G.screen !== 'battle') return;
      runFoeTurn(unit);
      sfx.strike();
      refresh();
      if (!checkOutcome()) advanceTurn();
    }, 700);
  }
}

function advanceTurn() {
  G.turnAt++;
  let unit = activeUnit();
  if (!unit) {
    G.round++;
    beginRound();
    refresh();
    logLine('— Round ' + G.round + ' — read the red telegraphs.');
    unit = activeUnit();
  }
  if (unit) beginUnitTurn(unit);
}

function endPlayerTurn() {
  const unit = activeUnit();
  if (!unit || unit.side !== 'hero') return;
  logLine(unit.name + ' ends turn.');
  refresh();
  if (!checkOutcome()) advanceTurn();
}

function afterAction() {
  refresh();
  if (checkOutcome()) return;
  const unit = activeUnit();
  if (unit && G.moved && G.acted) {
    setTimeout(() => { if (G.screen === 'battle') endPlayerTurn(); }, 450);
  }
}

function clickTile(tile) {
  const unit = activeUnit();
  if (!unit || unit.side !== 'hero' || G.animLock > performance.now()) return;
  const target = unitAt(tile.x, tile.y);
  if (G.mode2 === 'move' && !G.moved) {
    const ok = reachableTiles(unit).some((t) => t.x === tile.x && t.y === tile.y);
    if (ok && !target) {
      G.undo = { x: unit.x, y: unit.y };
      unit.x = tile.x; unit.y = tile.y;
      G.moved = true;
      G.mode2 = 'attack';
      sfx.move();
      logLine(unit.name + ' moves to ' + tile.x + ',' + tile.y + '. Now strike ⇄ or end turn.');
      afterAction();
      return;
    }
  }
  if (G.mode2 === 'attack' && !G.acted && target && target.side === 'foe') {
    if (manhattan(unit, target) <= unit.range) {
      const result = applyStrike(unit, target);
      G.acted = true;
      if (result.hit) { sfx.swap(); sfx.strike(); } else sfx.hurt();
      afterAction();
      return;
    }
    logLine(target.name + ' is out of range ' + unit.range + ' — move closer first.');
    return;
  }
  if (G.mode2 === 'ability' && !G.acted && unit.cooldown === 0) {
    let done = false;
    if (unit.kind === 'archer' && manhattan(unit, tile) <= 4) done = applyAbility(unit, tile);
    else if (unit.kind === 'mender' && target && target.side === 'hero' && target.id !== unit.id &&
             manhattan(unit, target) <= 3) done = applyAbility(unit, target);
    else if (unit.kind === 'hexer' && target && target.side === 'foe' &&
             manhattan(unit, target) <= 3) done = applyAbility(unit, target);
    else if (unit.kind === 'lancer' && target && target.side === 'foe' &&
             manhattan(unit, target) <= 2) done = applyAbility(unit, target);
    if (done) {
      G.acted = true;
      sfx.swap();
      afterAction();
    }
  }
}

function pressButton(id) {
  const unit = activeUnit();
  if (id === 'sound') { G.sound = !G.sound; return; }
  if (id === 'menu') { G.screen = 'title'; return; }
  if (!unit || unit.side !== 'hero') return;
  if (id === 'move') G.mode2 = 'move';
  if (id === 'attack') G.mode2 = 'attack';
  if (id === 'ability') {
    if (unit.cooldown > 0) { logLine('Ability cooling down: ' + unit.cooldown + ' turns.'); return; }
    if (unit.kind === 'blade' || unit.kind === 'warden') {
      if (!G.acted && applyAbility(unit, null)) {
        G.acted = true;
        sfx.heal();
        afterAction();
      }
    } else {
      G.mode2 = 'ability';
      logLine('Choose a target for ' + unit.name + "'s ability.");
    }
  }
  if (id === 'undo' && G.undo && !G.acted) {
    unit.x = G.undo.x; unit.y = G.undo.y;
    G.moved = false;
    G.undo = null;
    G.mode2 = 'move';
    logLine(unit.name + ' takes the move back.');
    refresh();
  }
  if (id === 'end') endPlayerTurn();
  sfx.select();
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    px: (event.clientX - rect.left) * (W / rect.width),
    py: (event.clientY - rect.top) * (H / rect.height),
  };
}

function hit(rects, px, py) {
  return rects.find((r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h);
}

canvas.addEventListener('mousemove', (event) => {
  const { px, py } = canvasPos(event);
  G.hover = tileAtPixel(px, py);
  if (G.hover) G.cursor = { ...G.hover };
});

canvas.addEventListener('click', (event) => {
  const { px, py } = canvasPos(event);
  if (G.screen === 'title' || G.screen === 'victory' || G.screen === 'defeat') {
    const b = hit(TITLE_BUTTONS.map((t) => ({ ...t, y: G.screen === 'title' ? t.y : 440 })), px, py);
    if (b && b.id === 'campaign') { newCampaign(); refresh(); beginUnitTurn(activeUnit()); }
    if (b && b.id === 'skirmish') {
      startMap(0, 'skirmish', 1 + Math.floor(Math.random() * 9999));
      refresh(); beginUnitTurn(activeUnit());
    }
    return;
  }
  if (G.screen === 'upgrade') {
    const idx = UPGRADE_RECTS.findIndex((r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h);
    if (idx >= 0 && G.offers[idx]) chooseUpgrade(idx);
    return;
  }
  const button = hit(BUTTONS, px, py);
  if (button) { pressButton(button.id); return; }
  const tile = tileAtPixel(px, py);
  if (tile) clickTile(tile);
});

function chooseUpgrade(idx) {
  const offer = G.offers[idx];
  G.upgrades.push(offer.id);
  logLine('Relic chosen: ' + offer.name + '.');
  startMap(G.mapIndex + 1, 'campaign');
  refresh();
  beginUnitTurn(activeUnit());
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (G.screen === 'upgrade' && ['1', '2', '3'].includes(key)) {
    chooseUpgrade(Number(key) - 1);
    return;
  }
  if (G.screen !== 'battle') {
    if (key === 'enter' || key === ' ') {
      newCampaign(); refresh(); beginUnitTurn(activeUnit());
    }
    return;
  }
  const moves = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0],
                  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
  if (moves[key]) {
    const [dx, dy] = moves[key];
    G.cursor.x = Math.max(0, Math.min(9, G.cursor.x + dx));
    G.cursor.y = Math.max(0, Math.min(7, G.cursor.y + dy));
    G.hover = { ...G.cursor };
    event.preventDefault();
  } else if (key === 'enter') clickTile({ ...G.cursor });
  else if (key === ' ') { endPlayerTurn(); event.preventDefault(); }
  else if (key === 'tab') { pressButton(G.mode2 === 'move' ? 'attack' : 'move'); event.preventDefault(); }
  else if (key === 'q') pressButton('ability');
  else if (key === 'u') pressButton('undo');
  else if (key === 'm') pressButton('sound');
});

// ---- staged screenshot scenes: real game, real render, mid-battle state
function place(kind, x, y, hp, nth = 0) {
  const unit = G.units.filter((u) => u.kind === kind && !u.dead)[nth];
  if (unit) { unit.x = x; unit.y = y; if (hp) unit.hp = hp; }
  return unit;
}

function makeActive(kind) {
  const unit = G.units.find((u) => u.kind === kind);
  G.order = [unit.id, ...G.order.filter((id) => id !== unit.id)];
  G.turnAt = 0;
  G.moved = false; G.acted = false;
  return unit;
}

function stageShot(name) {
  if (name === 'title') { G.screen = 'title'; return; }
  if (name === 'upgrade') {
    startMap(5, 'campaign');
    G.kills = 5; G.swaps = 14; G.round = 4;
    G.offers = [UPGRADES[12], UPGRADES[14], UPGRADES[15]];
    G.screen = 'upgrade';
    return;
  }
  if (name === 'boss') {
    startMap(13, 'campaign');
    G.chain = 3;
    G.upgrades = ['edge', 'chain'];
    place('blade', 4, 3, 18); place('lancer', 4, 5, 21); place('archer', 3, 4, 20);
    place('warden', 4, 2, 27); place('mender', 1, 5, 15); place('hexer', 2, 2, 19);
    place('king', 6, 3, 41); place('brute', 7, 5, 22); place('duelist', 6, 2, 12);
    place('duelist', 8, 2, 17, 1); place('acolyte', 8, 5, 15); place('sniper', 9, 1, 13);
    const archer = makeActive('archer');
    archer.shield = 6;
    G.mode2 = 'ability';
    G.hover = { x: 6, y: 3 };
    G.cursor = { x: 6, y: 3 };
    G.round = 5; G.swaps = 23; G.kills = 2;
    logLine('Hex marks the Exchange King: next hit swaps him with his Brute!');
    logLine('Odette raises the Bulwark: every hero shielded 8.');
    refresh();
    const king = G.units.find((u) => u.kind === 'king');
    if (king) king.marked = true;
    addFloater(6, 3, 'ARROW RAIN 3x3', '#ffb3e2');
    return;
  }
  // cover: map 5, lancer about to swap a brute off the high steps
  startMap(4, 'campaign');
  G.upgrades = ['chain', 'venom'];
  G.chain = 3;
  place('blade', 7, 3, 19); place('lancer', 6, 1, 24); place('archer', 2, 2, 20);
  place('warden', 3, 4, 30); place('mender', 1, 4, 17); place('hexer', 3, 6, 19);
  place('brute', 7, 2, 21); place('husk', 8, 4, 9); place('husk', 9, 6, 16, 1);
  place('sniper', 9, 2, 13); place('spitter', 8, 6, 14);
  const lancer = makeActive('lancer');
  lancer.chainBonus = 3;
  G.mode2 = 'attack';
  G.hover = { x: 7, y: 2 };
  G.cursor = { x: 7, y: 2 };
  G.round = 3; G.swaps = 11; G.kills = 1;
  logLine('SWAP: Bram takes the Husk tile; Husk is thrown onto spikes.');
  logLine('Exchange Chain x3: every landing beside an ally adds damage.');
  refresh();
  addFloater(7, 2, 'CHAIN x3 · FLANK +2 · HIGH +2', '#7CFC9a');
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  stageShot(shot);
} else {
  G.screen = 'title';
}

let last = performance.now();
function frame(now) {
  G.time = now / 1000;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  ctx.save();
  if (G.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
    G.shake *= Math.pow(0.001, dt);
  }
  ctx.fillStyle = '#0e2233';
  ctx.fillRect(-10, -10, W + 20, H + 20);
  if (G.screen === 'title') {
    drawTitle(ctx);
  } else if (G.screen === 'upgrade') {
    drawBoard(ctx, activeUnit());
    drawTurnStrip(ctx, activeUnit());
    drawUpgrade(ctx);
  } else if (G.screen === 'victory' || G.screen === 'defeat') {
    drawBoard(ctx, activeUnit());
    drawTurnStrip(ctx, activeUnit());
    drawEnd(ctx, G.screen === 'victory');
  } else {
    const active = activeUnit();
    drawBoard(ctx, active);
    drawTurnStrip(ctx, active);
    drawSidePanel(ctx, active);
    drawButtons(ctx, active);
  }
  ctx.restore();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
