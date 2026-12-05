// discovery-ledger.js — the 104 discovery kinds, each with a reroute effect
// that rewrites the plotted course, plus the 56 ledger feats stamped as the
// voyage deepens. Every find is written into the ship's log.

import { deepBonusForSystem } from './star-chart.js';

// effect: tailwind (cheaper jumps) / headwind (dearer) / fuel / credit /
// reveal (free scan) / hull / mark (reroute pull toward deeper sectors)
export const DISCOVERY_KINDS = [
  { id: 'derelict-cache', label: 'Derelict Cache', text: 'Sealed fuel bladders in the hulk. The ledger marks a deeper lane.', effect: 'fuel', amount: 18, reroutePull: 1 },
  { id: 'signal-echo', label: 'Signal Echo', text: 'A repeating ping names a system you have not charted.', effect: 'reveal', amount: 1, reroutePull: 1 },
  { id: 'comet-tailwind', label: 'Comet Tailwind', text: 'Comet ice streams astern. Jumps run cheap for a while.', effect: 'tailwind', amount: 4, reroutePull: 0 },
  { id: 'storm-front', label: 'Storm Front', text: 'Charged dust ahead. The chart reroutes around the worst of it.', effect: 'headwind', amount: 3, reroutePull: 0 },
  { id: 'brass-astrolabe', label: 'Brass Astrolabe', text: 'A dead navigator\'s astrolabe, still true. Worth a fortune at port.', effect: 'credit', amount: 22, reroutePull: 0 },
  { id: 'ice-vein', label: 'Ice Vein', text: 'Clean water ice under the crust. The tanks drink deep.', effect: 'fuel', amount: 14, reroutePull: 0 },
  { id: 'ghost-fleet', label: 'Ghost Fleet', text: 'Six cold hulls in formation. Their logs point further out.', effect: 'mark', amount: 1, reroutePull: 2 },
  { id: 'seed-vault', label: 'Seed Vault', text: 'Dormant gardens in glass. The ledger prices them by distance.', effect: 'credit', amount: 30, reroutePull: 0 },
  { id: 'solar-sail-yard', label: 'Sail Yard Wreck', text: 'Spare sailcloth and spars. The Ledgerline flies lighter.', effect: 'tailwind', amount: 5, reroutePull: 0 },
  { id: 'reef-teeth', label: 'Reef Teeth', text: 'Black coral of metal. Hull scrapes; the chart warns the lane.', effect: 'hull', amount: -12, reroutePull: 0 },
  { id: 'pilgrim-shrine', label: 'Pilgrim Shrine', text: 'Offerings of refined fuel, left for whoever came next.', effect: 'fuel', amount: 20, reroutePull: 0 },
  { id: 'cartographer-grave', label: 'Cartographer\'s Grave', text: 'Her final chart is pinned inside the suit. New marks appear.', effect: 'reveal', amount: 2, reroutePull: 1 },
  { id: 'forge-ember', label: 'Forge Ember', text: 'A still-warm forge heart. Ports pay well for working fire.', effect: 'credit', amount: 26, reroutePull: 0 },
  { id: 'quiet-zone', label: 'Quiet Zone', text: 'No drift, no dust. For a few sols the dark just lets you pass.', effect: 'tailwind', amount: 3, reroutePull: 0 },
  { id: 'tide-lock', label: 'Tide Lock', text: 'Gravity knots the lane. Every jump costs more until it slackens.', effect: 'headwind', amount: 4, reroutePull: 0 },
  { id: 'lantern-array', label: 'Lantern Array', text: 'A chain of beacons, still lit, pointing into the deep.', effect: 'mark', amount: 1, reroutePull: 2 },
  { id: 'frozen-choir', label: 'Frozen Choir', text: 'A station choir in ice, mid-note. The recording sells at port.', effect: 'credit', amount: 34, reroutePull: 0 },
  { id: 'methane-lake', label: 'Methane Lake', text: 'Liquid fuel under a thin sky. Scoop and go.', effect: 'fuel', amount: 24, reroutePull: 0 },
  { id: 'hull-patch-kit', label: 'Patch Kit Cache', text: 'Plates, sealant, rivets. The Ledgerline mends as she flies.', effect: 'hull', amount: 18, reroutePull: 0 },
  { id: 'star-map-fragment', label: 'Star Map Fragment', text: 'Half a chart, older than the ports. The other half is out there.', effect: 'mark', amount: 1, reroutePull: 3 },
  { id: 'dust-garden', label: 'Dust Garden', text: 'Flowers of glass on a cold rock. Collectors pay by the light-year.', effect: 'credit', amount: 28, reroutePull: 1 },
  { id: 'anchor-stone', label: 'Anchor Stone', text: 'A gravity anchor, humming. Lanes near it run true and cheap.', effect: 'tailwind', amount: 6, reroutePull: 0 },
  { id: 'void-bloom', label: 'Void Bloom', text: 'Something blooms in hard vacuum. The ledger has no price yet — distance will set it.', effect: 'credit', amount: 44, reroutePull: 2 },
  { id: 'first-light-beacon', label: 'First Light Beacon', text: 'The oldest beacon on the chart. Beyond it, everything is new.', effect: 'mark', amount: 1, reroutePull: 3 },
  { id: 'tide-harbour', label: 'Tide Harbour', text: 'A sheltered gravity eddy. The tanks settle; the lane home shortens.', effect: 'fuel', amount: 16, reroutePull: 0 },
  { id: 'mirror-dust', label: 'Mirror Dust', text: 'Dust that throws the scan back doubled. New systems light up.', effect: 'reveal', amount: 2, reroutePull: 1 },
  { id: 'keel-song', label: 'Keel Song', text: 'The hull hums in a current no chart admits. Jumps run true.', effect: 'tailwind', amount: 4, reroutePull: 1 },
  { id: 'ash-rain', label: 'Ash Rain', text: 'Fine ash gums the scoops. The course bends wide to clear it.', effect: 'headwind', amount: 3, reroutePull: 0 },
  { id: 'ledger-of-names', label: 'Ledger of Names', text: 'A lost ledger listing crews who never came home. Ports pay for closure.', effect: 'credit', amount: 36, reroutePull: 0 },
  { id: 'frost-garden', label: 'Frost Garden', text: 'Ice flowers seeded by a vanished gardener. Each petal is priced by distance.', effect: 'credit', amount: 32, reroutePull: 1 },
  { id: 'waystone-ring', label: 'Waystone Ring', text: 'Nine stones in a ring, each pointing at a different deep lane.', effect: 'mark', amount: 1, reroutePull: 2 },
  { id: 'sump-of-stars', label: 'Sump of Stars', text: 'A slow whirlpool of star-stuff. Scooping here is rich and quick.', effect: 'fuel', amount: 22, reroutePull: 0 },
  { id: 'glass-reef', label: 'Glass Reef', text: 'Transparent coral over old wreckage. Beautiful, and it cuts.', effect: 'hull', amount: -10, reroutePull: 0 },
  { id: 'pilgrim-road', label: 'Pilgrim Road', text: 'A lane worn smooth by a thousand quiet voyages. Cheap going.', effect: 'tailwind', amount: 5, reroutePull: 0 },
  { id: 'echo-buoy', label: 'Echo Buoy', text: 'It repeats your own scan back, a sol late, with extras.', effect: 'reveal', amount: 1, reroutePull: 1 },
  { id: 'ember-archive', label: 'Ember Archive', text: 'Records kept warm in a forge vault. Every page is a price.', effect: 'credit', amount: 40, reroutePull: 0 },
  { id: 'still-water', label: 'Still Water', text: 'A calm so complete the drift gauges read zero. Rest, then push on.', effect: 'tailwind', amount: 3, reroutePull: 0 },
  { id: 'iron-orchard', label: 'Iron Orchard', text: 'Trees of riveted plate, fruiting with spare parts.', effect: 'hull', amount: 14, reroutePull: 0 },
  { id: 'long-shadow', label: 'Long Shadow', text: 'Something vast crossed the sun here once. Its wake still pulls.', effect: 'mark', amount: 1, reroutePull: 2 },
  { id: 'salt-cathedral', label: 'Salt Cathedral', text: 'A hollowed salt dome, ringing faintly. The recording sells.', effect: 'credit', amount: 38, reroutePull: 1 },
  { id: 'drift-fence', label: 'Drift Fence', text: 'A fence of lashed hulks funnelling the drift. Mind the toll of sols.', effect: 'headwind', amount: 4, reroutePull: 0 },
  { id: 'second-dawn', label: 'Second Dawn', text: 'Two suns rise together over a nameless world. The log glows.', effect: 'credit', amount: 30, reroutePull: 1 },
  { id: 'cinder-well', label: 'Cinder Well', text: 'A well of hot cinders that never cools. Fuel from fire.', effect: 'fuel', amount: 20, reroutePull: 0 },
  { id: 'quiet-harbour', label: 'Quiet Harbour', text: 'No beacon, no name, just calm water and a mended sail waiting.', effect: 'hull', amount: 16, reroutePull: 0 },
  { id: 'star-ledger-page', label: 'Star Ledger Page', text: 'One page of the great ledger, torn out and still legible.', effect: 'reveal', amount: 2, reroutePull: 2 },
  { id: 'far-bell', label: 'Far Bell', text: 'A bell the size of a station, tolled by no hand. Its note marks the deep.', effect: 'mark', amount: 1, reroutePull: 3 },
  { id: 'ink-tide', label: 'Ink Tide', text: 'Dark water from Far Ink, rich with dissolved starlight.', effect: 'fuel', amount: 26, reroutePull: 1 },
  { id: 'last-chart', label: 'The Last Chart', text: 'The final chart of the first chart-keeper. Beyond it, the ledger is yours.', effect: 'mark', amount: 1, reroutePull: 3 },
  { id: 'brine-sea', label: 'Brine Sea', text: 'A sea of brine under thin ice. The scoops drink and the tanks sigh.', effect: 'fuel', amount: 19, reroutePull: 0 },
  { id: 'choir-of-wrecks', label: 'Choir of Wrecks', text: 'A dozen hulls singing in the drift. Their charts agree on one deep lane.', effect: 'mark', amount: 1, reroutePull: 2 },
  { id: 'paper-moon', label: 'Paper Moon', text: 'A moon of layered charts, folded by patient hands. Every fold is a price.', effect: 'credit', amount: 33, reroutePull: 0 },
  { id: 'green-comet', label: 'Green Comet', text: 'It trails seeds. Where it passes, gardens remember how to grow.', effect: 'credit', amount: 29, reroutePull: 1 },
  { id: 'iron-rain', label: 'Iron Rain', text: 'Fine iron falls like weather. Hull plates ring; the course bends away.', effect: 'hull', amount: -11, reroutePull: 0 },
  { id: 'lantern-fish', label: 'Lantern Fish', text: 'Lights that swim the dark in schools. Follow them and the lane runs cheap.', effect: 'tailwind', amount: 4, reroutePull: 1 },
  { id: 'sister-beacon', label: 'Sister Beacon', text: 'One of a pair. Its sister answers from a system you have not charted.', effect: 'reveal', amount: 1, reroutePull: 1 },
  { id: 'salt-road', label: 'Salt Road', text: 'An old trade lane crusted white. Ports still honour its toll receipts.', effect: 'credit', amount: 27, reroutePull: 0 },
  { id: 'deep-well', label: 'Deep Well', text: 'A gravity well with fuel at the bottom and a kind slope out.', effect: 'fuel', amount: 23, reroutePull: 1 },
  { id: 'glass-cathedral', label: 'Glass Cathedral', text: 'A dome of fused sand, holding one perfect note of light.', effect: 'credit', amount: 42, reroutePull: 1 },
  { id: 'thistledown', label: 'Thistledown Drift', text: 'Seeds on the solar wind, soft as snow. The sails fill and the sols pass easy.', effect: 'tailwind', amount: 5, reroutePull: 0 },
  { id: 'anchor-of-bells', label: 'Anchor of Bells', text: 'Bells chained in the dark, marking a lane no storm has ever closed.', effect: 'mark', amount: 1, reroutePull: 2 },
  { id: 'cinder-garden', label: 'Cinder Garden', text: 'Flowers that bloom in ash and never burn. Collectors queue at port.', effect: 'credit', amount: 31, reroutePull: 0 },
  { id: 'frost-harbour', label: 'Frost Harbour', text: 'Ice walls, still water, a mended hull waiting in the cold.', effect: 'hull', amount: 15, reroutePull: 0 },
  { id: 'long-echo', label: 'Long Echo', text: 'Your own scan returns, older and wiser, naming two new systems.', effect: 'reveal', amount: 2, reroutePull: 1 },
  { id: 'ember-road', label: 'Ember Road', text: 'A lane lit by drifting embers from a forge world. Warm going, dear sols.', effect: 'headwind', amount: 3, reroutePull: 0 },
  { id: 'quiet-observatory', label: 'Quiet Observatory', text: 'Telescopes still tracking, logs still neat. The deep, catalogued.', effect: 'credit', amount: 37, reroutePull: 1 },
  { id: 'tide-table', label: 'Tide Table', text: 'A table of gravity tides, accurate for a thousand sols. Jumps run true.', effect: 'tailwind', amount: 6, reroutePull: 1 },
  { id: 'second-ledger', label: 'Second Ledger', text: 'A rival chart-keeper\'s ledger, left behind in haste. Rich margins.', effect: 'credit', amount: 45, reroutePull: 0 },
  { id: 'reef-lanterns', label: 'Reef Lanterns', text: 'Lanterns hung through the black reef, lighting a safe thread home.', effect: 'fuel', amount: 17, reroutePull: 0 },
  { id: 'star-harbour', label: 'Star Harbour', text: 'A harbour built around a captured star. Every berth is a story.', effect: 'mark', amount: 1, reroutePull: 2 },
  { id: 'winter-choir', label: 'Winter Choir', text: 'Voices preserved in ice harmonics. Played at port, it empties wallets.', effect: 'credit', amount: 39, reroutePull: 1 },
  { id: 'ink-harbour', label: 'Ink Harbour', text: 'Far Ink\'s own port, dark and rich. The ledger\'s deepest page begins here.', effect: 'mark', amount: 1, reroutePull: 3 },
  { id: 'beacon-rim-light', label: 'Beacon Rim Light', text: 'The rim\'s first light, seen at last. Beyond it the chart is blank and yours.', effect: 'credit', amount: 50, reroutePull: 3 },
  { id: 'amber-sea', label: 'Amber Sea', text: 'A sea the colour of bottled sunlight. Scoops come up rich.', effect: 'fuel', amount: 21, reroutePull: 0 },
  { id: 'hollow-choir', label: 'Hollow Choir', text: 'Voices in a hollow world, harmonising with the ship\'s own hum.', effect: 'credit', amount: 35, reroutePull: 1 },
  { id: 'wayfarer-stone', label: 'Wayfarer Stone', text: 'A stone every passing keeper has touched for luck. The lane bends kindly.', effect: 'tailwind', amount: 4, reroutePull: 1 },
  { id: 'glass-harbour', label: 'Glass Harbour', text: 'Berths of fused glass, still holding their shapes after a century.', effect: 'hull', amount: 13, reroutePull: 0 },
  { id: 'far-choir', label: 'Far Choir', text: 'The choir\'s farthest outpost. Their charts name systems beyond the rim.', effect: 'reveal', amount: 2, reroutePull: 2 },
  { id: 'ember-choir', label: 'Ember Choir', text: 'Forge singers, keeping time with hammers. The recording is pure fire.', effect: 'credit', amount: 41, reroutePull: 0 },
  { id: 'salt-choir', label: 'Salt Choir', text: 'A choir that sings only when the tide of dust runs in. It is running in.', effect: 'tailwind', amount: 5, reroutePull: 0 },
  { id: 'iron-choir', label: 'Iron Choir', text: 'Hull plates struck like bells across a wreck field. Beautiful, and hard going.', effect: 'headwind', amount: 3, reroutePull: 0 },
  { id: 'quiet-bell', label: 'Quiet Bell', text: 'A bell that rings only in vacuum silence. Its note marks a safe lane.', effect: 'mark', amount: 1, reroutePull: 2 },
  { id: 'second-harbour', label: 'Second Harbour', text: 'A harbour built by keepers who never reached home. Their stores remain.', effect: 'fuel', amount: 25, reroutePull: 0 },
  { id: 'ledger-reef', label: 'Ledger Reef', text: 'A reef of ledger pages fused into coral. Every page still legible.', effect: 'credit', amount: 46, reroutePull: 1 },
  { id: 'star-road', label: 'Star Road', text: 'A road of aligned beacons, older than the ports. Cheap, true going.', effect: 'tailwind', amount: 6, reroutePull: 1 },
  { id: 'ink-bell', label: 'Ink Bell', text: 'Far Ink\'s bell, heard before it is seen. The deep answers.', effect: 'mark', amount: 1, reroutePull: 3 },
  { id: 'frost-choir', label: 'Frost Choir', text: 'A choir in a frost cathedral, mid-hymn for three hundred sols.', effect: 'credit', amount: 38, reroutePull: 1 },
  { id: 'garden-choir', label: 'Garden Choir', text: 'Singers who planted gardens between verses. The gardens outlived them.', effect: 'credit', amount: 34, reroutePull: 0 },
  { id: 'deep-choir', label: 'Deep Choir', text: 'The deepest choir on the chart. Their lowest note bends jump costs down.', effect: 'tailwind', amount: 7, reroutePull: 2 },
  { id: 'harbour-of-names', label: 'Harbour of Names', text: 'Every berth named for a ship that never returned. Ports pay for the list.', effect: 'credit', amount: 43, reroutePull: 0 },
  { id: 'reef-choir', label: 'Reef Choir', text: 'Voices through black coral. The hull shivers; the chart warns the lane.', effect: 'hull', amount: -9, reroutePull: 0 },
  { id: 'comet-choir', label: 'Comet Choir', text: 'A choir riding a comet\'s tail, singing the ice streams astern.', effect: 'fuel', amount: 18, reroutePull: 1 },
  { id: 'beacon-choir', label: 'Beacon Choir', text: 'The beacon keepers\' choir. Their final verse points past the rim.', effect: 'mark', amount: 1, reroutePull: 3 },
  { id: 'last-harbour', label: 'Last Harbour', text: 'The last harbour before the blank chart. Fuel, mending, and one true map.', effect: 'fuel', amount: 28, reroutePull: 1 },
  { id: 'first-ledger', label: 'First Ledger', text: 'The first ledger ever kept, its first page still blank for you.', effect: 'credit', amount: 48, reroutePull: 2 },
  { id: 'chart-keepers-rest', label: 'Chart-Keeper\'s Rest', text: 'A rest built by keepers, for keepers. Sleep, mend, and plot deeper.', effect: 'hull', amount: 17, reroutePull: 0 },
  { id: 'rim-choir', label: 'Rim Choir', text: 'The rim choir sings the chart closed. Beyond their note, new pages.', effect: 'credit', amount: 52, reroutePull: 3 },
  // Drift-front finds: the rising pressure itself leaves things on the
  // lanes — shelters from it, tolls for crossing it, and one way through.
  { id: 'drift-shelter', label: 'Drift Shelter', text: 'A lee carved behind a dead giant where the rising drift cannot reach. Jumps run cheap while you rest in its shadow.', effect: 'tailwind', amount: 5, reroutePull: 1 },
  { id: 'front-toll', label: 'Front Toll', text: 'The drift front has piled wreckage across the lane. Crossing costs sols, and the chart marks the gap.', effect: 'headwind', amount: 4, reroutePull: 1 },
  { id: 'pressure-gauge', label: 'Pressure Gauge', text: 'A brass gauge still ticking with the front\'s rhythm. Read it right and the next rise is priced into your course.', effect: 'credit', amount: 36, reroutePull: 1 },
  { id: 'lee-lane', label: 'Lee Lane', text: 'A lane the front bends around. For a few sols the deep is as cheap as home water.', effect: 'tailwind', amount: 6, reroutePull: 2 },
  { id: 'front-wreck', label: 'Front Wreck', text: 'A ship the rising drift caught mid-jump. Its tanks are full; its chart ends mid-line.', effect: 'fuel', amount: 22, reroutePull: 1 },
  { id: 'drift-anchor', label: 'Drift Anchor', text: 'An anchor the size of a harbour, holding one lane still against the front. The keeper who set it left the winch oiled.', effect: 'mark', amount: 1, reroutePull: 2 },
  { id: 'counter-current', label: 'Counter-Current', text: 'A current running against the front, straight toward the rim. Ride it before the next rise closes it.', effect: 'tailwind', amount: 4, reroutePull: 3 },
  { id: 'front-choir', label: 'Front Choir', text: 'Singers stationed on the front itself, calling the pressure changes like weather. Ports pay for their forecasts.', effect: 'credit', amount: 44, reroutePull: 2 },
];

// Rolls a discovery for an arrival: deeper sectors draw rarer, richer finds.
export function rollDiscoveryForArrival(system, random) {
  const depthBias = system.sector / 8;
  const index = Math.min(
    DISCOVERY_KINDS.length - 1,
    Math.floor(Math.pow(random(), 1 - depthBias * 0.45) * DISCOVERY_KINDS.length),
  );
  const kind = DISCOVERY_KINDS[index];
  const deepBonus = deepBonusForSystem(system);
  const creditPaid = Math.round((kind.effect === 'credit' ? kind.amount : system.kind.baseValue) * deepBonus);
  return {
    kind,
    systemId: system.id,
    systemName: system.name,
    creditPaid,
    deepBonus: Math.round(deepBonus * 10) / 10,
  };
}

// Applies the find: credit lands, the route effect bites, and the caller
// re-plots the course (chartDiscoveryReroute) so the next move changes.
export function applyDiscoveryEffect(shipState, discovery) {
  const { kind } = discovery;
  shipState.credit += discovery.creditPaid;
  shipState.discoveriesLogged += 1;
  shipState.bestDeepBonus = Math.max(shipState.bestDeepBonus, discovery.deepBonus);
  if (kind.effect === 'fuel') shipState.fuel = Math.min(shipState.fuelMax, shipState.fuel + kind.amount);
  if (kind.effect === 'tailwind') shipState.routeEffects.tailwindSols += kind.amount;
  if (kind.effect === 'headwind') shipState.routeEffects.headwindSols += kind.amount;
  if (kind.effect === 'reveal') shipState.routeEffects.freeScan = true;
  if (kind.effect === 'hull') {
    shipState.refitEffects.hull = Math.max(1, Math.min(shipState.refitEffects.hullMax, shipState.refitEffects.hull + kind.amount));
  }
  return discovery;
}

// --- the 56 feats: stamps in the ledger margin -------------------------------
export const LEDGER_FEATS = [
  { id: 'first-jump', label: 'First Jump', test: (s) => s.systemsVisited >= 2 },
  { id: 'five-systems', label: 'Five Systems Charted', test: (s) => s.systemsVisited >= 5 },
  { id: 'ten-systems', label: 'Ten Systems Charted', test: (s) => s.systemsVisited >= 10 },
  { id: 'twenty-systems', label: 'Twenty Systems Charted', test: (s) => s.systemsVisited >= 20 },
  { id: 'thirty-systems', label: 'Thirty Systems Charted', test: (s) => s.systemsVisited >= 30 },
  { id: 'full-chart', label: 'The Whole Chart', test: (s) => s.systemsVisited >= 54 },
  { id: 'sector-3', label: 'Reached Quiet Drift', test: (s) => s.deepestSector >= 2 },
  { id: 'sector-5', label: 'Reached Storm Margin', test: (s) => s.deepestSector >= 4 },
  { id: 'sector-7', label: 'Reached Far Ink', test: (s) => s.deepestSector >= 6 },
  { id: 'sector-9', label: 'Reached Beacon Rim', test: (s) => s.deepestSector >= 8 },
  { id: 'first-find', label: 'First Discovery Logged', test: (s) => s.discoveriesLogged >= 1 },
  { id: 'five-finds', label: 'Five Discoveries', test: (s) => s.discoveriesLogged >= 5 },
  { id: 'ten-finds', label: 'Ten Discoveries', test: (s) => s.discoveriesLogged >= 10 },
  { id: 'twenty-finds', label: 'Twenty Discoveries', test: (s) => s.discoveriesLogged >= 20 },
  { id: 'deep-x2', label: 'Deep Bonus ×2 Cashed', test: (s) => s.bestDeepBonus >= 2 },
  { id: 'deep-x3', label: 'Deep Bonus ×3 Cashed', test: (s) => s.bestDeepBonus >= 3 },
  { id: 'deep-x4', label: 'Deep Bonus ×4 Cashed', test: (s) => s.bestDeepBonus >= 4 },
  { id: 'deep-x5', label: 'Deep Bonus ×5 Cashed', test: (s) => s.bestDeepBonus >= 5 },
  { id: 'first-landing', label: 'First Rover Landing', test: (s) => s.landings >= 1 },
  { id: 'five-landings', label: 'Five Landings', test: (s) => s.landings >= 5 },
  { id: 'ten-landings', label: 'Ten Landings', test: (s) => s.landings >= 10 },
  { id: 'haul-50', label: '50 Resources Hauled', test: (s) => s.resourcesHauled >= 50 },
  { id: 'haul-150', label: '150 Resources Hauled', test: (s) => s.resourcesHauled >= 150 },
  { id: 'haul-300', label: '300 Resources Hauled', test: (s) => s.resourcesHauled >= 300 },
  { id: 'credit-200', label: '200 Credit Banked', test: (s) => s.credit >= 200 },
  { id: 'credit-500', label: '500 Credit Banked', test: (s) => s.credit >= 500 },
  { id: 'credit-1000', label: '1,000 Credit Banked', test: (s) => s.credit >= 1000 },
  { id: 'credit-2500', label: '2,500 Credit Banked', test: (s) => s.credit >= 2500 },
  { id: 'first-contract', label: 'First Contract Sealed', test: (s) => s.contractsDone >= 1 },
  { id: 'five-contracts', label: 'Five Contracts Sealed', test: (s) => s.contractsDone >= 5 },
  { id: 'ten-contracts', label: 'Ten Contracts Sealed', test: (s) => s.contractsDone >= 10 },
  { id: 'refit-1', label: 'First Refit Fitted', test: (s) => s.ownedRefits.length >= 1 },
  { id: 'refit-4', label: 'Four Refits Fitted', test: (s) => s.ownedRefits.length >= 4 },
  { id: 'refit-8', label: 'Eight Refits Fitted', test: (s) => s.ownedRefits.length >= 8 },
  { id: 'refit-16', label: 'Fully Refitted', test: (s) => s.ownedRefits.length >= 16 },
  { id: 'sol-30', label: '30 Sols Out', test: (s) => s.sols >= 30 },
  { id: 'sol-60', label: '60 Sols Out', test: (s) => s.sols >= 60 },
  { id: 'sol-100', label: '100 Sols Out', test: (s) => s.sols >= 100 },
  { id: 'came-home', label: 'Came Home Rich', test: (s) => s.currentId === 2 && s.credit >= 300 },
  { id: 'ledger-keeper', label: 'Keeper of the Ledger', test: (s) => s.featsStamped.length >= 20 },
  { id: 'thirty-finds', label: 'Thirty Discoveries', test: (s) => s.discoveriesLogged >= 30 },
  { id: 'forty-finds', label: 'Forty Discoveries', test: (s) => s.discoveriesLogged >= 40 },
  { id: 'forty-systems', label: 'Forty Systems Charted', test: (s) => s.systemsVisited >= 40 },
  { id: 'fifteen-landings', label: 'Fifteen Landings', test: (s) => s.landings >= 15 },
  { id: 'haul-500', label: '500 Resources Hauled', test: (s) => s.resourcesHauled >= 500 },
  { id: 'credit-5000', label: '5,000 Credit Banked', test: (s) => s.credit >= 5000 },
  { id: 'twenty-contracts', label: 'Twenty Contracts Sealed', test: (s) => s.contractsDone >= 20 },
  { id: 'refit-20', label: 'Every Refit Fitted', test: (s) => s.ownedRefits.length >= 20 },
  { id: 'fifty-finds', label: 'Fifty Discoveries', test: (s) => s.discoveriesLogged >= 50 },
  { id: 'seventy-finds', label: 'Seventy Discoveries', test: (s) => s.discoveriesLogged >= 70 },
  { id: 'deep-x6', label: 'Deep Bonus ×6 Cashed', test: (s) => s.bestDeepBonus >= 6 },
  { id: 'twenty-landings', label: 'Twenty Landings', test: (s) => s.landings >= 20 },
  { id: 'haul-800', label: '800 Resources Hauled', test: (s) => s.resourcesHauled >= 800 },
  { id: 'credit-10000', label: '10,000 Credit Banked', test: (s) => s.credit >= 10000 },
  { id: 'thirty-contracts', label: 'Thirty Contracts Sealed', test: (s) => s.contractsDone >= 30 },
  { id: 'sol-150', label: '150 Sols Out', test: (s) => s.sols >= 150 },
];

export function stampNewFeats(shipState) {
  const fresh = [];
  for (const feat of LEDGER_FEATS) {
    if (!shipState.featsStamped.includes(feat.id) && feat.test(shipState)) {
      shipState.featsStamped.push(feat.id);
      fresh.push(feat);
    }
  }
  return fresh;
}

// One log line, ledger style: sol, place, find, credit.
export function formatLogEntry(sols, discovery) {
  return `SOL ${sols} · ${discovery.systemName} — ${discovery.kind.label} (+${discovery.creditPaid} cr, deep ×${discovery.deepBonus})`;
}
