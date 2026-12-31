'use strict';

const http = require('http');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const express = require('express');
const { WebSocketServer } = require('ws');
const { leaderboard } = require('./leaderboard-store');
const wallet = require('./wallet-engine');
const { PokerGame, POKER_COLORS, resolveStakeTier } = require('./poker-engine');
const {
  CatanGame,
  RESOURCES,
  BUILD_COSTS,
  PLAYER_COLORS,
  hasResources
} = require('./catan-engine');

const {
  ScrabbleGame,
  PLAYER_COLORS: SCRABBLE_COLORS
} = require('./scrabble-engine');

const {
  CartasGame,
  AVATAR_COLORS: CARTAS_COLORS
} = require('./uno-engine');

const {
  FiltroGame,
  AVATAR_COLORS: FILTRO_COLORS
} = require('./filtro-engine');

const {
  BroteGame,
  AVATAR_COLORS: BROTE_COLORS
} = require('./brote-engine');

const {
  FlotaGame,
  AVATAR_COLORS: FLOTA_COLORS
} = require('./flota-engine');

const {
  CuatroGame,
  AVATAR_COLORS: CUATRO_COLORS
} = require('./cuatro-engine');

const {
  AjedrezGame,
  AVATAR_COLORS: AJEDREZ_COLORS
} = require('./ajedrez-engine');

const {
  GoGame,
  AVATAR_COLORS: GO_COLORS
} = require('./go-engine');

const {
  DibujaGame,
  AVATAR_COLORS: DIBUJA_COLORS
} = require('./dibuja-engine');

const {
  GolfGame,
  AVATAR_COLORS: GOLF_COLORS
} = require('./golf-engine');

const {
  SudokuVersusGame,
  AVATAR_COLORS: SUDOKU_COLORS
} = require('./sudoku-versus-engine');

const {
  ViboraVersusGame,
  AVATAR_COLORS: VIBORA_COLORS
} = require('./vibora-versus-engine');

const {
  LudoGame,
  LUDO_COLORS
} = require('./ludo-engine');

const {
  BingoGame,
  BINGO_COLORS
} = require('./bingo-engine');

const {
  BombaGame,
  BOMBA_COLORS
} = require('./bomba-engine');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Lightweight streaming gzip compression for static assets & JSON (cuts Cloud Run egress ~75%, zero extra deps)
app.use((req, res, next) => {
  const ae = String(req.headers['accept-encoding'] || '');
  if (!ae.includes('gzip') || req.method === 'HEAD') return next();
  const origWrite = res.write.bind(res);
  const origEnd = res.end.bind(res);
  let chunks = null;
  let decided = false;
  let gzipOn = false;

  function decide() {
    if (decided) return;
    decided = true;
    if (res.getHeader('Content-Encoding') || res.statusCode === 204 || res.statusCode === 304) return;
    const ct = String(res.getHeader('Content-Type') || '');
    if (!/text|json|javascript|svg/i.test(ct)) return;
    gzipOn = true;
    chunks = [];
    res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Vary', 'Accept-Encoding');
    res.removeHeader('Content-Length');
  }
  const toBuf = (c, enc) => (Buffer.isBuffer(c) ? c : Buffer.from(c, typeof enc === 'string' ? enc : 'utf8'));

  res.write = (chunk, enc, cb) => {
    decide();
    if (!gzipOn) return origWrite(chunk, enc, cb);
    if (chunk != null && chunk.length !== 0) chunks.push(toBuf(chunk, enc));
    if (typeof enc === 'function') enc();
    else if (typeof cb === 'function') cb();
    return true;
  };
  res.end = (chunk, enc, cb) => {
    if (typeof chunk === 'function') { cb = chunk; chunk = undefined; enc = undefined; }
    else if (typeof enc === 'function') { cb = enc; enc = undefined; }
    decide();
    if (!gzipOn) return origEnd(chunk, enc, cb);
    if (chunk != null && chunk.length !== 0) chunks.push(toBuf(chunk, enc));
    const body = Buffer.concat(chunks);
    chunks = [];
    zlib.gzip(body, { level: 5 }, (err, out) => {
      if (err) { res.removeHeader('Content-Encoding'); return origEnd(body, cb); }
      res.setHeader('Content-Length', out.length);
      origEnd(out, cb);
    });
    return res;
  };
  next();
});

const server = http.createServer(app);
server.keepAliveTimeout = 65000;
server.headersTimeout = 66000;
server.on('connection', (socket) => {
  socket.setNoDelay(true);
});
const wss = new WebSocketServer({ server, perMessageDeflate: false, maxPayload: 64 * 1024 });

app.get('/', (req, res) => {
  if (req.query && req.query.room) {
    const code = encodeURIComponent(String(req.query.room).toUpperCase());
    return res.redirect(302, `/islas?room=${code}`);
  }
  return res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get(['/islas', '/islas/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'catan.html'));
});

app.get(['/catan', '/catan/'], (req, res) => {
  const qs = req.query && req.query.room ? `?room=${encodeURIComponent(String(req.query.room).toUpperCase())}` : '';
  return res.redirect(302, `/islas${qs}`);
});

app.get(['/letras', '/letras/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'scrabble.html'));
});

app.get(['/scrabble', '/scrabble/'], (req, res) => {
  const qs = req.query && req.query.room ? `?room=${encodeURIComponent(String(req.query.room).toUpperCase())}` : '';
  return res.redirect(302, `/letras${qs}`);
});

app.get(['/cartas', '/cartas/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'cartas.html'));
});

app.get(['/filtro', '/filtro/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'filtro.html'));
});

app.get(['/brote', '/brote/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'brote.html'));
});

app.get(['/flota', '/flota/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'flota.html'));
});

app.get(['/cuatro', '/cuatro/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'cuatro.html'));
});

app.get(['/ajedrez', '/ajedrez/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'ajedrez.html'));
});

app.get(['/go', '/go/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'go.html'));
});

app.get(['/dibuja', '/dibuja/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dibuja.html'));
});

app.get(['/golf', '/golf/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'golf.html'));
});

app.get(['/vibora', '/vibora/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'vibora.html'));
});

app.get(['/sudoku', '/sudoku/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'sudoku.html'));
});

app.get(['/palabra', '/palabra/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'palabra.html'));
});

app.get(['/mahjong', '/mahjong/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'mahjong.html'));
});

app.get(['/bloques', '/bloques/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'bloques.html'));
});

app.get(['/ahorcado', '/ahorcado/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'ahorcado.html'));
});

app.get(['/caballos', '/caballos/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'caballos.html'));
});

app.get(['/vuelo', '/vuelo/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'vuelo.html'));
});

app.get(['/poker', '/poker/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'poker.html'));
});

app.get(['/ludo', '/ludo/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'ludo.html'));
});

app.get(['/bingo', '/bingo/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'bingo.html'));
});

app.get(['/bomba', '/bomba/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'bomba.html'));
});

app.get(['/wordbomb', '/wordbomb/'], (req, res) => {
  const qs = req.query && req.query.room ? `?room=${encodeURIComponent(String(req.query.room).toUpperCase())}` : '';
  return res.redirect(302, `/bomba${qs}`);
});

app.use(express.json({ limit: '16kb' }));
app.use(express.static(path.join(__dirname, 'public'), {
  etag: true,
  lastModified: true,
  setHeaders: (res, filePath) => {
    if (/\.(svg|png|webp|ico)$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=86400');
    } else if (/\.(css|js|html)$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    }
  }
}));

// Simple in-memory per-IP rate limiter for score submissions (max 15/min)
const scoreRateMap = new Map();
function allowScorePost(ip) {
  const now = Date.now();
  const key = String(ip || 'unknown');
  const rec = scoreRateMap.get(key);
  if (!rec || now - rec.start > 60000) {
    if (scoreRateMap.size > 500) scoreRateMap.clear();
    scoreRateMap.set(key, { start: now, count: 1 });
    return true;
  }
  rec.count += 1;
  return rec.count <= 15;
}

app.get('/api/leaderboard', async (_req, res) => {
  await leaderboard.ensureLoaded();
  res.setHeader('Cache-Control', 'no-store');
  res.json(leaderboard.getSummary());
});

app.post('/api/leaderboard/score', async (req, res) => {
  if (!allowScorePost(req.ip)) {
    return res.status(429).json({ ok: false, error: 'Demasiados envíos seguidos. Intenta en un minuto.' });
  }
  await leaderboard.ensureLoaded();
  const { game, name, score, seconds, diff } = req.body || {};
  let ok = false;
  if (game === 'vibora') {
    ok = leaderboard.recordViboraScore(name, score);
  } else if (game === 'sudoku') {
    ok = leaderboard.recordSudokuSolve(name, seconds, diff);
  } else if (game === 'palabra' || game === 'mahjong' || game === 'ahorcado') {
    ok = leaderboard.recordWin(game, name, false, diff || 'medium');
  } else if (game === 'bloques' || game === 'caballos' || game === 'vuelo') {
    ok = leaderboard.recordHighScore(game, name, score);
    if (ok && (game === 'caballos' || game === 'vuelo')) {
      leaderboard.recordWin(game, name, false, 'medium');
    }
  } else {
    return res.status(400).json({ ok: false, error: 'Juego no soportado.' });
  }
  res.json({ ok, summary: leaderboard.getSummary() });
});

// ===== Signed Wallet API (0% Firestore · HMAC-SHA256 Stateless · Anti-Tamper) =====
app.post('/api/wallet/sync', (req, res) => {
  const { token, name, importCode } = req.body || {};
  if (typeof importCode === 'string' && importCode.trim()) {
    const parsed = wallet.verifyToken(importCode.trim());
    if (!parsed) {
      return res.status(400).json({ ok: false, error: 'Código de cartera inválido o alterado.' });
    }
    const finalName = name && String(name).trim() ? wallet.cleanWalletName(name) : parsed.name;
    const newToken = wallet.issueToken(finalName, parsed.chips);
    return res.json({ ok: true, imported: true, name: finalName, chips: parsed.chips, token: newToken });
  }

  const verified = wallet.verifyToken(token);
  if (verified) {
    const finalName = name && String(name).trim() ? wallet.cleanWalletName(name) : verified.name;
    const outToken = finalName !== verified.name ? wallet.issueToken(finalName, verified.chips) : token.trim();
    return res.json({ ok: true, name: finalName, chips: verified.chips, token: outToken });
  }

  // First time (or tampered local token): issue fresh verified 1,000-chip wallet
  const cleanName = wallet.cleanWalletName(name);
  const freshToken = wallet.issueToken(cleanName, wallet.INITIAL_CHIPS);
  return res.json({
    ok: true,
    fresh: true,
    tampered: Boolean(token),
    name: cleanName,
    chips: wallet.INITIAL_CHIPS,
    token: freshToken
  });
});

app.post('/api/wallet/refill', (req, res) => {
  const { token, name } = req.body || {};
  const verified = wallet.verifyToken(token);
  if (!verified) {
    return res.status(400).json({ ok: false, error: 'Cartera no verificada.' });
  }
  if (verified.chips >= wallet.REFILL_THRESHOLD) {
    return res.status(400).json({ ok: false, error: 'Aún tienes fichas suficientes.', chips: verified.chips });
  }
  const finalName = name && String(name).trim() ? wallet.cleanWalletName(name) : verified.name;
  const newChips = verified.chips + wallet.REFILL_AMOUNT;
  const newToken = wallet.issueToken(finalName, newChips);
  return res.json({ ok: true, name: finalName, chips: newChips, token: newToken });
});

app.post('/api/wallet/caballos/bet', (req, res) => {
  const { token, name, stake, horseIdx, oddsList } = req.body || {};
  let verified = wallet.verifyToken(token);
  if (!verified) {
    verified = { name: wallet.cleanWalletName(name), chips: wallet.INITIAL_CHIPS };
  } else if (name && String(name).trim()) {
    verified.name = wallet.cleanWalletName(name);
  }
  const result = wallet.resolveCaballosRace({ wallet: verified, stake, horseIdx, oddsList });
  if (!result.ok) return res.status(400).json(result);
  const netDelta = result.won ? (result.payout - result.stake) : -result.stake;
  if (netDelta !== 0) {
    leaderboard.recordCoinsEarned(verified.name, netDelta, result.chips);
  }
  return res.json(result);
});

app.post('/api/wallet/vuelo/start', (req, res) => {
  const { token, name, stake } = req.body || {};
  let verified = wallet.verifyToken(token);
  if (!verified) {
    verified = { name: wallet.cleanWalletName(name), chips: wallet.INITIAL_CHIPS };
  } else if (name && String(name).trim()) {
    verified.name = wallet.cleanWalletName(name);
  }
  const result = wallet.startVueloRound({ wallet: verified, stake });
  if (!result.ok) return res.status(400).json(result);
  if (result.stake > 0) {
    leaderboard.recordCoinsEarned(verified.name, -result.stake, result.chips);
  }
  return res.json(result);
});

app.get('/api/wallet/vuelo/watch/:roundId', (req, res) => {
  const round = wallet.getVueloRound(req.params.roundId);
  if (!round) {
    return res.status(404).json({ ok: false, error: 'Vuelo no encontrado.' });
  }
  const remaining = Math.max(0, round.crashDurationMs - (Date.now() - round.startMs));
  if (remaining <= 0) {
    return res.json({ ok: true, crashed: true, crashAt: round.crashAt });
  }
  let finished = false;
  const timer = setTimeout(() => {
    if (finished) return;
    finished = true;
    res.json({ ok: true, crashed: true, crashAt: round.crashAt });
  }, Math.min(remaining, 36000));
  req.on('close', () => {
    finished = true;
    clearTimeout(timer);
  });
});

app.post('/api/wallet/vuelo/cashout', (req, res) => {
  const { roundId, autoTarget } = req.body || {};
  const result = wallet.cashoutVueloRound({ roundId, autoTarget });
  if (!result.ok) return res.status(400).json(result);
  if (result.cashedOut && result.payout > 0) {
    leaderboard.recordCoinsEarned(result.name, result.payout, result.chips);
  }
  return res.json(result);
});

app.post('/api/wallet/game/enter', (req, res) => {
  const { token, name } = req.body || {};
  let verified = wallet.verifyToken(token);
  if (!verified) {
    verified = { name: wallet.cleanWalletName(name), chips: wallet.INITIAL_CHIPS };
  } else if (name && String(name).trim()) {
    verified.name = wallet.cleanWalletName(name);
  }
  const result = wallet.enterGameFee({ wallet: verified });
  if (result.fee > 0) {
    leaderboard.recordCoinsEarned(verified.name, -result.fee, result.chips);
  }
  return res.json({ ...result, name: verified.name });
});

app.post('/api/wallet/game/reward', (req, res) => {
  if (!allowScorePost(req.ip)) {
    return res.status(429).json({ ok: false, error: 'Espera un momento antes de reclamar otro premio.' });
  }
  const { token, name, diff, score } = req.body || {};
  let verified = wallet.verifyToken(token);
  if (!verified) {
    verified = { name: wallet.cleanWalletName(name), chips: wallet.INITIAL_CHIPS };
  } else if (name && String(name).trim()) {
    verified.name = wallet.cleanWalletName(name);
  }
  const result = wallet.grantGameReward({ wallet: verified, diff, score });
  leaderboard.recordCoinsEarned(verified.name, result.reward, result.chips);
  return res.json({ ...result, name: verified.name });
});

app.post('/api/wallet/poker/settle', (req, res) => {
  const { token, name, settlement } = req.body || {};
  let verified = wallet.verifyToken(token);
  if (!verified) {
    verified = { name: wallet.cleanWalletName(name), chips: wallet.INITIAL_CHIPS };
  } else if (name && String(name).trim()) {
    verified.name = wallet.cleanWalletName(name);
  }
  const result = wallet.settlePokerHand({ wallet: verified, settlement });
  if (!result.ok) return res.status(400).json(result);
  if (!result.alreadySettled && result.delta !== 0) {
    leaderboard.recordCoinsEarned(verified.name, result.delta, result.chips);
  }
  return res.json({ ...result, name: verified.name });
});

function maybeRecordWin(room, gameId) {
  if (!room || !room.game) return;
  const g = room.game;
  if (room._winRecordedGameRef === g) return;
  const wId = g.winnerId || (typeof g.winner === 'string' ? g.winner : (g.winner && g.winner.id)) || null;
  if (!wId) return;
  room._winRecordedGameRef = g;
  const list = Array.isArray(g.players) ? g.players : (room.players || []);
  const winner = list.find((p) => p && p.id === wId);
  if (winner) {
    const hasBots = list.some((p) => p && p.isBot);
    const diff = hasBots ? (room.botLevel || g.botLevel || 'medium') : 'hard';
    leaderboard.recordWin(gameId, winner.name, Boolean(winner.isBot), diff);
    if (!winner.isBot) {
      const bonus = wallet.DIFF_REWARDS[diff] || 100;
      leaderboard.recordCoinsEarned(winner.name, bonus, 0);
    }
  }
}

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    rooms: rooms.size,
    scrabbleRooms: scrabbleRooms.size,
    cartasRooms: cartasRooms.size,
    filtroRooms: filtroRooms.size,
    broteRooms: broteRooms.size,
    flotaRooms: flotaRooms.size,
    cuatroRooms: cuatroRooms.size,
    ajedrezRooms: ajedrezRooms.size,
    goRooms: goRooms.size,
    dibujaRooms: dibujaRooms.size,
    golfRooms: golfRooms.size,
    sudokuRooms: sudokuRooms.size,
    viboraRooms: viboraRooms.size,
    pokerRooms: pokerRooms.size,
    ludoRooms: ludoRooms.size,
    bingoRooms: bingoRooms.size,
    bombaRooms: bombaRooms.size
  });
});

// Live active rooms directory across all 17 multiplayer room games (0% Firestore)
app.get('/api/active-rooms', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const sources = [
    { id: 'letras', title: 'Letras Cruzadas', icon: '🔤', route: '/letras', map: scrabbleRooms, canSpectate: true },
    { id: 'islas', title: 'Islas de Comercio', icon: '🏝️', route: '/islas', map: rooms, canSpectate: false },
    { id: 'ludo', title: 'Ludo Clásico', icon: '🎲', route: '/ludo', map: ludoRooms, canSpectate: false },
    { id: 'bingo', title: 'Bingo Royale', icon: '🎱', route: '/bingo', map: bingoRooms, canSpectate: false },
    { id: 'bomba', title: 'Bomba de Palabras', icon: '💣', route: '/bomba', map: bombaRooms, canSpectate: false },
    { id: 'poker', title: 'Póker Chain', icon: '♠️', route: '/poker', map: pokerRooms, canSpectate: false },
    { id: 'cartas', title: 'Última Carta', icon: '🃏', route: '/cartas', map: cartasRooms, canSpectate: false },
    { id: 'filtro', title: 'Sin Filtro', icon: '🎭', route: '/filtro', map: filtroRooms, canSpectate: false },
    { id: 'brote', title: 'Brote Lab', icon: '🦠', route: '/brote', map: broteRooms, canSpectate: false },
    { id: 'flota', title: 'Flota en Llamas', icon: '⚓', route: '/flota', map: flotaRooms, canSpectate: false },
    { id: 'cuatro', title: 'Cuatro Seguidas', icon: '🔴', route: '/cuatro', map: cuatroRooms, canSpectate: false },
    { id: 'ajedrez', title: 'Ajedrez & 960', icon: '♞', route: '/ajedrez', map: ajedrezRooms, canSpectate: false },
    { id: 'go', title: 'Go', icon: '⚫', route: '/go', map: goRooms, canSpectate: false },
    { id: 'dibuja', title: 'Dibuja y Adivina', icon: '🎨', route: '/dibuja', map: dibujaRooms, canSpectate: false },
    { id: 'golf', title: 'Golfito Pro', icon: '⛳', route: '/golf', map: golfRooms, canSpectate: false },
    { id: 'sudoku_vs', title: 'Sudoku Versus', icon: '🔢', route: '/sudoku', map: sudokuRooms, canSpectate: false },
    { id: 'vibora_vs', title: 'Víbora Versus', icon: '🐍', route: '/vibora', map: viboraRooms, canSpectate: false }
  ];

  const active = [];
  const now = Date.now();
  for (const src of sources) {
    for (const [code, room] of src.map.entries()) {
      const players = Array.isArray(room.players) ? room.players : [];
      const connectedHumans = players.filter((p) => !p.isBot && p.ws && p.ws.readyState === 1).length;
      const recentlyActive = connectedHumans > 0 || (room.emptySince && now - room.emptySince < 4 * 60 * 1000);
      if (!recentlyActive) continue;
      const bots = players.filter((p) => p.isBot).length;
      const humans = players.length - bots;
      const status = !room.game
        ? 'waiting'
        : room.game.phase === 'finished'
          ? 'finished'
          : 'playing';
      const spectators = Array.isArray(room.spectators)
        ? room.spectators.filter((s) => s.ws && s.ws.readyState === 1).length
        : 0;
      active.push({
        gameId: src.id,
        title: src.title,
        icon: src.icon,
        route: src.route,
        code,
        status,
        players: players.length,
        humans,
        bots,
        connectedHumans,
        spectators,
        names: players.map((p) => String(p.name || 'Jugador').replace(/\s*\(Bot\)$/i, '')).slice(0, 6),
        canSpectate: Boolean(src.canSpectate && status !== 'waiting'),
        createdAt: room.createdAt || now
      });
    }
  }

  active.sort((a, b) => {
    const rank = (s) => (s === 'playing' ? 0 : s === 'waiting' ? 1 : 2);
    return rank(a.status) - rank(b.status) || b.connectedHumans - a.connectedHumans || b.createdAt - a.createdAt;
  });

  res.json({ count: active.length, rooms: active.slice(0, 40) });
});

const rooms = new Map();
let roomPersister = null;
const scrabbleRooms = new Map();
const cartasRooms = new Map();
const filtroRooms = new Map();
const broteRooms = new Map();
const flotaRooms = new Map();
const cuatroRooms = new Map();
const ajedrezRooms = new Map();
const goRooms = new Map();
const dibujaRooms = new Map();
const golfRooms = new Map();
const sudokuRooms = new Map();
const viboraRooms = new Map();
const pokerRooms = new Map();
const ludoRooms = new Map();
const bingoRooms = new Map();
const bombaRooms = new Map();

function defaultSettings() {
  return {
    mode: 'classic', // 'classic' | 'seafarers' | 'knights' | 'blind'
    seafarersMap: 'random', // 'random' | 'four_islands' | 'new_shores'
    goldCount: 3, // 2 | 3 | 4
    victoryPoints: 10,
    timersEnabled: true,
    diceSeconds: 5,
    turnSeconds: 90,
    friendlyRobber: false,
    botDelayMs: 2000
  };
}

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(2).toString('hex').toUpperCase();
}

function generateId(prefix = 'p') {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function getColorObj(colorId, fallbackIdx = 0) {
  return PLAYER_COLORS.find((c) => c.id === colorId) || PLAYER_COLORS[fallbackIdx % PLAYER_COLORS.length];
}

function pickAvailableColorId(room, preferredId = null) {
  const used = new Set((room ? room.players : []).map((p) => p.colorId).filter(Boolean));
  if (preferredId && PLAYER_COLORS.some((c) => c.id === preferredId) && !used.has(preferredId)) {
    return preferredId;
  }
  const free = PLAYER_COLORS.find((c) => !used.has(c.id));
  return free ? free.id : PLAYER_COLORS[0].id;
}

function sendJson(ws, payload) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(payload));
  }
}

function syncRoomTimers(room) {
  const g = room.game;
  if (!g || g.phase === 'finished' || !room.settings.timersEnabled) {
    room.turnDeadline = null;
    room.diceDeadline = null;
    return;
  }

  const setupSub = (g.phase === 'setup_settlement' || g.phase === 'setup_road') ? g.phase : 'play';
  const turnKey = `${g.turnNumber}:${g.setupStep}:${setupSub}:${g.currentPlayer.id}`;
  if (room.lastTurnKey !== turnKey) {
    room.lastTurnKey = turnKey;
    room.botOfferedTradeThisTurn = false;
    room.turnDeadline = g.currentPlayer.isBot
      ? null
      : Date.now() + room.settings.turnSeconds * 1000;
  }

  if (g.phase === 'roll' && !g.currentPlayer.isBot) {
    if (!room.diceDeadline) {
      room.diceDeadline = Date.now() + room.settings.diceSeconds * 1000;
    }
  } else {
    room.diceDeadline = null;
  }
}

function broadcastRoom(room, skipBot = false) {
  if (roomPersister) roomPersister.markDirty();
  maybeRecordWin(room, 'islas');
  syncRoomTimers(room);

  const lobbyPlayers = room.players.map((p, idx) => ({
    id: p.id,
    name: p.name,
    isBot: p.isBot,
    style: p.style || 'classic',
    colorId: p.colorId || PLAYER_COLORS[idx % PLAYER_COLORS.length].id,
    connected: p.isBot ? true : Boolean(p.ws && p.ws.readyState === 1),
    isHost: p.id === room.hostId,
    color: getColorObj(p.colorId, idx)
  }));

  const now = Date.now();
  const timersPayload = {
    enabled: Boolean(room.settings.timersEnabled),
    diceDeadline: room.diceDeadline,
    turnDeadline: room.turnDeadline,
    diceSeconds: room.settings.diceSeconds,
    turnSeconds: room.settings.turnSeconds,
    serverNow: now
  };

  for (const p of room.players) {
    if (p.isBot || !p.ws || p.ws.readyState !== 1) continue;
    sendJson(p.ws, {
      type: 'state',
      room: {
        code: room.code,
        hostId: room.hostId,
        started: Boolean(room.game),
        settings: room.settings,
        availableColors: PLAYER_COLORS,
        players: lobbyPlayers,
        chat: room.chat.slice(-40)
      },
      timers: timersPayload,
      youId: p.id,
      game: room.game ? room.game.getStateFor(p.id) : null
    });
  }

  if (!skipBot) scheduleBotTurn(room);
}

// --- Auto-Resolution Helpers for Turn / Dice Timeouts ---

function autoResolveDiscard(game, playerId) {
  const pl = game.getPlayer(playerId);
  let need = game.pendingDiscards[playerId];
  const toDiscard = { wood: 0, brick: 0, sheep: 0, wheat: 0, ore: 0 };
  while (need > 0) {
    const sorted = [...RESOURCES].sort((a, b) => (pl.resources[b] - toDiscard[b]) - (pl.resources[a] - toDiscard[a]));
    toDiscard[sorted[0]]++;
    need--;
  }
  game.discardResources(playerId, toDiscard);
}

function autoResolveGoldPick(game, playerId) {
  const pl = game.getPlayer(playerId);
  const need = game.pendingGoldPicks[playerId];
  const picks = [];
  for (let i = 0; i < need; i++) {
    const sorted = [...RESOURCES].sort((a, b) => pl.resources[a] - pl.resources[b]);
    picks.push(sorted[0]);
  }
  game.pickGoldResource(playerId, picks);
}

function pickBestRobberHex(game, moverId) {
  const candidates = game.hexes
    .filter((h) => {
      if (h.terrain === 'sea') {
        if (!game.isSeafarers || h.id === game.pirateHex) return false;
        return true;
      }
      if (h.id === game.robberHex) return false;
      if (h.terrain === 'desert') return false;
      if (game.friendlyRobber) {
        const opps = new Set();
        for (const vid of h.vertices) {
          const b = game.vertices[vid].building;
          if (b && b.playerId !== moverId) opps.add(b.playerId);
        }
        if (opps.size > 0 && [...opps].every((oid) => game.getPublicVP(oid) <= 2)) return false;
      }
      return true;
    })
    .map((h) => {
      const pips = pipScore(h.number);
      let oppThreat = 0;
      let ownWeight = 0;
      if (h.terrain === 'sea') {
        for (const eid of h.edges) {
          const s = game.edges[eid].ship;
          if (!s) continue;
          if (s === moverId) ownWeight += 1;
          else {
            const opp = game.getPlayer(s);
            const hasCards = opp && RESOURCES.reduce((acc, r) => acc + (opp.resources[r] || 0), 0) > 0;
            oppThreat += 6 + game.getPublicVP(s) + (hasCards ? 4 : 0);
          }
        }
      } else {
        for (const vid of h.vertices) {
          const b = game.vertices[vid].building;
          if (!b) continue;
          const bMult = b.type === 'city' ? 2 : 1;
          if (b.playerId === moverId) {
            ownWeight += bMult;
          } else {
            const opp = game.getPlayer(b.playerId);
            const hasCards = opp && RESOURCES.reduce((acc, r) => acc + (opp.resources[r] || 0), 0) > 0;
            oppThreat += (8 + game.getPublicVP(b.playerId) * 2) * bMult + (hasCards ? 5 : 0);
          }
        }
      }
      // Prefer blocking productive opponent hexes (especially leaders) and never self-block if avoidable
      const rank = oppThreat * (1 + pips * 0.28) + pips * 2 - ownWeight * 22;
      return { id: h.id, rank };
    })
    .sort((a, b) => b.rank - a.rank);

  if (candidates.length > 0) return candidates[0].id;
  const fallback = game.hexes.find((h) => h.id !== game.robberHex && h.terrain !== 'sea' && h.terrain !== 'desert')
    || game.hexes.find((h) => h.id !== game.robberHex && h.terrain !== 'sea');
  return fallback ? fallback.id : game.robberHex;
}

function handleTimeoutTick() {
  const now = Date.now();
  for (const room of rooms.values()) {
    const g = room.game;
    if (!g || g.phase === 'finished' || !room.settings.timersEnabled) continue;

    // 1. 5-second dice timeout
    if (room.diceDeadline && now >= room.diceDeadline && g.phase === 'roll' && !g.currentPlayer.isBot) {
      room.diceDeadline = null;
      try {
        g.addLog(`⏱️ Tiempo de dados agotado para ${g.currentPlayer.name} — tirada automática.`, 'dice');
        g.rollDice(g.currentPlayer.id);
        broadcastRoom(room);
      } catch (_e) { /* ignore */ }
      continue;
    }

    // 2. 90-second turn timeout
    if (room.turnDeadline && now >= room.turnDeadline && !g.currentPlayer.isBot) {
      const pid = g.currentPlayer.id;
      try {
        g.addLog(`⏱️ Tiempo de turno agotado para ${g.currentPlayer.name}.`, 'turn');
        if (g.phase === 'setup_settlement') {
          const valid = g.getValidSetupSettlements();
          if (valid.length) g.placeSetupSettlement(pid, pickSetupVertex(g, valid));
          const validR = g.getValidSetupRoads();
          if (g.phase === 'setup_road' && validR.length) g.placeSetupRoad(pid, pickSetupRoad(g, validR));
        } else if (g.phase === 'setup_road') {
          const validR = g.getValidSetupRoads();
          if (validR.length) g.placeSetupRoad(pid, pickSetupRoad(g, validR));
        } else if (g.phase === 'roll') {
          g.rollDice(pid);
          if (g.phase === 'main') g.endTurn(pid);
        } else if (g.phase === 'discard') {
          for (const dPid of Object.keys(g.pendingDiscards)) {
            autoResolveDiscard(g, dPid);
          }
          if (g.phase === 'move_robber') {
            g.moveRobber(pid, pickBestRobberHex(g, pid));
          }
          if (g.phase === 'steal' && g.stealCandidates.length) {
            g.stealFrom(pid, g.stealCandidates[0]);
          }
          if (g.phase === 'main') g.endTurn(pid);
        } else if (g.phase === 'gold_pick') {
          for (const gPid of Object.keys(g.pendingGoldPicks)) {
            autoResolveGoldPick(g, gPid);
          }
          if (g.phase === 'main') g.endTurn(pid);
        } else if (g.phase === 'move_robber') {
          g.moveRobber(pid, pickBestRobberHex(g, pid));
          if (g.phase === 'steal' && g.stealCandidates.length) g.stealFrom(pid, g.stealCandidates[0]);
          if (g.phase === 'main') g.endTurn(pid);
        } else if (g.phase === 'steal') {
          if (g.stealCandidates.length) g.stealFrom(pid, g.stealCandidates[0]);
          if (g.phase === 'main') g.endTurn(pid);
        } else if (g.phase === 'road_building') {
          while (g.phase === 'road_building') {
            const vr = g.getValidRoads(pid);
            const vs = g.getValidShips(pid);
            if (vr.length) g.buildRoad(pid, vr[0]);
            else if (vs.length) g.buildShip(pid, vs[0]);
            else {
              g.roadBuildingRemaining = 0;
              g.phase = 'main';
            }
          }
          if (g.phase === 'main') g.endTurn(pid);
        } else if (g.phase === 'main') {
          g.endTurn(pid);
        }
        broadcastRoom(room);
      } catch (_e) { /* ignore */ }
    }
  }
}

const timeoutTickInterval = setInterval(() => {
  if (rooms.size > 0) handleTimeoutTick();
}, 1000);
timeoutTickInterval.unref();

// --- Smart, Naturally-Paced Bot AI (with Player-to-Player Trade Offers) ---

function scheduleBotTurn(room) {
  if (!room.game || room.game.phase === 'finished') return;
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }

  const game = room.game;
  const delay = Math.max(900, Number(room.settings.botDelayMs) || 2000);

  // 1. Bot discard
  if (game.phase === 'discard') {
    const botId = Object.keys(game.pendingDiscards).find((pid) => {
      const pl = game.getPlayer(pid);
      return pl && pl.isBot;
    });
    if (botId) {
      room.botTimer = setTimeout(() => {
        try {
          autoResolveDiscard(game, botId);
          broadcastRoom(room);
        } catch (_err) { /* ignore */ }
      }, Math.round(delay * 0.7));
      return;
    }
  }

  // 2. Bot Gold River pick (Alta Mar)
  if (game.phase === 'gold_pick') {
    const botId = Object.keys(game.pendingGoldPicks).find((pid) => {
      const pl = game.getPlayer(pid);
      return pl && pl.isBot;
    });
    if (botId) {
      room.botTimer = setTimeout(() => {
        try {
          autoResolveGoldPick(game, botId);
          broadcastRoom(room);
        } catch (_err) { /* ignore */ }
      }, Math.round(delay * 0.7));
      return;
    }
  }

  // 3. Bot responding to someone else's trade offer
  if (game.activeTrade) {
    const pendingBotId = Object.keys(game.activeTrade.responses).find((pid) => {
      const pl = game.getPlayer(pid);
      return pl && pl.isBot && game.activeTrade.responses[pid] === 'pending';
    });
    if (pendingBotId) {
      room.botTimer = setTimeout(() => {
        try {
          if (!game.activeTrade) return;
          const bot = game.getPlayer(pendingBotId);
          if (!bot) return;
          const t = game.activeTrade;
          const canPay = hasResources(bot.resources, t.want);
          const giveTotal = RESOURCES.reduce((s, r) => s + t.give[r], 0);
          const wantTotal = RESOURCES.reduce((s, r) => s + t.want[r], 0);
          let score = 0;
          if (canPay) {
            for (const r of RESOURCES) {
              const recv = t.give[r] || 0;
              const pay = t.want[r] || 0;
              const have = bot.resources[r] || 0;
              if (recv > 0) score += recv * (have === 0 ? 1.8 : (have === 1 ? 1.2 : 0.7));
              if (pay > 0) score -= pay * (have - pay <= 0 ? 1.7 : (have >= 3 ? 0.65 : 1.0));
            }
          }
          const accept = canPay && ((giveTotal > wantTotal && score > -0.2) || (giveTotal === wantTotal && score >= 0.4));
          game.respondTrade(pendingBotId, t.id, accept);
          broadcastRoom(room);
        } catch (_err) { /* ignore */ }
      }, Math.round(delay * 0.8));
      return;
    }

    // If the active trade was proposed BY the current bot:
    // 1) If someone accepted (preferring human accepters), confirm the trade!
    // 2) Otherwise give human players 6.5s to accept/decline before withdrawing.
    if (game.activeTrade.fromId === game.currentPlayer.id && game.currentPlayer.isBot) {
      const acceptedIds = Object.keys(game.activeTrade.responses).filter((pid) => game.activeTrade.responses[pid] === 'accepted');
      if (acceptedIds.length > 0) {
        const chosenId = acceptedIds.find((pid) => {
          const pl = game.getPlayer(pid);
          return pl && !pl.isBot;
        }) || acceptedIds[0];
        room.botTimer = setTimeout(() => {
          try {
            if (game.activeTrade && game.activeTrade.fromId === game.currentPlayer.id) {
              game.confirmTrade(game.currentPlayer.id, game.activeTrade.id, chosenId);
              broadcastRoom(room);
            }
          } catch (_err) { /* ignore */ }
        }, 650);
        return;
      }

      const anyPending = Object.values(game.activeTrade.responses).some((st) => st === 'pending');
      const elapsed = Date.now() - (game.activeTrade.createdAt || Date.now());
      const waitLeft = anyPending ? Math.max(500, 6500 - elapsed) : 1200;
      room.botTimer = setTimeout(() => {
        try {
          if (game.activeTrade && game.activeTrade.fromId === game.currentPlayer.id) {
            game.addLog(`${game.currentPlayer.name} retiró su oferta de intercambio.`, 'trade');
            game.cancelTrade(game.currentPlayer.id);
            broadcastRoom(room);
          }
        } catch (_err) { /* ignore */ }
      }, waitLeft);
      return;
    }
  }

  const current = game.currentPlayer;
  if (!current || !current.isBot) return;

  room.botTimer = setTimeout(() => {
    try {
      executeBotStep(room, current.id);
      broadcastRoom(room);
    } catch (_err) {
      try {
        if (game.phase === 'main') {
          game.endTurn(current.id);
          broadcastRoom(room);
        }
      } catch (_e) { /* ignore */ }
    }
  }, delay);
}

function pipScore(num) {
  if (!num) return 0;
  return 6 - Math.abs(7 - num);
}

function countLandHexes(game, vertexId) {
  const v = game.vertices[vertexId];
  if (!v) return 0;
  let count = 0;
  for (const hid of v.hexes) {
    const h = game.hexes[hid];
    if (h && h.terrain !== 'sea') count++;
  }
  return count;
}

function pickSetupVertex(game, valid) {
  if (!valid || valid.length === 0) return null;
  if (game.isBlind && !game.boardRevealed) {
    // Fair Blind strategy: only uses public geometry (number of adjacent land hexes),
    // never peeking at hidden terrain or numbers. Strongly prefers interior 3-hex spots over ports/edges.
    const scored = valid.map((vid) => ({
      vid,
      landCount: countLandHexes(game, vid),
      hasPort: Boolean(game.vertices[vid] && game.vertices[vid].port)
    }));
    const bestLand = Math.max(...scored.map((x) => x.landCount));
    let pool = scored.filter((x) => x.landCount === bestLand && !x.hasPort);
    if (pool.length === 0) pool = scored.filter((x) => x.landCount === bestLand);
    return pool[Math.floor(Math.random() * pool.length)].vid;
  }
  const sorted = [...valid].sort((a, b) => {
    const sa = game.vertices[a].hexes.reduce((s, hid) => s + pipScore(game.hexes[hid].number), 0);
    const sb = game.vertices[b].hexes.reduce((s, hid) => s + pipScore(game.hexes[hid].number), 0);
    return sb - sa;
  });
  return sorted[0];
}

function pickSetupRoad(game, valid) {
  if (!valid || valid.length === 0) return null;
  const isBlindHidden = game.isBlind && !game.boardRevealed;
  const scored = valid.map((eid) => {
    const e = game.edges[eid];
    const scoreOf = (vid) => isBlindHidden
      ? countLandHexes(game, vid) * 10 - (game.vertices[vid] && game.vertices[vid].port ? 4 : 0)
      : game.vertices[vid].hexes.reduce((s, hid) => s + pipScore(game.hexes[hid].number), 0);
    return { eid, score: Math.max(scoreOf(e.v1), scoreOf(e.v2)) };
  });
  const maxScore = Math.max(...scored.map((x) => x.score));
  const pool = scored.filter((x) => x.score === maxScore);
  return pool[Math.floor(Math.random() * pool.length)].eid;
}

function executeBotStep(room, botId) {
  const game = room.game;
  const bot = game.getPlayer(botId);

  if (game.phase === 'setup_settlement') {
    const valid = game.getValidSetupSettlements();
    game.placeSetupSettlement(botId, pickSetupVertex(game, valid));
    return;
  }

  if (game.phase === 'setup_road') {
    const valid = game.getValidSetupRoads();
    game.placeSetupRoad(botId, pickSetupRoad(game, valid));
    return;
  }

  if (game.phase === 'roll') {
    game.rollDice(botId);
    return;
  }

  if (game.phase === 'move_robber') {
    game.moveRobber(botId, pickBestRobberHex(game, botId));
    return;
  }

  if (game.phase === 'steal') {
    const cands = [...game.stealCandidates];
    cands.sort((a, b) => (game.getPublicVP(b) - game.getPublicVP(a)) || (Math.random() - 0.5));
    game.stealFrom(botId, cands[0]);
    return;
  }

  if (game.phase === 'road_building') {
    const vr = game.getValidRoads(botId);
    const vs = game.getValidShips(botId);
    if (vr.length > 0) game.buildRoad(botId, vr[0]);
    else if (vs.length > 0) game.buildShip(botId, vs[0]);
    return;
  }

  if (game.phase === 'main') {
    const scoreVertex = (vid, forCity = false) => {
      const v = game.vertices[vid];
      if (!v) return 0;
      let s = 0;
      const seenTerrain = new Set();
      for (const hid of v.hexes) {
        const h = game.hexes[hid];
        if (!h || h.terrain === 'sea' || h.terrain === 'desert') continue;
        const p = pipScore(h.number);
        s += p * 2;
        if (!seenTerrain.has(h.terrain)) { seenTerrain.add(h.terrain); s += 2; }
        if (forCity && game.isKnights && ['wood', 'sheep', 'ore'].includes(h.terrain)) s += p;
      }
      if (!forCity && v.port) s += 3;
      return s;
    };

    const pickGoalResource = (exclude = null) => {
      const goals = [BUILD_COSTS.city, BUILD_COSTS.settlement, BUILD_COSTS.road];
      for (const cost of goals) {
        const missing = RESOURCES.filter((r) => r !== exclude && (cost[r] || 0) > (bot.resources[r] || 0));
        if (missing.length === 1) return missing[0];
      }
      const zero = RESOURCES.filter((r) => r !== exclude && (bot.resources[r] || 0) === 0);
      if (zero.length > 0) return zero[Math.floor(Math.random() * zero.length)];
      return RESOURCES.find((r) => r !== exclude) || RESOURCES[0];
    };

    // 1. Upgrade best city
    if (hasResources(bot.resources, BUILD_COSTS.city)) {
      const cities = game.getValidCities(botId);
      if (cities.length > 0) {
        cities.sort((a, b) => scoreVertex(b, true) - scoreVertex(a, true));
        game.buildCity(botId, cities[0]);
        return;
      }
    }
    // 2. Build best settlement
    if (hasResources(bot.resources, BUILD_COSTS.settlement)) {
      const settlements = game.getValidSettlements(botId);
      if (settlements.length > 0) {
        settlements.sort((a, b) => scoreVertex(b, false) - scoreVertex(a, false));
        game.buildSettlement(botId, settlements[0]);
        return;
      }
    }
    // 2b. In Cities & Knights, upgrade city track, recruit or activate knights to defend against Barbarians
    if (game.isKnights) {
      for (const comm of ['paper', 'cloth', 'coin']) {
        const nextCost = bot.improvements[comm] + 1;
        if (bot.improvements[comm] < 5 && bot.commodities[comm] >= nextCost) {
          try {
            game.upgradeCityTrack(botId, comm);
            return;
          } catch (_e) { /* no city */ }
        }
      }
      // Chase robber away if blocking one of bot's hexes with an active knight
      const chaseSpots = game.getValidChaseRobberKnights(botId);
      if (chaseSpots.length > 0) {
        game.chaseRobberWithKnight(botId, chaseSpots[0]);
        return;
      }
      if (hasResources(bot.resources, BUILD_COSTS.activateKnight)) {
        const toAct = game.getValidActivateKnights(botId);
        if (toAct.length > 0) {
          game.activateKnight(botId, toAct[0]);
          return;
        }
      }
      if (hasResources(bot.resources, BUILD_COSTS.knight)) {
        const upgradable = game.getValidUpgradeKnights(botId);
        if (upgradable.length > 0 && game.barbarianPos >= 3) {
          game.upgradeKnight(botId, upgradable[0]);
          return;
        }
        const spots = game.getValidKnightSpots(botId);
        if (spots.length > 0 && bot.knightsLeft > 3) {
          game.recruitKnight(botId, spots[0]);
          return;
        }
      }
    }
    // 2c. Corsarios y Rutas / Mega: raid Pirate Lairs or spend Gold Coins
    if (game.isExplorers) {
      if (hasResources(bot.resources, { sheep: 1, ore: 1 })) {
        const lairs = game.getValidPirateLairs(botId);
        if (lairs.length > 0) {
          game.raidPirateLair(botId, lairs[0]);
          return;
        }
      }
      if (bot.goldCoins >= 2) {
        game.buyWithGold(botId, pickGoalResource());
        return;
      }
    }
    // 2d. Mercaderes y Pesca / Mega: complete Caravan Delivery or spend Fish
    if (game.isTraders) {
      if (bot.deliveries < 3 && hasResources(bot.resources, bot.deliveryContract)) {
        game.completeDelivery(botId);
        return;
      }
      if (bot.fish >= 3) {
        game.spendFish(botId, 3, { resource: pickGoalResource() });
        return;
      }
    }
    // 3. In Alta Mar/Explorers/Mega, build a ship or occasionally relocate an open-end ship
    if (game.isSeafarers) {
      if (hasResources(bot.resources, BUILD_COSTS.ship)) {
        const ships = game.getValidShips(botId);
        if (ships.length > 0 && bot.shipsLeft > 5 && Math.random() < 0.65) {
          game.buildShip(botId, ships[Math.floor(Math.random() * ships.length)]);
          return;
        }
      }
      if (!game.movedShipThisTurn && Math.random() < 0.25) {
        const movable = game.getValidMovableShips(botId);
        const dests = game.getValidShips(botId);
        if (movable.length > 0 && dests.length > 0) {
          const fromId = movable[0];
          const toId = dests.find((id) => id !== fromId);
          if (toId !== undefined) {
            try { game.moveShip(botId, fromId, toId); return; } catch (_e) { /* ignore */ }
          }
        }
      }
    }
    // 4. Build best road (towards highest-value buildable vertex)
    if (hasResources(bot.resources, BUILD_COSTS.road)) {
      const roads = game.getValidRoads(botId);
      if (roads.length > 0 && bot.roadsLeft > 4) {
        roads.sort((a, b) => {
          const ea = game.edges[a];
          const eb = game.edges[b];
          const sa = Math.max(scoreVertex(ea.v1, false), scoreVertex(ea.v2, false));
          const sb = Math.max(scoreVertex(eb.v1, false), scoreVertex(eb.v2, false));
          return sb - sa;
        });
        game.buildRoad(botId, roads[0]);
        return;
      }
    }
    // 5. Propose a player-to-player trade (blind: bot only knows its own hand)
    const hasHumans = game.players.some((p) => !p.isBot && p.id !== botId);
    if (hasHumans && !room.botOfferedTradeThisTurn && !game.activeTrade) {
      const surpluses = RESOURCES.filter((r) => bot.resources[r] >= 2);
      if (surpluses.length > 0 && Math.random() < 0.65) {
        const surplus = surpluses[Math.floor(Math.random() * surpluses.length)];
        const needed = pickGoalResource(surplus);
        if (needed && needed !== surplus) {
          room.botOfferedTradeThisTurn = true;
          try {
            game.proposeTrade(botId, { [surplus]: 1 }, { [needed]: 1 });
            return;
          } catch (_e) { /* continue bot turn */ }
        }
      } else {
        room.botOfferedTradeThisTurn = true;
      }
    }
    // 6. Buy dev card
    if (hasResources(bot.resources, BUILD_COSTS.devCard) && game.devDeck.length > 0) {
      game.buyDevCard(botId);
      return;
    }
    // 7. Bank trade toward build goal
    const abundant = RESOURCES.find((r) => bot.resources[r] >= game.getBankTradeRate(botId, r));
    if (abundant) {
      const scarce = pickGoalResource(abundant);
      if (scarce && scarce !== abundant) {
        game.bankTrade(botId, abundant, scarce);
        return;
      }
    }
    // 8. Play dev card (knight, year_of_plenty, road_building)
    if (!game.playedDevCardThisTurn) {
      const playable = bot.devCards.filter((c) => c.boughtTurn < game.turnNumber && c.type !== 'vp');
      const yop = playable.find((c) => c.type === 'year_of_plenty');
      if (yop) {
        const r1 = pickGoalResource();
        const r2 = pickGoalResource(r1);
        game.playDevCard(botId, yop.id, { resources: [r1, r2] });
        return;
      }
      const rb = playable.find((c) => c.type === 'road_building');
      if (rb && game.getValidRoads(botId).length > 0) {
        game.playDevCard(botId, rb.id);
        return;
      }
      const knight = playable.find((c) => c.type === 'knight');
      if (knight) {
        game.playDevCard(botId, knight.id);
        return;
      }
    }
    // 9. End turn
    game.endTurn(botId);
  }
}

// --- WebSocket Connection Handling & Keepalive Heartbeat ---
const IDLE_LOBBY_WS_MS = 90 * 1000;      // Close pre-warmed lobby WS if unused for 90s (allows Cloud Run scale-to-zero)
const IDLE_ROOM_WS_MS = 25 * 60 * 1000;  // Close silent room WS after 25m with zero user actions
const MAX_WS_CLIENTS = 150;

const wsHeartbeat = setInterval(() => {
  const now = Date.now();
  for (const client of wss.clients) {
    if (client.isAlive === false) {
      try { client.terminate(); } catch (_e) {}
      continue;
    }
    const idleMs = now - (client._lastActivityAt || now);
    if (!client._inRoom && idleMs >= IDLE_LOBBY_WS_MS) {
      try { client.close(1000, 'idle_lobby'); } catch (_e) {}
      continue;
    }
    if (client._inRoom && idleMs >= IDLE_ROOM_WS_MS) {
      try { client.close(1000, 'idle_room'); } catch (_e) {}
      continue;
    }
    client.isAlive = false;
    try { client.ping(); } catch (_e) {}
  }
}, 45000);
wsHeartbeat.unref();

wss.on('connection', (ws, req) => {
  if (wss.clients.size > MAX_WS_CLIENTS) {
    try { ws.close(1013, 'server_busy'); } catch (_e) {}
    return;
  }
  ws.isAlive = true;
  ws._inRoom = false;
  ws._lastActivityAt = Date.now();
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', (raw) => {
    ws.isAlive = true;
    try {
      const s = raw.toString();
      if (s.includes('"ping"')) return; // pings keep alive, don't reset user idle timer
      ws._lastActivityAt = Date.now();
      if (s.includes('"create_room"') || s.includes('"join_room"')) ws._inRoom = true;
      else if (s.includes('"leave_room"')) ws._inRoom = false;
    } catch (_e) {
      ws._lastActivityAt = Date.now();
    }
  });
  const wsPath = req && req.url ? req.url.split('?')[0].replace(/\/+$/, '') : '';
  if (wsPath === '/ws-scrabble') { attachScrabbleSocket(ws); return; }
  if (wsPath === '/ws-cartas') { attachCartasSocket(ws); return; }
  if (wsPath === '/ws-filtro') { attachFiltroSocket(ws); return; }
  if (wsPath === '/ws-brote') { attachBroteSocket(ws); return; }
  if (wsPath === '/ws-flota') { attachFlotaSocket(ws); return; }
  if (wsPath === '/ws-cuatro') { attachCuatroSocket(ws); return; }
  if (wsPath === '/ws-ajedrez') { attachAjedrezSocket(ws); return; }
  if (wsPath === '/ws-golf') { attachGolfSocket(ws); return; }
  if (wsPath === '/ws-go') { attachGoSocket(ws); return; }
  if (wsPath === '/ws-dibuja') { attachDibujaSocket(ws); return; }
  if (wsPath === '/ws-sudoku') { attachSudokuSocket(ws); return; }
  if (wsPath === '/ws-vibora') { attachViboraSocket(ws); return; }
  if (wsPath === '/ws-poker') { attachPokerSocket(ws); return; }
  if (wsPath === '/ws-ludo') { attachLudoSocket(ws); return; }
  if (wsPath === '/ws-bingo') { attachBingoSocket(ws); return; }
  if (wsPath === '/ws-bomba') { attachBombaSocket(ws); return; }
  let currentRoom = null;
  let currentPlayer = null;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch (_e) {
      return sendJson(ws, { type: 'error', message: 'Mensaje inválido.' });
    }

    try {
      switch (msg.type) {
        case 'create_room': {
          const validStyles = ['classic', 'nordic', 'oriental', 'desert', 'fortress'];
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador 1';
          const style = validStyles.includes(msg.style) ? msg.style : 'classic';
          const colorId = pickAvailableColorId(null, msg.colorId);
          const code = generateRoomCode();
          const player = {
            id: generateId('p'),
            token: generateId('t'),
            name,
            isBot: false,
            style,
            colorId,
            ws
          };
          const initSettings = defaultSettings();
          const allModes = ['classic', 'seafarers', 'blind', 'knights', 'explorers', 'traders', 'mega'];
          const vpDefaults = { classic: 10, blind: 10, seafarers: 12, traders: 12, knights: 13, explorers: 14, mega: 16 };
          if (allModes.includes(msg.mode)) {
            initSettings.mode = msg.mode;
            initSettings.victoryPoints = vpDefaults[msg.mode] || 10;
          }
          const room = {
            code,
            hostId: player.id,
            players: [player],
            settings: initSettings,
            game: null,
            chat: [],
            botTimer: null,
            turnDeadline: null,
            diceDeadline: null,
            lastTurnKey: null,
            botOfferedTradeThisTurn: false,
            createdAt: Date.now()
          };
          rooms.set(code, room);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastRoom(room);
          break;
        }

        case 'join_room': {
          const validStyles = ['classic', 'nordic', 'oriental', 'desert', 'fortress'];
          const code = String(msg.code || '').trim().toUpperCase();
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador';
          const style = validStyles.includes(msg.style) ? msg.style : 'classic';
          const token = msg.token || null;
          const room = rooms.get(code);
          if (!room) throw new Error(`No existe la sala "${code}".`);

          // Helper to reclaim a seat (either disconnected or temporarily taken over by a Bot after leaving)
          const reclaimSeat = (existing) => {
            if (existing.leftByChoice || existing.isBot) {
              existing.isBot = false;
              existing.leftByChoice = false;
              existing.name = existing.originalName || existing.name.replace(/ \(Bot\)$/, '');
              if (room.game) {
                const gPlayer = room.game.players.find((p) => p.id === existing.id);
                if (gPlayer) {
                  gPlayer.isBot = false;
                  gPlayer.name = existing.name;
                }
                room.game.addLog(`🔁 ${existing.name} volvió a la partida y retomó el control.`, 'turn');
              }
            }
            if (!existing.token) existing.token = generateId('t');
            existing.ws = ws;
            currentRoom = room;
            currentPlayer = existing;
            sendJson(ws, { type: 'joined', code, playerId: existing.id, token: existing.token });
            broadcastRoom(room);
          };

          if (token) {
            const existing = room.players.find((p) => p.token === token && (!p.isBot || p.leftByChoice));
            if (existing) {
              reclaimSeat(existing);
              return;
            }
          }

          if (room.game) {
            const nameLower = name.toLowerCase();
            const reclaimable = room.players.find(
              (p) => p.leftByChoice && (p.originalName || p.name.replace(/ \(Bot\)$/, '')).toLowerCase() === nameLower
            );
            if (reclaimable) {
              reclaimSeat(reclaimable);
              return;
            }
            throw new Error('La partida ya comenzó. Si saliste antes, usa el mismo nombre o el botón "Volver a la partida".');
          }
          if (room.players.length >= 4) throw new Error('La sala está llena (máximo 4 jugadores).');

          const colorId = pickAvailableColorId(room, msg.colorId);
          const player = {
            id: generateId('p'),
            token: generateId('t'),
            name,
            isBot: false,
            style,
            colorId,
            ws
          };
          room.players.push(player);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastRoom(room);
          break;
        }

        case 'set_style': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          const validStyles = ['classic', 'nordic', 'oriental', 'desert', 'fortress'];
          if (!validStyles.includes(msg.style)) throw new Error('Estilo de arquitectura inválido.');
          currentPlayer.style = msg.style;
          if (currentRoom.game) {
            const gPlayer = currentRoom.game.players.find((p) => p.id === currentPlayer.id);
            if (gPlayer) gPlayer.style = msg.style;
          }
          broadcastRoom(currentRoom);
          break;
        }

        case 'set_color': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          const targetColor = PLAYER_COLORS.find((c) => c.id === msg.colorId);
          if (!targetColor) throw new Error('Color inválido.');
          if (currentPlayer.colorId === targetColor.id) break;

          const occupant = currentRoom.players.find((p) => p.id !== currentPlayer.id && p.colorId === targetColor.id);
          if (occupant) {
            if (!occupant.isBot) {
              throw new Error(`El color ${targetColor.name} ya lo usa ${occupant.name}.`);
            }
            // Swap bot to the player's previous color so humans can always claim any bot's color
            const oldColorId = currentPlayer.colorId;
            occupant.colorId = oldColorId;
            if (currentRoom.game) {
              const gOcc = currentRoom.game.players.find((p) => p.id === occupant.id);
              if (gOcc) gOcc.color = getColorObj(oldColorId);
            }
          }

          currentPlayer.colorId = targetColor.id;
          if (currentRoom.game) {
            const gPlayer = currentRoom.game.players.find((p) => p.id === currentPlayer.id);
            if (gPlayer) gPlayer.color = targetColor;
          }
          broadcastRoom(currentRoom);
          break;
        }

        case 'update_settings': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede cambiar las reglas.');
          if (currentRoom.game) throw new Error('No puedes cambiar reglas con la partida iniciada.');

          const s = msg.settings || {};
          const allModes = ['classic', 'seafarers', 'blind', 'knights', 'explorers', 'traders', 'mega'];
          const vpDefaults = { classic: 10, blind: 10, seafarers: 12, traders: 12, knights: 13, explorers: 14, mega: 16 };
          if (allModes.includes(s.mode)) {
            if (s.mode !== currentRoom.settings.mode && s.victoryPoints === undefined) {
              currentRoom.settings.victoryPoints = vpDefaults[s.mode] || 10;
            }
            currentRoom.settings.mode = s.mode;
          }
          if ([8, 10, 12, 13, 14, 16].includes(Number(s.victoryPoints))) {
            currentRoom.settings.victoryPoints = Number(s.victoryPoints);
          }
          if (typeof s.timersEnabled === 'boolean') {
            currentRoom.settings.timersEnabled = s.timersEnabled;
          }
          if (typeof s.friendlyRobber === 'boolean') {
            currentRoom.settings.friendlyRobber = s.friendlyRobber;
          }
          if ([1200, 2000, 2800].includes(Number(s.botDelayMs))) {
            currentRoom.settings.botDelayMs = Number(s.botDelayMs);
          }
          if (['random', 'four_islands', 'new_shores'].includes(s.seafarersMap)) {
            currentRoom.settings.seafarersMap = s.seafarersMap;
          }
          if ([2, 3, 4].includes(Number(s.goldCount))) {
            currentRoom.settings.goldCount = Number(s.goldCount);
          }
          broadcastRoom(currentRoom);
          break;
        }

        case 'add_bot': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede añadir bots.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          if (currentRoom.players.length >= 4) throw new Error('Máximo 4 jugadores.');

          const botNames = ['Bot Marco', 'Bot Sofía', 'Bot León', 'Bot Clara'];
          const botStyles = ['nordic', 'oriental', 'desert', 'fortress'];
          const used = new Set(currentRoom.players.map((p) => p.name));
          const botName = botNames.find((n) => !used.has(n)) || `Bot ${currentRoom.players.length + 1}`;
          currentRoom.players.push({
            id: generateId('bot'),
            token: null,
            name: botName,
            isBot: true,
            style: botStyles[currentRoom.players.length % botStyles.length],
            colorId: pickAvailableColorId(currentRoom),
            ws: null
          });
          broadcastRoom(currentRoom);
          break;
        }

        case 'remove_bot': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede quitar bots.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          const idx = currentRoom.players.findIndex((p) => p.id === msg.botId && p.isBot);
          if (idx !== -1) {
            currentRoom.players.splice(idx, 1);
            broadcastRoom(currentRoom);
          }
          break;
        }

        case 'start_game': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede iniciar la partida.');
          if (currentRoom.players.length < 3 || currentRoom.players.length > 4) {
            throw new Error('Se necesitan 3 o 4 jugadores para empezar.');
          }
          currentRoom.lastTurnKey = null;
          const shuffled = currentRoom.players.map((p) => ({
            id: p.id, name: p.name, isBot: p.isBot, style: p.style || 'classic', colorId: p.colorId
          }));
          for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
          }
          currentRoom.game = new CatanGame(shuffled, currentRoom.settings);
          currentRoom.game.addLog(`🎲 Orden aleatorio de turnos: ${shuffled.map((p) => p.name).join(' → ')}.`, 'turn');
          broadcastRoom(currentRoom);
          break;
        }

        case 'restart_game': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede reiniciar.');
          currentRoom.lastTurnKey = null;
          const shuffled = currentRoom.players.map((p) => ({
            id: p.id, name: p.name, isBot: p.isBot, style: p.style || 'classic', colorId: p.colorId
          }));
          for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
          }
          currentRoom.game = new CatanGame(shuffled, currentRoom.settings);
          currentRoom.game.addLog(`🎲 Nuevo orden aleatorio: ${shuffled.map((p) => p.name).join(' → ')}.`, 'turn');
          broadcastRoom(currentRoom);
          break;
        }

        case 'leave_room': {
          if (!currentRoom || !currentPlayer) {
            sendJson(ws, { type: 'left_room' });
            break;
          }
          const room = currentRoom;
          const leaving = currentPlayer;
          currentRoom = null;
          currentPlayer = null;
          leaving.ws = null;

          if (!room.game) {
            // Waiting lobby: remove player completely
            leaving.token = null;
            room.players = room.players.filter((p) => p.id !== leaving.id);
            const nextHuman = room.players.find((p) => !p.isBot);
            if (!nextHuman) {
              if (room.botTimer) clearTimeout(room.botTimer);
              rooms.delete(room.code);
            } else {
              if (room.hostId === leaving.id) room.hostId = nextHuman.id;
              broadcastRoom(room);
            }
          } else {
            // Active game: hand over seat temporarily to a Bot IA, but keep token so the player can rejoin
            const origName = leaving.originalName || leaving.name.replace(/ \(Bot\)$/, '');
            leaving.originalName = origName;
            leaving.leftByChoice = true;
            leaving.isBot = true;
            leaving.name = `${origName} (Bot)`;
            const gPlayer = room.game.players.find((p) => p.id === leaving.id);
            if (gPlayer) {
              gPlayer.isBot = true;
              gPlayer.name = leaving.name;
            }
            room.game.addLog(`🚪 ${origName} dejó la partida. Un Bot IA tomó el control temporal (puede volver).`, 'turn');

            const nextHuman = room.players.find((p) => !p.isBot);
            if (!nextHuman) {
              if (room.botTimer) clearTimeout(room.botTimer);
              rooms.delete(room.code);
            } else {
              if (room.hostId === leaving.id) room.hostId = nextHuman.id;
              broadcastRoom(room);
            }
          }

          sendJson(ws, { type: 'left_room' });
          break;
        }

        case 'chat': {
          if (!currentRoom || !currentPlayer) return;
          const text = String(msg.text || '').trim().slice(0, 200);
          if (!text) return;
          const pIdx = currentRoom.players.findIndex((p) => p.id === currentPlayer.id);
          const senderColor = getColorObj(currentPlayer.colorId, pIdx >= 0 ? pIdx : 0).hex;
          currentRoom.chat.push({
            id: generateId('m'),
            sender: currentPlayer.name,
            senderId: currentPlayer.id,
            senderColor,
            text,
            ts: Date.now()
          });
          if (currentRoom.chat.length > 60) currentRoom.chat.shift();
          broadcastRoom(currentRoom);
          break;
        }

        case 'action': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) {
            throw new Error('No hay partida activa.');
          }
          const g = currentRoom.game;
          const pid = currentPlayer.id;

          switch (msg.action) {
            case 'place_setup_settlement':
              g.placeSetupSettlement(pid, Number(msg.vertexId));
              break;
            case 'place_setup_road':
              g.placeSetupRoad(pid, Number(msg.edgeId));
              break;
            case 'roll_dice':
              g.rollDice(pid);
              break;
            case 'pick_gold':
              g.pickGoldResource(pid, msg.resources || []);
              break;
            case 'discard':
              g.discardResources(pid, msg.cards || {});
              break;
            case 'move_robber':
              g.moveRobber(pid, Number(msg.hexId));
              break;
            case 'steal':
              g.stealFrom(pid, msg.targetId);
              break;
            case 'build_road':
              g.buildRoad(pid, Number(msg.edgeId));
              break;
            case 'build_ship':
              g.buildShip(pid, Number(msg.edgeId));
              break;
            case 'build_settlement':
              g.buildSettlement(pid, Number(msg.vertexId));
              break;
            case 'build_city':
              g.buildCity(pid, Number(msg.vertexId));
              break;
            case 'recruit_knight':
              g.recruitKnight(pid, Number(msg.vertexId));
              break;
            case 'activate_knight':
              g.activateKnight(pid, Number(msg.vertexId));
              break;
            case 'upgrade_knight':
              g.upgradeKnight(pid, Number(msg.vertexId));
              break;
            case 'move_ship':
              g.moveShip(pid, Number(msg.fromEdgeId), Number(msg.toEdgeId));
              break;
            case 'chase_robber_knight':
              g.chaseRobberWithKnight(pid, Number(msg.vertexId));
              break;
            case 'upgrade_city_track':
              g.upgradeCityTrack(pid, msg.commodity);
              break;
            case 'buy_gold_resource':
              g.buyWithGold(pid, msg.resource);
              break;
            case 'raid_pirate_lair':
              g.raidPirateLair(pid, Number(msg.hexId));
              break;
            case 'spend_fish':
              g.spendFish(pid, Number(msg.cost), msg.payload || {});
              break;
            case 'complete_delivery':
              g.completeDelivery(pid);
              break;
            case 'buy_dev_card':
              g.buyDevCard(pid);
              break;
            case 'play_dev_card':
              g.playDevCard(pid, Number(msg.cardId), msg.payload || {});
              break;
            case 'bank_trade':
              g.bankTrade(pid, msg.give, msg.receive);
              break;
            case 'propose_trade':
              g.proposeTrade(pid, msg.give || {}, msg.want || {});
              break;
            case 'respond_trade':
              g.respondTrade(pid, Number(msg.tradeId), Boolean(msg.accept));
              break;
            case 'confirm_trade':
              g.confirmTrade(pid, Number(msg.tradeId), msg.partnerId);
              break;
            case 'counter_trade':
              g.counterTrade(pid, msg.give || {}, msg.want || {});
              break;
            case 'cancel_trade':
              g.cancelTrade(pid);
              break;
            case 'end_turn':
              g.endTurn(pid);
              break;
            default:
              throw new Error('Acción desconocida.');
          }
          broadcastRoom(currentRoom);
          break;
        }

        default:
          break;
      }
    } catch (err) {
      sendJson(ws, { type: 'error', message: err.message || 'Error procesando la acción.' });
    }
  });

  ws.on('close', () => {
    if (currentRoom && currentPlayer) {
      if (currentPlayer.ws === ws) currentPlayer.ws = null;
      broadcastRoom(currentRoom);
    }
  });
});

setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    const anyConnected = room.players.some((p) => !p.isBot && p.ws && p.ws.readyState === 1);
    if (!anyConnected && now - room.createdAt > 4 * 60 * 60 * 1000) {
      if (room.botTimer) clearTimeout(room.botTimer);
      rooms.delete(code);
    }
  }
}, 15 * 60 * 1000);

// =====================================================
// SCRABBLE ONLINE ROOM MANAGER & WEBSOCKET HANDLER
// =====================================================
function generateScrabbleCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    if (!scrabbleRooms.has(code)) return code;
  }
  return crypto.randomBytes(2).toString('hex').toUpperCase();
}

function broadcastScrabbleRoom(room, skipBot = false) {
  maybeRecordWin(room, 'letras');
  const lobbyPlayers = room.players.map((p, idx) => ({
    id: p.id,
    name: p.name,
    isBot: p.isBot,
    connected: p.isBot ? true : Boolean(p.ws && p.ws.readyState === 1),
    isHost: p.id === room.hostId,
    color: SCRABBLE_COLORS[idx % SCRABBLE_COLORS.length]
  }));
  const spectators = Array.isArray(room.spectators)
    ? room.spectators.filter((s) => s.ws && s.ws.readyState === 1)
    : [];
  room.spectators = spectators;

  const baseRoom = {
    code: room.code,
    hostId: room.hostId,
    started: Boolean(room.game),
    players: lobbyPlayers,
    spectatorCount: spectators.length,
    chat: room.chat.slice(-40)
  };

  for (const p of room.players) {
    if (p.isBot || !p.ws || p.ws.readyState !== 1) continue;
    sendJson(p.ws, {
      type: 'state',
      youId: p.id,
      spectator: false,
      room: baseRoom,
      game: room.game ? room.game.getStateFor(p.id) : null
    });
  }

  for (const s of spectators) {
    sendJson(s.ws, {
      type: 'state',
      youId: s.id,
      spectator: true,
      room: baseRoom,
      game: room.game ? room.game.getStateFor(null) : null
    });
  }

  if (!skipBot) scheduleScrabbleBot(room);
}

function scheduleScrabbleBot(room) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  const g = room.game;
  if (!g || g.phase !== 'playing') return;
  const cur = g.currentPlayer;
  if (!cur || !cur.isBot) return;

  room.botTimer = setTimeout(() => {
    try {
      const move = g.findBotMove(cur.id);
      if (move && move.length > 0) {
        g.playWord(cur.id, move);
      } else if (g.bag.length >= 7 && cur.rack.length > 0) {
        g.exchangeTiles(cur.id, cur.rack.slice(0, Math.min(3, cur.rack.length)).map((t) => t.id));
      } else {
        g.passTurn(cur.id);
      }
      broadcastScrabbleRoom(room);
    } catch (_e) {
      try {
        g.passTurn(cur.id);
        broadcastScrabbleRoom(room);
      } catch (_e2) { /* ignore */ }
    }
  }, 1500);
}

function attachScrabbleSocket(ws) {
  let currentRoom = null;
  let currentPlayer = null;
  let isSpectator = false;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch (_e) { return; }

    try {
      switch (msg.type) {
        case 'create_room': {
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador 1';
          const code = generateScrabbleCode();
          const player = { id: generateId('sp'), token: generateId('st'), name, isBot: false, ws };
          const room = { code, hostId: player.id, players: [player], spectators: [], game: null, chat: [], botTimer: null, createdAt: Date.now() };
          scrabbleRooms.set(code, room);
          currentRoom = room;
          currentPlayer = player;
          isSpectator = false;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token, spectator: false });
          broadcastScrabbleRoom(room);
          break;
        }
        case 'join_room': {
          const code = String(msg.code || '').trim().toUpperCase();
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador';
          const token = msg.token || null;
          const room = scrabbleRooms.get(code);
          if (!room) throw new Error(`No existe la sala "${code}".`);
          if (!Array.isArray(room.spectators)) room.spectators = [];

          const restoreSeat = (existing) => {
            existing.isBot = false;
            existing.leftByChoice = false;
            existing.name = String(existing.name || '').replace(/\s*\(Bot\)$/i, '');
            if (room.game) {
              const gp = room.game.players.find((p) => p.id === existing.id);
              if (gp) { gp.isBot = false; gp.name = existing.name; }
            }
            existing.ws = ws;
            currentRoom = room;
            currentPlayer = existing;
            isSpectator = false;
            sendJson(ws, { type: 'joined', code, playerId: existing.id, token: existing.token, spectator: false });
            broadcastScrabbleRoom(room);
          };

          if (token) {
            const existing = room.players.find((p) => p.token === token);
            if (existing) {
              restoreSeat(existing);
              return;
            }
          }

          // Fallback: if game already started and a human seat with the same name is disconnected or bot-replaced, let them rejoin!
          if (room.game && name && name !== 'Jugador') {
            const norm = (s) => String(s || '').replace(/\s*\(Bot\)$/i, '').trim().toLowerCase();
            const target = norm(name);
            const seatByName = room.players.find((p) =>
              p.token &&
              norm(p.name) === target &&
              (!p.ws || p.ws.readyState !== 1 || p.isBot)
            );
            if (seatByName) {
              restoreSeat(seatByName);
              return;
            }
          }

          if (room.game) {
            // Game already started & not a returning player -> auto-enter as spectator when requested
            if (msg.allowSpectate) {
              const spec = { id: generateId('sv'), name, ws };
              room.spectators.push(spec);
              currentRoom = room;
              currentPlayer = spec;
              isSpectator = true;
              sendJson(ws, { type: 'joined', code, playerId: spec.id, token: null, spectator: true });
              broadcastScrabbleRoom(room, true);
              return;
            }
            throw new Error('La partida ya comenzó. Puedes entrar como espectador para verla.');
          }
          if (room.players.length >= 4) throw new Error('Sala llena (máximo 4 jugadores).');
          const player = { id: generateId('sp'), token: generateId('st'), name, isBot: false, ws };
          room.players.push(player);
          currentRoom = room;
          currentPlayer = player;
          isSpectator = false;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token, spectator: false });
          broadcastScrabbleRoom(room);
          break;
        }
        case 'spectate_room': {
          const code = String(msg.code || '').trim().toUpperCase();
          const name = String(msg.name || '').trim().slice(0, 18) || 'Espectador';
          const room = scrabbleRooms.get(code);
          if (!room) throw new Error(`No existe la sala "${code}".`);
          if (!Array.isArray(room.spectators)) room.spectators = [];
          const spec = { id: generateId('sv'), name, ws };
          room.spectators.push(spec);
          currentRoom = room;
          currentPlayer = spec;
          isSpectator = true;
          sendJson(ws, { type: 'joined', code, playerId: spec.id, token: null, spectator: true });
          broadcastScrabbleRoom(room, true);
          break;
        }
        case 'add_bot': {
          if (isSpectator || !currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede añadir bots.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          if (currentRoom.players.length >= 4) throw new Error('Máximo 4 jugadores.');
          const botNames = ['Bot Cervantes', 'Bot Sor Juana', 'Bot Borges', 'Bot Gabriela'];
          const used = new Set(currentRoom.players.map((p) => p.name));
          const botName = botNames.find((n) => !used.has(n)) || `Bot ${currentRoom.players.length + 1}`;
          currentRoom.players.push({ id: generateId('sb'), token: null, name: botName, isBot: true, ws: null });
          broadcastScrabbleRoom(currentRoom);
          break;
        }
        case 'remove_bot': {
          if (isSpectator || !currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede quitar bots.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          const idx = currentRoom.players.findIndex((p) => p.id === msg.botId && p.isBot);
          if (idx !== -1) {
            currentRoom.players.splice(idx, 1);
            broadcastScrabbleRoom(currentRoom);
          }
          break;
        }
        case 'start_game':
        case 'restart_game': {
          if (isSpectator || !currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede iniciar.');
          if (currentRoom.players.length < 2) throw new Error('Se necesitan al menos 2 jugadores.');
          const playersPayload = currentRoom.players.map((p, i) => ({
            id: p.id, name: p.name, isBot: p.isBot, color: SCRABBLE_COLORS[i % SCRABBLE_COLORS.length]
          }));
          currentRoom.game = new ScrabbleGame(playersPayload);
          broadcastScrabbleRoom(currentRoom);
          break;
        }
        case 'play_word': {
          if (isSpectator || !currentRoom || !currentRoom.game || !currentPlayer) throw new Error('Estás en modo espectador.');
          currentRoom.game.playWord(currentPlayer.id, msg.placements || []);
          broadcastScrabbleRoom(currentRoom);
          break;
        }
        case 'pass_turn': {
          if (isSpectator || !currentRoom || !currentRoom.game || !currentPlayer) throw new Error('Estás en modo espectador.');
          currentRoom.game.passTurn(currentPlayer.id);
          broadcastScrabbleRoom(currentRoom);
          break;
        }
        case 'exchange_tiles': {
          if (isSpectator || !currentRoom || !currentRoom.game || !currentPlayer) throw new Error('Estás en modo espectador.');
          currentRoom.game.exchangeTiles(currentPlayer.id, msg.tileIds || []);
          broadcastScrabbleRoom(currentRoom);
          break;
        }
        case 'chat': {
          if (!currentRoom || !currentPlayer) return;
          const text = String(msg.text || '').trim().slice(0, 200);
          if (!text) return;
          const idx = isSpectator ? -1 : currentRoom.players.findIndex((p) => p.id === currentPlayer.id);
          currentRoom.chat.push({
            sender: isSpectator ? `👁️ ${currentPlayer.name}` : currentPlayer.name,
            color: isSpectator ? '#94a3b8' : SCRABBLE_COLORS[(idx >= 0 ? idx : 0) % SCRABBLE_COLORS.length].hex,
            text
          });
          if (currentRoom.chat.length > 50) currentRoom.chat.shift();
          broadcastScrabbleRoom(currentRoom, true);
          break;
        }
        case 'leave_room': {
          if (!currentRoom || !currentPlayer) { sendJson(ws, { type: 'left_room' }); break; }
          const room = currentRoom;
          const leaving = currentPlayer;
          const wasSpec = isSpectator;
          currentRoom = null;
          currentPlayer = null;
          isSpectator = false;
          if (wasSpec) {
            room.spectators = (room.spectators || []).filter((s) => s.id !== leaving.id);
            broadcastScrabbleRoom(room, true);
            sendJson(ws, { type: 'left_room' });
            break;
          }
          leaving.ws = null;
          if (!room.game) {
            room.players = room.players.filter((p) => p.id !== leaving.id);
          } else {
            leaving.isBot = true;
            if (!leaving.name.includes('(Bot)')) leaving.name = `${leaving.name} (Bot)`;
            const gp = room.game.players.find((p) => p.id === leaving.id);
            if (gp) { gp.isBot = true; gp.name = leaving.name; }
          }
          const nextHuman = room.players.find((p) => !p.isBot);
          if (!nextHuman) {
            if (room.botTimer) clearTimeout(room.botTimer);
            scrabbleRooms.delete(room.code);
          } else {
            if (room.hostId === leaving.id) room.hostId = nextHuman.id;
            broadcastScrabbleRoom(room);
          }
          sendJson(ws, { type: 'left_room' });
          break;
        }
        default:
          break;
      }
    } catch (err) {
      sendJson(ws, { type: 'error', message: err.message || 'Error en Letras Cruzadas.' });
    }
  });

  ws.on('close', () => {
    if (currentRoom && currentPlayer) {
      if (isSpectator) {
        currentRoom.spectators = (currentRoom.spectators || []).filter((s) => s.id !== currentPlayer.id);
        broadcastScrabbleRoom(currentRoom, true);
      } else {
        if (currentPlayer.ws === ws) currentPlayer.ws = null;
        broadcastScrabbleRoom(currentRoom);
      }
    }
  });
}

setInterval(() => {
  const now = Date.now();
  for (const [code, room] of scrabbleRooms.entries()) {
    const anyConnected = room.players.some((p) => !p.isBot && p.ws && p.ws.readyState === 1);
    if (!anyConnected && now - room.createdAt > 4 * 60 * 60 * 1000) {
      if (room.botTimer) clearTimeout(room.botTimer);
      scrabbleRooms.delete(code);
    }
  }
}, 15 * 60 * 1000);

// =====================================================
// ÚLTIMA CARTA ROOM MANAGER & WEBSOCKET HANDLER
// =====================================================
function generateCartasCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    if (!cartasRooms.has(code)) return code;
  }
  return crypto.randomBytes(2).toString('hex').toUpperCase();
}

function broadcastCartasRoom(room, skipBot = false) {
  maybeRecordWin(room, 'cartas');
  const lobbyPlayers = room.players.map((p, idx) => ({
    id: p.id,
    name: p.name,
    isBot: p.isBot,
    connected: p.isBot ? true : Boolean(p.ws && p.ws.readyState === 1),
    isHost: p.id === room.hostId,
    color: CARTAS_COLORS[idx % CARTAS_COLORS.length]
  }));

  for (const p of room.players) {
    if (p.isBot || !p.ws || p.ws.readyState !== 1) continue;
    sendJson(p.ws, {
      type: 'state',
      youId: p.id,
      room: {
        code: room.code,
        hostId: room.hostId,
        started: Boolean(room.game),
        players: lobbyPlayers,
        chat: room.chat.slice(-40)
      },
      game: room.game ? room.game.getStateFor(p.id) : null
    });
  }

  if (!skipBot) scheduleCartasBot(room);
}

function scheduleCartasBot(room) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  const g = room.game;
  if (!g || g.phase !== 'playing') return;
  const cur = g.currentPlayer;
  if (!cur || !cur.isBot) return;

  room.botTimer = setTimeout(() => {
    try {
      g.takeBotTurn(cur.id);
      broadcastCartasRoom(room);
    } catch (_e) { /* ignore */ }
  }, 1300);
}

function attachCartasSocket(ws) {
  let currentRoom = null;
  let currentPlayer = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch (_e) { return; }

    try {
      switch (msg.type) {
        case 'create_room': {
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador 1';
          const code = generateCartasCode();
          const player = { id: generateId('cp'), token: generateId('ct'), name, isBot: false, ws };
          const room = { code, hostId: player.id, players: [player], game: null, chat: [], botTimer: null, createdAt: Date.now() };
          cartasRooms.set(code, room);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastCartasRoom(room);
          break;
        }
        case 'join_room': {
          const code = String(msg.code || '').trim().toUpperCase();
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador';
          const token = msg.token || null;
          const room = cartasRooms.get(code);
          if (!room) throw new Error(`No existe la sala "${code}".`);

          if (token) {
            const existing = room.players.find((p) => p.token === token);
            if (existing) {
              existing.isBot = false;
              existing.leftByChoice = false;
              existing.name = String(existing.name || '').replace(/\s*\(Bot\)$/i, '');
              if (room.game) {
                const gp = room.game.players.find((p) => p.id === existing.id);
                if (gp) { gp.isBot = false; gp.name = existing.name; }
              }
              existing.ws = ws;
              currentRoom = room;
              currentPlayer = existing;
              sendJson(ws, { type: 'joined', code, playerId: existing.id, token: existing.token });
              broadcastCartasRoom(room);
              return;
            }
          }
          if (room.game) throw new Error('La partida ya comenzó.');
          if (room.players.length >= 6) throw new Error('Sala llena (máximo 6 jugadores).');
          const player = { id: generateId('cp'), token: generateId('ct'), name, isBot: false, ws };
          room.players.push(player);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastCartasRoom(room);
          break;
        }
        case 'add_bot': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede añadir bots.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          if (currentRoom.players.length >= 6) throw new Error('Máximo 6 jugadores.');
          const botNames = ['Bot Rayo', 'Bot Luna', 'Bot Nova', 'Bot Sol', 'Bot Eco'];
          const used = new Set(currentRoom.players.map((p) => p.name));
          const botName = botNames.find((n) => !used.has(n)) || `Bot ${currentRoom.players.length + 1}`;
          currentRoom.players.push({ id: generateId('cb'), token: null, name: botName, isBot: true, ws: null });
          broadcastCartasRoom(currentRoom);
          break;
        }
        case 'remove_bot': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede quitar bots.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          const idx = currentRoom.players.findIndex((p) => p.id === msg.botId && p.isBot);
          if (idx !== -1) {
            currentRoom.players.splice(idx, 1);
            broadcastCartasRoom(currentRoom);
          }
          break;
        }
        case 'set_mode': {
          if (!currentRoom || !currentPlayer || currentRoom.hostId !== currentPlayer.id || currentRoom.game) return;
          if (['classic', 'stacking', 'chaos'].includes(msg.mode)) {
            currentRoom.mode = msg.mode;
            broadcastCartasRoom(currentRoom, true);
          }
          break;
        }
        case 'start_game':
        case 'restart_game': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede iniciar.');
          if (currentRoom.players.length < 2) throw new Error('Se necesitan al menos 2 jugadores.');
          if (['classic', 'stacking', 'chaos'].includes(msg.mode)) currentRoom.mode = msg.mode;
          const payload = currentRoom.players.map((p, i) => ({
            id: p.id, name: p.name, isBot: p.isBot, color: CARTAS_COLORS[i % CARTAS_COLORS.length]
          }));
          currentRoom.game = new CartasGame(payload, { mode: currentRoom.mode || 'classic' });
          broadcastCartasRoom(currentRoom);
          break;
        }
        case 'play_card': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.playCard(currentPlayer.id, msg.cardId, msg.chosenColor || null);
          broadcastCartasRoom(currentRoom);
          break;
        }
        case 'draw_card': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.drawCard(currentPlayer.id);
          broadcastCartasRoom(currentRoom);
          break;
        }
        case 'pass_after_draw': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.passAfterDraw(currentPlayer.id);
          broadcastCartasRoom(currentRoom);
          break;
        }
        case 'call_last': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.callLast(currentPlayer.id);
          broadcastCartasRoom(currentRoom);
          break;
        }
        case 'catch_last': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.catchForgotLast(currentPlayer.id, msg.targetId);
          broadcastCartasRoom(currentRoom);
          break;
        }
        case 'chat': {
          if (!currentRoom || !currentPlayer) return;
          const text = String(msg.text || '').trim().slice(0, 200);
          if (!text) return;
          const idx = currentRoom.players.findIndex((p) => p.id === currentPlayer.id);
          currentRoom.chat.push({
            sender: currentPlayer.name,
            color: CARTAS_COLORS[(idx >= 0 ? idx : 0) % CARTAS_COLORS.length],
            text
          });
          if (currentRoom.chat.length > 50) currentRoom.chat.shift();
          broadcastCartasRoom(currentRoom, true);
          break;
        }
        case 'leave_room': {
          if (!currentRoom || !currentPlayer) { sendJson(ws, { type: 'left_room' }); break; }
          const room = currentRoom;
          const leaving = currentPlayer;
          currentRoom = null;
          currentPlayer = null;
          leaving.ws = null;
          if (!room.game) {
            room.players = room.players.filter((p) => p.id !== leaving.id);
          } else {
            leaving.isBot = true;
            if (!leaving.name.includes('(Bot)')) leaving.name = `${leaving.name} (Bot)`;
            const gp = room.game.players.find((p) => p.id === leaving.id);
            if (gp) { gp.isBot = true; gp.name = leaving.name; }
          }
          const nextHuman = room.players.find((p) => !p.isBot);
          if (!nextHuman) {
            if (room.botTimer) clearTimeout(room.botTimer);
            cartasRooms.delete(room.code);
          } else {
            if (room.hostId === leaving.id) room.hostId = nextHuman.id;
            broadcastCartasRoom(room);
          }
          sendJson(ws, { type: 'left_room' });
          break;
        }
        default:
          break;
      }
    } catch (err) {
      sendJson(ws, { type: 'error', message: err.message || 'Error en Última Carta.' });
    }
  });

  ws.on('close', () => {
    if (currentRoom && currentPlayer) {
      if (currentPlayer.ws === ws) currentPlayer.ws = null;
      broadcastCartasRoom(currentRoom);
    }
  });
}

setInterval(() => {
  const now = Date.now();
  for (const [code, room] of cartasRooms.entries()) {
    const anyConnected = room.players.some((p) => !p.isBot && p.ws && p.ws.readyState === 1);
    if (!anyConnected && now - room.createdAt > 4 * 60 * 60 * 1000) {
      if (room.botTimer) clearTimeout(room.botTimer);
      cartasRooms.delete(code);
    }
  }
}, 15 * 60 * 1000);

// =====================================================
// CARTAS SIN FILTRO ROOM MANAGER & WEBSOCKET HANDLER
// =====================================================
function generateFiltroCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    if (!filtroRooms.has(code)) return code;
  }
  return crypto.randomBytes(2).toString('hex').toUpperCase();
}

function broadcastFiltroRoom(room, skipBot = false) {
  maybeRecordWin(room, 'filtro');
  const lobbyPlayers = room.players.map((p, idx) => ({
    id: p.id,
    name: p.name,
    isBot: p.isBot,
    connected: p.isBot ? true : Boolean(p.ws && p.ws.readyState === 1),
    isHost: p.id === room.hostId,
    color: FILTRO_COLORS[idx % FILTRO_COLORS.length]
  }));

  for (const p of room.players) {
    if (p.isBot || !p.ws || p.ws.readyState !== 1) continue;
    sendJson(p.ws, {
      type: 'state',
      youId: p.id,
      room: {
        code: room.code,
        hostId: room.hostId,
        started: Boolean(room.game),
        players: lobbyPlayers,
        chat: room.chat.slice(-40)
      },
      game: room.game ? room.game.getStateFor(p.id) : null
    });
  }

  if (!skipBot) scheduleFiltroBot(room);
}

function scheduleFiltroBot(room) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  const g = room.game;
  if (!g || g.phase === 'finished') return;

  if (g.phase === 'submitting') {
    const pendingBots = g.players.some((p) => p.isBot && p.id !== g.currentCzar.id && !g.submissions.some((s) => s.playerId === p.id));
    if (pendingBots) {
      room.botTimer = setTimeout(() => {
        try {
          if (g.takeBotSubmissions()) broadcastFiltroRoom(room);
        } catch (_e) { /* ignore */ }
      }, 1100);
    }
  } else if (g.phase === 'judging' && g.currentCzar.isBot) {
    room.botTimer = setTimeout(() => {
      try {
        if (g.takeBotJudge()) broadcastFiltroRoom(room);
      } catch (_e) { /* ignore */ }
    }, 1800);
  }
}

function attachFiltroSocket(ws) {
  let currentRoom = null;
  let currentPlayer = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch (_e) { return; }

    try {
      switch (msg.type) {
        case 'create_room': {
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador 1';
          const code = generateFiltroCode();
          const player = { id: generateId('fp'), token: generateId('ft'), name, isBot: false, ws };
          const room = { code, hostId: player.id, players: [player], game: null, chat: [], botTimer: null, createdAt: Date.now() };
          filtroRooms.set(code, room);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastFiltroRoom(room);
          break;
        }
        case 'join_room': {
          const code = String(msg.code || '').trim().toUpperCase();
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador';
          const token = msg.token || null;
          const room = filtroRooms.get(code);
          if (!room) throw new Error(`No existe la sala "${code}".`);

          if (token) {
            const existing = room.players.find((p) => p.token === token);
            if (existing) {
              existing.isBot = false;
              existing.leftByChoice = false;
              existing.name = String(existing.name || '').replace(/\s*\(Bot\)$/i, '');
              if (room.game) {
                const gp = room.game.players.find((p) => p.id === existing.id);
                if (gp) { gp.isBot = false; gp.name = existing.name; }
              }
              existing.ws = ws;
              currentRoom = room;
              currentPlayer = existing;
              sendJson(ws, { type: 'joined', code, playerId: existing.id, token: existing.token });
              broadcastFiltroRoom(room);
              return;
            }
          }
          if (room.game) throw new Error('La partida ya comenzó.');
          if (room.players.length >= 8) throw new Error('Sala llena (máximo 8 jugadores).');
          const player = { id: generateId('fp'), token: generateId('ft'), name, isBot: false, ws };
          room.players.push(player);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastFiltroRoom(room);
          break;
        }
        case 'add_bot': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede añadir bots.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          if (currentRoom.players.length >= 8) throw new Error('Máximo 8 jugadores.');
          const botNames = ['Bot Sarcasmo', 'Bot Chiste', 'Bot Caos', 'Bot Meme', 'Bot Troll', 'Bot Drama', 'Bot Ironía'];
          const used = new Set(currentRoom.players.map((p) => p.name));
          const botName = botNames.find((n) => !used.has(n)) || `Bot ${currentRoom.players.length + 1}`;
          currentRoom.players.push({ id: generateId('fb'), token: null, name: botName, isBot: true, ws: null });
          broadcastFiltroRoom(currentRoom);
          break;
        }
        case 'remove_bot': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede quitar bots.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          const idx = currentRoom.players.findIndex((p) => p.id === msg.botId && p.isBot);
          if (idx !== -1) {
            currentRoom.players.splice(idx, 1);
            broadcastFiltroRoom(currentRoom);
          }
          break;
        }
        case 'start_game':
        case 'restart_game': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede iniciar.');
          if (currentRoom.players.length < 3) throw new Error('Se necesitan al menos 3 jugadores.');
          const payload = currentRoom.players.map((p, i) => ({
            id: p.id, name: p.name, isBot: p.isBot, color: FILTRO_COLORS[i % FILTRO_COLORS.length]
          }));
          currentRoom.game = new FiltroGame(payload, Number(msg.targetPoints) || 5);
          broadcastFiltroRoom(currentRoom);
          break;
        }
        case 'submit_card': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.submitCard(currentPlayer.id, msg.cardId);
          broadcastFiltroRoom(currentRoom);
          break;
        }
        case 'pick_winner': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.pickWinner(currentPlayer.id, msg.cardId);
          broadcastFiltroRoom(currentRoom);
          break;
        }
        case 'next_round': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.nextRound();
          broadcastFiltroRoom(currentRoom);
          break;
        }
        case 'chat': {
          if (!currentRoom || !currentPlayer) return;
          const text = String(msg.text || '').trim().slice(0, 200);
          if (!text) return;
          const idx = currentRoom.players.findIndex((p) => p.id === currentPlayer.id);
          currentRoom.chat.push({
            sender: currentPlayer.name,
            color: FILTRO_COLORS[(idx >= 0 ? idx : 0) % FILTRO_COLORS.length],
            text
          });
          if (currentRoom.chat.length > 50) currentRoom.chat.shift();
          broadcastFiltroRoom(currentRoom, true);
          break;
        }
        case 'leave_room': {
          if (!currentRoom || !currentPlayer) { sendJson(ws, { type: 'left_room' }); break; }
          const room = currentRoom;
          const leaving = currentPlayer;
          currentRoom = null;
          currentPlayer = null;
          leaving.ws = null;
          if (!room.game) {
            room.players = room.players.filter((p) => p.id !== leaving.id);
          } else {
            leaving.isBot = true;
            if (!leaving.name.includes('(Bot)')) leaving.name = `${leaving.name} (Bot)`;
            const gp = room.game.players.find((p) => p.id === leaving.id);
            if (gp) { gp.isBot = true; gp.name = leaving.name; }
          }
          const nextHuman = room.players.find((p) => !p.isBot);
          if (!nextHuman) {
            if (room.botTimer) clearTimeout(room.botTimer);
            filtroRooms.delete(room.code);
          } else {
            if (room.hostId === leaving.id) room.hostId = nextHuman.id;
            broadcastFiltroRoom(room);
          }
          sendJson(ws, { type: 'left_room' });
          break;
        }
        default:
          break;
      }
    } catch (err) {
      sendJson(ws, { type: 'error', message: err.message || 'Error en Cartas Sin Filtro.' });
    }
  });

  ws.on('close', () => {
    if (currentRoom && currentPlayer) {
      if (currentPlayer.ws === ws) currentPlayer.ws = null;
      broadcastFiltroRoom(currentRoom);
    }
  });
}

setInterval(() => {
  const now = Date.now();
  for (const [code, room] of filtroRooms.entries()) {
    const anyConnected = room.players.some((p) => !p.isBot && p.ws && p.ws.readyState === 1);
    if (!anyConnected && now - room.createdAt > 4 * 60 * 60 * 1000) {
      if (room.botTimer) clearTimeout(room.botTimer);
      filtroRooms.delete(code);
    }
  }
}, 15 * 60 * 1000);

// =====================================================
// BROTE LAB ROOM MANAGER & WEBSOCKET HANDLER
// =====================================================
function generateBroteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    if (!broteRooms.has(code)) return code;
  }
  return crypto.randomBytes(2).toString('hex').toUpperCase();
}

function broadcastBroteRoom(room, skipBot = false) {
  maybeRecordWin(room, 'brote');
  const lobbyPlayers = room.players.map((p, idx) => ({
    id: p.id,
    name: p.name,
    isBot: p.isBot,
    connected: p.isBot ? true : Boolean(p.ws && p.ws.readyState === 1),
    isHost: p.id === room.hostId,
    color: BROTE_COLORS[idx % BROTE_COLORS.length]
  }));

  for (const p of room.players) {
    if (p.isBot || !p.ws || p.ws.readyState !== 1) continue;
    sendJson(p.ws, {
      type: 'state',
      youId: p.id,
      room: {
        code: room.code,
        hostId: room.hostId,
        started: Boolean(room.game),
        players: lobbyPlayers,
        chat: room.chat.slice(-40)
      },
      game: room.game ? room.game.getStateFor(p.id) : null
    });
  }

  if (!skipBot) scheduleBroteBot(room);
}

function scheduleBroteBot(room) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  const g = room.game;
  if (!g || g.phase !== 'playing') return;
  const cur = g.currentPlayer;
  if (!cur || !cur.isBot) return;

  room.botTimer = setTimeout(() => {
    try {
      g.takeBotTurn(cur.id);
      broadcastBroteRoom(room);
    } catch (_e) { /* ignore */ }
  }, 1350);
}

function attachBroteSocket(ws) {
  let currentRoom = null;
  let currentPlayer = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch (_e) { return; }

    try {
      switch (msg.type) {
        case 'create_room': {
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador 1';
          const code = generateBroteCode();
          const player = { id: generateId('bp'), token: generateId('bt'), name, isBot: false, ws };
          const room = { code, hostId: player.id, players: [player], game: null, chat: [], botTimer: null, createdAt: Date.now() };
          broteRooms.set(code, room);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastBroteRoom(room);
          break;
        }
        case 'join_room': {
          const code = String(msg.code || '').trim().toUpperCase();
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador';
          const token = msg.token || null;
          const room = broteRooms.get(code);
          if (!room) throw new Error(`No existe la sala "${code}".`);

          if (token) {
            const existing = room.players.find((p) => p.token === token);
            if (existing) {
              existing.isBot = false;
              existing.leftByChoice = false;
              existing.name = String(existing.name || '').replace(/\s*\(Bot\)$/i, '');
              if (room.game) {
                const gp = room.game.players.find((p) => p.id === existing.id);
                if (gp) { gp.isBot = false; gp.name = existing.name; }
              }
              existing.ws = ws;
              currentRoom = room;
              currentPlayer = existing;
              sendJson(ws, { type: 'joined', code, playerId: existing.id, token: existing.token });
              broadcastBroteRoom(room);
              return;
            }
          }
          if (room.game) throw new Error('La partida ya comenzó.');
          if (room.players.length >= 6) throw new Error('Sala llena (máximo 6 jugadores).');
          const player = { id: generateId('bp'), token: generateId('bt'), name, isBot: false, ws };
          room.players.push(player);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastBroteRoom(room);
          break;
        }
        case 'add_bot': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede añadir bots.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          if (currentRoom.players.length >= 6) throw new Error('Máximo 6 jugadores.');
          const botNames = ['Dra. Beta', 'Dr. Gamma', 'Bot Cepa', 'Bot Vacuna', 'Bot Lab'];
          const used = new Set(currentRoom.players.map((p) => p.name));
          const botName = botNames.find((n) => !used.has(n)) || `Bot ${currentRoom.players.length + 1}`;
          currentRoom.players.push({ id: generateId('bb'), token: null, name: botName, isBot: true, ws: null });
          broadcastBroteRoom(currentRoom);
          break;
        }
        case 'remove_bot': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede quitar bots.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          const idx = currentRoom.players.findIndex((p) => p.id === msg.botId && p.isBot);
          if (idx !== -1) {
            currentRoom.players.splice(idx, 1);
            broadcastBroteRoom(currentRoom);
          }
          break;
        }
        case 'start_game':
        case 'restart_game': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede iniciar.');
          if (currentRoom.players.length < 2) throw new Error('Se necesitan al menos 2 jugadores.');
          const payload = currentRoom.players.map((p, i) => ({
            id: p.id, name: p.name, isBot: p.isBot, color: BROTE_COLORS[i % BROTE_COLORS.length]
          }));
          currentRoom.game = new BroteGame(payload);
          broadcastBroteRoom(currentRoom);
          break;
        }
        case 'play_card': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.playCard(currentPlayer.id, msg.cardId, msg.payload || {});
          broadcastBroteRoom(currentRoom);
          break;
        }
        case 'discard_cards': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.discardCards(currentPlayer.id, msg.cardIds || []);
          broadcastBroteRoom(currentRoom);
          break;
        }
        case 'chat': {
          if (!currentRoom || !currentPlayer) return;
          const text = String(msg.text || '').trim().slice(0, 200);
          if (!text) return;
          const idx = currentRoom.players.findIndex((p) => p.id === currentPlayer.id);
          currentRoom.chat.push({
            sender: currentPlayer.name,
            color: BROTE_COLORS[(idx >= 0 ? idx : 0) % BROTE_COLORS.length],
            text
          });
          if (currentRoom.chat.length > 50) currentRoom.chat.shift();
          broadcastBroteRoom(currentRoom, true);
          break;
        }
        case 'leave_room': {
          if (!currentRoom || !currentPlayer) { sendJson(ws, { type: 'left_room' }); break; }
          const room = currentRoom;
          const leaving = currentPlayer;
          currentRoom = null;
          currentPlayer = null;
          leaving.ws = null;
          if (!room.game) {
            room.players = room.players.filter((p) => p.id !== leaving.id);
          } else {
            leaving.isBot = true;
            if (!leaving.name.includes('(Bot)')) leaving.name = `${leaving.name} (Bot)`;
            const gp = room.game.players.find((p) => p.id === leaving.id);
            if (gp) { gp.isBot = true; gp.name = leaving.name; }
          }
          const nextHuman = room.players.find((p) => !p.isBot);
          if (!nextHuman) {
            if (room.botTimer) clearTimeout(room.botTimer);
            broteRooms.delete(room.code);
          } else {
            if (room.hostId === leaving.id) room.hostId = nextHuman.id;
            broadcastBroteRoom(room);
          }
          sendJson(ws, { type: 'left_room' });
          break;
        }
        default:
          break;
      }
    } catch (err) {
      sendJson(ws, { type: 'error', message: err.message || 'Error en Brote Lab.' });
    }
  });

  ws.on('close', () => {
    if (currentRoom && currentPlayer) {
      if (currentPlayer.ws === ws) currentPlayer.ws = null;
      broadcastBroteRoom(currentRoom);
    }
  });
}

setInterval(() => {
  const now = Date.now();
  for (const [code, room] of broteRooms.entries()) {
    const anyConnected = room.players.some((p) => !p.isBot && p.ws && p.ws.readyState === 1);
    if (!anyConnected && now - room.createdAt > 4 * 60 * 60 * 1000) {
      if (room.botTimer) clearTimeout(room.botTimer);
      broteRooms.delete(code);
    }
  }
}, 15 * 60 * 1000);

// --- Flota en Llamas (/ws-flota) ---

function generateSimpleCode(mapRef) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let i = 0; i < 60; i++) {
    let code = '';
    for (let j = 0; j < 4; j++) code += chars[Math.floor(Math.random() * chars.length)];
    if (!mapRef.has(code)) return code;
  }
  return crypto.randomBytes(2).toString('hex').toUpperCase();
}

function broadcastFlotaRoom(room, skipBot = false) {
  maybeRecordWin(room, 'flota');
  const lobbyPlayers = room.players.map((p, idx) => ({
    id: p.id,
    name: p.name,
    isBot: p.isBot,
    connected: p.isBot ? true : Boolean(p.ws && p.ws.readyState === 1),
    isHost: p.id === room.hostId,
    color: FLOTA_COLORS[idx % FLOTA_COLORS.length]
  }));

  for (const p of room.players) {
    if (p.isBot || !p.ws || p.ws.readyState !== 1) continue;
    sendJson(p.ws, {
      type: 'state',
      room: {
        code: room.code,
        hostId: room.hostId,
        started: Boolean(room.game),
        botLevel: room.botLevel || 'medium',
        players: lobbyPlayers,
        chat: room.chat.slice(-40)
      },
      youId: p.id,
      game: room.game ? room.game.getStateFor(p.id) : null
    });
  }

  if (!skipBot) scheduleFlotaBot(room);
}

function scheduleFlotaBot(room) {
  if (room.botTimer) { clearTimeout(room.botTimer); room.botTimer = null; }
  const g = room.game;
  if (!g || g.phase !== 'playing' || !g.currentPlayer.isBot) return;
  room.botTimer = setTimeout(() => {
    room.botTimer = null;
    try {
      g.playBotTurn();
      broadcastFlotaRoom(room);
    } catch (_e) {
      broadcastFlotaRoom(room, true);
    }
  }, 900);
}

function attachFlotaSocket(ws) {
  let currentRoom = null;
  let currentPlayer = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch (_e) { return; }
    try {
      switch (msg.type) {
        case 'create_room': {
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador 1';
          const code = generateSimpleCode(flotaRooms);
          const player = { id: generateId('fp'), token: generateId('ft'), name, isBot: false, ws };
          const room = { code, hostId: player.id, botLevel: 'medium', players: [player], game: null, chat: [], botTimer: null, createdAt: Date.now() };
          flotaRooms.set(code, room);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastFlotaRoom(room);
          break;
        }
        case 'join_room': {
          const code = String(msg.code || '').trim().toUpperCase();
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador';
          const token = msg.token || null;
          const room = flotaRooms.get(code);
          if (!room) throw new Error(`No existe la sala "${code}".`);
          if (token) {
            const existing = room.players.find((p) => p.token === token);
            if (existing) {
              existing.isBot = false;
              existing.name = String(existing.name || '').replace(/\s*\(Bot\)$/i, '');
              if (room.game) {
                const gp = room.game.players.find((p) => p.id === existing.id);
                if (gp) { gp.isBot = false; gp.name = existing.name; }
              }
              existing.ws = ws;
              currentRoom = room;
              currentPlayer = existing;
              sendJson(ws, { type: 'joined', code, playerId: existing.id, token: existing.token });
              broadcastFlotaRoom(room);
              return;
            }
          }
          if (room.game) throw new Error('La partida ya comenzó.');
          if (room.players.length >= 2) throw new Error('Sala llena (2 jugadores).');
          const player = { id: generateId('fp'), token: generateId('ft'), name, isBot: false, ws };
          room.players.push(player);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastFlotaRoom(room);
          break;
        }
        case 'add_bot': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede añadir bots.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          if (currentRoom.players.length >= 2) throw new Error('Máximo 2 jugadores.');
          currentRoom.players.push({ id: generateId('fb'), token: null, name: 'Bot Capitán', isBot: true, ws: null });
          broadcastFlotaRoom(currentRoom);
          break;
        }
        case 'set_bot_level': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede cambiar la dificultad.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          const lvl = ['easy', 'medium', 'hard'].includes(msg.botLevel) ? msg.botLevel : 'medium';
          currentRoom.botLevel = lvl;
          broadcastFlotaRoom(currentRoom, true);
          break;
        }
        case 'start_game':
        case 'restart_game': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede iniciar.');
          if (currentRoom.players.length < 2) throw new Error('Se necesitan 2 jugadores.');
          if (['easy', 'medium', 'hard'].includes(msg.botLevel)) currentRoom.botLevel = msg.botLevel;
          const payload = currentRoom.players.map((p, i) => ({
            id: p.id, name: p.name, isBot: p.isBot, color: FLOTA_COLORS[i % FLOTA_COLORS.length]
          }));
          currentRoom.game = new FlotaGame(payload, { botLevel: currentRoom.botLevel || 'medium' });
          broadcastFlotaRoom(currentRoom);
          break;
        }
        case 'fire': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.fire(currentPlayer.id, msg.row, msg.col);
          broadcastFlotaRoom(currentRoom);
          break;
        }
        case 'randomize_fleet': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.randomizeFleet(currentPlayer.id);
          broadcastFlotaRoom(currentRoom, true);
          break;
        }
        case 'place_ship': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.placeShip(currentPlayer.id, msg.shipId, msg.row, msg.col, msg.horiz);
          broadcastFlotaRoom(currentRoom, true);
          break;
        }
        case 'confirm_placement': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.confirmPlacement(currentPlayer.id);
          broadcastFlotaRoom(currentRoom);
          break;
        }
        case 'chat': {
          if (!currentRoom || !currentPlayer) return;
          const text = String(msg.text || '').trim().slice(0, 200);
          if (!text) return;
          const idx = currentRoom.players.findIndex((p) => p.id === currentPlayer.id);
          currentRoom.chat.push({
            sender: currentPlayer.name,
            color: FLOTA_COLORS[(idx >= 0 ? idx : 0) % FLOTA_COLORS.length].hex,
            text
          });
          if (currentRoom.chat.length > 50) currentRoom.chat.shift();
          broadcastFlotaRoom(currentRoom, true);
          break;
        }
        case 'leave_room': {
          if (!currentRoom || !currentPlayer) { sendJson(ws, { type: 'left_room' }); break; }
          const room = currentRoom;
          const leaving = currentPlayer;
          currentRoom = null;
          currentPlayer = null;
          leaving.ws = null;
          if (!room.game) {
            room.players = room.players.filter((p) => p.id !== leaving.id);
          } else {
            leaving.isBot = true;
            if (!leaving.name.includes('(Bot)')) leaving.name = `${leaving.name} (Bot)`;
            const gp = room.game.players.find((p) => p.id === leaving.id);
            if (gp) { gp.isBot = true; gp.name = leaving.name; }
          }
          const nextHuman = room.players.find((p) => !p.isBot);
          if (!nextHuman) {
            if (room.botTimer) clearTimeout(room.botTimer);
            flotaRooms.delete(room.code);
          } else {
            if (room.hostId === leaving.id) room.hostId = nextHuman.id;
            broadcastFlotaRoom(room);
          }
          sendJson(ws, { type: 'left_room' });
          break;
        }
        default: break;
      }
    } catch (err) {
      sendJson(ws, { type: 'error', message: err.message || 'Error en Flota en Llamas.' });
    }
  });

  ws.on('close', () => {
    if (currentRoom && currentPlayer) {
      if (currentPlayer.ws === ws) currentPlayer.ws = null;
      broadcastFlotaRoom(currentRoom);
    }
  });
}

// --- Cuatro Seguidas (/ws-cuatro) ---

function broadcastCuatroRoom(room, skipBot = false) {
  maybeRecordWin(room, 'cuatro');
  const lobbyPlayers = room.players.map((p, idx) => ({
    id: p.id,
    name: p.name,
    isBot: p.isBot,
    connected: p.isBot ? true : Boolean(p.ws && p.ws.readyState === 1),
    isHost: p.id === room.hostId,
    color: CUATRO_COLORS[idx % CUATRO_COLORS.length]
  }));

  for (const p of room.players) {
    if (p.isBot || !p.ws || p.ws.readyState !== 1) continue;
    sendJson(p.ws, {
      type: 'state',
      room: {
        code: room.code,
        hostId: room.hostId,
        started: Boolean(room.game),
        botLevel: room.botLevel || 'medium',
        players: lobbyPlayers,
        chat: room.chat.slice(-40)
      },
      youId: p.id,
      game: room.game ? room.game.getStateFor(p.id) : null
    });
  }

  if (!skipBot) scheduleCuatroBot(room);
}

function scheduleCuatroBot(room) {
  if (room.botTimer) { clearTimeout(room.botTimer); room.botTimer = null; }
  const g = room.game;
  if (!g || g.phase !== 'playing' || !g.currentPlayer.isBot) return;
  room.botTimer = setTimeout(() => {
    room.botTimer = null;
    try {
      g.playBotTurn();
      broadcastCuatroRoom(room);
    } catch (_e) {
      broadcastCuatroRoom(room, true);
    }
  }, 750);
}

function attachCuatroSocket(ws) {
  let currentRoom = null;
  let currentPlayer = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch (_e) { return; }
    try {
      switch (msg.type) {
        case 'create_room': {
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador 1';
          const code = generateSimpleCode(cuatroRooms);
          const player = { id: generateId('cp'), token: generateId('ct'), name, isBot: false, ws };
          const room = { code, hostId: player.id, botLevel: 'medium', players: [player], game: null, chat: [], botTimer: null, createdAt: Date.now() };
          cuatroRooms.set(code, room);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastCuatroRoom(room);
          break;
        }
        case 'join_room': {
          const code = String(msg.code || '').trim().toUpperCase();
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador';
          const token = msg.token || null;
          const room = cuatroRooms.get(code);
          if (!room) throw new Error(`No existe la sala "${code}".`);
          if (token) {
            const existing = room.players.find((p) => p.token === token);
            if (existing) {
              existing.isBot = false;
              existing.name = String(existing.name || '').replace(/\s*\(Bot\)$/i, '');
              if (room.game) {
                const gp = room.game.players.find((p) => p.id === existing.id);
                if (gp) { gp.isBot = false; gp.name = existing.name; }
              }
              existing.ws = ws;
              currentRoom = room;
              currentPlayer = existing;
              sendJson(ws, { type: 'joined', code, playerId: existing.id, token: existing.token });
              broadcastCuatroRoom(room);
              return;
            }
          }
          if (room.game) throw new Error('La partida ya comenzó.');
          if (room.players.length >= 2) throw new Error('Sala llena (2 jugadores).');
          const player = { id: generateId('cp'), token: generateId('ct'), name, isBot: false, ws };
          room.players.push(player);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastCuatroRoom(room);
          break;
        }
        case 'add_bot': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede añadir bots.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          if (currentRoom.players.length >= 2) throw new Error('Máximo 2 jugadores.');
          currentRoom.players.push({ id: generateId('cb'), token: null, name: 'Bot Estratega', isBot: true, ws: null });
          broadcastCuatroRoom(currentRoom);
          break;
        }
        case 'set_bot_level': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede cambiar la dificultad.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          const lvl = ['easy', 'medium', 'hard'].includes(msg.botLevel) ? msg.botLevel : 'medium';
          currentRoom.botLevel = lvl;
          broadcastCuatroRoom(currentRoom, true);
          break;
        }
        case 'start_game':
        case 'restart_game': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede iniciar.');
          if (currentRoom.players.length < 2) throw new Error('Se necesitan 2 jugadores.');
          if (['easy', 'medium', 'hard'].includes(msg.botLevel)) currentRoom.botLevel = msg.botLevel;
          const payload = currentRoom.players.map((p, i) => ({
            id: p.id, name: p.name, isBot: p.isBot, color: CUATRO_COLORS[i % CUATRO_COLORS.length]
          }));
          currentRoom.game = new CuatroGame(payload, { botLevel: currentRoom.botLevel || 'medium' });
          broadcastCuatroRoom(currentRoom);
          break;
        }
        case 'drop': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.dropDisc(currentPlayer.id, msg.col);
          broadcastCuatroRoom(currentRoom);
          break;
        }
        case 'chat': {
          if (!currentRoom || !currentPlayer) return;
          const text = String(msg.text || '').trim().slice(0, 200);
          if (!text) return;
          const idx = currentRoom.players.findIndex((p) => p.id === currentPlayer.id);
          currentRoom.chat.push({
            sender: currentPlayer.name,
            color: CUATRO_COLORS[(idx >= 0 ? idx : 0) % CUATRO_COLORS.length].hex,
            text
          });
          if (currentRoom.chat.length > 50) currentRoom.chat.shift();
          broadcastCuatroRoom(currentRoom, true);
          break;
        }
        case 'leave_room': {
          if (!currentRoom || !currentPlayer) { sendJson(ws, { type: 'left_room' }); break; }
          const room = currentRoom;
          const leaving = currentPlayer;
          currentRoom = null;
          currentPlayer = null;
          leaving.ws = null;
          if (!room.game) {
            room.players = room.players.filter((p) => p.id !== leaving.id);
          } else {
            leaving.isBot = true;
            if (!leaving.name.includes('(Bot)')) leaving.name = `${leaving.name} (Bot)`;
            const gp = room.game.players.find((p) => p.id === leaving.id);
            if (gp) { gp.isBot = true; gp.name = leaving.name; }
          }
          const nextHuman = room.players.find((p) => !p.isBot);
          if (!nextHuman) {
            if (room.botTimer) clearTimeout(room.botTimer);
            cuatroRooms.delete(room.code);
          } else {
            if (room.hostId === leaving.id) room.hostId = nextHuman.id;
            broadcastCuatroRoom(room);
          }
          sendJson(ws, { type: 'left_room' });
          break;
        }
        default: break;
      }
    } catch (err) {
      sendJson(ws, { type: 'error', message: err.message || 'Error en Cuatro Seguidas.' });
    }
  });

  ws.on('close', () => {
    if (currentRoom && currentPlayer) {
      if (currentPlayer.ws === ws) currentPlayer.ws = null;
      broadcastCuatroRoom(currentRoom);
    }
  });
}

// --- Ajedrez & Ajedrez 960 (/ws-ajedrez) ---

function broadcastAjedrezRoom(room, skipBot = false) {
  maybeRecordWin(room, 'ajedrez');
  const lobbyPlayers = room.players.map((p, idx) => ({
    id: p.id,
    name: p.name,
    isBot: p.isBot,
    connected: p.isBot ? true : Boolean(p.ws && p.ws.readyState === 1),
    isHost: p.id === room.hostId,
    color: AJEDREZ_COLORS[idx % AJEDREZ_COLORS.length]
  }));

  for (const p of room.players) {
    if (p.isBot || !p.ws || p.ws.readyState !== 1) continue;
    sendJson(p.ws, {
      type: 'state',
      room: {
        code: room.code,
        hostId: room.hostId,
        mode: room.mode,
        started: Boolean(room.game),
        players: lobbyPlayers,
        chat: room.chat.slice(-40)
      },
      youId: p.id,
      game: room.game ? room.game.getStateFor(p.id) : null
    });
  }

  if (!skipBot) scheduleAjedrezBot(room);
}

function scheduleAjedrezBot(room) {
  if (room.botTimer) { clearTimeout(room.botTimer); room.botTimer = null; }
  const g = room.game;
  if (!g || g.phase !== 'playing' || !g.currentPlayer.isBot) return;
  room.botTimer = setTimeout(() => {
    room.botTimer = null;
    try {
      g.playBotTurn();
      broadcastAjedrezRoom(room);
    } catch (_e) {
      broadcastAjedrezRoom(room, true);
    }
  }, 850);
}

function attachAjedrezSocket(ws) {
  let currentRoom = null;
  let currentPlayer = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch (_e) { return; }
    try {
      switch (msg.type) {
        case 'ping': { sendJson(ws, { type: 'pong' }); break; }
        case 'create_room': {
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador 1';
          const mode = msg.mode === '960' ? '960' : 'classic';
          const code = generateSimpleCode(ajedrezRooms);
          const player = { id: generateId('ap'), token: generateId('at'), name, isBot: false, ws };
          const room = { code, hostId: player.id, mode, players: [player], game: null, chat: [], botTimer: null, createdAt: Date.now() };
          ajedrezRooms.set(code, room);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastAjedrezRoom(room);
          break;
        }
        case 'set_mode': {
          if (!currentRoom || !currentPlayer) break;
          if (currentRoom.hostId !== currentPlayer.id || currentRoom.game) break;
          currentRoom.mode = msg.mode === '960' ? '960' : 'classic';
          broadcastAjedrezRoom(currentRoom, true);
          break;
        }
        case 'join_room': {
          const code = String(msg.code || '').trim().toUpperCase();
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador';
          const token = msg.token || null;
          const room = ajedrezRooms.get(code);
          if (!room) throw new Error(`No existe la sala "${code}".`);
          if (token) {
            const existing = room.players.find((p) => p.token === token);
            if (existing) {
              existing.isBot = false;
              existing.name = String(existing.name || '').replace(/\s*\(Bot\)$/i, '');
              if (room.game) {
                const gp = room.game.players.find((p) => p.id === existing.id);
                if (gp) { gp.isBot = false; gp.name = existing.name; }
              }
              existing.ws = ws;
              currentRoom = room;
              currentPlayer = existing;
              sendJson(ws, { type: 'joined', code, playerId: existing.id, token: existing.token });
              broadcastAjedrezRoom(room);
              return;
            }
          }
          if (room.game) throw new Error('La partida ya comenzó.');
          if (room.players.length >= 2) throw new Error('Sala llena (2 jugadores).');
          const player = { id: generateId('ap'), token: generateId('at'), name, isBot: false, ws };
          room.players.push(player);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastAjedrezRoom(room);
          break;
        }
        case 'add_bot': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede añadir bots.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          if (currentRoom.players.length >= 2) throw new Error('Máximo 2 jugadores.');
          currentRoom.players.push({ id: generateId('ab'), token: null, name: 'Bot Kasparov', isBot: true, ws: null });
          broadcastAjedrezRoom(currentRoom);
          break;
        }
        case 'start_game':
        case 'restart_game': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede iniciar.');
          if (currentRoom.players.length < 2) throw new Error('Se necesitan 2 jugadores.');
          const mode = msg.mode === '960' ? '960' : (msg.mode === 'classic' ? 'classic' : currentRoom.mode);
          currentRoom.mode = mode;
          currentRoom.game = new AjedrezGame(currentRoom.players, mode);
          broadcastAjedrezRoom(currentRoom);
          break;
        }
        case 'move': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.movePiece(currentPlayer.id, msg.fromR, msg.fromC, msg.toR, msg.toC, msg.promotion || 'q');
          broadcastAjedrezRoom(currentRoom);
          break;
        }
        case 'resign': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.resign(currentPlayer.id);
          broadcastAjedrezRoom(currentRoom, true);
          break;
        }
        case 'chat': {
          if (!currentRoom || !currentPlayer) return;
          const text = String(msg.text || '').trim().slice(0, 200);
          if (!text) return;
          const idx = currentRoom.players.findIndex((p) => p.id === currentPlayer.id);
          currentRoom.chat.push({
            sender: currentPlayer.name,
            color: AJEDREZ_COLORS[(idx >= 0 ? idx : 0) % AJEDREZ_COLORS.length].hex,
            text
          });
          if (currentRoom.chat.length > 50) currentRoom.chat.shift();
          broadcastAjedrezRoom(currentRoom, true);
          break;
        }
        case 'leave_room': {
          if (!currentRoom || !currentPlayer) { sendJson(ws, { type: 'left_room' }); break; }
          const room = currentRoom;
          const leaving = currentPlayer;
          currentRoom = null;
          currentPlayer = null;
          leaving.ws = null;
          if (!room.game) {
            room.players = room.players.filter((p) => p.id !== leaving.id);
          } else {
            leaving.isBot = true;
            if (!leaving.name.includes('(Bot)')) leaving.name = `${leaving.name} (Bot)`;
            const gp = room.game.players.find((p) => p.id === leaving.id);
            if (gp) { gp.isBot = true; gp.name = leaving.name; }
          }
          const nextHuman = room.players.find((p) => !p.isBot);
          if (!nextHuman) {
            if (room.botTimer) clearTimeout(room.botTimer);
            ajedrezRooms.delete(room.code);
          } else {
            if (room.hostId === leaving.id) room.hostId = nextHuman.id;
            broadcastAjedrezRoom(room);
          }
          sendJson(ws, { type: 'left_room' });
          break;
        }
        default: break;
      }
    } catch (err) {
      sendJson(ws, { type: 'error', message: err.message || 'Error en Ajedrez.' });
    }
  });

  ws.on('close', () => {
    if (currentRoom && currentPlayer) {
      if (currentPlayer.ws === ws) currentPlayer.ws = null;
      broadcastAjedrezRoom(currentRoom);
    }
  });
}

// --- Go (/ws-go) ---

function broadcastGoRoom(room, skipBot = false) {
  maybeRecordWin(room, 'go');
  const lobbyPlayers = room.players.map((p, idx) => ({
    id: p.id,
    name: p.name,
    isBot: p.isBot,
    connected: p.isBot ? true : Boolean(p.ws && p.ws.readyState === 1),
    isHost: p.id === room.hostId,
    color: GO_COLORS[idx % GO_COLORS.length]
  }));

  for (const p of room.players) {
    if (p.isBot || !p.ws || p.ws.readyState !== 1) continue;
    sendJson(p.ws, {
      type: 'state',
      room: {
        code: room.code,
        hostId: room.hostId,
        size: room.size,
        started: Boolean(room.game),
        players: lobbyPlayers,
        chat: room.chat.slice(-40)
      },
      youId: p.id,
      game: room.game ? room.game.getStateFor(p.id) : null
    });
  }

  if (!skipBot) scheduleGoBot(room);
}

function scheduleGoBot(room) {
  if (room.botTimer) { clearTimeout(room.botTimer); room.botTimer = null; }
  const g = room.game;
  if (!g || g.phase !== 'playing' || !g.currentPlayer.isBot) return;
  room.botTimer = setTimeout(() => {
    room.botTimer = null;
    try {
      g.playBotTurn();
      broadcastGoRoom(room);
    } catch (_e) {
      broadcastGoRoom(room, true);
    }
  }, 800);
}

function attachGoSocket(ws) {
  let currentRoom = null;
  let currentPlayer = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch (_e) { return; }
    try {
      switch (msg.type) {
        case 'ping': { sendJson(ws, { type: 'pong' }); break; }
        case 'create_room': {
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador 1';
          const size = [9, 13, 19].includes(Number(msg.size)) ? Number(msg.size) : 9;
          const code = generateSimpleCode(goRooms);
          const player = { id: generateId('gp'), token: generateId('gt'), name, isBot: false, ws };
          const room = { code, hostId: player.id, size, players: [player], game: null, chat: [], botTimer: null, createdAt: Date.now() };
          goRooms.set(code, room);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastGoRoom(room);
          break;
        }
        case 'set_size': {
          if (!currentRoom || !currentPlayer) break;
          if (currentRoom.hostId !== currentPlayer.id || currentRoom.game) break;
          currentRoom.size = [9, 13, 19].includes(Number(msg.size)) ? Number(msg.size) : 9;
          broadcastGoRoom(currentRoom, true);
          break;
        }
        case 'join_room': {
          const code = String(msg.code || '').trim().toUpperCase();
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador';
          const token = msg.token || null;
          const room = goRooms.get(code);
          if (!room) throw new Error(`No existe la sala "${code}".`);
          if (token) {
            const existing = room.players.find((p) => p.token === token);
            if (existing) {
              existing.isBot = false;
              existing.name = String(existing.name || '').replace(/\s*\(Bot\)$/i, '');
              if (room.game) {
                const gp = room.game.players.find((p) => p.id === existing.id);
                if (gp) { gp.isBot = false; gp.name = existing.name; }
              }
              existing.ws = ws;
              currentRoom = room;
              currentPlayer = existing;
              sendJson(ws, { type: 'joined', code, playerId: existing.id, token: existing.token });
              broadcastGoRoom(room);
              return;
            }
          }
          if (room.game) throw new Error('La partida ya comenzó.');
          if (room.players.length >= 2) throw new Error('Sala llena (2 jugadores).');
          const player = { id: generateId('gp'), token: generateId('gt'), name, isBot: false, ws };
          room.players.push(player);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastGoRoom(room);
          break;
        }
        case 'add_bot': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede añadir bots.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          if (currentRoom.players.length >= 2) throw new Error('Máximo 2 jugadores.');
          currentRoom.players.push({ id: generateId('gb'), token: null, name: 'Bot AlphaGo', isBot: true, ws: null });
          broadcastGoRoom(currentRoom);
          break;
        }
        case 'start_game':
        case 'restart_game': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede iniciar.');
          if (currentRoom.players.length < 2) throw new Error('Se necesitan 2 jugadores.');
          const size = [9, 13, 19].includes(Number(msg.size)) ? Number(msg.size) : currentRoom.size;
          currentRoom.size = size;
          currentRoom.game = new GoGame(currentRoom.players, size);
          broadcastGoRoom(currentRoom);
          break;
        }
        case 'place': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.playStone(currentPlayer.id, msg.r, msg.c);
          broadcastGoRoom(currentRoom);
          break;
        }
        case 'pass': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.passTurn(currentPlayer.id);
          broadcastGoRoom(currentRoom);
          break;
        }
        case 'resign': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.resign(currentPlayer.id);
          broadcastGoRoom(currentRoom, true);
          break;
        }
        case 'chat': {
          if (!currentRoom || !currentPlayer) return;
          const text = String(msg.text || '').trim().slice(0, 200);
          if (!text) return;
          const idx = currentRoom.players.findIndex((p) => p.id === currentPlayer.id);
          currentRoom.chat.push({
            sender: currentPlayer.name,
            color: GO_COLORS[(idx >= 0 ? idx : 0) % GO_COLORS.length].hex,
            text
          });
          if (currentRoom.chat.length > 50) currentRoom.chat.shift();
          broadcastGoRoom(currentRoom, true);
          break;
        }
        case 'leave_room': {
          if (!currentRoom || !currentPlayer) { sendJson(ws, { type: 'left_room' }); break; }
          const room = currentRoom;
          const leaving = currentPlayer;
          currentRoom = null;
          currentPlayer = null;
          leaving.ws = null;
          if (!room.game) {
            room.players = room.players.filter((p) => p.id !== leaving.id);
          } else {
            leaving.isBot = true;
            if (!leaving.name.includes('(Bot)')) leaving.name = `${leaving.name} (Bot)`;
            const gp = room.game.players.find((p) => p.id === leaving.id);
            if (gp) { gp.isBot = true; gp.name = leaving.name; }
          }
          const nextHuman = room.players.find((p) => !p.isBot);
          if (!nextHuman) {
            if (room.botTimer) clearTimeout(room.botTimer);
            goRooms.delete(room.code);
          } else {
            if (room.hostId === leaving.id) room.hostId = nextHuman.id;
            broadcastGoRoom(room);
          }
          sendJson(ws, { type: 'left_room' });
          break;
        }
        default: break;
      }
    } catch (err) {
      sendJson(ws, { type: 'error', message: err.message || 'Error en Go.' });
    }
  });

  ws.on('close', () => {
    if (currentRoom && currentPlayer) {
      if (currentPlayer.ws === ws) currentPlayer.ws = null;
      broadcastGoRoom(currentRoom);
    }
  });
}

// --- Dibuja y Adivina (/ws-dibuja) ---

function broadcastDibujaRoom(room) {
  maybeRecordWin(room, 'dibuja');
  const lobbyPlayers = room.players.map((p, idx) => ({
    id: p.id,
    name: p.name,
    isBot: p.isBot,
    connected: p.isBot ? true : Boolean(p.ws && p.ws.readyState === 1),
    isHost: p.id === room.hostId,
    color: DIBUJA_COLORS[idx % DIBUJA_COLORS.length]
  }));

  for (const p of room.players) {
    if (p.isBot || !p.ws || p.ws.readyState !== 1) continue;
    sendJson(p.ws, {
      type: 'state',
      room: {
        code: room.code,
        hostId: room.hostId,
        started: Boolean(room.game),
        players: lobbyPlayers,
        chat: room.chat.slice(-45)
      },
      youId: p.id,
      game: room.game ? room.game.getStateFor(p.id) : null
    });
  }

  scheduleDibujaTimer(room);
}

function scheduleDibujaTimer(room) {
  if (room.roundTimer) { clearTimeout(room.roundTimer); room.roundTimer = null; }
  const g = room.game;
  if (!g || g.phase === 'finished') return;
  if (g.phase === 'drawing' && g.roundEndsAt) {
    const wait = Math.max(200, g.roundEndsAt - Date.now());
    room.roundTimer = setTimeout(() => {
      room.roundTimer = null;
      if (room.game && room.game.phase === 'drawing') {
        room.game.endTurn('¡Se acabó el tiempo!');
        broadcastDibujaRoom(room);
      }
    }, wait);
  } else if (g.phase === 'round_end') {
    room.roundTimer = setTimeout(() => {
      room.roundTimer = null;
      if (room.game && room.game.phase === 'round_end') {
        room.game.advanceTurn();
        broadcastDibujaRoom(room);
      }
    }, 3500);
  }
}

function attachDibujaSocket(ws) {
  let currentRoom = null;
  let currentPlayer = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch (_e) { return; }
    try {
      switch (msg.type) {
        case 'ping': { sendJson(ws, { type: 'pong' }); break; }
        case 'create_room': {
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador 1';
          const code = generateSimpleCode(dibujaRooms);
          const player = { id: generateId('dp'), token: generateId('dt'), name, isBot: false, ws };
          const room = { code, hostId: player.id, players: [player], game: null, chat: [], roundTimer: null, createdAt: Date.now() };
          dibujaRooms.set(code, room);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastDibujaRoom(room);
          break;
        }
        case 'join_room': {
          const code = String(msg.code || '').trim().toUpperCase();
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador';
          const token = msg.token || null;
          const room = dibujaRooms.get(code);
          if (!room) throw new Error(`No existe la sala "${code}".`);
          if (token) {
            const existing = room.players.find((p) => p.token === token);
            if (existing) {
              existing.ws = ws;
              currentRoom = room;
              currentPlayer = existing;
              sendJson(ws, { type: 'joined', code, playerId: existing.id, token: existing.token });
              broadcastDibujaRoom(room);
              return;
            }
          }
          if (room.players.length >= 8) throw new Error('Sala llena (máximo 8 jugadores).');
          const player = { id: generateId('dp'), token: generateId('dt'), name, isBot: false, ws };
          room.players.push(player);
          if (room.game) {
            room.game.players.push({
              id: player.id,
              name: player.name,
              isBot: false,
              color: DIBUJA_COLORS[(room.players.length - 1) % DIBUJA_COLORS.length],
              score: 0
            });
          }
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastDibujaRoom(room);
          break;
        }
        case 'start_game':
        case 'restart_game': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede iniciar.');
          if (currentRoom.players.length < 2) throw new Error('Se necesitan al menos 2 jugadores.');
          const payload = currentRoom.players.map((p, i) => ({
            id: p.id, name: p.name, isBot: false, color: DIBUJA_COLORS[i % DIBUJA_COLORS.length]
          }));
          currentRoom.game = new DibujaGame(payload, 3);
          broadcastDibujaRoom(currentRoom);
          break;
        }
        case 'stroke': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) return;
          const clean = currentRoom.game.addStroke(currentPlayer.id, msg.stroke);
          if (!clean) return;
          for (const p of currentRoom.players) {
            if (p.id === currentPlayer.id || !p.ws || p.ws.readyState !== 1) continue;
            sendJson(p.ws, { type: 'stroke', stroke: clean });
          }
          break;
        }
        case 'clear_canvas': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) return;
          if (currentRoom.game.clearCanvas(currentPlayer.id)) {
            for (const p of currentRoom.players) {
              if (!p.ws || p.ws.readyState !== 1) continue;
              sendJson(p.ws, { type: 'clear_canvas' });
            }
          }
          break;
        }
        case 'chat': {
          if (!currentRoom || !currentPlayer) return;
          const rawText = String(msg.text || '').trim().slice(0, 140);
          if (!rawText) return;
          const idx = currentRoom.players.findIndex((p) => p.id === currentPlayer.id);
          const color = DIBUJA_COLORS[(idx >= 0 ? idx : 0) % DIBUJA_COLORS.length].hex;
          if (currentRoom.game && currentRoom.game.phase === 'drawing') {
            const res = currentRoom.game.submitGuess(currentPlayer.id, rawText);
            if (res.blockedDrawer) {
              sendJson(ws, { type: 'error', message: 'No puedes escribir en el chat mientras dibujas.' });
              return;
            }
            if (res.matched) {
              currentRoom.chat.push({ sender: 'Sistema', color: '#34d399', text: `🎉 ¡${currentPlayer.name} adivinó la palabra! (+${res.points} pts)` });
              if (currentRoom.chat.length > 60) currentRoom.chat.shift();
              broadcastDibujaRoom(currentRoom);
              return;
            }
          }
          currentRoom.chat.push({ sender: currentPlayer.name, color, text: rawText });
          if (currentRoom.chat.length > 60) currentRoom.chat.shift();
          broadcastDibujaRoom(currentRoom);
          break;
        }
        case 'leave_room': {
          if (!currentRoom || !currentPlayer) { sendJson(ws, { type: 'left_room' }); break; }
          const room = currentRoom;
          const leaving = currentPlayer;
          currentRoom = null;
          currentPlayer = null;
          leaving.ws = null;
          room.players = room.players.filter((p) => p.id !== leaving.id);
          if (room.players.length === 0) {
            if (room.roundTimer) clearTimeout(room.roundTimer);
            dibujaRooms.delete(room.code);
          } else {
            if (room.hostId === leaving.id) room.hostId = room.players[0].id;
            broadcastDibujaRoom(room);
          }
          sendJson(ws, { type: 'left_room' });
          break;
        }
        default: break;
      }
    } catch (err) {
      sendJson(ws, { type: 'error', message: err.message || 'Error en Dibuja y Adivina.' });
    }
  });

  ws.on('close', () => {
    if (currentRoom && currentPlayer) {
      if (currentPlayer.ws === ws) currentPlayer.ws = null;
      broadcastDibujaRoom(currentRoom);
    }
  });
}

// --- Golfito Pro (/ws-golf) ---

function broadcastGolfRoom(room) {
  maybeRecordWin(room, 'golf');
  const lobbyPlayers = room.players.map((p, idx) => ({
    id: p.id,
    name: p.name,
    isBot: p.isBot,
    connected: p.isBot ? true : Boolean(p.ws && p.ws.readyState === 1),
    isHost: p.id === room.hostId,
    color: GOLF_COLORS[idx % GOLF_COLORS.length]
  }));

  for (const p of room.players) {
    if (p.isBot || !p.ws || p.ws.readyState !== 1) continue;
    sendJson(p.ws, {
      type: 'state',
      room: {
        code: room.code,
        hostId: room.hostId,
        started: Boolean(room.game),
        botLevel: room.botLevel || 'medium',
        players: lobbyPlayers,
        chat: room.chat.slice(-40)
      },
      youId: p.id,
      game: room.game ? room.game.getStateFor(p.id) : null
    });
  }
}

function scheduleGolfHoleTimer(room) {
  if (room.roundTimer) { clearTimeout(room.roundTimer); room.roundTimer = null; }
  if (!room.game || room.game.phase !== 'playing') return;
  const delay = Math.max(1000, room.game.holeEndsAt - Date.now());
  room.roundTimer = setTimeout(() => {
    room.roundTimer = null;
    if (!room.game || room.game.phase !== 'playing') return;
    if (room.game.forceHoleTimeout()) {
      broadcastGolfRoom(room);
      if (room.game.phase === 'playing') scheduleGolfHoleTimer(room);
    }
  }, delay);
}

function attachGolfSocket(ws) {
  let currentRoom = null;
  let currentPlayer = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch (_e) { return; }
    try {
      switch (msg.type) {
        case 'ping': { sendJson(ws, { type: 'pong' }); break; }
        case 'create_room': {
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador 1';
          const code = generateSimpleCode(golfRooms);
          const player = { id: generateId('gfp'), token: generateId('gft'), name, isBot: false, ws };
          const room = { code, hostId: player.id, botLevel: 'medium', players: [player], game: null, chat: [], createdAt: Date.now() };
          golfRooms.set(code, room);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastGolfRoom(room);
          break;
        }
        case 'join_room': {
          const code = String(msg.code || '').trim().toUpperCase();
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador';
          const token = msg.token || null;
          const room = golfRooms.get(code);
          if (!room) throw new Error(`No existe la sala "${code}".`);
          if (token) {
            const existing = room.players.find((p) => p.token === token);
            if (existing) {
              existing.isBot = false;
              existing.name = String(existing.name || '').replace(/\s*\(Bot\)$/i, '');
              existing.ws = ws;
              currentRoom = room;
              currentPlayer = existing;
              sendJson(ws, { type: 'joined', code, playerId: existing.id, token: existing.token });
              broadcastGolfRoom(room);
              return;
            }
          }
          if (room.game) throw new Error('El torneo ya comenzó.');
          if (room.players.length >= 4) throw new Error('Sala llena (máximo 4 jugadores).');
          const player = { id: generateId('gfp'), token: generateId('gft'), name, isBot: false, ws };
          room.players.push(player);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastGolfRoom(room);
          break;
        }
        case 'add_bot': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede añadir bots.');
          if (currentRoom.game) throw new Error('El torneo ya comenzó.');
          if (currentRoom.players.length >= 4) throw new Error('Máximo 4 jugadores.');
          const names = ['Bot Tiger', 'Bot Green', 'Bot Eagle'];
          const used = new Set(currentRoom.players.map((p) => p.name));
          const botName = names.find((n) => !used.has(n)) || `Bot ${currentRoom.players.length + 1}`;
          currentRoom.players.push({ id: generateId('gfb'), token: null, name: botName, isBot: true, ws: null });
          broadcastGolfRoom(currentRoom);
          break;
        }
        case 'set_bot_level': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede cambiar la dificultad.');
          if (currentRoom.game) throw new Error('El torneo ya comenzó.');
          const lvl = ['easy', 'medium', 'hard'].includes(msg.botLevel) ? msg.botLevel : 'medium';
          currentRoom.botLevel = lvl;
          broadcastGolfRoom(currentRoom);
          break;
        }
        case 'start_game':
        case 'restart_game': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede iniciar.');
          if (['easy', 'medium', 'hard'].includes(msg.botLevel)) currentRoom.botLevel = msg.botLevel;
          const payload = currentRoom.players.map((p, i) => ({
            id: p.id, name: p.name, isBot: p.isBot, color: GOLF_COLORS[i % GOLF_COLORS.length]
          }));
          currentRoom.game = new GolfGame(payload, { botLevel: currentRoom.botLevel || 'medium' });
          scheduleGolfHoleTimer(currentRoom);
          broadcastGolfRoom(currentRoom);
          break;
        }
        case 'ball_sync': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) return;
          currentRoom.game.updateBall(currentPlayer.id, msg);
          const balls = currentRoom.game.getBallsSnapshot();
          for (const p of currentRoom.players) {
            if (!p.isBot && p.ws && p.ws.readyState === 1 && p.id !== currentPlayer.id) {
              sendJson(p.ws, { type: 'balls', balls });
            }
          }
          break;
        }
        case 'ball_bump': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) return;
          const target = currentRoom.players.find((p) => p.id === msg.targetId);
          if (target && !target.isBot && target.ws && target.ws.readyState === 1) {
            const vx = Math.max(-14, Math.min(14, Number(msg.vx) || 0));
            const vy = Math.max(-14, Math.min(14, Number(msg.vy) || 0));
            sendJson(target.ws, { type: 'bumped', vx, vy, byName: currentPlayer.name });
          }
          break;
        }
        case 'hole_done': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) return;
          const prevHole = currentRoom.game.holeIndex;
          currentRoom.game.submitHoleScore(currentPlayer.id, msg.strokes);
          if (currentRoom.game.phase === 'finished') {
            if (currentRoom.roundTimer) { clearTimeout(currentRoom.roundTimer); currentRoom.roundTimer = null; }
          } else if (currentRoom.game.holeIndex !== prevHole) {
            scheduleGolfHoleTimer(currentRoom);
          }
          broadcastGolfRoom(currentRoom);
          break;
        }
        case 'chat': {
          if (!currentRoom || !currentPlayer) return;
          const text = String(msg.text || '').trim().slice(0, 200);
          if (!text) return;
          const idx = currentRoom.players.findIndex((p) => p.id === currentPlayer.id);
          currentRoom.chat.push({
            sender: currentPlayer.name,
            color: GOLF_COLORS[(idx >= 0 ? idx : 0) % GOLF_COLORS.length].hex,
            text
          });
          if (currentRoom.chat.length > 50) currentRoom.chat.shift();
          broadcastGolfRoom(currentRoom);
          break;
        }
        case 'leave_room': {
          if (!currentRoom || !currentPlayer) { sendJson(ws, { type: 'left_room' }); break; }
          const room = currentRoom;
          const leaving = currentPlayer;
          currentRoom = null;
          currentPlayer = null;
          leaving.ws = null;
          room.players = room.players.filter((p) => p.id !== leaving.id);
          const nextHuman = room.players.find((p) => !p.isBot);
          if (!nextHuman) {
            golfRooms.delete(room.code);
          } else {
            if (room.hostId === leaving.id) room.hostId = nextHuman.id;
            broadcastGolfRoom(room);
          }
          sendJson(ws, { type: 'left_room' });
          break;
        }
        default: break;
      }
    } catch (err) {
      sendJson(ws, { type: 'error', message: err.message || 'Error en Golfito Pro.' });
    }
  });

  ws.on('close', () => {
    if (currentRoom && currentPlayer) {
      if (currentPlayer.ws === ws) currentPlayer.ws = null;
      broadcastGolfRoom(currentRoom);
    }
  });
}

// --- Sudoku Maestro Versus (/ws-sudoku) ---

function broadcastSudokuRoom(room) {
  maybeRecordWin(room, 'sudoku_vs');
  const lobbyPlayers = room.players.map((p, idx) => ({
    id: p.id,
    name: p.name,
    connected: Boolean(p.ws && p.ws.readyState === 1),
    isHost: p.id === room.hostId,
    color: SUDOKU_COLORS[idx % SUDOKU_COLORS.length]
  }));
  for (const p of room.players) {
    if (!p.ws || p.ws.readyState !== 1) continue;
    sendJson(p.ws, {
      type: 'state',
      room: {
        code: room.code,
        hostId: room.hostId,
        diff: room.diff,
        started: Boolean(room.game),
        players: lobbyPlayers
      },
      youId: p.id,
      game: room.game ? room.game.getStateFor(p.id) : null
    });
  }
}

function attachSudokuSocket(ws) {
  let currentRoom = null;
  let currentPlayer = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch (_e) { return; }
    try {
      switch (msg.type) {
        case 'ping': { sendJson(ws, { type: 'pong' }); break; }
        case 'create_room': {
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador 1';
          const diff = ['easy', 'medium', 'hard'].includes(msg.diff) ? msg.diff : 'easy';
          const code = generateSimpleCode(sudokuRooms);
          const player = { id: generateId('sdp'), token: generateId('sdt'), name, isBot: false, ws };
          const room = { code, hostId: player.id, diff, players: [player], game: null, createdAt: Date.now() };
          sudokuRooms.set(code, room);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastSudokuRoom(room);
          break;
        }
        case 'join_room': {
          const code = String(msg.code || '').trim().toUpperCase();
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador';
          const token = msg.token || null;
          const room = sudokuRooms.get(code);
          if (!room) throw new Error(`No existe la sala "${code}".`);
          if (token) {
            const existing = room.players.find((p) => p.token === token);
            if (existing) {
              existing.ws = ws;
              currentRoom = room;
              currentPlayer = existing;
              sendJson(ws, { type: 'joined', code, playerId: existing.id, token: existing.token });
              broadcastSudokuRoom(room);
              return;
            }
          }
          if (room.game) throw new Error('La carrera ya comenzó.');
          if (room.players.length >= 4) throw new Error('Sala llena (máximo 4 jugadores).');
          const player = { id: generateId('sdp'), token: generateId('sdt'), name, isBot: false, ws };
          room.players.push(player);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastSudokuRoom(room);
          break;
        }
        case 'set_diff': {
          if (!currentRoom || !currentPlayer || currentRoom.hostId !== currentPlayer.id || currentRoom.game) return;
          if (['easy', 'medium', 'hard'].includes(msg.diff)) {
            currentRoom.diff = msg.diff;
            broadcastSudokuRoom(currentRoom);
          }
          break;
        }
        case 'start_game':
        case 'restart_game': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede iniciar.');
          if (currentRoom.players.length < 2) throw new Error('Se necesitan al menos 2 jugadores para Versus.');
          const payload = currentRoom.players.map((p, i) => ({
            id: p.id, name: p.name, color: SUDOKU_COLORS[i % SUDOKU_COLORS.length]
          }));
          currentRoom.game = new SudokuVersusGame(payload, currentRoom.diff);
          broadcastSudokuRoom(currentRoom);
          break;
        }
        case 'progress': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) return;
          currentRoom.game.updateProgress(currentPlayer.id, {
            filledCount: msg.filledCount,
            mistakes: msg.mistakes,
            completed: Boolean(msg.completed)
          });
          broadcastSudokuRoom(currentRoom);
          break;
        }
        case 'leave_room': {
          if (!currentRoom || !currentPlayer) { sendJson(ws, { type: 'left_room' }); break; }
          const room = currentRoom;
          const leaving = currentPlayer;
          currentRoom = null;
          currentPlayer = null;
          leaving.ws = null;
          room.players = room.players.filter((p) => p.id !== leaving.id);
          if (room.players.length === 0) sudokuRooms.delete(room.code);
          else {
            if (room.hostId === leaving.id) room.hostId = room.players[0].id;
            broadcastSudokuRoom(room);
          }
          sendJson(ws, { type: 'left_room' });
          break;
        }
        default: break;
      }
    } catch (err) {
      sendJson(ws, { type: 'error', message: err.message || 'Error en Sudoku Versus.' });
    }
  });

  ws.on('close', () => {
    if (currentRoom && currentPlayer) {
      if (currentPlayer.ws === ws) currentPlayer.ws = null;
      broadcastSudokuRoom(currentRoom);
    }
  });
}

// --- Víbora Retro Versus (/ws-vibora) ---

function broadcastViboraRoom(room) {
  maybeRecordWin(room, 'vibora_vs');
  const lobbyPlayers = room.players.map((p, idx) => ({
    id: p.id,
    name: p.name,
    connected: Boolean(p.ws && p.ws.readyState === 1),
    isHost: p.id === room.hostId,
    color: VIBORA_COLORS[idx % VIBORA_COLORS.length]
  }));
  for (const p of room.players) {
    if (!p.ws || p.ws.readyState !== 1) continue;
    sendJson(p.ws, {
      type: 'state',
      room: {
        code: room.code,
        hostId: room.hostId,
        speed: room.speed,
        wallMode: room.wallMode,
        started: Boolean(room.game),
        players: lobbyPlayers
      },
      youId: p.id,
      game: room.game ? room.game.getStateFor(p.id) : null
    });
  }
}

function attachViboraSocket(ws) {
  let currentRoom = null;
  let currentPlayer = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch (_e) { return; }
    try {
      switch (msg.type) {
        case 'ping': { sendJson(ws, { type: 'pong' }); break; }
        case 'create_room': {
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador 1';
          const code = generateSimpleCode(viboraRooms);
          const player = { id: generateId('vbp'), token: generateId('vbt'), name, isBot: false, ws };
          const room = {
            code,
            hostId: player.id,
            speed: ['slow', 'normal', 'turbo'].includes(msg.speed) ? msg.speed : 'normal',
            wallMode: msg.wallMode === 'wrap' ? 'wrap' : 'classic',
            players: [player],
            game: null,
            createdAt: Date.now()
          };
          viboraRooms.set(code, room);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastViboraRoom(room);
          break;
        }
        case 'join_room': {
          const code = String(msg.code || '').trim().toUpperCase();
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador';
          const token = msg.token || null;
          const room = viboraRooms.get(code);
          if (!room) throw new Error(`No existe la sala "${code}".`);
          if (token) {
            const existing = room.players.find((p) => p.token === token);
            if (existing) {
              existing.ws = ws;
              currentRoom = room;
              currentPlayer = existing;
              sendJson(ws, { type: 'joined', code, playerId: existing.id, token: existing.token });
              broadcastViboraRoom(room);
              return;
            }
          }
          if (room.game) throw new Error('La partida de supervivencia ya comenzó.');
          if (room.players.length >= 6) throw new Error('Sala llena (máximo 6 jugadores).');
          const player = { id: generateId('vbp'), token: generateId('vbt'), name, isBot: false, ws };
          room.players.push(player);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastViboraRoom(room);
          break;
        }
        case 'start_game':
        case 'restart_game': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede iniciar.');
          if (currentRoom.players.length < 2) throw new Error('Se necesitan al menos 2 jugadores para Versus.');
          const payload = currentRoom.players.map((p, i) => ({
            id: p.id, name: p.name, color: VIBORA_COLORS[i % VIBORA_COLORS.length]
          }));
          currentRoom.game = new ViboraVersusGame(payload, { speed: currentRoom.speed, wallMode: currentRoom.wallMode });
          broadcastViboraRoom(currentRoom);
          break;
        }
        case 'progress': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) return;
          currentRoom.game.updatePlayer(currentPlayer.id, {
            score: msg.score,
            alive: msg.alive !== false,
            survivedMs: msg.survivedMs
          });
          broadcastViboraRoom(currentRoom);
          break;
        }
        case 'leave_room': {
          if (!currentRoom || !currentPlayer) { sendJson(ws, { type: 'left_room' }); break; }
          const room = currentRoom;
          const leaving = currentPlayer;
          currentRoom = null;
          currentPlayer = null;
          leaving.ws = null;
          room.players = room.players.filter((p) => p.id !== leaving.id);
          if (room.players.length === 0) viboraRooms.delete(room.code);
          else {
            if (room.hostId === leaving.id) room.hostId = room.players[0].id;
            broadcastViboraRoom(room);
          }
          sendJson(ws, { type: 'left_room' });
          break;
        }
        default: break;
      }
    } catch (err) {
      sendJson(ws, { type: 'error', message: err.message || 'Error en Víbora Versus.' });
    }
  });

  ws.on('close', () => {
    if (currentRoom && currentPlayer) {
      if (currentPlayer.ws === ws) currentPlayer.ws = null;
      broadcastViboraRoom(currentRoom);
    }
  });
}

// --- Póker Chain Provably Fair (/ws-poker) ---
function serializePokerRoom(room) {
  const tier = resolveStakeTier(room.stakeBuyIn);
  return {
    code: room.code,
    hostId: room.hostId,
    started: Boolean(room.game),
    botLevel: room.botLevel || 'medium',
    stakeBuyIn: tier.buyIn,
    stakeTier: tier,
    clientSeed: room.clientSeed || 'digigames-chain-v1',
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      isBot: Boolean(p.isBot),
      connected: Boolean(p.isBot || (p.ws && p.ws.readyState === 1))
    })),
    chat: room.chat.slice(-40)
  };
}

function broadcastPokerRoom(room) {
  if (room.game && room.game.stage === 'showdown' && room.game.lastShowdown && room._lastRecordedHand !== room.game.handNumber) {
    room._lastRecordedHand = room.game.handNumber;
    const hasBots = room.players.some((p) => p.isBot);
    const diff = hasBots ? (room.botLevel || 'medium') : 'hard';
    for (const wId of room.game.lastShowdown.winnerIds || []) {
      const winner = room.players.find((p) => p.id === wId);
      if (winner && !winner.isBot) {
        leaderboard.recordWin('poker', winner.name, false, diff);
      }
    }
  }
  const meta = serializePokerRoom(room);
  for (const p of room.players) {
    if (p.ws && p.ws.readyState === 1) {
      sendJson(p.ws, {
        type: 'room_state',
        room: meta,
        youId: p.id,
        game: room.game ? room.game.getStateFor(p.id) : null
      });
    }
  }
}

function schedulePokerBotTurn(room) {
  if (room.botTimer) { clearTimeout(room.botTimer); room.botTimer = null; }
  if (!room.game || room.game.stage === 'showdown') return;
  const cur = room.game.getCurrentPlayer();
  if (!cur || !cur.isBot) return;

  room.botTimer = setTimeout(() => {
    room.botTimer = null;
    if (!room.game || room.game.stage === 'showdown') return;
    const active = room.game.getCurrentPlayer();
    if (!active || !active.isBot) return;
    const move = room.game.computeBotAction();
    if (move) {
      room.game.applyAction(active.id, move.action, move.raiseTo || 0);
      broadcastPokerRoom(room);
      schedulePokerBotTurn(room);
    }
  }, 850 + Math.floor(Math.random() * 450));
}

function attachPokerSocket(ws) {
  let currentRoom = null;
  let currentPlayer = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }
    if (!msg || typeof msg.type !== 'string') return;

    try {
      switch (msg.type) {
        case 'create_room': {
          const name = wallet.cleanWalletName(msg.name);
          const code = generateSimpleCode(pokerRooms);
          const player = {
            id: generateId(8),
            token: generateId(16),
            name,
            color: POKER_COLORS[0],
            isBot: false,
            ws
          };
          const seed = String(msg.clientSeed || `mesa-${code.toLowerCase()}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || `mesa-${code.toLowerCase()}`;
          const room = {
            code,
            hostId: player.id,
            botLevel: ['easy', 'medium', 'hard'].includes(msg.botLevel) ? msg.botLevel : 'medium',
            stakeBuyIn: resolveStakeTier(msg.stakeBuyIn).buyIn,
            clientSeed: seed,
            players: [player],
            chat: [],
            game: null,
            botTimer: null,
            _lastRecordedHand: 0
          };
          pokerRooms.set(code, room);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', roomCode: code, playerId: player.id, token: player.token });
          broadcastPokerRoom(room);
          break;
        }
        case 'join_room': {
          const code = String(msg.code || '').trim().toUpperCase();
          const room = pokerRooms.get(code);
          if (!room) { sendJson(ws, { type: 'error', message: `Sala ${code} no encontrada.` }); break; }
          if (msg.token) {
            const existing = room.players.find((p) => p.token === msg.token && !p.isBot);
            if (existing) {
              existing.ws = ws;
              currentRoom = room;
              currentPlayer = existing;
              sendJson(ws, { type: 'joined', roomCode: code, playerId: existing.id, token: existing.token });
              broadcastPokerRoom(room);
              break;
            }
          }
          if (room.game) { sendJson(ws, { type: 'error', message: 'Esta mesa ya comenzó.' }); break; }
          if (room.players.length >= 6) { sendJson(ws, { type: 'error', message: 'La mesa está llena (máx. 6).' }); break; }
          const player = {
            id: generateId(8),
            token: generateId(16),
            name: wallet.cleanWalletName(msg.name),
            color: POKER_COLORS[room.players.length % POKER_COLORS.length],
            isBot: false,
            ws
          };
          room.players.push(player);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', roomCode: code, playerId: player.id, token: player.token });
          broadcastPokerRoom(room);
          break;
        }
        case 'set_bot_level': {
          if (!currentRoom || !currentPlayer || currentRoom.hostId !== currentPlayer.id || currentRoom.game) break;
          if (['easy', 'medium', 'hard'].includes(msg.level)) {
            currentRoom.botLevel = msg.level;
            broadcastPokerRoom(currentRoom);
          }
          break;
        }
        case 'set_stake': {
          if (!currentRoom || !currentPlayer || currentRoom.hostId !== currentPlayer.id || currentRoom.game) break;
          currentRoom.stakeBuyIn = resolveStakeTier(msg.stakeBuyIn).buyIn;
          broadcastPokerRoom(currentRoom);
          break;
        }
        case 'set_client_seed': {
          if (!currentRoom || !currentPlayer) break;
          const clean = String(msg.seed || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
          if (!clean) break;
          currentRoom.clientSeed = clean;
          if (currentRoom.game) currentRoom.game.setClientSeed(clean);
          broadcastPokerRoom(currentRoom);
          break;
        }
        case 'add_bot': {
          if (!currentRoom || !currentPlayer || currentRoom.hostId !== currentPlayer.id || currentRoom.game) break;
          if (currentRoom.players.length >= 6) break;
          const botNames = ['🤖 Satoshi', '🤖 Vitalik', '🤖 Ada', '🤖 Nakamoto', '🤖 Cipher'];
          const used = new Set(currentRoom.players.map((p) => p.name));
          const botName = botNames.find((n) => !used.has(n)) || `🤖 Bot ${currentRoom.players.length}`;
          currentRoom.players.push({
            id: generateId(8),
            token: generateId(16),
            name: botName,
            color: POKER_COLORS[currentRoom.players.length % POKER_COLORS.length],
            isBot: true,
            ws: null
          });
          broadcastPokerRoom(currentRoom);
          break;
        }
        case 'remove_bot': {
          if (!currentRoom || !currentPlayer || currentRoom.hostId !== currentPlayer.id || currentRoom.game) break;
          const idx = currentRoom.players.findIndex((p) => p.isBot && (!msg.botId || p.id === msg.botId));
          if (idx >= 0) {
            currentRoom.players.splice(idx, 1);
            broadcastPokerRoom(currentRoom);
          }
          break;
        }
        case 'start_game': {
          if (!currentRoom || !currentPlayer || currentRoom.hostId !== currentPlayer.id) break;
          if (currentRoom.players.length < 2) {
            sendJson(ws, { type: 'error', message: 'Agrega al menos 1 Bot IA o espera otro jugador.' });
            break;
          }
          currentRoom.game = new PokerGame(currentRoom.players, {
            botLevel: currentRoom.botLevel,
            stakeBuyIn: currentRoom.stakeBuyIn,
            clientSeed: currentRoom.clientSeed
          });
          broadcastPokerRoom(currentRoom);
          schedulePokerBotTurn(currentRoom);
          break;
        }
        case 'poker_action': {
          if (!currentRoom || !currentPlayer || !currentRoom.game) break;
          const res = currentRoom.game.applyAction(currentPlayer.id, msg.action, msg.raiseTo);
          if (!res.ok) {
            sendJson(ws, { type: 'error', message: res.error });
            break;
          }
          broadcastPokerRoom(currentRoom);
          schedulePokerBotTurn(currentRoom);
          break;
        }
        case 'next_hand': {
          if (!currentRoom || !currentPlayer || !currentRoom.game) break;
          if (currentRoom.game.stage !== 'showdown') break;
          currentRoom.game.startNewHand();
          broadcastPokerRoom(currentRoom);
          schedulePokerBotTurn(currentRoom);
          break;
        }
        case 'rebuy': {
          if (!currentRoom || !currentPlayer || !currentRoom.game) break;
          const res = currentRoom.game.rebuyPlayer(currentPlayer.id);
          if (!res.ok) sendJson(ws, { type: 'error', message: res.error });
          else broadcastPokerRoom(currentRoom);
          break;
        }
        case 'chat': {
          if (!currentRoom || !currentPlayer) break;
          const text = String(msg.text || '').trim().slice(0, 180);
          if (!text) break;
          currentRoom.chat.push({
            id: generateId(6),
            name: currentPlayer.name,
            color: currentPlayer.color,
            text,
            ts: Date.now()
          });
          if (currentRoom.chat.length > 60) currentRoom.chat.shift();
          broadcastPokerRoom(currentRoom);
          break;
        }
        case 'leave_room': {
          if (!currentRoom || !currentPlayer) { sendJson(ws, { type: 'left_room' }); break; }
          const room = currentRoom;
          const leaving = currentPlayer;
          currentRoom = null;
          currentPlayer = null;
          leaving.ws = null;
          room.players = room.players.filter((p) => p.id !== leaving.id);
          const humansLeft = room.players.filter((p) => !p.isBot);
          if (humansLeft.length === 0) {
            if (room.botTimer) clearTimeout(room.botTimer);
            pokerRooms.delete(room.code);
          } else {
            if (room.hostId === leaving.id) room.hostId = humansLeft[0].id;
            broadcastPokerRoom(room);
          }
          sendJson(ws, { type: 'left_room' });
          break;
        }
        default: break;
      }
    } catch (err) {
      sendJson(ws, { type: 'error', message: err.message || 'Error en Póker Chain.' });
    }
  });

  ws.on('close', () => {
    if (currentRoom && currentPlayer) {
      if (currentPlayer.ws === ws) currentPlayer.ws = null;
      broadcastPokerRoom(currentRoom);
    }
  });
}

// --- Ludo Clásico (/ws-ludo) ---

const LUDO_BOT_NAMES = ['Bot Rojo', 'Bot Verde', 'Bot Dorado', 'Bot Azul'];

function broadcastLudoRoom(room, skipBot = false) {
  maybeRecordWin(room, 'ludo');
  const lobbyPlayers = room.players.map((p, idx) => ({
    id: p.id,
    name: p.name,
    isBot: p.isBot,
    connected: p.isBot ? true : Boolean(p.ws && p.ws.readyState === 1),
    isHost: p.id === room.hostId,
    color: LUDO_COLORS[idx % LUDO_COLORS.length]
  }));

  for (const p of room.players) {
    if (p.isBot || !p.ws || p.ws.readyState !== 1) continue;
    sendJson(p.ws, {
      type: 'state',
      room: {
        code: room.code,
        hostId: room.hostId,
        started: Boolean(room.game),
        botLevel: room.botLevel || 'medium',
        players: lobbyPlayers,
        chat: room.chat.slice(-40)
      },
      youId: p.id,
      game: room.game ? room.game.getStateFor(p.id) : null
    });
  }

  if (!skipBot) scheduleLudoBot(room);
}

function scheduleLudoBot(room) {
  if (room.botTimer) { clearTimeout(room.botTimer); room.botTimer = null; }
  const g = room.game;
  if (!g || g.phase !== 'playing' || !g.currentPlayer || !g.currentPlayer.isBot) return;
  const delay = g.step === 'roll' ? 750 : 650;
  room.botTimer = setTimeout(() => {
    room.botTimer = null;
    try {
      g.playBotStep();
      broadcastLudoRoom(room);
    } catch (_e) {
      broadcastLudoRoom(room, true);
    }
  }, delay);
}

function attachLudoSocket(ws) {
  let currentRoom = null;
  let currentPlayer = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch (_e) { return; }
    try {
      switch (msg.type) {
        case 'create_room': {
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador 1';
          const code = generateSimpleCode(ludoRooms);
          const player = { id: generateId('lp'), token: generateId('lt'), name, isBot: false, ws };
          const room = { code, hostId: player.id, botLevel: 'medium', players: [player], game: null, chat: [], botTimer: null, createdAt: Date.now() };
          ludoRooms.set(code, room);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastLudoRoom(room);
          break;
        }
        case 'join_room': {
          const code = String(msg.code || '').trim().toUpperCase();
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador';
          const token = msg.token || null;
          const room = ludoRooms.get(code);
          if (!room) throw new Error(`No existe la sala "${code}".`);
          if (token) {
            const existing = room.players.find((p) => p.token === token);
            if (existing) {
              existing.isBot = false;
              existing.name = String(existing.name || '').replace(/\s*\(Bot\)$/i, '');
              if (room.game) {
                const gp = room.game.players.find((p) => p.id === existing.id);
                if (gp) { gp.isBot = false; gp.name = existing.name; }
              }
              existing.ws = ws;
              currentRoom = room;
              currentPlayer = existing;
              sendJson(ws, { type: 'joined', code, playerId: existing.id, token: existing.token });
              broadcastLudoRoom(room);
              return;
            }
          }
          if (room.game) throw new Error('La partida ya comenzó.');
          if (room.players.length >= 4) throw new Error('Sala llena (máx. 4 jugadores).');
          const player = { id: generateId('lp'), token: generateId('lt'), name, isBot: false, ws };
          room.players.push(player);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastLudoRoom(room);
          break;
        }
        case 'add_bot': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede añadir bots.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          if (currentRoom.players.length >= 4) throw new Error('Máximo 4 jugadores.');
          const botName = LUDO_BOT_NAMES[currentRoom.players.length % LUDO_BOT_NAMES.length];
          currentRoom.players.push({ id: generateId('lb'), token: null, name: botName, isBot: true, ws: null });
          broadcastLudoRoom(currentRoom);
          break;
        }
        case 'remove_bot': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede quitar bots.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          const idx = currentRoom.players.findIndex((p) => p.id === msg.botId && p.isBot);
          if (idx >= 0) currentRoom.players.splice(idx, 1);
          broadcastLudoRoom(currentRoom);
          break;
        }
        case 'set_bot_level': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede cambiar la dificultad.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          currentRoom.botLevel = ['easy', 'medium', 'hard'].includes(msg.botLevel) ? msg.botLevel : 'medium';
          broadcastLudoRoom(currentRoom, true);
          break;
        }
        case 'start_game':
        case 'restart_game': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede iniciar.');
          if (currentRoom.players.length < 2) throw new Error('Se necesitan al menos 2 jugadores (añade un Bot IA).');
          if (['easy', 'medium', 'hard'].includes(msg.botLevel)) currentRoom.botLevel = msg.botLevel;
          const payload = currentRoom.players.map((p) => ({ id: p.id, name: p.name, isBot: p.isBot }));
          currentRoom.game = new LudoGame(payload, { botLevel: currentRoom.botLevel || 'medium' });
          broadcastLudoRoom(currentRoom);
          break;
        }
        case 'roll_dice': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.rollDice(currentPlayer.id);
          broadcastLudoRoom(currentRoom);
          break;
        }
        case 'move_token': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.moveToken(currentPlayer.id, msg.tokenIdx);
          broadcastLudoRoom(currentRoom);
          break;
        }
        case 'chat': {
          if (!currentRoom || !currentPlayer) return;
          const text = String(msg.text || '').trim().slice(0, 200);
          if (!text) return;
          const idx = currentRoom.players.findIndex((p) => p.id === currentPlayer.id);
          currentRoom.chat.push({
            id: generateId('cm'),
            sender: currentPlayer.name,
            color: LUDO_COLORS[Math.max(0, idx) % LUDO_COLORS.length],
            text,
            at: Date.now()
          });
          if (currentRoom.chat.length > 60) currentRoom.chat.shift();
          broadcastLudoRoom(currentRoom, true);
          break;
        }
        case 'leave_room': {
          if (!currentRoom || !currentPlayer) return;
          const room = currentRoom;
          const leaving = currentPlayer;
          currentRoom = null;
          currentPlayer = null;
          if (!room.game) {
            room.players = room.players.filter((p) => p.id !== leaving.id);
          } else {
            leaving.isBot = true;
            leaving.ws = null;
            leaving.name = `${leaving.name} (Bot)`;
            const gp = room.game.players.find((p) => p.id === leaving.id);
            if (gp) { gp.isBot = true; gp.name = leaving.name; }
          }
          const humansLeft = room.players.filter((p) => !p.isBot);
          if (humansLeft.length === 0) {
            if (room.botTimer) { clearTimeout(room.botTimer); room.botTimer = null; }
            ludoRooms.delete(room.code);
          } else {
            if (room.hostId === leaving.id) room.hostId = humansLeft[0].id;
            broadcastLudoRoom(room);
          }
          sendJson(ws, { type: 'left_room' });
          break;
        }
        default: break;
      }
    } catch (err) {
      sendJson(ws, { type: 'error', message: err.message || 'Error en Ludo Clásico.' });
    }
  });

  ws.on('close', () => {
    if (currentRoom && currentPlayer) {
      if (currentPlayer.ws === ws) currentPlayer.ws = null;
      broadcastLudoRoom(currentRoom, true);
    }
  });
}

// --- Bingo Royale (/ws-bingo) ---

const BINGO_BOT_NAMES = ['Bot Fortuna', 'Bot Suerte', 'Bot Relámpago', 'Bot Dorado', 'Bot Cartón'];

function broadcastBingoRoom(room) {
  maybeRecordWin(room, 'bingo');
  const lobbyPlayers = room.players.map((p, idx) => ({
    id: p.id,
    name: p.name,
    isBot: p.isBot,
    connected: p.isBot ? true : Boolean(p.ws && p.ws.readyState === 1),
    isHost: p.id === room.hostId,
    color: BINGO_COLORS[idx % BINGO_COLORS.length]
  }));

  for (const p of room.players) {
    if (p.isBot || !p.ws || p.ws.readyState !== 1) continue;
    sendJson(p.ws, {
      type: 'state',
      room: {
        code: room.code,
        hostId: room.hostId,
        started: Boolean(room.game),
        mode: room.mode || 'linea',
        speed: room.speed || 'normal',
        botLevel: room.botLevel || 'medium',
        players: lobbyPlayers,
        chat: room.chat.slice(-40)
      },
      youId: p.id,
      game: room.game ? room.game.getStateFor(p.id) : null
    });
  }
}

function scheduleBingoDraw(room) {
  if (room.roundTimer) { clearTimeout(room.roundTimer); room.roundTimer = null; }
  const g = room.game;
  if (!g || g.phase !== 'playing') return;
  const anyHumanConnected = room.players.some((p) => !p.isBot && p.ws && p.ws.readyState === 1);
  if (!anyHumanConnected) return;

  const delay = g.calledBalls.length === 0 ? 1100 : g.getDrawIntervalMs();
  room.roundTimer = setTimeout(() => {
    room.roundTimer = null;
    if (!room.game || room.game.phase !== 'playing') return;
    room.game.drawNextBall();
    broadcastBingoRoom(room);
    if (room.game && room.game.phase === 'playing') {
      scheduleBingoDraw(room);
    }
  }, delay);
}

function attachBingoSocket(ws) {
  let currentRoom = null;
  let currentPlayer = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch (_e) { return; }
    try {
      switch (msg.type) {
        case 'create_room': {
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador 1';
          const code = generateSimpleCode(bingoRooms);
          const player = { id: generateId('bp'), token: generateId('bt'), name, isBot: false, ws };
          const room = {
            code,
            hostId: player.id,
            mode: 'linea',
            speed: 'normal',
            botLevel: 'medium',
            players: [player],
            game: null,
            chat: [],
            roundTimer: null,
            createdAt: Date.now()
          };
          bingoRooms.set(code, room);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastBingoRoom(room);
          break;
        }
        case 'join_room': {
          const code = String(msg.code || '').trim().toUpperCase();
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador';
          const token = msg.token || null;
          const room = bingoRooms.get(code);
          if (!room) throw new Error(`No existe la sala "${code}".`);
          if (token) {
            const existing = room.players.find((p) => p.token === token);
            if (existing) {
              existing.isBot = false;
              existing.name = String(existing.name || '').replace(/\s*\(Bot\)$/i, '');
              if (room.game) {
                const gp = room.game.players.find((p) => p.id === existing.id);
                if (gp) { gp.isBot = false; gp.name = existing.name; }
              }
              existing.ws = ws;
              currentRoom = room;
              currentPlayer = existing;
              sendJson(ws, { type: 'joined', code, playerId: existing.id, token: existing.token });
              broadcastBingoRoom(room);
              if (room.game && room.game.phase === 'playing' && !room.roundTimer) {
                scheduleBingoDraw(room);
              }
              return;
            }
          }
          if (room.game) throw new Error('La partida ya comenzó.');
          if (room.players.length >= 6) throw new Error('Sala llena (máx. 6 jugadores).');
          const player = { id: generateId('bp'), token: generateId('bt'), name, isBot: false, ws };
          room.players.push(player);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastBingoRoom(room);
          break;
        }
        case 'add_bot': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede añadir bots.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          if (currentRoom.players.length >= 6) throw new Error('Máximo 6 jugadores.');
          const botName = BINGO_BOT_NAMES[(currentRoom.players.length - 1) % BINGO_BOT_NAMES.length];
          currentRoom.players.push({ id: generateId('bb'), token: null, name: botName, isBot: true, ws: null });
          broadcastBingoRoom(currentRoom);
          break;
        }
        case 'remove_bot': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede quitar bots.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          const idx = currentRoom.players.findIndex((p) => p.id === msg.botId && p.isBot);
          if (idx >= 0) currentRoom.players.splice(idx, 1);
          broadcastBingoRoom(currentRoom);
          break;
        }
        case 'set_options': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede cambiar opciones.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          if (['linea', 'cuatro_esquinas', 'carton_lleno'].includes(msg.mode)) currentRoom.mode = msg.mode;
          if (['normal', 'turbo'].includes(msg.speed)) currentRoom.speed = msg.speed;
          if (['easy', 'medium', 'hard'].includes(msg.botLevel)) currentRoom.botLevel = msg.botLevel;
          broadcastBingoRoom(currentRoom);
          break;
        }
        case 'start_game':
        case 'restart_game': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede iniciar.');
          if (currentRoom.roundTimer) { clearTimeout(currentRoom.roundTimer); currentRoom.roundTimer = null; }
          if (['linea', 'cuatro_esquinas', 'carton_lleno'].includes(msg.mode)) currentRoom.mode = msg.mode;
          if (['normal', 'turbo'].includes(msg.speed)) currentRoom.speed = msg.speed;
          if (['easy', 'medium', 'hard'].includes(msg.botLevel)) currentRoom.botLevel = msg.botLevel;
          // Ensure at least 1 bot if solo so there's exciting competition
          if (currentRoom.players.length === 1) {
            currentRoom.players.push({ id: generateId('bb'), token: null, name: BINGO_BOT_NAMES[0], isBot: true, ws: null });
          }
          const payload = currentRoom.players.map((p, i) => ({
            id: p.id, name: p.name, isBot: p.isBot, color: BINGO_COLORS[i % BINGO_COLORS.length]
          }));
          currentRoom.game = new BingoGame(payload, {
            mode: currentRoom.mode,
            speed: currentRoom.speed,
            botLevel: currentRoom.botLevel
          });
          broadcastBingoRoom(currentRoom);
          scheduleBingoDraw(currentRoom);
          break;
        }
        case 'toggle_mark': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.toggleMark(currentPlayer.id, msg.row, msg.col);
          broadcastBingoRoom(currentRoom);
          break;
        }
        case 'set_auto_mark': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) return;
          currentRoom.game.setAutoMark(currentPlayer.id, Boolean(msg.enabled));
          broadcastBingoRoom(currentRoom);
          break;
        }
        case 'claim_bingo': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.claimBingo(currentPlayer.id);
          if (currentRoom.roundTimer) { clearTimeout(currentRoom.roundTimer); currentRoom.roundTimer = null; }
          broadcastBingoRoom(currentRoom);
          break;
        }
        case 'chat': {
          if (!currentRoom || !currentPlayer) return;
          const text = String(msg.text || '').trim().slice(0, 200);
          if (!text) return;
          const idx = currentRoom.players.findIndex((p) => p.id === currentPlayer.id);
          currentRoom.chat.push({
            id: generateId('cm'),
            sender: currentPlayer.name,
            color: BINGO_COLORS[Math.max(0, idx) % BINGO_COLORS.length],
            text,
            at: Date.now()
          });
          if (currentRoom.chat.length > 60) currentRoom.chat.shift();
          broadcastBingoRoom(currentRoom);
          break;
        }
        case 'leave_room': {
          if (!currentRoom || !currentPlayer) return;
          const room = currentRoom;
          const leaving = currentPlayer;
          currentRoom = null;
          currentPlayer = null;
          if (!room.game) {
            room.players = room.players.filter((p) => p.id !== leaving.id);
          } else {
            leaving.isBot = true;
            leaving.ws = null;
            leaving.name = `${leaving.name} (Bot)`;
            const gp = room.game.players.find((p) => p.id === leaving.id);
            if (gp) { gp.isBot = true; gp.name = leaving.name; }
          }
          const humansLeft = room.players.filter((p) => !p.isBot);
          if (humansLeft.length === 0) {
            if (room.roundTimer) { clearTimeout(room.roundTimer); room.roundTimer = null; }
            bingoRooms.delete(room.code);
          } else {
            if (room.hostId === leaving.id) room.hostId = humansLeft[0].id;
            broadcastBingoRoom(room);
          }
          sendJson(ws, { type: 'left_room' });
          break;
        }
        default: break;
      }
    } catch (err) {
      sendJson(ws, { type: 'error', message: err.message || 'Error en Bingo Royale.' });
    }
  });

  ws.on('close', () => {
    if (currentRoom && currentPlayer) {
      if (currentPlayer.ws === ws) currentPlayer.ws = null;
      broadcastBingoRoom(currentRoom);
    }
  });
}

// --- Bomba de Palabras (/ws-bomba) ---

const BOMBA_BOT_NAMES = ['Bot Chispas', 'Bot Dinamita', 'Bot Mecha', 'Bot Turbo', 'Bot Verbal'];

function broadcastBombaRoom(room, skipTimers = false) {
  maybeRecordWin(room, 'bomba');
  const lobbyPlayers = room.players.map((p, idx) => ({
    id: p.id,
    name: p.name,
    isBot: p.isBot,
    connected: p.isBot ? true : Boolean(p.ws && p.ws.readyState === 1),
    isHost: p.id === room.hostId,
    color: BOMBA_COLORS[idx % BOMBA_COLORS.length]
  }));

  for (const p of room.players) {
    if (p.isBot || !p.ws || p.ws.readyState !== 1) continue;
    sendJson(p.ws, {
      type: 'state',
      room: {
        code: room.code,
        hostId: room.hostId,
        started: Boolean(room.game),
        lang: room.lang || 'es',
        speed: room.speed || 'normal',
        botLevel: room.botLevel || 'medium',
        players: lobbyPlayers,
        chat: room.chat.slice(-40)
      },
      youId: p.id,
      game: room.game ? room.game.getStateFor(p.id) : null
    });
  }

  if (!skipTimers) scheduleBombaTimers(room);
}

function scheduleBombaTimers(room) {
  if (room.roundTimer) { clearTimeout(room.roundTimer); room.roundTimer = null; }
  if (room.botTimer) { clearTimeout(room.botTimer); room.botTimer = null; }

  const g = room.game;
  if (!g || g.phase !== 'playing') return;
  const anyHumanConnected = room.players.some((p) => !p.isBot && p.ws && p.ws.readyState === 1);
  if (!anyHumanConnected) return;

  const rem = Math.max(250, g.turnDeadlineAt - Date.now());
  room.roundTimer = setTimeout(() => {
    room.roundTimer = null;
    if (!room.game || room.game.phase !== 'playing') return;
    room.game.explodeCurrentPlayer();
    broadcastBombaRoom(room);
  }, rem);

  if (g.currentPlayer && g.currentPlayer.isBot) {
    const thinkMs = g.botLevel === 'hard'
      ? 1200 + Math.floor(Math.random() * 1100)
      : g.botLevel === 'medium'
        ? 1900 + Math.floor(Math.random() * 1600)
        : 2600 + Math.floor(Math.random() * 2000);
    const delay = Math.min(Math.max(700, thinkMs), Math.max(700, rem - 400));
    room.botTimer = setTimeout(() => {
      room.botTimer = null;
      if (!room.game || room.game.phase !== 'playing' || !room.game.currentPlayer || !room.game.currentPlayer.isBot) return;
      try {
        room.game.playBotTurn();
        broadcastBombaRoom(room);
      } catch (_e) {
        broadcastBombaRoom(room, true);
      }
    }, delay);
  }
}

function attachBombaSocket(ws) {
  let currentRoom = null;
  let currentPlayer = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch (_e) { return; }
    try {
      switch (msg.type) {
        case 'create_room': {
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador 1';
          const code = generateSimpleCode(bombaRooms);
          const player = { id: generateId('wbp'), token: generateId('wbt'), name, isBot: false, ws };
          const room = {
            code,
            hostId: player.id,
            lang: 'es',
            speed: 'normal',
            botLevel: 'medium',
            players: [player],
            game: null,
            chat: [],
            roundTimer: null,
            botTimer: null,
            createdAt: Date.now()
          };
          bombaRooms.set(code, room);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastBombaRoom(room, true);
          break;
        }
        case 'join_room': {
          const code = String(msg.code || '').trim().toUpperCase();
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador';
          const token = msg.token || null;
          const room = bombaRooms.get(code);
          if (!room) throw new Error(`No existe la sala "${code}".`);
          if (token) {
            const existing = room.players.find((p) => p.token === token);
            if (existing) {
              existing.isBot = false;
              existing.name = String(existing.name || '').replace(/\s*\(Bot\)$/i, '');
              if (room.game) {
                const gp = room.game.players.find((p) => p.id === existing.id);
                if (gp) { gp.isBot = false; gp.name = existing.name; }
              }
              existing.ws = ws;
              currentRoom = room;
              currentPlayer = existing;
              sendJson(ws, { type: 'joined', code, playerId: existing.id, token: existing.token });
              broadcastBombaRoom(room);
              return;
            }
          }
          if (room.game) throw new Error('La partida ya comenzó.');
          if (room.players.length >= 6) throw new Error('Sala llena (máx. 6 jugadores).');
          const player = { id: generateId('wbp'), token: generateId('wbt'), name, isBot: false, ws };
          room.players.push(player);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastBombaRoom(room, true);
          break;
        }
        case 'add_bot': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede añadir bots.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          if (currentRoom.players.length >= 6) throw new Error('Máximo 6 jugadores.');
          const botName = BOMBA_BOT_NAMES[(currentRoom.players.length - 1) % BOMBA_BOT_NAMES.length];
          currentRoom.players.push({ id: generateId('wbb'), token: null, name: botName, isBot: true, ws: null });
          broadcastBombaRoom(currentRoom, true);
          break;
        }
        case 'remove_bot': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede quitar bots.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          const idx = currentRoom.players.findIndex((p) => p.id === msg.botId && p.isBot);
          if (idx >= 0) currentRoom.players.splice(idx, 1);
          broadcastBombaRoom(currentRoom, true);
          break;
        }
        case 'set_options': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede cambiar opciones.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          if (['es', 'en'].includes(msg.lang)) currentRoom.lang = msg.lang;
          if (['normal', 'turbo'].includes(msg.speed)) currentRoom.speed = msg.speed;
          if (['easy', 'medium', 'hard'].includes(msg.botLevel)) currentRoom.botLevel = msg.botLevel;
          broadcastBombaRoom(currentRoom, true);
          break;
        }
        case 'start_game':
        case 'restart_game': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede iniciar.');
          if (currentRoom.roundTimer) { clearTimeout(currentRoom.roundTimer); currentRoom.roundTimer = null; }
          if (currentRoom.botTimer) { clearTimeout(currentRoom.botTimer); currentRoom.botTimer = null; }
          if (['es', 'en'].includes(msg.lang)) currentRoom.lang = msg.lang;
          if (['normal', 'turbo'].includes(msg.speed)) currentRoom.speed = msg.speed;
          if (['easy', 'medium', 'hard'].includes(msg.botLevel)) currentRoom.botLevel = msg.botLevel;
          if (currentRoom.players.length === 1) {
            currentRoom.players.push({ id: generateId('wbb'), token: null, name: BOMBA_BOT_NAMES[0], isBot: true, ws: null });
          }
          const payload = currentRoom.players.map((p, i) => ({
            id: p.id, name: p.name, isBot: p.isBot, color: BOMBA_COLORS[i % BOMBA_COLORS.length]
          }));
          currentRoom.game = new BombaGame(payload, {
            lang: currentRoom.lang,
            speed: currentRoom.speed,
            botLevel: currentRoom.botLevel
          });
          broadcastBombaRoom(currentRoom);
          break;
        }
        case 'submit_word': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) throw new Error('No hay partida activa.');
          currentRoom.game.submitWord(currentPlayer.id, msg.word);
          broadcastBombaRoom(currentRoom);
          break;
        }
        case 'chat': {
          if (!currentRoom || !currentPlayer) return;
          const text = String(msg.text || '').trim().slice(0, 200);
          if (!text) return;
          const idx = currentRoom.players.findIndex((p) => p.id === currentPlayer.id);
          currentRoom.chat.push({
            id: generateId('cm'),
            sender: currentPlayer.name,
            color: BOMBA_COLORS[Math.max(0, idx) % BOMBA_COLORS.length],
            text,
            at: Date.now()
          });
          if (currentRoom.chat.length > 60) currentRoom.chat.shift();
          broadcastBombaRoom(currentRoom, true);
          break;
        }
        case 'leave_room': {
          if (!currentRoom || !currentPlayer) return;
          const room = currentRoom;
          const leaving = currentPlayer;
          currentRoom = null;
          currentPlayer = null;
          if (!room.game) {
            room.players = room.players.filter((p) => p.id !== leaving.id);
          } else {
            leaving.isBot = true;
            leaving.ws = null;
            leaving.name = `${leaving.name} (Bot)`;
            const gp = room.game.players.find((p) => p.id === leaving.id);
            if (gp) { gp.isBot = true; gp.name = leaving.name; }
          }
          const humansLeft = room.players.filter((p) => !p.isBot);
          if (humansLeft.length === 0) {
            if (room.roundTimer) { clearTimeout(room.roundTimer); room.roundTimer = null; }
            if (room.botTimer) { clearTimeout(room.botTimer); room.botTimer = null; }
            bombaRooms.delete(room.code);
          } else {
            if (room.hostId === leaving.id) room.hostId = humansLeft[0].id;
            broadcastBombaRoom(room);
          }
          sendJson(ws, { type: 'left_room' });
          break;
        }
        default: break;
      }
    } catch (err) {
      sendJson(ws, { type: 'error', message: err.message || 'Error en Bomba de Palabras.' });
    }
  });

  ws.on('close', () => {
    if (currentRoom && currentPlayer) {
      if (currentPlayer.ws === ws) currentPlayer.ws = null;
      broadcastBombaRoom(currentRoom, true);
    }
  });
}

// Unified abandoned-room reaper across all 17 games (checks every 60s)
const EMPTY_ROOM_TTL_MS = 5 * 60 * 1000;          // 5 min with 0 connected humans
const FINISHED_EMPTY_TTL_MS = 2 * 60 * 1000;      // 2 min if game already finished and empty
const ALL_ROOM_MAPS = [
  rooms, scrabbleRooms, cartasRooms, filtroRooms, broteRooms,
  flotaRooms, cuatroRooms, ajedrezRooms, goRooms, dibujaRooms,
  golfRooms, sudokuRooms, viboraRooms, pokerRooms, ludoRooms, bingoRooms, bombaRooms
];

const roomReaper = setInterval(() => {
  const now = Date.now();
  for (const mapRef of ALL_ROOM_MAPS) {
    for (const [code, room] of mapRef.entries()) {
      const anyConnected = Array.isArray(room.players) &&
        room.players.some((p) => !p.isBot && p.ws && p.ws.readyState === 1);
      if (anyConnected) {
        room.emptySince = null;
        continue;
      }
      if (!room.emptySince) {
        room.emptySince = now;
        continue;
      }
      const isFinished = Boolean(room.game && room.game.phase === 'finished');
      const ttl = isFinished ? FINISHED_EMPTY_TTL_MS : EMPTY_ROOM_TTL_MS;
      if (now - room.emptySince >= ttl) {
        if (room.botTimer) { clearTimeout(room.botTimer); room.botTimer = null; }
        if (room.roundTimer) { clearTimeout(room.roundTimer); room.roundTimer = null; }
        mapRef.delete(code);
      }
    }
  }
}, 60 * 1000);
roomReaper.unref();

const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

server.listen(PORT, HOST, () => {
  console.log(`DigiGames escuchando en http://localhost:${PORT}`);
  if (process.env.K_SERVICE) {
    roomPersister = require('./room-persist').createPersister({
      rooms, CatanGame, onRestored: (room) => { if (room.game) scheduleBotTurn(room); }
    });
    roomPersister.restore().then((n) => console.log(`[persist] salas restauradas: ${n}`)).catch(() => {});
  }
});

let shuttingDown = false;
async function gracefulShutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  try {
    await Promise.race([
      Promise.all([leaderboard.flushNow(), roomPersister ? roomPersister.flushNow() : null]),
      new Promise((resolve) => setTimeout(resolve, 4000))
    ]);
  } catch (_e) {}
  try {
    for (const client of wss.clients) {
      try { client.close(1001, 'server_shutdown'); } catch (_e) {}
    }
    server.close(() => process.exit(0));
  } catch (_e) {
    process.exit(0);
  }
  setTimeout(() => process.exit(0), 2000).unref();
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
