// Screen layout constants shared by rendering and input: a 1280x800
// canvas, board on the left, forecast panel on the right, turn-order
// strip across the top, action bar along the bottom.

export const W = 1280;
export const H = 800;
export const TILE = 76;
export const OX = 24;
export const OY = 96;
export const PANEL_X = 800;
export const PANEL_W = 456;

export function tileCenter(x, y) {
  return { px: OX + x * TILE + TILE / 2, py: OY + y * TILE + TILE / 2 };
}

export function tileAtPixel(px, py) {
  const x = Math.floor((px - OX) / TILE);
  const y = Math.floor((py - OY) / TILE);
  if (x < 0 || y < 0 || x >= 10 || y >= 8) return null;
  return { x, y };
}
