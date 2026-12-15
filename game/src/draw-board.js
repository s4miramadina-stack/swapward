// Board rendering: terrain you can read at thumbnail size, move and
// attack overlays that never hide the tiles, enemy telegraphs with exact
// damage, and the two-way swap arrow with a ghost of where you will land.

import { BOARD_W, BOARD_H, TERRAIN } from './data.js';
import { TILE, OX, OY, tileCenter } from './layout.js';
import { G, unitAt, byId, terrainAt } from './state.js';
import { reachableTiles, attackTiles, forecast } from './rules.js';
import { drawUnit } from './draw-units.js';

const TILE_COLORS = {
  '.': ['#ecd9a8', '#e2cb92'], 'F': ['#7fb069', '#6da35c'], 'H': ['#f2c14e', '#e8b23e'],
  'C': ['#b8b2a7', '#a89f92'], 'S': ['#e8a2c0', '#dd8fb2'], 'W': ['#5db9e8', '#4aa8dc'],
  '+': ['#ffe9a8', '#ffd94d'], '#': ['#4a4038', '#3d342c'],
};

function drawTerrainIcon(ctx, glyph, px, py) {
  ctx.save();
  ctx.translate(px, py);
  if (glyph === 'F') {
    ctx.fillStyle = '#2d6a4f';
    for (const [dx, dy, s] of [[-14, 8, 1], [12, 4, 0.85], [0, -12, 1.1]]) {
      ctx.beginPath();
      ctx.moveTo(dx, dy - 22 * s); ctx.lineTo(dx - 13 * s, dy + 8 * s); ctx.lineTo(dx + 13 * s, dy + 8 * s);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('COVER -2', 0, 30);
  } else if (glyph === 'H') {
    ctx.strokeStyle = 'rgba(122,72,0,0.65)'; ctx.lineWidth = 4;
    for (const dy of [-16, -4, 8]) {
      ctx.beginPath(); ctx.moveTo(-24, dy + 10); ctx.lineTo(0, dy - 6); ctx.lineTo(24, dy + 10); ctx.stroke();
    }
    ctx.fillStyle = '#7a4800'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('HIGH +2 DMG', 0, 30);
  } else if (glyph === 'C') {
    ctx.fillStyle = '#6d675e';
    ctx.fillRect(-24, -6, 48, 26);
    ctx.fillStyle = '#8a8478'; ctx.fillRect(-24, -14, 48, 10);
    ctx.strokeStyle = '#4a453e'; ctx.lineWidth = 2; ctx.strokeRect(-24, -14, 48, 34);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('COVER -3', 0, 32);
  } else if (glyph === 'S') {
    ctx.fillStyle = '#8e2453';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 13 - 6, 16); ctx.lineTo(i * 13, -18 + Math.abs(i) * 5); ctx.lineTo(i * 13 + 6, 16);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('SPIKES 4', 0, 32);
  } else if (glyph === 'W') {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3;
    for (const dy of [-14, 0, 14]) {
      ctx.beginPath();
      for (let x = -26; x <= 26; x += 4) ctx.lineTo(x, dy + Math.sin(x / 7) * 3);
      ctx.stroke();
    }
    ctx.fillStyle = '#083b5c'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('CANAL SLOW', 0, 32);
  } else if (glyph === '+') {
    ctx.fillStyle = '#d97706';
    ctx.fillRect(-5, -22, 10, 36); ctx.fillRect(-17, -12, 34, 10);
    ctx.fillStyle = '#7a4800'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('SHRINE +4', 0, 32);
  } else if (glyph === '#') {
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2;
    for (const dy of [-18, 0, 18]) { ctx.beginPath(); ctx.moveTo(-34, dy); ctx.lineTo(34, dy); ctx.stroke(); }
    for (const dx of [-16, 8]) { ctx.beginPath(); ctx.moveTo(dx, -34); ctx.lineTo(dx, 34); ctx.stroke(); }
  }
  ctx.restore();
}

function overlayTile(ctx, x, y, fill, stroke) {
  ctx.fillStyle = fill;
  ctx.fillRect(OX + x * TILE + 2, OY + y * TILE + 2, TILE - 4, TILE - 4);
  if (stroke) {
    ctx.strokeStyle = stroke; ctx.lineWidth = 3;
    ctx.strokeRect(OX + x * TILE + 3, OY + y * TILE + 3, TILE - 6, TILE - 6);
  }
}

function dashedArrow(ctx, a, b, color, label) {
  const A = tileCenter(a.x, a.y), B = tileCenter(b.x, b.y);
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.moveTo(A.px, A.py - 18);
  ctx.quadraticCurveTo((A.px + B.px) / 2, Math.min(A.py, B.py) - 64, B.px, B.py - 18);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(B.px - 8, B.py - 30); ctx.lineTo(B.px + 8, B.py - 30); ctx.lineTo(B.px, B.py - 14);
  ctx.closePath(); ctx.fill();
  if (label) {
    ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center';
    const mx = (A.px + B.px) / 2, my = Math.min(A.py, B.py) - 58;
    const tw = ctx.measureText(label).width + 14;
    ctx.fillStyle = 'rgba(20,16,8,0.85)';
    ctx.fillRect(mx - tw / 2, my - 16, tw, 22);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, mx, my);
  }
  ctx.restore();
}

export function drawBoard(ctx, active) {
  // frame
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(OX - 6, OY - 6, BOARD_W * TILE + 12, BOARD_H * TILE + 12);
  for (let y = 0; y < BOARD_H; y++) {
    for (let x = 0; x < BOARD_W; x++) {
      const glyph = terrainAt(x, y);
      ctx.fillStyle = TILE_COLORS[glyph][(x + y) % 2];
      ctx.fillRect(OX + x * TILE, OY + y * TILE, TILE, TILE);
      ctx.strokeStyle = 'rgba(90,64,32,0.35)'; ctx.lineWidth = 1;
      ctx.strokeRect(OX + x * TILE + 0.5, OY + y * TILE + 0.5, TILE - 1, TILE - 1);
      const { px, py } = tileCenter(x, y);
      if (glyph !== '.') drawTerrainIcon(ctx, glyph, px, py);
    }
  }

  // enemy telegraphs under units: target tile hatch + damage badge
  for (const foe of G.units) {
    if (foe.dead || foe.side !== 'foe' || !foe.intent || foe.intent.dmg <= 0) continue;
    const target = byId(foe.intent.targetId);
    if (!target || target.dead) continue;
    overlayTile(ctx, target.x, target.y, 'rgba(229,57,53,0.28)', 'rgba(229,57,53,0.9)');
    const { px, py } = tileCenter(target.x, target.y);
    ctx.fillStyle = '#b71c1c';
    ctx.beginPath(); ctx.arc(px + 28, py - 28, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('-' + foe.intent.dmg, px + 28, py - 23);
    if (foe.intent.lands && foe.swap) {
      const L = tileCenter(foe.intent.lands.x, foe.intent.lands.y);
      ctx.strokeStyle = 'rgba(183,28,28,0.85)'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(L.px - 12, L.py + 16); ctx.lineTo(L.px + 12, L.py + 40);
      ctx.moveTo(L.px + 12, L.py + 16); ctx.lineTo(L.px - 12, L.py + 40);
      ctx.stroke();
    }
  }

  // player overlays for the active hero
  if (active && active.side === 'hero' && G.screen === 'battle') {
    if (!G.moved) {
      for (const t of reachableTiles(active)) {
        if (t.x === active.x && t.y === active.y) continue;
        overlayTile(ctx, t.x, t.y, 'rgba(25,150,243,0.34)', 'rgba(21,101,192,0.85)');
      }
    }
    if (!G.acted && (G.mode2 === 'attack' || G.mode2 === 'ability')) {
      const range = G.mode2 === 'ability' && active.kind === 'archer' ? 4 : active.range;
      const probe = { ...active, range };
      for (const t of attackTiles(probe)) {
        overlayTile(ctx, t.x, t.y, 'rgba(229,57,53,0.34)', 'rgba(183,28,28,0.85)');
      }
    }
    overlayTile(ctx, active.x, active.y, 'rgba(255,217,77,0.25)', '#ffd94d');
  }

  // Arrow Rain area preview
  if (active && active.kind === 'archer' && G.mode2 === 'ability' && G.hover) {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = G.hover.x + dx, y = G.hover.y + dy;
      if (x >= 0 && y >= 0 && x < BOARD_W && y < BOARD_H) {
        overlayTile(ctx, x, y, 'rgba(122,79,208,0.45)', '#7a4fd0');
      }
    }
  }

  // hover forecast: swap arrow + ghost landing
  const hoverUnit = G.hover ? unitAt(G.hover.x, G.hover.y) : null;
  if (active && active.side === 'hero' && hoverUnit && hoverUnit.side === 'foe' && !G.acted && G.mode2 !== 'ability') {
    const f = forecast(active, hoverUnit);
    if (f.swap) {
      dashedArrow(ctx, active, hoverUnit, '#ff8f00', 'SWAP ⇄ you land on ' + f.lands.x + ',' + f.lands.y);
      dashedArrow(ctx, hoverUnit, active, 'rgba(183,28,28,0.8)', null);
    } else {
      dashedArrow(ctx, active, hoverUnit, '#7a4fd0', 'NO SWAP — anchored shot');
    }
  }
  if (G.hover) overlayTile(ctx, G.hover.x, G.hover.y, 'rgba(255,255,255,0.18)', '#ffffff');
  overlayTile(ctx, G.cursor.x, G.cursor.y, 'rgba(255,255,255,0)', 'rgba(255,255,255,0.55)');

  // swap arcs from recent exchanges
  G.arcs = G.arcs.filter((a) => G.time - a.born < 0.9);
  for (const arc of G.arcs) {
    const t = (G.time - arc.born) / 0.9;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    dashedArrow(ctx, { x: arc.ax, y: arc.ay }, { x: arc.bx, y: arc.by }, arc.color, null);
    ctx.restore();
  }

  // units sorted by row so lower units overlap correctly
  const sorted = G.units.filter((u) => !u.dead).slice().sort((a, b) => a.y - b.y);
  for (const unit of sorted) {
    drawUnit(ctx, unit, { active: active && unit.id === active.id });
  }

  // damage numbers
  G.floaters = G.floaters.filter((f) => G.time - f.born < 1.4);
  for (const f of G.floaters) {
    const age = G.time - f.born;
    const { px, py } = tileCenter(f.x, f.y);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - age / 1.4);
    ctx.font = 'bold 19px system-ui'; ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,16,8,0.85)';
    const yy = py - 58 - age * 34;
    ctx.strokeText(f.text, px, yy);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, px, yy);
    ctx.restore();
  }
}

export function terrainLabel(x, y) {
  return TERRAIN[terrainAt(x, y)];
}
