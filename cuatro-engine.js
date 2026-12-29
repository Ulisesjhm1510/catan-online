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
  constructor(playersInput, opts = {}) {
    const ordered = shuffle([...playersInput]);
    this.rows = ROWS;
    this.cols = COLS;
    this.botLevel = ['easy', 'medium', 'hard'].includes(opts.botLevel) ? opts.botLevel : 'medium';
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
    const botId = this.currentPlayer.id;
    const opp = this.players.find((p) => p.id !== botId);
    const oppId = opp ? opp.id : '__opp__';
    const centerOrder = [3, 2, 4, 1, 5, 0, 6];

    const getValidCols = (b) => centerOrder.filter((c) => findDropRow(b, c) !== -1);
    const validCols = getValidCols(this.board);
    if (validCols.length === 0) return null;

    // Easy: occasional win/block, mostly relaxed random play
    if (this.botLevel === 'easy') {
      if (Math.random() < 0.65) {
        for (const c of validCols) {
          const r = findDropRow(this.board, c);
          this.board[r][c] = botId;
          const win = findWinningCells(this.board, botId);
          this.board[r][c] = null;
          if (win) return this.dropDisc(botId, c);
        }
      }
      if (Math.random() < 0.45) {
        for (const c of validCols) {
          const r = findDropRow(this.board, c);
          this.board[r][c] = oppId;
          const win = findWinningCells(this.board, oppId);
          this.board[r][c] = null;
          if (win) return this.dropDisc(botId, c);
        }
      }
      const pick = validCols[Math.floor(Math.random() * validCols.length)];
      return this.dropDisc(botId, pick);
    }

    const scoreWindow = (cells) => {
      let botC = 0; let oppC = 0; let emptyC = 0;
      for (const v of cells) {
        if (v === botId) botC++;
        else if (v === oppId) oppC++;
        else emptyC++;
      }
      if (botC === 4) return 10000;
      if (oppC === 4) return -10000;
      if (botC === 3 && emptyC === 1) return 18;
      if (botC === 2 && emptyC === 2) return 4;
      if (oppC === 3 && emptyC === 1) return -22;
      if (oppC === 2 && emptyC === 2) return -3;
      return 0;
    };

    const evaluate = (b) => {
      let total = 0;
      for (let r = 0; r < ROWS; r++) {
        if (b[r][3] === botId) total += 4;
        else if (b[r][3] === oppId) total -= 4;
      }
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c <= COLS - 4; c++) {
          total += scoreWindow([b[r][c], b[r][c + 1], b[r][c + 2], b[r][c + 3]]);
        }
      }
      for (let c = 0; c < COLS; c++) {
        for (let r = 0; r <= ROWS - 4; r++) {
          total += scoreWindow([b[r][c], b[r + 1][c], b[r + 2][c], b[r + 3][c]]);
        }
      }
      for (let r = 0; r <= ROWS - 4; r++) {
        for (let c = 0; c <= COLS - 4; c++) {
          total += scoreWindow([b[r][c], b[r + 1][c + 1], b[r + 2][c + 2], b[r + 3][c + 3]]);
          total += scoreWindow([b[r + 3][c], b[r + 2][c + 1], b[r + 1][c + 2], b[r][c + 3]]);
        }
      }
      return total;
    };

    const minimax = (b, depth, alpha, beta, maximizing) => {
      if (findWinningCells(b, botId)) return 50000 + depth * 100;
      if (findWinningCells(b, oppId)) return -50000 - depth * 100;
      const valid = getValidCols(b);
      if (valid.length === 0) return 0;
      if (depth === 0) return evaluate(b);

      if (maximizing) {
        let best = -Infinity;
        for (const c of valid) {
          const r = findDropRow(b, c);
          b[r][c] = botId;
          const val = minimax(b, depth - 1, alpha, beta, false);
          b[r][c] = null;
          if (val > best) best = val;
          if (best > alpha) alpha = best;
          if (alpha >= beta) break;
        }
        return best;
      } else {
        let best = Infinity;
        for (const c of valid) {
          const r = findDropRow(b, c);
          b[r][c] = oppId;
          const val = minimax(b, depth - 1, alpha, beta, true);
          b[r][c] = null;
          if (val < best) best = val;
          if (best < beta) beta = best;
          if (alpha >= beta) break;
        }
        return best;
      }
    };

    const searchDepth = this.botLevel === 'hard' ? 4 : 1;
    const noise = this.botLevel === 'hard' ? 0.4 : 14;

    let bestCol = validCols[0];
    let bestScore = -Infinity;
    for (const c of validCols) {
      const r = findDropRow(this.board, c);
      this.board[r][c] = botId;
      const val = minimax(this.board, searchDepth, -Infinity, Infinity, false) + (Math.random() * noise);
      this.board[r][c] = null;
      if (val > bestScore) {
        bestScore = val;
        bestCol = c;
      }
    }
    return this.dropDisc(botId, bestCol);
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
