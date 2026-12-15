// HUD: turn-order strip, forecast panel, enemy intent list, battle log,
// action buttons, and the title / upgrade / end screens. Five systems are
// readable in every screenshot: order, forecast, intent, terrain, log.

import { CLASSES, ENEMIES, MAPS, UPGRADES, HERO_ORDER } from './data.js';
import { W, H, PANEL_X, PANEL_W } from './layout.js';
import { G, unitAt, byId, foesAlive, heroesAlive } from './state.js';
import { forecast } from './rules.js';
import { terrainLabel } from './draw-board.js';

export const BUTTONS = [
  { id: 'move', label: 'MOVE', hint: 'blue tiles', x: 24, y: 716, w: 150, h: 64 },
  { id: 'attack', label: 'STRIKE ⇄', hint: 'swap on hit', x: 186, y: 716, w: 170, h: 64 },
  { id: 'ability', label: 'ABILITY', hint: 'class skill', x: 368, y: 716, w: 170, h: 64 },
  { id: 'undo', label: 'UNDO', hint: 'take move back', x: 550, y: 716, w: 130, h: 64 },
  { id: 'end', label: 'END TURN ▸', hint: 'next in order', x: 692, y: 716, w: 170, h: 64 },
  { id: 'sound', label: 'SOUND', hint: 'on / off', x: 1062, y: 716, w: 90, h: 64 },
  { id: 'menu', label: 'MENU', hint: 'title screen', x: 1164, y: 716, w: 92, h: 64 },
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = 'rgba(18,32,44,0.92)') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,77,0.5)'; ctx.lineWidth = 2; ctx.stroke();
}

function text(ctx, str, x, y, size = 16, color = '#ffffff', bold = false, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = (bold ? 'bold ' : '') + size + 'px system-ui, sans-serif';
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}

export function drawTurnStrip(ctx, active) {
  ctx.fillStyle = '#0e2233';
  ctx.fillRect(0, 0, W, 84);
  text(ctx, 'SWAPWARD', 24, 36, 30, '#ffd94d', true);
  text(ctx, 'every strike swaps tiles ⇄', 24, 62, 15, '#bfe9ff');
  text(ctx, 'TURN ORDER · round ' + G.round, 330, 26, 14, '#8ef2ff', true);
  let x = 330;
  const ids = G.order.slice(G.turnAt).concat(G.order.slice(0, G.turnAt));
  for (const id of ids.slice(0, 11)) {
    const u = byId(id);
    if (!u || u.dead) continue;
    const spec = u.side === 'hero' ? CLASSES[u.kind] : ENEMIES[u.kind];
    const isActive = active && u.id === active.id;
    ctx.fillStyle = isActive ? '#ffd94d' : spec.color;
    roundRect(ctx, x, 34, 68, 42, 8); ctx.fill();
    ctx.strokeStyle = u.side === 'hero' ? '#19c2d8' : '#e53935'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, u.name.replace('Exchange King', 'King'), x + 34, 52, 13, isActive ? '#2b2118' : '#ffffff', true, 'center');
    text(ctx, spec.name + ' ' + u.hp + 'hp', x + 34, 69, 10, isActive ? '#2b2118' : '#e3f2fd', false, 'center');
    x += 73;
  }
  text(ctx, 'foes left ' + foesAlive().length + ' · swaps ' + G.swaps, 1256, 30, 15, '#ffffff', true, 'right');
  if (G.chain > 0) {
    ctx.fillStyle = 'rgba(20,60,35,0.95)';
    roundRect(ctx, 24, 66, 252, 24, 8); ctx.fill();
    text(ctx, '⛓ EXCHANGE CHAIN x' + G.chain + ' (+' + Math.min(3, G.chain) + ' dmg)',
      36, 83, 15, '#7CFC9a', true);
  }
}

export function drawSidePanel(ctx, active) {
  panel(ctx, PANEL_X, 96, PANEL_W, 608);
  const x = PANEL_X + 18;
  let y = 128;
  text(ctx, G.map ? G.map.name : '', x, y, 21, '#ffd94d', true); y += 26;
  text(ctx, G.message, x, y, 15, '#e3f2fd'); y += 30;

  if (active) {
    const spec = active.side === 'hero' ? CLASSES[active.kind] : ENEMIES[active.kind];
    ctx.fillStyle = spec.color;
    roundRect(ctx, x, y - 20, PANEL_W - 36, 64, 10); ctx.fill();
    text(ctx, (active.side === 'hero' ? '▶ ' : '☠ ') + active.name + ' · ' + spec.name, x + 12, y + 4, 20, '#ffffff', true);
    text(ctx, 'HP ' + active.hp + '/' + active.maxHp + '   MOVE ' + active.move + '   RANGE ' + active.range +
      '   DMG ' + active.dmg + (active.swap ? '   ⇄ SWAPS' : '   anchored'), x + 12, y + 28, 15, '#ffffff', true);
    y += 62;
    if (active.side === 'hero') {
      text(ctx, 'Ability: ' + spec.ability + (active.cooldown ? ' (cooling ' + active.cooldown + ')' : ' — READY'),
        x, y, 16, '#8ef2ff', true); y += 22;
      text(ctx, spec.abilityText, x, y, 14, '#cfd8dc'); y += 28;
    }
  }

  // forecast box when hovering a foe
  const hoverUnit = G.hover ? unitAt(G.hover.x, G.hover.y) : null;
  if (active && active.side === 'hero' && hoverUnit && hoverUnit.side === 'foe') {
    const f = forecast(active, hoverUnit);
    const raining = G.mode2 === 'ability' && active.kind === 'archer';
    panel(ctx, x, y, PANEL_W - 36, 128, raining ? 'rgba(46,26,80,0.95)' : 'rgba(80,26,10,0.95)');
    text(ctx, raining ? 'ARROW RAIN — 3x3 area, 5 damage to every foe inside' :
      'FORECAST — ' + active.name + ' ⇄ ' + hoverUnit.name, x + 12, y + 26, 16, '#ffd94d', true);
    text(ctx, 'Damage ' + f.dmg + ' · hit ' + f.hit + '%' +
      (f.flank ? ' · flank+' + f.flank : '') + (f.high ? ' · high+' + f.high : '') +
      (f.meter ? ' · chain+' + f.meter : '') + (f.oath ? ' · oath+' + f.oath : '') +
      (f.cover ? ' · cover-' + f.cover : ''), x + 12, y + 52, 15.5, '#ffffff', true);
    text(ctx, !f.swap ? 'Anchored shot: you stay put, no swap.' :
      f.kills ? 'KILL — you swap onto the fallen tile.' :
      'Swap: you land on ' + f.landName + (f.hazard ? ' — SPIKES ' + f.hazard + ' damage!' : '.'),
      x + 12, y + 76, 15, f.hazard ? '#ffab91' : '#c8e6c9', true);
    text(ctx, f.counter ? 'Counter ' + f.counter + ' (anchored, no swap back).' : 'No counter from there.',
      x + 12, y + 100, 15, '#e3f2fd');
    y += 142;
  } else if (G.hover) {
    const t = terrainLabel(G.hover.x, G.hover.y);
    panel(ctx, x, y, PANEL_W - 36, 64, 'rgba(30,50,66,0.95)');
    text(ctx, t.name, x + 12, y + 26, 17, '#ffd94d', true);
    text(ctx, t.note, x + 12, y + 48, 14, '#e3f2fd');
    y += 78;
  }

  // enemy intent list
  text(ctx, '⚠ ENEMY INTENT (telegraphed)', x, y, 16, '#ff8a80', true); y += 24;
  for (const foe of foesAlive().slice(0, 5)) {
    const it = foe.intent;
    const target = it ? byId(it.targetId) : null;
    const line = !it ? foe.name + ': —' :
      it.dmg > 0 ? foe.name + ' → ' + (target ? target.name : '?') + ' for ' + it.dmg +
        (foe.swap ? ' then swaps ⇄' : '') + (it.hazard ? ' onto spikes!' : '') :
        foe.name + ' advances toward ' + (target ? target.name : 'you');
    text(ctx, '• ' + line, x, y, 15, '#ffe0b2'); y += 21;
  }
  y += 8;
  text(ctx, 'BATTLE LOG', x, y, 15, '#8ef2ff', true); y += 22;
  for (const line of G.log.slice(0, 6)) {
    text(ctx, line.length > 58 ? line.slice(0, 57) + '…' : line, x, y, 13.5, '#cfd8dc'); y += 19;
  }
  if (G.upgrades.length) {
    const names = G.upgrades.map((id) => (UPGRADES.find((u) => u.id === id) || {}).name).join(' · ');
    text(ctx, 'Relics: ' + names, x, 692, 13, '#ffe9a8');
  }
}

export function drawButtons(ctx, active) {
  ctx.fillStyle = '#0e2233';
  ctx.fillRect(0, 704, W, 96);
  for (const b of BUTTONS) {
    const on = (b.id === G.mode2) ||
      (b.id === 'ability' && active && active.cooldown === 0 && G.mode2 === 'ability');
    ctx.fillStyle = b.id === 'end' ? '#2e7d32' : on ? '#ff8f00' : '#1d4258';
    roundRect(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + 30, 18, '#ffffff', true, 'center');
    text(ctx, b.hint, b.x + b.w / 2, b.y + 52, 12.5, '#e3f2fd', false, 'center');
  }
  text(ctx, 'Tab · Space · Q · U', 955, 742, 13.5, '#bfe9ff', false, 'center');
}

export function drawTitle(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#0e2a3f'); grad.addColorStop(0.6, '#14506b'); grad.addColorStop(1, '#0e2233');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  // decorative court grid
  for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) {
    ctx.fillStyle = (x + y) % 2 ? 'rgba(236,217,168,0.10)' : 'rgba(236,217,168,0.05)';
    ctx.fillRect(x * 80, 470 + y * 42, 80, 42);
  }
  text(ctx, 'SWAPWARD', W / 2, 130, 96, '#ffd94d', true, 'center');
  text(ctx, 'THE EXCHANGE COURT', W / 2, 172, 30, '#8ef2ff', true, 'center');
  text(ctx, 'Every strike swaps your tile with your target. Kill from safety — land in the fire.',
    W / 2, 216, 22, '#ffffff', false, 'center');
  text(ctx, '14 maps · 6 hero classes · 6 abilities · 7 foe kinds + boss · 8 terrains · 16 relics · chain meter',
    W / 2, 250, 20, '#ffe9a8', true, 'center');
  // roster cards
  let x = 70;
  for (const kind of HERO_ORDER) {
    const c = CLASSES[kind];
    panel(ctx, x, 290, 180, 150, 'rgba(18,32,44,0.92)');
    ctx.fillStyle = c.color; roundRect(ctx, x + 10, 302, 160, 34, 8); ctx.fill();
    text(ctx, c.name.toUpperCase(), x + 90, 326, 19, '#ffffff', true, 'center');
    text(ctx, 'HP ' + c.hp + ' · MV ' + c.move + ' · RNG ' + c.range, x + 90, 362, 14.5, '#e3f2fd', true, 'center');
    text(ctx, 'DMG ' + c.dmg + (c.swap ? ' · ⇄ SWAPS' : ' · anchored'), x + 90, 384, 14.5, '#ffd94d', true, 'center');
    text(ctx, c.ability, x + 90, 412, 15, '#8ef2ff', true, 'center');
    x += 192;
  }
  // map route
  text(ctx, 'CAMPAIGN ROUTE', W / 2, 492, 18, '#8ef2ff', true, 'center');
  MAPS.forEach((m, i) => {
    const mx = 92 + i * 82;
    const last = i === MAPS.length - 1;
    ctx.fillStyle = last ? '#b71c1c' : '#1d7fb8';
    ctx.beginPath(); ctx.arc(mx, 532, 25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, last ? '♛' : String(i + 1), mx, 541, 19, '#ffffff', true, 'center');
    if (!last) { ctx.strokeStyle = 'rgba(255,217,77,0.6)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(mx + 25, 532); ctx.lineTo(mx + 57, 532); ctx.stroke(); }
  });
  text(ctx, MAPS[MAPS.length - 1].name, W / 2, 584, 16, '#ffab91', true, 'center');
  // start buttons (rects shared with input via TITLE_BUTTONS)
  for (const b of TITLE_BUTTONS) {
    ctx.fillStyle = b.id === 'campaign' ? '#2e7d32' : '#1d4258';
    roundRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + 36, 24, '#ffffff', true, 'center');
    text(ctx, b.hint, b.x + b.w / 2, b.y + 62, 14, '#e3f2fd', false, 'center');
  }
  text(ctx, 'Mouse + keyboard · enemy intent is telegraphed · forecast shows your swap landing',
    W / 2, 772, 15, '#bfe9ff', false, 'center');
}

export const TITLE_BUTTONS = [
  { id: 'campaign', label: '▶ CAMPAIGN — 14 MAPS', hint: 'relic after every victory', x: 290, y: 618, w: 340, h: 78 },
  { id: 'skirmish', label: '⚔ SKIRMISH', hint: 'seeded one-off battle', x: 660, y: 618, w: 340, h: 78 },
];

export function drawUpgrade(ctx) {
  ctx.fillStyle = 'rgba(8,20,30,0.88)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'VICTORY — THE COURT IS YOURS', W / 2, 150, 52, '#ffd94d', true, 'center');
  text(ctx, 'Map ' + (G.mapIndex + 1) + ' cleared · ' + G.kills + ' foes down · ' + G.swaps +
    ' swaps · round ' + G.round, W / 2, 196, 22, '#e3f2fd', false, 'center');
  text(ctx, 'Choose 1 of 3 relics for the road ahead:', W / 2, 248, 22, '#8ef2ff', true, 'center');
  G.offers.forEach((offer, i) => {
    const x = 190 + i * 320;
    panel(ctx, x, 290, 280, 240, 'rgba(24,48,66,0.97)');
    text(ctx, '✦', x + 140, 356, 54, '#ffd94d', true, 'center');
    text(ctx, offer.name, x + 140, 404, 26, '#ffffff', true, 'center');
    const words = offer.text.split(' ');
    let line = '', ly = 442;
    for (const word of words) {
      if ((line + word).length > 26) { text(ctx, line, x + 140, ly, 17, '#cfd8dc', false, 'center'); ly += 24; line = ''; }
      line += word + ' ';
    }
    text(ctx, line, x + 140, ly, 17, '#cfd8dc', false, 'center');
    text(ctx, 'click or press ' + (i + 1), x + 140, 506, 14, '#8ef2ff', false, 'center');
  });
  text(ctx, 'Next: ' + (MAPS[G.mapIndex + 1] ? MAPS[G.mapIndex + 1].name : 'the throne'),
    W / 2, 600, 20, '#ffe9a8', true, 'center');
}

export const UPGRADE_RECTS = [0, 1, 2].map((i) => ({ x: 190 + i * 320, y: 290, w: 280, h: 240 }));

export function drawEnd(ctx, won) {
  ctx.fillStyle = 'rgba(8,20,30,0.88)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, won ? '♛ EXCHANGE KING DETHRONED' : 'THE COURT CLAIMS YOU', W / 2, 260, 54,
    won ? '#ffd94d' : '#ff8a80', true, 'center');
  text(ctx, won ? 'Fourteen maps, every tile traded. The court is yours.' :
    'Your heroes were swapped into the fire. Read the telegraphs and try again.',
    W / 2, 316, 22, '#e3f2fd', false, 'center');
  text(ctx, 'Foes down ' + G.kills + ' · swaps ' + G.swaps + ' · heroes standing ' + heroesAlive().length,
    W / 2, 366, 20, '#ffe9a8', true, 'center');
  for (const b of TITLE_BUTTONS) {
    ctx.fillStyle = b.id === 'campaign' ? '#2e7d32' : '#1d4258';
    roundRect(ctx, b.x, 440, b.w, b.h, 12); ctx.fill();
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, b.id === 'campaign' ? '↻ PLAY AGAIN' : b.label, b.x + b.w / 2, 476, 24, '#ffffff', true, 'center');
  }
}
