'use strict';

const assert = require('assert');
const { CatanGame, RESOURCES, totalResources } = require('./catan-engine');

// 1. Board geometry & fair number placement
const game = new CatanGame([
  { id: 'p1', name: 'Ana', isBot: false },
  { id: 'p2', name: 'Luis', isBot: false },
  { id: 'p3', name: 'Sofía', isBot: false },
  { id: 'p4', name: 'Marco', isBot: false }
]);

assert.strictEqual(game.hexes.length, 19, 'Board must have 19 hexes');
assert.strictEqual(game.vertices.length, 54, 'Board must have 54 vertices');
assert.strictEqual(game.edges.length, 72, 'Board must have 72 edges');
assert.strictEqual(game.ports.length, 9, 'Board must have 9 ports');
assert.strictEqual(game.hexes.filter((h) => h.terrain === 'desert').length, 1, 'Exactly 1 desert');
assert.strictEqual(game.devDeck.length, 25, 'Dev deck has 25 cards');

// Verify no adjacent 6 and 8
for (let i = 0; i < game.hexes.length; i++) {
  const a = game.hexes[i];
  if (a.number !== 6 && a.number !== 8) continue;
  for (let j = i + 1; j < game.hexes.length; j++) {
    const b = game.hexes[j];
    if (b.number !== 6 && b.number !== 8) continue;
    const dist = (Math.abs(a.q - b.q) + Math.abs(a.q + a.r - b.q - b.r) + Math.abs(a.r - b.r)) / 2;
    assert.notStrictEqual(dist, 1, '6 and 8 must not be adjacent');
  }
}

// 2. Setup snake draft (8 placements for 4 players)
const expectedOrder = ['p1', 'p2', 'p3', 'p4', 'p4', 'p3', 'p2', 'p1'];
for (let step = 0; step < expectedOrder.length; step++) {
  assert.strictEqual(game.currentPlayer.id, expectedOrder[step], `Setup step ${step} player mismatch`);
  assert.strictEqual(game.phase, 'setup_settlement');
  const validV = game.getValidSetupSettlements();
  assert(validV.length > 0);
  game.placeSetupSettlement(expectedOrder[step], validV[0]);

  assert.strictEqual(game.phase, 'setup_road');
  const validE = game.getValidSetupRoads();
  assert(validE.length >= 2);
  game.placeSetupRoad(expectedOrder[step], validE[0]);
}

assert.strictEqual(game.phase, 'roll', 'After setup, phase must be roll');
assert.strictEqual(game.currentPlayer.id, 'p1');
for (const p of game.players) {
  assert.strictEqual(game.getPublicVP(p.id), 2, 'Each player starts with 2 VP');
}

// 3. Test Roll, Build, Bank Trade, P2P Trade, Dev Card, Longest Road
game.phase = 'main';
game.lastDice = { d1: 3, d2: 5, total: 8 };
const p1 = game.getPlayer('p1');
const p2 = game.getPlayer('p2');
p1.resources = { wood: 5, brick: 5, sheep: 3, wheat: 4, ore: 5 };
p2.resources = { wood: 1, brick: 1, sheep: 2, wheat: 1, ore: 0 };

// Bank trade
const beforeWood = p1.resources.wood;
game.bankTrade('p1', 'wood', 'wheat');
assert(p1.resources.wood < beforeWood, 'Bank trade deducted wood');

// P2P trade
game.proposeTrade('p1', { ore: 1 }, { sheep: 1 });
assert(game.activeTrade !== null);
game.respondTrade('p2', game.activeTrade.id, true);
assert.strictEqual(game.activeTrade, null, 'Trade cleared after acceptance');

// Build city
const validCities = game.getValidCities('p1');
assert(validCities.length === 2);
game.buildCity('p1', validCities[0]);
assert.strictEqual(game.getPublicVP('p1'), 3, 'City upgrade adds +1 VP');

// Buy dev card
const card = game.buyDevCard('p1');
assert(card && p1.devCards.length === 1);

// End turn
game.endTurn('p1');
assert.strictEqual(game.currentPlayer.id, 'p2');
assert.strictEqual(game.phase, 'roll');

// 4. Verify state sanitization hides opponents' private resources
const stateForP2 = game.getStateFor('p2');
const p1View = stateForP2.players.find((p) => p.id === 'p1');
const p2View = stateForP2.players.find((p) => p.id === 'p2');
assert.strictEqual(p1View.resources, null, 'Opponents resources must be hidden');
assert.notStrictEqual(p2View.resources, null, 'Own resources must be visible');

console.log('✅ All Catan engine assertions passed!');
