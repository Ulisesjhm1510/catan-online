'use strict';

/**
 * Authoritative Catan 3-4 Player Rules Engine
 * Implements official standard Catan board, setup snake draft, resource production,
 * trading (bank, ports, player-to-player), building, development cards, robber,
 * Longest Road (DFS), Largest Army, and 10 VP victory condition.
 */

const RESOURCES = ['wood', 'brick', 'sheep', 'wheat', 'ore'];

const BUILD_COSTS = {
  road: { wood: 1, brick: 1 },
  settlement: { wood: 1, brick: 1, sheep: 1, wheat: 1 },
  city: { wheat: 2, ore: 3 },
  devCard: { sheep: 1, wheat: 1, ore: 1 }
};

const MAX_PIECES = {
  road: 15,
  settlement: 5,
  city: 4
};

const PLAYER_COLORS = [
  { id: 'red', name: 'Rojo', hex: '#d9483b', light: '#fca5a5' },
  { id: 'blue', name: 'Azul', hex: '#2563eb', light: '#93c5fd' },
  { id: 'orange', name: 'Naranja', hex: '#ea580c', light: '#fdba74' },
  { id: 'white', name: 'Blanco', hex: '#e2e8f0', light: '#f8fafc' }
];

const HEX_COORDS = [
  // Row -2 (3 hexes)
  { q: 0, r: -2 }, { q: 1, r: -2 }, { q: 2, r: -2 },
  // Row -1 (4 hexes)
  { q: -1, r: -1 }, { q: 0, r: -1 }, { q: 1, r: -1 }, { q: 2, r: -1 },
  // Row 0 (5 hexes)
  { q: -2, r: 0 }, { q: -1, r: 0 }, { q: 0, r: 0 }, { q: 1, r: 0 }, { q: 2, r: 0 },
  // Row 1 (4 hexes)
  { q: -2, r: 1 }, { q: -1, r: 1 }, { q: 0, r: 1 }, { q: 1, r: 1 },
  // Row 2 (3 hexes)
  { q: -2, r: 2 }, { q: -1, r: 2 }, { q: 0, r: 2 }
];

const TERRAIN_POOL = [
  'wood', 'wood', 'wood', 'wood',
  'brick', 'brick', 'brick',
  'sheep', 'sheep', 'sheep', 'sheep',
  'wheat', 'wheat', 'wheat', 'wheat',
  'ore', 'ore', 'ore',
  'desert'
];

const NUMBER_TOKENS = [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12];

const PORT_TYPES = [
  '3:1', 'wood', '3:1', 'brick', '3:1', 'sheep', '3:1', 'wheat', 'ore'
];

// Pointy-top hex geometry constants (virtual coordinate space)
const HEX_SIZE = 62;
const SQRT3 = Math.sqrt(3);

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function emptyResources() {
  return { wood: 0, brick: 0, sheep: 0, wheat: 0, ore: 0 };
}

function totalResources(res) {
  return RESOURCES.reduce((sum, r) => sum + (res[r] || 0), 0);
}

function hasResources(res, cost) {
  return Object.entries(cost).every(([r, amt]) => (res[r] || 0) >= amt);
}

function deductResources(res, cost) {
  for (const [r, amt] of Object.entries(cost)) {
    res[r] -= amt;
  }
}

function hexToPixel(q, r) {
  const x = HEX_SIZE * (SQRT3 * q + (SQRT3 / 2) * r);
  const y = HEX_SIZE * ((3 / 2) * r);
  return { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 };
}

function hexCorner(cx, cy, i) {
  const angleDeg = 60 * i - 30; // pointy-top
  const angleRad = (Math.PI / 180) * angleDeg;
  return {
    x: Math.round((cx + HEX_SIZE * Math.cos(angleRad)) * 100) / 100,
    y: Math.round((cy + HEX_SIZE * Math.sin(angleRad)) * 100) / 100
  };
}

function hexDistance(a, b) {
  return (Math.abs(a.q - b.q) + Math.abs(a.q + a.r - b.q - b.r) + Math.abs(a.r - b.r)) / 2;
}

function createDevDeck() {
  const deck = [];
  for (let i = 0; i < 14; i++) deck.push('knight');
  for (let i = 0; i < 5; i++) deck.push('vp');
  for (let i = 0; i < 2; i++) deck.push('road_building');
  for (let i = 0; i < 2; i++) deck.push('year_of_plenty');
  for (let i = 0; i < 2; i++) deck.push('monopoly');
  return shuffle(deck);
}

/**
 * Generates the 19-hex board with vertices, edges, ports, and fair number placement
 * (no adjacent 6s and 8s).
 */
function generateBoard() {
  const terrains = shuffle(TERRAIN_POOL);

  // Assign numbers ensuring 6 and 8 are never adjacent
  let numbers = null;
  for (let attempt = 0; attempt < 200; attempt++) {
    const candidate = shuffle(NUMBER_TOKENS);
    const hexNums = [];
    let idx = 0;
    for (let i = 0; i < HEX_COORDS.length; i++) {
      if (terrains[i] === 'desert') {
        hexNums.push(null);
      } else {
        hexNums.push(candidate[idx++]);
      }
    }
    let valid = true;
    for (let i = 0; i < HEX_COORDS.length && valid; i++) {
      if (hexNums[i] === 6 || hexNums[i] === 8) {
        for (let j = i + 1; j < HEX_COORDS.length; j++) {
          if ((hexNums[j] === 6 || hexNums[j] === 8) && hexDistance(HEX_COORDS[i], HEX_COORDS[j]) === 1) {
            valid = false;
            break;
          }
        }
      }
    }
    if (valid) {
      numbers = hexNums;
      break;
    }
  }
  if (!numbers) {
    // Fallback
    const candidate = shuffle(NUMBER_TOKENS);
    let idx = 0;
    numbers = terrains.map((t) => (t === 'desert' ? null : candidate[idx++]));
  }

  const hexes = [];
  const vertexMap = new Map();
  const vertices = [];
  const edgeMap = new Map();
  const edges = [];

  function getOrCreateVertex(x, y) {
    const key = `${Math.round(x)},${Math.round(y)}`;
    if (vertexMap.has(key)) return vertexMap.get(key);
    const id = vertices.length;
    const v = {
      id,
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      hexes: [],
      edges: [],
      neighbors: [],
      port: null,
      building: null // { playerId, type: 'settlement' | 'city' }
    };
    vertices.push(v);
    vertexMap.set(key, id);
    return id;
  }

  function getOrCreateEdge(v1, v2) {
    const a = Math.min(v1, v2);
    const b = Math.max(v1, v2);
    const key = `${a}-${b}`;
    if (edgeMap.has(key)) return edgeMap.get(key);
    const id = edges.length;
    const e = {
      id,
      v1: a,
      v2: b,
      hexes: [],
      road: null // playerId
    };
    edges.push(e);
    edgeMap.set(key, id);
    vertices[a].edges.push(id);
    vertices[b].edges.push(id);
    if (!vertices[a].neighbors.includes(b)) vertices[a].neighbors.push(b);
    if (!vertices[b].neighbors.includes(a)) vertices[b].neighbors.push(a);
    return id;
  }

  let desertHexId = 0;
  for (let i = 0; i < HEX_COORDS.length; i++) {
    const { q, r } = HEX_COORDS[i];
    const center = hexToPixel(q, r);
    const terrain = terrains[i];
    const number = numbers[i];
    if (terrain === 'desert') desertHexId = i;

    const hexVertexIds = [];
    for (let c = 0; c < 6; c++) {
      const pt = hexCorner(center.x, center.y, c);
      const vid = getOrCreateVertex(pt.x, pt.y);
      hexVertexIds.push(vid);
      if (!vertices[vid].hexes.includes(i)) vertices[vid].hexes.push(i);
    }

    const hexEdgeIds = [];
    for (let c = 0; c < 6; c++) {
      const eid = getOrCreateEdge(hexVertexIds[c], hexVertexIds[(c + 1) % 6]);
      hexEdgeIds.push(eid);
      if (!edges[eid].hexes.includes(i)) edges[eid].hexes.push(i);
    }

    hexes.push({
      id: i,
      q,
      r,
      x: center.x,
      y: center.y,
      terrain,
      number,
      vertices: hexVertexIds,
      edges: hexEdgeIds
    });
  }

  // Find coastal edges (edges belonging to only 1 hex), ordered around the island perimeter
  const coastalEdges = edges.filter((e) => e.hexes.length === 1);
  coastalEdges.sort((e1, e2) => {
    const m1x = (vertices[e1.v1].x + vertices[e1.v2].x) / 2;
    const m1y = (vertices[e1.v1].y + vertices[e1.v2].y) / 2;
    const m2x = (vertices[e2.v1].x + vertices[e2.v2].x) / 2;
    const m2y = (vertices[e2.v1].y + vertices[e2.v2].y) / 2;
    return Math.atan2(m1y, m1x) - Math.atan2(m2y, m2x);
  });

  // Place 9 evenly spaced ports around the 30 coastal edges
  const portTypes = shuffle(PORT_TYPES);
  const portIndices = [0, 3, 7, 10, 14, 17, 20, 24, 27];
  const ports = [];
  for (let p = 0; p < 9; p++) {
    const edge = coastalEdges[portIndices[p]];
    const v1 = vertices[edge.v1];
    const v2 = vertices[edge.v2];
    const mx = (v1.x + v2.x) / 2;
    const my = (v1.y + v2.y) / 2;
    const dist = Math.hypot(mx, my) || 1;
    const px = Math.round((mx + (mx / dist) * 34) * 10) / 10;
    const py = Math.round((my + (my / dist) * 34) * 10) / 10;
    const type = portTypes[p];
    v1.port = type;
    v2.port = type;
    ports.push({
      id: p,
      type,
      v1: edge.v1,
      v2: edge.v2,
      x: px,
      y: py
    });
  }

  return { hexes, vertices, edges, ports, robberHex: desertHexId };
}

class CatanGame {
  constructor(playerSpecs) {
    if (playerSpecs.length < 3 || playerSpecs.length > 4) {
      throw new Error('Catan requiere entre 3 y 4 jugadores.');
    }

    const board = generateBoard();
    this.hexes = board.hexes;
    this.vertices = board.vertices;
    this.edges = board.edges;
    this.ports = board.ports;
    this.robberHex = board.robberHex;

    this.players = playerSpecs.map((spec, idx) => ({
      id: spec.id,
      name: spec.name,
      isBot: !!spec.isBot,
      color: PLAYER_COLORS[idx],
      resources: emptyResources(),
      devCards: [], // { id, type, boughtTurn }
      knightsPlayed: 0,
      roadsLeft: MAX_PIECES.road,
      settlementsLeft: MAX_PIECES.settlement,
      citiesLeft: MAX_PIECES.city
    }));

    this.devDeck = createDevDeck();
    this.nextDevCardId = 1;
    this.nextTradeId = 1;

    // Setup snake order: [0, 1, 2, (3), (3), 2, 1, 0]
    this.setupOrder = [];
    for (let i = 0; i < this.players.length; i++) this.setupOrder.push(i);
    for (let i = this.players.length - 1; i >= 0; i--) this.setupOrder.push(i);
    this.setupStep = 0;
    this.lastSetupSettlementVertex = null;

    this.phase = 'setup_settlement'; // setup_settlement, setup_road, roll, discard, move_robber, steal, main, road_building, finished
    this.currentPlayerIndex = this.setupOrder[0];
    this.turnNumber = 1;
    this.lastDice = null;
    this.rollSeq = 0;
    this.lastProduction = null;
    this.playedDevCardThisTurn = false;
    this.roadBuildingRemaining = 0;

    this.pendingDiscards = {}; // playerId -> count required
    this.stealCandidates = []; // playerIds

    this.activeTrade = null; // { id, fromId, toId (null=all), give, want, responses: { playerId: 'pending'|'accepted'|'declined' } }

    this.longestRoadOwner = null;
    this.longestRoadLength = 4; // Must be >= 5 to claim
    this.largestArmyOwner = null;
    this.largestArmySize = 2; // Must be >= 3 to claim

    this.winnerId = null;
    this.logs = [];
    this.addLog('¡Comienza la partida de Catán! Fase de colocación inicial.');
  }

  addLog(text, type = 'info') {
    this.logs.push({
      id: this.logs.length + 1,
      text,
      type,
      ts: Date.now()
    });
    if (this.logs.length > 80) this.logs.shift();
  }

  get currentPlayer() {
    return this.players[this.currentPlayerIndex];
  }

  getPlayer(playerId) {
    return this.players.find((p) => p.id === playerId);
  }

  getPlayerPorts(playerId) {
    const owned = new Set();
    for (const v of this.vertices) {
      if (v.building && v.building.playerId === playerId && v.port) {
        owned.add(v.port);
      }
    }
    return owned;
  }

  getBankTradeRate(playerId, resource) {
    const ports = this.getPlayerPorts(playerId);
    if (ports.has(resource)) return 2;
    if (ports.has('3:1')) return 3;
    return 4;
  }

  getPublicVP(playerId) {
    let vp = 0;
    for (const v of this.vertices) {
      if (v.building && v.building.playerId === playerId) {
        vp += v.building.type === 'city' ? 2 : 1;
      }
    }
    if (this.longestRoadOwner === playerId) vp += 2;
    if (this.largestArmyOwner === playerId) vp += 2;
    return vp;
  }

  getTotalVP(playerId) {
    const p = this.getPlayer(playerId);
    if (!p) return 0;
    const hiddenVP = p.devCards.filter((c) => c.type === 'vp').length;
    return this.getPublicVP(playerId) + hiddenVP;
  }

  checkVictory() {
    const p = this.currentPlayer;
    if (this.getTotalVP(p.id) >= 10) {
      this.winnerId = p.id;
      this.phase = 'finished';
      this.activeTrade = null;
      this.addLog(`🏆 ¡${p.name} ha alcanzado ${this.getTotalVP(p.id)} puntos de victoria y gana la partida!`, 'victory');
      return true;
    }
    return false;
  }

  // --- Valid placement queries ---

  canPlaceSetupSettlement(vertexId) {
    const v = this.vertices[vertexId];
    if (!v || v.building) return false;
    return v.neighbors.every((nid) => !this.vertices[nid].building);
  }

  canPlaceSetupRoad(edgeId) {
    const e = this.edges[edgeId];
    if (!e || e.road !== null) return false;
    return e.v1 === this.lastSetupSettlementVertex || e.v2 === this.lastSetupSettlementVertex;
  }

  canPlaceRoad(playerId, edgeId) {
    const e = this.edges[edgeId];
    if (!e || e.road !== null) return false;
    const p = this.getPlayer(playerId);
    if (!p || p.roadsLeft <= 0) return false;

    for (const vid of [e.v1, e.v2]) {
      const v = this.vertices[vid];
      if (v.building) {
        if (v.building.playerId === playerId) return true;
        // Opponent building blocks road continuation through this vertex
        continue;
      }
      if (v.edges.some((eid) => eid !== edgeId && this.edges[eid].road === playerId)) {
        return true;
      }
    }
    return false;
  }

  canPlaceSettlement(playerId, vertexId) {
    const v = this.vertices[vertexId];
    if (!v || v.building) return false;
    const p = this.getPlayer(playerId);
    if (!p || p.settlementsLeft <= 0) return false;
    // Distance rule
    if (v.neighbors.some((nid) => this.vertices[nid].building)) return false;
    // Must connect to own road
    return v.edges.some((eid) => this.edges[eid].road === playerId);
  }

  canPlaceCity(playerId, vertexId) {
    const v = this.vertices[vertexId];
    if (!v || !v.building) return false;
    const p = this.getPlayer(playerId);
    if (!p || p.citiesLeft <= 0) return false;
    return v.building.playerId === playerId && v.building.type === 'settlement';
  }

  getValidSetupSettlements() {
    return this.vertices.filter((v) => this.canPlaceSetupSettlement(v.id)).map((v) => v.id);
  }

  getValidSetupRoads() {
    return this.edges.filter((e) => this.canPlaceSetupRoad(e.id)).map((e) => e.id);
  }

  getValidRoads(playerId) {
    return this.edges.filter((e) => this.canPlaceRoad(playerId, e.id)).map((e) => e.id);
  }

  getValidSettlements(playerId) {
    return this.vertices.filter((v) => this.canPlaceSettlement(playerId, v.id)).map((v) => v.id);
  }

  getValidCities(playerId) {
    return this.vertices.filter((v) => this.canPlaceCity(playerId, v.id)).map((v) => v.id);
  }

  // --- Longest Road DFS ---

  computeLongestRoadForPlayer(playerId) {
    const playerEdges = this.edges.filter((e) => e.road === playerId);
    if (playerEdges.length === 0) return 0;

    // Build adjacency list per vertex for this player's roads
    const adj = new Map();
    for (const e of playerEdges) {
      if (!adj.has(e.v1)) adj.set(e.v1, []);
      if (!adj.has(e.v2)) adj.set(e.v2, []);
      adj.get(e.v1).push({ edgeId: e.id, next: e.v2 });
      adj.get(e.v2).push({ edgeId: e.id, next: e.v1 });
    }

    let maxLen = 0;
    const visited = new Set();

    const dfs = (vertexId, length) => {
      if (length > maxLen) maxLen = length;
      const neighbors = adj.get(vertexId) || [];
      for (const { edgeId, next } of neighbors) {
        if (visited.has(edgeId)) continue;
        // Opponent building at vertexId blocks passing through (unless starting here)
        const b = this.vertices[vertexId].building;
        if (length > 0 && b && b.playerId !== playerId) continue;

        visited.add(edgeId);
        dfs(next, length + 1);
        visited.delete(edgeId);
      }
    };

    for (const startVertex of adj.keys()) {
      dfs(startVertex, 0);
    }
    return maxLen;
  }

  updateLongestRoad() {
    const lengths = this.players.map((p) => ({
      id: p.id,
      len: this.computeLongestRoadForPlayer(p.id)
    }));

    const maxLen = Math.max(...lengths.map((l) => l.len));
    if (maxLen < 5) {
      if (this.longestRoadOwner !== null) {
        this.longestRoadOwner = null;
        this.longestRoadLength = 4;
      }
      return;
    }

    // Current owner keeps it if still tied for highest and >= 5
    const currentOwnerEntry = lengths.find((l) => l.id === this.longestRoadOwner);
    if (currentOwnerEntry && currentOwnerEntry.len >= 5 && currentOwnerEntry.len === maxLen) {
      this.longestRoadLength = maxLen;
      return;
    }

    const leaders = lengths.filter((l) => l.len === maxLen);
    if (leaders.length === 1) {
      const newOwner = leaders[0].id;
      if (newOwner !== this.longestRoadOwner) {
        this.longestRoadOwner = newOwner;
        this.longestRoadLength = maxLen;
        const p = this.getPlayer(newOwner);
        this.addLog(`🛣️ ¡${p.name} obtiene el Camino Más Largo (${maxLen} caminos, +2 PV)!`, 'bonus');
      } else {
        this.longestRoadLength = maxLen;
      }
    } else if (this.longestRoadOwner && (!currentOwnerEntry || currentOwnerEntry.len < 5)) {
      // Broken road caused a tie with no single leader
      this.longestRoadOwner = null;
      this.longestRoadLength = 4;
    }
  }

  updateLargestArmy(playerId) {
    const p = this.getPlayer(playerId);
    if (p.knightsPlayed >= 3 && p.knightsPlayed > this.largestArmySize) {
      this.largestArmySize = p.knightsPlayed;
      if (this.largestArmyOwner !== playerId) {
        this.largestArmyOwner = playerId;
        this.addLog(`⚔️ ¡${p.name} obtiene el Ejército Más Grande (${p.knightsPlayed} caballeros, +2 PV)!`, 'bonus');
      }
    }
  }

  // --- Player Actions ---

  assertTurn(playerId) {
    if (this.phase === 'finished') throw new Error('La partida ya ha terminado.');
    if (this.currentPlayer.id !== playerId) throw new Error('No es tu turno.');
  }

  placeSetupSettlement(playerId, vertexId) {
    this.assertTurn(playerId);
    if (this.phase !== 'setup_settlement') throw new Error('Ahora no toca colocar un poblado inicial.');
    if (!this.canPlaceSetupSettlement(vertexId)) throw new Error('Posición inválida para poblado.');

    const p = this.currentPlayer;
    this.vertices[vertexId].building = { playerId, type: 'settlement' };
    p.settlementsLeft--;
    this.lastSetupSettlementVertex = vertexId;

    // Second setup round grants starting resources
    if (this.setupStep >= this.players.length) {
      const gained = [];
      for (const hid of this.vertices[vertexId].hexes) {
        const h = this.hexes[hid];
        if (h.terrain !== 'desert') {
          p.resources[h.terrain]++;
          gained.push(h.terrain);
        }
      }
      this.addLog(`${p.name} colocó su segundo poblado y recibió recursos iniciales.`, 'build');
    } else {
      this.addLog(`${p.name} colocó su primer poblado.`, 'build');
    }

    this.phase = 'setup_road';
  }

  placeSetupRoad(playerId, edgeId) {
    this.assertTurn(playerId);
    if (this.phase !== 'setup_road') throw new Error('Ahora no toca colocar un camino inicial.');
    if (!this.canPlaceSetupRoad(edgeId)) throw new Error('El camino debe conectarse al poblado recién colocado.');

    const p = this.currentPlayer;
    this.edges[edgeId].road = playerId;
    p.roadsLeft--;
    this.addLog(`${p.name} colocó su camino inicial.`, 'build');

    this.setupStep++;
    this.lastSetupSettlementVertex = null;

    if (this.setupStep >= this.setupOrder.length) {
      this.currentPlayerIndex = 0;
      this.phase = 'roll';
      this.addLog(`🎲 ¡Fase inicial completada! Turno de ${this.currentPlayer.name} para tirar los dados.`, 'turn');
    } else {
      this.currentPlayerIndex = this.setupOrder[this.setupStep];
      this.phase = 'setup_settlement';
    }
  }

  rollDice(playerId) {
    this.assertTurn(playerId);
    if (this.phase !== 'roll') throw new Error('No puedes tirar los dados en esta fase.');

    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    const total = d1 + d2;
    this.rollSeq++;
    this.lastDice = { d1, d2, total };
    this.addLog(`🎲 ${this.currentPlayer.name} tiró ${d1} + ${d2} = ${total}.`, 'dice');

    if (total === 7) {
      this.lastProduction = {
        rollId: this.rollSeq,
        dice: this.lastDice,
        rollerName: this.currentPlayer.name,
        hexIds: [],
        events: []
      };
      this.pendingDiscards = {};
      for (const p of this.players) {
        const count = totalResources(p.resources);
        if (count > 7) {
          this.pendingDiscards[p.id] = Math.floor(count / 2);
        }
      }
      if (Object.keys(this.pendingDiscards).length > 0) {
        this.phase = 'discard';
        this.addLog('¡Salió 7! Los jugadores con más de 7 cartas deben descartar la mitad.', 'robber');
      } else {
        this.phase = 'move_robber';
        this.addLog(`¡Salió 7! ${this.currentPlayer.name} debe mover al ladrón.`, 'robber');
      }
      return this.lastDice;
    }

    // Distribute resources and record events for animations
    const gainsByPlayer = {};
    const producingHexIds = [];
    const productionEvents = [];
    for (const hex of this.hexes) {
      if (hex.number !== total || hex.id === this.robberHex) continue;
      producingHexIds.push(hex.id);
      for (const vid of hex.vertices) {
        const b = this.vertices[vid].building;
        if (!b) continue;
        const amount = b.type === 'city' ? 2 : 1;
        const owner = this.getPlayer(b.playerId);
        owner.resources[hex.terrain] += amount;
        if (!gainsByPlayer[owner.id]) gainsByPlayer[owner.id] = {};
        gainsByPlayer[owner.id][hex.terrain] = (gainsByPlayer[owner.id][hex.terrain] || 0) + amount;
        productionEvents.push({
          hexId: hex.id,
          vertexId: vid,
          playerId: owner.id,
          playerName: owner.name,
          playerColor: owner.color.hex,
          resource: hex.terrain,
          amount
        });
      }
    }

    this.lastProduction = {
      rollId: this.rollSeq,
      dice: this.lastDice,
      rollerName: this.currentPlayer.name,
      hexIds: producingHexIds,
      events: productionEvents
    };

    const summary = Object.entries(gainsByPlayer).map(([pid, resMap]) => {
      const p = this.getPlayer(pid);
      const parts = Object.entries(resMap).map(([r, n]) => `+${n} ${resourceNameEs(r)}`);
      return `${p.name} (${parts.join(', ')})`;
    });
    if (summary.length > 0) {
      this.addLog(`Recursos producidos: ${summary.join(' · ')}`, 'resource');
    } else {
      this.addLog('Nadie produjo recursos en esta tirada.', 'info');
    }

    this.phase = 'main';
    return this.lastDice;
  }

  discardResources(playerId, cards) {
    if (this.phase !== 'discard') throw new Error('No estamos en fase de descarte.');
    const required = this.pendingDiscards[playerId];
    if (!required) throw new Error('No necesitas descartar cartas.');

    const p = this.getPlayer(playerId);
    let sum = 0;
    for (const r of RESOURCES) {
      const amt = Math.floor(Number(cards[r] || 0));
      if (amt < 0 || amt > p.resources[r]) throw new Error('Cantidad de descarte inválida.');
      sum += amt;
    }
    if (sum !== required) throw new Error(`Debes descartar exactamente ${required} cartas.`);

    for (const r of RESOURCES) {
      const amt = Math.floor(Number(cards[r] || 0));
      p.resources[r] -= amt;
    }
    delete this.pendingDiscards[playerId];
    this.addLog(`${p.name} descartó ${required} cartas.`, 'robber');

    if (Object.keys(this.pendingDiscards).length === 0) {
      this.phase = 'move_robber';
      this.addLog(`${this.currentPlayer.name} debe mover al ladrón.`, 'robber');
    }
  }

  moveRobber(playerId, hexId) {
    this.assertTurn(playerId);
    if (this.phase !== 'move_robber') throw new Error('No puedes mover al ladrón ahora.');
    const hex = this.hexes[hexId];
    if (!hex) throw new Error('Hexágono inválido.');
    if (hexId === this.robberHex) throw new Error('Debes mover al ladrón a un hexágono distinto.');

    this.robberHex = hexId;
    this.addLog(`🏴‍☠️ ${this.currentPlayer.name} movió al ladrón.`, 'robber');

    // Find opponent victims on this hex who have >= 1 card
    const victims = new Set();
    for (const vid of hex.vertices) {
      const b = this.vertices[vid].building;
      if (b && b.playerId !== playerId) {
        const opp = this.getPlayer(b.playerId);
        if (totalResources(opp.resources) > 0) {
          victims.add(opp.id);
        }
      }
    }

    const list = [...victims];
    if (list.length === 0) {
      this.phase = this.lastDice ? 'main' : 'roll';
    } else if (list.length === 1) {
      this.performSteal(playerId, list[0]);
    } else {
      this.stealCandidates = list;
      this.phase = 'steal';
    }
  }

  stealFrom(playerId, targetId) {
    this.assertTurn(playerId);
    if (this.phase !== 'steal') throw new Error('No es momento de robar.');
    if (!this.stealCandidates.includes(targetId)) throw new Error('Jugador objetivo inválido.');
    this.performSteal(playerId, targetId);
  }

  performSteal(thiefId, victimId) {
    const thief = this.getPlayer(thiefId);
    const victim = this.getPlayer(victimId);
    const pool = [];
    for (const r of RESOURCES) {
      for (let i = 0; i < victim.resources[r]; i++) pool.push(r);
    }
    if (pool.length > 0) {
      const stolen = pool[Math.floor(Math.random() * pool.length)];
      victim.resources[stolen]--;
      thief.resources[stolen]++;
      this.addLog(`🏴‍☠️ ${thief.name} robó 1 carta al azar de ${victim.name}.`, 'robber');
    }
    this.stealCandidates = [];
    this.phase = this.lastDice ? 'main' : 'roll';
  }

  buildRoad(playerId, edgeId) {
    this.assertTurn(playerId);
    if (this.phase === 'road_building') {
      if (!this.canPlaceRoad(playerId, edgeId)) throw new Error('No puedes construir un camino ahí.');
      const p = this.currentPlayer;
      this.edges[edgeId].road = playerId;
      p.roadsLeft--;
      this.roadBuildingRemaining--;
      this.addLog(`🛣️ ${p.name} construyó un camino gratis.`, 'build');
      this.updateLongestRoad();
      if (this.checkVictory()) return;
      if (this.roadBuildingRemaining <= 0 || this.getValidRoads(playerId).length === 0) {
        this.roadBuildingRemaining = 0;
        this.phase = this.lastDice ? 'main' : 'roll';
      }
      return;
    }

    if (this.phase !== 'main') throw new Error('Solo puedes construir durante tu fase principal.');
    const p = this.currentPlayer;
    if (!hasResources(p.resources, BUILD_COSTS.road)) throw new Error('Recursos insuficientes para camino.');
    if (!this.canPlaceRoad(playerId, edgeId)) throw new Error('Posición inválida para camino.');

    deductResources(p.resources, BUILD_COSTS.road);
    this.edges[edgeId].road = playerId;
    p.roadsLeft--;
    this.addLog(`🛣️ ${p.name} construyó un camino.`, 'build');
    this.updateLongestRoad();
    this.checkVictory();
  }

  buildSettlement(playerId, vertexId) {
    this.assertTurn(playerId);
    if (this.phase !== 'main') throw new Error('Solo puedes construir durante tu fase principal.');
    const p = this.currentPlayer;
    if (!hasResources(p.resources, BUILD_COSTS.settlement)) throw new Error('Recursos insuficientes para poblado.');
    if (!this.canPlaceSettlement(playerId, vertexId)) throw new Error('Posición inválida para poblado.');

    deductResources(p.resources, BUILD_COSTS.settlement);
    this.vertices[vertexId].building = { playerId, type: 'settlement' };
    p.settlementsLeft--;
    this.addLog(`🏠 ${p.name} construyó un poblado.`, 'build');
    // Settlement might split an opponent's longest road!
    this.updateLongestRoad();
    this.checkVictory();
  }

  buildCity(playerId, vertexId) {
    this.assertTurn(playerId);
    if (this.phase !== 'main') throw new Error('Solo puedes construir durante tu fase principal.');
    const p = this.currentPlayer;
    if (!hasResources(p.resources, BUILD_COSTS.city)) throw new Error('Recursos insuficientes para ciudad.');
    if (!this.canPlaceCity(playerId, vertexId)) throw new Error('Debes mejorar uno de tus poblados.');

    deductResources(p.resources, BUILD_COSTS.city);
    this.vertices[vertexId].building = { playerId, type: 'city' };
    p.citiesLeft--;
    p.settlementsLeft++;
    this.addLog(`🏰 ${p.name} mejoró un poblado a ciudad.`, 'build');
    this.checkVictory();
  }

  buyDevCard(playerId) {
    this.assertTurn(playerId);
    if (this.phase !== 'main') throw new Error('Solo puedes comprar cartas en tu fase principal.');
    const p = this.currentPlayer;
    if (this.devDeck.length === 0) throw new Error('No quedan cartas de desarrollo en el mazo.');
    if (!hasResources(p.resources, BUILD_COSTS.devCard)) throw new Error('Recursos insuficientes para carta de desarrollo.');

    deductResources(p.resources, BUILD_COSTS.devCard);
    const type = this.devDeck.pop();
    const card = { id: this.nextDevCardId++, type, boughtTurn: this.turnNumber };
    p.devCards.push(card);
    this.addLog(`🃏 ${p.name} compró una carta de desarrollo.`, 'build');
    this.checkVictory();
    return card;
  }

  playDevCard(playerId, cardId, payload = {}) {
    this.assertTurn(playerId);
    if (this.phase !== 'main' && this.phase !== 'roll') {
      throw new Error('No puedes jugar cartas de desarrollo en esta fase.');
    }
    if (this.playedDevCardThisTurn) {
      throw new Error('Solo puedes jugar una carta de desarrollo por turno.');
    }

    const p = this.currentPlayer;
    const idx = p.devCards.findIndex((c) => c.id === cardId);
    if (idx === -1) throw new Error('No tienes esa carta de desarrollo.');
    const card = p.devCards[idx];

    if (card.type === 'vp') throw new Error('Las cartas de Punto de Victoria se contabilizan automáticamente.');
    if (card.boughtTurn === this.turnNumber) {
      throw new Error('No puedes jugar una carta comprada en este mismo turno.');
    }
    if (this.phase === 'roll' && card.type !== 'knight') {
      throw new Error('Antes de tirar los dados solo puedes jugar un Caballero.');
    }

    p.devCards.splice(idx, 1);
    this.playedDevCardThisTurn = true;

    if (card.type === 'knight') {
      p.knightsPlayed++;
      this.addLog(`⚔️ ${p.name} jugó un Caballero.`, 'dev');
      this.updateLargestArmy(playerId);
      if (this.checkVictory()) return;
      this.phase = 'move_robber';
      return;
    }

    if (card.type === 'road_building') {
      const canBuild = Math.min(2, p.roadsLeft);
      if (canBuild > 0 && this.getValidRoads(playerId).length > 0) {
        this.roadBuildingRemaining = canBuild;
        this.phase = 'road_building';
        this.addLog(`🛣️ ${p.name} jugó Construcción de Caminos (${canBuild} caminos gratis).`, 'dev');
      } else {
        this.addLog(`🛣️ ${p.name} jugó Construcción de Caminos pero no tiene espacios válidos.`, 'dev');
      }
      return;
    }

    if (card.type === 'year_of_plenty') {
      const { res1, res2 } = payload;
      if (!RESOURCES.includes(res1) || !RESOURCES.includes(res2)) {
        // Restore card on invalid payload
        p.devCards.push(card);
        this.playedDevCardThisTurn = false;
        throw new Error('Selecciona 2 recursos válidos para Año de la Abundancia.');
      }
      p.resources[res1]++;
      p.resources[res2]++;
      this.addLog(`🌾 ${p.name} jugó Año de la Abundancia (+1 ${resourceNameEs(res1)}, +1 ${resourceNameEs(res2)}).`, 'dev');
      return;
    }

    if (card.type === 'monopoly') {
      const { resource } = payload;
      if (!RESOURCES.includes(resource)) {
        p.devCards.push(card);
        this.playedDevCardThisTurn = false;
        throw new Error('Selecciona un recurso válido para Monopolio.');
      }
      let stolenTotal = 0;
      for (const other of this.players) {
        if (other.id === playerId) continue;
        const amt = other.resources[resource];
        if (amt > 0) {
          other.resources[resource] = 0;
          p.resources[resource] += amt;
          stolenTotal += amt;
        }
      }
      this.addLog(`💰 ${p.name} jugó Monopolio de ${resourceNameEs(resource)} y recolectó ${stolenTotal} cartas.`, 'dev');
    }
  }

  bankTrade(playerId, giveResource, receiveResource) {
    this.assertTurn(playerId);
    if (this.phase !== 'main') throw new Error('Solo puedes comerciar en tu fase principal.');
    if (!RESOURCES.includes(giveResource) || !RESOURCES.includes(receiveResource) || giveResource === receiveResource) {
      throw new Error('Recursos inválidos para comercio bancario.');
    }

    const p = this.currentPlayer;
    const rate = this.getBankTradeRate(playerId, giveResource);
    if (p.resources[giveResource] < rate) {
      throw new Error(`Necesitas ${rate} de ${resourceNameEs(giveResource)} para comerciar.`);
    }

    p.resources[giveResource] -= rate;
    p.resources[receiveResource] += 1;
    this.addLog(`⚓ ${p.name} cambió ${rate} ${resourceNameEs(giveResource)} por 1 ${resourceNameEs(receiveResource)} con la banca.`, 'trade');
  }

  proposeTrade(playerId, give, want) {
    this.assertTurn(playerId);
    if (this.phase !== 'main') throw new Error('Solo puedes ofrecer tratos en tu fase principal.');

    const p = this.currentPlayer;
    const cleanGive = emptyResources();
    const cleanWant = emptyResources();
    let giveTotal = 0;
    let wantTotal = 0;

    for (const r of RESOURCES) {
      const g = Math.max(0, Math.floor(Number(give[r] || 0)));
      const w = Math.max(0, Math.floor(Number(want[r] || 0)));
      if (g > p.resources[r]) throw new Error('No tienes suficientes recursos para esa oferta.');
      cleanGive[r] = g;
      cleanWant[r] = w;
      giveTotal += g;
      wantTotal += w;
    }

    if (giveTotal === 0 || wantTotal === 0) {
      throw new Error('Debes ofrecer y pedir al menos 1 recurso.');
    }

    const responses = {};
    for (const other of this.players) {
      if (other.id !== playerId) responses[other.id] = 'pending';
    }

    this.activeTrade = {
      id: this.nextTradeId++,
      fromId: playerId,
      give: cleanGive,
      want: cleanWant,
      responses
    };

    const gStr = formatResList(cleanGive);
    const wStr = formatResList(cleanWant);
    this.addLog(`🤝 ${p.name} ofrece ${gStr} a cambio de ${wStr}.`, 'trade');
  }

  respondTrade(playerId, tradeId, accept) {
    if (!this.activeTrade || this.activeTrade.id !== tradeId) {
      throw new Error('No hay oferta de intercambio activa.');
    }
    if (this.activeTrade.fromId === playerId) {
      throw new Error('No puedes responder a tu propia oferta.');
    }

    const responder = this.getPlayer(playerId);
    const proposer = this.getPlayer(this.activeTrade.fromId);
    if (!responder || !proposer) throw new Error('Jugador no encontrado.');

    if (!accept) {
      this.activeTrade.responses[playerId] = 'declined';
      const allDeclined = Object.values(this.activeTrade.responses).every((v) => v === 'declined');
      if (allDeclined) {
        this.addLog(`La oferta de ${proposer.name} fue rechazada por todos.`, 'trade');
        this.activeTrade = null;
      }
      return;
    }

    if (!hasResources(responder.resources, this.activeTrade.want)) {
      throw new Error('No tienes suficientes recursos para aceptar esta oferta.');
    }
    if (!hasResources(proposer.resources, this.activeTrade.give)) {
      this.activeTrade = null;
      throw new Error('El ofertante ya no tiene esos recursos.');
    }

    // Execute trade
    for (const r of RESOURCES) {
      proposer.resources[r] -= this.activeTrade.give[r];
      responder.resources[r] += this.activeTrade.give[r];
      responder.resources[r] -= this.activeTrade.want[r];
      proposer.resources[r] += this.activeTrade.want[r];
    }

    this.addLog(`🤝 ¡Trato cerrado entre ${proposer.name} y ${responder.name}!`, 'trade');
    this.activeTrade = null;
  }

  cancelTrade(playerId) {
    if (this.activeTrade && this.activeTrade.fromId === playerId) {
      this.activeTrade = null;
    }
  }

  endTurn(playerId) {
    this.assertTurn(playerId);
    if (this.phase !== 'main') throw new Error('Debes completar la fase actual antes de terminar el turno.');

    this.activeTrade = null;
    this.lastDice = null;
    this.playedDevCardThisTurn = false;
    this.turnNumber++;
    this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
    this.phase = 'roll';
    this.addLog(`➡️ Turno de ${this.currentPlayer.name}.`, 'turn');
  }

  /**
   * Returns a personalized view of the game state for a specific player
   * (hiding opponents' private resources and unplayed development cards).
   */
  getStateFor(viewerId) {
    const isFinished = this.phase === 'finished';
    const isMyTurn = this.currentPlayer.id === viewerId;

    const validActions = {
      setupSettlements: isMyTurn && this.phase === 'setup_settlement' ? this.getValidSetupSettlements() : [],
      setupRoads: isMyTurn && this.phase === 'setup_road' ? this.getValidSetupRoads() : [],
      roads: isMyTurn && (this.phase === 'main' || this.phase === 'road_building') ? this.getValidRoads(viewerId) : [],
      settlements: isMyTurn && this.phase === 'main' ? this.getValidSettlements(viewerId) : [],
      cities: isMyTurn && this.phase === 'main' ? this.getValidCities(viewerId) : []
    };

    return {
      hexes: this.hexes,
      vertices: this.vertices,
      edges: this.edges,
      ports: this.ports,
      robberHex: this.robberHex,
      phase: this.phase,
      turnNumber: this.turnNumber,
      currentPlayerId: this.currentPlayer.id,
      lastDice: this.lastDice,
      lastProduction: this.lastProduction,
      devDeckCount: this.devDeck.length,
      playedDevCardThisTurn: this.playedDevCardThisTurn,
      roadBuildingRemaining: this.roadBuildingRemaining,
      pendingDiscards: this.pendingDiscards,
      stealCandidates: isMyTurn && this.phase === 'steal' ? this.stealCandidates : [],
      activeTrade: this.activeTrade,
      longestRoadOwner: this.longestRoadOwner,
      longestRoadLength: this.longestRoadLength,
      largestArmyOwner: this.largestArmyOwner,
      largestArmySize: this.largestArmySize,
      winnerId: this.winnerId,
      logs: this.logs.slice(-30),
      validActions,
      bankRates: RESOURCES.reduce((acc, r) => {
        acc[r] = this.getBankTradeRate(viewerId, r);
        return acc;
      }, {}),
      players: this.players.map((p) => {
        const isSelf = p.id === viewerId;
        return {
          id: p.id,
          name: p.name,
          isBot: p.isBot,
          color: p.color,
          resourceCount: totalResources(p.resources),
          resources: isSelf || isFinished ? p.resources : null,
          devCardCount: p.devCards.length,
          devCards: isSelf || isFinished ? p.devCards : null,
          knightsPlayed: p.knightsPlayed,
          roadsLeft: p.roadsLeft,
          settlementsLeft: p.settlementsLeft,
          citiesLeft: p.citiesLeft,
          publicVP: this.getPublicVP(p.id),
          totalVP: isSelf || isFinished ? this.getTotalVP(p.id) : null
        };
      })
    };
  }
}

function resourceNameEs(r) {
  const map = {
    wood: 'Madera',
    brick: 'Ladrillo',
    sheep: 'Oveja',
    wheat: 'Trigo',
    ore: 'Piedra'
  };
  return map[r] || r;
}

function formatResList(res) {
  return RESOURCES
    .filter((r) => res[r] > 0)
    .map((r) => `${res[r]} ${resourceNameEs(r)}`)
    .join(', ');
}

module.exports = {
  CatanGame,
  RESOURCES,
  BUILD_COSTS,
  PLAYER_COLORS,
  totalResources,
  hasResources,
  resourceNameEs
};
