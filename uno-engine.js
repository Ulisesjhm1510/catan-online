'use strict';

// Original trademark-safe shedding card game engine: "Última Carta"
const COLORS = ['red', 'blue', 'green', 'yellow'];
const COLOR_LABELS = {
  red: 'Rojo',
  blue: 'Azul',
  green: 'Verde',
  yellow: 'Amarillo'
};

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
  for (const color of COLORS) {
    deck.push({ id: `c_${seq++}`, color, value: '0', type: 'number' });
    for (let n = 1; n <= 9; n++) {
      deck.push({ id: `c_${seq++}`, color, value: String(n), type: 'number' });
      deck.push({ id: `c_${seq++}`, color, value: String(n), type: 'number' });
    }
    for (let i = 0; i < 2; i++) {
      deck.push({ id: `c_${seq++}`, color, value: 'skip', type: 'action' });
      deck.push({ id: `c_${seq++}`, color, value: 'reverse', type: 'action' });
      deck.push({ id: `c_${seq++}`, color, value: 'draw2', type: 'action' });
    }
  }
  for (let i = 0; i < 4; i++) {
    deck.push({ id: `c_${seq++}`, color: 'wild', value: 'wild', type: 'wild' });
    deck.push({ id: `c_${seq++}`, color: 'wild', value: 'draw4', type: 'wild' });
  }
  return shuffle(deck);
}

const AVATAR_COLORS = ['#38bdf8', '#fb7185', '#34d399', '#fbbf24', '#c084fc', '#fb923c'];

class CartasGame {
  constructor(playersInput) {
    this.deck = createDeck();
    this.discard = [];
    this.direction = 1; // 1 = clockwise, -1 = counter-clockwise
    this.currentPlayerIndex = 0;
    this.currentColor = null;
    this.phase = 'playing'; // 'playing' | 'finished'
    this.winnerId = null;
    this.turnNumber = 1;
    this.drawnCardId = null; // card drawn this turn that can still be played
    this.logs = [];

    const orderedPlayers = shuffle([...playersInput]);
    this.players = orderedPlayers.map((p, idx) => {
      const hand = [];
      for (let i = 0; i < 7; i++) hand.push(this.drawRaw());
      return {
        id: p.id,
        name: p.name,
        isBot: Boolean(p.isBot),
        color: p.color || AVATAR_COLORS[idx % AVATAR_COLORS.length],
        hand,
        saidLast: false
      };
    });

    // Flip first non-wild card to start discard pile
    let starter = this.drawRaw();
    let guard = 0;
    while (starter.color === 'wild' && guard < 40) {
      this.deck.unshift(starter);
      starter = this.drawRaw();
      guard++;
    }
    if (starter.color === 'wild') starter.color = 'red';
    this.discard.push(starter);
    this.currentColor = starter.color;

    this.addLog(`🃏 ¡Comienza Última Carta! Carta inicial: ${this.formatCard(starter)}.`, 'turn');
    this.addLog(`🎲 Orden aleatorio de turnos: ${this.players.map((p) => p.name).join(' → ')}.`, 'turn');
  }

  get currentPlayer() {
    return this.players[this.currentPlayerIndex];
  }

  get topCard() {
    return this.discard[this.discard.length - 1];
  }

  getPlayer(id) {
    return this.players.find((p) => p.id === id);
  }

  addLog(text, type = 'info') {
    this.logs.push({ id: this.logs.length + 1, text, type, ts: Date.now() });
    if (this.logs.length > 60) this.logs.shift();
  }

  formatCard(card) {
    if (!card) return '';
    const vMap = { skip: 'Salto', reverse: 'Reversa', draw2: '+2', wild: 'Comodín', draw4: '+4' };
    const vLabel = vMap[card.value] || card.value;
    if (card.color === 'wild') return vLabel;
    return `${vLabel} ${COLOR_LABELS[card.color] || card.color}`;
  }

  assertTurn(playerId) {
    if (this.phase !== 'playing') throw new Error('La partida ya terminó.');
    if (this.currentPlayer.id !== playerId) throw new Error('No es tu turno.');
  }

  drawRaw() {
    if (this.deck.length === 0) {
      if (this.discard.length <= 1) {
        return { id: `c_extra_${Math.random().toString(36).slice(2, 7)}`, color: 'red', value: '1', type: 'number' };
      }
      const top = this.discard.pop();
      this.deck = shuffle(this.discard.map((c) => ({ ...c })));
      this.discard = [top];
      this.addLog('🔁 Mazo barajado desde el descarte.', 'info');
    }
    return this.deck.pop();
  }

  canPlayCard(card) {
    if (!card) return false;
    if (card.color === 'wild') return true;
    const top = this.topCard;
    return card.color === this.currentColor || card.value === top.value;
  }

  nextIndex(steps = 1) {
    const n = this.players.length;
    return ((this.currentPlayerIndex + this.direction * steps) % n + n) % n;
  }

  playCard(playerId, cardId, chosenColor = null) {
    this.assertTurn(playerId);
    const p = this.currentPlayer;
    const idx = p.hand.findIndex((c) => c.id === cardId);
    if (idx === -1) throw new Error('Esa carta no está en tu mano.');
    const card = p.hand[idx];
    if (!this.canPlayCard(card)) throw new Error('Esa carta no coincide en color ni símbolo.');
    if (this.drawnCardId && this.drawnCardId !== card.id) {
      throw new Error('Después de robar, solo puedes jugar la carta recién robada o pasar.');
    }

    if (card.color === 'wild') {
      if (!COLORS.includes(chosenColor)) {
        throw new Error('Elige un color válido para el comodín.');
      }
    }

    p.hand.splice(idx, 1);
    this.discard.push(card);
    this.currentColor = card.color === 'wild' ? chosenColor : card.color;
    this.drawnCardId = null;

    if (p.hand.length > 1) p.saidLast = false;

    const colorNote = card.color === 'wild' ? ` → ${COLOR_LABELS[chosenColor]}` : '';
    this.addLog(`🎴 ${p.name} jugó ${this.formatCard(card)}${colorNote}.`, 'play');

    if (p.hand.length === 0) {
      this.phase = 'finished';
      this.winnerId = p.id;
      this.addLog(`🏆 ¡${p.name} se quedó sin cartas y ganó la partida!`, 'bonus');
      return;
    }

    let step = 1;
    if (card.value === 'reverse') {
      this.direction *= -1;
      if (this.players.length === 2) step = 2;
      this.addLog('⇄ ¡Sentido invertido!', 'action');
    } else if (card.value === 'skip') {
      const skipped = this.players[this.nextIndex(1)];
      step = 2;
      this.addLog(`⊘ ${skipped.name} pierde su turno.`, 'action');
    } else if (card.value === 'draw2') {
      const target = this.players[this.nextIndex(1)];
      target.hand.push(this.drawRaw(), this.drawRaw());
      target.saidLast = false;
      step = 2;
      this.addLog(`+2 ¡${target.name} roba 2 cartas y pierde turno!`, 'action');
    } else if (card.value === 'draw4') {
      const target = this.players[this.nextIndex(1)];
      for (let i = 0; i < 4; i++) target.hand.push(this.drawRaw());
      target.saidLast = false;
      step = 2;
      this.addLog(`+4 ¡${target.name} roba 4 cartas y pierde turno!`, 'action');
    }

    this.turnNumber++;
    this.currentPlayerIndex = this.nextIndex(step);
  }

  drawCard(playerId) {
    this.assertTurn(playerId);
    if (this.drawnCardId) throw new Error('Ya robaste una carta este turno.');
    const p = this.currentPlayer;
    const card = this.drawRaw();
    p.hand.push(card);
    p.saidLast = false;

    if (this.canPlayCard(card)) {
      this.drawnCardId = card.id;
      this.addLog(`📥 ${p.name} robó 1 carta (puede jugarla o pasar).`, 'info');
      return { card, playable: true };
    }

    this.addLog(`📥 ${p.name} robó 1 carta y pasó.`, 'info');
    this.drawnCardId = null;
    this.turnNumber++;
    this.currentPlayerIndex = this.nextIndex(1);
    return { card, playable: false };
  }

  passAfterDraw(playerId) {
    this.assertTurn(playerId);
    if (!this.drawnCardId) throw new Error('Primero debes robar una carta.');
    this.drawnCardId = null;
    this.turnNumber++;
    this.currentPlayerIndex = this.nextIndex(1);
  }

  callLast(playerId) {
    const p = this.getPlayer(playerId);
    if (!p) throw new Error('Jugador no encontrado.');
    if (p.hand.length > 2) throw new Error('Solo puedes gritar ¡Última! cuando te queden 1 o 2 cartas.');
    p.saidLast = true;
    this.addLog(`📣 ¡${p.name} gritó "¡ÚLTIMA!"!`, 'bonus');
  }

  catchForgotLast(callerId, targetId) {
    const caller = this.getPlayer(callerId);
    const target = this.getPlayer(targetId);
    if (!caller || !target) throw new Error('Jugador no encontrado.');
    if (target.id === caller.id) throw new Error('No puedes atraparte a ti mismo.');
    if (target.hand.length !== 1 || target.saidLast) {
      throw new Error('Ese jugador no olvidó decir ¡Última!');
    }
    target.hand.push(this.drawRaw(), this.drawRaw());
    target.saidLast = false;
    this.addLog(`🚨 ¡${caller.name} atrapó a ${target.name} sin decir ¡Última! (+2 cartas).`, 'action');
  }

  // Bot AI helper
  chooseBotColor(bot) {
    const counts = { red: 0, blue: 0, green: 0, yellow: 0 };
    for (const c of bot.hand) {
      if (COLORS.includes(c.color)) counts[c.color]++;
    }
    return COLORS.reduce((best, c) => (counts[c] > counts[best] ? c : best), 'red');
  }

  takeBotTurn(botId) {
    const bot = this.getPlayer(botId);
    if (!bot || this.currentPlayer.id !== botId || this.phase !== 'playing') return;

    // Catch any rival who forgot ¡Última!
    for (const other of this.players) {
      if (other.id !== botId && other.hand.length === 1 && !other.saidLast && Math.random() < 0.85) {
        try { this.catchForgotLast(botId, other.id); } catch (_e) { /* ignore */ }
      }
    }

    if (bot.hand.length === 2) bot.saidLast = true;

    const playable = bot.hand.filter((c) => this.canPlayCard(c) && (!this.drawnCardId || c.id === this.drawnCardId));
    if (playable.length > 0) {
      const nextP = this.players[this.nextIndex(1)];
      const nextDanger = nextP && nextP.id !== botId && nextP.hand.length <= 2;
      const colorCounts = { red: 0, blue: 0, green: 0, yellow: 0 };
      for (const c of bot.hand) {
        if (COLORS.includes(c.color)) colorCounts[c.color]++;
      }

      const scored = playable.map((c) => {
        let s = 0;
        if (c.color === 'wild') {
          s = nextDanger && c.value === 'wild4' ? 45 : -20;
          if (c.value === 'wild4') s -= 5;
        } else {
          s += (colorCounts[c.color] || 0) * 3;
          if (c.type === 'action') {
            if (nextDanger) s += (c.value === 'draw2' ? 50 : 38);
            else s += 12;
          } else {
            s += Number(c.value) || 0;
          }
        }
        return { c, s };
      }).sort((a, b) => b.s - a.s);

      const preferred = scored[0].c;
      const chosen = preferred.color === 'wild' ? this.chooseBotColor(bot) : null;
      this.playCard(botId, preferred.id, chosen);
      return;
    }

    if (!this.drawnCardId) {
      const res = this.drawCard(botId);
      if (res.playable && this.currentPlayer.id === botId) {
        const chosen = res.card.color === 'wild' ? this.chooseBotColor(bot) : null;
        this.playCard(botId, res.card.id, chosen);
      }
    } else {
      this.passAfterDraw(botId);
    }
  }

  getStateFor(viewerId) {
    const isFinished = this.phase === 'finished';
    return {
      phase: this.phase,
      turnNumber: this.turnNumber,
      direction: this.direction,
      currentPlayerId: this.currentPlayer.id,
      currentColor: this.currentColor,
      topCard: this.topCard,
      deckCount: this.deck.length,
      drawnCardId: this.currentPlayer.id === viewerId ? this.drawnCardId : null,
      winnerId: this.winnerId,
      logs: this.logs.slice(-30),
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        isBot: p.isBot,
        color: p.color,
        cardCount: p.hand.length,
        saidLast: p.saidLast,
        hand: (p.id === viewerId || isFinished) ? p.hand : null
      }))
    };
  }
}

module.exports = {
  CartasGame,
  COLORS,
  COLOR_LABELS,
  AVATAR_COLORS
};
