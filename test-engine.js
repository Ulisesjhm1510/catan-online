'use strict';

const assert = require('assert');
const { CatanGame } = require('./catan-engine');

// 1. Classic Catan tests
const classic = new CatanGame([
  { id: 'p1', name: 'Ana', isBot: false },
  { id: 'p2', name: 'Luis', isBot: false },
  { id: 'p3', name: 'Sofía', isBot: false },
  { id: 'p4', name: 'Marco', isBot: false }
], { mode: 'classic', victoryPoints: 10, friendlyRobber: true });

assert.strictEqual(classic.hexes.length, 19, 'Classic board must have 19 hexes');
assert.strictEqual(classic.vertices.length, 54, 'Classic board must have 54 vertices');
assert.strictEqual(classic.edges.length, 72, 'Classic board must have 72 edges');
assert.strictEqual(classic.ports.length, 9, 'Classic board must have 9 ports');
assert.strictEqual(classic.devDeck.length, 25, 'Dev deck has 25 cards');

const expectedOrder = ['p1', 'p2', 'p3', 'p4', 'p4', 'p3', 'p2', 'p1'];
for (let step = 0; step < expectedOrder.length; step++) {
  assert.strictEqual(classic.currentPlayer.id, expectedOrder[step]);
  const validV = classic.getValidSetupSettlements();
  classic.placeSetupSettlement(expectedOrder[step], validV[0]);
  const validE = classic.getValidSetupRoads();
  classic.placeSetupRoad(expectedOrder[step], validE[0]);
}
assert.strictEqual(classic.phase, 'roll');
classic.rollDice('p1');
assert(classic.lastProduction && classic.lastProduction.rollId === 1, 'Roll must populate lastProduction');

// 2. Seafarers Expansion tests
const seafarers = new CatanGame([
  { id: 'p1', name: 'Ana', isBot: false },
  { id: 'p2', name: 'Luis', isBot: false },
  { id: 'p3', name: 'Sofía', isBot: false }
], { mode: 'seafarers', victoryPoints: 12 });

assert.strictEqual(seafarers.isSeafarers, true);
assert.strictEqual(seafarers.victoryTarget, 12);
assert.strictEqual(seafarers.hexes.length, 37, 'Seafarers archipelago must have 37 hexes');
assert(seafarers.hexes.some((h) => h.terrain === 'sea'), 'Must have sea hexes');
assert(seafarers.hexes.some((h) => h.terrain === 'gold'), 'Must have gold river hexes');
assert.notStrictEqual(seafarers.pirateHex, null, 'Pirate must start on a sea hex');

// Complete 3-player setup on main island
const sfOrder = ['p1', 'p2', 'p3', 'p3', 'p2', 'p1'];
for (const pid of sfOrder) {
  const validV = seafarers.getValidSetupSettlements();
  assert(validV.length > 0);
  // Pick a coastal vertex on main island with open sea edges not blocked by the Pirate
  const coastalV = validV.find((vid) => seafarers.vertices[vid].edges.filter((eid) => {
    const e = seafarers.edges[eid];
    return e.isSeaEdge && !e.hexes.includes(seafarers.pirateHex);
  }).length >= 2)
    ?? validV.find((vid) => seafarers.vertices[vid].edges.some((eid) => seafarers.edges[eid].isSeaEdge));
  seafarers.placeSetupSettlement(pid, coastalV !== undefined ? coastalV : validV[0]);
  const validE = seafarers.getValidSetupRoads();
  const landE = validE.find((eid) => !seafarers.edges[eid].isSeaEdge);
  seafarers.placeSetupRoad(pid, landE !== undefined ? landE : validE[0]);
}

assert.strictEqual(seafarers.phase, 'roll');
seafarers.phase = 'main';
const sfP1 = seafarers.getPlayer('p1');
sfP1.resources = { wood: 5, brick: 5, sheep: 5, wheat: 5, ore: 5 };

const validShips = seafarers.getValidShips('p1');
assert(validShips.length > 0, 'Player on main island coast should have valid ship slots');
const beforeShips = sfP1.shipsLeft;
seafarers.buildShip('p1', validShips[0]);
assert.strictEqual(seafarers.edges[validShips[0]].ship, 'p1', 'Ship must be placed on sea edge');
assert.strictEqual(sfP1.shipsLeft, beforeShips - 1);

// Test Pirate movement onto a different sea hex
seafarers.phase = 'move_robber';
const otherSea = seafarers.hexes.find((h) => h.terrain === 'sea' && h.id !== seafarers.pirateHex);
seafarers.moveRobber('p1', otherSea.id);
assert.strictEqual(seafarers.pirateHex, otherSea.id, 'Pirate must move to target sea hex');

// Test Gold River resource picking
seafarers.phase = 'gold_pick';
seafarers.pendingGoldPicks = { p1: 2 };
const beforeOre = sfP1.resources.ore;
seafarers.pickGoldResource('p1', ['ore', 'ore']);
assert.strictEqual(sfP1.resources.ore, beforeOre + 2, 'Gold pick must grant chosen resources');
assert.strictEqual(seafarers.phase, 'main');

// 3. Catán Blind mode tests
const blind = new CatanGame([
  { id: 'p1', name: 'Ana', isBot: false },
  { id: 'p2', name: 'Luis', isBot: false },
  { id: 'p3', name: 'Sofía', isBot: false }
], { mode: 'blind', victoryPoints: 10 });

assert.strictEqual(blind.isBlind, true);
assert.strictEqual(blind.boardRevealed, false);
const hiddenView = blind.getStateFor('p1');
assert.strictEqual(hiddenView.boardRevealed, false);
assert.strictEqual(hiddenView.robberHex, null, 'Robber must stay hidden before reveal');
assert(hiddenView.hexes.every((h) => h.terrain === 'hidden' && h.number === null), 'All hexes and numbers must be hidden during setup');

const blindOrder = ['p1', 'p2', 'p3', 'p3', 'p2', 'p1'];
for (let i = 0; i < blindOrder.length; i++) {
  const pid = blindOrder[i];
  blind.placeSetupSettlement(pid, blind.getValidSetupSettlements()[0]);
  assert.strictEqual(blind.boardRevealed, false, 'Still hidden before final road');
  blind.placeSetupRoad(pid, blind.getValidSetupRoads()[0]);
}

assert.strictEqual(blind.boardRevealed, true, 'Board must reveal once all setup houses/roads are placed');
const revealedView = blind.getStateFor('p1');
assert.strictEqual(revealedView.boardRevealed, true);
assert(revealedView.hexes.every((h) => h.terrain !== 'hidden'), 'All hexes must reveal real terrains');
assert(revealedView.hexes.some((h) => h.number !== null), 'Numbers must reveal');
assert.notStrictEqual(revealedView.robberHex, null, 'Robber must reveal');

// 4. Cities & Knights Expansion tests
const knights = new CatanGame([
  { id: 'p1', name: 'Ana', isBot: false },
  { id: 'p2', name: 'Luis', isBot: false },
  { id: 'p3', name: 'Sofía', isBot: false }
], { mode: 'knights', victoryPoints: 13 });

assert.strictEqual(knights.isKnights, true);
assert.strictEqual(knights.victoryTarget, 13);
assert.strictEqual(knights.hexes.length, 19, 'Cities & Knights uses authentic 19-hex board');

// Verify fixed terrain distribution (randomized placement, fixed counts)
const terrainCounts = {};
for (const h of knights.hexes) terrainCounts[h.terrain] = (terrainCounts[h.terrain] || 0) + 1;
assert.strictEqual(terrainCounts.wood, 4);
assert.strictEqual(terrainCounts.brick, 3);
assert.strictEqual(terrainCounts.sheep, 4);
assert.strictEqual(terrainCounts.wheat, 4);
assert.strictEqual(terrainCounts.ore, 3);
assert.strictEqual(terrainCounts.desert, 1);

const ckOrder = ['p1', 'p2', 'p3', 'p3', 'p2', 'p1'];
for (const pid of ckOrder) {
  knights.placeSetupSettlement(pid, knights.getValidSetupSettlements()[0]);
  knights.placeSetupRoad(pid, knights.getValidSetupRoads()[0]);
}

// Each player should start with 1 settlement + 1 city (3 VP)
for (const pid of ['p1', 'p2', 'p3']) {
  const cities = knights.vertices.filter((v) => v.building && v.building.playerId === pid && v.building.type === 'city');
  const settlements = knights.vertices.filter((v) => v.building && v.building.playerId === pid && v.building.type === 'settlement');
  assert.strictEqual(cities.length, 1, '2nd setup house must be a City in Cities & Knights');
  assert.strictEqual(settlements.length, 1);
  assert.strictEqual(knights.getPublicVP(pid), 3);
}

knights.phase = 'main';
const ckP1 = knights.getPlayer('p1');
ckP1.resources = { wood: 5, brick: 5, sheep: 5, wheat: 5, ore: 5 };
ckP1.commodities = { paper: 10, cloth: 10, coin: 10 };

// Recruit and activate a Knight
const kSpots = knights.getValidKnightSpots('p1');
assert(kSpots.length > 0, 'Must have valid knight placement spots along roads');
knights.recruitKnight('p1', kSpots[0]);
assert.strictEqual(knights.vertices[kSpots[0]].knight.playerId, 'p1');
assert.strictEqual(knights.vertices[kSpots[0]].knight.active, false);

knights.activateKnight('p1', kSpots[0]);
assert.strictEqual(knights.vertices[kSpots[0]].knight.active, true);

// Upgrade City track to level 4 -> Metropolis (+2 VP)
for (let lvl = 1; lvl <= 4; lvl++) {
  knights.upgradeCityTrack('p1', 'paper');
}
assert.strictEqual(ckP1.improvements.paper, 4);
assert.strictEqual(knights.metropolisOwners.paper, 'p1', 'Level 4 must award Metropolis');
assert.strictEqual(knights.getPublicVP('p1'), 5, '3 base + 2 Metropolis = 5 VP');

// Barbarian attack resolution: with 3 cities and 1 active knight -> barbarians win, p2/p3 (0 knights) lose a city
knights.barbarianPos = 7;
knights.resolveBarbarianAttack();
assert.strictEqual(knights.barbarianPos, 0, 'Barbarian track resets to 0 after attack');
assert.strictEqual(knights.vertices[kSpots[0]].knight.active, false, 'Knights deactivate after barbarian battle');

// 5. Seafarers procedural & customizable map scenarios
const sfFour = new CatanGame([
  { id: 'p1', name: 'Ana', isBot: false },
  { id: 'p2', name: 'Luis', isBot: false },
  { id: 'p3', name: 'Sofía', isBot: false }
], { mode: 'seafarers', seafarersMap: 'four_islands', goldCount: 4 });
assert.strictEqual(sfFour.hexes.length, 37);
assert.strictEqual(sfFour.hexes.filter((h) => h.terrain === 'gold').length, 4, 'Must honor custom goldCount=4');
assert(sfFour.getValidSetupSettlements().length > 20, 'Four Islands allows setup across all 4 islands');

const sfRandA = new CatanGame([
  { id: 'p1', name: 'Ana', isBot: false },
  { id: 'p2', name: 'Luis', isBot: false },
  { id: 'p3', name: 'Sofía', isBot: false }
], { mode: 'seafarers', seafarersMap: 'random', goldCount: 2 });
assert.strictEqual(sfRandA.hexes.length, 37);
assert.strictEqual(sfRandA.hexes.filter((h) => h.terrain === 'gold').length, 2, 'Random Seafarers honors goldCount=2');
assert(sfRandA.hexes.some((h) => h.islandGroup === 0) && sfRandA.hexes.some((h) => h.islandGroup > 0), 'Random Seafarers has main + outer islands');

// 6. Explorers & Pirates mode tests
const exp = new CatanGame([
  { id: 'p1', name: 'Ana', isBot: false },
  { id: 'p2', name: 'Luis', isBot: false },
  { id: 'p3', name: 'Sofía', isBot: false }
], { mode: 'explorers' });
assert.strictEqual(exp.isExplorers, true);
assert.strictEqual(exp.victoryTarget, 14);
const expView = exp.getStateFor('p1');
assert(expView.hexes.some((h) => h.terrain === 'hidden'), 'Explorers starts with undiscovered outer fog hexes');
assert(exp.hexes.filter((h) => h.pirateLair).length > 0, 'Explorers spawns Pirate Lairs');
exp.phase = 'main';
exp.currentPlayerIndex = 0;
const expP1 = exp.getPlayer('p1');
assert.strictEqual(expP1.goldCoins, 2);
exp.buyWithGold('p1', 'ore');
assert.strictEqual(expP1.goldCoins, 0);
assert.strictEqual(expP1.resources.ore, 1);

// 7. Traders & Barbarians mode tests
const traders = new CatanGame([
  { id: 'p1', name: 'Ana', isBot: false },
  { id: 'p2', name: 'Luis', isBot: false },
  { id: 'p3', name: 'Sofía', isBot: false }
], { mode: 'traders' });
assert.strictEqual(traders.isTraders, true);
assert.strictEqual(traders.victoryTarget, 12);
traders.phase = 'main';
traders.currentPlayerIndex = 0;
const trP1 = traders.getPlayer('p1');
trP1.fish = 5;
traders.spendFish('p1', 2);
assert.strictEqual(traders.robberHex, null, '2 Fish removes robber');
traders.spendFish('p1', 3, { resource: 'wheat' });
assert.strictEqual(trP1.resources.wheat, 1);
trP1.resources = { wood: 3, brick: 3, sheep: 3, wheat: 3, ore: 3 };
traders.completeDelivery('p1');
assert.strictEqual(trP1.deliveries, 1);
assert.strictEqual(traders.getPublicVP('p1'), 1);

// 8. Mega Catán (All-in-One) mode tests
const mega = new CatanGame([
  { id: 'p1', name: 'Ana', isBot: false },
  { id: 'p2', name: 'Luis', isBot: false },
  { id: 'p3', name: 'Sofía', isBot: false }
], { mode: 'mega' });
assert.strictEqual(mega.isMega, true);
assert.strictEqual(mega.isSeafarers, true);
assert.strictEqual(mega.isKnights, true);
assert.strictEqual(mega.isExplorers, true);
assert.strictEqual(mega.isTraders, true);
assert.strictEqual(mega.victoryTarget, 16);

console.log('✅ All 7 Game Modes (Classic, Seafarers, Knights, Blind, Explorers, Traders & Mega Catán) passed!');
