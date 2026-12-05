// fuel-and-drift.js — the ship's body: thrust and drift you can see, fuel
// burned in flight, gas-giant scooping that costs sol-clock time, and the
// needle-and-sail silhouette every chart-keeper knows.

export function createShipState() {
  return {
    currentId: 2, // Ledgerhome Port (sector 1, slot 3)
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    heading: -Math.PI / 2,
    fuel: 100,
    fuelMax: 100,
    credit: 40,
    sols: 0,
    flying: null, // { fromX, fromY, toId, t, duration, fuelCost, solCost }
    scooping: 0,
    markedId: null,
    routeEffects: { tailwindSols: 0, headwindSols: 0, freeScan: false },
    refitEffects: {
      driftMultiplier: 1,
      scanRange: 240,
      scoopRate: 9,
      scoopSolCost: 3,
      cargoBonus: 1,
      deepBonusAdd: 0,
      hull: 100,
      hullMax: 100,
    },
    ownedRefits: [],
    discoveriesLogged: 0,
    systemsVisited: 1,
    landings: 0,
    resourcesHauled: 0,
    contractsDone: 0,
    featsStamped: [],
    deepestSector: 0,
    bestDeepBonus: 1,
    driftFrontSeen: 0, // highest 15-sol drift-front rise already announced
  };
}

// Starts a plotted jump: the ship thrusts out, drifts along the lane, and
// brakes into orbit. Fuel is spent across the flight so the gauge tells the
// story while it happens.
export function beginJumpFlight(shipState, fromSystem, course) {
  shipState.flying = {
    fromX: fromSystem.x,
    fromY: fromSystem.y,
    toId: course.toId,
    t: 0,
    duration: 1.6 + course.jump.distance / 320,
    fuelCost: course.jump.fuelCost,
    solCost: course.jump.solCost,
    fuelSpent: 0,
  };
  shipState.x = fromSystem.x;
  shipState.y = fromSystem.y;
  shipState.vx = 0;
  shipState.vy = 0;
}

// Advances flight physics one frame; returns 'arrived' on the landing frame.
export function stepShipFlight(shipState, chart, dt) {
  const flight = shipState.flying;
  if (!flight) return null;
  const target = chart.systems[flight.toId];
  flight.t += dt / flight.duration;
  const t = Math.min(1, flight.t);
  // ease: thrust out fast, drift, brake in — visible in the plume length
  const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const prevX = shipState.x;
  const prevY = shipState.y;
  shipState.x = flight.fromX + (target.x - flight.fromX) * eased;
  shipState.y = flight.fromY + (target.y - flight.fromY) * eased - Math.sin(eased * Math.PI) * 24;
  shipState.vx = (shipState.x - prevX) / Math.max(dt, 0.001);
  shipState.vy = (shipState.y - prevY) / Math.max(dt, 0.001);
  if (Math.abs(shipState.vx) + Math.abs(shipState.vy) > 4) {
    shipState.heading = Math.atan2(shipState.vy, shipState.vx);
  }
  const shouldHaveSpent = Math.round(flight.fuelCost * eased);
  if (shouldHaveSpent > flight.fuelSpent) {
    shipState.fuel -= shouldHaveSpent - flight.fuelSpent;
    flight.fuelSpent = shouldHaveSpent;
  }
  if (t >= 1) {
    shipState.flying = null;
    shipState.currentId = flight.toId;
    shipState.sols += flight.solCost;
    shipState.x = target.x;
    shipState.y = target.y;
    return 'arrived';
  }
  return null;
}

// Scooping a banded giant or comet road: fuel now, sols later, storm risk.
export function scoopFuelAtGiant(shipState, system) {
  if (!system.kind.scoopable) return null;
  const gain = Math.min(shipState.refitEffects.scoopRate * 3, shipState.fuelMax - shipState.fuel);
  shipState.fuel += gain;
  shipState.sols += shipState.refitEffects.scoopSolCost;
  system.scooped = true;
  return { gained: gain, solCost: shipState.refitEffects.scoopSolCost };
}

export function burnSolEffects(shipState, sols) {
  shipState.routeEffects.tailwindSols = Math.max(0, shipState.routeEffects.tailwindSols - sols);
  shipState.routeEffects.headwindSols = Math.max(0, shipState.routeEffects.headwindSols - sols);
}

// The Ledgerline: a brass needle hull under a parchment sail, thrust plume
// and drift trail trailing behind. Drawn at ship position/heading.
export function drawNeedleShip(ctx, shipState, timeSeconds, trail) {
  ctx.save();
  // drift trail: fading brass motes along the path already flown
  for (const mote of trail) {
    ctx.globalAlpha = mote.alpha * 0.75;
    ctx.fillStyle = '#e8c46e';
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, mote.r * 1.35, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // warm halo so the ship is the first thing the eye finds on the chart
  const halo = ctx.createRadialGradient(shipState.x, shipState.y, 4, shipState.x, shipState.y, 52);
  halo.addColorStop(0, 'rgba(255,220,140,0.34)');
  halo.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(shipState.x, shipState.y, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(shipState.x, shipState.y);
  ctx.rotate(shipState.heading);
  // the Ledgerline reads at thumbnail size: needle hull and parchment sails
  // drawn twice the chart's planet discs, plume streaming astern
  ctx.scale(2.05, 2.05);
  const speed = Math.hypot(shipState.vx, shipState.vy);
  if (shipState.flying || speed > 12) {
    const plume = 22 + Math.min(38, speed * 0.1) + Math.sin(timeSeconds * 22) * 5;
    const flame = ctx.createLinearGradient(-14, 0, -14 - plume, 0);
    flame.addColorStop(0, 'rgba(255,240,190,0.95)');
    flame.addColorStop(0.4, 'rgba(255,170,80,0.75)');
    flame.addColorStop(1, 'rgba(255,110,60,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-13, -4);
    ctx.lineTo(-14 - plume, 0);
    ctx.lineTo(-13, 4);
    ctx.closePath();
    ctx.fill();
  }
  // parchment sail
  ctx.fillStyle = 'rgba(244,234,210,0.92)';
  ctx.strokeStyle = 'rgba(160,120,60,0.8)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.quadraticCurveTo(2, -20, 12, -15);
  ctx.quadraticCurveTo(4, -4, 10, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.quadraticCurveTo(2, 20, 12, 15);
  ctx.quadraticCurveTo(4, 4, 10, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // brass needle hull
  const hull = ctx.createLinearGradient(-16, 0, 20, 0);
  hull.addColorStop(0, '#8a6a30');
  hull.addColorStop(0.5, '#e8c46e');
  hull.addColorStop(1, '#fff0c0');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(2, -4.5);
  ctx.lineTo(-16, -3);
  ctx.lineTo(-12, 0);
  ctx.lineTo(-16, 3);
  ctx.lineTo(2, 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,40,10,0.7)';
  ctx.stroke();
  ctx.fillStyle = '#fff8e0';
  ctx.beginPath();
  ctx.arc(8, 0, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // chart-keeper's pennant: a small brass flag at the stern so the ship's
  // silhouette is known in one frame, plus a warm engine glow astern
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(-15, -3);
  ctx.lineTo(-24, -7);
  ctx.lineTo(-22, -1);
  ctx.closePath();
  ctx.fill();
  const glow = ctx.createRadialGradient(-15, 0, 0, -15, 0, 9);
  glow.addColorStop(0, 'rgba(255,220,140,0.85)');
  glow.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(-15, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function pushTrailMote(trail, shipState) {
  trail.push({ x: shipState.x - Math.cos(shipState.heading) * 16, y: shipState.y - Math.sin(shipState.heading) * 16, r: 2.6, alpha: 1 });
  for (const mote of trail) {
    mote.alpha -= 0.02;
    mote.r += 0.05;
  }
  while (trail.length && trail[0].alpha <= 0) trail.shift();
  if (trail.length > 60) trail.splice(0, trail.length - 60);
}
