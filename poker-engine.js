'use strict';

const crypto = require('crypto');
const { issuePokerSettlement } = require('./wallet-engine');

const SUITS = ['S', 'H', 'D', 'C']; // Spades, Hearts, Diamonds, Clubs
const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]; // 11=J, 12=Q, 13=K, 14=A
const RANK_LABELS = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
const HAND_NAMES = [
  'Carta Alta',
  'Par',
  'Doble Par',
  'Trío',
  'Escalera',
  'Color',
  'Full House',
  'Póker',
  'Escalera de Color',
  'Escalera Real'
];
const POKER_COLORS = ['#38bdf8', '#f59e0b', '#ec4899', '#10b981', '#a855f7', '#ef4444'];

// Fixed table tiers: players choose buy-in in real coins, and get a comfortable stack of table chips
const POKER_STAKES = {
  100:   { buyIn: 100,   label: 'Micro 100 🪙',   stack: 1000,  sb: 10,  bb: 20,  ratio: 10  }, // 10 table chips = 1 real coin
  500:   { buyIn: 500,   label: 'Clásica 500 🪙', stack: 2500,  sb: 25,  bb: 50,  ratio: 5   }, // 5 table chips = 1 real coin
  2000:  { buyIn: 2000,  label: 'Alta 2,000 🪙',  stack: 5000,  sb: 50,  bb: 100, ratio: 2.5 }, // 2.5 table chips = 1 real coin
  10000: { buyIn: 10000, label: 'VIP 10,000 🪙',  stack: 20000, sb: 100, bb: 200, ratio: 2   }  // 2 table chips = 1 real coin
};

function resolveStakeTier(raw) {
  const key = Number(raw);
  return POKER_STAKES[key] || POKER_STAKES[100];
}

function sha256(str) {
  return crypto.createHash('sha256').update(String(str)).digest('hex');
}

function buildOrderedDeck() {
  const deck = [];
  for (const s of SUITS) {
    for (const r of RANKS) {
      deck.push({ r, s, code: `${RANK_LABELS[r] || r}${s}` });
    }
  }
  return deck;
}

/**
 * Deterministic Provably Fair Fisher-Yates shuffle backed by a SHA-256 hash chain.
 * Given (serverSeed, clientSeed, handNumber, prevBlockHash), any browser can
 * independently reproduce the exact 52-card deck order using WebCrypto SHA-256!
 */
function deterministicShuffle(serverSeed, clientSeed, handNumber, prevBlockHash) {
  const deck = buildOrderedDeck();
  const baseInput = `${serverSeed}:${clientSeed}:${handNumber}:${prevBlockHash}`;
  let counter = 0;
  let pool = Buffer.alloc(0);
  let offset = 0;

  function nextUint32() {
    if (offset + 4 > pool.length) {
      pool = crypto.createHash('sha256').update(`${baseInput}:${counter++}`).digest();
      offset = 0;
    }
    const val = pool.readUInt32BE(offset);
    offset += 4;
    return val;
  }

  for (let i = deck.length - 1; i > 0; i--) {
    const j = nextUint32() % (i + 1);
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

// ===== 5-card & 7-card Texas Hold'em Hand Evaluator =====
function evalFive(cards) {
  const ranks = cards.map((c) => c.r).sort((a, b) => b - a);
  const suits = cards.map((c) => c.s);
  const isFlush = suits.every((s) => s === suits[0]);

  // Straight check (including A-2-3-4-5 wheel)
  const uniq = [...new Set(ranks)];
  let isStraight = false;
  let straightHigh = 0;
  if (uniq.length === 5) {
    if (uniq[0] - uniq[4] === 4) {
      isStraight = true;
      straightHigh = uniq[0];
    } else if (uniq[0] === 14 && uniq[1] === 5 && uniq[2] === 4 && uniq[3] === 3 && uniq[4] === 2) {
      isStraight = true;
      straightHigh = 5;
    }
  }

  const freq = new Map();
  for (const r of ranks) freq.set(r, (freq.get(r) || 0) + 1);
  const groups = Array.from(freq.entries()).sort((a, b) => b[1] - a[1] || b[0] - a[0]);

  let cat = 0;
  let kickers = ranks;

  if (isStraight && isFlush) {
    cat = straightHigh === 14 ? 9 : 8;
    kickers = [straightHigh];
  } else if (groups[0][1] === 4) {
    cat = 7;
    kickers = [groups[0][0], groups[1][0]];
  } else if (groups[0][1] === 3 && groups[1][1] === 2) {
    cat = 6;
    kickers = [groups[0][0], groups[1][0]];
  } else if (isFlush) {
    cat = 5;
    kickers = ranks;
  } else if (isStraight) {
    cat = 4;
    kickers = [straightHigh];
  } else if (groups[0][1] === 3) {
    cat = 3;
    kickers = [groups[0][0], groups[1][0], groups[2][0]];
  } else if (groups[0][1] === 2 && groups[1][1] === 2) {
    cat = 2;
    kickers = [groups[0][0], groups[1][0], groups[2][0]];
  } else if (groups[0][1] === 2) {
    cat = 1;
    kickers = [groups[0][0], groups[1][0], groups[2][0], groups[3][0]];
  }

  let score = cat * 1e10;
  for (let i = 0; i < 5; i++) {
    score += (kickers[i] || 0) * Math.pow(15, 4 - i);
  }
  return { cat, name: HAND_NAMES[cat], score, kickers };
}

function evaluateBestHand(cards) {
  if (!cards || cards.length < 5) {
    if (!cards || cards.length === 0) return { cat: 0, name: '', score: 0 };
    const freq = new Map();
    for (const c of cards) freq.set(c.r, (freq.get(c.r) || 0) + 1);
    const maxF = Math.max(...freq.values());
    if (maxF >= 2) return { cat: 1, name: 'Par en mano', score: 1 };
    const hi = Math.max(...cards.map((c) => c.r));
    return { cat: 0, name: `Carta Alta (${RANK_LABELS[hi] || hi})`, score: 0 };
  }
  let best = null;
  const n = cards.length;
  for (let a = 0; a < n - 4; a++) {
    for (let b = a + 1; b < n - 3; b++) {
      for (let c = b + 1; c < n - 2; c++) {
        for (let d = c + 1; d < n - 1; d++) {
          for (let e = d + 1; e < n; e++) {
            const ev = evalFive([cards[a], cards[b], cards[c], cards[d], cards[e]]);
            if (!best || ev.score > best.score) best = ev;
          }
        }
      }
    }
  }
  return best;
}

class PokerGame {
  constructor(roomPlayers, opts = {}) {
    this.botLevel = ['easy', 'medium', 'hard'].includes(opts.botLevel) ? opts.botLevel : 'medium';
    this.clientSeed = String(opts.clientSeed || 'digigames-chain-v1').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'digigames-chain-v1';
    this.stakeTier = resolveStakeTier(opts.stakeBuyIn);
    this.sb = this.stakeTier.sb;
    this.bb = this.stakeTier.bb;
    this.startingStack = this.stakeTier.stack;

    this.players = roomPlayers.map((p, idx) => ({
      id: p.id,
      name: p.name,
      isBot: Boolean(p.isBot),
      color: p.color || POKER_COLORS[idx % POKER_COLORS.length],
      stack: this.startingStack,
      hole: [],
      bet: 0,
      totalBet: 0,
      folded: false,
      allIn: false,
      acted: false,
      lastAction: ''
    }));
    this.dealerIdx = -1;
    this.handNumber = 0;
    this.prevBlockHash = sha256(`GENESIS:DIGIGAMES:POKER:${Date.now()}`);
    this.chain = []; // Verified block history (last 12 hands)
    this.log = [];
    this.winnerId = null;

    this.stage = 'idle'; // preflop | flop | turn | river | showdown
    this.pot = 0;
    this.currentBet = 0;
    this.minRaise = this.bb;
    this.community = [];
    this.deck = [];
    this.deckPos = 0;
    this.turnIdx = 0;

    // Current hand Provably Fair commit state
    this.currentBlock = null;
    this.lastShowdown = null;

    this.startNewHand();
  }

  _addLog(text) {
    this.log.unshift({ text, ts: Date.now() });
    if (this.log.length > 40) this.log.pop();
  }

  _activePlayers() {
    return this.players.filter((p) => p.stack > 0 || p.totalBet > 0);
  }

  _inHandPlayers() {
    return this.players.filter((p) => !p.folded && p.hole.length === 2);
  }

  _canActPlayers() {
    return this.players.filter((p) => !p.folded && !p.allIn && p.hole.length === 2);
  }

  setClientSeed(seed) {
    const clean = String(seed || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
    if (!clean) return { ok: false, error: 'Semilla inválida.' };
    this.clientSeed = clean;
    this._addLog(`⛓️ Nueva semilla de mesa para la próxima mano: ${clean}`);
    return { ok: true, clientSeed: clean };
  }

  rebuyPlayer(playerId) {
    const p = this.players.find((pl) => pl.id === playerId);
    if (!p) return { ok: false, error: 'Jugador no encontrado.' };
    if (p.stack >= this.bb) return { ok: false, error: 'Aún tienes fichas en la mesa.' };
    p.stack += this.startingStack;
    this._addLog(`🪙 ${p.name} recargó ${this.startingStack} fichas en la mesa.`);
    return { ok: true };
  }

  startNewHand() {
    // Auto-rebuy busted bots so the table always stays lively
    for (const p of this.players) {
      if (p.isBot && p.stack < this.bb) p.stack = this.startingStack;
    }

    const eligible = this.players.filter((p) => p.stack > 0);
    if (eligible.length < 2) {
      // Auto-top-up busted human players so they can immediately start the next hand
      for (const p of this.players) {
        if (p.stack < this.bb) p.stack = this.startingStack;
      }
    }

    this.handNumber += 1;
    this.stage = 'preflop';
    this.pot = 0;
    this.currentBet = 0;
    this.minRaise = this.bb;
    this.community = [];
    this.lastShowdown = null;

    // 1. Provably Fair COMMIT: generate serverSeed, publish commitHash BEFORE dealing
    const serverSeed = crypto.randomBytes(32).toString('hex');
    const commitHash = sha256(serverSeed);
    this.deck = deterministicShuffle(serverSeed, this.clientSeed, this.handNumber, this.prevBlockHash);
    this.deckPos = 0;

    this.currentBlock = {
      handNumber: this.handNumber,
      prevBlockHash: this.prevBlockHash,
      clientSeed: this.clientSeed,
      commitHash,
      serverSeed, // kept secret from clients until showdown!
      revealed: false,
      blockHash: null,
      deckPreview: this.deck.slice(0, 20).map((c) => c.code),
      timestamp: Date.now()
    };

    // Rotate dealer button among seated players with chips
    const n = this.players.length;
    let nextD = (this.dealerIdx + 1) % n;
    for (let i = 0; i < n; i++) {
      const cand = (nextD + i) % n;
      if (this.players[cand].stack > 0) {
        this.dealerIdx = cand;
        break;
      }
    }

    for (const p of this.players) {
      p.handStartStack = p.stack;
      p.hole = [];
      p.bet = 0;
      p.totalBet = 0;
      p.folded = p.stack <= 0;
      p.allIn = false;
      p.acted = false;
      p.lastAction = '';
    }

    // Deal 2 hole cards in deterministic order
    for (let r = 0; r < 2; r++) {
      for (let i = 0; i < n; i++) {
        const idx = (this.dealerIdx + 1 + i) % n;
        const p = this.players[idx];
        if (!p.folded) {
          p.hole.push(this.deck[this.deckPos++]);
        }
      }
    }

    // Post Small Blind & Big Blind
    const activeIndices = [];
    for (let i = 0; i < n; i++) {
      const idx = (this.dealerIdx + 1 + i) % n;
      if (!this.players[idx].folded) activeIndices.push(idx);
    }

    let sbIdx, bbIdx, firstActIdx;
    if (activeIndices.length === 2) {
      // Heads-up: dealer posts SB and acts first preflop
      sbIdx = this.dealerIdx;
      bbIdx = activeIndices.find((i) => i !== sbIdx);
      firstActIdx = sbIdx;
    } else {
      sbIdx = activeIndices[0];
      bbIdx = activeIndices[1];
      firstActIdx = activeIndices[2 % activeIndices.length];
    }

    this._postBlind(sbIdx, this.sb, 'SB');
    this._postBlind(bbIdx, this.bb, 'BB');
    this.currentBet = Math.max(this.players[sbIdx].bet, this.players[bbIdx].bet);
    this.turnIdx = firstActIdx;

    this._addLog(`⛓️ Bloque #${this.handNumber} sellado (${commitHash.slice(0, 10)}…) · Mesa ${this.stakeTier.label} · Ciegas ${this.sb}/${this.bb}`);

    if (this._canActPlayers().length <= 1) {
      this._runOutToShowdown();
    }
    return { ok: true };
  }

  _postBlind(idx, amount, label) {
    const p = this.players[idx];
    const paid = Math.min(p.stack, amount);
    p.stack -= paid;
    p.bet += paid;
    p.totalBet += paid;
    this.pot += paid;
    if (p.stack === 0) p.allIn = true;
    p.lastAction = `${label} ${paid}`;
  }

  getCurrentPlayer() {
    if (this.stage === 'showdown' || this.stage === 'idle') return null;
    return this.players[this.turnIdx] || null;
  }

  applyAction(playerId, action, raiseTo = 0) {
    if (this.stage === 'showdown' || this.stage === 'idle') {
      return { ok: false, error: 'La mano ya terminó.' };
    }
    const p = this.players[this.turnIdx];
    if (!p || p.id !== playerId) {
      return { ok: false, error: 'No es tu turno.' };
    }

    const toCall = Math.max(0, this.currentBet - p.bet);

    if (action === 'fold') {
      p.folded = true;
      p.acted = true;
      p.lastAction = 'Retirado';
      this._addLog(`🏳️ ${p.name} se retiró.`);
    } else if (action === 'check') {
      if (toCall > 0) return { ok: false, error: `Debes igualar ${toCall} o retirarte.` };
      p.acted = true;
      p.lastAction = 'Pasa';
      this._addLog(`✋ ${p.name} pasa.`);
    } else if (action === 'call') {
      const paid = Math.min(p.stack, toCall);
      p.stack -= paid;
      p.bet += paid;
      p.totalBet += paid;
      this.pot += paid;
      if (p.stack === 0) p.allIn = true;
      p.acted = true;
      p.lastAction = p.allIn ? `ALL IN (${p.bet})` : (paid === 0 ? 'Pasa' : `Iguala ${paid}`);
      this._addLog(paid === 0 ? `✋ ${p.name} pasa.` : `🪙 ${p.name} iguala ${paid}.`);
    } else if (action === 'raise' || action === 'allin') {
      const maxTotalBet = p.bet + p.stack;
      let targetBet = action === 'allin'
        ? maxTotalBet
        : Math.max(this.currentBet + this.minRaise, Math.floor(Number(raiseTo) || 0));
      targetBet = Math.min(maxTotalBet, targetBet);

      const added = Math.max(0, targetBet - p.bet);
      if (added <= 0) return { ok: false, error: 'Apuesta inválida.' };

      const raiseDiff = targetBet - this.currentBet;
      p.stack -= added;
      p.bet += added;
      p.totalBet += added;
      this.pot += added;
      if (p.stack === 0) p.allIn = true;
      p.acted = true;

      if (targetBet > this.currentBet) {
        if (raiseDiff >= this.minRaise) this.minRaise = raiseDiff;
        this.currentBet = targetBet;
        // Everyone else who can still act must respond to the raise
        for (const other of this.players) {
          if (other.id !== p.id && !other.folded && !other.allIn) {
            other.acted = false;
          }
        }
      }
      p.lastAction = p.allIn ? `ALL IN (${p.bet})` : `Sube a ${p.bet}`;
      this._addLog(p.allIn ? `🔥 ${p.name} va ALL IN (${p.bet})!` : `📈 ${p.name} sube a ${p.bet}.`);
    } else {
      return { ok: false, error: 'Acción desconocida.' };
    }

    this._advanceTurnOrStage();
    return { ok: true };
  }

  _advanceTurnOrStage() {
    const alive = this._inHandPlayers();
    if (alive.length <= 1) {
      this._finishHand(alive);
      return;
    }

    // Check if betting round is complete
    const pending = this.players.filter((p) => !p.folded && !p.allIn && p.hole.length === 2 && (!p.acted || p.bet < this.currentBet));
    if (pending.length === 0) {
      this._nextStage();
      return;
    }

    // Move to next player who can act
    const n = this.players.length;
    for (let step = 1; step <= n; step++) {
      const idx = (this.turnIdx + step) % n;
      const cand = this.players[idx];
      if (!cand.folded && !cand.allIn && cand.hole.length === 2 && (!cand.acted || cand.bet < this.currentBet)) {
        this.turnIdx = idx;
        return;
      }
    }
    this._nextStage();
  }

  _nextStage() {
    for (const p of this.players) {
      p.bet = 0;
      p.acted = false;
      if (!p.folded && !p.allIn) p.lastAction = '';
    }
    this.currentBet = 0;
    this.minRaise = this.bb;

    if (this.stage === 'preflop') {
      this.stage = 'flop';
      this.deckPos += 1; // burn card
      this.community.push(this.deck[this.deckPos++], this.deck[this.deckPos++], this.deck[this.deckPos++]);
      this._addLog(`🃏 Flop: ${this.community.map((c) => c.code).join(' ')}`);
    } else if (this.stage === 'flop') {
      this.stage = 'turn';
      this.deckPos += 1; // burn card
      this.community.push(this.deck[this.deckPos++]);
      this._addLog(`🃏 Turn: ${this.community[3].code}`);
    } else if (this.stage === 'turn') {
      this.stage = 'river';
      this.deckPos += 1; // burn card
      this.community.push(this.deck[this.deckPos++]);
      this._addLog(`🃏 River: ${this.community[4].code}`);
    } else {
      this._finishHand(this._inHandPlayers());
      return;
    }

    if (this._canActPlayers().length <= 1) {
      this._runOutToShowdown();
      return;
    }

    // Post-flop: first active player left of dealer acts first
    const n = this.players.length;
    for (let step = 1; step <= n; step++) {
      const idx = (this.dealerIdx + step) % n;
      const cand = this.players[idx];
      if (!cand.folded && !cand.allIn && cand.hole.length === 2) {
        this.turnIdx = idx;
        return;
      }
    }
    this._runOutToShowdown();
  }

  _runOutToShowdown() {
    while (this.community.length < 5) {
      this.deckPos += 1; // burn
      if (this.community.length === 0) {
        this.community.push(this.deck[this.deckPos++], this.deck[this.deckPos++], this.deck[this.deckPos++]);
      } else {
        this.community.push(this.deck[this.deckPos++]);
      }
    }
    this._finishHand(this._inHandPlayers());
  }

  _finishHand(contenders) {
    this.stage = 'showdown';
    let winners = [];
    let winningHandName = 'Todos se retiraron';
    const evalMap = new Map();

    if (contenders.length === 1) {
      winners = [contenders[0]];
    } else {
      let bestScore = -1;
      for (const p of contenders) {
        const ev = evaluateBestHand([...p.hole, ...this.community]);
        evalMap.set(p.id, ev);
        if (ev.score > bestScore) {
          bestScore = ev.score;
          winners = [p];
          winningHandName = ev.name;
        } else if (ev.score === bestScore) {
          winners.push(p);
        }
      }
    }

    const share = Math.floor(this.pot / Math.max(1, winners.length));
    let remainder = this.pot - share * winners.length;
    for (const w of winners) {
      const gain = share + (remainder > 0 ? 1 : 0);
      if (remainder > 0) remainder -= 1;
      w.stack += gain;
    }

    this.winnerId = winners[0] ? winners[0].id : null;

    // 2. Provably Fair REVEAL & CHAIN SEAL: reveal serverSeed & compute immutable blockHash
    const blk = this.currentBlock;
    if (blk && !blk.revealed) {
      blk.revealed = true;
      blk.community = this.community.map((c) => c.code);
      blk.winners = winners.map((w) => w.name);
      blk.pot = this.pot;
      blk.blockHash = sha256(
        `${blk.prevBlockHash}:${blk.commitHash}:${blk.clientSeed}:${blk.handNumber}:${blk.deckPreview.join(',')}`
      );
      this.prevBlockHash = blk.blockHash;
      this.chain.unshift({
        handNumber: blk.handNumber,
        prevBlockHash: blk.prevBlockHash,
        commitHash: blk.commitHash,
        serverSeed: blk.serverSeed,
        clientSeed: blk.clientSeed,
        blockHash: blk.blockHash,
        revealed: true,
        deckPreview: blk.deckPreview,
        community: blk.community,
        winners: blk.winners,
        pot: blk.pot,
        timestamp: blk.timestamp
      });
      if (this.chain.length > 12) this.chain.pop();
    }

    const winNames = winners.map((w) => w.name).join(' & ');
    this._addLog(`🏆 ${winNames} gana 🪙 ${this.pot} (${winningHandName}) · ⛓️ Semilla revelada`);

    const chipDeltas = {};
    const coinDeltas = {};
    const settlements = {};
    const handKey = `${this.prevBlockHash.slice(0, 12)}#${this.handNumber}`;
    const ratio = this.stakeTier.ratio || 10;
    for (const p of this.players) {
      const startStack = Number.isFinite(p.handStartStack) ? p.handStartStack : p.stack;
      const chipDelta = p.stack - startStack;
      const coinDelta = chipDelta === 0
        ? 0
        : (chipDelta > 0 ? Math.max(1, Math.round(chipDelta / ratio)) : -Math.max(1, Math.round(Math.abs(chipDelta) / ratio)));
      chipDeltas[p.id] = chipDelta;
      coinDeltas[p.id] = coinDelta;
      if (!p.isBot && coinDelta !== 0) {
        settlements[p.id] = issuePokerSettlement(handKey, p.id, coinDelta);
      }
    }

    this.lastShowdown = {
      pot: this.pot,
      winnerIds: winners.map((w) => w.id),
      winnerNames: winners.map((w) => w.name),
      handName: winningHandName,
      chipDeltas,
      coinDeltas,
      settlements,
      evaluations: Object.fromEntries(
        Array.from(evalMap.entries()).map(([id, ev]) => [id, ev.name])
      )
    };
  }

  // ===== Smart Bot IA Decision =====
  computeBotAction() {
    const p = this.getCurrentPlayer();
    if (!p || !p.isBot) return null;
    const toCall = Math.max(0, this.currentBet - p.bet);

    // Estimate hand strength 0..1
    let strength = 0.32;
    if (this.stage === 'preflop' && p.hole.length === 2) {
      const [c1, c2] = p.hole;
      const hi = Math.max(c1.r, c2.r);
      const lo = Math.min(c1.r, c2.r);
      const pair = c1.r === c2.r;
      const suited = c1.s === c2.s;
      if (pair) strength = 0.62 + (hi / 14) * 0.34;
      else strength = (hi + lo) / 36 + (suited ? 0.08 : 0) + (hi - lo <= 2 ? 0.06 : 0);
    } else if (this.community.length >= 3 && p.hole.length === 2) {
      const ev = evaluateBestHand([...p.hole, ...this.community]);
      strength = Math.min(0.98, 0.25 + ev.cat * 0.14);
    }

    // Difficulty noise
    const noise = this.botLevel === 'easy' ? 0.28 : (this.botLevel === 'medium' ? 0.14 : 0.06);
    const perceived = Math.max(0, Math.min(1, strength + (Math.random() - 0.5) * noise));

    if (toCall === 0) {
      if (perceived > 0.68 && p.stack > this.bb && Math.random() < (this.botLevel === 'hard' ? 0.72 : 0.5)) {
        const raiseAmt = this.currentBet + Math.max(this.minRaise, Math.round(this.pot * 0.5));
        return { action: 'raise', raiseTo: Math.min(p.bet + p.stack, raiseAmt) };
      }
      return { action: 'check' };
    }

    const potOdds = toCall / Math.max(1, this.pot + toCall);
    if (perceived < potOdds * 0.85 && Math.random() < (this.botLevel === 'easy' ? 0.45 : 0.82)) {
      return { action: 'fold' };
    }
    if (perceived > 0.78 && p.stack > toCall + this.bb && Math.random() < 0.45) {
      const raiseAmt = this.currentBet + Math.max(this.minRaise, this.bb * 2);
      return { action: 'raise', raiseTo: Math.min(p.bet + p.stack, raiseAmt) };
    }
    return { action: 'call' };
  }

  getStateFor(viewerId) {
    const showAll = this.stage === 'showdown';
    const viewer = this.players.find((p) => p.id === viewerId);
    const viewerEval = viewer && viewer.hole.length === 2 && !viewer.folded
      ? evaluateBestHand([...viewer.hole, ...this.community]).name
      : '';

    const publicShowdown = this.lastShowdown
      ? {
          pot: this.lastShowdown.pot,
          winnerIds: this.lastShowdown.winnerIds,
          winnerNames: this.lastShowdown.winnerNames,
          handName: this.lastShowdown.handName,
          evaluations: this.lastShowdown.evaluations,
          myChipDelta: (this.lastShowdown.chipDeltas && this.lastShowdown.chipDeltas[viewerId]) || 0,
          myCoinDelta: (this.lastShowdown.coinDeltas && this.lastShowdown.coinDeltas[viewerId]) || 0,
          myDelta: (this.lastShowdown.coinDeltas && this.lastShowdown.coinDeltas[viewerId]) || 0,
          mySettlement: (this.lastShowdown.settlements && this.lastShowdown.settlements[viewerId]) || null
        }
      : null;

    return {
      handNumber: this.handNumber,
      stage: this.stage,
      pot: this.pot,
      currentBet: this.currentBet,
      minRaise: this.minRaise,
      stakeTier: this.stakeTier,
      dealerIdx: this.dealerIdx,
      turnIdx: this.turnIdx,
      turnPlayerId: this.getCurrentPlayer() ? this.getCurrentPlayer().id : null,
      community: this.community,
      viewerEval,
      lastShowdown: publicShowdown,
      clientSeed: this.clientSeed,
      currentBlock: this.currentBlock
        ? {
            handNumber: this.currentBlock.handNumber,
            prevBlockHash: this.currentBlock.prevBlockHash,
            clientSeed: this.currentBlock.clientSeed,
            commitHash: this.currentBlock.commitHash,
            revealed: this.currentBlock.revealed,
            // NEVER leak serverSeed before showdown!
            serverSeed: this.currentBlock.revealed ? this.currentBlock.serverSeed : null,
            blockHash: this.currentBlock.revealed ? this.currentBlock.blockHash : null,
            deckPreview: this.currentBlock.revealed ? this.currentBlock.deckPreview : null
          }
        : null,
      chain: this.chain,
      log: this.log.slice(0, 18),
      players: this.players.map((p, idx) => ({
        id: p.id,
        name: p.name,
        isBot: p.isBot,
        color: p.color,
        stack: p.stack,
        bet: p.bet,
        folded: p.folded,
        allIn: p.allIn,
        lastAction: p.lastAction,
        isDealer: idx === this.dealerIdx,
        isTurn: this.stage !== 'showdown' && idx === this.turnIdx,
        hole: (p.id === viewerId || (showAll && !p.folded)) ? p.hole : (p.hole.length === 2 ? [null, null] : [])
      }))
    };
  }
}

module.exports = {
  PokerGame,
  POKER_COLORS,
  POKER_STAKES,
  resolveStakeTier,
  deterministicShuffle,
  evaluateBestHand,
  sha256
};
