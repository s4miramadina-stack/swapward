// Enemy intent: every foe telegraphs its plan before it acts — target,
// damage and the tile its swap will throw it onto. The player wins by
// reading the telegraph and swapping the board out from under it.

import { G, unitAt, logLine, heroesAlive, foesAlive } from './state.js';
import { reachableTiles, forecast, applyStrike, manhattan } from './rules.js';

function bestPlan(foe) {
  const spots = reachableTiles(foe);
  let best = null;
  for (const hero of heroesAlive()) {
    for (const spot of spots) {
      if (Math.abs(spot.x - hero.x) + Math.abs(spot.y - hero.y) > foe.range) continue;
      if (spot.x === hero.x && spot.y === hero.y) continue;
      const f = forecast(foe, hero, spot);
      let score = f.dmg * 2 - f.hazard * 3 - f.counter;
      if (f.kills) score += 40;
      if (hero.hp <= 10) score += 6;
      if (!best || score > best.score) {
        best = { score, targetId: hero.id, moveTo: { x: spot.x, y: spot.y },
                 dmg: f.dmg, kills: f.kills, lands: f.lands, hazard: f.hazard };
      }
    }
  }
  if (!best) {
    // No strike in reach: advance toward the nearest hero.
    const heroes = heroesAlive();
    if (!heroes.length) return null;
    heroes.sort((a, b) => manhattan(foe, a) - manhattan(foe, b));
    const prey = heroes[0];
    const sorted = spots.slice().sort((a, b) =>
      (Math.abs(a.x - prey.x) + Math.abs(a.y - prey.y)) -
      (Math.abs(b.x - prey.x) + Math.abs(b.y - prey.y)));
    const spot = sorted[0] || { x: foe.x, y: foe.y };
    best = { score: 0, targetId: prey.id, moveTo: { x: spot.x, y: spot.y },
             dmg: 0, kills: false, lands: null, hazard: 0, advancing: true };
  }
  return best;
}

export function planIntents() {
  for (const foe of foesAlive()) foe.intent = bestPlan(foe);
}

// Execute one foe's telegraphed plan, replanning if the board moved.
export function runFoeTurn(foe) {
  if (foe.dead) return;
  const plan = bestPlan(foe);
  if (!plan) return;
  foe.intent = plan;
  const occupant = unitAt(plan.moveTo.x, plan.moveTo.y);
  if (!occupant || occupant.id === foe.id) {
    foe.x = plan.moveTo.x;
    foe.y = plan.moveTo.y;
  }
  const target = heroesAlive().find((h) => h.id === plan.targetId);
  if (target && manhattan(foe, target) <= foe.range && plan.dmg > 0) {
    applyStrike(foe, target);
  } else if (plan.advancing) {
    logLine(foe.name + ' advances. Its telegraph shows the next strike.');
  }
  planIntents();
}
