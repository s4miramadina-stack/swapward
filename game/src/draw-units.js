// Unit silhouettes drawn with canvas paths: every class reads at a glance
// when the screenshot is shrunk — sword, spear, bow, shield, staff, orb
// for heroes; blob, brute, crown and friends for foes.

import { CLASSES, ENEMIES } from './data.js';
import { tileCenter } from './layout.js';
import { G } from './state.js';

function body(ctx, cx, cy, r, color, accent) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.95, r * 0.8, r * 0.28, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.72, cy + r * 0.95);
  ctx.quadraticCurveTo(cx - r * 0.85, cy - r * 0.2, cx, cy - r * 0.55);
  ctx.quadraticCurveTo(cx + r * 0.85, cy - r * 0.2, cx + r * 0.72, cy + r * 0.95);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,16,8,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#f2c99a';
  ctx.beginPath(); ctx.arc(cx, cy - r * 0.72, r * 0.42, 0, Math.PI * 2); ctx.fill();
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.fillRect(cx - r * 0.42, cy - r * 1.08, r * 0.84, r * 0.22);
}

function weapon(ctx, glyph, cx, cy, r, accent) {
  ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.fillStyle = accent;
  if (glyph === 'sword') {
    ctx.beginPath(); ctx.moveTo(cx + r * 0.5, cy + r * 0.5); ctx.lineTo(cx + r * 1.25, cy - r * 0.9); ctx.stroke();
    ctx.strokeStyle = '#dfe6ea'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(cx + r * 0.72, cy + r * 0.12); ctx.lineTo(cx + r * 1.25, cy - r * 0.9); ctx.stroke();
  } else if (glyph === 'spear') {
    ctx.beginPath(); ctx.moveTo(cx + r * 0.9, cy + r * 1.0); ctx.lineTo(cx + r * 0.9, cy - r * 1.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + r * 0.72, cy - r * 1.28); ctx.lineTo(cx + r * 0.9, cy - r * 1.75);
    ctx.lineTo(cx + r * 1.08, cy - r * 1.28); ctx.closePath(); ctx.fill();
  } else if (glyph === 'bow') {
    ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(cx + r * 0.75, cy - r * 0.1, r * 0.85, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = '#f5f5f5'; ctx.lineWidth = 2;
    const a = 1.25;
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.75 + Math.cos(-a) * r * 0.85, cy - r * 0.1 + Math.sin(-a) * r * 0.85);
    ctx.lineTo(cx + r * 0.75 + Math.cos(a) * r * 0.85, cy - r * 0.1 + Math.sin(a) * r * 0.85);
    ctx.stroke();
  } else if (glyph === 'shield') {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.35, cy - r * 0.55); ctx.lineTo(cx + r * 1.25, cy - r * 0.55);
    ctx.lineTo(cx + r * 1.25, cy + r * 0.35); ctx.quadraticCurveTo(cx + r * 0.8, cy + r * 1.05, cx + r * 0.35, cy + r * 0.35);
    ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#b03a3a';
    ctx.fillRect(cx + r * 0.72, cy - r * 0.4, r * 0.16, r * 0.95);
    ctx.fillRect(cx + r * 0.45, cy - r * 0.08, r * 0.7, r * 0.16);
  } else if (glyph === 'staff') {
    ctx.beginPath(); ctx.moveTo(cx + r * 0.85, cy + r * 1.0); ctx.lineTo(cx + r * 0.85, cy - r * 1.35); ctx.stroke();
    ctx.fillStyle = '#7CFC9a';
    ctx.fillRect(cx + r * 0.72, cy - r * 1.62, r * 0.26, r * 0.62);
    ctx.fillRect(cx + r * 0.54, cy - r * 1.44, r * 0.62, r * 0.26);
  } else if (glyph === 'orb') {
    ctx.beginPath(); ctx.moveTo(cx + r * 0.85, cy + r * 1.0); ctx.lineTo(cx + r * 0.85, cy - r * 1.1); ctx.stroke();
    ctx.fillStyle = '#8ef2ff';
    ctx.beginPath(); ctx.arc(cx + r * 0.85, cy - r * 1.35, r * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#33415e';
    ctx.beginPath(); ctx.moveTo(cx - r * 0.55, cy - r * 0.95); ctx.lineTo(cx, cy - r * 1.85);
    ctx.lineTo(cx + r * 0.55, cy - r * 0.95); ctx.closePath(); ctx.fill();
  } else if (glyph === 'king') {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.55, cy - r * 1.05); ctx.lineTo(cx - r * 0.55, cy - r * 1.55);
    ctx.lineTo(cx - r * 0.18, cy - r * 1.2); ctx.lineTo(cx, cy - r * 1.7);
    ctx.lineTo(cx + r * 0.18, cy - r * 1.2); ctx.lineTo(cx + r * 0.55, cy - r * 1.55);
    ctx.lineTo(cx + r * 0.55, cy - r * 1.05); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = '#dfe6ea'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(cx + r * 0.6, cy + r * 0.4); ctx.lineTo(cx + r * 1.35, cy - r * 0.8); ctx.stroke();
  } else if (glyph === 'brute') {
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(cx + r * 0.55, cy - r * 1.1, r * 0.75, r * 0.55);
    ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx + r * 0.6, cy + r * 0.6); ctx.lineTo(cx + r * 0.92, cy - r * 0.6); ctx.stroke();
  } else if (glyph === 'scope' || glyph === 'spit') {
    ctx.strokeStyle = '#263238'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx + r * 0.3, cy); ctx.lineTo(cx + r * 1.35, cy - r * 0.25); ctx.stroke();
    ctx.fillStyle = glyph === 'spit' ? '#a5d6a7' : '#ffd94d';
    ctx.beginPath(); ctx.arc(cx + r * 1.42, cy - r * 0.27, r * 0.16, 0, Math.PI * 2); ctx.fill();
  } else if (glyph === 'duel') {
    ctx.strokeStyle = '#dfe6ea'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.6, cy + r * 0.4); ctx.lineTo(cx - r * 1.3, cy - r * 0.7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + r * 0.6, cy + r * 0.4); ctx.lineTo(cx + r * 1.3, cy - r * 0.7); ctx.stroke();
  } else if (glyph === 'acolyte') {
    ctx.fillStyle = '#ce93d8';
    ctx.beginPath(); ctx.moveTo(cx - r * 0.55, cy - r * 0.9); ctx.lineTo(cx, cy - r * 1.8);
    ctx.lineTo(cx + r * 0.55, cy - r * 0.9); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + r * 0.9, cy - r * 1.2, r * 0.3, 0, Math.PI * 2); ctx.fill();
  } else if (glyph === 'wraith') {
    // tattered ghost hood and two claw arcs: swaps at range 2
    ctx.fillStyle = '#b2ebf2';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.6, cy - r * 0.75);
    ctx.quadraticCurveTo(cx, cy - r * 2.0, cx + r * 0.6, cy - r * 0.75);
    ctx.lineTo(cx + r * 0.35, cy - r * 0.95); ctx.lineTo(cx, cy - r * 0.7);
    ctx.lineTo(cx - r * 0.35, cy - r * 0.95); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e0f7fa'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx - r * 1.05, cy - r * 0.1, r * 0.42, -0.6, 1.8); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + r * 1.05, cy - r * 0.1, r * 0.42, Math.PI - 1.8, Math.PI + 0.6); ctx.stroke();
  } else { // blob husk
    ctx.fillStyle = '#ef9a9a';
    ctx.beginPath(); ctx.arc(cx - r * 0.2, cy - r * 0.72, r * 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + r * 0.2, cy - r * 0.72, r * 0.1, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawUnit(ctx, unit, opts = {}) {
  const { px, py } = tileCenter(unit.x, unit.y);
  const bob = Math.sin(G.time * 3 + unit.id * 1.7) * 2;
  const big = unit.kind === 'brute' || unit.kind === 'king';
  const r = big ? 27 : 22;
  const spec = unit.side === 'hero' ? CLASSES[unit.kind] : ENEMIES[unit.kind];
  const flash = G.time - unit.flash < 0.18;
  // team ring
  ctx.strokeStyle = unit.side === 'hero' ? '#19c2d8' : '#e53935';
  ctx.lineWidth = opts.active ? 5 : 3;
  ctx.beginPath(); ctx.ellipse(px, py + 26, 30, 10, 0, 0, Math.PI * 2); ctx.stroke();
  if (opts.active) {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.moveTo(px - 9, py - 62 + bob); ctx.lineTo(px + 9, py - 62 + bob); ctx.lineTo(px, py - 48 + bob);
    ctx.closePath(); ctx.fill();
  }
  body(ctx, px, py + bob, r, flash ? '#ffffff' : spec.color, spec.accent || '#ffd94d');
  weapon(ctx, spec.glyph, px, py + bob, r, spec.accent || '#ffd94d');
  if (unit.shield > 0) {
    ctx.strokeStyle = 'rgba(142,242,255,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(px, py + bob - 4, r + 9, 0, Math.PI * 2); ctx.stroke();
  }
  if (unit.marked) {
    ctx.fillStyle = '#8ef2ff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('◎ MARKED', px, py - 52 + bob);
  }
  // HP bar + numbers
  const w = 58;
  ctx.fillStyle = 'rgba(20,16,8,0.75)';
  ctx.fillRect(px - w / 2 - 1, py + 29, w + 2, 11);
  ctx.fillStyle = unit.side === 'hero' ? '#37d67a' : '#ef5350';
  ctx.fillRect(px - w / 2, py + 30, w * Math.max(0, unit.hp / unit.maxHp), 9);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(unit.hp + '/' + unit.maxHp + (unit.shield ? ' +' + unit.shield : ''), px, py + 39);
  // name + class
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(20,16,8,0.72)';
  const label = unit.name + ' · ' + spec.name;
  const tw = ctx.measureText(label).width + 10;
  ctx.fillRect(px - tw / 2, py - 48 + bob, tw, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, px, py - 36 + bob);
}
