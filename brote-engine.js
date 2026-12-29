'use strict';

// Original trademark-safe bio-lab card game: "Brote Lab"
// Goal: First player with 4 healthy (non-infected) organs of different colors wins!

const ORGAN_COLORS = ['heart', 'brain', 'lung', 'bone'];
const COLOR_LABELS = {
  heart: 'Corazón',
  brain: 'Cerebro',
  lung: 'Pulmón',
  bone: 'Hueso',
  wild: 'Comodín'
};

const AVATAR_COLORS = ['#2dd4bf', '#fb7185', '#38bdf8', '#fbbf24', '#c084fc', '#a3e635'];

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function createDeck() {
  const deck = [];
  let seq = 1;
  const push = (card) => deck.push({ id: `b_${seq++}`, ...card });

  for (const color of ORGAN_COLORS) {
    for (let i = 0; i < 5; i++) push({ type: 'organ', color });
    for (let i = 0; i < 4; i++) push({ type: 'virus', color });
    for (let i = 0; i < 4; i++) push({ type: 'medicine', color });
  }
  // Wild cards
  push({ type: 'organ', color: 'wild' });
  push({ type: 'virus', color: 'wild' });
  for (let i = 0; i < 4; i++) push({ type: 'medicine', color: 'wild' });

  // Treatments
  for (let i = 0; i < 3; i++) push({ type: 'treatment', color: 'wild', action: 'steal', label: 'Robo' });
  for (let i = 0; i < 3; i++) push({ type: 'treatment', color: 'wild', action: 'swap', label: 'Intercambio' });
  for (let i = 0; i < 2; i++) push({ type: 'treatment', color: 'wild', action: 'cure_all', label: 'Vacuna Global' });

  return shuffle(deck);
}

function organState(organ) {
  if (organ.medicines >= 2) return 'immunized';
  if (organ.medicines === 1) return 'vaccinated';
  if (organ.viruses >= 1) return 'infected';
  return 'healthy';
}

function colorsMatch(cardColor, organColor) {
  return cardColor === 'wild' || organColor === 'wild' || cardColor === organColor;
}

class BroteGame {
  constructor(playersInput) {
    this.deck = createDeck();
    this.discard = [];
    this.currentPlayerIndex = 0;
    this.phase = 'playing'; // 'playing' | 'finished'
    this.winnerId = null;
    this.turnNumber = 1;
    this.logs = [];

    const orderedPlayers = shuffle([...playersInput]);
    this.players = orderedPlayers.map((p, idx) => {
      const hand = [];
      for (let i = 0; i < 3; i++) hand.push(this.drawRaw());
      return {
        id: p.id,
        name: p.name,
        isBot: Boolean(p.isBot),
        color: p.color || AVATAR_COLORS[idx % AVATAR_COLORS.length],
        hand,
        organs: [] // [{ id, color, viruses: 0|1, medicines: 0|1|2 }]
      };
    });

    this.addLog(`🧬 ¡Comienza Brote Lab! Junta 4 órganos sanos de distinto tipo para ganar.`, 'turn');
    this.addLog(`🎲 Orden aleatorio de turnos: ${this.players.map((p) => p.name).join(' → ')}.`, 'turn');
  }

  get currentPlayer() {
    return this.players[this.currentPlayerIndex];
  }

  getPlayer(id) {
    return this.players.find((p) => p.id === id);
  }

  addLog(text, type = 'info') {
    this.logs.push({ id: this.logs.length + 1, text, type, ts: Date.now() });
    if (this.logs.length > 60) this.logs.shift();
  }

  assertTurn(playerId) {
    if (this.phase !== 'playing') throw new Error('La partida ya terminó.');
    if (this.currentPlayer.id !== playerId) throw new Error('No es tu turno.');
  }

  drawRaw() {
    if (this.deck.length === 0) {
      if (this.discard.length === 0) return { id: `b_x_${Math.random().toString(36).slice(2, 6)}`, type: 'medicine', color: 'wild' };
      this.deck = shuffle(this.discard.splice(0));
      this.addLog('🔁 Mazo barajado desde el descarte.', 'info');
    }
    return this.deck.pop();
  }

  refillHand(p) {
    while (p.hand.length < 3) p.hand.push(this.drawRaw());
  }

  countHealthyUnique(p) {
    const healthy = p.organs.filter((o) => o.viruses === 0);
    const fixedColors = new Set(healthy.filter((o) => o.color !== 'wild').map((o) => o.color));
    const wildCount = healthy.filter((o) => o.color === 'wild').length;
    return Math.min(4, fixedColors.size + wildCount);
  }

  checkVictory() {
    for (const p of this.players) {
      if (this.countHealthyUnique(p) >= 4) {
        this.phase = 'finished';
        this.winnerId = p.id;
        this.addLog(`🏆 ¡${p.name} completó 4 órganos sanos y ganó Brote Lab!`, 'bonus');
        return true;
      }
    }
    return false;
  }

  advanceTurn() {
    if (this.checkVictory()) return;
    this.turnNumber++;
    this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
  }

  playCard(playerId, cardId, payload = {}) {
    this.assertTurn(playerId);
    const p = this.currentPlayer;
    const idx = p.hand.findIndex((c) => c.id === cardId);
    if (idx === -1) throw new Error('Esa carta no está en tu mano.');
    const card = p.hand[idx];

    if (card.type === 'organ') {
      if (card.color !== 'wild' && p.organs.some((o) => o.color === card.color)) {
        throw new Error(`Ya tienes un ${COLOR_LABELS[card.color]} en tu cuerpo.`);
      }
      p.hand.splice(idx, 1);
      p.organs.push({ id: card.id, color: card.color, viruses: 0, medicines: 0 });
      this.addLog(`🫀 ${p.name} colocó un órgano: ${COLOR_LABELS[card.color]}.`, 'play');
    } else if (card.type === 'medicine') {
      const targetOrgan = p.organs.find((o) => o.id === payload.targetOrganId);
      if (!targetOrgan) throw new Error('Elige uno de tus órganos para medicar.');
      if (!colorsMatch(card.color, targetOrgan.color)) {
        throw new Error('La medicina no coincide con ese órgano.');
      }
      if (targetOrgan.medicines >= 2) {
        throw new Error('Ese órgano ya está inmunizado.');
      }
      p.hand.splice(idx, 1);
      this.discard.push(card);
      if (targetOrgan.viruses > 0) {
        targetOrgan.viruses = 0;
        this.addLog(`💊 ${p.name} curó su ${COLOR_LABELS[targetOrgan.color]}.`, 'play');
      } else {
        targetOrgan.medicines++;
        const st = targetOrgan.medicines >= 2 ? 'INMUNIZADO' : 'vacunado';
        this.addLog(`🛡️ ${p.name} dejó su ${COLOR_LABELS[targetOrgan.color]} ${st}.`, 'bonus');
      }
    } else if (card.type === 'virus') {
      const targetPlayer = this.getPlayer(payload.targetPlayerId);
      if (!targetPlayer || targetPlayer.id === playerId) throw new Error('Elige un órgano de un rival.');
      const targetOrgan = targetPlayer.organs.find((o) => o.id === payload.targetOrganId);
      if (!targetOrgan) throw new Error('Órgano objetivo inválido.');
      if (!colorsMatch(card.color, targetOrgan.color)) {
        throw new Error('El virus no coincide con ese órgano.');
      }
      if (targetOrgan.medicines >= 2) {
        throw new Error('Ese órgano está inmunizado y no puede ser infectado.');
      }
      p.hand.splice(idx, 1);
      this.discard.push(card);
      if (targetOrgan.medicines === 1) {
        targetOrgan.medicines = 0;
        this.addLog(`🦠 ${p.name} quitó la vacuna del ${COLOR_LABELS[targetOrgan.color]} de ${targetPlayer.name}.`, 'action');
      } else if (targetOrgan.viruses >= 1) {
        targetPlayer.organs = targetPlayer.organs.filter((o) => o.id !== targetOrgan.id);
        this.discard.push({ id: targetOrgan.id, type: 'organ', color: targetOrgan.color });
        this.addLog(`💥 ${p.name} destruyó el ${COLOR_LABELS[targetOrgan.color]} de ${targetPlayer.name}!`, 'action');
      } else {
        targetOrgan.viruses = 1;
        this.addLog(`🦠 ${p.name} infectó el ${COLOR_LABELS[targetOrgan.color]} de ${targetPlayer.name}.`, 'action');
      }
    } else if (card.type === 'treatment') {
      if (card.action === 'steal') {
        const targetPlayer = this.getPlayer(payload.targetPlayerId);
        if (!targetPlayer || targetPlayer.id === playerId) throw new Error('Elige a un rival para robar.');
        const targetOrgan = targetPlayer.organs.find((o) => o.id === payload.targetOrganId);
        if (!targetOrgan) throw new Error('Órgano objetivo inválido.');
        if (targetOrgan.medicines >= 2) throw new Error('No puedes robar un órgano inmunizado.');
        if (targetOrgan.color !== 'wild' && p.organs.some((o) => o.color === targetOrgan.color)) {
          throw new Error(`Ya tienes un ${COLOR_LABELS[targetOrgan.color]}.`);
        }
        p.hand.splice(idx, 1);
        this.discard.push(card);
        targetPlayer.organs = targetPlayer.organs.filter((o) => o.id !== targetOrgan.id);
        p.organs.push(targetOrgan);
        this.addLog(`🧤 ${p.name} robó el ${COLOR_LABELS[targetOrgan.color]} de ${targetPlayer.name}.`, 'action');
      } else if (card.action === 'swap') {
        const myOrgan = p.organs.find((o) => o.id === payload.myOrganId);
        const targetPlayer = this.getPlayer(payload.targetPlayerId);
        if (!targetPlayer || targetPlayer.id === playerId) throw new Error('Elige a un rival para intercambiar.');
        const targetOrgan = targetPlayer.organs.find((o) => o.id === payload.targetOrganId);
        if (!myOrgan || !targetOrgan) throw new Error('Debes elegir un órgano tuyo y uno del rival.');
        if (targetOrgan.medicines >= 2) throw new Error('No puedes intercambiar un órgano inmunizado.');
        p.hand.splice(idx, 1);
        this.discard.push(card);
        p.organs = p.organs.filter((o) => o.id !== myOrgan.id);
        targetPlayer.organs = targetPlayer.organs.filter((o) => o.id !== targetOrgan.id);
        p.organs.push(targetOrgan);
        targetPlayer.organs.push(myOrgan);
        this.addLog(`🔁 ${p.name} intercambió su ${COLOR_LABELS[myOrgan.color]} por el ${COLOR_LABELS[targetOrgan.color]} de ${targetPlayer.name}.`, 'action');
      } else if (card.action === 'cure_all') {
        p.hand.splice(idx, 1);
        this.discard.push(card);
        let cured = 0;
        for (const o of p.organs) {
          if (o.viruses > 0) { o.viruses = 0; cured++; }
        }
        this.addLog(`🧪 ${p.name} usó Vacuna Global (${cured} órgano(s) curado(s)).`, 'bonus');
      }
    }

    this.refillHand(p);
    this.advanceTurn();
  }

  discardCards(playerId, cardIds) {
    this.assertTurn(playerId);
    const p = this.currentPlayer;
    if (!Array.isArray(cardIds) || cardIds.length === 0) {
      throw new Error('Selecciona al menos 1 carta para descartar.');
    }
    const set = new Set(cardIds);
    const kept = [];
    const removed = [];
    for (const c of p.hand) {
      if (set.has(c.id)) removed.push(c);
      else kept.push(c);
    }
    if (removed.length === 0) throw new Error('No se encontraron las cartas seleccionadas.');
    this.discard.push(...removed);
    p.hand = kept;
    this.refillHand(p);
    this.addLog(`🗑️ ${p.name} descartó ${removed.length} carta(s) y robó nuevas.`, 'info');
    this.advanceTurn();
  }

  takeBotTurn(botId) {
    const bot = this.getPlayer(botId);
    if (!bot || this.currentPlayer.id !== botId || this.phase !== 'playing') return;

    const rivalsByThreat = this.players
      .filter((p) => p.id !== botId)
      .sort((a, b) => this.countHealthyUnique(b) - this.countHealthyUnique(a));
    const leader = rivalsByThreat[0];
    const leaderThreat = leader && this.countHealthyUnique(leader) >= 3;

    // 0. If bot can win right now by placing 4th healthy organ or curing its infected 4th organ
    const myHealthy = this.countHealthyUnique(bot);
    if (myHealthy >= 3) {
      for (const c of bot.hand) {
        if (c.type === 'organ' && (c.color === 'wild' || !bot.organs.some((o) => o.color === c.color))) {
          this.playCard(botId, c.id);
          return;
        }
        if (c.type === 'medicine') {
          const inf = bot.organs.find((o) => o.viruses > 0 && colorsMatch(c.color, o.color));
          if (inf) { this.playCard(botId, c.id, { targetOrganId: inf.id }); return; }
        }
      }
    }

    // 1. If a rival has 3 healthy organs, disrupt them immediately (steal or infect)
    if (leaderThreat) {
      const stealCard = bot.hand.find((c) => c.type === 'treatment' && c.action === 'steal');
      if (stealCard) {
        const target = leader.organs.find((o) => o.medicines < 2 && o.viruses === 0 && (o.color === 'wild' || !bot.organs.some((b) => b.color === o.color)));
        if (target) { this.playCard(botId, stealCard.id, { targetPlayerId: leader.id, targetOrganId: target.id }); return; }
      }
      for (const c of bot.hand) {
        if (c.type === 'virus') {
          const target = leader.organs.find((o) => o.medicines < 2 && o.viruses === 0 && colorsMatch(c.color, o.color))
            || leader.organs.find((o) => o.medicines < 2 && colorsMatch(c.color, o.color));
          if (target) { this.playCard(botId, c.id, { targetPlayerId: leader.id, targetOrganId: target.id }); return; }
        }
      }
    }

    // 2. Place new organ (prefer colored before wild)
    const normalOrgan = bot.hand.find((c) => c.type === 'organ' && c.color !== 'wild' && !bot.organs.some((o) => o.color === c.color));
    if (normalOrgan) { this.playCard(botId, normalOrgan.id); return; }
    const wildOrgan = bot.hand.find((c) => c.type === 'organ' && c.color === 'wild' && !bot.organs.some((o) => o.color === 'wild'));
    if (wildOrgan) { this.playCard(botId, wildOrgan.id); return; }

    // 3. Cure infected own organ first, then vaccinate/immunize
    for (const c of bot.hand) {
      if (c.type === 'medicine') {
        const infected = bot.organs.find((o) => o.viruses > 0 && colorsMatch(c.color, o.color));
        if (infected) { this.playCard(botId, c.id, { targetOrganId: infected.id }); return; }
      }
    }
    const cureAll = bot.hand.find((c) => c.type === 'treatment' && c.action === 'cure_all');
    if (cureAll && bot.organs.some((o) => o.viruses > 0)) {
      this.playCard(botId, cureAll.id);
      return;
    }
    for (const c of bot.hand) {
      if (c.type === 'medicine') {
        const oneMed = bot.organs.find((o) => o.medicines === 1 && o.viruses === 0 && colorsMatch(c.color, o.color));
        if (oneMed) { this.playCard(botId, c.id, { targetOrganId: oneMed.id }); return; }
        const zeroMed = bot.organs.find((o) => o.medicines === 0 && o.viruses === 0 && colorsMatch(c.color, o.color));
        if (zeroMed) { this.playCard(botId, c.id, { targetOrganId: zeroMed.id }); return; }
      }
    }

    // 4. Steal or infect strongest rival
    const stealCard = bot.hand.find((c) => c.type === 'treatment' && c.action === 'steal');
    if (stealCard) {
      for (const opp of rivalsByThreat) {
        const target = opp.organs.find((o) => o.medicines < 2 && (o.color === 'wild' || !bot.organs.some((b) => b.color === o.color)));
        if (target) { this.playCard(botId, stealCard.id, { targetPlayerId: opp.id, targetOrganId: target.id }); return; }
      }
    }
    for (const c of bot.hand) {
      if (c.type === 'virus') {
        for (const opp of rivalsByThreat) {
          const target = opp.organs.find((o) => o.medicines < 2 && colorsMatch(c.color, o.color));
          if (target) { this.playCard(botId, c.id, { targetPlayerId: opp.id, targetOrganId: target.id }); return; }
        }
      }
    }

    // 5. Smart discard: drop duplicate organs or unusable cards first
    const redundant = bot.hand.filter((c) =>
      c.type === 'organ' && c.color !== 'wild' && bot.organs.some((o) => o.color === c.color)
    );
    const toDrop = redundant.length > 0
      ? redundant.slice(0, 2)
      : bot.hand.slice(0, Math.min(2, bot.hand.length));
    this.discardCards(botId, toDrop.map((c) => c.id));
  }

  getStateFor(viewerId) {
    return {
      phase: this.phase,
      turnNumber: this.turnNumber,
      currentPlayerId: this.currentPlayer.id,
      deckCount: this.deck.length,
      winnerId: this.winnerId,
      logs: this.logs.slice(-30),
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        isBot: p.isBot,
        color: p.color,
        healthyCount: this.countHealthyUnique(p),
        handCount: p.hand.length,
        hand: p.id === viewerId ? p.hand : null,
        organs: p.organs.map((o) => ({ ...o, state: organState(o) }))
      }))
    };
  }
}

module.exports = {
  BroteGame,
  ORGAN_COLORS,
  COLOR_LABELS,
  AVATAR_COLORS
};
