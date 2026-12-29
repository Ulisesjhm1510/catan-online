'use strict';

// Authoritative 9-Hole Mini Golf room & scoreboard engine: "Golfito Pro" (1-4 players)

const AVATAR_COLORS = [
  { id: 'emerald', hex: '#34d399', name: 'Verde' },
  { id: 'sky', hex: '#38bdf8', name: 'Cielo' },
  { id: 'amber', hex: '#fbbf24', name: 'Oro' },
  { id: 'rose', hex: '#fb7185', name: 'Coral' }
];

// 9 handcrafted holes in normalized 800x460 coordinates
const HOLES = [
  {
    num: 1, name: 'Pradera Clásica', par: 2,
    tee: { x: 130, y: 230 }, cup: { x: 670, y: 230 },
    walls: [
      { x: 380, y: 120, w: 28, h: 120 }
    ],
    sand: [], water: []
  },
  {
    num: 2, name: 'El Rebote', par: 2,
    tee: { x: 120, y: 340 }, cup: { x: 680, y: 120 },
    walls: [
      { x: 300, y: 190, w: 220, h: 26 },
      { x: 520, y: 20, w: 26, h: 196 }
    ],
    sand: [{ x: 420, y: 310, r: 44 }], water: []
  },
  {
    num: 3, name: 'Puente del Lago', par: 3,
    tee: { x: 110, y: 230 }, cup: { x: 690, y: 230 },
    walls: [
      { x: 350, y: 20, w: 100, h: 155 },
      { x: 350, y: 285, w: 100, h: 155 }
    ],
    sand: [],
    water: [
      { x: 355, y: 25, w: 90, h: 145 },
      { x: 355, y: 290, w: 90, h: 145 }
    ]
  },
  {
    num: 4, name: 'Zig-Zag', par: 3,
    tee: { x: 100, y: 110 }, cup: { x: 700, y: 350 },
    walls: [
      { x: 260, y: 20, w: 26, h: 270 },
      { x: 510, y: 170, w: 26, h: 270 }
    ],
    sand: [{ x: 395, y: 230, r: 42 }], water: []
  },
  {
    num: 5, name: 'Dunas Doradas', par: 3,
    tee: { x: 120, y: 230 }, cup: { x: 680, y: 230 },
    walls: [
      { x: 390, y: 170, w: 24, h: 120 }
    ],
    sand: [
      { x: 310, y: 130, r: 52 },
      { x: 310, y: 330, r: 52 },
      { x: 520, y: 230, r: 55 }
    ],
    water: []
  },
  {
    num: 6, name: 'Isla Central', par: 3,
    tee: { x: 110, y: 360 }, cup: { x: 690, y: 100 },
    walls: [
      { x: 320, y: 150, w: 160, h: 160 }
    ],
    sand: [{ x: 610, y: 280, r: 45 }],
    water: [{ x: 330, y: 160, w: 140, h: 140 }]
  },
  {
    num: 7, name: 'El Laberinto', par: 4,
    tee: { x: 100, y: 370 }, cup: { x: 700, y: 90 },
    walls: [
      { x: 220, y: 140, w: 24, h: 300 },
      { x: 400, y: 20, w: 24, h: 290 },
      { x: 575, y: 150, w: 24, h: 290 }
    ],
    sand: [{ x: 495, y: 360, r: 38 }], water: []
  },
  {
    num: 8, name: 'Doble Barrera', par: 3,
    tee: { x: 110, y: 230 }, cup: { x: 690, y: 230 },
    walls: [
      { x: 290, y: 90, w: 24, h: 130 },
      { x: 290, y: 280, w: 24, h: 110 },
      { x: 500, y: 20, w: 24, h: 160 },
      { x: 500, y: 240, w: 24, h: 140 }
    ],
    sand: [{ x: 400, y: 230, r: 46 }], water: []
  },
  {
    num: 9, name: 'Gran Final', par: 4,
    tee: { x: 100, y: 230 }, cup: { x: 700, y: 230 },
    walls: [
      { x: 270, y: 120, w: 26, h: 220 },
      { x: 520, y: 20, w: 26, h: 155 },
      { x: 520, y: 285, w: 26, h: 155 }
    ],
    sand: [{ x: 410, y: 110, r: 42 }, { x: 410, y: 350, r: 42 }],
    water: [{ x: 385, y: 190, w: 56, h: 80 }]
  }
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const MAX_STROKES = 8;
const HOLE_TIME_MS = 45000;

class GolfGame {
  constructor(playersInput, opts = {}) {
    const ordered = shuffle([...playersInput]);
    this.holes = HOLES;
    this.holeIndex = 0;
    this.botLevel = ['easy', 'medium', 'hard'].includes(opts.botLevel) ? opts.botLevel : 'medium';
    this.phase = 'playing'; // 'playing' | 'finished'
    this.winnerId = null;
    this.logs = [];
    this.maxStrokes = MAX_STROKES;
    this.holeEndsAt = Date.now() + HOLE_TIME_MS;

    const firstHole = HOLES[0];
    this.players = ordered.map((p, idx) => ({
      id: p.id,
      name: p.name,
      isBot: Boolean(p.isBot),
      color: p.color || AVATAR_COLORS[idx % AVATAR_COLORS.length],
      scores: Array(HOLES.length).fill(null),
      totalStrokes: 0,
      strokesThisHole: 0,
      finishedHole: false,
      ball: { x: firstHole.tee.x, y: firstHole.tee.y + (idx - 1) * 4, vx: 0, vy: 0, sunk: false }
    }));

    this.addLog('⛳ ¡Comienza Golfito Pro! Todos juegan a la vez (máx. 8 golpes · 45s por hoyo).', 'turn');
  }

  addLog(text, type = 'info') {
    this.logs.push({ text, type, at: Date.now() });
    if (this.logs.length > 60) this.logs.shift();
  }

  updateBall(playerId, { x, y, vx, vy, strokes }) {
    if (this.phase !== 'playing') return;
    const p = this.players.find((pl) => pl.id === playerId);
    if (!p || p.finishedHole) return;
    if (Number.isFinite(x) && Number.isFinite(y)) {
      p.ball.x = Math.max(20, Math.min(780, Number(x)));
      p.ball.y = Math.max(20, Math.min(440, Number(y)));
    }
    if (Number.isFinite(vx)) p.ball.vx = Number(vx);
    if (Number.isFinite(vy)) p.ball.vy = Number(vy);
    if (Number.isFinite(strokes)) p.strokesThisHole = Math.max(0, Math.min(MAX_STROKES, Math.floor(Number(strokes))));
  }

  _advanceHoleOrFinish() {
    if (this.holeIndex + 1 >= this.holes.length) {
      this.phase = 'finished';
      const sorted = [...this.players].sort((a, b) => a.totalStrokes - b.totalStrokes);
      this.winnerId = sorted[0] ? sorted[0].id : null;
      this.addLog(`🏆 ¡Torneo finalizado! Ganador: ${sorted[0].name} (${sorted[0].totalStrokes} golpes).`, 'bonus');
    } else {
      this.holeIndex += 1;
      const nextHole = this.holes[this.holeIndex];
      this.holeEndsAt = Date.now() + HOLE_TIME_MS;
      this.players.forEach((pl, idx) => {
        pl.finishedHole = false;
        pl.strokesThisHole = 0;
        pl.ball = { x: nextHole.tee.x, y: nextHole.tee.y + (idx - 1) * 4, vx: 0, vy: 0, sunk: false };
      });
      this.addLog(`➡️ Hoyo ${nextHole.num}: ${nextHole.name} (Par ${nextHole.par}).`, 'turn');
    }
  }

  forceHoleTimeout() {
    if (this.phase !== 'playing') return false;
    const hole = this.holes[this.holeIndex];
    for (const p of this.players) {
      if (!p.finishedHole) {
        const s = MAX_STROKES;
        p.scores[this.holeIndex] = s;
        p.totalStrokes = p.scores.reduce((acc, v) => acc + (v || 0), 0);
        p.finishedHole = true;
        p.ball.sunk = true;
        this.addLog(`⏱️ Tiempo agotado para ${p.name} en Hoyo ${hole.num} (+${s}).`, 'info');
      }
    }
    this._advanceHoleOrFinish();
    return true;
  }

  submitHoleScore(playerId, strokes) {
    if (this.phase !== 'playing') return;
    const p = this.players.find((x) => x.id === playerId);
    if (!p || p.finishedHole) return;
    const s = Math.max(1, Math.min(MAX_STROKES, Math.floor(Number(strokes) || 1)));
    const hole = this.holes[this.holeIndex];
    p.scores[this.holeIndex] = s;
    p.strokesThisHole = s;
    p.totalStrokes = p.scores.reduce((acc, v) => acc + (v || 0), 0);
    p.finishedHole = true;
    p.ball.sunk = true;

    const diff = s - hole.par;
    const tag = s === 1 ? '¡HOYO EN UNO! 🏌️‍♂️' : (diff <= -2 ? 'Eagle' : (diff === -1 ? 'Birdie' : (diff === 0 ? 'Par' : `+${diff}`)));
    this.addLog(`⛳ ${p.name} completó Hoyo ${hole.num} en ${s} golpe${s === 1 ? '' : 's'} (${tag}).`, diff <= 0 ? 'bonus' : 'play');

    // Auto-resolve any bots on this hole scaled by botLevel (easy / medium / hard)
    for (const bot of this.players) {
      if (bot.isBot && !bot.finishedHole) {
        const hazardMod = (hole.water.length > 0 ? 0.14 : 0) + (hole.sand.length > 1 ? 0.08 : 0);
        const roll = Math.random() + hazardMod;
        let delta = 0;
        if (this.botLevel === 'easy') {
          if (roll < 0.25) delta = 1;
          else if (roll < 0.72) delta = 2;
          else delta = 3;
        } else if (this.botLevel === 'medium') {
          if (roll < 0.10 && hole.par >= 2) delta = -1;
          else if (roll < 0.50) delta = 0;
          else if (roll < 0.85) delta = 1;
          else delta = 2;
        } else {
          if (roll < 0.32 && hole.par >= 2) delta = -1;
          else if (roll < 0.86) delta = 0;
          else delta = 1;
        }
        const botS = Math.max(1, Math.min(MAX_STROKES, hole.par + delta));
        bot.scores[this.holeIndex] = botS;
        bot.strokesThisHole = botS;
        bot.totalStrokes = bot.scores.reduce((acc, v) => acc + (v || 0), 0);
        bot.finishedHole = true;
        bot.ball.sunk = true;
        this.addLog(`🤖 ${bot.name} terminó Hoyo ${hole.num} en ${botS} golpe${botS === 1 ? '' : 's'}.`, 'info');
      }
    }

    if (this.players.every((pl) => pl.finishedHole)) {
      this._advanceHoleOrFinish();
    }
  }

  getBallsSnapshot() {
    return this.players.map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color.hex || p.color,
      strokesThisHole: p.strokesThisHole,
      finishedHole: p.finishedHole,
      x: p.ball.x,
      y: p.ball.y,
      vx: p.ball.vx,
      vy: p.ball.vy,
      sunk: p.ball.sunk
    }));
  }

  getStateFor(viewerId) {
    return {
      phase: this.phase,
      holeIndex: this.holeIndex,
      totalHoles: this.holes.length,
      hole: this.holes[this.holeIndex],
      totalPar: this.holes.reduce((s, h) => s + h.par, 0),
      maxStrokes: this.maxStrokes,
      holeEndsAt: this.holeEndsAt,
      now: Date.now(),
      winnerId: this.winnerId,
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        isBot: p.isBot,
        color: p.color,
        scores: p.scores,
        totalStrokes: p.totalStrokes,
        strokesThisHole: p.strokesThisHole,
        finishedHole: p.finishedHole,
        ball: p.ball,
        isMe: p.id === viewerId
      })),
      logs: this.logs.slice(-40)
    };
  }
}

module.exports = {
  GolfGame,
  HOLES,
  AVATAR_COLORS,
  MAX_STROKES,
  HOLE_TIME_MS
};
