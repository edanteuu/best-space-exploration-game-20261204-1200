// ship-refits.js — the 20 refits a chart-keeper can bolt onto the Ledgerline
// at any port: bigger tanks, longer scans, faster scoops, sails that cheat
// the drift. Each one changes what routes are possible.

export const SHIP_REFITS = [
  { id: 'tank-1', label: 'Aux Tank I', cost: 60, text: '+25 max fuel', apply: (s) => { s.fuelMax += 25; } },
  { id: 'tank-2', label: 'Aux Tank II', cost: 130, text: '+35 max fuel', apply: (s) => { s.fuelMax += 35; } },
  { id: 'tank-3', label: 'Deep Tank III', cost: 260, text: '+50 max fuel', apply: (s) => { s.fuelMax += 50; } },
  { id: 'scan-1', label: 'Wide Ear Array', cost: 70, text: 'Scan reach +90', apply: (s) => { s.refitEffects.scanRange += 90; } },
  { id: 'scan-2', label: 'Choir Listener', cost: 160, text: 'Scan reach +140', apply: (s) => { s.refitEffects.scanRange += 140; } },
  { id: 'scoop-1', label: 'Scoop Ram I', cost: 80, text: 'Scoop +5 fuel per pass', apply: (s) => { s.refitEffects.scoopRate += 5; } },
  { id: 'scoop-2', label: 'Scoop Ram II', cost: 180, text: 'Scoop +7, one sol faster', apply: (s) => { s.refitEffects.scoopRate += 7; s.refitEffects.scoopSolCost = Math.max(1, s.refitEffects.scoopSolCost - 1); } },
  { id: 'sail-1', label: 'Drift Sail I', cost: 90, text: 'All jump costs −10%', apply: (s) => { s.refitEffects.driftMultiplier *= 0.9; } },
  { id: 'sail-2', label: 'Drift Sail II', cost: 200, text: 'All jump costs −12% more', apply: (s) => { s.refitEffects.driftMultiplier *= 0.88; } },
  { id: 'sail-3', label: 'Storm Keel', cost: 320, text: 'Storm lanes hurt half as much', apply: (s) => { s.refitEffects.driftMultiplier *= 0.92; } },
  { id: 'cargo-1', label: 'Ledger Hold I', cost: 75, text: 'Surface hauls +25% credit', apply: (s) => { s.refitEffects.cargoBonus *= 1.25; } },
  { id: 'cargo-2', label: 'Ledger Hold II', cost: 170, text: 'Surface hauls +30% more', apply: (s) => { s.refitEffects.cargoBonus *= 1.3; } },
  { id: 'hull-1', label: 'Reef Plating', cost: 85, text: '+40 hull, repaired now', apply: (s) => { s.refitEffects.hullMax += 40; s.refitEffects.hull = s.refitEffects.hullMax; } },
  { id: 'hull-2', label: 'Anvil Plating', cost: 190, text: '+60 hull, repaired now', apply: (s) => { s.refitEffects.hullMax += 60; s.refitEffects.hull = s.refitEffects.hullMax; } },
  { id: 'deep-1', label: 'Deep Appraiser', cost: 220, text: 'Deep Bonus +0.4 on every find', apply: (s) => { s.refitEffects.deepBonusAdd += 0.4; } },
  { id: 'deep-2', label: 'Far Ink Lens', cost: 380, text: 'Deep Bonus +0.6 more', apply: (s) => { s.refitEffects.deepBonusAdd += 0.6; } },
  { id: 'scan-3', label: 'Far Bell Array', cost: 300, text: 'Scan reach +200 more', apply: (s) => { s.refitEffects.scanRange += 200; } },
  { id: 'scoop-3', label: 'Cinder Scoop', cost: 290, text: 'Scoop +9, one sol faster', apply: (s) => { s.refitEffects.scoopRate += 9; s.refitEffects.scoopSolCost = Math.max(1, s.refitEffects.scoopSolCost - 1); } },
  { id: 'cargo-3', label: 'Salt Hold', cost: 280, text: 'Surface hauls +35% more', apply: (s) => { s.refitEffects.cargoBonus *= 1.35; } },
  { id: 'hull-3', label: 'Cathedral Plating', cost: 320, text: '+80 hull, repaired now', apply: (s) => { s.refitEffects.hullMax += 80; s.refitEffects.hull = s.refitEffects.hullMax; } },
];

export function buyRefit(shipState, refitId) {
  const refit = SHIP_REFITS.find((r) => r.id === refitId);
  if (!refit || shipState.ownedRefits.includes(refitId)) return null;
  if (shipState.credit < refit.cost) return null;
  shipState.credit -= refit.cost;
  shipState.ownedRefits.push(refitId);
  refit.apply(shipState);
  return refit;
}

export function refitsAvailableAt(shipState) {
  return SHIP_REFITS.filter((r) => !shipState.ownedRefits.includes(r.id));
}

// Full refuel + hull patch at a port, priced per unit so coming home hurt
// still stings.
export function portServiceQuote(shipState) {
  const fuelNeeded = shipState.fuelMax - shipState.fuel;
  const hullNeeded = shipState.refitEffects.hullMax - shipState.refitEffects.hull;
  return { fuelNeeded, hullNeeded, cost: Math.ceil(fuelNeeded * 0.6 + hullNeeded * 0.8) };
}

export function buyPortService(shipState) {
  const quote = portServiceQuote(shipState);
  if (quote.cost === 0 || shipState.credit < quote.cost) return null;
  shipState.credit -= quote.cost;
  shipState.fuel = shipState.fuelMax;
  shipState.refitEffects.hull = shipState.refitEffects.hullMax;
  return quote;
}
