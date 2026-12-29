const crypto = require('crypto');

const MAX_CHIPS = 100000000;
const INITIAL_CHIPS = 1000;
const REFILL_AMOUNT = 500;
const REFILL_THRESHOLD = 10;

// Deterministic fallback secret so signed wallets survive Cloud Run restarts & deploys
// even when WALLET_SECRET env var is not explicitly configured.
const SIGNING_KEY = crypto
  .createHash('sha256')
  .update(process.env.WALLET_SECRET || 'digigames-starlit-axis-m8spf-wallet-v1-hmac')
  .digest();

const TOKEN_PREFIX = 'DG1';

function cleanWalletName(raw) {
  const s = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 22);
  return s || 'Jugador';
}

function clampChips(val) {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(MAX_CHIPS, n);
}

function signPayloadB64(payloadB64) {
  return crypto
    .createHmac('sha256', SIGNING_KEY)
    .update(payloadB64)
    .digest()
    .subarray(0, 16) // 128-bit MAC: unforgeable & compact for copy/paste transfer codes
    .toString('base64url');
}

function issueToken(name, chips) {
  const payload = {
    v: 1,
    n: cleanWalletName(name),
    c: clampChips(chips),
    ts: Math.floor(Date.now() / 1000)
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signPayloadB64(payloadB64);
  return `${TOKEN_PREFIX}.${payloadB64}.${sig}`;
}

function verifyToken(token) {
  if (typeof token !== 'string') return null;
  const trimmed = token.trim();
  const parts = trimmed.split('.');
  if (parts.length !== 3 || parts[0] !== TOKEN_PREFIX) return null;
  const [, payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64 || payloadB64.length > 512 || sigB64.length > 64) return null;

  const expectedSig = signPayloadB64(payloadB64);
  const a = Buffer.from(sigB64, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!parsed || parsed.v !== 1) return null;
    if (typeof parsed.c !== 'number' || !Number.isInteger(parsed.c) || parsed.c < 0 || parsed.c > MAX_CHIPS) {
      return null;
    }
    return {
      name: cleanWalletName(parsed.n),
      chips: parsed.c,
      ts: Number(parsed.ts) || 0
    };
  } catch {
    return null;
  }
}

// ===== Caballos (Server-authoritative race outcome) =====
function resolveCaballosRace({ wallet, stake, horseIdx, oddsList }) {
  const bet = Math.floor(Number(stake));
  if (!Number.isFinite(bet) || bet < 1 || bet > wallet.chips) {
    return { ok: false, error: 'Apuesta inválida o fichas insuficientes.' };
  }
  const idx = Math.floor(Number(horseIdx));
  if (!Number.isFinite(idx) || idx < 0 || idx > 5) {
    return { ok: false, error: 'Caballo inválido.' };
  }

  // Validate 6 odds values (clamped to fair range 1.9..12.0)
  const cleanOdds = [];
  for (let i = 0; i < 6; i++) {
    const raw = Array.isArray(oddsList) ? Number(oddsList[i]) : 5.0;
    const o = Number.isFinite(raw) ? Math.max(1.9, Math.min(12.0, Math.round(raw * 10) / 10)) : 5.0;
    cleanOdds.push(o);
  }

  // Convert odds to normalized win weights (inverse of odds -> ~94% fair RTP)
  const weights = cleanOdds.map((o) => 1 / o);
  const totalW = weights.reduce((a, b) => a + b, 0);
  let r = (crypto.randomBytes(4).readUInt32BE(0) / 0x100000000) * totalW;
  let winnerIdx = 5;
  for (let i = 0; i < 6; i++) {
    r -= weights[i];
    if (r <= 0) {
      winnerIdx = i;
      break;
    }
  }

  const won = winnerIdx === idx;
  const payout = won ? Math.floor(bet * cleanOdds[idx]) : 0;
  const newChips = clampChips(wallet.chips - bet + payout);
  const newToken = issueToken(wallet.name, newChips);

  return {
    ok: true,
    winnerIdx,
    won,
    stake: bet,
    odds: cleanOdds[idx],
    payout,
    chips: newChips,
    token: newToken
  };
}

// ===== Vuelo X (Server-authoritative crash point & cashout) =====
const VUELO_GROWTH_K = 0.15; // mult(t) = exp(0.15 * elapsedSec)
const MAX_VUELO_ROUNDS = 500;
const VUELO_TTL_MS = 180000;
const vueloRounds = new Map();

function pruneVueloRounds() {
  const now = Date.now();
  for (const [id, round] of vueloRounds.entries()) {
    if (now - round.startMs > VUELO_TTL_MS) {
      vueloRounds.delete(id);
    }
  }
  if (vueloRounds.size > MAX_VUELO_ROUNDS) {
    const overflow = vueloRounds.size - MAX_VUELO_ROUNDS;
    let removed = 0;
    for (const id of vueloRounds.keys()) {
      vueloRounds.delete(id);
      if (++removed >= overflow) break;
    }
  }
}

function sampleVueloCrashPoint() {
  const r = crypto.randomBytes(4).readUInt32BE(0) / 0x100000000;
  if (r < 0.03) return 1.00;
  const raw = 0.97 / (1 - r);
  return Math.min(50, Math.max(1.01, Math.floor(raw * 100) / 100));
}

function startVueloRound({ wallet, stake }) {
  pruneVueloRounds();
  const bet = Math.floor(Number(stake));
  if (!Number.isFinite(bet) || bet < 1 || bet > wallet.chips) {
    return { ok: false, error: 'Apuesta inválida o fichas insuficientes.' };
  }

  const chipsAfterBet = clampChips(wallet.chips - bet);
  const crashAt = sampleVueloCrashPoint();
  const crashDurationMs = Math.max(120, Math.round((Math.log(crashAt) / VUELO_GROWTH_K) * 1000));
  const roundId = crypto.randomBytes(12).toString('base64url');
  const startMs = Date.now();

  vueloRounds.set(roundId, {
    roundId,
    name: wallet.name,
    stake: bet,
    chipsAfterBet,
    crashAt,
    crashDurationMs,
    startMs,
    cashedOut: false
  });

  const token = issueToken(wallet.name, chipsAfterBet);
  return {
    ok: true,
    roundId,
    stake: bet,
    chips: chipsAfterBet,
    token
  };
}

function getVueloRound(roundId) {
  if (typeof roundId !== 'string') return null;
  return vueloRounds.get(roundId) || null;
}

function cashoutVueloRound({ roundId, autoTarget }) {
  const round = getVueloRound(roundId);
  if (!round) {
    return { ok: false, error: 'Vuelo expirado o no encontrado.' };
  }
  if (round.cashedOut) {
    return { ok: false, error: 'Este vuelo ya fue cobrado.' };
  }

  const now = Date.now();
  const elapsedSec = Math.max(0, (now - round.startMs) / 1000);
  let liveMult = Math.floor(Math.exp(VUELO_GROWTH_K * elapsedSec) * 100) / 100;

  // Network latency grace (350ms) so tapping Retirar right before crash still counts fairly
  const target = Number(autoTarget);
  if (Number.isFinite(target) && target >= 1.1 && target < round.crashAt) {
    const targetMs = (Math.log(target) / VUELO_GROWTH_K) * 1000;
    if (now - round.startMs + 350 >= targetMs) {
      liveMult = Math.floor(target * 100) / 100;
    }
  } else if (liveMult >= round.crashAt && now - round.startMs <= round.crashDurationMs + 350 && round.crashAt > 1.02) {
    liveMult = Math.floor((round.crashAt - 0.01) * 100) / 100;
  }

  if (liveMult >= round.crashAt) {
    return {
      ok: true,
      cashedOut: false,
      crashed: true,
      crashAt: round.crashAt,
      stake: round.stake,
      name: round.name,
      chips: round.chipsAfterBet,
      token: issueToken(round.name, round.chipsAfterBet)
    };
  }

  const cashMult = Math.max(1.01, Math.min(round.crashAt - 0.01, liveMult));
  const payout = Math.floor(round.stake * cashMult);
  const newChips = clampChips(round.chipsAfterBet + payout);
  round.cashedOut = true;
  const token = issueToken(round.name, newChips);

  return {
    ok: true,
    cashedOut: true,
    crashed: false,
    mult: cashMult,
    stake: round.stake,
    name: round.name,
    payout,
    chips: newChips,
    token
  };
}

// ===== Arcade / Board Game Entry (50 coins) & Win Rewards =====
const GAME_ENTRY_FEE = 50;
const DIFF_REWARDS = { easy: 75, medium: 100, hard: 150 };

function enterGameFee({ wallet }) {
  // Never lock out a player with < 50 coins; charge 50 only if they have >= 50
  const fee = wallet.chips >= GAME_ENTRY_FEE ? GAME_ENTRY_FEE : 0;
  const newChips = clampChips(wallet.chips - fee);
  return {
    ok: true,
    fee,
    chips: newChips,
    token: issueToken(wallet.name, newChips)
  };
}

function grantGameReward({ wallet, diff, score }) {
  let reward = DIFF_REWARDS[diff] || 100;
  if (Number.isFinite(Number(score)) && Number(score) > 0 && !diff) {
    // Score-based games (Bloque Mania, Vibora): 1 coin per 15 pts, clamped 25..250
    reward = Math.max(25, Math.min(250, Math.floor(Number(score) / 15)));
  }
  const newChips = clampChips(wallet.chips + reward);
  return {
    ok: true,
    reward,
    chips: newChips,
    token: issueToken(wallet.name, newChips)
  };
}

// ===== Poker Chain Exact 1-to-1 Hand Settlement (Signed & Single-Use) =====
const settledPokerHands = new Set();

function issuePokerSettlement(handKey, playerId, delta) {
  const d = Math.max(-50000, Math.min(50000, Math.floor(Number(delta) || 0)));
  if (d === 0) return null;
  const payload = { k: `${handKey}:${playerId}`, d, ts: Math.floor(Date.now() / 1000) };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signPayloadB64(`PK:${payloadB64}`);
  return `PK1.${payloadB64}.${sig}`;
}

function settlePokerHand({ wallet, settlement }) {
  if (typeof settlement !== 'string') return { ok: false, error: 'Recibo de mano inválido.' };
  const parts = settlement.trim().split('.');
  if (parts.length !== 3 || parts[0] !== 'PK1') return { ok: false, error: 'Recibo inválido.' };
  const [, payloadB64, sigB64] = parts;
  const expected = signPayloadB64(`PK:${payloadB64}`);
  const a = Buffer.from(sigB64, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, error: 'Firma de mano inválida.' };
  }
  let parsed;
  try {
    parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return { ok: false, error: 'Recibo corrupto.' };
  }
  if (!parsed || !parsed.k || !Number.isInteger(parsed.d)) {
    return { ok: false, error: 'Recibo incompleto.' };
  }
  if (settledPokerHands.has(parsed.k)) {
    return { ok: true, alreadySettled: true, delta: 0, chips: wallet.chips, token: issueToken(wallet.name, wallet.chips) };
  }
  if (settledPokerHands.size > 4000) settledPokerHands.clear();
  settledPokerHands.add(parsed.k);

  const newChips = clampChips(wallet.chips + parsed.d);
  return {
    ok: true,
    delta: parsed.d,
    chips: newChips,
    token: issueToken(wallet.name, newChips)
  };
}

module.exports = {
  INITIAL_CHIPS,
  REFILL_AMOUNT,
  REFILL_THRESHOLD,
  MAX_CHIPS,
  GAME_ENTRY_FEE,
  DIFF_REWARDS,
  cleanWalletName,
  clampChips,
  issueToken,
  verifyToken,
  resolveCaballosRace,
  startVueloRound,
  getVueloRound,
  cashoutVueloRound,
  enterGameFee,
  grantGameReward,
  issuePokerSettlement,
  settlePokerHand
};
