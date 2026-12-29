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
  constructor(playersInput) {
    const ordered = shuffle([...playersInput]);
    this.boardSize = BOARD_SIZE;
    this.phase = 'playing'; // 'playing' | 'finished'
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
        color: p.color || AVATAR_COLORS[idx % AVATAR_COLORS.length],
        grid: layout.grid,
        ships: layout.ships,
        shotsFired: Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null)), // null | 'miss' | 'hit' | 'sunk'
        shipsRemaining: layout.ships.length
      };
    });

    this.addLog('⚓ ¡Comienza Flota en Llamas! Todos los barcos fueron posicionados al azar.', 'turn');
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
    if (this.phase !== 'playing') throw new Error('La partida ya terminó.');
    if (this.currentPlayer.id !== playerId) throw new Error('No es tu turno.');
  }

  randomizeFleet(playerId) {
    const p = this.players.find((x) => x.id === playerId);
    if (!p) throw new Error('Jugador no encontrado.');
    if (this.phase !== 'playing' || this.turnNumber > 2) {
      throw new Error('Solo puedes reacomodar tu flota antes de empezar a recibir fuego.');
    }
    const layout = placeShipsRandomly();
    p.grid = layout.grid;
    p.ships = layout.ships;
    p.shipsRemaining = layout.ships.length;
    this.addLog(`🔄 ${p.name} reacomodó su flota.`, 'info');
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

    // 1. Collect all unsunk 'hit' cells
    const hits = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (shots[r][c] === 'hit') hits.push([r, c]);
      }
    }

    if (hits.length > 0) {
      const hitSet = new Set(hits.map(([r, c]) => `${r},${c}`));
      const lineTargets = [];
      const adjTargets = [];

      for (const [r, c] of hits) {
        const hasH = hitSet.has(`${r},${c - 1}`) || hitSet.has(`${r},${c + 1}`);
        const hasV = hitSet.has(`${r - 1},${c}`) || hitSet.has(`${r + 1},${c}`);
        const dirs = hasH && !hasV
          ? [[0, -1], [0, 1]]
          : hasV && !hasH
            ? [[-1, 0], [1, 0]]
            : [[-1, 0], [1, 0], [0, -1], [0, 1]];

        for (const [dr, dc] of dirs) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && shots[nr][nc] === null) {
            if (hasH || hasV) lineTargets.push([nr, nc]);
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
        color: p.color,
        shipsRemaining: p.shipsRemaining,
        totalShips: p.ships.length
      })),
      myBoard: {
        grid: me.grid,
        ships: me.ships.map((s) => ({ id: s.id, name: s.name, size: s.size, hits: s.hits, sunk: s.sunk })),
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
