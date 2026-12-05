// contract-board.js — the 48 ledger contracts pinned at every port: visit a
// kind of place, log so many finds, reach a sector, haul so much. Sealed
// contracts pay credit and, in Contract Circuit mode, count toward the win.

export const LEDGER_CONTRACTS = [
  { id: 'c01', label: 'Chart any 3 systems', kind: 'visit-count', goal: 3, pay: 40 },
  { id: 'c02', label: 'Chart any 8 systems', kind: 'visit-count', goal: 8, pay: 90 },
  { id: 'c03', label: 'Chart any 15 systems', kind: 'visit-count', goal: 15, pay: 170 },
  { id: 'c04', label: 'Chart any 25 systems', kind: 'visit-count', goal: 25, pay: 300 },
  { id: 'c05', label: 'Reach Sector 3 (Quiet Drift)', kind: 'sector', goal: 2, pay: 70 },
  { id: 'c06', label: 'Reach Sector 5 (Storm Margin)', kind: 'sector', goal: 4, pay: 140 },
  { id: 'c07', label: 'Reach Sector 7 (Far Ink)', kind: 'sector', goal: 6, pay: 260 },
  { id: 'c08', label: 'Reach Sector 9 (Beacon Rim)', kind: 'sector', goal: 8, pay: 450 },
  { id: 'c09', label: 'Log 3 discoveries', kind: 'discoveries', goal: 3, pay: 60 },
  { id: 'c10', label: 'Log 8 discoveries', kind: 'discoveries', goal: 8, pay: 150 },
  { id: 'c11', label: 'Log 15 discoveries', kind: 'discoveries', goal: 15, pay: 280 },
  { id: 'c12', label: 'Log 24 discoveries', kind: 'discoveries', goal: 24, pay: 500 },
  { id: 'c13', label: 'Land a rover 2 times', kind: 'landings', goal: 2, pay: 80 },
  { id: 'c14', label: 'Land a rover 6 times', kind: 'landings', goal: 6, pay: 190 },
  { id: 'c15', label: 'Land a rover 12 times', kind: 'landings', goal: 12, pay: 360 },
  { id: 'c16', label: 'Haul 40 resources', kind: 'haul', goal: 40, pay: 90 },
  { id: 'c17', label: 'Haul 120 resources', kind: 'haul', goal: 120, pay: 220 },
  { id: 'c18', label: 'Haul 250 resources', kind: 'haul', goal: 250, pay: 420 },
  { id: 'c19', label: 'Visit a Banded Giant', kind: 'visit-kind', goal: 'banded-giant', pay: 50 },
  { id: 'c20', label: 'Visit a Derelict Hulk', kind: 'visit-kind', goal: 'derelict', pay: 80 },
  { id: 'c21', label: 'Visit a Garden World', kind: 'visit-kind', goal: 'garden-world', pay: 90 },
  { id: 'c22', label: 'Visit a Black Reef', kind: 'visit-kind', goal: 'black-reef', pay: 130 },
  { id: 'c23', label: 'Visit a Forge World', kind: 'visit-kind', goal: 'forge-world', pay: 80 },
  { id: 'c24', label: 'Visit a Comet Road', kind: 'visit-kind', goal: 'comet-road', pay: 70 },
  { id: 'c25', label: 'Cash a Deep Bonus ×3 find', kind: 'deep', goal: 3, pay: 160 },
  { id: 'c26', label: 'Cash a Deep Bonus ×4 find', kind: 'deep', goal: 4, pay: 280 },
  { id: 'c27', label: 'Bank 400 credit', kind: 'credit', goal: 400, pay: 100 },
  { id: 'c28', label: 'Bank 1,200 credit', kind: 'credit', goal: 1200, pay: 250 },
  { id: 'c29', label: 'Fit 4 refits', kind: 'refits', goal: 4, pay: 150 },
  { id: 'c30', label: 'Stamp 15 ledger feats', kind: 'feats', goal: 15, pay: 320 },
  { id: 'c31', label: 'Chart any 40 systems', kind: 'visit-count', goal: 40, pay: 460 },
  { id: 'c32', label: 'Visit a Ringed World', kind: 'visit-kind', goal: 'ringed-world', pay: 60 },
  { id: 'c33', label: 'Visit an Ice Shelf', kind: 'visit-kind', goal: 'ice-shelf', pay: 60 },
  { id: 'c34', label: 'Visit a Silent Station', kind: 'visit-kind', goal: 'silent-station', pay: 90 },
  { id: 'c35', label: 'Cash a Deep Bonus ×5 find', kind: 'deep', goal: 5, pay: 420 },
  { id: 'c36', label: 'Stamp 30 ledger feats', kind: 'feats', goal: 30, pay: 520 },
  { id: 'c37', label: 'Chart all 54 systems', kind: 'visit-count', goal: 54, pay: 650 },
  { id: 'c38', label: 'Log 40 discoveries', kind: 'discoveries', goal: 40, pay: 700 },
  { id: 'c39', label: 'Land a rover 20 times', kind: 'landings', goal: 20, pay: 540 },
  { id: 'c40', label: 'Haul 500 resources', kind: 'haul', goal: 500, pay: 600 },
  { id: 'c41', label: 'Visit a Crater Moon', kind: 'visit-kind', goal: 'crater-moon', pay: 55 },
  { id: 'c42', label: 'Visit a Wreck Field', kind: 'visit-kind', goal: 'wreck-field', pay: 75 },
  { id: 'c43', label: 'Bank 3,000 credit', kind: 'credit', goal: 3000, pay: 480 },
  { id: 'c44', label: 'Fit 12 refits', kind: 'refits', goal: 12, pay: 420 },
  { id: 'c45', label: 'Chart 60 survey sites', kind: 'sites', goal: 60, pay: 180 },
  { id: 'c46', label: 'Chart 150 survey sites', kind: 'sites', goal: 150, pay: 380 },
  { id: 'c47', label: 'Chart 300 survey sites', kind: 'sites', goal: 300, pay: 720 },
  { id: 'c48', label: 'Log 70 discoveries', kind: 'discoveries', goal: 70, pay: 850 },
];

export function createContractState() {
  return { sealed: [], active: LEDGER_CONTRACTS.slice(0, 5).map((c) => c.id) };
}

function contractProgress(contract, shipState, chart) {
  switch (contract.kind) {
    case 'visit-count': return shipState.systemsVisited;
    case 'sites': return shipState.systemsVisited * 6; // six survey sites charted per visited system
    case 'sector': return shipState.deepestSector;
    case 'discoveries': return shipState.discoveriesLogged;
    case 'landings': return shipState.landings;
    case 'haul': return shipState.resourcesHauled;
    case 'visit-kind': return chart.systems.some((s) => s.visited && s.kind.id === contract.goal) ? 1 : 0;
    case 'deep': return shipState.bestDeepBonus;
    case 'credit': return shipState.credit;
    case 'refits': return shipState.ownedRefits.length;
    case 'feats': return shipState.featsStamped.length;
    default: return 0;
  }
}

export function contractGoalValue(contract) {
  return contract.kind === 'visit-kind' ? 1 : contract.goal;
}

// Checks active contracts; seals any met, pays out, and pins the next
// unsealed contracts so the board always offers five live goals.
export function sealMetContracts(contractState, shipState, chart) {
  const sealedNow = [];
  for (const id of [...contractState.active]) {
    const contract = LEDGER_CONTRACTS.find((c) => c.id === id);
    if (contractProgress(contract, shipState, chart) >= contractGoalValue(contract)) {
      contractState.active = contractState.active.filter((a) => a !== id);
      contractState.sealed.push(id);
      shipState.credit += contract.pay;
      shipState.contractsDone += 1;
      sealedNow.push(contract);
    }
  }
  for (const contract of LEDGER_CONTRACTS) {
    if (contractState.active.length >= 5) break;
    if (!contractState.sealed.includes(contract.id) && !contractState.active.includes(contract.id)) {
      contractState.active.push(contract.id);
    }
  }
  return sealedNow;
}

export function activeContractRows(contractState, shipState, chart) {
  return contractState.active.map((id) => {
    const contract = LEDGER_CONTRACTS.find((c) => c.id === id);
    const progress = contractProgress(contract, shipState, chart);
    const goal = contractGoalValue(contract);
    return { contract, progress, goal, fraction: Math.min(1, progress / goal) };
  });
}
