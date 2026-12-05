// route-planner.js — plotting courses: jump cost = distance x drift, the
// return-fuel margin that must always be visible, and the reroutes that
// discoveries force on the plotted course.

import { deepBonusForSystem } from './star-chart.js';

// Drift is the chart's weather: each lane has a drift factor, storm lanes
// double it, refits and discoveries bend it. Cost is paid in fuel units.
// Two pressures make every route a decision that tightens as the voyage
// deepens: lanes into deeper sectors drift harder (the map resists going
// further even as it pays more), and the drift front rises every 15 sols,
// so waiting and backtracking both get dearer the longer the voyage runs.
export function sectorDepthDriftFactor(fromSystem, toSystem) {
  const deeperSector = Math.max(fromSystem.sector, toSystem.sector);
  return 1 + deeperSector * 0.05;
}

export function risingDriftFrontFactor(shipState) {
  const front = Math.floor(shipState.sols / 15);
  return 1 + front * 0.08;
}

export function driftPressureReadout(shipState) {
  const front = Math.floor(shipState.sols / 15);
  return {
    front,
    multiplier: Math.round(risingDriftFrontFactor(shipState) * 100) / 100,
    solsToNextRise: 15 - (shipState.sols % 15),
  };
}

export function laneDriftFactor(fromSystem, toSystem, shipState) {
  let drift = 1;
  drift *= sectorDepthDriftFactor(fromSystem, toSystem);
  drift *= risingDriftFrontFactor(shipState);
  if (toSystem.stormLane || fromSystem.stormLane) drift *= 1.9;
  if (shipState.routeEffects.tailwindSols > 0) drift *= 0.7;
  if (shipState.routeEffects.headwindSols > 0) drift *= 1.45;
  drift *= shipState.refitEffects.driftMultiplier;
  return drift;
}

export function computeJumpCost(fromSystem, toSystem, shipState) {
  const distance = Math.hypot(toSystem.x - fromSystem.x, toSystem.y - fromSystem.y);
  const drift = laneDriftFactor(fromSystem, toSystem, shipState);
  return {
    distance: Math.round(distance),
    drift: Math.round(drift * 100) / 100,
    fuelCost: Math.max(3, Math.round(distance * 0.09 * drift)),
    solCost: Math.max(1, Math.round(distance / 90)),
  };
}

// The number that makes every route a decision: fuel left after this jump,
// minus the fuel needed to fly straight home. Negative = stranded gamble.
export function computeReturnFuelMargin(chart, fromSystem, toSystem, shipState) {
  const jump = computeJumpCost(fromSystem, toSystem, shipState);
  const home = chart.systems[chart.homeId];
  const homeJump = computeJumpCost(toSystem, home, shipState);
  const fuelAfterJump = shipState.fuel - jump.fuelCost;
  return {
    jump,
    homeFuelCost: homeJump.fuelCost,
    fuelAfterJump,
    margin: fuelAfterJump - homeJump.fuelCost,
    stranded: fuelAfterJump - homeJump.fuelCost < 0,
  };
}

export function plotCourseToSystem(chart, shipState, targetId) {
  const from = chart.systems[shipState.currentId];
  const to = chart.systems[targetId];
  if (!to || to.id === from.id) return null;
  const plan = computeReturnFuelMargin(chart, from, to, shipState);
  return {
    fromId: from.id,
    toId: to.id,
    ...plan,
    deepBonus: Math.round(deepBonusForSystem(to) * 10) / 10,
    affordable: shipState.fuel >= plan.jump.fuelCost,
  };
}

// A discovery rewrites the route: pick the new marked system the find points
// at (nearest unvisited in a deeper or neighbouring sector) and re-plot.
export function chartDiscoveryReroute(chart, shipState, discovery) {
  const current = chart.systems[shipState.currentId];
  const candidates = chart.systems
    .filter((s) => !s.visited && s.id !== current.id)
    .sort((a, b) => {
      const sectorPull = (b.sector - a.sector) * (discovery.reroutePull || 0);
      const da = Math.hypot(a.x - current.x, a.y - current.y) - sectorPull * 40;
      const db = Math.hypot(b.x - current.x, b.y - current.y) - sectorPull * 40;
      return da - db;
    });
  const marked = candidates[0] || chart.systems[chart.homeId];
  marked.revealed = true;
  shipState.markedId = marked.id;
  return plotCourseToSystem(chart, shipState, marked.id);
}

// Draws the brass course line with its cost readout pinned mid-lane.
export function drawPlottedCourse(ctx, chart, course, timeSeconds) {
  if (!course) return;
  const from = chart.systems[course.fromId];
  const to = chart.systems[course.toId];
  ctx.save();
  ctx.strokeStyle = course.stranded ? 'rgba(255,120,90,0.9)' : 'rgba(232,196,110,0.95)';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 7]);
  ctx.lineDashOffset = -timeSeconds * 30;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  const midX = (from.x + to.x) / 2;
  const midY = (from.y + to.y) / 2 - 26;
  ctx.quadraticCurveTo(midX, midY, to.x, to.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // cost tag at the lane's waist
  const tagX = (from.x + to.x) / 2;
  const tagY = (from.y + to.y) / 2 - 40;
  ctx.font = '700 15px Georgia, serif';
  const label = `JUMP ${course.jump.fuelCost} FUEL · ${course.jump.solCost} SOL · DRIFT ×${course.jump.drift.toFixed(2)}`;
  const width = ctx.measureText(label).width + 18;
  ctx.fillStyle = 'rgba(20,16,8,0.88)';
  ctx.strokeStyle = 'rgba(232,196,110,0.8)';
  ctx.lineWidth = 1.2;
  roundRectPath(ctx, tagX - width / 2, tagY - 14, width, 26, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.textAlign = 'center';
  ctx.fillText(label, tagX, tagY + 4);
  // destination beacon: a pulsing brass ring and light pillar mark the site
  // worth reaching, so the plotted course visibly ends somewhere that pays
  const pulse = 30 + Math.sin(timeSeconds * 3.2) * 5;
  ctx.strokeStyle = 'rgba(255,217,138,0.9)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(to.x, to.y, pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(232,196,110,0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(to.x, to.y, pulse + 12, 0, Math.PI * 2);
  ctx.stroke();
  const pillar = ctx.createLinearGradient(to.x, to.y - 64, to.x, to.y);
  pillar.addColorStop(0, 'rgba(255,217,138,0)');
  pillar.addColorStop(1, 'rgba(255,217,138,0.4)');
  ctx.fillStyle = pillar;
  ctx.fillRect(to.x - 3, to.y - 64, 6, 64);
  ctx.font = '700 11px Georgia, serif';
  ctx.fillStyle = '#ffd98a';
  // the beacon tag sits below the destination so it never collides with
  // the cost tag pinned at the lane's waist
  ctx.fillText('◆ PLOTTED COURSE', to.x, to.y + pulse + 24);
  ctx.restore();
}

export function roundRectPath(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}
