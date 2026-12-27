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
  // Pick a coastal vertex on main island when possible so ships can be built
  const coastalV = validV.find((vid) => seafarers.vertices[vid].edges.some((eid) => seafarers.edges[eid].isSeaEdge));
  seafarers.placeSetupSettlement(pid, coastalV !== undefined ? coastalV : validV[0]);
  const validE = seafarers.getValidSetupRoads();
  seafarers.placeSetupRoad(pid, validE[0]);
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

console.log('✅ All Classic & Seafarers Catan engine assertions passed!');
