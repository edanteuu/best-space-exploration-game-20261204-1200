// surface-landing.js — the rover view: land on a charted world, drive the
// cratered surface, haul ore/ice/relics back to the lander before the
// surface clock runs out. Resources convert to credit and fuel at lift-off.

import { makeSeededRandom } from './star-chart.js';

const RESOURCE_KINDS = [
  { id: 'ore', label: 'Ore', colour: '#e8a34c', credit: 4, fuel: 0 },
  { id: 'ice', label: 'Water Ice', colour: '#a8e0e8', credit: 2, fuel: 3 },
  { id: 'relic', label: 'Relic', colour: '#ffd98a', credit: 12, fuel: 0 },
  { id: 'spore', label: 'Glass Spore', colour: '#9ae8a8', credit: 8, fuel: 0 },
];

export function createSurfaceState(system, seed) {
  const random = makeSeededRandom(seed * 7919 + system.id * 131);
  const nodes = [];
  const nodeCount = 9 + Math.floor(random() * 6);
  for (let i = 0; i < nodeCount; i += 1) {
    nodes.push({
      x: 140 + random() * 1000,
      y: 190 + random() * 380,
      kind: RESOURCE_KINDS[Math.floor(random() * RESOURCE_KINDS.length)],
      amount: 2 + Math.floor(random() * 5),
      taken: false,
      pulse: random() * Math.PI * 2,
    });
  }
  const craters = [];
  for (let i = 0; i < 16; i += 1) {
    craters.push({ x: random() * 1280, y: 150 + random() * 470, r: 18 + random() * 60 });
  }
  return {
    systemId: system.id,
    systemName: system.name,
    kindLabel: system.kind.label,
    hue: system.kind.hue,
    rover: { x: 640, y: 540, vx: 0, vy: 0, heading: -Math.PI / 2 },
    lander: { x: 640, y: 580 },
    nodes,
    craters,
    clock: 45,
    hauled: { ore: 0, ice: 0, relic: 0, spore: 0 },
    message: 'Drive with WASD / arrows. Gather nodes, return to the lander.',
    done: false,
  };
}

export function stepRoverDrive(surface, keys, dt) {
  if (surface.done) return;
  surface.clock -= dt;
  const rover = surface.rover;
  const thrust = 260;
  if (keys.left) rover.vx -= thrust * dt;
  if (keys.right) rover.vx += thrust * dt;
  if (keys.up) rover.vy -= thrust * dt;
  if (keys.down) rover.vy += thrust * dt;
  rover.vx *= Math.pow(0.12, dt);
  rover.vy *= Math.pow(0.12, dt);
  rover.x = Math.max(40, Math.min(1240, rover.x + rover.vx * dt));
  rover.y = Math.max(150, Math.min(640, rover.y + rover.vy * dt));
  if (Math.abs(rover.vx) + Math.abs(rover.vy) > 6) rover.heading = Math.atan2(rover.vy, rover.vx);
  for (const node of surface.nodes) {
    if (node.taken) continue;
    if (Math.hypot(node.x - rover.x, node.y - rover.y) < 26) {
      node.taken = true;
      surface.hauled[node.kind.id] += node.amount;
      surface.message = `+${node.amount} ${node.kind.label} hauled.`;
    }
  }
  const atLander = Math.hypot(surface.lander.x - rover.x, surface.lander.y - rover.y) < 34;
  const totalHauled = Object.values(surface.hauled).reduce((a, b) => a + b, 0);
  if (atLander && totalHauled > 0 && surface.clock < 43) {
    surface.done = true;
    surface.message = 'Cargo secured. Lifting off.';
  }
  if (surface.clock <= 0) {
    surface.done = true;
    surface.message = 'Surface window closed. Emergency lift-off.';
  }
}

// Converts the haul: ore/relics/spores to credit (deep-scaled by caller),
// ice straight into the tanks.
export function convertHaulToCredit(surface) {
  let credit = 0;
  let fuel = 0;
  let units = 0;
  for (const kind of RESOURCE_KINDS) {
    const amount = surface.hauled[kind.id];
    credit += amount * kind.credit;
    fuel += amount * kind.fuel;
    units += amount;
  }
  return { credit, fuel, units };
}

export function drawSurfaceLanding(ctx, surface, timeSeconds) {
  // sky band + ground
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#101830');
  sky.addColorStop(0.22, '#1c2440');
  sky.addColorStop(0.24, shadeSurface(surface.hue, 0.55));
  sky.addColorStop(1, shadeSurface(surface.hue, 0.3));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 720);
  // distant ridge line + ground speckle so the surface reads as a place
  ctx.fillStyle = 'rgba(10,12,26,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, 196);
  for (let rx = 0; rx <= 1280; rx += 80) ctx.lineTo(rx, 176 + Math.sin(rx * 0.011 + 2) * 14 + Math.sin(rx * 0.004) * 8);
  ctx.lineTo(1280, 216);
  ctx.lineTo(0, 216);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(244,234,210,0.10)';
  for (let i = 0; i < 220; i += 1) {
    const sx = ((i * 137) % 1260) + 10;
    const sy = 230 + ((i * 89) % 460);
    ctx.fillRect(sx, sy, 2.4, 1.4);
  }
  // stars over the horizon: fixed pseudo-random field, same every frame
  for (let i = 0; i < 90; i += 1) {
    const sx = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * 1280;
    const sy = ((Math.sin(i * 78.233) * 12543.21) % 1 + 1) % 1 * 150 + 8;
    ctx.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(timeSeconds * 0.7 + i));
    ctx.fillStyle = '#f4ead2';
    ctx.beginPath();
    ctx.arc(sx, sy, i % 7 === 0 ? 1.8 : 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // the banded parent giant hanging over its moon, terminator shading and
  // cloud bands so the surface reads as a place under a known sky
  ctx.save();
  ctx.beginPath();
  ctx.arc(1080, 108, 92, 0, Math.PI * 2);
  ctx.clip();
  const giant = ctx.createLinearGradient(990, 0, 1170, 0);
  giant.addColorStop(0, '#f4ead2');
  giant.addColorStop(0.55, surface.hue);
  giant.addColorStop(1, '#141a30');
  ctx.fillStyle = giant;
  ctx.fillRect(988, 16, 184, 184);
  ctx.fillStyle = 'rgba(90,60,30,0.35)';
  for (const bandY of [52, 82, 118, 148]) ctx.fillRect(988, bandY, 184, 9);
  ctx.fillStyle = 'rgba(244,234,210,0.3)';
  for (const bandY of [66, 100, 134]) ctx.fillRect(988, bandY, 184, 5);
  ctx.restore();
  ctx.strokeStyle = 'rgba(244,234,210,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(1080, 108, 92, 0, Math.PI * 2);
  ctx.stroke();
  // a small ringed companion moon, low over the hills
  ctx.save();
  ctx.translate(230, 92);
  const moon = ctx.createRadialGradient(-8, -8, 4, 0, 0, 34);
  moon.addColorStop(0, '#f4ead2');
  moon.addColorStop(1, '#5a6a8a');
  ctx.fillStyle = moon;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,196,110,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 4, 46, 11, -0.25, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // horizon hills: two silhouetted ridges between sky and crater field
  ctx.fillStyle = shadeSurface(surface.hue, 0.42);
  ctx.beginPath();
  ctx.moveTo(0, 176);
  for (let hx = 0; hx <= 1280; hx += 80) ctx.lineTo(hx, 176 - Math.abs(Math.sin(hx * 0.011 + 2)) * 26);
  ctx.lineTo(1280, 210);
  ctx.lineTo(0, 210);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = shadeSurface(surface.hue, 0.5);
  ctx.beginPath();
  ctx.moveTo(0, 196);
  for (let hx = 0; hx <= 1280; hx += 64) ctx.lineTo(hx, 196 - Math.abs(Math.sin(hx * 0.017)) * 16);
  ctx.lineTo(1280, 226);
  ctx.lineTo(0, 226);
  ctx.closePath();
  ctx.fill();
  // scattered rocks in the regolith, lit from the giant side
  for (let i = 0; i < 26; i += 1) {
    const rx = ((Math.sin(i * 39.7) * 24634.6) % 1 + 1) % 1 * 1240 + 20;
    const ry = 240 + ((Math.sin(i * 17.3) * 9871.2) % 1 + 1) % 1 * 430;
    const rr = 4 + (i % 5) * 2.2;
    ctx.fillStyle = 'rgba(10,12,24,0.5)';
    ctx.beginPath();
    ctx.ellipse(rx, ry, rr, rr * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(244,234,210,0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(rx, ry - 1.5, rr, rr * 0.55, 0, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }
  // craters
  for (const crater of surface.craters) {
    ctx.fillStyle = 'rgba(8,10,22,0.4)';
    ctx.beginPath();
    ctx.ellipse(crater.x, crater.y, crater.r, crater.r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(244,234,210,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(crater.x, crater.y - 3, crater.r, crater.r * 0.42, 0, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  }
  // resource nodes with site markers
  for (const node of surface.nodes) {
    if (node.taken) continue;
    const pulse = 1 + Math.sin(timeSeconds * 3 + node.pulse) * 0.12;
    ctx.save();
    ctx.translate(node.x, node.y);
    // a soft site glow so each resource reads as a place worth driving to
    const siteGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34 * pulse);
    siteGlow.addColorStop(0, node.kind.colour + '66');
    siteGlow.addColorStop(1, node.kind.colour + '00');
    ctx.fillStyle = siteGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 34 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = node.kind.colour;
    ctx.strokeStyle = 'rgba(20,16,8,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -13 * pulse);
    ctx.lineTo(9 * pulse, 0);
    ctx.lineTo(0, 13 * pulse);
    ctx.lineTo(-9 * pulse, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '700 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(node.kind.label.toUpperCase(), 0, 26);
    ctx.restore();
  }
  // lander
  ctx.save();
  ctx.translate(surface.lander.x, surface.lander.y);
  ctx.fillStyle = '#e8c46e';
  ctx.strokeStyle = '#5c4416';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(20, 10);
  ctx.lineTo(-20, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#e8c46e';
  ctx.beginPath();
  ctx.moveTo(-14, 10); ctx.lineTo(-22, 24);
  ctx.moveTo(14, 10); ctx.lineTo(22, 24);
  ctx.stroke();
  ctx.fillStyle = '#fff8e0';
  ctx.font = '700 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('LANDER', 0, 42);
  ctx.restore();
  // rover wheel tracks: two dashed lines trailing the drive so far
  const rover = surface.rover;
  ctx.save();
  ctx.strokeStyle = 'rgba(20,16,8,0.45)';
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 6]);
  for (const side of [-9, 9]) {
    ctx.beginPath();
    ctx.moveTo(rover.x - Math.cos(rover.heading) * 130 + Math.sin(rover.heading) * side,
      rover.y - Math.sin(rover.heading) * 130 - Math.cos(rover.heading) * side);
    ctx.lineTo(rover.x + Math.sin(rover.heading) * side, rover.y - Math.cos(rover.heading) * side);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
  // rover, drawn large enough to know at a glance, headlight cone ahead
  ctx.save();
  ctx.translate(rover.x, rover.y);
  ctx.rotate(rover.heading);
  ctx.scale(2.0, 2.0);
  const beam = ctx.createLinearGradient(16, 0, 120, 0);
  beam.addColorStop(0, 'rgba(255,240,190,0.4)');
  beam.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(16, -3);
  ctx.lineTo(120, -26);
  ctx.lineTo(120, 26);
  ctx.lineTo(16, 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f4ead2';
  ctx.strokeStyle = '#5c4416';
  ctx.lineWidth = 2;
  roundRoverBody(ctx);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#232838';
  ctx.beginPath();
  ctx.arc(-10, -11, 4.2, 0, Math.PI * 2);
  ctx.arc(10, -11, 4.2, 0, Math.PI * 2);
  ctx.arc(-10, 11, 4.2, 0, Math.PI * 2);
  ctx.arc(10, 11, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c46e';
  ctx.beginPath();
  ctx.arc(-10, -11, 1.7, 0, Math.PI * 2);
  ctx.arc(10, -11, 1.7, 0, Math.PI * 2);
  ctx.arc(-10, 11, 1.7, 0, Math.PI * 2);
  ctx.arc(10, 11, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8c46e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-4, -18);
  ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(-4, -20, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function roundRoverBody(ctx) {
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(8, -9);
  ctx.lineTo(-14, -9);
  ctx.lineTo(-18, 0);
  ctx.lineTo(-14, 9);
  ctx.lineTo(8, 9);
  ctx.closePath();
}

function shadeSurface(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * factor);
  const g = Math.round(((n >> 8) & 255) * factor);
  const b = Math.round((n & 255) * factor);
  return `rgb(${r},${g},${b})`;
}
