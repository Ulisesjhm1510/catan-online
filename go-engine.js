'use strict';

// Authoritative Go (Baduk / Weiqi) engine
// Supports 9x9 (default), 13x13, and 19x19 boards with captures, suicide rule, simple Ko, pass/double-pass end, and territory scoring + komi 6.5

const AVATAR_COLORS = [
  { id: 'black', hex: '#cbd5e1', name: 'Negras' },
  { id: 'white', hex: '#f8fafc', name: 'Blancas' }
];

const KOMI = 6.5;

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function boardHash(board) {
  return board.map((row) => row.map((c) => c || '.').join('')).join('/');
}

function cloneBoard(board) {
  return board.map((row) => [...row]);
}

function neighbors(size, r, c) {
  const out = [];
  if (r > 0) out.push([r - 1, c]);
  if (r < size - 1) out.push([r + 1, c]);
  if (c > 0) out.push([r, c - 1]);
  if (c < size - 1) out.push([r, c + 1]);
  return out;
}

function getGroupAndLiberties(board, r, c) {
  const size = board.length;
  const color = board[r][c];
  if (!color) return { stones: [], liberties: new Set() };
  const visited = new Set([`${r},${c}`]);
  const stack = [[r, c]];
  const stones = [];
  const liberties = new Set();

  while (stack.length > 0) {
    const [cr, cc] = stack.pop();
    stones.push([cr, cc]);
    for (const [nr, nc] of neighbors(size, cr, cc)) {
      const cell = board[nr][nc];
      if (cell === null) {
        liberties.add(`${nr},${nc}`);
      } else if (cell === color && !visited.has(`${nr},${nc}`)) {
        visited.add(`${nr},${nc}`);
        stack.push([nr, nc]);
      }
    }
  }
  return { stones, liberties };
}

function scoreTerritory(board, captures, komi = KOMI) {
  const size = board.length;
  const visited = new Set();
  let blackTerr = 0;
  let whiteTerr = 0;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r][c] !== null || visited.has(`${r},${c}`)) continue;
      const stack = [[r, c]];
      visited.add(`${r},${c}`);
      let count = 0;
      const borders = new Set();

      while (stack.length > 0) {
        const [cr, cc] = stack.pop();
        count += 1;
        for (const [nr, nc] of neighbors(size, cr, cc)) {
          const cell = board[nr][nc];
          if (cell === null) {
            const key = `${nr},${nc}`;
            if (!visited.has(key)) {
              visited.add(key);
              stack.push([nr, nc]);
            }
          } else {
            borders.add(cell);
          }
        }
      }

      if (borders.size === 1) {
        if (borders.has('b')) blackTerr += count;
        else if (borders.has('w')) whiteTerr += count;
      }
    }
  }

  const blackTotal = blackTerr + captures.b;
  const whiteTotal = whiteTerr + captures.w + komi;
  return { blackTerr, whiteTerr, blackTotal, whiteTotal, komi };
}

class GoGame {
  constructor(playersInput, size = 9) {
    const validSize = [9, 13, 19].includes(Number(size)) ? Number(size) : 9;
    this.size = validSize;
    this.board = Array.from({ length: this.size }, () => Array(this.size).fill(null));
    const ordered = shuffle([...playersInput]);
    this.players = ordered.map((p, idx) => ({
      id: p.id,
      name: p.name,
      isBot: Boolean(p.isBot),
      side: idx === 0 ? 'b' : 'w', // Black moves first in Go
      color: AVATAR_COLORS[idx]
    }));

    this.turn = 'b';
    this.phase = 'playing'; // 'playing' | 'finished'
    this.winnerId = null;
    this.captures = { b: 0, w: 0 };
    this.consecutivePasses = 0;
    this.previousBoardHash = null; // Simple Ko prevention
    this.lastMove = null; // { r, c, side } | { pass: true, side }
    this.moveCount = 0;
    this.score = null;
    this.logs = [];

    this.addLog(`⚫ ¡Comienza Go (${this.size}×${this.size})! Komi blancas: ${KOMI}.`, 'turn');
    this.addLog(`🎲 Sorteo: ${this.players[0].name} (Negras) vs ${this.players[1].name} (Blancas).`, 'turn');
  }

  get currentPlayer() {
    return this.players.find((p) => p.side === this.turn) || this.players[0];
  }

  addLog(text, type = 'info') {
    this.logs.push({ text, type, at: Date.now() });
    if (this.logs.length > 80) this.logs.shift();
  }

  simulateMove(side, r, c) {
    if (r < 0 || r >= this.size || c < 0 || c >= this.size) return null;
    if (this.board[r][c] !== null) return null;
    const opp = side === 'b' ? 'w' : 'b';
    const next = cloneBoard(this.board);
    next[r][c] = side;
    let capturedCount = 0;

    for (const [nr, nc] of neighbors(this.size, r, c)) {
      if (next[nr][nc] === opp) {
        const grp = getGroupAndLiberties(next, nr, nc);
        if (grp.liberties.size === 0) {
          for (const [sr, sc] of grp.stones) {
            next[sr][sc] = null;
            capturedCount += 1;
          }
        }
      }
    }

    const myGrp = getGroupAndLiberties(next, r, c);
    if (myGrp.liberties.size === 0 && capturedCount === 0) {
      return { illegal: 'suicidio' };
    }

    const hash = boardHash(next);
    if (this.previousBoardHash && hash === this.previousBoardHash) {
      return { illegal: 'ko' };
    }

    return { next, capturedCount, hash, liberties: myGrp.liberties.size };
  }

  playStone(playerId, r, c) {
    if (this.phase !== 'playing') throw new Error('La partida ya terminó.');
    const cur = this.currentPlayer;
    if (cur.id !== playerId) throw new Error('No es tu turno.');

    const row = Number(r);
    const col = Number(c);
    const sim = this.simulateMove(this.turn, row, col);
    if (!sim) throw new Error('Casilla ocupada o fuera del tablero.');
    if (sim.illegal === 'suicidio') throw new Error('Jugada ilegal (suicidio sin libertades).');
    if (sim.illegal === 'ko') throw new Error('Jugada ilegal (regla de Ko: no puedes repetir la posición anterior).');

    this.previousBoardHash = boardHash(this.board);
    this.board = sim.next;
    this.captures[this.turn] += sim.capturedCount;
    this.consecutivePasses = 0;
    this.lastMove = { r: row, c: col, side: this.turn };
    this.moveCount += 1;

    const colLabel = String.fromCharCode(65 + col);
    const capTxt = sim.capturedCount > 0 ? ` (capturó ${sim.capturedCount})` : '';
    this.addLog(`${this.turn === 'b' ? '⚫' : '⚪'} ${cur.name}: ${colLabel}${this.size - row}${capTxt}`, sim.capturedCount > 0 ? 'bonus' : 'play');

    this.turn = this.turn === 'b' ? 'w' : 'b';
    return { ok: true, captured: sim.capturedCount };
  }

  passTurn(playerId) {
    if (this.phase !== 'playing') throw new Error('La partida ya terminó.');
    const cur = this.currentPlayer;
    if (cur.id !== playerId) throw new Error('No es tu turno.');

    this.previousBoardHash = boardHash(this.board);
    this.consecutivePasses += 1;
    this.lastMove = { pass: true, side: this.turn };
    this.moveCount += 1;
    this.addLog(`⏭️ ${cur.name} pasó turno.`, 'info');

    if (this.consecutivePasses >= 2) {
      this.finishGame();
    } else {
      this.turn = this.turn === 'b' ? 'w' : 'b';
    }
    return { ok: true, finished: this.phase === 'finished' };
  }

  finishGame() {
    this.phase = 'finished';
    this.score = scoreTerritory(this.board, this.captures, KOMI);
    const winnerSide = this.score.blackTotal > this.score.whiteTotal ? 'b' : 'w';
    const winner = this.players.find((p) => p.side === winnerSide);
    this.winnerId = winner ? winner.id : null;
    this.addLog(
      `🏆 Fin del partido — Negras: ${this.score.blackTotal} pts | Blancas: ${this.score.whiteTotal} pts (komi ${KOMI}). ¡Gana ${winner ? winner.name : ''}!`,
      'bonus'
    );
  }

  resign(playerId) {
    if (this.phase !== 'playing') return;
    const loser = this.players.find((p) => p.id === playerId);
    const winner = this.players.find((p) => p.id !== playerId);
    if (!loser || !winner) return;
    this.phase = 'finished';
    this.winnerId = winner.id;
    this.score = scoreTerritory(this.board, this.captures, KOMI);
    this.addLog(`🏳️ ${loser.name} se rindió. Gana ${winner.name}.`, 'bonus');
  }

  playBotTurn() {
    if (this.phase !== 'playing' || !this.currentPlayer.isBot) return null;
    const bot = this.currentPlayer;
    const mySide = this.turn;
    const oppSide = mySide === 'b' ? 'w' : 'b';

    if (this.lastMove && this.lastMove.pass && this.moveCount >= Math.min(24, this.size * 2)) {
      return this.passTurn(bot.id);
    }

    // Identify own groups in atari (1 liberty) and opponent groups in atari / 2 liberties
    const savePoints = new Map();
    const attackPoints = new Map();
    const seen = new Set();
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        const side = this.board[r][c];
        if (!side || seen.has(`${r},${c}`)) continue;
        const grp = getGroupAndLiberties(this.board, r, c);
        for (const [gr, gc] of grp.stones) seen.add(`${gr},${gc}`);
        const libs = Array.from(grp.liberties);
        if (side === mySide && libs.length === 1) {
          savePoints.set(libs[0], (savePoints.get(libs[0]) || 0) + grp.stones.length);
        } else if (side === oppSide && libs.length <= 2) {
          for (const lb of libs) {
            const val = libs.length === 1 ? (24 + grp.stones.length * 8) : (7 + grp.stones.length * 2);
            attackPoints.set(lb, (attackPoints.get(lb) || 0) + val);
          }
        }
      }
    }

    const starCoords = this.size === 9 ? [2, 4, 6] : this.size === 13 ? [3, 6, 9] : [3, 9, 15];
    const starSet = new Set();
    for (const sr of starCoords) for (const sc of starCoords) starSet.add(`${sr},${sc}`);

    const candidates = [];
    const mid = (this.size - 1) / 2;
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        if (this.board[r][c] !== null) continue;
        const sim = this.simulateMove(mySide, r, c);
        if (!sim || sim.illegal) continue;

        const key = `${r},${c}`;
        let score = Math.random() * 0.9;

        // Capture opponent stones
        if (sim.capturedCount > 0) score += 26 + sim.capturedCount * 10;

        // Save own group in atari (only if move actually gives >1 liberties)
        if (savePoints.has(key)) {
          if (sim.liberties >= 2 || sim.capturedCount > 0) {
            score += 22 + savePoints.get(key) * 6;
          } else {
            score -= 8; // pointless ladder/self-atari
          }
        }

        // Attack opponent low-liberty group
        if (attackPoints.has(key) && sim.liberties >= 2) {
          score += attackPoints.get(key);
        }

        // Avoid self-atari unless capturing
        if (sim.liberties === 1 && sim.capturedCount === 0) score -= 22;

        // Opening star points / 3rd-4th line preference
        if (this.moveCount < this.size * 2 && starSet.has(key)) score += 5.5;
        const distEdge = Math.min(r, c, this.size - 1 - r, this.size - 1 - c);
        if (distEdge === 0) score -= 3.5;
        else if (distEdge === 2 || distEdge === 3) score += 2.2;

        // Local shape / contact with existing stones
        const adj = neighbors(this.size, r, c);
        let ownAdj = 0;
        let oppAdj = 0;
        for (const [nr, nc] of adj) {
          if (this.board[nr][nc] === mySide) ownAdj++;
          else if (this.board[nr][nc] === oppSide) oppAdj++;
        }
        if (oppAdj > 0 && sim.liberties >= 2) score += oppAdj * 1.9;
        if (ownAdj > 0 && ownAdj < adj.length) score += ownAdj * 1.1;

        // Never fill own true eye
        if (ownAdj === adj.length && sim.capturedCount === 0) score -= 40;

        // Slight center bias
        const dist = Math.abs(r - mid) + Math.abs(c - mid);
        score += Math.max(0, this.size - dist) * 0.15;

        candidates.push({ r, c, score });
      }
    }

    if (candidates.length === 0) return this.passTurn(bot.id);
    candidates.sort((a, b) => b.score - a.score);
    if (candidates[0].score < -5) return this.passTurn(bot.id);
    return this.playStone(bot.id, candidates[0].r, candidates[0].c);
  }

  getStateFor(viewerId) {
    const me = this.players.find((p) => p.id === viewerId);
    return {
      size: this.size,
      board: this.board,
      turn: this.turn,
      currentPlayerId: this.currentPlayer.id,
      phase: this.phase,
      winnerId: this.winnerId,
      captures: this.captures,
      komi: KOMI,
      consecutivePasses: this.consecutivePasses,
      lastMove: this.lastMove,
      moveCount: this.moveCount,
      score: this.score,
      yourSide: me ? me.side : 'b',
      players: this.players.map((p) => ({
        id: p.id, name: p.name, isBot: p.isBot, side: p.side, color: p.color
      })),
      logs: this.logs.slice(-40)
    };
  }
}

module.exports = {
  GoGame,
  AVATAR_COLORS,
  KOMI
};
