const fs = require('fs');
const path = require('path');

const STORE_PATH = process.env.LEADERBOARD_FILE || path.join('/tmp', 'digigames-weekly-records.json');
const GCP_PROJECT = process.env.GOOGLE_CLOUD_PROJECT || process.env.GCP_PROJECT || 'starlit-axis-m8spf';
const FIRESTORE_DB = process.env.FIRESTORE_DB || 'digigames-rank-db';
const FIRESTORE_COLLECTION = 'weekly_records';
const FLUSH_DEBOUNCE_MS = 60000; // Max 1 Firestore write per minute when dirty (<0.5% daily free quota)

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

function docUrl(weekKey) {
  return `https://firestore.googleapis.com/v1/projects/${GCP_PROJECT}/databases/${FIRESTORE_DB}/documents/${FIRESTORE_COLLECTION}/${encodeURIComponent(weekKey)}`;
}

class WeeklyLeaderboard {
  constructor() {
    this.data = this._loadLocal();
    this._cachedToken = null;
    this._tokenExp = 0;
    this._remoteCheckedWeek = null;
    this._remoteAvailable = null; // null | true | false
    this._saveChain = Promise.resolve();
    this._loadPromise = null;
    this._dirty = false;
    this._flushTimer = null;
    this._cachedSummary = null;
    this._cachedSummaryAt = 0;
    // Pre-warm from Firestore on container startup (non-blocking)
    if (process.env.K_SERVICE) {
      setTimeout(() => { this.ensureLoaded().catch(() => {}); }, 250).unref();
    }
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

  async _getAccessToken() {
    const now = Date.now();
    if (this._cachedToken && now < this._tokenExp - 60000) {
      return this._cachedToken;
    }
    if (this._remoteAvailable === false && now < this._tokenExp) {
      return null;
    }
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 2000);
      const res = await fetch(
        'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token',
        { headers: { 'Metadata-Flavor': 'Google' }, signal: ctrl.signal }
      );
      clearTimeout(timer);
      if (!res.ok) throw new Error(`metadata status ${res.status}`);
      const json = await res.json();
      if (!json || !json.access_token) throw new Error('missing access_token');
      this._cachedToken = json.access_token;
      this._tokenExp = now + (Number(json.expires_in) || 1800) * 1000;
      this._remoteAvailable = true;
      return this._cachedToken;
    } catch {
      this._remoteAvailable = false;
      this._tokenExp = now + 60000;
      return null;
    }
  }

  async ensureLoaded() {
    const { weekKey } = getISOWeekInfo();
    if (this.data.weekKey !== weekKey) {
      this.data = createEmptyWeek(weekKey);
      this._remoteCheckedWeek = null;
      this._cachedSummary = null;
    }
    if (this._remoteCheckedWeek === weekKey) {
      return;
    }
    if (this._loadPromise) return this._loadPromise;
    this._loadPromise = this._loadFromFirestore(weekKey).finally(() => {
      this._loadPromise = null;
    });
    return this._loadPromise;
  }

  async _loadFromFirestore(weekKey) {
    const token = await this._getAccessToken();
    if (!token) return;
    try {
      const res = await fetch(docUrl(weekKey), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 404) {
        this._remoteCheckedWeek = weekKey;
        // Seed remote once if we already have local/seed scores
        const hasLocalData = Object.keys(this.data.coins || {}).length > 0 ||
          Object.keys(this.data.vibora || {}).length > 0;
        if (hasLocalData) {
          this._dirty = true;
          this.flushNow().catch(() => {});
        }
        return;
      }
      if (!res.ok) {
        console.error('[leaderboard] firestore GET failed:', res.status);
        return;
      }
      const doc = await res.json();
      const raw = doc && doc.fields && doc.fields.payload && doc.fields.payload.stringValue;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.weekKey === weekKey) {
          this.data = this._mergeWeekData(parsed, this.data);
          this._cachedSummary = null;
          this._saveLocal();
        }
      }
      this._remoteCheckedWeek = weekKey;
    } catch (err) {
      console.error('[leaderboard] firestore load error:', err && err.message);
    }
  }

  _mergeWeekData(remote, local) {
    const merged = createEmptyWeek(remote.weekKey);
    const mergeMap = (srcA, srcB, merger) => {
      const out = { ...(srcA || {}) };
      for (const [k, v] of Object.entries(srcB || {})) {
        out[k] = out[k] ? merger(out[k], v) : v;
      }
      return out;
    };

    // Merge coins (preserve the fresher record by lastAt, keeping highest bestBalance)
    merged.coins = mergeMap(remote.coins, local.coins, (a, b) => {
      const newer = (b.lastAt || 0) >= (a.lastAt || 0) ? b : a;
      return {
        name: newer.name,
        earned: newer.earned || 0,
        bestBalance: Math.max(a.bestBalance || 0, b.bestBalance || 0),
        wins: Math.max(a.wins || 0, b.wins || 0),
        losses: Math.max(a.losses || 0, b.losses || 0),
        lastAt: Math.max(a.lastAt || 0, b.lastAt || 0),
      };
    });

    // Merge legacy wins
    const allLegacyGames = new Set([...Object.keys(remote.wins || {}), ...Object.keys(local.wins || {})]);
    for (const g of allLegacyGames) {
      merged.wins[g] = mergeMap(remote.wins && remote.wins[g], local.wins && local.wins[g], (a, b) => ({
        name: (b.lastAt || 0) >= (a.lastAt || 0) ? b.name : a.name,
        wins: Math.max(a.wins || 0, b.wins || 0),
        lastAt: Math.max(a.lastAt || 0, b.lastAt || 0),
      }));
    }

    // Merge winsByDiff
    for (const d of VALID_DIFFS) {
      const rDiff = (remote.winsByDiff && remote.winsByDiff[d]) || {};
      const lDiff = (local.winsByDiff && local.winsByDiff[d]) || {};
      const games = new Set([...Object.keys(rDiff), ...Object.keys(lDiff)]);
      for (const g of games) {
        merged.winsByDiff[d][g] = mergeMap(rDiff[g], lDiff[g], (a, b) => ({
          name: (b.lastAt || 0) >= (a.lastAt || 0) ? b.name : a.name,
          wins: Math.max(a.wins || 0, b.wins || 0),
          lastAt: Math.max(a.lastAt || 0, b.lastAt || 0),
        }));
      }
    }

    // Merge vibora
    merged.vibora = mergeMap(remote.vibora, local.vibora, (a, b) => ({
      name: (b.lastAt || 0) >= (a.lastAt || 0) ? b.name : a.name,
      bestScore: Math.max(a.bestScore || 0, b.bestScore || 0),
      games: Math.max(a.games || 0, b.games || 0),
      lastAt: Math.max(a.lastAt || 0, b.lastAt || 0),
    }));

    // Merge sudoku & sudokuByDiff
    const mergeSudokuEntry = (a, b) => {
      const aSec = Number.isFinite(a.bestSeconds) ? a.bestSeconds : Infinity;
      const bSec = Number.isFinite(b.bestSeconds) ? b.bestSeconds : Infinity;
      return {
        name: (b.lastAt || 0) >= (a.lastAt || 0) ? b.name : a.name,
        solved: Math.max(a.solved || 0, b.solved || 0),
        bestSeconds: Math.min(aSec, bSec),
        diff: bSec <= aSec ? b.diff : a.diff,
        lastAt: Math.max(a.lastAt || 0, b.lastAt || 0),
      };
    };
    merged.sudoku = mergeMap(remote.sudoku, local.sudoku, mergeSudokuEntry);
    for (const d of VALID_DIFFS) {
      merged.sudokuByDiff[d] = mergeMap(
        remote.sudokuByDiff && remote.sudokuByDiff[d],
        local.sudokuByDiff && local.sudokuByDiff[d],
        mergeSudokuEntry
      );
    }

    // Merge highScores
    const allHsGames = new Set([...Object.keys(remote.highScores || {}), ...Object.keys(local.highScores || {})]);
    for (const g of allHsGames) {
      merged.highScores[g] = mergeMap(remote.highScores && remote.highScores[g], local.highScores && local.highScores[g], (a, b) => ({
        name: (b.lastAt || 0) >= (a.lastAt || 0) ? b.name : a.name,
        bestScore: Math.max(a.bestScore || 0, b.bestScore || 0),
        games: Math.max(a.games || 0, b.games || 0),
        lastAt: Math.max(a.lastAt || 0, b.lastAt || 0),
      }));
    }

    return merged;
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
    this._dirty = true;
    if (!this._flushTimer) {
      this._flushTimer = setTimeout(() => {
        this._flushTimer = null;
        this.flushNow();
      }, FLUSH_DEBOUNCE_MS);
      if (this._flushTimer.unref) this._flushTimer.unref();
    }
    return this._saveChain;
  }

  flushNow() {
    if (this._flushTimer) {
      clearTimeout(this._flushTimer);
      this._flushTimer = null;
    }
    if (!this._dirty) return this._saveChain;
    this._dirty = false;
    this._saveChain = this._saveChain
      .then(async () => {
        const weekKey = this.data.weekKey;
        if (this._remoteCheckedWeek !== weekKey) {
          await this.ensureLoaded();
        }
        const snapshot = JSON.stringify(this.data);
        await this._saveToFirestore(weekKey, snapshot);
      })
      .catch(() => {});
    return this._saveChain;
  }

  async _saveToFirestore(weekKey, snapshot) {
    const token = await this._getAccessToken();
    if (!token) return;
    try {
      const res = await fetch(docUrl(weekKey), {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fields: {
            weekKey: { stringValue: weekKey },
            updatedAt: { integerValue: String(Date.now()) },
            payload: { stringValue: snapshot },
          },
        }),
      });
      if (!res.ok) {
        const txt = await res.text().catch(() => '');
        console.error('[leaderboard] firestore PATCH failed:', res.status, txt.slice(0, 160));
      }
    } catch (err) {
      console.error('[leaderboard] firestore save error:', err && err.message);
    }
  }

  _ensureCurrentWeek() {
    const { weekKey } = getISOWeekInfo();
    if (this.data.weekKey !== weekKey) {
      this.data = createEmptyWeek(weekKey);
      this._remoteCheckedWeek = null;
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
      storage: this._remoteAvailable ? 'firestore' : 'local',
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
