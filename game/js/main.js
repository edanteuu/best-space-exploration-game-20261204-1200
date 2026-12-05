// main.js — STARLEDGER boot and voyage loop: modes, input, arrivals that
// roll discoveries and reroute the course, win/lose ledgers, and the four
// deterministic shot scenes the screenshots are taken from.

import { chartAllSystems, drawStarChart, deepBonusForSystem, makeSeededRandom, SITE_KINDS } from './star-chart.js';
import { plotCourseToSystem, chartDiscoveryReroute, drawPlottedCourse, computeReturnFuelMargin } from './route-planner.js';
import { createShipState, beginJumpFlight, stepShipFlight, scoopFuelAtGiant, burnSolEffects, drawNeedleShip, pushTrailMote } from './fuel-and-drift.js';
import { rollDiscoveryForArrival, applyDiscoveryEffect, stampNewFeats, formatLogEntry } from './discovery-ledger.js';
import { createScanState, fireScanPing, stepScanPing, drawScanPing, countScannableSystems } from './scan-reveals.js';
import { createSurfaceState, stepRoverDrive, convertHaulToCredit, drawSurfaceLanding } from './surface-landing.js';
import { buyRefit, portServiceQuote, buyPortService } from './ship-refits.js';
import { createContractState, sealMetContracts } from './contract-board.js';
import { drawTopLedgerStrip, drawDiscoveryLogPanel, drawActionBar, drawDiscoveryCard, drawBannerToast, drawTitleScreen, drawLedgerPage, drawEndScreen, drawSurfaceStrip } from './hud-ledger.js';
import { playJumpThrust, playArrivalChime, playScanPing, playDiscoveryStamp, playScoopHiss, playRoverPickup, playContractSeal, playWarningTone, playClickTick, toggleMute } from './audio-synth.js';

const canvas = document.getElementById('starledger-canvas');
const ctx = canvas.getContext('2d');

const MODES = {
  chart: { id: 'chart', label: 'CHART RUN · beacon + home by Sol 120', solLimit: 120 },
  deep: { id: 'deep', label: 'DEEP LEDGER · endless', solLimit: Infinity },
  circuit: { id: 'circuit', label: 'CONTRACT CIRCUIT · seal 10 contracts', solLimit: Infinity },
  storm: { id: 'storm', label: 'STORM SEASON · beacon + home by Sol 150, finds pay ×1.5', solLimit: 150, stormSeason: true, creditMultiplier: 1.5 },
  sprint: { id: 'sprint', label: 'LEDGER SPRINT · bank 1,500 credit by Sol 60', solLimit: 60, creditGoal: 1500 },
};

const game = {
  screen: 'title', // title | chart | surface | ledger | end
  mode: MODES.chart,
  modeLabel: MODES.chart.label,
  seed: 20261204,
  random: null,
  chart: null,
  ship: null,
  contracts: null,
  scan: createScanState(),
  course: null,
  targetId: null,
  logEntries: [],
  discoveryCard: null,
  banner: null,
  bannerUntil: 0,
  surface: null,
  surfaceReturnAt: 0,
  trail: [],
  buttons: [],
  refitButtons: [],
  actionButtons: [],
  hintLine: '',
  homeMargin: 0,
  currentDeepBonus: 1,
  atPort: true,
  portQuote: { cost: 0 },
  endState: null,
  beaconReached: false,
  time: 0,
  shotMode: null,
};

function startVoyage(modeId, seed) {
  game.mode = MODES[modeId] || MODES.chart;
  game.modeLabel = game.mode.label;
  game.seed = seed;
  game.random = makeSeededRandom(seed * 31 + 7);
  game.chart = chartAllSystems(seed);
  if (game.mode.stormSeason) {
    // Storm Season: every lane past the Brass Verge runs through weather
    for (const system of game.chart.systems) if (system.sector >= 2) system.stormLane = true;
  }
  game.ship = createShipState();
  const home = game.chart.systems[game.chart.homeId];
  game.ship.x = home.x;
  game.ship.y = home.y;
  game.ship.currentId = home.id;
  game.contracts = createContractState();
  game.scan = createScanState();
  game.course = null;
  game.targetId = null;
  game.logEntries = [];
  game.discoveryCard = null;
  game.banner = null;
  game.surface = null;
  game.trail = [];
  game.beaconReached = false;
  game.endState = null;
  game.screen = 'chart';
  refreshDerivedHud();
  setBanner('Ledgerhome Port — plot a course, chart-keeper.');
}

function refreshDerivedHud() {
  const current = game.chart.systems[game.ship.currentId];
  game.currentDeepBonus = deepBonusForSystem(current) + game.ship.refitEffects.deepBonusAdd;
  game.atPort = current.kind.port || current.id === game.chart.homeId;
  game.portQuote = portServiceQuote(game.ship);
  const homePlan = computeReturnFuelMargin(game.chart, current, game.chart.systems[game.chart.homeId], game.ship);
  game.homeMargin = game.ship.fuel - homePlan.jump.fuelCost;
  if (game.targetId !== null && game.targetId !== game.ship.currentId) {
    game.course = plotCourseToSystem(game.chart, game.ship, game.targetId);
  } else {
    game.course = null;
  }
  buildActionButtons();
}

function buildActionButtons() {
  const ship = game.ship;
  const current = game.chart.systems[ship.currentId];
  const flying = Boolean(ship.flying);
  const scannable = countScannableSystems(game.chart, ship);
  game.actionButtons = [
    {
      id: 'jump', label: 'JUMP ▸', primary: true, width: 170,
      sub: game.course ? `${game.course.jump.fuelCost} fuel · ${game.course.jump.solCost} sol` : 'pick a system first',
      enabled: Boolean(game.course && game.course.affordable && !flying && !game.discoveryCard),
    },
    {
      id: 'scan', label: 'SCAN', width: 170,
      sub: scannable > 0 ? `${scannable} uncharted in reach · 1 sol` : 'nothing uncharted near',
      enabled: !flying && !game.scan.active && !game.discoveryCard,
    },
    {
      id: 'land', label: 'LAND ROVER', width: 180,
      sub: current.kind.landable && !current.landed ? 'haul ore · ice · relics' : current.landed ? 'already worked' : 'no surface here',
      enabled: current.kind.landable && !current.landed && !flying && !game.discoveryCard,
    },
    {
      id: 'scoop', label: 'SCOOP FUEL', width: 170,
      sub: current.kind.scoopable ? `+${ship.refitEffects.scoopRate * 3} fuel · ${ship.refitEffects.scoopSolCost} sols` : 'needs a giant/comet',
      enabled: current.kind.scoopable && ship.fuel < ship.fuelMax && !flying && !game.discoveryCard,
    },
    {
      id: 'ledger', label: 'LEDGER', width: 160,
      sub: 'contracts · refits · feats',
      enabled: !flying,
    },
  ];
  if (ship.flying) game.hintLine = 'In flight — thrust, drift, brake…';
  else if (game.course && game.course.stranded) game.hintLine = '⚠ Return margin negative — this jump strands you without a scoop or find.';
  else if (game.course) game.hintLine = `Course plotted to ${game.chart.systems[game.course.toId].name}. ENTER to jump.`;
  else game.hintLine = 'Click a system to plot · ENTER jump · SPACE scan · L land · F scoop';
}

function setBanner(text) {
  game.banner = text;
  game.bannerUntil = game.time + 4.2;
}

function addLogEntry(title, detail) {
  game.logEntries.push({ title, detail });
  if (game.logEntries.length > 40) game.logEntries.shift();
}

function plotTo(targetId) {
  if (targetId === game.ship.currentId || game.ship.flying) return;
  game.targetId = targetId;
  refreshDerivedHud();
  playClickTick();
}

function executeJump() {
  if (!game.course || !game.course.affordable || game.ship.flying) return;
  const from = game.chart.systems[game.ship.currentId];
  beginJumpFlight(game.ship, from, game.course);
  playJumpThrust();
  refreshDerivedHud();
}

function executeScan() {
  if (game.ship.flying || game.scan.active) return;
  fireScanPing(game.ship, game.scan);
  playScanPing();
  refreshDerivedHud();
}

function executeScoop() {
  const current = game.chart.systems[game.ship.currentId];
  const result = scoopFuelAtGiant(game.ship, current);
  if (!result) return;
  playScoopHiss();
  addLogEntry(`SOL ${game.ship.sols} · ${current.name}`, `Scooped +${result.gained} fuel (${result.solCost} sols in the giant's weather).`);
  setBanner(`Scooped +${result.gained} fuel at ${current.name}`);
  afterSolAdvance(result.solCost);
}

function executeLanding() {
  const current = game.chart.systems[game.ship.currentId];
  if (!current.kind.landable || current.landed) return;
  game.surface = createSurfaceState(current, game.seed);
  game.screen = 'surface';
  playArrivalChime();
}

function finishSurfaceLanding() {
  const haul = convertHaulToCredit(game.surface);
  const current = game.chart.systems[game.ship.currentId];
  const deepBonus = deepBonusForSystem(current) + game.ship.refitEffects.deepBonusAdd;
  const creditPaid = Math.round(haul.credit * deepBonus * game.ship.refitEffects.cargoBonus);
  game.ship.credit += creditPaid;
  game.ship.fuel = Math.min(game.ship.fuelMax, game.ship.fuel + haul.fuel);
  game.ship.resourcesHauled += haul.units;
  game.ship.landings += 1;
  game.ship.sols += 2;
  current.landed = true;
  addLogEntry(`SOL ${game.ship.sols} · ${current.name} surface`, `Rover hauled ${haul.units} units → +${creditPaid} cr (deep ×${deepBonus.toFixed(1)}), +${haul.fuel} fuel.`);
  setBanner(`Surface haul banked: +${creditPaid} credit`);
  playDiscoveryStamp();
  game.surface = null;
  game.screen = 'chart';
  afterSolAdvance(2);
}

function onArrival() {
  const ship = game.ship;
  const system = game.chart.systems[ship.currentId];
  const firstVisit = !system.visited;
  system.visited = true;
  system.revealed = true;
  if (firstVisit) ship.systemsVisited += 1;
  ship.deepestSector = Math.max(ship.deepestSector, system.sector);
  ship.x = system.x;
  ship.y = system.y;
  playArrivalChime();
  burnSolEffects(ship, 1);
  if (system.sector === 8) game.beaconReached = true;

  // every first arrival rolls a discovery that rewrites the route
  if (firstVisit && system.id !== game.chart.homeId) {
    const discovery = rollDiscoveryForArrival(system, game.random);
    discovery.deepBonus = Math.round((deepBonusForSystem(system) + ship.refitEffects.deepBonusAdd) * 10) / 10;
    discovery.creditPaid = Math.round(discovery.creditPaid * (1 + ship.refitEffects.deepBonusAdd / Math.max(1, discovery.deepBonus)) * (game.mode.creditMultiplier || 1));
    applyDiscoveryEffect(ship, discovery);
    const rerouted = chartDiscoveryReroute(game.chart, ship, discovery.kind);
    game.targetId = ship.markedId;
    const markedName = game.chart.systems[ship.markedId].name;
    game.discoveryCard = {
      discovery,
      rerouteLine: `NEW COURSE PLOTTED → ${markedName}${rerouted && rerouted.stranded ? ' (margin negative!)' : ''}`,
    };
    addLogEntry(formatLogEntry(ship.sols, discovery), discovery.kind.text);
    playDiscoveryStamp();
    if (ship.routeEffects.freeScan) {
      ship.routeEffects.freeScan = false;
      executeScan();
    }
  } else {
    addLogEntry(`SOL ${ship.sols} · ${system.name}`, `Arrived at ${system.name} (${system.kind.label}).`);
  }
  afterSolAdvance(0);
}

function announceDriftFrontRise() {
  const ship = game.ship;
  const front = Math.floor(ship.sols / 15);
  if (front <= ship.driftFrontSeen) return;
  ship.driftFrontSeen = front;
  const multiplier = (1 + front * 0.08).toFixed(2);
  addLogEntry(`SOL ${ship.sols} · THE DRIFT RISES`, `Drift front ${front}: every lane now drifts ×${multiplier}. Deep lanes cost more; the way home is dearer than the way out was.`);
  setBanner(`THE DRIFT RISES — all lanes ×${multiplier}`);
  playWarningTone();
}

function afterSolAdvance(sols) {
  if (sols > 0) burnSolEffects(game.ship, sols);
  announceDriftFrontRise();
  const sealed = sealMetContracts(game.contracts, game.ship, game.chart);
  for (const contract of sealed) {
    setBanner(`Contract sealed: ${contract.label} (+${contract.pay} cr)`);
    playContractSeal();
  }
  const freshFeats = stampNewFeats(game.ship);
  for (const feat of freshFeats) setBanner(`Feat stamped: ${feat.label}`);
  refreshDerivedHud();
  checkVoyageEnd();
}

function checkVoyageEnd() {
  if (game.screen === 'end') return;
  const ship = game.ship;
  const atHome = ship.currentId === game.chart.homeId;
  // stranded: cannot afford any jump and cannot scoop here
  const current = game.chart.systems[ship.currentId];
  const cheapestJump = Math.min(...game.chart.systems
    .filter((s) => s.id !== ship.currentId)
    .map((s) => plotCourseToSystem(game.chart, ship, s.id)?.jump.fuelCost ?? 999));
  const stranded = !ship.flying && ship.fuel < cheapestJump && !current.kind.scoopable;
  if (game.mode.id === 'chart' && game.beaconReached && atHome && ship.sols <= game.mode.solLimit) {
    return endVoyage(true, 'THE BEACON IS LIT', `You reached Beacon Rim and brought the Ledgerline home by Sol ${ship.sols}, with ${ship.credit} credit in the ledger and every find written down.`);
  }
  if (game.mode.id === 'circuit' && ship.contractsDone >= 10) {
    return endVoyage(true, 'CIRCUIT SEALED', `Ten contracts sealed in ${ship.sols} sols. The ports will talk about this ledger for years.`);
  }
  if (game.mode.id === 'storm' && game.beaconReached && atHome && ship.sols <= game.mode.solLimit) {
    return endVoyage(true, 'THROUGH THE STORM', `Beacon Rim reached and home again by Sol ${ship.sols}, through a sky of storm lanes, with ${ship.credit} credit in the ledger.`);
  }
  if (game.mode.id === 'sprint' && ship.credit >= game.mode.creditGoal) {
    return endVoyage(true, 'SPRINT BANKED', `${ship.credit} credit banked by Sol ${ship.sols}. The fastest ledger the ports have seen.`);
  }
  if ((game.mode.id === 'chart' || game.mode.id === 'storm' || game.mode.id === 'sprint') && ship.sols > game.mode.solLimit) {
    return endVoyage(false, 'THE SOLS RAN OUT', `Sol ${ship.sols}: the ${game.mode.label.split(' ·')[0]} window closed at ${game.chart.systems[ship.currentId].name}. The ledger still holds ${ship.credit} credit of finds.`);
  }
  if (stranded) {
    return endVoyage(false, 'STRANDED IN THE DARK', `The tanks read ${Math.round(ship.fuel)} at ${current.name} and no lane is affordable. The log ends here — ${ship.credit} credit of discoveries, ${ship.systemsVisited} systems charted.`);
  }
  if (ship.refitEffects.hull <= 1 && ship.fuel < 5) {
    return endVoyage(false, 'THE LEDGERLINE DRIFTS', 'Hull and tanks both spent. The chart keeps what you wrote in it.');
  }
}

function endVoyage(won, headline, detail) {
  game.endState = { won, headline, detail };
  game.screen = 'end';
  if (won) playContractSeal(); else playWarningTone();
}

// --- input -------------------------------------------------------------------

const keys = { left: false, right: false, up: false, down: false };

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'arrowleft' || key === 'a') keys.left = true;
  if (key === 'arrowright' || key === 'd') keys.right = true;
  if (key === 'arrowup' || key === 'w') keys.up = true;
  if (key === 'arrowdown' || key === 's') keys.down = true;
  if (key === 'm') toggleMute();

  if (game.screen === 'title') {
    if (key === '1') startVoyage('chart', game.seed);
    if (key === '2') startVoyage('deep', game.seed);
    if (key === '3') startVoyage('circuit', game.seed);
    if (key === '4') startVoyage('storm', game.seed);
    if (key === '5') startVoyage('sprint', game.seed);
    return;
  }
  if (game.screen === 'end') {
    if (key === 'enter') game.screen = 'title';
    return;
  }
  if (game.screen === 'ledger') {
    if (key === 'c' || key === 'r' || key === 'escape' || key === 'enter') { game.screen = 'chart'; refreshDerivedHud(); }
    if (key === 'p' && game.atPort) {
      const bought = buyPortService(game.ship);
      if (bought) { setBanner('Port service complete — tanks full, hull patched.'); playScoopHiss(); }
      refreshDerivedHud();
    }
    return;
  }
  if (game.screen === 'surface') return;
  if (game.discoveryCard) {
    if (key === 'enter' || key === ' ') { game.discoveryCard = null; refreshDerivedHud(); }
    return;
  }
  if (key === 'enter' || key === 'j') executeJump();
  if (key === ' ') { event.preventDefault(); executeScan(); }
  if (key === 'l') executeLanding();
  if (key === 'f') executeScoop();
  if (key === 'c' || key === 'r') { game.screen = 'ledger'; refreshDerivedHud(); }
  if (key === 'tab') {
    event.preventDefault();
    cycleTarget(event.shiftKey ? -1 : 1);
  }
});

window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'arrowleft' || key === 'a') keys.left = false;
  if (key === 'arrowright' || key === 'd') keys.right = false;
  if (key === 'arrowup' || key === 'w') keys.up = false;
  if (key === 'arrowdown' || key === 's') keys.down = false;
});

function cycleTarget(direction) {
  const sorted = [...game.chart.systems].sort((a, b) => a.x - b.x || a.y - b.y);
  const currentIndex = sorted.findIndex((s) => s.id === (game.targetId ?? game.ship.currentId));
  const next = sorted[(currentIndex + direction + sorted.length) % sorted.length];
  plotTo(next.id);
}

canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (1280 / rect.width);
  const y = (event.clientY - rect.top) * (720 / rect.height);
  if (game.screen === 'title') {
    if (y > 272 && y < 328) startVoyage('chart', game.seed);
    else if (y >= 328 && y < 384) startVoyage('deep', game.seed);
    else if (y >= 384 && y < 440) startVoyage('circuit', game.seed);
    else if (y >= 440 && y < 496) startVoyage('storm', game.seed);
    else if (y >= 496 && y < 552) startVoyage('sprint', game.seed);
    return;
  }
  if (game.screen === 'end') { game.screen = 'title'; return; }
  if (game.screen === 'ledger') {
    for (const button of game.refitButtons) {
      if (x >= button.x && x <= button.x + button.width && y >= button.y && y <= button.y + button.height) {
        if (game.atPort) {
          const bought = buyRefit(game.ship, button.id);
          if (bought) { setBanner(`Refit fitted: ${bought.label}`); playContractSeal(); afterSolAdvance(0); }
          else { setBanner('Not enough credit for that refit.'); playWarningTone(); }
        } else {
          setBanner('Refits are fitted at ports (Forge Worlds, stations, Ledgerhome).');
          playWarningTone();
        }
        refreshDerivedHud();
        return;
      }
    }
    game.screen = 'chart';
    refreshDerivedHud();
    return;
  }
  if (game.screen !== 'chart') return;
  if (game.discoveryCard) { game.discoveryCard = null; refreshDerivedHud(); return; }
  for (const button of game.buttons) {
    if (button.enabled && x >= button.x && x <= button.x + button.width && y >= button.y && y <= button.y + button.height) {
      if (button.id === 'jump') executeJump();
      if (button.id === 'scan') executeScan();
      if (button.id === 'land') executeLanding();
      if (button.id === 'scoop') executeScoop();
      if (button.id === 'ledger') { game.screen = 'ledger'; refreshDerivedHud(); }
      return;
    }
  }
  let nearest = null;
  let nearestDistance = 46;
  for (const system of game.chart.systems) {
    const distance = Math.hypot(system.x - x, system.y - y);
    if (distance < nearestDistance) { nearest = system; nearestDistance = distance; }
  }
  if (nearest) plotTo(nearest.id);
});

// --- shot scenes (deterministic states for screenshots) ----------------------

function setupShotScene(shotName) {
  game.shotMode = shotName;
  startVoyage('chart', 20261204);
  const ship = game.ship;
  const chart = game.chart;
  // mid-voyage state: several systems visited, log full, fuel spent
  const visitIds = [2, 3, 8, 9, 14, 15, 20];
  for (const id of visitIds) {
    chart.systems[id].visited = true;
    chart.systems[id].revealed = true;
  }
  for (let i = 0; i < 26; i += 1) chart.systems[i].revealed = true;
  ship.systemsVisited = visitIds.length;
  ship.currentId = 15;
  const current = chart.systems[15];
  ship.x = current.x;
  ship.y = current.y;
  ship.fuel = 61;
  ship.credit = 486;
  ship.sols = 34;
  ship.discoveriesLogged = 5;
  ship.deepestSector = 3;
  ship.bestDeepBonus = 3.2;
  ship.routeEffects.tailwindSols = 2;
  game.logEntries = [
    { title: 'SOL 21 · Vesper Anchor — Comet Tailwind (+38 cr, deep ×2.1)', detail: 'Comet ice streams astern. Jumps run cheap for a while.' },
    { title: 'SOL 27 · Kestrel Gate — Brass Astrolabe (+57 cr, deep ×2.6)', detail: 'A dead navigator\'s astrolabe, still true. Worth a fortune at port.' },
    { title: 'SOL 34 · ' + current.name + ' — Ghost Fleet (+84 cr, deep ×3.2)', detail: 'Six cold hulls in formation. Their logs point further out.' },
  ];
  const deepTarget = chart.systems[21];
  deepTarget.revealed = true;
  game.targetId = 21;
  ship.markedId = 21;
  refreshDerivedHud();
  // pin the readouts the cover must show
  game.currentDeepBonus = 3.2;
  // the shot banner names where the ship actually is and what the route
  // decision is, instead of the voyage-start greeting
  ship.driftFrontSeen = 2;
  const shotMargin = game.course ? game.course.margin : 19;
  game.banner = `${current.name} — margin ${shotMargin >= 0 ? '+' : ''}${shotMargin} · deep pays ×3.2 · drift ×1.16 and rising`;
  game.bannerUntil = 1e9;
  // two deep systems already charted by name, so the cover's right side
  // shows the map rewarding going further, not only uncharted marks
  chart.systems[38].revealed = true;
  chart.systems[47].revealed = true;
  if (shotName === 'cover') {
    ship.flying = { fromX: chart.systems[14].x, fromY: chart.systems[14].y, toId: 15, t: 0.55, duration: 2.4, fuelCost: 12, solCost: 2, fuelSpent: 6 };
    // early in the lane and above it, clear of the course cost tag: the
    // ship, its plume and its drift trail are the cover's first read
    // inbound on the previous lane, clear of the course cost tag that
    // sits at the plotted lane's midpoint: ship, plume and trail first
    ship.x = chart.systems[14].x + (current.x - chart.systems[14].x) * 0.32;
    ship.y = chart.systems[14].y + (current.y - chart.systems[14].y) * 0.32 - 42;
    ship.vx = 120;
    ship.vy = 30;
    ship.heading = Math.atan2(ship.vy, ship.vx);
    for (let i = 0; i < 18; i += 1) {
      game.trail.push({ x: ship.x - i * 7, y: ship.y - i * 2 + Math.sin(i) * 3, r: 2 + i * 0.12, alpha: 1 - i * 0.05 });
    }
  } else if (shotName === 'scan') {
    game.scan.active = true;
    game.scan.radius = 190;
    game.scan.maxRadius = ship.refitEffects.scanRange;
    const derelict = chart.systems[21];
    derelict.kind = SITE_KINDS.find((k) => k.id === 'derelict');
    derelict.revealed = true;
    game.scan.revealedNow = [derelict, chart.systems[22]];
    chart.systems[22].revealed = true;
    game.discoveryCard = {
      discovery: {
        kind: { label: 'Ghost Fleet', text: 'Six cold hulls in formation. Their logs point further out — the scan answers with a derelict on the new lane.' },
        creditPaid: 84,
        deepBonus: 3.2,
      },
      rerouteLine: `NEW COURSE PLOTTED → ${derelict.name}`,
    };
  } else if (shotName === 'surface') {
    game.surface = createSurfaceState(current, 20261204);
    game.surface.rover.x = 470;
    game.surface.rover.y = 400;
    game.surface.rover.heading = -0.5;
    game.surface.hauled = { ore: 7, ice: 5, relic: 2, spore: 3 };
    game.surface.clock = 31;
    game.surface.message = '+3 Water Ice hauled. Return to the lander to bank the cargo.';
    game.screen = 'surface';
  } else if (shotName === 'ledger') {
    ship.ownedRefits = ['tank-1', 'scan-1', 'sail-1'];
    ship.landings = 3;
    ship.resourcesHauled = 64;
    ship.contractsDone = 2;
    game.contracts.sealed = ['c01', 'c09'];
    game.contracts.active = ['c02', 'c05', 'c13', 'c19', 'c25'];
    stampNewFeats(ship);
    game.screen = 'ledger';
    refreshDerivedHud();
  }
}

// --- main loop ----------------------------------------------------------------

let lastTimestamp = 0;
function frame(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000 || 0.016);
  lastTimestamp = timestamp;
  game.time += dt;
  if (game.banner && game.time > game.bannerUntil) game.banner = null;

  if (game.screen === 'chart' && game.ship) {
    if (game.ship.flying && !game.shotMode) {
      const arrived = stepShipFlight(game.ship, game.chart, dt);
      pushTrailMote(game.trail, game.ship);
      if (arrived === 'arrived') onArrival();
    }
    if (game.scan.active && !game.shotMode) {
      const revealed = stepScanPing(game.scan, game.chart, game.ship, dt);
      if (revealed) {
        setBanner(revealed.length ? `Scan answers: ${revealed.length} system${revealed.length > 1 ? 's' : ''} charted` : 'Scan answers: nothing new in reach');
        refreshDerivedHud();
      }
    }
  }
  if (game.screen === 'surface' && game.surface && !game.shotMode) {
    const hauledBefore = Object.values(game.surface.hauled).reduce((a, b) => a + b, 0);
    stepRoverDrive(game.surface, keys, dt);
    const hauledAfter = Object.values(game.surface.hauled).reduce((a, b) => a + b, 0);
    if (hauledAfter > hauledBefore) playRoverPickup();
    if (game.surface.done) {
      if (!game.surfaceReturnAt) game.surfaceReturnAt = game.time + 0.9;
      if (game.time >= game.surfaceReturnAt) { game.surfaceReturnAt = 0; finishSurfaceLanding(); }
    }
  }

  drawFrame();
  requestAnimationFrame(frame);
}

function drawFrame() {
  ctx.clearRect(0, 0, 1280, 720);
  if (!game.chart) {
    // title backdrop before first voyage: chart the sky behind the page
    game.chart = chartAllSystems(game.seed);
    game.ship = createShipState();
    const home = game.chart.systems[game.chart.homeId];
    game.ship.x = home.x;
    game.ship.y = home.y;
    game.ship.currentId = home.id;
    game.contracts = createContractState();
    refreshDerivedHud();
  }
  if (game.screen === 'surface' && game.surface) {
    drawSurfaceLanding(ctx, game.surface, game.time);
    drawSurfaceStrip(ctx, game);
    return;
  }
  drawStarChart(ctx, game.chart, { currentId: game.ship.currentId, targetId: game.targetId }, game.time);
  if (game.course && !game.ship.flying) drawPlottedCourse(ctx, game.chart, game.course, game.time);
  if (game.ship.flying && game.course) drawPlottedCourse(ctx, game.chart, game.course, game.time);
  drawScanPing(ctx, game.chart, game.ship, game.scan);
  drawNeedleShip(ctx, game.ship, game.time, game.trail);
  drawTopLedgerStrip(ctx, game);
  drawDiscoveryLogPanel(ctx, game);
  game.buttons = drawActionBar(ctx, game);
  drawBannerToast(ctx, game);
  if (game.screen === 'title') drawTitleScreen(ctx, game);
  if (game.screen === 'ledger') drawLedgerPage(ctx, game);
  if (game.screen === 'end') drawEndScreen(ctx, game);
  if (game.discoveryCard && game.screen === 'chart') drawDiscoveryCard(ctx, game);
}

// boot: ?shot=cover|scan|surface|ledger renders a deterministic scene;
// otherwise the title page over a freshly charted sky.
const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
if (shotParam) {
  setupShotScene(shotParam);
} else {
  game.screen = 'title';
}
window.__starledger = game;
requestAnimationFrame(frame);
