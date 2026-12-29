'use strict';

const LUDO_COLORS = ['#ef4444', '#22c55e', '#eab308', '#3b82f6'];
const COLOR_NAMES = ['Rojo', 'Verde', 'Amarillo', 'Azul'];
const COLOR_KEYS = ['red', 'green', 'yellow', 'blue'];

// 52-cell outer loop start index for each seat color (Red, Green, Yellow, Blue)
const START_INDEX = [0, 13, 26, 39];
// Safe squares on the 52-cell outer loop (4 colored starts + 4 star squares)
const SAFE_TRACK_SQUARES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

function seatColorOrder(playerCount) {
  if (playerCount === 2) return [0, 2]; // Opposite corners: Red vs Yellow
  if (playerCount === 3) return [0, 1, 2];
  return [0, 1, 2, 3];
}

class LudoGame {
  constructor(players, options = {}) {
    if (!Array.isArray(players) || players.length < 2 || players.length > 4) {
      throw new Error('Ludo requiere entre 2 y 4 jugadores.');
    }
    this.botLevel = ['easy', 'medium', 'hard'].includes(options.botLevel) ? options.botLevel : 'medium';
    const order = seatColorOrder(players.length);

    this.players = players.map((p, idx) => {
      const colorIdx = order[idx];
      return {
        id: p.id,
        name: p.name,
        isBot: Boolean(p.isBot),
        colorIdx,
        colorKey: COLOR_KEYS[colorIdx],
        colorName: COLOR_NAMES[colorIdx],
        color: LUDO_COLORS[colorIdx],
        startTrack: START_INDEX[colorIdx],
        // 4 tokens: progress -1 = in yard, 0..50 = outer track, 51..55 = home column, 56 = finished
        tokens: [-1, -1, -1, -1]
      };
    });

    this.turnIndex = 0;
    this.phase = 'playing'; // 'playing' | 'finished'
    this.step = 'roll';     // 'roll' | 'move'
    this.dice = null;
    this.consecutiveSixes = 0;
    this.winnerId = null;
    this.winnerName = null;
    this.lastAction = null;
    this.log = [`🎲 ¡Comienza Ludo Clásico! Turno de ${this.players[0].name}.`];
  }

  get currentPlayer() {
    return this.players[this.turnIndex];
  }

  _pushLog(text) {
    this.log.push(text);
    if (this.log.length > 50) this.log.shift();
  }

  _trackPos(player, progress) {
    if (progress < 0 || progress > 50) return -1;
    return (player.startTrack + progress) % 52;
  }

  getLegalTokens(player, diceVal) {
    if (!player || !diceVal) return [];
    const legal = [];
    for (let i = 0; i < 4; i++) {
      const prog = player.tokens[i];
      if (prog === -1) {
        if (diceVal === 6) legal.push(i);
      } else if (prog >= 0 && prog < 56) {
        if (prog + diceVal <= 56) legal.push(i);
      }
    }
    return legal;
  }

  _advanceTurn() {
    this.turnIndex = (this.turnIndex + 1) % this.players.length;
    this.step = 'roll';
    this.dice = null;
    this.consecutiveSixes = 0;
  }

  rollDice(playerId) {
    if (this.phase !== 'playing') throw new Error('La partida ya terminó.');
    const player = this.currentPlayer;
    if (player.id !== playerId) throw new Error('No es tu turno.');
    if (this.step !== 'roll') throw new Error('Ya tiraste el dado; mueve una ficha.');

    const val = Math.floor(Math.random() * 6) + 1;
    this.dice = val;

    if (val === 6) {
      this.consecutiveSixes += 1;
      if (this.consecutiveSixes >= 3) {
        this.lastAction = { type: 'triple_six', playerId: player.id, dice: 6, at: Date.now() };
        this._pushLog(`⚡ ${player.name} sacó tres 6 seguidos y pierde el turno.`);
        this._advanceTurn();
        return { dice: val, forfeited: true, legalTokens: [] };
      }
    } else {
      this.consecutiveSixes = 0;
    }

    const legal = this.getLegalTokens(player, val);
    this.lastAction = { type: 'roll', playerId: player.id, dice: val, legalCount: legal.length, at: Date.now() };

    if (legal.length === 0) {
      this._pushLog(`🎲 ${player.name} sacó ${val} (sin jugadas posibles).`);
      this._advanceTurn();
      return { dice: val, noMoves: true, legalTokens: [] };
    }

    this.step = 'move';
    return { dice: val, legalTokens: legal };
  }

  moveToken(playerId, tokenIdx) {
    if (this.phase !== 'playing') throw new Error('La partida ya terminó.');
    const player = this.currentPlayer;
    if (player.id !== playerId) throw new Error('No es tu turno.');
    if (this.step !== 'move' || !this.dice) throw new Error('Primero tira el dado.');

    const idx = Number(tokenIdx);
    const legal = this.getLegalTokens(player, this.dice);
    if (!legal.includes(idx)) throw new Error('Esa ficha no se puede mover.');

    const diceVal = this.dice;
    const fromProg = player.tokens[idx];
    const toProg = fromProg === -1 ? 0 : fromProg + diceVal;
    player.tokens[idx] = toProg;

    let captured = null;
    let reachedHome = toProg === 56;
    let enteredBoard = fromProg === -1;

    // Check capture on outer track (non-safe squares only)
    if (toProg >= 0 && toProg <= 50) {
      const destTrack = this._trackPos(player, toProg);
      if (!SAFE_TRACK_SQUARES.has(destTrack)) {
        for (const opp of this.players) {
          if (opp.id === player.id) continue;
          for (let j = 0; j < 4; j++) {
            const oppProg = opp.tokens[j];
            if (oppProg >= 0 && oppProg <= 50 && this._trackPos(opp, oppProg) === destTrack) {
              opp.tokens[j] = -1;
              captured = { victimId: opp.id, victimName: opp.name, victimColor: opp.colorName, tokenIdx: j };
            }
          }
        }
      }
    }

    if (captured) {
      this._pushLog(`💥 ${player.name} sacó ${diceVal} y capturó a ${captured.victimName}! (+1 tiro extra)`);
    } else if (reachedHome) {
      const doneCount = player.tokens.filter((t) => t === 56).length;
      this._pushLog(`👑 ${player.name} llevó una ficha a la meta (${doneCount}/4)!`);
    } else if (enteredBoard) {
      this._pushLog(`🚀 ${player.name} sacó 6 y sacó una ficha al tablero.`);
    } else {
      this._pushLog(`🎲 ${player.name} sacó ${diceVal} y avanzó su ficha #${idx + 1}.`);
    }

    this.lastAction = {
      type: 'move',
      playerId: player.id,
      colorKey: player.colorKey,
      tokenIdx: idx,
      fromProg,
      toProg,
      dice: diceVal,
      captured,
      reachedHome,
      at: Date.now()
    };

    // Check win condition
    if (player.tokens.every((t) => t === 56)) {
      this.phase = 'finished';
      this.winnerId = player.id;
      this.winnerName = player.name;
      this.step = 'done';
      this._pushLog(`🏆 ¡${player.name} gana la partida de Ludo Clásico!`);
      return { won: true, captured, reachedHome };
    }

    // Bonus roll on 6, capture, or reaching home
    const bonusTurn = diceVal === 6 || Boolean(captured) || reachedHome;
    if (bonusTurn) {
      this.step = 'roll';
      this.dice = null;
      if (diceVal !== 6) this.consecutiveSixes = 0;
    } else {
      this._advanceTurn();
    }

    return { won: false, bonusTurn, captured, reachedHome };
  }

  _scoreBotMove(player, tokenIdx, diceVal) {
    const fromProg = player.tokens[tokenIdx];
    const toProg = fromProg === -1 ? 0 : fromProg + diceVal;
    let score = 0;

    if (toProg === 56) score += 120; // Finish token
    if (fromProg === -1) score += 65; // Leave yard on 6
    if (toProg >= 51 && fromProg <= 50) score += 75; // Enter safe home stretch

    const fromTrack = this._trackPos(player, fromProg);
    const toTrack = this._trackPos(player, toProg);

    // Check capture opportunity
    if (toTrack >= 0 && !SAFE_TRACK_SQUARES.has(toTrack)) {
      for (const opp of this.players) {
        if (opp.id === player.id) continue;
        for (const oppProg of opp.tokens) {
          if (oppProg >= 0 && oppProg <= 50 && this._trackPos(opp, oppProg) === toTrack) {
            score += 110 + oppProg * 0.6;
          }
        }
      }
    }

    if (this.botLevel === 'hard') {
      // Landing on a safe square is great
      if (toTrack >= 0 && SAFE_TRACK_SQUARES.has(toTrack)) score += 32;
      // Leaving a safe square when an enemy is close behind can be risky
      if (fromTrack >= 0 && SAFE_TRACK_SQUARES.has(fromTrack)) score -= 12;

      // Danger heuristic: count opponents 1..6 steps behind fromTrack vs toTrack
      const dangerAt = (trackPos) => {
        if (trackPos < 0 || SAFE_TRACK_SQUARES.has(trackPos)) return 0;
        let threats = 0;
        for (const opp of this.players) {
          if (opp.id === player.id) continue;
          for (const oppProg of opp.tokens) {
            if (oppProg >= 0 && oppProg <= 50) {
              const oppTrack = this._trackPos(opp, oppProg);
              const dist = (trackPos - oppTrack + 52) % 52;
              if (dist >= 1 && dist <= 6) threats += 1;
            }
          }
        }
        return threats;
      };
      score += dangerAt(fromTrack) * 28; // Escape danger
      score -= dangerAt(toTrack) * 24;   // Avoid moving into danger
    }

    // Prefer advancing further-along tokens slightly
    score += toProg * 0.45 + Math.random() * (this.botLevel === 'hard' ? 2 : 8);
    return score;
  }

  playBotStep() {
    if (this.phase !== 'playing' || !this.currentPlayer.isBot) return null;
    const player = this.currentPlayer;
    if (this.step === 'roll') {
      return this.rollDice(player.id);
    }
    const legal = this.getLegalTokens(player, this.dice);
    if (legal.length === 0) {
      this._advanceTurn();
      return null;
    }
    let chosen = legal[0];
    if (this.botLevel === 'easy') {
      chosen = legal[Math.floor(Math.random() * legal.length)];
    } else {
      let bestScore = -Infinity;
      for (const idx of legal) {
        const s = this._scoreBotMove(player, idx, this.dice);
        if (s > bestScore) {
          bestScore = s;
          chosen = idx;
        }
      }
    }
    return this.moveToken(player.id, chosen);
  }

  getStateFor(viewerId) {
    const cur = this.currentPlayer;
    const isYourTurn = this.phase === 'playing' && cur && cur.id === viewerId;
    const legalTokens = isYourTurn && this.step === 'move' ? this.getLegalTokens(cur, this.dice) : [];
    return {
      phase: this.phase,
      step: this.step,
      botLevel: this.botLevel,
      turnIndex: this.turnIndex,
      currentPlayerId: cur ? cur.id : null,
      currentPlayerName: cur ? cur.name : null,
      currentColorKey: cur ? cur.colorKey : null,
      dice: this.dice,
      consecutiveSixes: this.consecutiveSixes,
      legalTokens,
      winnerId: this.winnerId,
      winnerName: this.winnerName,
      lastAction: this.lastAction,
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        isBot: p.isBot,
        colorIdx: p.colorIdx,
        colorKey: p.colorKey,
        colorName: p.colorName,
        color: p.color,
        startTrack: p.startTrack,
        tokens: [...p.tokens],
        finished: p.tokens.filter((t) => t === 56).length
      })),
      log: this.log.slice(-30)
    };
  }
}

module.exports = {
  LudoGame,
  LUDO_COLORS,
  COLOR_KEYS,
  SAFE_TRACK_SQUARES
};
