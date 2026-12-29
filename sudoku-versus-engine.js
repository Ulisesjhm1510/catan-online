'use strict';

// Server-authoritative Sudoku Versus (Race: first to complete the same 9x9 board wins)

const AVATAR_COLORS = [
  { id: 'sky', hex: '#38bdf8', name: 'Cielo' },
  { id: 'amber', hex: '#fbbf24', name: 'Oro' },
  { id: 'emerald', hex: '#34d399', name: 'Verde' },
  { id: 'rose', hex: '#fb7185', name: 'Coral' }
];

const CLUES_BY_DIFF = { easy: 42, medium: 33, hard: 26 };

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function isValid(grid, r, c, val) {
  for (let i = 0; i < 9; i++) {
    if (grid[r * 9 + i] === val || grid[i * 9 + c] === val) return false;
  }
  const br = Math.floor(r / 3) * 3;
  const bc = Math.floor(c / 3) * 3;
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      if (grid[(br + dr) * 9 + (bc + dc)] === val) return false;
    }
  }
  return true;
}

function fillGrid(grid) {
  const idx = grid.indexOf(0);
  if (idx === -1) return true;
  const r = Math.floor(idx / 9);
  const c = idx % 9;
  for (const n of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) {
    if (isValid(grid, r, c, n)) {
      grid[idx] = n;
      if (fillGrid(grid)) return true;
      grid[idx] = 0;
    }
  }
  return false;
}

function countSolutions(grid, limit = 2) {
  let idx = -1;
  let bestOpts = null;
  for (let i = 0; i < 81; i++) {
    if (grid[i] !== 0) continue;
    const r = Math.floor(i / 9);
    const c = i % 9;
    const opts = [];
    for (let n = 1; n <= 9; n++) {
      if (isValid(grid, r, c, n)) opts.push(n);
    }
    if (opts.length === 0) return 0;
    if (!bestOpts || opts.length < bestOpts.length) {
      bestOpts = opts;
      idx = i;
      if (opts.length === 1) break;
    }
  }
  if (idx === -1) return 1;
  let total = 0;
  for (const n of bestOpts) {
    grid[idx] = n;
    total += countSolutions(grid, limit - total);
    grid[idx] = 0;
    if (total >= limit) return total;
  }
  return total;
}

function generatePuzzle(diff = 'easy') {
  const cluesTarget = CLUES_BY_DIFF[diff] || 40;
  const solved = new Array(81).fill(0);
  fillGrid(solved);
  const puz = solved.slice();
  const order = shuffle(Array.from({ length: 81 }, (_, i) => i));
  let clues = 81;
  for (const idx of order) {
    if (clues <= cluesTarget) break;
    const backup = puz[idx];
    puz[idx] = 0;
    if (countSolutions(puz.slice(), 2) === 1) {
      clues--;
    } else {
      puz[idx] = backup;
    }
  }
  return { solved, puz };
}

class SudokuVersusGame {
  constructor(playersInput, diff = 'easy') {
    this.diff = ['easy', 'medium', 'hard'].includes(diff) ? diff : 'easy';
    const { solved, puz } = generatePuzzle(this.diff);
    this.solution = solved;
    this.puzzle = puz;
    this.totalToFill = puz.filter((v) => v === 0).length;
    this.phase = 'playing'; // 'playing' | 'finished'
    this.startedAt = Date.now();
    this.winnerId = null;
    this.logs = [];

    this.players = playersInput.map((p, idx) => ({
      id: p.id,
      name: p.name,
      isBot: false,
      color: p.color || AVATAR_COLORS[idx % AVATAR_COLORS.length],
      filledCount: 0,
      mistakes: 0,
      status: 'playing', // 'playing' | 'finished' | 'eliminated'
      finishSeconds: null
    }));

    this.addLog(`⚔️ ¡Carrera de Sudoku (${this.diff}) iniciada! Quien termine primero gana.`, 'turn');
  }

  addLog(text, type = 'info') {
    this.logs.push({ text, type, at: Date.now() });
    if (this.logs.length > 40) this.logs.shift();
  }

  updateProgress(playerId, { filledCount, mistakes, completed }) {
    if (this.phase !== 'playing') return;
    const p = this.players.find((x) => x.id === playerId);
    if (!p || p.status !== 'playing') return;

    p.filledCount = Math.max(0, Math.min(this.totalToFill, Math.floor(Number(filledCount) || 0)));
    p.mistakes = Math.max(0, Math.min(3, Math.floor(Number(mistakes) || 0)));

    if (completed || p.filledCount >= this.totalToFill) {
      p.status = 'finished';
      p.filledCount = this.totalToFill;
      p.finishSeconds = Math.max(1, Math.round((Date.now() - this.startedAt) / 1000));
      this.phase = 'finished';
      this.winnerId = p.id;
      this.addLog(`🏆 ¡${p.name} completó el Sudoku primero en ${p.finishSeconds}s!`, 'bonus');
      return;
    }

    if (p.mistakes >= 3) {
      p.status = 'eliminated';
      this.addLog(`💥 ${p.name} alcanzó 3 errores y quedó eliminado.`, 'info');
      const alive = this.players.filter((x) => x.status === 'playing');
      if (this.players.length > 1 && alive.length === 1) {
        this.phase = 'finished';
        this.winnerId = alive[0].id;
        this.addLog(`🏆 ¡${alive[0].name} gana por ser el último en pie!`, 'bonus');
      } else if (alive.length === 0) {
        const sorted = [...this.players].sort((a, b) => b.filledCount - a.filledCount);
        this.phase = 'finished';
        this.winnerId = sorted[0] ? sorted[0].id : null;
        if (sorted[0]) this.addLog(`🏆 Todos eliminados — gana ${sorted[0].name} con ${sorted[0].filledCount}/${this.totalToFill} casillas.`, 'bonus');
      }
    }
  }

  getStateFor(viewerId) {
    return {
      diff: this.diff,
      phase: this.phase,
      puzzle: this.puzzle,
      solution: this.solution,
      totalToFill: this.totalToFill,
      startedAt: this.startedAt,
      winnerId: this.winnerId,
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        filledCount: p.filledCount,
        pct: this.totalToFill > 0 ? Math.round((p.filledCount / this.totalToFill) * 100) : 100,
        mistakes: p.mistakes,
        status: p.status,
        finishSeconds: p.finishSeconds,
        isMe: p.id === viewerId
      })),
      logs: this.logs.slice(-30)
    };
  }
}

module.exports = { SudokuVersusGame, AVATAR_COLORS };
