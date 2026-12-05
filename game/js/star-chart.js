// star-chart.js — the chart itself: 9 sectors x 6 systems = 54 charted systems,
// each holding 6 named survey sites (324 in all), 12 planet/site kinds, seeded
// generation, and the painterly ink-navy/brass art that draws planets as places
// (banded giant, ringed world, crater moon...).

export const CHART_WIDTH = 1280;
export const CHART_HEIGHT = 720;
export const SECTOR_COUNT = 9;
export const SYSTEMS_PER_SECTOR = 6;

// The twelve kinds of place a system can hold. `landable` sites take a rover;
// `scoopable` giants refill the tank at a sol-clock price; `port` sites sell
// refits and contracts.
export const SITE_KINDS = [
  { id: 'banded-giant', label: 'Banded Giant', landable: false, scoopable: true, port: false, hue: '#d9a45b', baseValue: 14 },
  { id: 'ringed-world', label: 'Ringed World', landable: true, scoopable: false, port: false, hue: '#c9b8e8', baseValue: 18 },
  { id: 'crater-moon', label: 'Crater Moon', landable: true, scoopable: false, port: false, hue: '#b8c4d4', baseValue: 12 },
  { id: 'ice-shelf', label: 'Ice Shelf', landable: true, scoopable: false, port: false, hue: '#a8e0e8', baseValue: 15 },
  { id: 'derelict', label: 'Derelict Hulk', landable: true, scoopable: false, port: false, hue: '#8a94a6', baseValue: 26 },
  { id: 'signal-buoy', label: 'Signal Buoy', landable: false, scoopable: false, port: false, hue: '#e8d27a', baseValue: 16 },
  { id: 'wreck-field', label: 'Wreck Field', landable: true, scoopable: false, port: false, hue: '#9a7a5c', baseValue: 22 },
  { id: 'garden-world', label: 'Garden World', landable: true, scoopable: false, port: false, hue: '#7ac98a', baseValue: 24 },
  { id: 'forge-world', label: 'Forge World', landable: true, scoopable: false, port: true, hue: '#e07840', baseValue: 20 },
  { id: 'silent-station', label: 'Silent Station', landable: false, scoopable: false, port: true, hue: '#a6b8d8', baseValue: 20 },
  { id: 'comet-road', label: 'Comet Road', landable: false, scoopable: true, port: false, hue: '#cfe8ff', baseValue: 17 },
  { id: 'black-reef', label: 'Black Reef', landable: true, scoopable: false, port: false, hue: '#5c4a7a', baseValue: 30 },
];

// The twelve survey-site kinds a scan can name inside a system: six sites
// per system, 324 across the chart. Sites are what discoveries are found at.
export const SURVEY_SITE_KINDS = [
  'Ore Seam', 'Ice Pocket', 'Relic Vault', 'Spore Bloom', 'Fuel Cache',
  'Beacon Ruin', 'Hull Graveyard', 'Garden Terrace', 'Forge Vent',
  'Listening Post', 'Comet Crossing', 'Reef Hollow',
];
export const SITES_PER_SYSTEM = 6;

// Names a system's six survey sites deterministically from its seed jitter.
export function surveySitesForSystem(system) {
  const sites = [];
  for (let i = 0; i < SITES_PER_SYSTEM; i += 1) {
    const kind = SURVEY_SITE_KINDS[Math.floor(system.seedJitter * 997 + i * 5 + system.id * 3) % SURVEY_SITE_KINDS.length];
    sites.push({ name: `${kind} ${['I', 'II', 'III', 'IV', 'V', 'VI'][i]}`, kind, charted: system.visited });
  }
  return sites;
}

export function countSurveySitesCharted(chart) {
  return chart.systems.reduce((total, s) => total + (s.visited ? SITES_PER_SYSTEM : 0), 0);
}

const SECTOR_NAMES = [
  'Home Reach', 'Brass Verge', 'Quiet Drift', 'Lantern Deep', 'Storm Margin',
  'Ledger Expanse', 'Far Ink', 'The Long Dark', 'Beacon Rim',
];

const SYSTEM_NAME_PARTS_A = [
  'Vesper', 'Copper', 'Hollow', 'Tallow', 'Marrow', 'Quill', 'Sable', 'Ochre',
  'Fennel', 'Gloam', 'Harbour', 'Ivo', 'Juniper', 'Kestrel', 'Lumen', 'Mica',
  'Nettle', 'Orison', 'Pale', 'Rook', 'Sorrel', 'Tern', 'Umber', 'Vale',
  'Wick', 'Yarrow', 'Zephyr', 'Amber', 'Briar', 'Cinder',
];
const SYSTEM_NAME_PARTS_B = [
  'Reach', 'Anchor', 'Ledger', 'Verge', 'Shoal', 'Crown', 'Hollow', 'Gate',
  'Bell', 'Thicket', 'Mouth', 'Spindle', 'Cairn', 'Loft', 'Mark', 'Road',
];

// Small deterministic RNG (mulberry32) so a seed always charts the same sky.
export function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Builds the full 54-system chart. Sectors run left (home) to right (deep);
// distance from home drives the uncapped DEEP BONUS and jump costs.
export function chartAllSystems(seed) {
  const random = makeSeededRandom(seed);
  const systems = [];
  const usedNames = new Set();
  for (let sector = 0; sector < SECTOR_COUNT; sector += 1) {
    for (let slot = 0; slot < SYSTEMS_PER_SECTOR; slot += 1) {
      let name = '';
      do {
        name = SYSTEM_NAME_PARTS_A[Math.floor(random() * SYSTEM_NAME_PARTS_A.length)]
          + ' ' + SYSTEM_NAME_PARTS_B[Math.floor(random() * SYSTEM_NAME_PARTS_B.length)];
      } while (usedNames.has(name));
      usedNames.add(name);
      const x = 120 + sector * 118 + random() * 64;
      const y = 120 + slot * 88 + (random() - 0.5) * 56;
      const kindIndex = sector === 0 && slot === 2
        ? 9 // home port: a Silent Station turned chart-keeper's harbour
        : Math.floor(random() * SITE_KINDS.length);
      systems.push({
        id: sector * SYSTEMS_PER_SECTOR + slot,
        name,
        sector,
        sectorName: SECTOR_NAMES[sector],
        kind: SITE_KINDS[kindIndex],
        x: Math.round(x),
        y: Math.round(Math.max(96, Math.min(560, y))),
        radius: 13 + Math.floor(random() * 13),
        revealed: sector === 0,
        visited: false,
        landed: false,
        scooped: false,
        stormLane: sector >= 4 && random() < 0.22,
        seedJitter: random(),
      });
    }
  }
  const home = systems[2];
  home.name = 'Ledgerhome Port';
  home.visited = true;
  for (const system of systems) {
    system.distanceFromHome = Math.hypot(system.x - home.x, system.y - home.y);
  }
  return { systems, homeId: home.id, sectorNames: SECTOR_NAMES };
}

export function findSystemById(chart, id) {
  return chart.systems[id];
}

// Distance-scaled reward multiplier with NO cap: the further out, the richer
// the find — the gamble at the heart of STARLEDGER.
export function deepBonusForSystem(system) {
  return 1 + system.distanceFromHome / 260;
}

// --- painterly drawing -------------------------------------------------------

let nebulaCache = null;
function paintNebulaBackdrop() {
  if (nebulaCache) return nebulaCache;
  const layer = document.createElement('canvas');
  layer.width = CHART_WIDTH;
  layer.height = CHART_HEIGHT;
  const ctx = layer.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, CHART_HEIGHT);
  sky.addColorStop(0, '#0b1226');
  sky.addColorStop(0.55, '#0a1024');
  sky.addColorStop(1, '#060a18');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CHART_WIDTH, CHART_HEIGHT);
  const random = makeSeededRandom(20261204);
  const nebulaHues = ['rgba(58,72,140,0.16)', 'rgba(120,80,150,0.11)', 'rgba(40,110,130,0.12)', 'rgba(150,110,60,0.07)'];
  for (let blob = 0; blob < 26; blob += 1) {
    const bx = random() * CHART_WIDTH;
    const by = random() * CHART_HEIGHT;
    const br = 90 + random() * 260;
    const glow = ctx.createRadialGradient(bx, by, 0, bx, by, br);
    glow.addColorStop(0, nebulaHues[blob % nebulaHues.length]);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(bx - br, by - br, br * 2, br * 2);
  }
  for (let star = 0; star < 520; star += 1) {
    const sx = random() * CHART_WIDTH;
    const sy = random() * CHART_HEIGHT;
    const size = random() < 0.08 ? 2.2 : 1.1;
    ctx.globalAlpha = 0.25 + random() * 0.75;
    ctx.fillStyle = random() < 0.18 ? '#ffe9b8' : '#dfe8ff';
    ctx.fillRect(sx, sy, size, size);
  }
  ctx.globalAlpha = 1;
  nebulaCache = layer;
  return layer;
}

// One planet/site, drawn as a place: terminator shading, kind-specific
// silhouette (bands, rings, craters, reef spikes...), brass rim light.
export function drawSystemPlace(ctx, system, timeSeconds) {
  const { x, y, radius: r, kind } = system;
  ctx.save();
  ctx.translate(x, y);
  const halo = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.4);
  halo.addColorStop(0, 'rgba(232,210,160,0.14)');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(-r * 2.4, -r * 2.4, r * 4.8, r * 4.8);

  if (kind.id === 'ringed-world') {
    ctx.strokeStyle = 'rgba(220,205,240,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 2, r * 1.9, r * 0.55, -0.25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(220,205,240,0.35)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(0, 2, r * 1.65, r * 0.46, -0.25, 0, Math.PI * 2);
    ctx.stroke();
  }

  const body = ctx.createRadialGradient(-r * 0.45, -r * 0.45, r * 0.15, 0, 0, r * 1.25);
  body.addColorStop(0, '#f4ead2');
  body.addColorStop(0.35, kind.hue);
  body.addColorStop(0.8, shadeHex(kind.hue, 0.45));
  body.addColorStop(1, '#0a0e1e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();
  if (kind.id === 'banded-giant') {
    const bands = ['rgba(255,240,210,0.35)', 'rgba(160,90,40,0.4)', 'rgba(255,230,190,0.3)', 'rgba(120,60,30,0.35)'];
    for (let band = 0; band < 5; band += 1) {
      ctx.fillStyle = bands[band % bands.length];
      ctx.fillRect(-r, -r + band * r * 0.42, r * 2, r * 0.2);
    }
    ctx.fillStyle = 'rgba(220,120,70,0.55)';
    ctx.beginPath();
    ctx.ellipse(r * 0.3, r * 0.25, r * 0.3, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind.id === 'crater-moon' || kind.id === 'ice-shelf') {
    ctx.fillStyle = 'rgba(20,28,48,0.35)';
    const craters = [[-0.35, -0.2, 0.22], [0.3, 0.3, 0.28], [0.05, -0.5, 0.15], [-0.5, 0.35, 0.13]];
    for (const [cx, cy, cr] of craters) {
      ctx.beginPath();
      ctx.arc(cx * r, cy * r, cr * r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind.id === 'garden-world') {
    ctx.fillStyle = 'rgba(46,120,64,0.55)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.25, -r * 0.1, r * 0.5, r * 0.32, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(r * 0.35, r * 0.3, r * 0.38, r * 0.24, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(-r, -r * 0.7, r * 2, r * 0.14);
  } else if (kind.id === 'forge-world') {
    ctx.strokeStyle = 'rgba(255,190,90,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.7, r * 0.3);
    ctx.lineTo(-r * 0.2, -r * 0.1);
    ctx.lineTo(r * 0.25, r * 0.2);
    ctx.lineTo(r * 0.7, -r * 0.25);
    ctx.stroke();
  } else if (kind.id === 'black-reef') {
    ctx.fillStyle = 'rgba(10,6,20,0.7)';
    for (let spike = 0; spike < 6; spike += 1) {
      const angle = (spike / 6) * Math.PI * 2 + system.seedJitter;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * r * 0.4, Math.sin(angle) * r * 0.4);
      ctx.lineTo(Math.cos(angle + 0.22) * r * 1.05, Math.sin(angle + 0.22) * r * 1.05);
      ctx.lineTo(Math.cos(angle - 0.22) * r * 1.05, Math.sin(angle - 0.22) * r * 1.05);
      ctx.fill();
    }
  } else if (kind.id === 'derelict' || kind.id === 'wreck-field') {
    ctx.strokeStyle = 'rgba(230,235,245,0.65)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-r * 0.55, -r * 0.2, r * 1.1, r * 0.4);
    ctx.beginPath();
    ctx.moveTo(-r * 0.2, -r * 0.2);
    ctx.lineTo(-r * 0.05, -r * 0.55);
    ctx.stroke();
  } else if (kind.id === 'signal-buoy' || kind.id === 'silent-station') {
    ctx.strokeStyle = 'rgba(255,240,190,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    const blink = 0.4 + 0.6 * Math.abs(Math.sin(timeSeconds * 2 + system.seedJitter * 6));
    ctx.fillStyle = `rgba(255,230,140,${blink})`;
    ctx.beginPath();
    ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind.id === 'comet-road') {
    ctx.strokeStyle = 'rgba(200,230,255,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r * 1.5, r * 0.7);
    ctx.quadraticCurveTo(0, 0, r * 0.4, -r * 0.3);
    ctx.stroke();
  }
  // terminator: the night side falls away to ink
  const night = ctx.createLinearGradient(-r, 0, r, 0);
  night.addColorStop(0.45, 'rgba(4,6,16,0)');
  night.addColorStop(1, 'rgba(4,6,16,0.62)');
  ctx.fillStyle = night;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();

  ctx.strokeStyle = 'rgba(216,178,106,0.5)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, r, Math.PI * 0.6, Math.PI * 1.35);
  ctx.stroke();
  ctx.restore();
}

function shadeHex(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * factor);
  const g = Math.round(((n >> 8) & 255) * factor);
  const b = Math.round((n & 255) * factor);
  return `rgb(${r},${g},${b})`;
}

// Draws the whole chart field: backdrop, sector seams, systems, name labels.
export function drawStarChart(ctx, chart, view, timeSeconds) {
  ctx.drawImage(paintNebulaBackdrop(), 0, 0);
  ctx.save();
  ctx.font = '600 13px Georgia, serif';
  for (let sector = 0; sector < SECTOR_COUNT; sector += 1) {
    const seamX = 92 + sector * 118;
    ctx.strokeStyle = 'rgba(216,178,106,0.13)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(seamX, 84);
    ctx.lineTo(seamX, 600);
    ctx.stroke();
    ctx.fillStyle = 'rgba(216,178,106,0.5)';
    ctx.fillText(`S${sector + 1}`, seamX + 4, 100);
  }
  ctx.restore();
  for (const system of chart.systems) {
    if (system.revealed || system.visited) {
      drawSystemPlace(ctx, system, timeSeconds);
    } else {
      // uncharted: a faint brass question on the ink
      ctx.save();
      ctx.translate(system.x, system.y);
      ctx.strokeStyle = 'rgba(216,178,106,0.4)';
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, system.radius * 0.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(216,178,106,0.65)';
      ctx.font = '700 16px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('?', 0, 6);
      ctx.restore();
    }
  }
  ctx.save();
  ctx.textAlign = 'center';
  for (const system of chart.systems) {
    const isCurrent = view.currentId === system.id;
    const isTarget = view.targetId === system.id;
    if (!system.revealed && !system.visited && !isTarget) continue;
    ctx.font = isCurrent || isTarget ? '700 15px Georgia, serif' : '600 12.5px Georgia, serif';
    ctx.fillStyle = isTarget ? '#ffd98a' : isCurrent ? '#ffffff' : 'rgba(226,232,248,0.85)';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 4;
    ctx.fillText(system.name, system.x, system.y - system.radius - 8);
    if (system.revealed || system.visited) {
      ctx.font = '11px Georgia, serif';
      ctx.fillStyle = 'rgba(216,178,106,0.85)';
      ctx.fillText(system.kind.label, system.x, system.y + system.radius + 16);
    }
    ctx.shadowBlur = 0;
    if (isTarget) {
      ctx.strokeStyle = '#ffd98a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(system.x, system.y, system.radius + 9 + Math.sin(timeSeconds * 3) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (system.visited) {
      ctx.fillStyle = 'rgba(140,230,170,0.9)';
      ctx.font = '700 12px Georgia, serif';
      ctx.fillText('✓', system.x + system.radius + 6, system.y - system.radius + 4);
    }
  }
  ctx.restore();
}
