// SWAPWARD data: hero classes, enemy kinds, terrain, upgrades and the
// fourteen campaign maps. Every number the title claims lives in this file.

export const BOARD_W = 10;
export const BOARD_H = 8;

// Six hero classes. `swap` says whether a basic strike trades tiles with
// the target — the heart of the game. Abilities unlock the combos.
export const CLASSES = {
  blade:  { name: 'Blade',  glyph: 'sword',  hp: 26, move: 4, range: 1, dmg: 9,  speed: 8, swap: true,
            color: '#1d7fb8', accent: '#ffd94d', ability: 'Whirl',    abilityText: 'Hit every adjacent foe for 6. No swap.' },
  lancer: { name: 'Lancer', glyph: 'spear',  hp: 24, move: 4, range: 2, dmg: 8,  speed: 7, swap: true,
            color: '#159a7c', accent: '#ffe9a8', ability: 'Vault',    abilityText: 'Leap to any tile in range 3, strike for 7 and swap.' },
  archer: { name: 'Archer', glyph: 'bow',    hp: 20, move: 3, range: 3, dmg: 7,  speed: 9, swap: false,
            color: '#7a4fd0', accent: '#ffb3e2', ability: 'Arrow Rain', abilityText: 'Rain 5 damage on a 3x3 area in range 4.' },
  warden: { name: 'Warden', glyph: 'shield', hp: 34, move: 3, range: 1, dmg: 6,  speed: 5, swap: true,
            color: '#d97b1e', accent: '#fff3d6', ability: 'Bulwark',  abilityText: 'Shield every ally for 8. Enemies must swap past you.' },
  mender: { name: 'Mender', glyph: 'staff',  hp: 20, move: 4, range: 2, dmg: 4,  speed: 8, swap: true,
            color: '#e2547a', accent: '#d8ffd8', ability: 'Rescue Swap', abilityText: 'Heal an ally 10 and trade tiles with them.' },
  hexer:  { name: 'Hexer',  glyph: 'orb',    hp: 19, move: 3, range: 3, dmg: 6,  speed: 6, swap: true,
            color: '#33415e', accent: '#8ef2ff', ability: 'Mark of Exchange', abilityText: 'Mark a foe: the next hit swaps it with its nearest ally.' },
};

// Seven enemy kinds plus the Exchange King. Foes swap too — their telegraph
// shows where they will land, so a swap can be baited onto spikes.
export const ENEMIES = {
  husk:    { name: 'Husk',    glyph: 'blob',   hp: 16, move: 3, range: 1, dmg: 6,  speed: 5, swap: true,  color: '#b03a3a' },
  spitter: { name: 'Spitter', glyph: 'spit',   hp: 14, move: 3, range: 3, dmg: 5,  speed: 6, swap: false, color: '#8e44ad' },
  brute:   { name: 'Brute',   glyph: 'brute',  hp: 34, move: 2, range: 1, dmg: 11, speed: 3, swap: true,  color: '#7c2d12' },
  duelist: { name: 'Duelist', glyph: 'duel',   hp: 20, move: 5, range: 1, dmg: 8,  speed: 10, swap: true, color: '#c2185b' },
  sniper:  { name: 'Sniper',  glyph: 'scope',  hp: 13, move: 2, range: 4, dmg: 8,  speed: 7, swap: false, color: '#455a64' },
  acolyte: { name: 'Acolyte', glyph: 'acolyte', hp: 15, move: 3, range: 2, dmg: 5,  speed: 6, swap: true, color: '#6a1b9a' },
  wraith:  { name: 'Wraith',  glyph: 'wraith',  hp: 17, move: 4, range: 2, dmg: 7,  speed: 9, swap: true, color: '#00838f' },
  king:    { name: 'Exchange King', glyph: 'king', hp: 64, move: 3, range: 2, dmg: 12, speed: 8, swap: true, color: '#4a1025' },
};

// Eight terrains. Position is a weapon because every strike relocates you:
// high ground and cover reward the tile you steal, spikes punish it.
export const TERRAIN = {
  '.': { name: 'Court tile', cost: 1, note: 'Open ground.' },
  'F': { name: 'Thornwood', cost: 2, cover: 2, note: 'Cover: -2 damage taken. Slow to cross.' },
  'H': { name: 'High step', cost: 2, high: true, note: 'High ground: +2 damage dealt.' },
  'C': { name: 'Stone cover', cost: 1, cover: 3, note: 'Cover: -3 damage taken.' },
  'S': { name: 'Spike bed', cost: 1, hazard: 4, note: 'Landing here by swap: 4 damage.' },
  'W': { name: 'Canal', cost: 3, note: 'Deep water: very slow to cross.' },
  '+': { name: 'Shrine', cost: 1, heal: 4, note: 'Start your turn here: heal 4.' },
  '#': { name: 'Wall', cost: 99, wall: true, note: 'Impassable. Blocks movement.' },
};

// Sixteen upgrades offered three at a time after every won map.
export const UPGRADES = [
  { id: 'edge',    name: 'Keen Edge',      text: 'All heroes +1 damage.' },
  { id: 'boots',   name: 'Court Boots',    text: 'All heroes +1 move.' },
  { id: 'heart',   name: 'Second Heart',   text: 'All heroes +6 max HP and heal 6.' },
  { id: 'thorns',  name: 'Thorn Landing',  text: 'Foes swapped onto spikes take +4.' },
  { id: 'chain',   name: 'Chain Exchange', text: 'Swap landing beside an ally: +3 next hit.' },
  { id: 'aegis',   name: 'Aegis Sigil',    text: 'Heroes start each map shielded 6.' },
  { id: 'swift',   name: 'Swift Sigil',    text: 'All heroes +2 speed (act earlier).' },
  { id: 'reach',   name: 'Long Reach',     text: 'Archer, Hexer, Lancer +1 range.' },
  { id: 'vamp',    name: 'Siphon Sigil',   text: 'A killing swap heals the killer 5.' },
  { id: 'stone',   name: 'Stone Skin',     text: 'All heroes take -1 damage.' },
  { id: 'focus',   name: 'Focus Sigil',    text: 'Abilities cool down 1 turn faster.' },
  { id: 'banner',  name: 'War Banner',     text: 'Flanking bonus doubled (+4).' },
  { id: 'mirror',  name: 'Mirror Sigil',   text: 'Hero counters hit +3 harder.' },
  { id: 'greed',   name: 'Gilded Landing', text: 'Swap onto high step or shrine: heal 4.' },
  { id: 'venom',   name: 'Venom Exchange', text: 'A foe thrown by your swap takes +2.' },
  { id: 'oath',    name: 'Oath Sigil',     text: 'Heroes below half HP deal +4 damage.' },
];

// Fourteen campaign maps. Rows are terrain glyphs; heroes deploy on the left,
// foes on the right. `foes` lists enemy kinds in spawn order.
export const MAPS = [
  { name: '1 · The First Exchange', objective: 'Defeat every foe. Your strikes swap tiles!',
    rows: ['..........','..F....F..','....HH....','..C....C..','....SS....','..F....F..','....HH....','..........'],
    foes: ['husk','husk','spitter','husk'] },
  { name: '2 · Spike Court', objective: 'Swap foes onto the spike beds.',
    rows: ['..F....F..','....SS....','.C..SS..C.','....HH....','....HH....','.C..SS..C.','....SS....','..F....F..'],
    foes: ['husk','duelist','husk','spitter','husk'] },
  { name: '3 · Canal Crossing', objective: 'Cross the canal. Water slows everyone.',
    rows: ['....W.....','..F.W..F..','....W..C..','.H..W.....','.....W..H.','..C.W.....','....W..F..','....W.....'],
    foes: ['spitter','husk','brute','husk','spitter'] },
  { name: '4 · Thornwood Ambush', objective: 'Cover cuts damage. Steal their cover by swapping.',
    rows: ['.FF....FF.','.FF.CC.FF.','....HH....','..F....F..','..F....F..','....HH....','.FF.CC.FF.','.FF....FF.'],
    foes: ['duelist','husk','acolyte','husk','duelist'] },
  { name: '5 · The High Steps', objective: 'Hold the high steps: +2 damage from above.',
    rows: ['....HH....','...HHHH...','..H....H..','.C..SS..C.','.C..SS..C.','..H....H..','...HHHH...','....HH....'],
    foes: ['husk','sniper','brute','husk','spitter'] },
  { name: '6 · Shrine of Second Chances', objective: 'Shrines heal. Rescue Swap a wounded ally onto one.',
    rows: ['..+....+..','....CC....','.F..HH..F.','....SS....','....SS....','.F..HH..F.','....CC....','..+....+..'],
    foes: ['acolyte','duelist','husk','brute','acolyte'] },
  { name: '7 · Duelists Row', objective: 'Duelists are fast and swap deep. Bait them onto spikes.',
    rows: ['..........','.C.S..S.C.','....HH....','..F....F..','..F....F..','....HH....','.C.S..S.C.','..........'],
    foes: ['duelist','duelist','spitter','duelist','husk','husk'] },
  { name: '8 · The Drowned Court', objective: 'Two canals, one bridge of high steps.',
    rows: ['..W....W..','..W.HH.W..','.FW.HH.WF.','..W....W..','..W....W..','.FW.HH.WF.','..W.HH.W..','..W....W..'],
    foes: ['spitter','sniper','husk','brute','spitter','husk'] },
  { name: '9 · Acolyte Circle', objective: 'Acolytes swap your heroes apart. Mark them first.',
    rows: ['...####...','..F....F..','....++....','.C..HH..C.','.C..HH..C.','....++....','..F....F..','...####...'],
    foes: ['acolyte','acolyte','duelist','brute','acolyte','sniper'] },
  { name: '10 · Brute Gate', objective: 'Brutes hit for 11 and swap through your line.',
    rows: ['....##....','..F.##.F..','....##....','.C......C.','.C......C.','....##....','..F.##.F..','....##....'],
    foes: ['brute','husk','brute','spitter','husk','duelist'] },
  { name: '11 · The Long Court', objective: 'Snipers cover the court. Vault or swap your way in.',
    rows: ['H........H','..C....C..','....SS....','.F..HH..F.','.F..HH..F.','....SS....','..C....C..','H........H'],
    foes: ['sniper','duelist','acolyte','brute','sniper','husk','husk'] },
  { name: '12 · Wraith Court', objective: 'Wraiths swap at range 2. Chain your landings beside allies.',
    rows: ['..F....F..','....SS....','.C..HH..C.','....WW....','....WW....','.C..HH..C.','....SS....','..F....F..'],
    foes: ['wraith','duelist','wraith','acolyte','brute','sniper'] },
  { name: '13 · The Gilded Steps', objective: 'High steps and shrines reward bold swap landings.',
    rows: ['H..+..+..H','..HH..HH..','.C..SS..C.','....##....','....##....','.C..SS..C.','..HH..HH..','H..+..+..H'],
    foes: ['wraith','brute','sniper','acolyte','duelist','wraith','husk'] },
  { name: '14 · Throne of the Exchange King', objective: 'Defeat the Exchange King. He swaps with every strike.',
    rows: ['...HHHH...','..H....H..','.C..++..C.','....SS....','....SS....','.C..++..C.','..H....H..','...HHHH...'],
    foes: ['duelist','acolyte','king','brute','sniper','duelist'] },
];

export const HERO_ORDER = ['blade', 'lancer', 'archer', 'warden', 'mender', 'hexer'];
export const HERO_NAMES = { blade: 'Bram', lancer: 'Lio', archer: 'Sable', warden: 'Odette', mender: 'Mira', hexer: 'Hex' };
