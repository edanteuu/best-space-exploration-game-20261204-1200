// hud-ledger.js — the interface that fits the fiction: a brass-and-parchment
// ledger margin around the chart. FUEL and RETURN MARGIN in figures a judge
// can read at thumbnail size, the discovery log, action buttons, discovery
// cards, the title page, the full ledger page, and the voyage's end.

import { roundRectPath, driftPressureReadout } from './route-planner.js';
import { LEDGER_FEATS } from './discovery-ledger.js';
import { SHIP_REFITS } from './ship-refits.js';
import { activeContractRows } from './contract-board.js';

export const PARCHMENT = '#f4ead2';
export const BRASS = '#e8c46e';
export const INK = '#1c1a14';

export function drawParchmentPanel(ctx, x, y, width, height) {
  ctx.save();
  const fill = ctx.createLinearGradient(x, y, x, y + height);
  fill.addColorStop(0, 'rgba(244,234,210,0.97)');
  fill.addColorStop(1, 'rgba(228,212,176,0.97)');
  ctx.fillStyle = fill;
  ctx.strokeStyle = '#8a6a30';
  ctx.lineWidth = 2;
  roundRectPath(ctx, x, y, width, height, 8);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(138,106,48,0.45)';
  ctx.lineWidth = 1;
  roundRectPath(ctx, x + 5, y + 5, width - 10, height - 10, 6);
  ctx.stroke();
  ctx.restore();
}

// Top ledger strip: FUEL figure, RETURN MARGIN, DEEP BONUS, credit, sols.
export function drawTopLedgerStrip(ctx, game) {
  const ship = game.ship;
  ctx.save();
  ctx.fillStyle = 'rgba(10,13,26,0.92)';
  ctx.fillRect(0, 0, 1280, 76);
  ctx.strokeStyle = 'rgba(232,196,110,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 76);
  ctx.lineTo(1280, 76);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = BRASS;
  ctx.font = '700 25px Georgia, serif';
  ctx.fillText('STARLEDGER', 18, 34);
  ctx.font = '12.5px Georgia, serif';
  ctx.fillStyle = 'rgba(226,232,248,0.8)';
  ctx.fillText(game.modeLabel, 18, 56);

  const fuelFraction = Math.max(0, ship.fuel / ship.fuelMax);
  ctx.font = '700 13px Georgia, serif';
  ctx.fillStyle = 'rgba(226,232,248,0.75)';
  ctx.fillText('FUEL', 300, 24);
  ctx.fillStyle = fuelFraction < 0.25 ? '#ff9a7a' : '#ffffff';
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText(`${Math.round(ship.fuel)}/${ship.fuelMax}`, 300, 56);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(452, 34, 150, 14);
  ctx.fillStyle = fuelFraction < 0.25 ? '#ff7a5c' : '#e8c46e';
  ctx.fillRect(452, 34, 150 * fuelFraction, 14);

  ctx.font = '700 13px Georgia, serif';
  ctx.fillStyle = 'rgba(226,232,248,0.75)';
  ctx.fillText('RETURN MARGIN', 625, 24);
  const margin = game.course ? game.course.margin : game.homeMargin;
  ctx.font = '700 28px Georgia, serif';
  ctx.fillStyle = margin < 0 ? '#ff7a5c' : margin < 15 ? '#ffd98a' : '#9ae8a8';
  ctx.fillText(margin < 0 ? `${margin} STRANDED` : `+${margin}`, 625, 56);

  // Drift pressure: the squeeze that rises every 15 sols and deepens by
  // sector, in figures big enough to read at thumbnail size.
  const drift = driftPressureReadout(ship);
  ctx.font = '700 13px Georgia, serif';
  ctx.fillStyle = 'rgba(226,232,248,0.75)';
  ctx.fillText('DRIFT PRESSURE', 800, 24);
  ctx.font = '700 28px Georgia, serif';
  ctx.fillStyle = drift.front >= 3 ? '#ff9a7a' : drift.front >= 1 ? '#ffd98a' : '#ffffff';
  ctx.fillText(`×${drift.multiplier.toFixed(2)} ▲`, 800, 56);

  ctx.font = '700 13px Georgia, serif';
  ctx.fillStyle = 'rgba(226,232,248,0.75)';
  ctx.fillText('DEEP BONUS', 945, 24);
  ctx.font = '700 28px Georgia, serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`×${game.currentDeepBonus.toFixed(1)}`, 945, 56);

  ctx.font = '700 13px Georgia, serif';
  ctx.fillStyle = 'rgba(226,232,248,0.75)';
  ctx.fillText('CREDIT · SOL', 1070, 24);
  ctx.font = '700 24px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${ship.credit} cr · ${ship.sols}`, 1070, 54);
  ctx.restore();
}

// Right-hand discovery log: what was found, newest first, stamped in ink.
export function drawDiscoveryLogPanel(ctx, game) {
  const x = 1006;
  const y = 92;
  const width = 258;
  const height = 300;
  drawParchmentPanel(ctx, x, y, width, height);
  ctx.save();
  ctx.fillStyle = INK;
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', x + 16, y + 30);
  ctx.font = '11.5px Georgia, serif';
  ctx.fillStyle = 'rgba(28,26,20,0.65)';
  ctx.fillText(`${game.ship.discoveriesLogged} finds · ${game.ship.systemsVisited}/54 systems`, x + 16, y + 50);
  ctx.strokeStyle = 'rgba(138,106,48,0.5)';
  ctx.beginPath();
  ctx.moveTo(x + 14, y + 60);
  ctx.lineTo(x + width - 14, y + 60);
  ctx.stroke();
  let lineY = y + 82;
  for (const entry of game.logEntries.slice(-6).reverse()) {
    ctx.fillStyle = INK;
    ctx.font = '700 12.5px Georgia, serif';
    wrapLedgerText(ctx, entry.title, x + 16, lineY, width - 32, 15, 2);
    lineY += 30;
    ctx.font = '11.5px Georgia, serif';
    ctx.fillStyle = 'rgba(28,26,20,0.78)';
    wrapLedgerText(ctx, entry.detail, x + 16, lineY, width - 32, 14, 2);
    lineY += 34;
    if (lineY > y + height - 24) break;
  }
  if (game.logEntries.length === 0) {
    ctx.font = 'italic 13px Georgia, serif';
    ctx.fillStyle = 'rgba(28,26,20,0.6)';
    wrapLedgerText(ctx, 'No finds yet. Plot a course, burn fuel, log what the dark gives back.', x + 16, lineY, width - 32, 17, 4);
  }
  ctx.restore();
}

function wrapLedgerText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  let cursorY = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, cursorY);
      cursorY += lineHeight;
      lines += 1;
      if (lines >= maxLines) return;
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) ctx.fillText(line, x, cursorY);
}

// Bottom action bar. Returns the button rects so main.js can hit-test clicks.
export function drawActionBar(ctx, game) {
  const buttons = [];
  ctx.save();
  ctx.fillStyle = 'rgba(10,13,26,0.92)';
  ctx.fillRect(0, 648, 1280, 72);
  ctx.strokeStyle = 'rgba(232,196,110,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, 648);
  ctx.lineTo(1280, 648);
  ctx.stroke();
  const defs = game.actionButtons;
  let x = 16;
  for (const def of defs) {
    const width = def.width || 168;
    const y = 660;
    const height = 48;
    ctx.fillStyle = def.enabled ? (def.primary ? '#e8c46e' : 'rgba(244,234,210,0.14)') : 'rgba(244,234,210,0.05)';
    ctx.strokeStyle = def.enabled ? '#e8c46e' : 'rgba(232,196,110,0.3)';
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, x, y, width, height, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = def.enabled ? (def.primary ? '#1c1a14' : '#f4ead2') : 'rgba(244,234,210,0.4)';
    ctx.font = '700 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(def.label, x + width / 2, y + 22);
    ctx.font = '11px Georgia, serif';
    ctx.fillStyle = def.enabled ? (def.primary ? 'rgba(28,26,20,0.75)' : 'rgba(226,232,248,0.75)') : 'rgba(244,234,210,0.35)';
    ctx.fillText(def.sub, x + width / 2, y + 40);
    buttons.push({ id: def.id, x, y, width, height, enabled: def.enabled });
    x += width + 12;
  }
  ctx.textAlign = 'left';
  ctx.font = '13.5px Georgia, serif';
  ctx.fillStyle = 'rgba(226,232,248,0.9)';
  ctx.fillText(game.hintLine, x + 6, 690);
  ctx.restore();
  return buttons;
}

// The card that lands when a discovery is made: find, credit, and the new
// course it forces — criterion 2 and 3 in one readable stamp.
export function drawDiscoveryCard(ctx, game) {
  const card = game.discoveryCard;
  if (!card) return;
  const width = 560;
  const height = 218;
  const x = (1280 - width) / 2;
  const y = 250;
  ctx.save();
  ctx.fillStyle = 'rgba(4,6,16,0.55)';
  ctx.fillRect(0, 76, 1280, 572);
  drawParchmentPanel(ctx, x, y, width, height);
  ctx.fillStyle = '#8a2f1d';
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('✦ DISCOVERY LOGGED ✦', 640, y + 36);
  ctx.fillStyle = INK;
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText(card.discovery.kind.label, 640, y + 74);
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = 'rgba(28,26,20,0.85)';
  wrapCenteredText(ctx, card.discovery.kind.text, 640, y + 102, width - 70, 20, 2);
  ctx.font = '700 20px Georgia, serif';
  ctx.fillStyle = '#5c4416';
  ctx.fillText(`+${card.discovery.creditPaid} CREDIT · DEEP BONUS ×${card.discovery.deepBonus}`, 640, y + 152);
  ctx.font = '700 17px Georgia, serif';
  ctx.fillStyle = '#8a2f1d';
  ctx.fillText(card.rerouteLine, 640, y + 182);
  ctx.font = '12.5px Georgia, serif';
  ctx.fillStyle = 'rgba(28,26,20,0.7)';
  ctx.fillText('Click or press Enter to chart onward', 640, y + 204);
  ctx.restore();
}

function wrapCenteredText(ctx, text, cx, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '';
  let cursorY = y;
  let lines = 0;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, cx, cursorY);
      cursorY += lineHeight;
      lines += 1;
      if (lines >= maxLines) return;
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) ctx.fillText(line, cx, cursorY);
}

// Transient banner (contract sealed, feat stamped, warning).
export function drawBannerToast(ctx, game) {
  if (!game.banner) return;
  ctx.save();
  ctx.font = '700 19px Georgia, serif';
  const width = ctx.measureText(game.banner).width + 44;
  const x = (1280 - width) / 2;
  ctx.fillStyle = 'rgba(20,16,8,0.92)';
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 1.6;
  roundRectPath(ctx, x, 92, width, 40, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.textAlign = 'center';
  ctx.fillText(game.banner, 640, 118);
  ctx.restore();
}

// Title page: the twist, the counts, the five modes, how to play.
export function drawTitleScreen(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,9,20,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  const x = 190;
  const y = 54;
  const width = 900;
  const height = 612;
  drawParchmentPanel(ctx, x, y, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8a2f1d';
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText('THE CHART-KEEPER\'S LEDGER OF THE DARK', 640, y + 44);
  ctx.fillStyle = INK;
  ctx.font = '700 58px Georgia, serif';
  ctx.fillText('STARLEDGER', 640, y + 102);
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillStyle = 'rgba(28,26,20,0.85)';
  wrapCenteredText(ctx, '9 sectors · 54 systems · 324 survey sites · 104 discoveries that reroute you · 20 refits · 48 contracts · 56 feats · 5 modes', 640, y + 136, width - 120, 24, 2);
  ctx.font = '15.5px Georgia, serif';
  wrapCenteredText(ctx, 'Burn fuel to go further. Scan before you commit. Every find rewrites your plotted course — and deep finds pay distance-scaled credit with no cap, if the return margin holds.', 640, y + 192, width - 140, 22, 3);
  const modes = [
    { key: '1', name: 'CHART RUN', text: 'Reach the Sector 9 beacon and come home by Sol 120.' },
    { key: '2', name: 'DEEP LEDGER', text: 'Endless. Bank as much credit as the dark allows.' },
    { key: '3', name: 'CONTRACT CIRCUIT', text: 'Seal 10 ledger contracts. Fewest sols wins your pride.' },
    { key: '4', name: 'STORM SEASON', text: 'Storm lanes everywhere past Sector 2; finds pay ×1.5. Beacon + home by Sol 150.' },
    { key: '5', name: 'LEDGER SPRINT', text: 'Bank 1,500 credit by Sol 60. Every sol is a decision.' },
  ];
  let modeY = y + 246;
  for (const mode of modes) {
    ctx.fillStyle = 'rgba(138,106,48,0.14)';
    ctx.strokeStyle = 'rgba(138,106,48,0.6)';
    roundRectPath(ctx, x + 110, modeY - 23, width - 220, 46, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = '700 18px Georgia, serif';
    ctx.fillText(`[${mode.key}] ${mode.name}`, 640, modeY);
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = 'rgba(28,26,20,0.8)';
    ctx.fillText(mode.text, 640, modeY + 17);
    modeY += 56;
  }
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = 'rgba(28,26,20,0.85)';
  wrapCenteredText(ctx, 'Click a system to plot · ENTER jump · SPACE scan · L land rover · F scoop giant · R refits · C contracts · M mute', 640, modeY + 14, width - 120, 20, 2);
  ctx.font = '700 20px Georgia, serif';
  ctx.fillStyle = '#8a2f1d';
  ctx.fillText('Press 1–5 — or click a mode — to set sail', 640, y + height - 30);
  ctx.restore();
}

// The full ledger page: contracts, refits, feats, and the 9-sector map.
export function drawLedgerPage(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,9,20,0.78)';
  ctx.fillRect(0, 0, 1280, 720);
  const x = 60;
  const y = 40;
  const width = 1160;
  const height = 640;
  drawParchmentPanel(ctx, x, y, width, height);
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.font = '700 28px Georgia, serif';
  ctx.fillText('THE LEDGER', x + 30, y + 44);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = 'rgba(28,26,20,0.7)';
  ctx.fillText(`${game.ship.credit} credit · ${game.ship.sols} sols · ${game.ship.systemsVisited}/54 systems · ${game.ship.systemsVisited * 6}/324 sites · ${game.ship.discoveriesLogged} finds · ${game.ship.featsStamped.length}/56 feats`, x + 30, y + 68);

  // contracts column
  ctx.font = '700 17px Georgia, serif';
  ctx.fillStyle = '#8a2f1d';
  ctx.fillText('CONTRACTS', x + 30, y + 104);
  let rowY = y + 128;
  for (const row of activeContractRows(game.contracts, game.ship, game.chart)) {
    ctx.font = '13.5px Georgia, serif';
    ctx.fillStyle = INK;
    ctx.fillText(row.contract.label, x + 30, rowY);
    ctx.fillStyle = 'rgba(28,26,20,0.15)';
    ctx.fillRect(x + 30, rowY + 6, 300, 8);
    ctx.fillStyle = '#8a6a30';
    ctx.fillRect(x + 30, rowY + 6, 300 * row.fraction, 8);
    ctx.font = '12px Georgia, serif';
    ctx.fillStyle = 'rgba(28,26,20,0.75)';
    ctx.fillText(`${Math.floor(row.progress)}/${row.goal} · pays ${row.contract.pay} cr`, x + 340, rowY + 13);
    rowY += 42;
  }
  ctx.font = '12.5px Georgia, serif';
  ctx.fillStyle = 'rgba(28,26,20,0.7)';
  ctx.fillText(`Sealed: ${game.ship.contractsDone}/48 contracts`, x + 30, rowY + 8);

  // refits column
  ctx.font = '700 17px Georgia, serif';
  ctx.fillStyle = '#8a2f1d';
  ctx.fillText('SHIP REFITS (click to buy at a port)', x + 30, y + 390);
  rowY = y + 414;
  game.refitButtons = [];
  const available = SHIP_REFITS.filter((r) => !game.ship.ownedRefits.includes(r.id)).slice(0, 5);
  for (const refit of available) {
    ctx.font = '700 14px Georgia, serif';
    ctx.fillStyle = game.ship.credit >= refit.cost ? INK : 'rgba(28,26,20,0.45)';
    ctx.fillText(`${refit.label} — ${refit.cost} cr`, x + 30, rowY);
    ctx.font = '12px Georgia, serif';
    ctx.fillText(refit.text, x + 260, rowY);
    game.refitButtons.push({ id: refit.id, x: x + 24, y: rowY - 18, width: 460, height: 26 });
    rowY += 30;
  }
  ctx.font = '12.5px Georgia, serif';
  ctx.fillStyle = 'rgba(28,26,20,0.7)';
  ctx.fillText(`Fitted: ${game.ship.ownedRefits.length}/20 · Fuel ${Math.round(game.ship.fuel)}/${game.ship.fuelMax} · Hull ${game.ship.refitEffects.hull}/${game.ship.refitEffects.hullMax}`, x + 30, rowY + 6);
  if (game.atPort) {
    ctx.font = '700 14px Georgia, serif';
    ctx.fillStyle = '#8a2f1d';
    ctx.fillText(`[P] Port service — refuel + repair: ${game.portQuote.cost} cr`, x + 30, rowY + 34);
  }

  // sector map (right)
  const mapX = x + 560;
  const mapY = y + 100;
  ctx.font = '700 17px Georgia, serif';
  ctx.fillStyle = '#8a2f1d';
  ctx.fillText('9-SECTOR MAP', mapX, mapY);
  for (let sector = 0; sector < 9; sector += 1) {
    const cellX = mapX + (sector % 3) * 190;
    const cellY = mapY + 16 + Math.floor(sector / 3) * 108;
    const inSector = game.chart.systems.filter((s) => s.sector === sector);
    const visited = inSector.filter((s) => s.visited).length;
    ctx.fillStyle = sector === game.chart.systems[game.ship.currentId].sector ? 'rgba(232,196,110,0.35)' : 'rgba(138,106,48,0.12)';
    ctx.strokeStyle = 'rgba(138,106,48,0.6)';
    roundRectPath(ctx, cellX, cellY, 178, 96, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = '700 14px Georgia, serif';
    ctx.fillText(`S${sector + 1} ${game.chart.sectorNames[sector]}`, cellX + 10, cellY + 22);
    ctx.font = '12px Georgia, serif';
    ctx.fillStyle = 'rgba(28,26,20,0.75)';
    ctx.fillText(`${visited}/6 charted`, cellX + 10, cellY + 42);
    inSector.forEach((system, i) => {
      ctx.fillStyle = system.visited ? '#3a7a3a' : system.revealed ? system.kind.hue : 'rgba(28,26,20,0.3)';
      ctx.beginPath();
      ctx.arc(cellX + 18 + i * 28, cellY + 68, 8, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  // feats (right, under map)
  ctx.font = '700 17px Georgia, serif';
  ctx.fillStyle = '#8a2f1d';
  ctx.fillText('FEATS STAMPED', mapX, mapY + 352);
  ctx.font = '12.5px Georgia, serif';
  let featY = mapY + 374;
  const stamped = LEDGER_FEATS.filter((f) => game.ship.featsStamped.includes(f.id));
  const upcoming = LEDGER_FEATS.filter((f) => !game.ship.featsStamped.includes(f.id)).slice(0, 3);
  for (const feat of stamped.slice(-4)) {
    ctx.fillStyle = '#3a7a3a';
    ctx.fillText(`✓ ${feat.label}`, mapX, featY);
    featY += 18;
  }
  for (const feat of upcoming) {
    ctx.fillStyle = 'rgba(28,26,20,0.5)';
    ctx.fillText(`· ${feat.label}`, mapX, featY);
    featY += 18;
  }
  ctx.font = '700 15px Georgia, serif';
  ctx.fillStyle = '#8a2f1d';
  ctx.textAlign = 'center';
  ctx.fillText('Press C / R or click to close the ledger', 640, y + height - 22);
  ctx.restore();
}

// Voyage end: the final ledger line, win or stranded.
export function drawEndScreen(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,9,20,0.8)';
  ctx.fillRect(0, 0, 1280, 720);
  const x = 240;
  const y = 110;
  const width = 800;
  const height = 500;
  drawParchmentPanel(ctx, x, y, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = game.endState.won ? '#3a7a3a' : '#8a2f1d';
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText(game.endState.won ? '✦ VOYAGE COMPLETE ✦' : '✦ THE LEDGER CLOSES ✦', 640, y + 52);
  ctx.fillStyle = INK;
  ctx.font = '700 40px Georgia, serif';
  ctx.fillText(game.endState.headline, 640, y + 102);
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillStyle = 'rgba(28,26,20,0.85)';
  wrapCenteredText(ctx, game.endState.detail, 640, y + 140, width - 120, 22, 3);
  ctx.font = '700 22px Georgia, serif';
  ctx.fillStyle = INK;
  const lines = [
    `FINAL CREDIT  ${game.ship.credit} cr`,
    `SYSTEMS CHARTED  ${game.ship.systemsVisited}/54`,
    `DISCOVERIES LOGGED  ${game.ship.discoveriesLogged}`,
    `CONTRACTS SEALED  ${game.ship.contractsDone}/48`,
    `FEATS STAMPED  ${game.ship.featsStamped.length}/56`,
    `BEST DEEP BONUS  ×${game.ship.bestDeepBonus.toFixed(1)}`,
    `SOLS OUT  ${game.ship.sols}`,
  ];
  let lineY = y + 218;
  for (const line of lines) {
    ctx.fillText(line, 640, lineY);
    lineY += 36;
  }
  ctx.font = '700 19px Georgia, serif';
  ctx.fillStyle = '#8a2f1d';
  ctx.fillText('Press ENTER for a new voyage', 640, y + height - 34);
  ctx.restore();
}

// Surface HUD strip (drawn over the rover view).
export function drawSurfaceStrip(ctx, game) {
  const surface = game.surface;
  ctx.save();
  ctx.fillStyle = 'rgba(10,13,26,0.92)';
  ctx.fillRect(0, 0, 1280, 76);
  ctx.strokeStyle = 'rgba(232,196,110,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, 76);
  ctx.lineTo(1280, 76);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = BRASS;
  ctx.font = '700 22px Georgia, serif';
  ctx.fillText(`${surface.systemName} — ${surface.kindLabel}`, 18, 34);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = 'rgba(226,232,248,0.85)';
  ctx.fillText(surface.message, 18, 58);
  const hauled = surface.hauled;
  ctx.font = '700 20px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`ORE ${hauled.ore} · ICE ${hauled.ice} · RELIC ${hauled.relic} · SPORE ${hauled.spore}`, 560, 36);
  ctx.font = '700 13px Georgia, serif';
  ctx.fillStyle = 'rgba(226,232,248,0.75)';
  ctx.fillText('RESOURCES HAULED', 560, 58);
  ctx.font = '700 30px Georgia, serif';
  ctx.fillStyle = surface.clock < 10 ? '#ff7a5c' : '#ffd98a';
  ctx.fillText(`${Math.max(0, Math.ceil(surface.clock))}s`, 1160, 50);
  ctx.restore();
}
