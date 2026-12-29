const fs = require('fs');
const path = require('path');

const STORE_PATH = process.env.LEADERBOARD_FILE || path.join('/tmp', 'digigames-weekly-records.json');

const GAME_META = {
  islas: { label: 'Islas de Comercio', icon: '🏝️' },
  letras: { label: 'Letras Cruzadas', icon: '🔤' },
  cartas: { label: 'Última Carta', icon: '🃏' },
  filtro: { label: 'Sin Filtro', icon: '🎭' },
  brote: { label: 'Brote Lab', icon: '🧪' },
  flota: { label: 'Flota Estelar', icon: '🚢' },
  cuatro: { label: 'Cuatro Seguidas', icon: '🔴' },
  ajedrez: { label: 'Ajedrez', icon: '♔' },
  go: { label: 'Go', icon: '⚫' },
  golf: { label: 'Golfito Pro', icon: '⛳' },
  dibuja: { label: 'Dibuja y Adivina', icon: '🎨' },
  sudoku_vs: { label: 'Sudoku Versus', icon: '🔢' },
  vibora_vs: { label: 'Víbora Versus', icon: '🐍' },
  palabra: { label: 'Palabra Oculta', icon: '🟩' },
  mahjong: { label: 'Mahjong Solitario', icon: '🀄' },
  bloques: { label: 'Bloque Mania', icon: '🧱' },
  ahorcado: { label: 'El Ahorcado', icon: '🪢' },
  caballos: { label: 'Hipódromo Pro', icon: '🐎' },
  vuelo: { label: 'Vuelo X', icon: '✈️' },
  poker: { label: 'Póker Chain', icon: '♠️' },
  ludo: { label: 'Ludo Clásico', icon: '🎲' },
  bingo: { label: 'Bingo Royale', icon: '🎱' },
  bomba: { label: 'Bomba de Palabras', icon: '💣' },
};

const VALID_DIFFS = ['easy', 'medium', 'hard'];
function normDiff(d) {
  return VALID_DIFFS.includes(d) ? d : 'medium';
}

function getISOWeekInfo(date = new Date()) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7; // Mon=1 .. Sun=7
  const monday = new Date(d);
  monday.setUTCDate(d.getUTCDate() - (dayNum - 1));
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  const nextMonday = new Date(monday);
  nextMonday.setUTCDate(monday.getUTCDate() + 7);

  const thursday = new Date(monday);
  thursday.setUTCDate(monday.getUTCDate() + 3);
  const yearStart = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((thursday - yearStart) / 86400000) + 1) / 7);
  const weekKey = `${thursday.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;

  const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const fmt = (dt) => `${dt.getUTCDate()} ${months[dt.getUTCMonth()]}`;
  const weekLabel = `Semana ${weekNo} (${fmt(monday)} – ${fmt(sunday)})`;

  return {
    weekKey,
    weekLabel,
    resetInMs: Math.max(0, nextMonday.getTime() - date.getTime()),
  };
}

function cleanName(raw) {
  const s = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 22);
  if (!s) return null;
  if (/^(🤖|bot\b|ia\b)/i.test(s)) return null;
  return s;
}

function normKey(name) {
  return name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function createEmptyWeek(weekKey) {
  return {
    weekKey,
    coins: {},       // { [key]: { name, earned, bestBalance, wins, lastAt } }
    wins: {},        // legacy/medium wins
    winsByDiff: { easy: {}, medium: {}, hard: {} },
    vibora: {},      // { [key]: { name, bestScore, games, lastAt } }
    sudoku: {},      // legacy
    sudokuByDiff: { easy: {}, medium: {}, hard: {} },
    highScores: {},  // { [gameId]: { [key]: { name, bestScore, games, lastAt } } }
  };
}

class WeeklyLeaderboard {
  constructor() {
    this.data = this._loadLocal();
    this._cachedSummary = null;
    this._cachedSummaryAt = 0;
  }

  _loadLocal() {
    const { weekKey } = getISOWeekInfo();
    const candidates = [STORE_PATH, path.join(__dirname, 'leaderboard-seed.json')];
    for (const filePath of candidates) {
      try {
        if (fs.existsSync(filePath)) {
          const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
          if (parsed && parsed.weekKey === weekKey) {
            parsed.coins = parsed.coins || {};
            parsed.wins = parsed.wins || {};
            parsed.vibora = parsed.vibora || {};
            parsed.sudoku = parsed.sudoku || {};
            return parsed;
          }
        }
      } catch {
        // ignore corrupted local cache
      }
    }
    return createEmptyWeek(weekKey);
  }

  _saveLocal() {
    try {
      const tmp = `${STORE_PATH}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(this.data), 'utf8');
      fs.renameSync(tmp, STORE_PATH);
    } catch (err) {
      console.error('[leaderboard] failed to save local file:', err && err.message);
    }
  }

  async ensureLoaded() {
    const { weekKey } = getISOWeekInfo();
    if (this.data.weekKey !== weekKey) {
      this.data = createEmptyWeek(weekKey);
    }
  }

  _pruneBuckets() {
    const prune = (obj, sortFn, max = 100) => {
      const entries = Object.entries(obj || {});
      if (entries.length <= max) return obj;
      entries.sort((a, b) => sortFn(a[1], b[1]));
      return Object.fromEntries(entries.slice(0, max));
    };
    for (const g of Object.keys(this.data.wins || {})) {
      this.data.wins[g] = prune(this.data.wins[g], (a, b) => b.wins - a.wins || a.lastAt - b.lastAt, 100);
    }
    this.data.vibora = prune(this.data.vibora, (a, b) => b.bestScore - a.bestScore || a.lastAt - b.lastAt, 100);
    this.data.sudoku = prune(this.data.sudoku, (a, b) => b.solved - a.solved || a.bestSeconds - b.bestSeconds, 100);
  }

  _persist() {
    this._cachedSummary = null;
    this._pruneBuckets();
    this._saveLocal();
    return Promise.resolve();
  }

  flushNow() {
    return Promise.resolve();
  }

  _ensureCurrentWeek() {
    const { weekKey } = getISOWeekInfo();
    if (this.data.weekKey !== weekKey) {
      this.data = createEmptyWeek(weekKey);
      this._cachedSummary = null;
      this._persist();
    }
  }

  _ensureDiffBuckets() {
    if (!this.data.winsByDiff) {
      this.data.winsByDiff = { easy: {}, medium: this.data.wins || {}, hard: {} };
    }
    for (const d of VALID_DIFFS) {
      if (!this.data.winsByDiff[d]) this.data.winsByDiff[d] = {};
    }
    if (!this.data.sudokuByDiff) {
      this.data.sudokuByDiff = { easy: {}, medium: {}, hard: {} };
      for (const [k, v] of Object.entries(this.data.sudoku || {})) {
        const d = normDiff(v && v.diff);
        this.data.sudokuByDiff[d][k] = v;
      }
    }
    for (const d of VALID_DIFFS) {
      if (!this.data.sudokuByDiff[d]) this.data.sudokuByDiff[d] = {};
    }
    if (!this.data.highScores) this.data.highScores = {};
  }

  recordWin(gameId, playerName, isBot = false, diff = 'medium') {
    if (isBot || !GAME_META[gameId]) return false;
    const name = cleanName(playerName);
    if (!name) return false;
    this._ensureCurrentWeek();
    this._ensureDiffBuckets();

    const safeDiff = normDiff(diff);
    if (!this.data.winsByDiff[safeDiff][gameId]) this.data.winsByDiff[safeDiff][gameId] = {};
    const k = normKey(name);
    const cur = this.data.winsByDiff[safeDiff][gameId][k] || { name, wins: 0, lastAt: 0 };
    cur.name = name;
    cur.wins += 1;
    cur.lastAt = Date.now();
    this.data.winsByDiff[safeDiff][gameId][k] = cur;
    this._persist();
    return true;
  }

  recordHighScore(gameId, playerName, score) {
    if (!GAME_META[gameId]) return false;
    const name = cleanName(playerName);
    const pts = Math.floor(Number(score));
    if (!name || !Number.isFinite(pts) || pts <= 0 || pts > 10000000) return false;
    this._ensureCurrentWeek();
    this._ensureDiffBuckets();

    if (!this.data.highScores[gameId]) this.data.highScores[gameId] = {};
    const k = normKey(name);
    const cur = this.data.highScores[gameId][k] || { name, bestScore: 0, games: 0, lastAt: 0 };
    cur.name = name;
    cur.games += 1;
    if (pts > cur.bestScore) cur.bestScore = pts;
    cur.lastAt = Date.now();
    this.data.highScores[gameId][k] = cur;
    this._persist();
    return true;
  }

  recordViboraScore(playerName, score) {
    const name = cleanName(playerName);
    const pts = Math.floor(Number(score));
    if (!name || !Number.isFinite(pts) || pts <= 0 || pts > 20000) return false;
    this._ensureCurrentWeek();

    const k = normKey(name);
    const cur = this.data.vibora[k] || { name, bestScore: 0, games: 0, lastAt: 0 };
    cur.name = name;
    cur.games += 1;
    if (pts > cur.bestScore) cur.bestScore = pts;
    cur.lastAt = Date.now();
    this.data.vibora[k] = cur;
    this._persist();
    return true;
  }

  recordSudokuSolve(playerName, seconds, diff = 'easy') {
    const name = cleanName(playerName);
    const sec = Math.floor(Number(seconds));
    const safeDiff = normDiff(diff);
    if (!name || !Number.isFinite(sec) || sec < 5 || sec > 7200) return false;
    this._ensureCurrentWeek();
    this._ensureDiffBuckets();

    const k = normKey(name);
    const bucket = this.data.sudokuByDiff[safeDiff];
    const cur = bucket[k] || { name, solved: 0, bestSeconds: Infinity, diff: safeDiff, lastAt: 0 };
    cur.name = name;
    cur.solved += 1;
    if (sec < cur.bestSeconds) {
      cur.bestSeconds = sec;
      cur.diff = safeDiff;
    }
    cur.lastAt = Date.now();
    bucket[k] = cur;
    this.data.sudoku[k] = cur;
    this._persist();
    return true;
  }

  _buildDiffSummary(diff) {
    const diffWins = (this.data.winsByDiff && this.data.winsByDiff[diff]) || {};
    const overallMap = new Map();
    const winsByGame = {};

    for (const [gameId, meta] of Object.entries(GAME_META)) {
      const bucket = diffWins[gameId] || {};
      const list = Object.values(bucket)
        .sort((a, b) => b.wins - a.wins || a.lastAt - b.lastAt)
        .slice(0, 10)
        .map((e) => ({ name: e.name, wins: e.wins }));
      winsByGame[gameId] = { label: meta.label, icon: meta.icon, top: list };

      for (const [k, entry] of Object.entries(bucket)) {
        const agg = overallMap.get(k) || { name: entry.name, wins: 0, gamesWon: 0, lastAt: 0 };
        agg.name = entry.name;
        agg.wins += entry.wins;
        agg.gamesWon += 1;
        agg.lastAt = Math.max(agg.lastAt, entry.lastAt);
        overallMap.set(k, agg);
      }
    }

    const topWinsOverall = Array.from(overallMap.values())
      .sort((a, b) => b.wins - a.wins || b.gamesWon - a.gamesWon || a.lastAt - b.lastAt)
      .slice(0, 15)
      .map((e) => ({ name: e.name, wins: e.wins, gamesWon: e.gamesWon }));

    const sdBucket = (this.data.sudokuByDiff && this.data.sudokuByDiff[diff]) || {};
    const sudokuTop = Object.values(sdBucket)
      .sort((a, b) => b.solved - a.solved || a.bestSeconds - b.bestSeconds)
      .slice(0, 15)
      .map((e) => ({
        name: e.name,
        solved: e.solved,
        bestSeconds: Number.isFinite(e.bestSeconds) ? e.bestSeconds : 0,
        diff,
      }));

    return { topWinsOverall, winsByGame, sudokuTop };
  }

  recordCoinsEarned(playerName, deltaCoins, currentBalance = 0) {
    const name = cleanName(playerName);
    const delta = Math.floor(Number(deltaCoins));
    const bal = Math.max(0, Math.floor(Number(currentBalance) || 0));
    if (!name || !Number.isFinite(delta) || delta === 0 || Math.abs(delta) > 50000000) return false;
    this._ensureCurrentWeek();
    if (!this.data.coins) this.data.coins = {};
    const k = normKey(name);
    const cur = this.data.coins[k] || { name, earned: 0, bestBalance: 0, wins: 0, losses: 0, lastAt: 0 };
    cur.name = name;
    cur.earned += delta;
    if (bal > cur.bestBalance) cur.bestBalance = bal;
    if (delta > 0) cur.wins = (cur.wins || 0) + 1;
    else cur.losses = (cur.losses || 0) + 1;
    cur.lastAt = Date.now();
    this.data.coins[k] = cur;
    this._persist();
    return true;
  }

  getSummary() {
    this._ensureCurrentWeek();
    this._ensureDiffBuckets();
    const now = Date.now();
    if (this._cachedSummary && now - this._cachedSummaryAt < 15000) {
      return this._cachedSummary;
    }
    const info = getISOWeekInfo();

    const coinsTop = Object.values(this.data.coins || {})
      .sort((a, b) => b.earned - a.earned || b.bestBalance - a.bestBalance || a.lastAt - b.lastAt)
      .slice(0, 20)
      .map((e) => ({
        name: e.name,
        earned: e.earned,
        bestBalance: e.bestBalance || 0,
        wins: e.wins || 0,
        losses: e.losses || 0,
      }));

    const byDifficulty = {
      hard: this._buildDiffSummary('hard'),
      medium: this._buildDiffSummary('medium'),
      easy: this._buildDiffSummary('easy'),
    };

    const viboraTop = Object.values(this.data.vibora || {})
      .sort((a, b) => b.bestScore - a.bestScore || a.lastAt - b.lastAt)
      .slice(0, 15)
      .map((e) => ({ name: e.name, bestScore: e.bestScore, games: e.games }));

    const highScores = {};
    for (const gId of ['bloques', 'caballos', 'vuelo']) {
      const b = (this.data.highScores && this.data.highScores[gId]) || {};
      highScores[gId] = Object.values(b)
        .sort((a, b2) => b2.bestScore - a.bestScore || a.lastAt - b2.lastAt)
        .slice(0, 15)
        .map((e) => ({ name: e.name, bestScore: e.bestScore, games: e.games }));
    }

    this._cachedSummary = {
      weekKey: info.weekKey,
      weekLabel: info.weekLabel,
      resetInMs: info.resetInMs,
      storage: 'local',
      coinsTop,
      byDifficulty,
      // Backward-compatible top-level aliases (defaulting to hard/medium)
      topWinsOverall: byDifficulty.hard.topWinsOverall,
      winsByGame: byDifficulty.hard.winsByGame,
      sudokuTop: byDifficulty.hard.sudokuTop,
      viboraTop,
      highScores,
    };
    this._cachedSummaryAt = now;
    return this._cachedSummary;
  }
}

const leaderboard = new WeeklyLeaderboard();

module.exports = { leaderboard, GAME_META, getISOWeekInfo };
