// scan-reveals.js — the scan that answers: a ping ring rolls out from the
// ship and uncharted systems inside its reach give up their kinds, so fuel
// is committed with eyes open.

export function createScanState() {
  return { active: false, radius: 0, maxRadius: 0, revealedNow: [] };
}

export function fireScanPing(shipState, scanState) {
  scanState.active = true;
  scanState.radius = 0;
  scanState.maxRadius = shipState.refitEffects.scanRange;
  scanState.revealedNow = [];
  shipState.sols += 1; // a full sweep costs a sol of listening
}

export function stepScanPing(scanState, chart, shipState, dt) {
  if (!scanState.active) return null;
  scanState.radius += dt * 340;
  const ship = chart.systems[shipState.currentId];
  for (const system of chart.systems) {
    if (system.revealed) continue;
    const distance = Math.hypot(system.x - ship.x, system.y - ship.y);
    if (distance <= scanState.radius && distance <= scanState.maxRadius) {
      system.revealed = true;
      scanState.revealedNow.push(system);
    }
  }
  if (scanState.radius >= scanState.maxRadius) {
    scanState.active = false;
    return scanState.revealedNow;
  }
  return null;
}

export function drawScanPing(ctx, chart, shipState, scanState) {
  if (!scanState.active) return;
  const ship = chart.systems[shipState.currentId];
  ctx.save();
  for (let ring = 0; ring < 3; ring += 1) {
    const radius = scanState.radius - ring * 26;
    if (radius <= 0) continue;
    ctx.strokeStyle = `rgba(140,230,255,${0.75 - ring * 0.22})`;
    ctx.lineWidth = 3 - ring * 0.7;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(140,230,255,0.18)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ship.x, ship.y, scanState.maxRadius, 0, Math.PI * 2);
  ctx.stroke();
  for (const system of scanState.revealedNow) {
    ctx.strokeStyle = 'rgba(255,217,138,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(system.x, system.y, system.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// How many uncharted systems a scan from here would catch — shown on the
// scan button so the sol is spent knowingly.
export function countScannableSystems(chart, shipState) {
  const ship = chart.systems[shipState.currentId];
  return chart.systems.filter((s) => !s.revealed
    && Math.hypot(s.x - ship.x, s.y - ship.y) <= shipState.refitEffects.scanRange).length;
}
