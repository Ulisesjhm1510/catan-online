'use strict';

const BOARD_SIZE = 10;

const SHIPS = [
  { id: 'carrier', name: 'Portaaviones', size: 5 },
  { id: 'battleship', name: 'Acorazado', size: 4 },
  { id: 'cruiser', name: 'Crucero', size: 3 },
  { id: 'submarine', name: 'Submarino', size: 3 },
  { id: 'destroyer', name: 'Destructor', size: 2 }
];

const AVATAR_COLORS = [
  { id: 'sky', hex: '#38bdf8', name: 'Cielo' },
  { id: 'rose', hex: '#fb7185', name: 'Coral' }
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function createEmptyGrid() {
  return Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));
}

function placeShipsRandomly() {
  const grid = createEmptyGrid();
  const ships = [];
  for (const spec of SHIPS) {
    let placed = false;
    for (let attempt = 0; attempt < 200; attempt++) {
      const horizontal = Math.random() < 0.5;
      const maxR = horizontal ? BOARD_SIZE : BOARD_SIZE - spec.size + 1;
      const maxC = horizontal ? BOARD_SIZE - spec.size + 1 : BOARD_SIZE;
      const r = Math.floor(Math.random() * maxR);
      const c = Math.floor(Math.random() * maxC);
      const cells = [];
      let ok = true;
      for (let i = 0; i < spec.size; i++) {
        const nr = r + (horizontal ? 0 : i);
        const nc = c + (horizontal ? i : 0);
        if (grid[nr][nc]) { ok = false; break; }
        cells.push({ row: nr, col: nc });
      }
      if (!ok) continue;
      for (const cell of cells) {
        grid[cell.row][cell.col] = { shipId: spec.id };
      }
      ships.push({ id: spec.id, name: spec.name, size: spec.size, cells, hits: 0, sunk: false });
      placed = true;
      break;
    }
    if (!placed) {
      throw new Error(`No se pudo colocar el barco ${spec.name}`);
    }
  }
  return { grid, ships };
}

class FlotaGame {
  constructor(playersInput, opts = {}) {
    const ordered = shuffle([...playersInput]);
    this.boardSize = BOARD_SIZE;
    this.botLevel = ['easy', 'medium', 'hard'].includes(opts.botLevel) ? opts.botLevel : 'medium';
    this.currentPlayerIndex = 0;
    this.turnNumber = 1;
    this.winnerId = null;
    this.logs = [];
    this.lastShot = null;

    this.players = ordered.map((p, idx) => {
      const layout = placeShipsRandomly();
      return {
        id: p.id,
        name: p.name,
        isBot: Boolean(p.isBot),
        ready: Boolean(p.isBot),
        color: p.color || AVATAR_COLORS[idx % AVATAR_COLORS.length],
        grid: layout.grid,
        ships: layout.ships,
        shotsFired: Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null)), // null | 'miss' | 'hit' | 'sunk'
        shipsRemaining: layout.ships.length
      };
    });

    this.phase = this.players.every((p) => p.ready) ? 'playing' : 'placement'; // 'placement' | 'playing' | 'finished'
    if (this.phase === 'placement') {
      this.addLog('⚓ Coloca o arrastra tus barcos en tu tablero y presiona ¡Listo para combatir!', 'turn');
    } else {
      this.addLog('⚓ ¡Comienza Flota Estelar!', 'turn');
    }
    this.addLog(`🎲 Orden aleatorio de turnos: ${this.players.map((p) => p.name).join(' → ')}.`, 'turn');
  }

  get currentPlayer() {
    return this.players[this.currentPlayerIndex];
  }

  addLog(text, type = 'info') {
    this.logs.push({ text, type, at: Date.now() });
    if (this.logs.length > 60) this.logs.shift();
  }

  assertTurn(playerId) {
    if (this.phase === 'placement') throw new Error('Primero confirma la posición de tu flota.');
    if (this.phase !== 'playing') throw new Error('La partida ya terminó.');
    if (this.currentPlayer.id !== playerId) throw new Error('No es tu turno.');
  }

  randomizeFleet(playerId) {
    const p = this.players.find((x) => x.id === playerId);
    if (!p) throw new Error('Jugador no encontrado.');
    if (this.phase !== 'placement' || p.ready) {
      throw new Error('Solo puedes reacomodar tu flota durante la preparación.');
    }
    const layout = placeShipsRandomly();
    p.grid = layout.grid;
    p.ships = layout.ships;
    p.shipsRemaining = layout.ships.length;
    this.addLog(`🔄 ${p.name} reacomodó su flota al azar.`, 'info');
  }

  placeShip(playerId, shipId, row, col, horiz) {
    const p = this.players.find((x) => x.id === playerId);
    if (!p) throw new Error('Jugador no encontrado.');
    if (this.phase !== 'placement' || p.ready) throw new Error('Ya confirmaste tu flota.');
    const ship = p.ships.find((s) => s.id === shipId);
    if (!ship) throw new Error('Barco no encontrado.');

    const r0 = Number(row);
    const c0 = Number(col);
    const isH = Boolean(horiz);
    if (!Number.isInteger(r0) || !Number.isInteger(c0)) throw new Error('Posición inválida.');

    const nextCells = [];
    for (let i = 0; i < ship.size; i++) {
      const r = isH ? r0 : r0 + i;
      const c = isH ? c0 + i : c0;
      if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) {
        throw new Error('El barco se sale del tablero.');
      }
      const existing = p.grid[r][c];
      const existingId = existing && typeof existing === 'object' ? existing.shipId : existing;
      if (existingId && existingId !== ship.id) {
        throw new Error('Esa posición choca con otro barco.');
      }
      nextCells.push({ row: r, col: c });
    }

    for (const cell of ship.cells) {
      const oldR = Array.isArray(cell) ? cell[0] : cell.row;
      const oldC = Array.isArray(cell) ? cell[1] : cell.col;
      const cur = p.grid[oldR] && p.grid[oldR][oldC];
      const curId = cur && typeof cur === 'object' ? cur.shipId : cur;
      if (curId === ship.id) p.grid[oldR][oldC] = null;
    }
    ship.cells = nextCells;
    for (const cell of nextCells) {
      p.grid[cell.row][cell.col] = { shipId: ship.id };
    }
  }

  confirmPlacement(playerId) {
    const p = this.players.find((x) => x.id === playerId);
    if (!p || this.phase !== 'placement') return;
    if (p.ready) return;
    p.ready = true;
    this.addLog(`✅ ${p.name} confirmó su formación naval.`, 'info');
    if (this.players.every((x) => x.ready)) {
      this.phase = 'playing';
      this.addLog('🔥 ¡Todas las flotas listas! ¡Comienza el combate!', 'turn');
    }
  }

  fire(playerId, row, col) {
    this.assertTurn(playerId);
    const r = Number(row);
    const c = Number(col);
    if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) {
      throw new Error('Coordenada inválida.');
    }

    const shooter = this.currentPlayer;
    const target = this.players[(this.currentPlayerIndex + 1) % this.players.length];
    if (shooter.shotsFired[r][c] !== null) {
      throw new Error('Ya disparaste a esa casilla.');
    }

    const colLabel = 'ABCDEFGHIJ'[c];
    const coord = `${colLabel}${r + 1}`;
    const cell = target.grid[r][c];
    let result = 'miss';

    if (cell && cell.shipId) {
      result = 'hit';
      shooter.shotsFired[r][c] = 'hit';
      const ship = target.ships.find((s) => s.id === cell.shipId);
      if (ship) {
        ship.hits += 1;
        if (ship.hits >= ship.size) {
          ship.sunk = true;
          result = 'sunk';
          for (const sc of ship.cells) {
            shooter.shotsFired[sc.row][sc.col] = 'sunk';
          }
          target.shipsRemaining = target.ships.filter((s) => !s.sunk).length;
          this.addLog(`💥 ¡${shooter.name} hundió el ${ship.name} de ${target.name} en ${coord}!`, 'bonus');
        } else {
          this.addLog(`🔥 ¡${shooter.name} impactó en ${coord}! Repite turno.`, 'play');
        }
      }

      this.lastShot = { shooterId: shooter.id, row: r, col: c, result };

      if (target.shipsRemaining === 0) {
        this.phase = 'finished';
        this.winnerId = shooter.id;
        this.addLog(`🏆 ¡${shooter.name} hundió toda la flota de ${target.name} y ganó!`, 'bonus');
        return { result, winnerId: shooter.id };
      }
      // Hit = shoot again!
      this.turnNumber += 1;
      return { result };
    }

    shooter.shotsFired[r][c] = 'miss';
    this.lastShot = { shooterId: shooter.id, row: r, col: c, result: 'miss' };
    this.addLog(`🌊 ${shooter.name} disparó a ${coord}: Agua.`, 'info');
    this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
    this.turnNumber += 1;
    return { result };
  }

  playBotTurn() {
    if (this.phase !== 'playing' || !this.currentPlayer.isBot) return null;
    const bot = this.currentPlayer;
    const opp = this.players.find((p) => p.id !== bot.id);
    const shots = bot.shotsFired;

    const allAvail = [];
    const hits = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (shots[r][c] === null) allAvail.push([r, c]);
        else if (shots[r][c] === 'hit') hits.push([r, c]);
      }
    }
    if (allAvail.length === 0) return null;

    // Easy: mostly random shots, only chases hits 35% of the time
    if (this.botLevel === 'easy') {
      if (hits.length > 0 && Math.random() < 0.35) {
        const adj = [];
        for (const [r, c] of hits) {
          for (const [nr, nc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
            if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && shots[nr][nc] === null) adj.push([nr, nc]);
          }
        }
        if (adj.length > 0) {
          const p = adj[Math.floor(Math.random() * adj.length)];
          return this.fire(bot.id, p[0], p[1]);
        }
      }
      const rnd = allAvail[Math.floor(Math.random() * allAvail.length)];
      return this.fire(bot.id, rnd[0], rnd[1]);
    }

    // 1. Collect targets from unsunk hits (Medium & Hard)
    if (hits.length > 0) {
      const hitSet = new Set(hits.map(([r, c]) => `${r},${c}`));
      const lineTargets = [];
      const adjTargets = [];

      for (const [r, c] of hits) {
        const hasH = hitSet.has(`${r},${c - 1}`) || hitSet.has(`${r},${c + 1}`);
        const hasV = hitSet.has(`${r - 1},${c}`) || hitSet.has(`${r + 1},${c}`);
        const dirs = (this.botLevel === 'hard' && hasH && !hasV)
          ? [[0, -1], [0, 1]]
          : (this.botLevel === 'hard' && hasV && !hasH)
            ? [[-1, 0], [1, 0]]
            : [[-1, 0], [1, 0], [0, -1], [0, 1]];

        for (const [dr, dc] of dirs) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && shots[nr][nc] === null) {
            if (this.botLevel === 'hard' && (hasH || hasV)) lineTargets.push([nr, nc]);
            else adjTargets.push([nr, nc]);
          }
        }
      }
      if (lineTargets.length > 0) {
        const pick = lineTargets[Math.floor(Math.random() * lineTargets.length)];
        return this.fire(bot.id, pick[0], pick[1]);
      }
      if (adjTargets.length > 0) {
        const pick = adjTargets[Math.floor(Math.random() * adjTargets.length)];
        return this.fire(bot.id, pick[0], pick[1]);
      }
    }

    // Medium: hunts randomly when no active hit
    if (this.botLevel === 'medium') {
      const rnd = allAvail[Math.floor(Math.random() * allAvail.length)];
      return this.fire(bot.id, rnd[0], rnd[1]);
    }

    // 2. Probability density heatmap based on remaining unsunk ship sizes
    const remainingSizes = opp
      ? opp.ships.filter((s) => !s.sunk).map((s) => s.size)
      : SHIPS.map((s) => s.size);
    const heat = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(0));

    for (const size of remainingSizes) {
      // Horizontal placements
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c <= BOARD_SIZE - size; c++) {
          let ok = true;
          for (let i = 0; i < size; i++) {
            if (shots[r][c + i] !== null) { ok = false; break; }
          }
          if (ok) {
            for (let i = 0; i < size; i++) heat[r][c + i] += 1;
          }
        }
      }
      // Vertical placements
      for (let r = 0; r <= BOARD_SIZE - size; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          let ok = true;
          for (let i = 0; i < size; i++) {
            if (shots[r + i][c] !== null) { ok = false; break; }
          }
          if (ok) {
            for (let i = 0; i < size; i++) heat[r + i][c] += 1;
          }
        }
      }
    }

    let bestScore = -1;
    let bestCells = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (shots[r][c] !== null) continue;
        // Slight checkerboard parity bonus
        const score = heat[r][c] * 2 + ((r + c) % 2 === 0 ? 0.5 : 0);
        if (score > bestScore) {
          bestScore = score;
          bestCells = [[r, c]];
        } else if (score === bestScore) {
          bestCells.push([r, c]);
        }
      }
    }

    if (bestCells.length === 0) return null;
    const choice = bestCells[Math.floor(Math.random() * bestCells.length)];
    return this.fire(bot.id, choice[0], choice[1]);
  }

  getStateFor(viewerId) {
    const me = this.players.find((p) => p.id === viewerId) || this.players[0];
    const opp = this.players.find((p) => p.id !== me.id) || this.players[1];

    return {
      boardSize: this.boardSize,
      phase: this.phase,
      turnNumber: this.turnNumber,
      currentPlayerId: this.currentPlayer.id,
      winnerId: this.winnerId,
      lastShot: this.lastShot,
      logs: this.logs.slice(-30),
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        isBot: p.isBot,
        ready: Boolean(p.ready),
        color: p.color,
        shipsRemaining: p.shipsRemaining,
        totalShips: p.ships.length
      })),
      myBoard: {
        grid: me.grid,
        ships: me.ships.map((s) => ({ id: s.id, name: s.name, size: s.size, hits: s.hits, sunk: s.sunk, cells: s.cells })),
        enemyShots: opp ? opp.shotsFired : createEmptyGrid()
      },
      enemyBoard: {
        shots: me.shotsFired,
        shipsSunk: opp ? opp.ships.filter((s) => s.sunk).map((s) => ({ id: s.id, name: s.name, size: s.size })) : [],
        shipsTotal: opp ? opp.ships.length : SHIPS.length,
        shipsRemaining: opp ? opp.shipsRemaining : 0
      }
    };
  }
}

module.exports = {
  FlotaGame,
  BOARD_SIZE,
  SHIPS,
  AVATAR_COLORS
};
