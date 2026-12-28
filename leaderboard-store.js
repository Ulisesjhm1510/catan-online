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
};

function getISOWeekInfo(date = new Date()) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7; // Mon=1 .. Sun=7
  // Monday of current week
  const monday = new Date(d);
  monday.setUTCDate(d.getUTCDate() - (dayNum - 1));
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  const nextMonday = new Date(monday);
  nextMonday.setUTCDate(monday.getUTCDate() + 7);

  // ISO week number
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
    wins: {},     // { [gameId]: { [key]: { name, wins, lastAt } } }
    vibora: {},   // { [key]: { name, bestScore, games, lastAt } }
    sudoku: {},   // { [key]: { name, solved, bestSeconds, diff, lastAt } }
  };
}

class WeeklyLeaderboard {
  constructor() {
    this.data = this._load();
    this._saveTimer = null;
  }

  _load() {
    const { weekKey } = getISOWeekInfo();
    try {
      if (fs.existsSync(STORE_PATH)) {
        const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
        if (parsed && parsed.weekKey === weekKey) {
          parsed.wins = parsed.wins || {};
          parsed.vibora = parsed.vibora || {};
          parsed.sudoku = parsed.sudoku || {};
          return parsed;
        }
      }
    } catch {
      // ignore corrupted file
    }
    return createEmptyWeek(weekKey);
  }

  _ensureCurrentWeek() {
    const { weekKey } = getISOWeekInfo();
    if (this.data.weekKey !== weekKey) {
      this.data = createEmptyWeek(weekKey);
      this._scheduleSave();
    }
  }

  _scheduleSave() {
    if (this._saveTimer) return;
    this._saveTimer = setTimeout(() => {
      this._saveTimer = null;
      try {
        fs.writeFileSync(STORE_PATH, JSON.stringify(this.data), 'utf8');
      } catch {
        // non-fatal
      }
    }, 800);
  }

  recordWin(gameId, playerName, isBot = false) {
    if (isBot || !GAME_META[gameId]) return false;
    const name = cleanName(playerName);
    if (!name) return false;
    this._ensureCurrentWeek();

    if (!this.data.wins[gameId]) this.data.wins[gameId] = {};
    const k = normKey(name);
    const cur = this.data.wins[gameId][k] || { name, wins: 0, lastAt: 0 };
    cur.name = name;
    cur.wins += 1;
    cur.lastAt = Date.now();
    this.data.wins[gameId][k] = cur;
    this._scheduleSave();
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
    this._scheduleSave();
    return true;
  }

  recordSudokuSolve(playerName, seconds, diff = 'easy') {
    const name = cleanName(playerName);
    const sec = Math.floor(Number(seconds));
    const safeDiff = ['easy', 'medium', 'hard'].includes(diff) ? diff : 'easy';
    if (!name || !Number.isFinite(sec) || sec < 5 || sec > 7200) return false;
    this._ensureCurrentWeek();

    const k = normKey(name);
    const cur = this.data.sudoku[k] || { name, solved: 0, bestSeconds: Infinity, diff: safeDiff, lastAt: 0 };
    cur.name = name;
    cur.solved += 1;
    if (sec < cur.bestSeconds) {
      cur.bestSeconds = sec;
      cur.diff = safeDiff;
    }
    cur.lastAt = Date.now();
    this.data.sudoku[k] = cur;
    this._scheduleSave();
    return true;
  }

  getSummary() {
    this._ensureCurrentWeek();
    const info = getISOWeekInfo();

    // Aggregate overall wins across all games
    const overallMap = new Map();
    const winsByGame = {};
    for (const [gameId, meta] of Object.entries(GAME_META)) {
      const bucket = this.data.wins[gameId] || {};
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

    const viboraTop = Object.values(this.data.vibora)
      .sort((a, b) => b.bestScore - a.bestScore || a.lastAt - b.lastAt)
      .slice(0, 15)
      .map((e) => ({ name: e.name, bestScore: e.bestScore, games: e.games }));

    const sudokuTop = Object.values(this.data.sudoku)
      .sort((a, b) => b.solved - a.solved || a.bestSeconds - b.bestSeconds)
      .slice(0, 15)
      .map((e) => ({
        name: e.name,
        solved: e.solved,
        bestSeconds: Number.isFinite(e.bestSeconds) ? e.bestSeconds : 0,
        diff: e.diff,
      }));

    return {
      weekKey: info.weekKey,
      weekLabel: info.weekLabel,
      resetInMs: info.resetInMs,
      topWinsOverall,
      winsByGame,
      viboraTop,
      sudokuTop,
    };
  }
}

const leaderboard = new WeeklyLeaderboard();

module.exports = { leaderboard, GAME_META, getISOWeekInfo };
