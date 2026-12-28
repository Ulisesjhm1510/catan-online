'use strict';

const ROWS = 6;
const COLS = 7;

const AVATAR_COLORS = [
  { id: 'red', hex: '#ef4444', name: 'Rojo' },
  { id: 'yellow', hex: '#facc15', name: 'Amarillo' }
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function createEmptyBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

function findDropRow(board, col) {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r][col] === null) return r;
  }
  return -1;
}

function findWinningCells(board, playerId) {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c] !== playerId) continue;
      for (const [dr, dc] of dirs) {
        const line = [[r, c]];
        for (let k = 1; k < 4; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || board[nr][nc] !== playerId) break;
          line.push([nr, nc]);
        }
        if (line.length === 4) return line;
      }
    }
  }
  return null;
}

class CuatroGame {
  constructor(playersInput) {
    const ordered = shuffle([...playersInput]);
    this.rows = ROWS;
    this.cols = COLS;
    this.board = createEmptyBoard();
    this.phase = 'playing'; // 'playing' | 'finished'
    this.currentPlayerIndex = 0;
    this.turnNumber = 1;
    this.winnerId = null;
    this.isDraw = false;
    this.winningCells = [];
    this.lastMove = null;
    this.logs = [];

    this.players = ordered.map((p, idx) => ({
      id: p.id,
      name: p.name,
      isBot: Boolean(p.isBot),
      color: p.color || AVATAR_COLORS[idx % AVATAR_COLORS.length],
      discIndex: idx
    }));

    this.addLog('🔴 ¡Comienza Cuatro Seguidas! Conecta 4 fichas seguidas para ganar.', 'turn');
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

  dropDisc(playerId, col) {
    this.assertTurn(playerId);
    const c = Number(col);
    if (!Number.isInteger(c) || c < 0 || c >= COLS) throw new Error('Columna inválida.');
    const r = findDropRow(this.board, c);
    if (r === -1) throw new Error('Esa columna está llena.');

    const p = this.currentPlayer;
    this.board[r][c] = p.id;
    this.lastMove = { row: r, col: c, playerId: p.id };
    this.addLog(`● ${p.name} dejó caer ficha en columna ${c + 1}.`, 'play');

    const winLine = findWinningCells(this.board, p.id);
    if (winLine) {
      this.phase = 'finished';
      this.winnerId = p.id;
      this.winningCells = winLine;
      this.addLog(`🏆 ¡${p.name} conectó 4 y ganó la partida!`, 'bonus');
      return { row: r, col: c, winnerId: p.id };
    }

    const full = this.board[0].every((cell) => cell !== null);
    if (full) {
      this.phase = 'finished';
      this.isDraw = true;
      this.addLog('🤝 ¡Empate! El tablero se llenó.', 'info');
      return { row: r, col: c, isDraw: true };
    }

    this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
    this.turnNumber += 1;
    return { row: r, col: c };
  }

  playBotTurn() {
    if (this.phase !== 'playing' || !this.currentPlayer.isBot) return null;
    const bot = this.currentPlayer;
    const opp = this.players.find((p) => p.id !== bot.id);
    const validCols = [];
    for (let c = 0; c < COLS; c++) {
      if (findDropRow(this.board, c) !== -1) validCols.push(c);
    }
    if (validCols.length === 0) return null;

    // 1. Winning move
    for (const c of validCols) {
      const r = findDropRow(this.board, c);
      this.board[r][c] = bot.id;
      const win = findWinningCells(this.board, bot.id);
      this.board[r][c] = null;
      if (win) return this.dropDisc(bot.id, c);
    }
    // 2. Block opponent winning move
    if (opp) {
      for (const c of validCols) {
        const r = findDropRow(this.board, c);
        this.board[r][c] = opp.id;
        const win = findWinningCells(this.board, opp.id);
        this.board[r][c] = null;
        if (win) return this.dropDisc(bot.id, c);
      }
    }
    // 3. Prefer center column
    const centerOrder = [3, 2, 4, 1, 5, 0, 6];
    const best = centerOrder.filter((c) => validCols.includes(c));
    const pick = Math.random() < 0.72 ? best[0] : validCols[Math.floor(Math.random() * validCols.length)];
    return this.dropDisc(bot.id, pick);
  }

  getStateFor() {
    return {
      rows: this.rows,
      cols: this.cols,
      board: this.board,
      phase: this.phase,
      turnNumber: this.turnNumber,
      currentPlayerId: this.currentPlayer.id,
      winnerId: this.winnerId,
      isDraw: this.isDraw,
      winningCells: this.winningCells,
      lastMove: this.lastMove,
      logs: this.logs.slice(-30),
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        isBot: p.isBot,
        color: p.color,
        discIndex: p.discIndex
      }))
    };
  }
}

module.exports = {
  CuatroGame,
  ROWS,
  COLS,
  AVATAR_COLORS
};
