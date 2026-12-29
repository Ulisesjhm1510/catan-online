'use strict';

const BINGO_COLORS = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#a855f7', '#ec4899'];
const LETTERS = ['B', 'I', 'N', 'G', 'O'];

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function ballLetter(num) {
  if (num <= 15) return 'B';
  if (num <= 30) return 'I';
  if (num <= 45) return 'N';
  if (num <= 60) return 'G';
  return 'O';
}

function generateCard() {
  // 5x5 grid indexed as grid[row][col]
  const cols = [];
  for (let c = 0; c < 5; c++) {
    const min = c * 15 + 1;
    const pool = [];
    for (let n = min; n < min + 15; n++) pool.push(n);
    cols.push(shuffle(pool).slice(0, 5));
  }
  const grid = Array.from({ length: 5 }, (_, r) =>
    Array.from({ length: 5 }, (_, c) => (r === 2 && c === 2 ? 0 : cols[c][r]))
  );
  return grid;
}

function createInitialMarked() {
  const m = Array.from({ length: 5 }, () => Array(5).fill(false));
  m[2][2] = true; // Center FREE star
  return m;
}

function checkWinPattern(marked, mode) {
  if (mode === 'carton_lleno') {
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        if (!marked[r][c]) return null;
      }
    }
    const cells = [];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) cells.push([r, c]);
    return { pattern: 'Cartón Lleno', cells };
  }

  if (mode === 'cuatro_esquinas') {
    if (marked[0][0] && marked[0][4] && marked[4][0] && marked[4][4]) {
      return { pattern: '4 Esquinas', cells: [[0, 0], [0, 4], [4, 0], [4, 4]] };
    }
    const diag1 = [0, 1, 2, 3, 4].every((i) => marked[i][i]);
    const diag2 = [0, 1, 2, 3, 4].every((i) => marked[i][4 - i]);
    if (diag1 && diag2) {
      return {
        pattern: 'Cruz X',
        cells: [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4], [0, 4], [1, 3], [3, 1], [4, 0]]
      };
    }
    return null;
  }

  // Default: 'linea' (any row, col, or diagonal)
  for (let r = 0; r < 5; r++) {
    if ([0, 1, 2, 3, 4].every((c) => marked[r][c])) {
      return { pattern: `Fila ${r + 1}`, cells: [0, 1, 2, 3, 4].map((c) => [r, c]) };
    }
  }
  for (let c = 0; c < 5; c++) {
    if ([0, 1, 2, 3, 4].every((r) => marked[r][c])) {
      return { pattern: `Columna ${LETTERS[c]}`, cells: [0, 1, 2, 3, 4].map((r) => [r, c]) };
    }
  }
  if ([0, 1, 2, 3, 4].every((i) => marked[i][i])) {
    return { pattern: 'Diagonal', cells: [0, 1, 2, 3, 4].map((i) => [i, i]) };
  }
  if ([0, 1, 2, 3, 4].every((i) => marked[i][4 - i])) {
    return { pattern: 'Diagonal', cells: [0, 1, 2, 3, 4].map((i) => [i, 4 - i]) };
  }
  return null;
}

function computeProgress(marked, mode) {
  if (mode === 'carton_lleno') {
    let count = 0;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (marked[r][c]) count++;
    return { current: count, target: 25 };
  }
  if (mode === 'cuatro_esquinas') {
    const corners = [marked[0][0], marked[0][4], marked[4][0], marked[4][4]].filter(Boolean).length;
    return { current: corners, target: 4 };
  }
  // Best line progress out of 5
  let best = 0;
  for (let r = 0; r < 5; r++) {
    let n = 0;
    for (let c = 0; c < 5; c++) if (marked[r][c]) n++;
    if (n > best) best = n;
  }
  for (let c = 0; c < 5; c++) {
    let n = 0;
    for (let r = 0; r < 5; r++) if (marked[r][c]) n++;
    if (n > best) best = n;
  }
  let d1 = 0, d2 = 0;
  for (let i = 0; i < 5; i++) {
    if (marked[i][i]) d1++;
    if (marked[i][4 - i]) d2++;
  }
  best = Math.max(best, d1, d2);
  return { current: best, target: 5 };
}

class BingoGame {
  constructor(players, options = {}) {
    if (!Array.isArray(players) || players.length < 1 || players.length > 6) {
      throw new Error('Bingo requiere entre 1 y 6 jugadores.');
    }
    this.mode = ['linea', 'cuatro_esquinas', 'carton_lleno'].includes(options.mode) ? options.mode : 'linea';
    this.speed = options.speed === 'turbo' ? 'turbo' : 'normal';
    this.botLevel = ['easy', 'medium', 'hard'].includes(options.botLevel) ? options.botLevel : 'medium';

    const deck = [];
    for (let n = 1; n <= 75; n++) deck.push(n);
    this.remainingBalls = shuffle(deck);
    this.calledBalls = [];
    this.calledSet = new Set();
    this.currentBall = null;

    this.players = players.map((p, idx) => ({
      id: p.id,
      name: p.name,
      isBot: Boolean(p.isBot),
      color: p.color || BINGO_COLORS[idx % BINGO_COLORS.length],
      card: generateCard(),
      marked: createInitialMarked(),
      autoMark: false,
      penaltyUntil: 0
    }));

    this.phase = 'playing'; // 'playing' | 'finished'
    this.winnerId = null;
    this.winnerName = null;
    this.winPattern = null;
    this.winningCells = [];
    this.startedAt = Date.now();
    this.log = [`🎱 ¡Comienza Bingo Royale (${this.getModeLabel()})!`];
  }

  getModeLabel() {
    if (this.mode === 'carton_lleno') return 'Cartón Lleno';
    if (this.mode === 'cuatro_esquinas') return '4 Esquinas / X';
    return 'Línea Clásica';
  }

  getDrawIntervalMs() {
    return this.speed === 'turbo' ? 2000 : 3400;
  }

  _pushLog(text) {
    this.log.push(text);
    if (this.log.length > 50) this.log.shift();
  }

  drawNextBall() {
    if (this.phase !== 'playing') return null;
    if (this.remainingBalls.length === 0) {
      this.phase = 'finished';
      this._pushLog('🎱 Se agotaron las 75 balotas sin ganador.');
      return null;
    }

    const num = this.remainingBalls.pop();
    const letter = ballLetter(num);
    this.currentBall = { num, letter, label: `${letter}-${num}`, at: Date.now() };
    this.calledBalls.push(num);
    this.calledSet.add(num);

    // Auto-mark for humans who enabled auto-mark
    for (const p of this.players) {
      if (!p.isBot && p.autoMark) {
        this._markNumberOnCard(p, num);
      }
    }

    // Bots mark numbers according to difficulty
    for (const p of this.players) {
      if (!p.isBot) continue;
      const missChance = this.botLevel === 'easy' ? 0.25 : this.botLevel === 'medium' ? 0.08 : 0;
      if (Math.random() >= missChance) {
        this._markNumberOnCard(p, num);
      }
      // Check if bot can claim Bingo
      const win = checkWinPattern(p.marked, this.mode);
      if (win) {
        const claimChance = this.botLevel === 'easy' ? 0.55 : this.botLevel === 'medium' ? 0.85 : 1.0;
        if (Math.random() <= claimChance) {
          this._declareWinner(p, win);
          break;
        }
      }
    }

    return this.currentBall;
  }

  _markNumberOnCard(player, num) {
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        if (player.card[r][c] === num) {
          player.marked[r][c] = true;
          return true;
        }
      }
    }
    return false;
  }

  toggleMark(playerId, row, col) {
    if (this.phase !== 'playing') throw new Error('La partida ya terminó.');
    const player = this.players.find((p) => p.id === playerId);
    if (!player) throw new Error('Jugador no encontrado.');
    const r = Number(row);
    const c = Number(col);
    if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r > 4 || c < 0 || c > 4) {
      throw new Error('Casilla inválida.');
    }
    if (r === 2 && c === 2) return { marked: true };
    const val = player.card[r][c];
    if (!this.calledSet.has(val)) {
      throw new Error(`El número ${ballLetter(val)}-${val} aún no ha salido.`);
    }
    player.marked[r][c] = !player.marked[r][c];
    return { marked: player.marked[r][c], num: val };
  }

  setAutoMark(playerId, enabled) {
    const player = this.players.find((p) => p.id === playerId);
    if (!player) return;
    player.autoMark = Boolean(enabled);
    if (player.autoMark) {
      for (const n of this.calledBalls) {
        this._markNumberOnCard(player, n);
      }
    }
  }

  claimBingo(playerId) {
    if (this.phase !== 'playing') throw new Error('La partida ya terminó.');
    const player = this.players.find((p) => p.id === playerId);
    if (!player) throw new Error('Jugador no encontrado.');
    const now = Date.now();
    if (player.penaltyUntil > now) {
      const secs = Math.ceil((player.penaltyUntil - now) / 1000);
      throw new Error(`Espera ${secs}s antes de gritar Bingo de nuevo.`);
    }

    // Verify every marked cell is actually in calledSet (or FREE center)
    const verifiedMarked = Array.from({ length: 5 }, (_, r) =>
      Array.from({ length: 5 }, (_, c) => {
        if (r === 2 && c === 2) return true;
        return Boolean(player.marked[r][c] && this.calledSet.has(player.card[r][c]));
      })
    );

    const win = checkWinPattern(verifiedMarked, this.mode);
    if (!win) {
      player.penaltyUntil = now + 3000;
      this._pushLog(`❌ ${player.name} gritó ¡BINGO! en falso (3s de espera).`);
      throw new Error(`Aún no completas "${this.getModeLabel()}". ¡Marca los números que ya salieron!`);
    }

    this._declareWinner(player, win);
    return { won: true, pattern: win.pattern };
  }

  _declareWinner(player, win) {
    this.phase = 'finished';
    this.winnerId = player.id;
    this.winnerName = player.name;
    this.winPattern = win.pattern;
    this.winningCells = win.cells;
    this._pushLog(`🏆 ¡BINGO! ${player.name} ganó con ${win.pattern} en ${this.calledBalls.length} balotas.`);
  }

  getStateFor(viewerId) {
    const me = this.players.find((p) => p.id === viewerId) || this.players[0];
    const myWinReady = me ? Boolean(checkWinPattern(me.marked, this.mode)) : false;
    return {
      phase: this.phase,
      mode: this.mode,
      modeLabel: this.getModeLabel(),
      speed: this.speed,
      botLevel: this.botLevel,
      currentBall: this.currentBall,
      calledBalls: this.calledBalls,
      remainingCount: this.remainingBalls.length,
      winnerId: this.winnerId,
      winnerName: this.winnerName,
      winPattern: this.winPattern,
      winningCells: this.winningCells,
      myCard: me ? me.card : null,
      myMarked: me ? me.marked : null,
      myAutoMark: me ? me.autoMark : false,
      myWinReady,
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        isBot: p.isBot,
        color: p.color,
        progress: computeProgress(p.marked, this.mode)
      })),
      log: this.log.slice(-30)
    };
  }
}

module.exports = {
  BingoGame,
  BINGO_COLORS,
  ballLetter
};
