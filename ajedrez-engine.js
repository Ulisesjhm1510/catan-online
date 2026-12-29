'use strict';

// Authoritative Chess & Chess960 (Fischer Random) engine

const AVATAR_COLORS = [
  { id: 'white', hex: '#f8fafc', name: 'Blancas' },
  { id: 'black', hex: '#94a3b8', name: 'Negras' }
];

const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const PIECE_NAMES = {
  k: 'Rey', q: 'Dama', r: 'Torre', b: 'Alfil', n: 'Caballo', p: 'Peón'
};
const FILES = 'abcdefgh';

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateChess960BackRank() {
  const rank = Array(8).fill(null);
  // 1. Bishops on opposite colors
  const lightSquares = [1, 3, 5, 7];
  const darkSquares = [0, 2, 4, 6];
  rank[lightSquares[Math.floor(Math.random() * 4)]] = 'b';
  rank[darkSquares[Math.floor(Math.random() * 4)]] = 'b';

  // 2. Queen on random empty square
  const empty1 = () => rank.map((v, i) => (v === null ? i : -1)).filter((i) => i !== -1);
  const qOpts = empty1();
  rank[qOpts[Math.floor(Math.random() * qOpts.length)]] = 'q';

  // 3. Two knights on random empty squares
  for (let k = 0; k < 2; k++) {
    const nOpts = empty1();
    rank[nOpts[Math.floor(Math.random() * nOpts.length)]] = 'n';
  }

  // 4. Rook - King - Rook in remaining 3 squares
  const rem = empty1();
  rank[rem[0]] = 'r';
  rank[rem[1]] = 'k';
  rank[rem[2]] = 'r';
  return rank;
}

function cloneBoard(board) {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

function findKing(board, color) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color && p.type === 'k') return { r, c };
    }
  }
  return null;
}

function isSquareAttacked(board, targetR, targetC, byColor) {
  // Pawns
  const pawnDir = byColor === 'w' ? 1 : -1; // pawn attacking targetR comes from targetR + pawnDir
  const pr = targetR + pawnDir;
  if (pr >= 0 && pr < 8) {
    for (const dc of [-1, 1]) {
      const pc = targetC + dc;
      if (pc >= 0 && pc < 8) {
        const p = board[pr][pc];
        if (p && p.color === byColor && p.type === 'p') return true;
      }
    }
  }
  // Knights
  const kMoves = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  for (const [dr, dc] of kMoves) {
    const nr = targetR + dr;
    const nc = targetC + dc;
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr][nc];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }
  // King
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = targetR + dr;
      const nc = targetC + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = board[nr][nc];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
  }
  // Orthogonal (rook / queen)
  const ortho = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of ortho) {
    let nr = targetR + dr;
    let nc = targetC + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }
  // Diagonal (bishop / queen)
  const diag = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (const [dr, dc] of diag) {
    let nr = targetR + dr;
    let nc = targetC + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }
  return false;
}

function inCheck(board, color) {
  const k = findKing(board, color);
  if (!k) return false;
  return isSquareAttacked(board, k.r, k.c, color === 'w' ? 'b' : 'w');
}

function isInsufficientMaterial(board) {
  const minors = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.type === 'k') continue;
      if (p.type === 'p' || p.type === 'r' || p.type === 'q') return false;
      minors.push({ type: p.type, color: p.color, sqColor: (r + c) % 2 });
    }
  }
  if (minors.length <= 1) return true; // K vs K, K+B vs K, K+N vs K
  if (minors.length === 2 && minors[0].type === 'b' && minors[1].type === 'b' && minors[0].sqColor === minors[1].sqColor) {
    return true;
  }
  return false;
}

class AjedrezGame {
  constructor(playersInput, mode = 'classic') {
    this.mode = mode === '960' ? '960' : 'classic';
    const ordered = shuffle([...playersInput]);
    this.players = ordered.map((p, idx) => ({
      id: p.id,
      name: p.name,
      isBot: Boolean(p.isBot),
      side: idx === 0 ? 'w' : 'b',
      color: AVATAR_COLORS[idx]
    }));

    this.board = Array.from({ length: 8 }, () => Array(8).fill(null));
    const backRank = this.mode === '960'
      ? generateChess960BackRank()
      : ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];

    this.backRank = backRank;
    for (let c = 0; c < 8; c++) {
      this.board[0][c] = { type: backRank[c], color: 'b' };
      this.board[1][c] = { type: 'p', color: 'b' };
      this.board[6][c] = { type: 'p', color: 'w' };
      this.board[7][c] = { type: backRank[c], color: 'w' };
    }

    const kingStartCol = backRank.indexOf('k');
    const qRookStartCol = backRank.indexOf('r');
    const kRookStartCol = backRank.lastIndexOf('r');

    this.castling = {
      w: { k: true, q: true, kingCol: kingStartCol, kRookCol: kRookStartCol, qRookCol: qRookStartCol },
      b: { k: true, q: true, kingCol: kingStartCol, kRookCol: kRookStartCol, qRookCol: qRookStartCol }
    };

    this.enPassant = null; // { r, c } target square
    this.turn = 'w';
    this.phase = 'playing'; // 'playing' | 'finished'
    this.winnerId = null;
    this.isDraw = false;
    this.drawReason = null;
    this.lastMove = null;
    this.moveCount = 0;
    this.halfMoveClock = 0;
    this.captured = { w: [], b: [] }; // pieces captured BY white / BY black
    this.logs = [];

    const modeLabel = this.mode === '960' ? 'Ajedrez 960' : 'Ajedrez Clásico';
    this.addLog(`♟️ ¡Comienza ${modeLabel}!`, 'turn');
    this.addLog(`🎲 Sorteo: ${this.players[0].name} (Blancas) vs ${this.players[1].name} (Negras).`, 'turn');
    if (this.mode === '960') {
      this.addLog(`🔀 Posición inicial: ${backRank.map((t) => t.toUpperCase()).join('')}.`, 'info');
    }
  }

  get currentPlayer() {
    return this.players.find((p) => p.side === this.turn) || this.players[0];
  }

  addLog(text, type = 'info') {
    this.logs.push({ text, type, at: Date.now() });
    if (this.logs.length > 80) this.logs.shift();
  }

  getCastleMove(color, wing) {
    const cr = this.castling[color];
    if (!cr || !cr[wing]) return null;
    const row = color === 'w' ? 7 : 0;
    const kFrom = cr.kingCol;
    const rFrom = wing === 'k' ? cr.kRookCol : cr.qRookCol;
    const kTo = wing === 'k' ? 6 : 2;
    const rTo = wing === 'k' ? 5 : 3;

    const kPiece = this.board[row][kFrom];
    const rPiece = this.board[row][rFrom];
    if (!kPiece || kPiece.type !== 'k' || kPiece.color !== color) return null;
    if (!rPiece || rPiece.type !== 'r' || rPiece.color !== color) return null;

    // All squares between min/max of king/rook start and destinations must be empty (except king and rook themselves)
    const minC = Math.min(kFrom, rFrom, kTo, rTo);
    const maxC = Math.max(kFrom, rFrom, kTo, rTo);
    for (let c = minC; c <= maxC; c++) {
      if (c === kFrom || c === rFrom) continue;
      if (this.board[row][c] !== null) return null;
    }

    // King must not be in check, nor pass through or land on an attacked square
    const opp = color === 'w' ? 'b' : 'w';
    const step = kTo >= kFrom ? 1 : -1;
    for (let c = kFrom; c !== kTo + step; c += step) {
      if (isSquareAttacked(this.board, row, c, opp)) return null;
    }

    return {
      fromR: row,
      fromC: kFrom,
      toR: row,
      toC: kTo,
      castle: wing,
      rookFromC: rFrom,
      rookToC: rTo
    };
  }

  generatePseudoMoves(color) {
    const moves = [];
    const dir = color === 'w' ? -1 : 1;
    const startRow = color === 'w' ? 6 : 1;
    const promoRow = color === 'w' ? 0 : 7;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (!p || p.color !== color) continue;

        if (p.type === 'p') {
          const r1 = r + dir;
          if (r1 >= 0 && r1 < 8 && !this.board[r1][c]) {
            if (r1 === promoRow) {
              moves.push({ fromR: r, fromC: c, toR: r1, toC: c, promo: 'q' });
            } else {
              moves.push({ fromR: r, fromC: c, toR: r1, toC: c });
              const r2 = r + dir * 2;
              if (r === startRow && !this.board[r2][c]) {
                moves.push({ fromR: r, fromC: c, toR: r2, toC: c, doublePawn: true });
              }
            }
          }
          for (const dc of [-1, 1]) {
            const nc = c + dc;
            if (r1 >= 0 && r1 < 8 && nc >= 0 && nc < 8) {
              const target = this.board[r1][nc];
              if (target && target.color !== color) {
                if (r1 === promoRow) {
                  moves.push({ fromR: r, fromC: c, toR: r1, toC: nc, promo: 'q' });
                } else {
                  moves.push({ fromR: r, fromC: c, toR: r1, toC: nc });
                }
              } else if (this.enPassant && this.enPassant.r === r1 && this.enPassant.c === nc) {
                moves.push({ fromR: r, fromC: c, toR: r1, toC: nc, enPassant: true });
              }
            }
          }
        } else if (p.type === 'n') {
          const deltas = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
          for (const [dr, dc] of deltas) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
              const t = this.board[nr][nc];
              if (!t || t.color !== color) moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
            }
          }
        } else if (p.type === 'k') {
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (dr === 0 && dc === 0) continue;
              const nr = r + dr;
              const nc = c + dc;
              if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
                const t = this.board[nr][nc];
                if (!t || t.color !== color) moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
              }
            }
          }
        } else {
          const dirs = [];
          if (p.type === 'r' || p.type === 'q') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
          if (p.type === 'b' || p.type === 'q') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
          for (const [dr, dc] of dirs) {
            let nr = r + dr;
            let nc = c + dc;
            while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
              const t = this.board[nr][nc];
              if (!t) {
                moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
              } else {
                if (t.color !== color) moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
                break;
              }
              nr += dr;
              nc += dc;
            }
          }
        }
      }
    }

    const kCastle = this.getCastleMove(color, 'k');
    if (kCastle) moves.push(kCastle);
    const qCastle = this.getCastleMove(color, 'q');
    if (qCastle) moves.push(qCastle);

    return moves;
  }

  applyMoveToBoard(board, move, promotionType = 'q') {
    const next = cloneBoard(board);
    const piece = next[move.fromR][move.fromC];
    if (!piece) return next;

    if (move.castle) {
      const row = move.fromR;
      const rook = next[row][move.rookFromC];
      next[row][move.fromC] = null;
      next[row][move.rookFromC] = null;
      next[row][move.toC] = piece;
      next[row][move.rookToC] = rook;
      return next;
    }

    next[move.fromR][move.fromC] = null;
    if (move.enPassant) {
      next[move.fromR][move.toC] = null;
    }
    const finalType = move.promo ? (['q', 'r', 'b', 'n'].includes(promotionType) ? promotionType : 'q') : piece.type;
    next[move.toR][move.toC] = { type: finalType, color: piece.color };
    return next;
  }

  getLegalMoves(color = this.turn) {
    const pseudo = this.generatePseudoMoves(color);
    return pseudo.filter((mv) => {
      if (mv.castle) return true; // already checked check/path
      const next = this.applyMoveToBoard(this.board, mv);
      return !inCheck(next, color);
    });
  }

  movePiece(playerId, fromR, fromC, toR, toC, promotion = 'q') {
    if (this.phase !== 'playing') throw new Error('La partida ya terminó.');
    const cur = this.currentPlayer;
    if (cur.id !== playerId) throw new Error('No es tu turno.');

    const fr = Number(fromR);
    const fc = Number(fromC);
    const tr = Number(toR);
    const tc = Number(toC);
    const legal = this.getLegalMoves(this.turn);
    const mv = legal.find((m) => m.fromR === fr && m.fromC === fc && m.toR === tr && m.toC === tc);
    if (!mv) throw new Error('Movimiento ilegal.');

    const movingPiece = this.board[fr][fc];
    let capturedPiece = mv.castle ? null : this.board[tr][tc];
    if (mv.enPassant) {
      capturedPiece = this.board[fr][tc];
    }

    this.board = this.applyMoveToBoard(this.board, mv, promotion);

    if (capturedPiece) {
      this.captured[this.turn].push(capturedPiece.type);
      this.halfMoveClock = 0;
    } else if (movingPiece.type === 'p') {
      this.halfMoveClock = 0;
    } else {
      this.halfMoveClock += 1;
    }

    // Update castling rights
    const cr = this.castling[this.turn];
    if (movingPiece.type === 'k') {
      cr.k = false;
      cr.q = false;
    }
    if (movingPiece.type === 'r') {
      const homeRow = this.turn === 'w' ? 7 : 0;
      if (fr === homeRow && fc === cr.kRookCol) cr.k = false;
      if (fr === homeRow && fc === cr.qRookCol) cr.q = false;
    }
    // Capturing opponent rook removes castling right on that wing
    const opp = this.turn === 'w' ? 'b' : 'w';
    const oppCr = this.castling[opp];
    const oppRow = opp === 'w' ? 7 : 0;
    if (tr === oppRow && tc === oppCr.kRookCol) oppCr.k = false;
    if (tr === oppRow && tc === oppCr.qRookCol) oppCr.q = false;

    // En passant square
    if (mv.doublePawn) {
      this.enPassant = { r: (fr + tr) / 2, c: fc };
    } else {
      this.enPassant = null;
    }

    const fromSq = `${FILES[fc]}${8 - fr}`;
    const toSq = `${FILES[tc]}${8 - tr}`;
    let note;
    if (mv.castle === 'k') note = 'O-O';
    else if (mv.castle === 'q') note = 'O-O-O';
    else note = `${PIECE_NAMES[movingPiece.type]} ${fromSq}${capturedPiece ? '×' : '→'}${toSq}${mv.promo ? `=${String(promotion).toUpperCase()}` : ''}`;

    this.lastMove = { fromR: fr, fromC: fc, toR: tr, toC: tc, side: this.turn };
    this.moveCount += 1;

    this.turn = opp;
    const oppInCheck = inCheck(this.board, opp);
    const oppLegal = this.getLegalMoves(opp);

    if (oppLegal.length === 0) {
      this.phase = 'finished';
      if (oppInCheck) {
        this.winnerId = cur.id;
        this.addLog(`${cur.name}: ${note}# — ¡Jaque mate! 🏆`, 'bonus');
      } else {
        this.isDraw = true;
        this.drawReason = 'Ahogado';
        this.addLog(`${cur.name}: ${note} — Tablas por ahogado.`, 'info');
      }
    } else if (isInsufficientMaterial(this.board)) {
      this.phase = 'finished';
      this.isDraw = true;
      this.drawReason = 'Material insuficiente';
      this.addLog(`${cur.name}: ${note} — Tablas por material insuficiente.`, 'info');
    } else if (this.halfMoveClock >= 100) {
      this.phase = 'finished';
      this.isDraw = true;
      this.drawReason = 'Regla de 50 jugadas';
      this.addLog(`${cur.name}: ${note} — Tablas (50 jugadas).`, 'info');
    } else {
      this.addLog(`${cur.name}: ${note}${oppInCheck ? '+' : ''}`, oppInCheck ? 'action' : 'play');
    }

    return { ok: true, winnerId: this.winnerId, isDraw: this.isDraw };
  }

  resign(playerId) {
    if (this.phase !== 'playing') return;
    const loser = this.players.find((p) => p.id === playerId);
    const winner = this.players.find((p) => p.id !== playerId);
    if (!loser || !winner) return;
    this.phase = 'finished';
    this.winnerId = winner.id;
    this.addLog(`🏳️ ${loser.name} se rindió. Gana ${winner.name}.`, 'bonus');
  }

  playBotTurn() {
    if (this.phase !== 'playing' || !this.currentPlayer.isBot) return null;
    const bot = this.currentPlayer;
    const rootSide = this.turn;
    const legal = this.getLegalMoves(rootSide);
    if (legal.length === 0) return null;

    const PST = {
      p: [
        [0, 0, 0, 0, 0, 0, 0, 0],
        [50, 50, 50, 50, 50, 50, 50, 50],
        [10, 10, 20, 30, 30, 20, 10, 10],
        [5, 5, 10, 27, 27, 10, 5, 5],
        [0, 0, 0, 24, 24, 0, 0, 0],
        [5, -5, -10, 0, 0, -10, -5, 5],
        [5, 10, 10, -20, -20, 10, 10, 5],
        [0, 0, 0, 0, 0, 0, 0, 0]
      ],
      n: [
        [-50, -40, -30, -30, -30, -30, -40, -50],
        [-40, -20, 0, 0, 0, 0, -20, -40],
        [-30, 0, 10, 15, 15, 10, 0, -30],
        [-30, 5, 15, 20, 20, 15, 5, -30],
        [-30, 0, 15, 20, 20, 15, 0, -30],
        [-30, 5, 10, 15, 15, 10, 5, -30],
        [-40, -20, 0, 5, 5, 0, -20, -40],
        [-50, -40, -30, -30, -30, -30, -40, -50]
      ],
      b: [
        [-20, -10, -10, -10, -10, -10, -10, -20],
        [-10, 0, 0, 0, 0, 0, 0, -10],
        [-10, 0, 6, 10, 10, 6, 0, -10],
        [-10, 5, 6, 10, 10, 6, 5, -10],
        [-10, 0, 10, 10, 10, 10, 0, -10],
        [-10, 10, 10, 10, 10, 10, 10, -10],
        [-10, 5, 0, 0, 0, 0, 5, -10],
        [-20, -10, -10, -10, -10, -10, -10, -20]
      ],
      r: [
        [0, 0, 0, 0, 0, 0, 0, 0],
        [5, 10, 10, 10, 10, 10, 10, 5],
        [-5, 0, 0, 0, 0, 0, 0, -5],
        [-5, 0, 0, 0, 0, 0, 0, -5],
        [-5, 0, 0, 0, 0, 0, 0, -5],
        [-5, 0, 0, 0, 0, 0, 0, -5],
        [-5, 0, 0, 0, 0, 0, 0, -5],
        [0, 0, 0, 5, 5, 0, 0, 0]
      ],
      q: [
        [-20, -10, -10, -5, -5, -10, -10, -20],
        [-10, 0, 0, 0, 0, 0, 0, -10],
        [-10, 0, 5, 5, 5, 5, 0, -10],
        [-5, 0, 5, 5, 5, 5, 0, -5],
        [0, 0, 5, 5, 5, 5, 0, -5],
        [-10, 5, 5, 5, 5, 5, 0, -10],
        [-10, 0, 5, 0, 0, 0, 0, -10],
        [-20, -10, -10, -5, -5, -10, -10, -20]
      ],
      k: [
        [-30, -40, -40, -50, -50, -40, -40, -30],
        [-30, -40, -40, -50, -50, -40, -40, -30],
        [-30, -40, -40, -50, -50, -40, -40, -30],
        [-30, -40, -40, -50, -50, -40, -40, -30],
        [-20, -30, -30, -40, -40, -30, -30, -20],
        [-10, -20, -20, -20, -20, -20, -20, -10],
        [20, 20, 0, 0, 0, 0, 20, 20],
        [20, 30, 10, 0, 0, 10, 30, 20]
      ]
    };

    const evaluateBoard = (b) => {
      let score = 0;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = b[r][c];
          if (!p) continue;
          const base = PIECE_VALUES[p.type] * 100;
          const table = PST[p.type];
          const pstVal = table ? table[p.color === 'w' ? r : 7 - r][c] : 0;
          const val = base + pstVal;
          score += p.color === rootSide ? val : -val;
        }
      }
      return score;
    };

    const orderMoves = (b, moves) => moves.sort((a, z) => {
      const scoreM = (mv) => {
        const tgt = mv.enPassant ? b[mv.fromR][mv.toC] : b[mv.toR][mv.toC];
        const mov = b[mv.fromR][mv.fromC];
        let s = 0;
        if (tgt) s += PIECE_VALUES[tgt.type] * 10 - (mov ? PIECE_VALUES[mov.type] : 0);
        if (mv.promo) s += 80;
        if (mv.castle) s += 8;
        return s;
      };
      return scoreM(z) - scoreM(a);
    });

    const origBoard = this.board;
    const origEp = this.enPassant;
    const origCastle = this.castling;
    let nodes = 0;
    const MAX_NODES = 2200;

    const alphaBeta = (b, side, depth, alpha, beta) => {
      nodes++;
      if (depth === 0 || nodes >= MAX_NODES) return evaluateBoard(b);

      this.board = b;
      this.enPassant = null;
      const moves = orderMoves(b, this.getLegalMoves(side));
      if (moves.length === 0) {
        if (inCheck(b, side)) return side === rootSide ? (-90000 - depth * 100) : (90000 + depth * 100);
        return 0; // stalemate
      }

      const opp = side === 'w' ? 'b' : 'w';
      if (side === rootSide) {
        let best = -Infinity;
        for (const mv of moves) {
          const next = this.applyMoveToBoard(b, mv, 'q');
          const val = alphaBeta(next, opp, depth - 1, alpha, beta);
          if (val > best) best = val;
          if (best > alpha) alpha = best;
          if (alpha >= beta) break;
        }
        return best;
      } else {
        let best = Infinity;
        for (const mv of moves) {
          const next = this.applyMoveToBoard(b, mv, 'q');
          const val = alphaBeta(next, opp, depth - 1, alpha, beta);
          if (val < best) best = val;
          if (best < beta) beta = best;
          if (alpha >= beta) break;
        }
        return best;
      }
    };

    let bestMove = legal[0];
    let bestVal = -Infinity;
    const orderedRoot = orderMoves(origBoard, [...legal]);
    const oppRoot = rootSide === 'w' ? 'b' : 'w';

    try {
      for (const mv of orderedRoot) {
        const next = this.applyMoveToBoard(origBoard, mv, 'q');
        const val = alphaBeta(next, oppRoot, 2, -Infinity, Infinity) + (mv.castle ? 20 : 0) + Math.random() * 4;
        if (val > bestVal) {
          bestVal = val;
          bestMove = mv;
        }
      }
    } finally {
      this.board = origBoard;
      this.enPassant = origEp;
      this.castling = origCastle;
    }

    return this.movePiece(bot.id, bestMove.fromR, bestMove.fromC, bestMove.toR, bestMove.toC, 'q');
  }

  getStateFor(viewerId) {
    const me = this.players.find((p) => p.id === viewerId);
    const legal = this.phase === 'playing' ? this.getLegalMoves(this.turn) : [];
    return {
      mode: this.mode,
      board: this.board,
      turn: this.turn,
      currentPlayerId: this.currentPlayer.id,
      phase: this.phase,
      winnerId: this.winnerId,
      isDraw: this.isDraw,
      drawReason: this.drawReason,
      inCheck: this.phase === 'playing' ? inCheck(this.board, this.turn) : false,
      lastMove: this.lastMove,
      captured: this.captured,
      moveCount: this.moveCount,
      yourSide: me ? me.side : 'w',
      legalMoves: me && me.side === this.turn ? legal.map((m) => ({
        fromR: m.fromR, fromC: m.fromC, toR: m.toR, toC: m.toC, promo: Boolean(m.promo), castle: m.castle || null
      })) : [],
      players: this.players.map((p) => ({
        id: p.id, name: p.name, isBot: p.isBot, side: p.side, color: p.color
      })),
      logs: this.logs.slice(-40)
    };
  }
}

module.exports = {
  AjedrezGame,
  AVATAR_COLORS
};
