'use strict';

/**
 * Authoritative Catan 3-4 Player Rules Engine
 * Supports:
 *  - Classic Catan (19 hexes, 10 VP default)
 *  - Alta Mar Expansion (Archipelago of islands + sea hexes, Ships, Gold Rivers, Pirate, Island Discovery +1 VP, 12 VP default)
 *  - Customizable match settings (victoryPoints, friendlyRobber, timers, botSpeed)
 */

const RESOURCES = ['wood', 'brick', 'sheep', 'wheat', 'ore'];

const BUILD_COSTS = {
  road: { wood: 1, brick: 1 },
  ship: { wood: 1, sheep: 1 },
  settlement: { wood: 1, brick: 1, sheep: 1, wheat: 1 },
  city: { wheat: 2, ore: 3 },
  devCard: { sheep: 1, wheat: 1, ore: 1 },
  knight: { sheep: 1, ore: 1 },
  activateKnight: { wheat: 1 }
};

const MAX_PIECES = {
  road: 15,
  ship: 15,
  settlement: 5,
  city: 4,
  knight: 6
};

const COMMODITY_FOR_TERRAIN = {
  wood: 'paper',   // Ciencia
  sheep: 'cloth',  // Comercio
  ore: 'coin'      // Política
};

const PLAYER_COLORS = [
  { id: 'red', name: 'Rojo', hex: '#e11d48', light: '#fda4af' },
  { id: 'blue', name: 'Azul', hex: '#3b82f6', light: '#93c5fd' },
  { id: 'orange', name: 'Naranja', hex: '#f59e0b', light: '#fde68a' },
  { id: 'emerald', name: 'Verde', hex: '#10b981', light: '#6ee7b7' },
  { id: 'purple', name: 'Morado', hex: '#a855f7', light: '#d8b4fe' },
  { id: 'white', name: 'Blanco', hex: '#f1f5f9', light: '#ffffff' }
];

// Classic 19-hex island (radius 2)
const CLASSIC_HEX_COORDS = [
  { q: 0, r: -2 }, { q: 1, r: -2 }, { q: 2, r: -2 },
  { q: -1, r: -1 }, { q: 0, r: -1 }, { q: 1, r: -1 }, { q: 2, r: -1 },
  { q: -2, r: 0 }, { q: -1, r: 0 }, { q: 0, r: 0 }, { q: 1, r: 0 }, { q: 2, r: 0 },
  { q: -2, r: 1 }, { q: -1, r: 1 }, { q: 0, r: 1 }, { q: 1, r: 1 },
  { q: -2, r: 2 }, { q: -1, r: 2 }, { q: 0, r: 2 }
];

// Helper to convert offset (odd-r) column/row into axial (q, r) for a faithful rectangular Alta Mar board
function oddR(col, r, kind, group = null) {
  return { q: col - Math.floor(r / 2), r, kind, group };
}

// Authentic Catan: Alta Mar ("Heading for New Shores") wide 37-hex rectangular board (7-8-7-8-7):
// West: 14-hex Main Island | Center: Wide Sea Channel | East: 4 distinct Outer Islands with 3 Gold Rivers
const SEAFARERS_LAYOUT = [
  // Row -2 (7 hexes: col -3..3)
  oddR(-3, -2, 'main', 0),
  oddR(-2, -2, 'main', 0),
  oddR(-1, -2, 'main', 0),
  oddR(0, -2, 'sea'),
  oddR(1, -2, 'island', 1),
  oddR(2, -2, 'gold', 1),
  oddR(3, -2, 'sea'),

  // Row -1 (8 hexes: col -4..3)
  oddR(-4, -1, 'main', 0),
  oddR(-3, -1, 'main', 0),
  oddR(-2, -1, 'main', 0),
  oddR(-1, -1, 'main', 0),
  oddR(0, -1, 'sea'),
  oddR(1, -1, 'sea'),
  oddR(2, -1, 'sea'),
  oddR(3, -1, 'island', 2),

  // Row 0 (7 hexes: col -3..3)
  oddR(-3, 0, 'main', 0),
  oddR(-2, 0, 'main', 0),
  oddR(-1, 0, 'main', 0),
  oddR(0, 0, 'sea'),
  oddR(1, 0, 'island', 3),
  oddR(2, 0, 'sea'),
  oddR(3, 0, 'gold', 2),

  // Row +1 (8 hexes: col -4..3)
  oddR(-4, 1, 'main', 0),
  oddR(-3, 1, 'main', 0),
  oddR(-2, 1, 'main', 0),
  oddR(-1, 1, 'sea'),
  oddR(0, 1, 'sea'),
  oddR(1, 1, 'sea'),
  oddR(2, 1, 'sea'),
  oddR(3, 1, 'sea'),

  // Row +2 (7 hexes: col -3..3)
  oddR(-3, 2, 'main', 0),
  oddR(-2, 2, 'sea'),
  oddR(-1, 2, 'sea'),
  oddR(0, 2, 'island', 4),
  oddR(1, 2, 'sea'),
  oddR(2, 2, 'island', 5),
  oddR(3, 2, 'gold', 5)
];

const CLASSIC_TERRAIN_POOL = [
  'wood', 'wood', 'wood', 'wood',
  'brick', 'brick', 'brick',
  'sheep', 'sheep', 'sheep', 'sheep',
  'wheat', 'wheat', 'wheat', 'wheat',
  'ore', 'ore', 'ore',
  'desert'
];

// 14 hexes for the Western Main Island (balanced classic resource distribution + 1 desert)
const SEAFARERS_MAIN_TERRAINS = [
  'wood', 'wood', 'wood',
  'brick', 'brick', 'brick',
  'sheep', 'sheep', 'sheep',
  'wheat', 'wheat', 'wheat',
  'ore', 'ore'
];

const SEAFARERS_ISLAND_TERRAINS = [
  'ore', 'wheat', 'wood', 'brick', 'sheep', 'desert'
];

const NUMBER_TOKENS = [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12];
const PORT_TYPES = ['3:1', 'wood', '3:1', 'brick', '3:1', 'sheep', '3:1', 'wheat', 'ore'];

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

function hexToPixel(q, r, hexSize) {
  const x = hexSize * (SQRT3 * q + (SQRT3 / 2) * r);
  const y = hexSize * ((3 / 2) * r);
  return { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 };
}

function hexCorner(cx, cy, i, hexSize) {
  const angleDeg = 60 * i - 30;
  const angleRad = (Math.PI / 180) * angleDeg;
  return {
    x: Math.round((cx + hexSize * Math.cos(angleRad)) * 100) / 100,
    y: Math.round((cy + hexSize * Math.sin(angleRad)) * 100) / 100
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

function assignFairNumbers(coords, terrains) {
  const landCount = terrains.filter((t) => t !== 'desert' && t !== 'sea').length;
  const pool = [...NUMBER_TOKENS];
  while (pool.length < landCount) pool.push(4, 5, 9, 10);
  const tokenSlice = pool.slice(0, landCount);

  for (let attempt = 0; attempt < 220; attempt++) {
    const candidate = shuffle(tokenSlice);
    const hexNums = [];
    let idx = 0;
    for (let i = 0; i < coords.length; i++) {
      if (terrains[i] === 'desert' || terrains[i] === 'sea') hexNums.push(null);
      else hexNums.push(candidate[idx++]);
    }
    let valid = true;
    for (let i = 0; i < coords.length && valid; i++) {
      if (hexNums[i] === 6 || hexNums[i] === 8) {
        for (let j = i + 1; j < coords.length; j++) {
          if ((hexNums[j] === 6 || hexNums[j] === 8) && hexDistance(coords[i], coords[j]) === 1) {
            valid = false;
            break;
          }
        }
      }
    }
    if (valid) return hexNums;
  }
  const candidate = shuffle(tokenSlice);
  let idx = 0;
  return terrains.map((t) => (t === 'desert' || t === 'sea' ? null : candidate[idx++]));
}

function generateSeafarersLayout(seafarersMap = 'random', goldCount = 3) {
  const coords = SEAFARERS_LAYOUT.map(({ q, r }) => ({ q, r }));
  const n = coords.length;
  const gCount = Math.min(4, Math.max(2, Number(goldCount) || 3));

  // Precompute neighbor indices for the 37-hex grid
  const neighbors = coords.map((a, i) => {
    const list = [];
    for (let j = 0; j < n; j++) {
      if (i !== j && hexDistance(a, coords[j]) === 1) list.push(j);
    }
    return list;
  });

  if (seafarersMap === 'four_islands') {
    // 4 balanced islands in the 4 quadrants separated by a central cross sea channel
    const islandDef = [
      // NW island (group 0) - 6 hexes
      0, 1, 2, 7, 8, 9,
      // NE island (group 1) - 5 hexes
      4, 5, 6, 12, 13,
      // SW island (group 2) - 5 hexes
      22, 23, 24, 30, 31,
      // SE island (group 3) - 6 hexes
      27, 28, 29, 34, 35, 36
    ];
    const groupByIdx = new Map();
    [0, 1, 2, 7, 8, 9].forEach((i) => groupByIdx.set(i, 0));
    [4, 5, 6, 12, 13].forEach((i) => groupByIdx.set(i, 1));
    [22, 23, 24, 30, 31].forEach((i) => groupByIdx.set(i, 2));
    [27, 28, 29, 34, 35, 36].forEach((i) => groupByIdx.set(i, 3));

    const landIndices = shuffle(islandDef);
    const goldSet = new Set(landIndices.slice(0, gCount));
    const basePool = shuffle([
      'wood', 'wood', 'wood', 'wood',
      'brick', 'brick', 'brick', 'brick',
      'sheep', 'sheep', 'sheep', 'sheep',
      'wheat', 'wheat', 'wheat', 'wheat',
      'ore', 'ore', 'ore', 'desert'
    ]);
    let pIdx = 0;
    const terrains = coords.map((_, i) => {
      if (!groupByIdx.has(i)) return 'sea';
      if (goldSet.has(i)) return 'gold';
      return basePool[pIdx++ % basePool.length];
    });
    const islandGroups = coords.map((_, i) => (groupByIdx.has(i) ? groupByIdx.get(i) : null));
    return { coords, terrains, islandGroups };
  }

  if (seafarersMap === 'new_shores') {
    const mainPool = shuffle(SEAFARERS_MAIN_TERRAINS);
    const outerIndices = [];
    SEAFARERS_LAYOUT.forEach((cell, i) => {
      if (cell.kind === 'island' || cell.kind === 'gold') outerIndices.push(i);
    });
    const goldSet = new Set(shuffle(outerIndices).slice(0, gCount));
    const islePool = shuffle(['ore', 'wheat', 'wood', 'brick', 'sheep', 'ore', 'wheat', 'wood', 'desert']);
    let mIdx = 0;
    let iIdx = 0;
    const terrains = SEAFARERS_LAYOUT.map((cell, i) => {
      if (cell.kind === 'sea') return 'sea';
      if (cell.kind === 'main') return mainPool[mIdx++];
      if (goldSet.has(i)) return 'gold';
      return islePool[iIdx++ % islePool.length];
    });
    const islandGroups = SEAFARERS_LAYOUT.map((cell) => (cell.kind === 'sea' ? null : cell.group));
    return { coords, terrains, islandGroups };
  }

  // 'random' (Default): Procedurally generated 37-hex Alta Mar archipelago every match!
  for (let attempt = 0; attempt < 30; attempt++) {
    // Pick a random edge seed for the 14-hex Main Island (west or east side randomly!)
    const flipEast = Math.random() < 0.5;
    const seeds = flipEast ? [5, 6, 13, 14, 21, 29, 36] : [0, 7, 8, 15, 22, 23, 30];
    const startIdx = seeds[Math.floor(Math.random() * seeds.length)];

    const mainSet = new Set([startIdx]);
    while (mainSet.size < 14) {
      const frontier = new Set();
      for (const idx of mainSet) {
        for (const nb of neighbors[idx]) {
          if (!mainSet.has(nb)) frontier.add(nb);
        }
      }
      if (frontier.size === 0) break;
      // Bias slightly toward compact growth on the seed's side of the map
      const candidates = [...frontier].sort((a, b) => {
        const ax = coords[a].q + coords[a].r * 0.5;
        const bx = coords[b].q + coords[b].r * 0.5;
        const dirScore = flipEast ? (bx - ax) : (ax - bx);
        return dirScore + (Math.random() - 0.5) * 3.2;
      });
      mainSet.add(candidates[0]);
    }

    // Reserve a 1-hex sea channel around the Main Island
    const channelSet = new Set();
    for (const idx of mainSet) {
      for (const nb of neighbors[idx]) {
        if (!mainSet.has(nb)) channelSet.add(nb);
      }
    }

    const outerPool = [];
    for (let i = 0; i < n; i++) {
      if (!mainSet.has(i) && !channelSet.has(i)) outerPool.push(i);
    }
    if (outerPool.length < 7) continue;

    // Pick 8-9 outer island hexes randomly
    const outerTarget = Math.min(outerPool.length, 9);
    const outerSet = new Set(shuffle(outerPool).slice(0, outerTarget));

    // Group connected outer hexes into distinct islandGroups (1, 2, 3...)
    const islandGroups = new Array(n).fill(null);
    for (const idx of mainSet) islandGroups[idx] = 0;

    let nextGroup = 1;
    const visitedOuter = new Set();
    for (const idx of outerSet) {
      if (visitedOuter.has(idx)) continue;
      const queue = [idx];
      visitedOuter.add(idx);
      while (queue.length > 0) {
        const cur = queue.shift();
        islandGroups[cur] = nextGroup;
        for (const nb of neighbors[cur]) {
          if (outerSet.has(nb) && !visitedOuter.has(nb)) {
            visitedOuter.add(nb);
            queue.push(nb);
          }
        }
      }
      nextGroup++;
    }

    const mainRes = shuffle(SEAFARERS_MAIN_TERRAINS);
    const outerArr = shuffle([...outerSet]);
    const goldSet = new Set(outerArr.slice(0, Math.min(gCount, outerArr.length)));
    const isleRes = shuffle(['ore', 'wheat', 'wood', 'brick', 'sheep', 'ore', 'wheat', 'wood', 'desert']);

    let mIdx = 0;
    let iIdx = 0;
    const terrains = coords.map((_, i) => {
      if (mainSet.has(i)) return mainRes[mIdx++];
      if (outerSet.has(i)) {
        if (goldSet.has(i)) return 'gold';
        return isleRes[iIdx++ % isleRes.length];
      }
      return 'sea';
    });

    return { coords, terrains, islandGroups };
  }

  return generateSeafarersLayout('new_shores', gCount);
}

function generateMegaLayout(goldCount = 4) {
  // 51-hex Grand Oceanic Map (7 rows: 6-7-8-9-8-7-6) centered around (0,0)
  const rowDefs = [
    { r: -3, cols: [-3, -2, -1, 0, 1, 2] },       // 6
    { r: -2, cols: [-3, -2, -1, 0, 1, 2, 3] },    // 7
    { r: -1, cols: [-4, -3, -2, -1, 0, 1, 2, 3] },// 8
    { r: 0,  cols: [-4, -3, -2, -1, 0, 1, 2, 3, 4] }, // 9
    { r: 1,  cols: [-4, -3, -2, -1, 0, 1, 2, 3] },// 8
    { r: 2,  cols: [-3, -2, -1, 0, 1, 2, 3] },    // 7
    { r: 3,  cols: [-3, -2, -1, 0, 1, 2] }        // 6
  ];
  const coords = [];
  for (const row of rowDefs) {
    for (const col of row.cols) {
      const q = col - Math.floor((row.r - (row.r & 1)) / 2);
      coords.push({ q, r: row.r });
    }
  }
  const n = coords.length; // 51 hexes
  const gCount = Math.min(5, Math.max(3, Number(goldCount) || 4));

  const neighbors = coords.map((a, i) => {
    const list = [];
    for (let j = 0; j < n; j++) {
      if (i !== j && hexDistance(a, coords[j]) === 1) list.push(j);
    }
    return list;
  });

  // 19-hex Main Continent on the west or east side, surrounded by a sea channel + 13 outer island hexes
  for (let attempt = 0; attempt < 30; attempt++) {
    const flipEast = Math.random() < 0.5;
    const seeds = flipEast ? [5, 12, 20, 29, 37, 44, 50] : [0, 6, 13, 21, 30, 38, 45];
    const startIdx = seeds[Math.floor(Math.random() * seeds.length)];

    const mainSet = new Set([startIdx]);
    while (mainSet.size < 19) {
      const frontier = new Set();
      for (const idx of mainSet) {
        for (const nb of neighbors[idx]) {
          if (!mainSet.has(nb)) frontier.add(nb);
        }
      }
      if (frontier.size === 0) break;
      const candidates = [...frontier].sort((a, b) => {
        const ax = coords[a].q + coords[a].r * 0.5;
        const bx = coords[b].q + coords[b].r * 0.5;
        const dirScore = flipEast ? (bx - ax) : (ax - bx);
        return dirScore + (Math.random() - 0.5) * 3.0;
      });
      mainSet.add(candidates[0]);
    }

    const channelSet = new Set();
    for (const idx of mainSet) {
      for (const nb of neighbors[idx]) {
        if (!mainSet.has(nb)) channelSet.add(nb);
      }
    }

    const outerPool = [];
    for (let i = 0; i < n; i++) {
      if (!mainSet.has(i) && !channelSet.has(i)) outerPool.push(i);
    }
    if (outerPool.length < 11) continue;

    const outerTarget = Math.min(outerPool.length, 13);
    const outerSet = new Set(shuffle(outerPool).slice(0, outerTarget));

    const islandGroups = new Array(n).fill(null);
    for (const idx of mainSet) islandGroups[idx] = 0;

    let nextGroup = 1;
    const visitedOuter = new Set();
    for (const idx of outerSet) {
      if (visitedOuter.has(idx)) continue;
      const queue = [idx];
      visitedOuter.add(idx);
      while (queue.length > 0) {
        const cur = queue.shift();
        islandGroups[cur] = nextGroup;
        for (const nb of neighbors[cur]) {
          if (outerSet.has(nb) && !visitedOuter.has(nb)) {
            visitedOuter.add(nb);
            queue.push(nb);
          }
        }
      }
      nextGroup++;
    }

    const mainRes = shuffle(CLASSIC_TERRAIN_POOL); // 19 hexes exact classic balance!
    const outerArr = shuffle([...outerSet]);
    const goldSet = new Set(outerArr.slice(0, Math.min(gCount, outerArr.length)));
    const isleRes = shuffle([
      'ore', 'ore', 'wheat', 'wheat', 'wood', 'wood', 'brick', 'brick', 'sheep', 'sheep', 'desert'
    ]);

    let mIdx = 0;
    let iIdx = 0;
    const terrains = coords.map((_, i) => {
      if (mainSet.has(i)) return mainRes[mIdx++];
      if (outerSet.has(i)) {
        if (goldSet.has(i)) return 'gold';
        return isleRes[iIdx++ % isleRes.length];
      }
      return 'sea';
    });

    return { coords, terrains, islandGroups };
  }

  return generateSeafarersLayout('random', gCount);
}

function generateBoard(mode = 'classic', options = {}) {
  const isMega = mode === 'mega';
  const isSeafarers = mode === 'seafarers' || isMega;
  const hexSize = isMega ? 43 : (isSeafarers ? 47 : 62);

  let coords;
  let terrains;
  let islandGroups;

  if (isMega) {
    const mg = generateMegaLayout(options.goldCount || 4);
    coords = mg.coords;
    terrains = mg.terrains;
    islandGroups = mg.islandGroups;
  } else if (!isSeafarers) {
    coords = CLASSIC_HEX_COORDS;
    terrains = shuffle(CLASSIC_TERRAIN_POOL);
    islandGroups = coords.map(() => 0);
  } else {
    const sf = generateSeafarersLayout(options.seafarersMap || 'random', options.goldCount || 3);
    coords = sf.coords;
    terrains = sf.terrains;
    islandGroups = sf.islandGroups;
  }

  const numbers = assignFairNumbers(coords, terrains);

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
      building: null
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
      road: null, // playerId
      ship: null  // playerId (Alta Mar)
    };
    edges.push(e);
    edgeMap.set(key, id);
    vertices[a].edges.push(id);
    vertices[b].edges.push(id);
    if (!vertices[a].neighbors.includes(b)) vertices[a].neighbors.push(b);
    if (!vertices[b].neighbors.includes(a)) vertices[b].neighbors.push(a);
    return id;
  }

  let desertHexId = null;
  let firstSeaHexId = null;

  for (let i = 0; i < coords.length; i++) {
    const { q, r } = coords[i];
    const center = hexToPixel(q, r, hexSize);
    const terrain = terrains[i];
    const number = numbers[i];
    if (terrain === 'desert' && desertHexId === null) desertHexId = i;
    if (terrain === 'sea' && firstSeaHexId === null) firstSeaHexId = i;

    const hexVertexIds = [];
    for (let c = 0; c < 6; c++) {
      const pt = hexCorner(center.x, center.y, c, hexSize);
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
      islandGroup: islandGroups[i],
      vertices: hexVertexIds,
      edges: hexEdgeIds
    });
  }

  if (desertHexId === null) {
    desertHexId = hexes.findIndex((h) => h.terrain !== 'sea');
  }

  // Classify edges for Alta Mar (land vs sea/coastal)
  for (const e of edges) {
    const terrainsOnEdge = e.hexes.map((hid) => hexes[hid].terrain);
    const hasLand = terrainsOnEdge.some((t) => t !== 'sea');
    const hasSea = terrainsOnEdge.some((t) => t === 'sea');
    e.isLandEdge = hasLand;
    e.isSeaEdge = isSeafarers && hasSea;
  }

  // Ports placement
  const ports = [];
  if (!isSeafarers) {
    const coastalEdges = edges.filter((e) => e.hexes.length === 1);
    coastalEdges.sort((e1, e2) => {
      const m1x = (vertices[e1.v1].x + vertices[e1.v2].x) / 2;
      const m1y = (vertices[e1.v1].y + vertices[e1.v2].y) / 2;
      const m2x = (vertices[e2.v1].x + vertices[e2.v2].x) / 2;
      const m2y = (vertices[e2.v1].y + vertices[e2.v2].y) / 2;
      return Math.atan2(m1y, m1x) - Math.atan2(m2y, m2x);
    });
    const portTypes = shuffle(PORT_TYPES);
    const portIndices = [0, 3, 7, 10, 14, 17, 20, 24, 27];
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
      ports.push({ id: p, type, v1: edge.v1, v2: edge.v2, x: px, y: py });
    }
  } else {
    // Place 6 coastal ports along the outer perimeter of land hexes (pointing outward into the ocean border,
    // keeping all inner Sea Channels 100% clear for building and clicking Ships!)
    const outerLandEdges = edges.filter((e) => {
      if (e.hexes.length !== 1) return false;
      const h = hexes[e.hexes[0]];
      return h.terrain !== 'sea' && (options.seafarersMap === 'four_islands' ? true : h.islandGroup === 0);
    });
    const portPoolEdges = outerLandEdges.length >= 6
      ? outerLandEdges
      : edges.filter((e) => e.hexes.length === 1 && hexes[e.hexes[0]].terrain !== 'sea');

    portPoolEdges.sort((e1, e2) => {
      const m1x = (vertices[e1.v1].x + vertices[e1.v2].x) / 2;
      const m1y = (vertices[e1.v1].y + vertices[e1.v2].y) / 2;
      const m2x = (vertices[e2.v1].x + vertices[e2.v2].x) / 2;
      const m2y = (vertices[e2.v1].y + vertices[e2.v2].y) / 2;
      return Math.atan2(m1y, m1x) - Math.atan2(m2y, m2x);
    });
    const seafarerPorts = shuffle(['3:1', 'wood', 'sheep', '3:1', 'wheat', 'ore']);
    const step = Math.max(1, Math.floor(portPoolEdges.length / seafarerPorts.length));
    for (let p = 0; p < seafarerPorts.length && p * step < portPoolEdges.length; p++) {
      const edge = portPoolEdges[p * step];
      const h = hexes[edge.hexes[0]];
      const v1 = vertices[edge.v1];
      const v2 = vertices[edge.v2];
      const mx = (v1.x + v2.x) / 2;
      const my = (v1.y + v2.y) / 2;
      const dx = mx - h.x;
      const dy = my - h.y;
      const dist = Math.hypot(dx, dy) || 1;
      const px = Math.round((mx + (dx / dist) * 29) * 10) / 10;
      const py = Math.round((my + (dy / dist) * 29) * 10) / 10;
      const type = seafarerPorts[p];
      v1.port = type;
      v2.port = type;
      ports.push({ id: p, type, v1: edge.v1, v2: edge.v2, x: px, y: py });
    }
  }

  return {
    hexes,
    vertices,
    edges,
    ports,
    robberHex: desertHexId,
    pirateHex: isSeafarers ? firstSeaHexId : null
  };
}

class CatanGame {
  constructor(playerSpecs, options = {}) {
    if (playerSpecs.length < 3 || playerSpecs.length > 4) {
      throw new Error('Catan requiere entre 3 y 4 jugadores.');
    }

    const validModes = ['classic', 'seafarers', 'blind', 'knights', 'explorers', 'traders', 'mega'];
    this.mode = validModes.includes(options.mode) ? options.mode : 'classic';
    this.isSeafarers = ['seafarers', 'explorers', 'mega'].includes(this.mode);
    this.isKnights = ['knights', 'mega'].includes(this.mode);
    this.isExplorers = ['explorers', 'mega'].includes(this.mode);
    this.isTraders = ['traders', 'mega'].includes(this.mode);
    this.isBlind = this.mode === 'blind';
    this.isMega = this.mode === 'mega';
    this.seafarersMap = ['random', 'four_islands', 'new_shores'].includes(options.seafarersMap) ? options.seafarersMap : 'random';
    this.goldCount = Math.min(4, Math.max(2, Number(options.goldCount) || 3));
    this.boardRevealed = !this.isBlind;
    this.secondSetupVertices = {};

    const defaultVPByMode = { classic: 10, blind: 10, seafarers: 12, traders: 12, knights: 13, explorers: 14, mega: 16 };
    this.victoryTarget = Number(options.victoryPoints) || defaultVPByMode[this.mode] || 10;
    this.friendlyRobber = Boolean(options.friendlyRobber);

    // Cities & Knights state
    this.barbarianPos = 0; // 0..7 (attack at 7)
    this.metropolisOwners = { paper: null, cloth: null, coin: null };

    // Mercaderes y Pesca state
    this.harbormasterOwner = null;
    this.harbormasterPoints = 0;

    const board = generateBoard(this.isMega ? 'mega' : (this.isSeafarers ? 'seafarers' : 'classic'), {
      seafarersMap: this.seafarersMap,
      goldCount: this.isMega ? Math.max(4, this.goldCount) : this.goldCount
    });
    this.hexes = board.hexes;
    this.vertices = board.vertices;
    this.edges = board.edges;
    this.ports = board.ports;
    this.robberHex = board.robberHex;
    this.pirateHex = board.pirateHex;

    // Corsarios y Rutas / Mega: outer seas & islands start under exploration fog + Pirate Lairs
    if (this.isExplorers) {
      const mainHexes = this.hexes.filter((h) => h.islandGroup === 0);
      const nearMainSet = new Set(mainHexes.map((h) => h.id));
      for (const h of this.hexes) {
        if (h.terrain === 'sea' && mainHexes.some((mh) => hexDistance(h, mh) === 1)) {
          nearMainSet.add(h.id);
        }
      }
      for (const h of this.hexes) {
        h.discovered = nearMainSet.has(h.id);
        h.pirateLair = false;
      }
      const outerLand = shuffle(this.hexes.filter((h) => h.islandGroup !== null && h.islandGroup > 0));
      const lairCount = this.isMega ? 4 : 3;
      for (const lh of outerLand.slice(0, lairCount)) {
        lh.pirateLair = true;
      }
    } else {
      for (const h of this.hexes) {
        h.discovered = true;
        h.pirateLair = false;
      }
    }

    const DELIVERY_CONTRACTS = [
      { wood: 1, wheat: 1 },
      { brick: 1, ore: 1 },
      { sheep: 1, wood: 1 },
      { wheat: 1, ore: 1 }
    ];

    this.players = playerSpecs.map((spec, idx) => ({
      id: spec.id,
      name: spec.name,
      isBot: !!spec.isBot,
      style: spec.style || 'classic',
      color: PLAYER_COLORS.find((c) => c.id === spec.colorId) || PLAYER_COLORS[idx % PLAYER_COLORS.length],
      resources: emptyResources(),
      commodities: { paper: 0, cloth: 0, coin: 0 },
      improvements: { paper: 0, cloth: 0, coin: 0 }, // 0..5
      defenderVP: 0,
      goldCoins: this.isExplorers ? 2 : 0,
      lairsCleared: 0,
      fish: this.isTraders ? 1 : 0,
      deliveries: 0,
      deliveryContract: { ...DELIVERY_CONTRACTS[idx % DELIVERY_CONTRACTS.length] },
      devCards: [],
      knightsPlayed: 0,
      roadsLeft: MAX_PIECES.road,
      shipsLeft: MAX_PIECES.ship,
      settlementsLeft: MAX_PIECES.settlement,
      citiesLeft: MAX_PIECES.city,
      knightsLeft: MAX_PIECES.knight,
      discoveredIslands: new Set()
    }));

    this.devDeck = createDevDeck();
    this.nextDevCardId = 1;
    this.nextTradeId = 1;

    this.setupOrder = [];
    for (let i = 0; i < this.players.length; i++) this.setupOrder.push(i);
    for (let i = this.players.length - 1; i >= 0; i--) this.setupOrder.push(i);
    this.setupStep = 0;
    this.lastSetupSettlementVertex = null;

    this.phase = 'setup_settlement';
    this.currentPlayerIndex = this.setupOrder[0];
    this.turnNumber = 1;
    this.lastDice = null;
    this.rollSeq = 0;
    this.lastProduction = null;
    this.playedDevCardThisTurn = false;
    this.movedShipThisTurn = false;
    this.tradeOffersThisTurn = 0;
    this.maxTradesPerTurn = 3;
    this.roadBuildingRemaining = 0;

    this.pendingDiscards = {};
    this.pendingGoldPicks = {};
    this.stealCandidates = [];
    this.activeTrade = null;

    this.longestRoadOwner = null;
    this.longestRoadLength = 4;
    this.largestArmyOwner = null;
    this.largestArmySize = 2;

    this.winnerId = null;
    this.logs = [];

    this.diceHistory = { 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0, 11: 0, 12: 0 };
    this.buildHighlightSeq = 0;
    this.lastBuildHighlight = null;
    this.statsByPlayer = {};
    for (const pl of this.players) {
      this.statsByPlayer[pl.id] = {
        turns: 0,
        resourcesProduced: 0,
        tradesCompleted: 0,
        stealsMade: 0
      };
    }

    const modeLabel = this.isSeafarers
      ? 'Islas de Comercio: Alta Mar'
      : (this.isKnights ? 'Islas de Comercio: Ciudades y Guardias' : (this.isBlind ? 'Islas Ocultas (Mapa Oculto)' : 'Islas Clásico'));
    this.addLog(
      this.isBlind
        ? `🎭 ¡Comienza ${modeLabel}! Meta: ${this.victoryTarget} PV. Coloquen sus poblados a ciegas antes de revelar el mapa.`
        : (this.isKnights
          ? `⚔️ ¡Comienza ${modeLabel}! Meta: ${this.victoryTarget} PV. Tu 2.ª casa inicial es una Ciudad; recluta Caballeros antes de que lleguen los Bárbaros.`
          : `¡Comienza ${modeLabel}! Meta: ${this.victoryTarget} PV. Fase de colocación inicial.`)
    );
  }

  addLog(text, type = 'info') {
    this.logs.push({ id: this.logs.length + 1, text, type, ts: Date.now() });
    if (this.logs.length > 80) this.logs.shift();
  }

  recordBuildHighlight(type, id, playerId) {
    this.buildHighlightSeq++;
    const p = this.getPlayer(playerId);
    this.lastBuildHighlight = {
      seq: this.buildHighlightSeq,
      type,
      id,
      playerId,
      color: (p && p.color && p.color.hex) || '#fde047'
    };
  }

  getValidChaseRobberKnights(playerId) {
    if (!this.isKnights || this.robberHex === null || this.robberHex === undefined) return [];
    const rHex = this.hexes[this.robberHex];
    if (!rHex) return [];
    return rHex.vertices.filter((vid) => {
      const k = this.vertices[vid] && this.vertices[vid].knight;
      return k && k.playerId === playerId && k.active;
    });
  }

  chaseRobberWithKnight(playerId, vertexId) {
    this.assertTurn(playerId);
    if (!this.isKnights) throw new Error('Solo disponible en Ciudades y Guardias / Gran Archipiélago.');
    if (this.phase !== 'main') throw new Error('Solo puedes expulsar al Ladrón en tu fase principal.');
    const v = this.vertices[vertexId];
    if (!v || !v.knight || v.knight.playerId !== playerId || !v.knight.active) {
      throw new Error('Debes elegir uno de tus Caballeros activos adyacente al Ladrón.');
    }
    const rHex = this.hexes[this.robberHex];
    if (!rHex || !rHex.vertices.includes(vertexId)) {
      throw new Error('Ese Caballero no está adyacente al Ladrón.');
    }
    v.knight.active = false;
    this.phase = 'move_robber';
    this.addLog(`⚔️ ${this.currentPlayer.name} usó su Caballero para expulsar al Ladrón (el Caballero queda inactivo).`, 'robber');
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
    const p = this.getPlayer(playerId);
    if (this.isSeafarers && p) {
      vp += p.discoveredIslands.size * 2;
    }
    if (this.isKnights && p) {
      vp += p.defenderVP;
      for (const comm of ['paper', 'cloth', 'coin']) {
        if (this.metropolisOwners[comm] === playerId) vp += 2;
      }
    }
    if (this.isExplorers && p) {
      vp += p.lairsCleared;
    }
    if (this.isTraders && p) {
      vp += p.deliveries;
      if (this.harbormasterOwner === playerId) vp += 2;
    }
    return vp;
  }

  updateHarbormaster() {
    if (!this.isTraders) return;
    let bestId = this.harbormasterOwner;
    let bestPts = bestId ? this.getHarborPoints(bestId) : 0;
    if (bestPts < 3) {
      bestId = null;
      bestPts = 0;
    }
    for (const p of this.players) {
      const pts = this.getHarborPoints(p.id);
      if (pts >= 3 && pts > bestPts) {
        bestPts = pts;
        bestId = p.id;
      }
    }
    if (bestId && bestId !== this.harbormasterOwner) {
      this.harbormasterOwner = bestId;
      this.harbormasterPoints = bestPts;
      this.addLog(`⚓ ¡${this.getPlayer(bestId).name} obtuvo el Maestro del Puerto (+2 PV, ${bestPts} pts)!`, 'bonus');
    } else if (bestId) {
      this.harbormasterPoints = bestPts;
    }
  }

  getHarborPoints(playerId) {
    let pts = 0;
    for (const v of this.vertices) {
      if (v.building && v.building.playerId === playerId && v.port) {
        pts += v.building.type === 'city' ? 2 : 1;
      }
    }
    return pts;
  }

  revealAroundEdge(playerId, edgeId) {
    if (!this.isExplorers) return;
    const e = this.edges[edgeId];
    if (!e) return;
    const p = this.getPlayer(playerId);
    const hexIds = new Set();
    for (const vid of [e.v1, e.v2]) {
      for (const hid of this.vertices[vid].hexes) hexIds.add(hid);
    }
    for (const hid of hexIds) {
      const h = this.hexes[hid];
      if (!h || h.discovered) continue;
      h.discovered = true;
      if (RESOURCES.includes(h.terrain)) {
        p.resources[h.terrain]++;
        this.addLog(`🧭 ¡${p.name} exploró ${resourceNameEs(h.terrain)} y ganó +1 ${resourceNameEs(h.terrain)}!`, 'bonus');
      } else {
        p.goldCoins++;
        this.addLog(`🧭 ¡${p.name} exploró nuevas aguas y encontró +1 Moneda de Oro!`, 'bonus');
      }
      if (h.pirateLair) {
        this.addLog(`🏴‍☠️ ¡Se descubrió una Guarida Pirata! Asáltala con 1 Oveja + 1 Piedra (+1 PV, +2 Oro).`, 'robber');
      }
    }
  }

  getValidPirateLairs(playerId) {
    if (!this.isExplorers) return [];
    return this.hexes
      .filter((h) => h.pirateLair && h.discovered && (
        h.edges.some((eid) => this.edges[eid].ship === playerId) ||
        h.vertices.some((vid) => this.vertices[vid].building && this.vertices[vid].building.playerId === playerId)
      ))
      .map((h) => h.id);
  }

  buyWithGold(playerId, resource) {
    this.assertTurn(playerId);
    if (!this.isExplorers || this.phase !== 'main') throw new Error('Solo disponible en Exploradores o Gran Archipiélago.');
    if (!RESOURCES.includes(resource)) throw new Error('Recurso inválido.');
    const p = this.currentPlayer;
    if (p.goldCoins < 2) throw new Error('Necesitas 2 Monedas de Oro para comprar 1 recurso.');
    p.goldCoins -= 2;
    p.resources[resource]++;
    this.addLog(`🪙 ${p.name} gastó 2 Oro y compró 1 ${resourceNameEs(resource)}.`, 'trade');
  }

  raidPirateLair(playerId, hexId) {
    this.assertTurn(playerId);
    if (!this.isExplorers || this.phase !== 'main') throw new Error('Solo disponible en Exploradores o Gran Archipiélago.');
    const h = this.hexes[hexId];
    if (!h || !h.pirateLair || !h.discovered) throw new Error('No hay una Guarida Pirata activa en esa casilla.');
    if (!this.getValidPirateLairs(playerId).includes(hexId)) {
      throw new Error('Debes tener un barco o poblado adyacente a la Guarida Pirata.');
    }
    const p = this.currentPlayer;
    const cost = { sheep: 1, ore: 1 };
    if (!hasResources(p.resources, cost)) throw new Error('Necesitas 1 Oveja y 1 Piedra (tripulación) para asaltar la guarida.');
    deductResources(p.resources, cost);
    h.pirateLair = false;
    p.lairsCleared++;
    p.goldCoins += 2;
    this.addLog(`🏴‍☠️ ¡${p.name} capturó una Guarida Pirata (+1 PV, +2 Oro)!`, 'bonus');
    this.checkVictory();
  }

  spendFish(playerId, cost, payload = {}) {
    this.assertTurn(playerId);
    if (!this.isTraders || this.phase !== 'main') throw new Error('El Mercado de Peces solo está en Mercaderes o Gran Archipiélago.');
    const p = this.currentPlayer;
    const c = Number(cost);
    if (![2, 3, 4, 5].includes(c)) throw new Error('Acción de peces inválida.');
    if (p.fish < c) throw new Error(`Necesitas ${c} Peces para esta ventaja.`);

    if (c === 2) {
      p.fish -= 2;
      this.robberHex = null;
      this.addLog(`🐟 ${p.name} gastó 2 Peces y ahuyentó al Ladrón fuera del tablero.`, 'bonus');
      return;
    }
    if (c === 3) {
      const res = payload.resource;
      if (!RESOURCES.includes(res)) throw new Error('Elige un recurso válido.');
      p.fish -= 3;
      p.resources[res]++;
      this.addLog(`🐟 ${p.name} gastó 3 Peces y obtuvo 1 ${resourceNameEs(res)}.`, 'bonus');
      return;
    }
    if (c === 4) {
      p.fish -= 4;
      this.roadBuildingRemaining = 1;
      this.phase = 'road_building';
      this.addLog(`🐟 ${p.name} gastó 4 Peces para construir 1 Camino gratis.`, 'bonus');
      return;
    }
    if (c === 5) {
      if (this.devDeck.length === 0) throw new Error('No quedan cartas de desarrollo.');
      p.fish -= 5;
      const cardType = this.devDeck.pop();
      p.devCards.push({ id: this.nextDevCardId++, type: cardType, boughtTurn: this.turnNumber });
      this.addLog(`🐟 ${p.name} gastó 5 Peces y obtuvo 1 Carta de Desarrollo gratis.`, 'bonus');
      this.checkVictory();
    }
  }

  completeDelivery(playerId) {
    this.assertTurn(playerId);
    if (!this.isTraders || this.phase !== 'main') throw new Error('Las entregas de caravana solo están en Mercaderes o Gran Archipiélago.');
    const p = this.currentPlayer;
    if (p.deliveries >= 3) throw new Error('Ya completaste las 3 entregas de caravana máximas (+3 PV).');
    if (!hasResources(p.resources, p.deliveryContract)) {
      throw new Error(`Te faltan recursos para tu contrato (${formatResList(p.deliveryContract)}).`);
    }
    deductResources(p.resources, p.deliveryContract);
    p.deliveries++;
    if (this.isExplorers) p.goldCoins += 1;
    else p.fish += 1;

    const nextContracts = [
      { brick: 1, ore: 1 },
      { sheep: 1, wood: 1 },
      { wheat: 1, ore: 1 },
      { wood: 1, wheat: 1 }
    ];
    p.deliveryContract = { ...nextContracts[p.deliveries % nextContracts.length] };
    this.addLog(`🛒 ¡${p.name} completó una Entrega de Caravana (${p.deliveries}/3 · +1 PV)!`, 'bonus');
    this.checkVictory();
  }

  getTotalVP(playerId) {
    const p = this.getPlayer(playerId);
    if (!p) return 0;
    const hiddenVP = p.devCards.filter((c) => c.type === 'vp').length;
    return this.getPublicVP(playerId) + hiddenVP;
  }

  checkVictory() {
    const p = this.currentPlayer;
    if (this.getTotalVP(p.id) >= this.victoryTarget) {
      this.winnerId = p.id;
      this.phase = 'finished';
      this.activeTrade = null;
      this.addLog(`🏆 ¡${p.name} ha alcanzado ${this.getTotalVP(p.id)} PV y conquista la isla!`, 'victory');
      return true;
    }
    return false;
  }

  vertexHasLand(vertexId) {
    return this.vertices[vertexId].hexes.some((hid) => this.hexes[hid].terrain !== 'sea');
  }

  vertexIsMainIsland(vertexId) {
    return this.vertices[vertexId].hexes.some((hid) => this.hexes[hid].islandGroup === 0);
  }

  // --- Valid placement queries ---

  canPlaceSetupSettlement(vertexId) {
    const v = this.vertices[vertexId];
    if (!v || v.building) return false;
    if (!this.vertexHasLand(vertexId)) return false;
    // In Alta Mar (except Four Islands), starting settlements go on the main island
    if (this.isSeafarers && this.seafarersMap !== 'four_islands' && !this.vertexIsMainIsland(vertexId)) return false;
    return v.neighbors.every((nid) => !this.vertices[nid].building);
  }

  canPlaceSetupRoad(edgeId) {
    const e = this.edges[edgeId];
    if (!e || e.road !== null || e.ship !== null) return false;
    if (!e.isLandEdge && !e.isSeaEdge) return false;
    // In setup, allow a land road (or coastal ship in Alta Mar if touching sea)
    if (!this.isSeafarers && !e.isLandEdge) return false;
    return e.v1 === this.lastSetupSettlementVertex || e.v2 === this.lastSetupSettlementVertex;
  }

  canPlaceRoad(playerId, edgeId) {
    const e = this.edges[edgeId];
    if (!e || e.road !== null || e.ship !== null || !e.isLandEdge) return false;
    const p = this.getPlayer(playerId);
    if (!p || p.roadsLeft <= 0) return false;

    for (const vid of [e.v1, e.v2]) {
      const v = this.vertices[vid];
      if (v.building) {
        if (v.building.playerId === playerId) return true;
        continue;
      }
      if (v.edges.some((eid) => eid !== edgeId && this.edges[eid].road === playerId)) {
        return true;
      }
    }
    return false;
  }

  canPlaceShip(playerId, edgeId) {
    if (!this.isSeafarers) return false;
    const e = this.edges[edgeId];
    if (!e || e.ship !== null || e.road !== null || !e.isSeaEdge) return false;
    // Pirate blocks building ships on its sea hex
    if (this.pirateHex !== null && e.hexes.includes(this.pirateHex)) return false;
    const p = this.getPlayer(playerId);
    if (!p || p.shipsLeft <= 0) return false;

    for (const vid of [e.v1, e.v2]) {
      const v = this.vertices[vid];
      if (v.building) {
        if (v.building.playerId === playerId) return true;
        continue;
      }
      if (v.edges.some((eid) => eid !== edgeId && this.edges[eid].ship === playerId)) {
        return true;
      }
    }
    return false;
  }

  canPlaceSettlement(playerId, vertexId) {
    const v = this.vertices[vertexId];
    if (!v || v.building || !this.vertexHasLand(vertexId)) return false;
    const p = this.getPlayer(playerId);
    if (!p || p.settlementsLeft <= 0) return false;
    if (v.neighbors.some((nid) => this.vertices[nid].building)) return false;
    return v.edges.some((eid) => this.edges[eid].road === playerId || this.edges[eid].ship === playerId);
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

  getValidShips(playerId) {
    return this.isSeafarers ? this.edges.filter((e) => this.canPlaceShip(playerId, e.id)).map((e) => e.id) : [];
  }

  getValidSettlements(playerId) {
    return this.vertices.filter((v) => this.canPlaceSettlement(playerId, v.id)).map((v) => v.id);
  }

  getValidCities(playerId) {
    return this.vertices.filter((v) => this.canPlaceCity(playerId, v.id)).map((v) => v.id);
  }

  // --- Longest Trade Route DFS (Roads + Ships connected at own buildings) ---

  computeLongestRoadForPlayer(playerId) {
    const playerEdges = this.edges.filter((e) => e.road === playerId || e.ship === playerId);
    if (playerEdges.length === 0) return 0;

    const adj = new Map();
    for (const e of playerEdges) {
      const kind = e.ship === playerId ? 'ship' : 'road';
      if (!adj.has(e.v1)) adj.set(e.v1, []);
      if (!adj.has(e.v2)) adj.set(e.v2, []);
      adj.get(e.v1).push({ edgeId: e.id, next: e.v2, kind });
      adj.get(e.v2).push({ edgeId: e.id, next: e.v1, kind });
    }

    let maxLen = 0;
    const visited = new Set();

    const dfs = (vertexId, length, prevKind) => {
      if (length > maxLen) maxLen = length;
      const neighbors = adj.get(vertexId) || [];
      const b = this.vertices[vertexId].building;
      for (const { edgeId, next, kind } of neighbors) {
        if (visited.has(edgeId)) continue;
        if (length > 0 && b && b.playerId !== playerId) continue;
        // Switching between road and ship requires own building at this vertex
        if (prevKind && prevKind !== kind && (!b || b.playerId !== playerId)) continue;

        visited.add(edgeId);
        dfs(next, length + 1, kind);
        visited.delete(edgeId);
      }
    };

    for (const startVertex of adj.keys()) {
      dfs(startVertex, 0, null);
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
        const title = this.isSeafarers ? 'Ruta Comercial Más Larga' : 'Camino Más Largo';
        this.addLog(`🛣️ ¡${p.name} obtiene la ${title} (${maxLen}, +2 PV)!`, 'bonus');
      } else {
        this.longestRoadLength = maxLen;
      }
    } else if (this.longestRoadOwner && (!currentOwnerEntry || currentOwnerEntry.len < 5)) {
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
    if (!this.canPlaceSetupSettlement(vertexId)) throw new Error('Posición inválida para poblado inicial.');

    const p = this.currentPlayer;
    const isSecondSetup = this.setupStep >= this.players.length;
    const buildingType = (this.isKnights && isSecondSetup) ? 'city' : 'settlement';
    this.vertices[vertexId].building = { playerId, type: buildingType };
    if (buildingType === 'city') p.citiesLeft--;
    else p.settlementsLeft--;
    this.lastSetupSettlementVertex = vertexId;

    if (isSecondSetup) {
      if (this.isBlind && !this.boardRevealed) {
        this.secondSetupVertices[playerId] = vertexId;
        this.addLog(`${p.name} colocó su segundo poblado a ciegas.`, 'build');
      } else {
        for (const hid of this.vertices[vertexId].hexes) {
          const h = this.hexes[hid];
          if (RESOURCES.includes(h.terrain)) {
            p.resources[h.terrain]++;
          }
        }
        this.addLog(
          buildingType === 'city'
            ? `🏰 ${p.name} fundó su Ciudad inicial y recibió sus recursos.`
            : `${p.name} colocó su segundo poblado y recibió recursos iniciales.`,
          'build'
        );
      }
    } else {
      this.addLog(`${p.name} colocó su primer poblado${this.isBlind ? ' a ciegas' : ''}.`, 'build');
    }

    this.phase = 'setup_road';
  }

  placeSetupRoad(playerId, edgeId) {
    this.assertTurn(playerId);
    if (this.phase !== 'setup_road') throw new Error('Ahora no toca colocar un camino inicial.');
    if (!this.canPlaceSetupRoad(edgeId)) throw new Error('Debe conectarse al poblado recién colocado.');

    const p = this.currentPlayer;
    const e = this.edges[edgeId];
    if (this.isSeafarers && e.isSeaEdge && !e.isLandEdge) {
      e.ship = playerId;
      p.shipsLeft--;
      this.addLog(`⛵ ${p.name} colocó su barco inicial.`, 'build');
    } else {
      e.road = playerId;
      p.roadsLeft--;
      this.addLog(`${p.name} colocó su camino inicial.`, 'build');
    }

    this.setupStep++;
    this.lastSetupSettlementVertex = null;

    if (this.setupStep >= this.setupOrder.length) {
      if (this.isBlind && !this.boardRevealed) {
        this.boardRevealed = true;
        for (const pl of this.players) {
          const vid = this.secondSetupVertices[pl.id];
          if (vid !== undefined) {
            for (const hid of this.vertices[vid].hexes) {
              const h = this.hexes[hid];
              if (RESOURCES.includes(h.terrain)) pl.resources[h.terrain]++;
            }
          }
        }
        this.addLog('🎭 ¡La niebla se disipa! ¡El mapa y los números de Islas Ocultas han sido revelados!', 'bonus');
      }
      this.currentPlayerIndex = 0;
      this.phase = 'roll';
      this.addLog(`🎲 ¡Fase inicial completada! Turno de ${this.currentPlayer.name} para tirar los dados.`, 'turn');
    } else {
      this.currentPlayerIndex = this.setupOrder[this.setupStep];
      this.phase = 'setup_settlement';
    }
  }

  resolveBarbarianAttack() {
    let totalCities = 0;
    let totalStrength = 0;
    const strengthByPlayer = {};
    for (const p of this.players) strengthByPlayer[p.id] = 0;

    for (const v of this.vertices) {
      if (v.building && v.building.type === 'city') totalCities++;
      if (v.knight && v.knight.active) {
        totalStrength += v.knight.level;
        strengthByPlayer[v.knight.playerId] = (strengthByPlayer[v.knight.playerId] || 0) + v.knight.level;
      }
    }

    if (totalStrength >= totalCities) {
      const maxStr = Math.max(...Object.values(strengthByPlayer));
      if (maxStr > 0) {
        const defenders = this.players.filter((p) => strengthByPlayer[p.id] === maxStr);
        if (defenders.length === 1) {
          defenders[0].defenderVP++;
          this.addLog(`🛡️ ¡Las Islas resistieron a los Bárbaros (${totalStrength} vs ${totalCities})! Defensor: ${defenders[0].name} (+1 PV).`, 'bonus');
        } else {
          this.addLog(`🛡️ ¡Las Islas resistieron a los Bárbaros (${totalStrength} vs ${totalCities})! Empate en caballeros entre ${defenders.map((d) => d.name).join(', ')} (nadie gana punto de Defensor).`, 'info');
        }
      } else {
        this.addLog(`🛡️ ¡Los Bárbaros no encontraron ciudades sin defensa!`, 'bonus');
      }
    } else {
      // Find players with cities who contributed the least knight strength
      const cityOwners = this.players.filter((p) =>
        this.vertices.some((v) => v.building && v.building.playerId === p.id && v.building.type === 'city')
      );
      if (cityOwners.length > 0) {
        const minStr = Math.min(...cityOwners.map((p) => strengthByPlayer[p.id]));
        const victims = cityOwners.filter((p) => strengthByPlayer[p.id] === minStr);
        for (const vic of victims) {
          const cityV = this.vertices.find((v) => v.building && v.building.playerId === vic.id && v.building.type === 'city');
          if (cityV) {
            cityV.building.type = 'settlement';
            vic.citiesLeft++;
            vic.settlementsLeft = Math.max(0, vic.settlementsLeft - 1);
          }
        }
        this.addLog(`🔥 ¡Los Bárbaros saquearon Islas de Comercio (${totalStrength} vs ${totalCities})! ${victims.map((v) => v.name).join(', ')} perdió 1 Ciudad.`, 'robber');
      }
    }

    // Deactivate all knights and reset barbarian ship
    for (const v of this.vertices) {
      if (v.knight) v.knight.active = false;
    }
    this.barbarianPos = 0;
  }

  canPlaceKnight(playerId, vertexId) {
    if (!this.isKnights) return false;
    const v = this.vertices[vertexId];
    if (!v || v.building || v.knight || !this.vertexHasLand(vertexId)) return false;
    const p = this.getPlayer(playerId);
    if (!p || p.knightsLeft <= 0) return false;
    return v.edges.some((eid) => this.edges[eid].road === playerId);
  }

  getValidKnightSpots(playerId) {
    return this.isKnights ? this.vertices.filter((v) => this.canPlaceKnight(playerId, v.id)).map((v) => v.id) : [];
  }

  getValidActivateKnights(playerId) {
    return this.isKnights
      ? this.vertices.filter((v) => v.knight && v.knight.playerId === playerId && !v.knight.active).map((v) => v.id)
      : [];
  }

  recruitKnight(playerId, vertexId) {
    this.assertTurn(playerId);
    if (!this.isKnights || this.phase !== 'main') throw new Error('Solo puedes reclutar caballeros en Ciudades y Guardias.');
    const p = this.currentPlayer;
    if (!hasResources(p.resources, BUILD_COSTS.knight)) throw new Error('Necesitas 1 Oveja y 1 Piedra para reclutar un Caballero.');
    if (!this.canPlaceKnight(playerId, vertexId)) throw new Error('Coloca el caballero en una intersección conectada a tu camino.');

    deductResources(p.resources, BUILD_COSTS.knight);
    this.vertices[vertexId].knight = { playerId, level: 1, active: false };
    p.knightsLeft--;
    this.addLog(`🛡️ ${p.name} reclutó un Caballero en el tablero.`, 'build');
  }

  activateKnight(playerId, vertexId) {
    this.assertTurn(playerId);
    if (!this.isKnights || this.phase !== 'main') throw new Error('Solo puedes activar caballeros en tu fase principal.');
    const p = this.currentPlayer;
    const v = this.vertices[vertexId];
    if (!v || !v.knight || v.knight.playerId !== playerId || v.knight.active) {
      throw new Error('Selecciona uno de tus caballeros inactivos.');
    }
    if (!hasResources(p.resources, BUILD_COSTS.activateKnight)) throw new Error('Necesitas 1 Trigo para activar un Caballero.');

    deductResources(p.resources, BUILD_COSTS.activateKnight);
    v.knight.active = true;
    this.addLog(`⚔️ ${p.name} activó a su Caballero (Fuerza ${v.knight.level}).`, 'dev');
  }

  getValidUpgradeKnights(playerId) {
    return this.isKnights
      ? this.vertices.filter((v) => v.knight && v.knight.playerId === playerId && v.knight.level < 3).map((v) => v.id)
      : [];
  }

  upgradeKnight(playerId, vertexId) {
    this.assertTurn(playerId);
    if (!this.isKnights || this.phase !== 'main') throw new Error('Solo puedes mejorar caballeros en tu fase principal.');
    const p = this.currentPlayer;
    const v = this.vertices[vertexId];
    if (!v || !v.knight || v.knight.playerId !== playerId || v.knight.level >= 3) {
      throw new Error('Selecciona uno de tus caballeros (Nivel 1 o 2) para mejorarlo.');
    }
    if (!hasResources(p.resources, BUILD_COSTS.knight)) {
      throw new Error('Necesitas 1 Oveja y 1 Piedra para mejorar un Caballero.');
    }
    deductResources(p.resources, BUILD_COSTS.knight);
    v.knight.level++;
    this.addLog(`🛡️ ${p.name} ascendió su Caballero a Nivel ${v.knight.level} (Fuerza ${v.knight.level}).`, 'build');
  }

  getValidMovableShips(playerId) {
    if (!this.isSeafarers || this.movedShipThisTurn) return [];
    return this.edges
      .filter((e) => {
        if (e.ship !== playerId) return false;
        if (this.pirateHex !== null && e.hexes.includes(this.pirateHex)) return false;
        // Official Alta Mar rule: at least one endpoint must be an open end (no building and no other own ship)
        return [e.v1, e.v2].some((vid) => {
          const v = this.vertices[vid];
          if (v.building) return false;
          return !v.edges.some((eid) => eid !== e.id && this.edges[eid].ship === playerId);
        });
      })
      .map((e) => e.id);
  }

  moveShip(playerId, fromEdgeId, toEdgeId) {
    this.assertTurn(playerId);
    if (!this.isSeafarers || this.phase !== 'main') throw new Error('Solo puedes mover barcos en tu fase principal.');
    if (this.movedShipThisTurn) throw new Error('Ya moviste un barco en este turno.');
    if (fromEdgeId === toEdgeId) throw new Error('Elige una arista de destino distinta.');
    if (!this.getValidMovableShips(playerId).includes(fromEdgeId)) {
      throw new Error('Solo puedes mover un barco libre en la punta de tu ruta marítima.');
    }
    const fromEdge = this.edges[fromEdgeId];
    const p = this.currentPlayer;
    // Temporarily lift ship to validate destination
    fromEdge.ship = null;
    p.shipsLeft++;
    const canPlace = this.canPlaceShip(playerId, toEdgeId);
    if (!canPlace) {
      fromEdge.ship = playerId;
      p.shipsLeft--;
      throw new Error('No puedes mover el barco a esa arista.');
    }
    this.edges[toEdgeId].ship = playerId;
    p.shipsLeft--;
    this.movedShipThisTurn = true;
    this.addLog(`⛵ ${p.name} reubicó un barco a una nueva ruta marítima.`, 'build');
    this.revealAroundEdge(playerId, toEdgeId);
    this.updateLongestRoad();
    this.checkVictory();
  }

  upgradeCityTrack(playerId, commodity) {
    this.assertTurn(playerId);
    if (!this.isKnights || this.phase !== 'main') throw new Error('Solo disponible en Ciudades y Guardias.');
    if (!['paper', 'cloth', 'coin'].includes(commodity)) throw new Error('Mejora inválida.');
    const p = this.currentPlayer;
    const hasCity = this.vertices.some((v) => v.building && v.building.playerId === playerId && v.building.type === 'city');
    if (!hasCity) throw new Error('Necesitas al menos una Ciudad para construir mejoras.');

    const currentLevel = p.improvements[commodity];
    if (currentLevel >= 5) throw new Error('Esta mejora ya está al nivel máximo (5).');
    const cost = currentLevel + 1;
    if (p.commodities[commodity] < cost) throw new Error(`Necesitas ${cost} de esa mercancía para subir al nivel ${cost}.`);

    p.commodities[commodity] -= cost;
    p.improvements[commodity] = currentLevel + 1;

    const trackNames = { paper: 'Ciencia (Papel)', cloth: 'Comercio (Tela)', coin: 'Política (Moneda)' };
    this.addLog(`🏛️ ${p.name} mejoró ${trackNames[commodity]} a Nivel ${p.improvements[commodity]}.`, 'build');

    // Metropolis (+2 VP) awarded at level >= 4 to the sole highest leader
    if (p.improvements[commodity] >= 4) {
      const currentOwnerId = this.metropolisOwners[commodity];
      const currentOwnerLevel = currentOwnerId ? this.getPlayer(currentOwnerId).improvements[commodity] : 3;
      if (p.improvements[commodity] > currentOwnerLevel) {
        this.metropolisOwners[commodity] = playerId;
        this.addLog(`👑 ¡${p.name} fundó la Metrópoli de ${trackNames[commodity]} (+2 PV)!`, 'bonus');
      }
    }
    this.checkVictory();
  }

  rollDice(playerId) {
    this.assertTurn(playerId);
    if (this.phase !== 'roll') throw new Error('No puedes tirar los dados en esta fase.');

    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    const total = d1 + d2;
    this.rollSeq++;

    // Official Cities & Knights 6-sided Event Die:
    // 3 faces = Barbarian Ship (50% advance rate -> ~14 rolls per attack)
    // 3 faces = City Gates (Science/Paper, Trade/Cloth, Politics/Coin)
    let eventDie = null;
    if (this.isKnights) {
      const eventFaces = ['barbarian', 'barbarian', 'barbarian', 'paper', 'cloth', 'coin'];
      eventDie = eventFaces[Math.floor(Math.random() * eventFaces.length)];
      this.lastEventDie = eventDie;
    }

    this.lastDice = { d1, d2, total, eventDie };
    this.diceHistory[total] = (this.diceHistory[total] || 0) + 1;
    if (this.statsByPlayer[this.currentPlayer.id]) this.statsByPlayer[this.currentPlayer.id].turns++;
    this.addLog(`🎲 ${this.currentPlayer.name} tiró ${d1} + ${d2} = ${total}.`, 'dice');

    if (this.isKnights && eventDie) {
      if (eventDie === 'barbarian') {
        this.barbarianPos++;
        this.addLog(`🏴‍☠️ Dado de Evento: Barco Bárbaro avanza (${this.barbarianPos}/7).`, 'robber');
        if (this.barbarianPos >= 7) {
          this.resolveBarbarianAttack();
          if (this.checkVictory()) return this.lastDice;
        }
      } else {
        const gateNames = { paper: 'Ciencia (Papel)', cloth: 'Comercio (Tela)', coin: 'Política (Moneda)' };
        const rewarded = [];
        for (const pl of this.players) {
          if (pl.improvements[eventDie] >= 1) {
            pl.commodities[eventDie]++;
            rewarded.push(pl.name);
          }
        }
        if (rewarded.length > 0) {
          this.addLog(`🏛️ Dado de Evento: Puerta de ${gateNames[eventDie]} (+1 mercancía para ${rewarded.join(', ')}).`, 'bonus');
        } else {
          this.addLog(`🏛️ Dado de Evento: Puerta de ${gateNames[eventDie]} (los Bárbaros no avanzan).`, 'info');
        }
      }
    }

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
        this.addLog(`¡Salió 7! ${this.currentPlayer.name} debe mover al ${this.isSeafarers ? 'Ladrón o al Pirata' : 'Ladrón'}.`, 'robber');
      }
      return this.lastDice;
    }

    const gainsByPlayer = {};
    const producingHexIds = [];
    const productionEvents = [];
    this.pendingGoldPicks = {};

    for (const hex of this.hexes) {
      if (hex.fogged || hex.number !== total || hex.id === this.robberHex || hex.terrain === 'sea') continue;
      producingHexIds.push(hex.id);
      for (const vid of hex.vertices) {
        const b = this.vertices[vid].building;
        if (!b) continue;
        const owner = this.getPlayer(b.playerId);

        if (hex.terrain === 'gold') {
          const amount = b.type === 'city' ? 2 : 1;
          this.pendingGoldPicks[owner.id] = (this.pendingGoldPicks[owner.id] || 0) + amount;
          productionEvents.push({
            hexId: hex.id, vertexId: vid, playerId: owner.id, playerName: owner.name,
            playerColor: owner.color.hex, resource: 'gold', amount
          });
        } else if (this.isKnights && b.type === 'city' && COMMODITY_FOR_TERRAIN[hex.terrain]) {
          // Official Cities & Knights: City on Wood/Sheep/Ore gives 1 Resource + 1 Commodity
          owner.resources[hex.terrain] += 1;
          const comm = COMMODITY_FOR_TERRAIN[hex.terrain];
          owner.commodities[comm] += 1;
          if (!gainsByPlayer[owner.id]) gainsByPlayer[owner.id] = {};
          gainsByPlayer[owner.id][hex.terrain] = (gainsByPlayer[owner.id][hex.terrain] || 0) + 1;
          productionEvents.push({
            hexId: hex.id, vertexId: vid, playerId: owner.id, playerName: owner.name,
            playerColor: owner.color.hex, resource: hex.terrain, amount: 1
          });
        } else {
          const amount = b.type === 'city' ? 2 : 1;
          owner.resources[hex.terrain] += amount;
          if (!gainsByPlayer[owner.id]) gainsByPlayer[owner.id] = {};
          gainsByPlayer[owner.id][hex.terrain] = (gainsByPlayer[owner.id][hex.terrain] || 0) + amount;
          productionEvents.push({
            hexId: hex.id, vertexId: vid, playerId: owner.id, playerName: owner.name,
            playerColor: owner.color.hex, resource: hex.terrain, amount
          });
        }

        // Mercaderes y Pesca / Mega: coastal buildings also catch 1 Fish token on production
        if (this.isTraders) {
          const v = this.vertices[vid];
          const isCoastal = Boolean(v.port) || v.hexes.length < 3 || v.hexes.some((hid) => this.hexes[hid].terrain === 'sea');
          if (isCoastal) owner.fish += 1;
        }
      }
    }

    for (const ev of productionEvents) {
      if (this.statsByPlayer[ev.playerId]) {
        this.statsByPlayer[ev.playerId].resourcesProduced += ev.amount;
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
    } else if (Object.keys(this.pendingGoldPicks).length === 0) {
      this.addLog('Nadie produjo recursos en esta tirada.', 'info');
    }

    if (Object.keys(this.pendingGoldPicks).length > 0) {
      this.phase = 'gold_pick';
      this.addLog('✨ ¡Río de Oro! Los jugadores con oro deben elegir su recurso libre.', 'bonus');
    } else {
      this.phase = 'main';
    }
    return this.lastDice;
  }

  pickGoldResource(playerId, resourcesList) {
    if (this.phase !== 'gold_pick') throw new Error('No es momento de elegir recursos de oro.');
    const needed = this.pendingGoldPicks[playerId];
    if (!needed) throw new Error('No tienes oro pendiente por elegir.');
    if (!Array.isArray(resourcesList) || resourcesList.length !== needed) {
      throw new Error(`Debes elegir exactamente ${needed} recurso(s).`);
    }
    const p = this.getPlayer(playerId);
    for (const r of resourcesList) {
      if (!RESOURCES.includes(r)) throw new Error('Recurso inválido.');
      p.resources[r]++;
    }
    delete this.pendingGoldPicks[playerId];
    this.addLog(`✨ ${p.name} eligió ${resourcesList.map(resourceNameEs).join(', ')} del Río de Oro.`, 'resource');

    if (Object.keys(this.pendingGoldPicks).length === 0) {
      this.phase = 'main';
    }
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

    const discarded = {};
    for (const r of RESOURCES) {
      const amt = Math.floor(Number(cards[r] || 0));
      p.resources[r] -= amt;
      if (amt > 0) discarded[r] = amt;
    }
    delete this.pendingDiscards[playerId];
    this.addLog(`🗑️ ${p.name} descartó ${required} cartas: ${formatResList(discarded)}.`, 'robber');

    if (Object.keys(this.pendingDiscards).length === 0) {
      this.phase = 'move_robber';
      this.addLog(`${this.currentPlayer.name} debe mover al ${this.isSeafarers ? 'Ladrón o al Pirata' : 'Ladrón'}.`, 'robber');
    }
  }

  moveRobber(playerId, hexId) {
    this.assertTurn(playerId);
    if (this.phase !== 'move_robber') throw new Error('No puedes mover al ladrón ahora.');
    const hex = this.hexes[hexId];
    if (!hex) throw new Error('Hexágono inválido.');

    const victims = new Set();

    if (hex.terrain === 'sea') {
      if (!this.isSeafarers) throw new Error('No puedes mover al ladrón al mar en modo clásico.');
      if (hexId === this.pirateHex) throw new Error('Debes mover al Pirata a un hexágono de mar distinto.');
      this.pirateHex = hexId;
      this.addLog(`☠️ ${this.currentPlayer.name} movió al Pirata por el mar.`, 'robber');

      // Find opponents with ships bordering this sea hex
      for (const eid of hex.edges) {
        const shipOwner = this.edges[eid].ship;
        if (shipOwner && shipOwner !== playerId) {
          const opp = this.getPlayer(shipOwner);
          if (totalResources(opp.resources) > 0 && (!this.friendlyRobber || this.getPublicVP(opp.id) > 2)) {
            victims.add(opp.id);
          }
        }
      }
    } else {
      if (hexId === this.robberHex) throw new Error('Debes mover al ladrón a un hexágono distinto.');
      if (this.friendlyRobber) {
        // Check if hex only affects players with <= 2 VP
        const affectedOpps = new Set();
        for (const vid of hex.vertices) {
          const b = this.vertices[vid].building;
          if (b && b.playerId !== playerId) affectedOpps.add(b.playerId);
        }
        if (affectedOpps.size > 0 && [...affectedOpps].every((oid) => this.getPublicVP(oid) <= 2)) {
          throw new Error('Ladrón amistoso activo: no puedes bloquear a jugadores con 2 PV o menos.');
        }
      }

      this.robberHex = hexId;
      this.addLog(`🏴‍☠️ ${this.currentPlayer.name} movió al ladrón.`, 'robber');

      for (const vid of hex.vertices) {
        const b = this.vertices[vid].building;
        if (b && b.playerId !== playerId) {
          const opp = this.getPlayer(b.playerId);
          if (totalResources(opp.resources) > 0 && (!this.friendlyRobber || this.getPublicVP(opp.id) > 2)) {
            victims.add(opp.id);
          }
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
      if (this.statsByPlayer[thiefId]) this.statsByPlayer[thiefId].stealsMade++;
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
      this.recordBuildHighlight('road', edgeId, playerId);
      this.addLog(`🛣️ ${p.name} construyó un camino gratis.`, 'build');
      this.updateLongestRoad();
      if (this.checkVictory()) return;
      if (this.roadBuildingRemaining <= 0 || (this.getValidRoads(playerId).length === 0 && this.getValidShips(playerId).length === 0)) {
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
    this.recordBuildHighlight('road', edgeId, playerId);
    this.addLog(`🛣️ ${p.name} construyó un camino.`, 'build');
    this.updateLongestRoad();
    this.checkVictory();
  }

  buildShip(playerId, edgeId) {
    this.assertTurn(playerId);
    if (!this.isSeafarers) throw new Error('Los barcos solo están disponibles en Navegantes.');

    if (this.phase === 'road_building') {
      if (!this.canPlaceShip(playerId, edgeId)) throw new Error('No puedes construir un barco ahí.');
      const p = this.currentPlayer;
      this.edges[edgeId].ship = playerId;
      p.shipsLeft--;
      this.roadBuildingRemaining--;
      this.recordBuildHighlight('ship', edgeId, playerId);
      this.addLog(`⛵ ${p.name} botó un barco gratis.`, 'build');
      this.revealAroundEdge(playerId, edgeId);
      this.updateLongestRoad();
      if (this.checkVictory()) return;
      if (this.roadBuildingRemaining <= 0 || (this.getValidRoads(playerId).length === 0 && this.getValidShips(playerId).length === 0)) {
        this.roadBuildingRemaining = 0;
        this.phase = this.lastDice ? 'main' : 'roll';
      }
      return;
    }

    if (this.phase !== 'main') throw new Error('Solo puedes construir barcos en tu fase principal.');
    const p = this.currentPlayer;
    if (!hasResources(p.resources, BUILD_COSTS.ship)) throw new Error('Recursos insuficientes para barco (1 Madera, 1 Oveja).');
    if (!this.canPlaceShip(playerId, edgeId)) throw new Error('Posición inválida para barco.');

    deductResources(p.resources, BUILD_COSTS.ship);
    this.edges[edgeId].ship = playerId;
    p.shipsLeft--;
    this.recordBuildHighlight('ship', edgeId, playerId);
    this.addLog(`⛵ ${p.name} construyó un barco.`, 'build');
    this.revealAroundEdge(playerId, edgeId);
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
    this.recordBuildHighlight('settlement', vertexId, playerId);
    this.addLog(`🏠 ${p.name} construyó un poblado.`, 'build');

    // Alta Mar: +2 VP Island Discovery bonus when colonizing a new outer island
    if (this.isSeafarers) {
      for (const hid of this.vertices[vertexId].hexes) {
        const grp = this.hexes[hid].islandGroup;
        if (grp && grp > 0 && !p.discoveredIslands.has(grp)) {
          p.discoveredIslands.add(grp);
          this.addLog(`🏝️ ¡${p.name} colonizó una nueva isla y gana +2 PV de Descubrimiento!`, 'bonus');
        }
      }
    }

    this.updateHarbormaster();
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
    this.recordBuildHighlight('city', vertexId, playerId);
    this.addLog(`🏰 ${p.name} mejoró un poblado a ciudad.`, 'build');
    this.updateHarbormaster();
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
      const canBuild = Math.min(2, p.roadsLeft + (this.isSeafarers ? p.shipsLeft : 0));
      if (canBuild > 0 && (this.getValidRoads(playerId).length > 0 || this.getValidShips(playerId).length > 0)) {
        this.roadBuildingRemaining = canBuild;
        this.phase = 'road_building';
        this.addLog(`🛣️ ${p.name} jugó Construcción de Caminos (${canBuild} gratis).`, 'dev');
      } else {
        this.addLog(`🛣️ ${p.name} jugó Construcción de Caminos pero no tiene espacios válidos.`, 'dev');
      }
      return;
    }

    if (card.type === 'year_of_plenty') {
      const { res1, res2 } = payload;
      if (!RESOURCES.includes(res1) || !RESOURCES.includes(res2)) {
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
    if (this.tradeOffersThisTurn >= this.maxTradesPerTurn) {
      throw new Error(`Ya alcanzaste el límite de ${this.maxTradesPerTurn} ofertas de comercio este turno.`);
    }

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
    let eligibleCount = 0;
    for (const other of this.players) {
      if (other.id === playerId) continue;
      if (hasResources(other.resources, cleanWant)) {
        responses[other.id] = 'pending';
        eligibleCount++;
      } else {
        responses[other.id] = 'declined';
      }
    }

    if (eligibleCount === 0 && !p.isBot) {
      throw new Error('Nadie en la mesa tiene esos recursos para aceptar tu oferta.');
    }

    this.tradeOffersThisTurn++;
    this.activeTrade = {
      id: this.nextTradeId++,
      fromId: playerId,
      give: cleanGive,
      want: cleanWant,
      responses,
      createdAt: Date.now()
    };

    const gStr = formatResList(cleanGive);
    const wStr = formatResList(cleanWant);
    this.addLog(`🤝 ${p.name} ofrece ${gStr} a cambio de ${wStr} (${this.tradeOffersThisTurn}/${this.maxTradesPerTurn}).`, 'trade');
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

    this.activeTrade.responses[playerId] = 'accepted';
    this.addLog(`🤝 ${responder.name} aceptó la oferta de ${proposer.name}.`, 'trade');
  }

  confirmTrade(proposerId, tradeId, partnerId) {
    if (!this.activeTrade || this.activeTrade.id !== tradeId) {
      throw new Error('No hay oferta de intercambio activa.');
    }
    if (this.activeTrade.fromId !== proposerId) {
      throw new Error('Solo quien propuso la oferta puede elegir con quién cerrar el trato.');
    }
    if (this.activeTrade.responses[partnerId] !== 'accepted') {
      throw new Error('Ese jugador aún no ha aceptado tu oferta.');
    }

    const proposer = this.getPlayer(proposerId);
    const partner = this.getPlayer(partnerId);
    if (!proposer || !partner) throw new Error('Jugador no encontrado.');

    if (!hasResources(proposer.resources, this.activeTrade.give)) {
      this.activeTrade = null;
      throw new Error('Ya no tienes suficientes recursos para completar este intercambio.');
    }
    if (!hasResources(partner.resources, this.activeTrade.want)) {
      this.activeTrade.responses[partnerId] = 'declined';
      throw new Error(`${partner.name} ya no tiene los recursos suficientes.`);
    }

    for (const r of RESOURCES) {
      proposer.resources[r] -= this.activeTrade.give[r];
      partner.resources[r] += this.activeTrade.give[r];
      partner.resources[r] -= this.activeTrade.want[r];
      proposer.resources[r] += this.activeTrade.want[r];
    }

    if (this.statsByPlayer[proposerId]) this.statsByPlayer[proposerId].tradesCompleted++;
    if (this.statsByPlayer[partnerId]) this.statsByPlayer[partnerId].tradesCompleted++;
    this.addLog(`🤝 ¡Trato cerrado entre ${proposer.name} y ${partner.name}!`, 'trade');
    this.activeTrade = null;
  }

  counterTrade(playerId, give, want) {
    if (this.phase !== 'main') throw new Error('Solo puedes contraofertar durante la fase principal.');
    const turnPlayer = this.currentPlayer;
    if (turnPlayer.id === playerId) throw new Error('No puedes contraofertarte a ti mismo.');

    const sender = this.getPlayer(playerId);
    if (!sender) throw new Error('Jugador no encontrado.');
    const cleanGive = {};
    const cleanWant = {};
    let giveTotal = 0;
    let wantTotal = 0;

    for (const r of RESOURCES) {
      cleanGive[r] = Math.max(0, Math.floor(Number(give?.[r]) || 0));
      cleanWant[r] = Math.max(0, Math.floor(Number(want?.[r]) || 0));
      giveTotal += cleanGive[r];
      wantTotal += cleanWant[r];
    }

    if (giveTotal === 0 || wantTotal === 0) {
      throw new Error('Debes ofrecer y pedir al menos 1 recurso en la contraoferta.');
    }
    if (!hasResources(sender.resources, cleanGive)) {
      throw new Error('No tienes los recursos suficientes para esta contraoferta.');
    }
    if (!hasResources(turnPlayer.resources, cleanWant)) {
      throw new Error(`${turnPlayer.name} no tiene esos recursos disponibles.`);
    }

    const responses = {};
    for (const p of this.players) {
      if (p.id === playerId) continue;
      responses[p.id] = p.id === turnPlayer.id ? 'pending' : 'declined';
    }

    this.activeTrade = {
      id: this.nextTradeId++,
      fromId: playerId,
      toId: turnPlayer.id,
      isCounterOffer: true,
      give: cleanGive,
      want: cleanWant,
      responses,
      createdAt: Date.now()
    };

    const gStr = formatResList(cleanGive);
    const wStr = formatResList(cleanWant);
    this.addLog(`🔄 ${sender.name} contraoferta a ${turnPlayer.name}: da ${gStr} por ${wStr}.`, 'trade');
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
    this.movedShipThisTurn = false;
    this.tradeOffersThisTurn = 0;
    this.turnNumber++;
    this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
    this.phase = 'roll';
    this.addLog(`➡️ Turno de ${this.currentPlayer.name}.`, 'turn');
  }

  getStateFor(viewerId) {
    const isFinished = this.phase === 'finished';
    const isMyTurn = this.currentPlayer.id === viewerId;

    const validActions = {
      setupSettlements: isMyTurn && this.phase === 'setup_settlement' ? this.getValidSetupSettlements() : [],
      setupRoads: isMyTurn && this.phase === 'setup_road' ? this.getValidSetupRoads() : [],
      roads: isMyTurn && (this.phase === 'main' || this.phase === 'road_building') ? this.getValidRoads(viewerId) : [],
      ships: isMyTurn && (this.phase === 'main' || this.phase === 'road_building') ? this.getValidShips(viewerId) : [],
      settlements: isMyTurn && this.phase === 'main' ? this.getValidSettlements(viewerId) : [],
      cities: isMyTurn && this.phase === 'main' ? this.getValidCities(viewerId) : [],
      knightSpots: isMyTurn && this.phase === 'main' ? this.getValidKnightSpots(viewerId) : [],
      activateKnights: isMyTurn && this.phase === 'main' ? this.getValidActivateKnights(viewerId) : [],
      upgradeKnights: isMyTurn && this.phase === 'main' ? this.getValidUpgradeKnights(viewerId) : [],
      chaseRobberKnights: isMyTurn && this.phase === 'main' ? this.getValidChaseRobberKnights(viewerId) : [],
      movableShips: isMyTurn && this.phase === 'main' ? this.getValidMovableShips(viewerId) : [],
      pirateLairs: isMyTurn && this.phase === 'main' ? this.getValidPirateLairs(viewerId) : []
    };

    const visibleHexes = this.hexes.map((h) => {
      if (!this.boardRevealed || (this.isExplorers && !h.discovered)) {
        return { ...h, terrain: 'hidden', number: null, pirateLair: false };
      }
      return h;
    });

    return {
      mode: this.mode,
      isSeafarers: this.isSeafarers,
      isBlind: this.isBlind,
      isKnights: this.isKnights,
      isExplorers: this.isExplorers,
      isTraders: this.isTraders,
      isMega: this.isMega,
      boardRevealed: this.boardRevealed,
      barbarianPos: this.barbarianPos,
      metropolisOwners: this.metropolisOwners,
      harbormasterOwner: this.harbormasterOwner,
      harbormasterPoints: this.harbormasterPoints,
      victoryTarget: this.victoryTarget,
      friendlyRobber: this.friendlyRobber,
      hexes: visibleHexes,
      vertices: this.vertices,
      edges: this.edges,
      ports: this.ports,
      robberHex: this.boardRevealed ? this.robberHex : null,
      pirateHex: this.pirateHex,
      phase: this.phase,
      turnNumber: this.turnNumber,
      currentPlayerId: this.currentPlayer.id,
      lastDice: this.lastDice,
      diceHistory: this.diceHistory,
      lastBuildHighlight: this.lastBuildHighlight,
      lastProduction: this.lastProduction,
      devDeckCount: this.devDeck.length,
      playedDevCardThisTurn: this.playedDevCardThisTurn,
      roadBuildingRemaining: this.roadBuildingRemaining,
      pendingDiscards: this.pendingDiscards,
      pendingGoldPicks: this.pendingGoldPicks,
      stealCandidates: isMyTurn && this.phase === 'steal' ? this.stealCandidates : [],
      activeTrade: this.activeTrade,
      tradeOffersThisTurn: this.tradeOffersThisTurn,
      maxTradesPerTurn: this.maxTradesPerTurn,
      longestRoadOwner: this.longestRoadOwner,
      longestRoadLength: this.longestRoadLength,
      largestArmyOwner: this.largestArmyOwner,
      largestArmySize: this.largestArmySize,
      winnerId: this.winnerId,
      logs: this.logs.slice(-35),
      validActions,
      bankRates: RESOURCES.reduce((acc, r) => {
        acc[r] = this.getBankTradeRate(viewerId, r);
        return acc;
      }, {}),
      bankSupply: RESOURCES.reduce((acc, r) => {
        const held = this.players.reduce((s, pl) => s + (pl.resources[r] || 0), 0);
        acc[r] = Math.max(0, 19 - held);
        return acc;
      }, {}),
      players: this.players.map((p) => {
        const isSelf = p.id === viewerId;
        return {
          id: p.id,
          name: p.name,
          isBot: p.isBot,
          style: p.style || 'classic',
          color: p.color,
          resourceCount: totalResources(p.resources),
          resources: isSelf || isFinished ? p.resources : null,
          commodities: isSelf || isFinished ? p.commodities : null,
          improvements: p.improvements,
          defenderVP: p.defenderVP,
          goldCoins: p.goldCoins,
          lairsCleared: p.lairsCleared,
          fish: p.fish,
          deliveries: p.deliveries,
          deliveryContract: isSelf || isFinished ? p.deliveryContract : null,
          devCardCount: p.devCards.length,
          devCards: isSelf || isFinished ? p.devCards : null,
          knightsPlayed: p.knightsPlayed,
          roadLength: this.computeLongestRoadForPlayer(p.id),
          roadsLeft: p.roadsLeft,
          shipsLeft: p.shipsLeft,
          settlementsLeft: p.settlementsLeft,
          citiesLeft: p.citiesLeft,
          knightsLeft: p.knightsLeft,
          discoveredIslands: p.discoveredIslands.size,
          publicVP: this.getPublicVP(p.id),
          totalVP: isSelf || isFinished ? this.getTotalVP(p.id) : null,
          stats: this.statsByPlayer[p.id] || { turns: 0, resourcesProduced: 0, tradesCompleted: 0, stealsMade: 0 }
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
    ore: 'Piedra',
    gold: 'Oro'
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
