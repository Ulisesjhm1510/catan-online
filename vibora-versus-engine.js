'use strict';

// Server-authoritative Víbora Retro Versus (Survival: last snake alive / longest survival wins)

const AVATAR_COLORS = [
  { id: 'green', hex: '#4ade80', name: 'Verde' },
  { id: 'sky', hex: '#38bdf8', name: 'Cielo' },
  { id: 'amber', hex: '#fbbf24', name: 'Oro' },
  { id: 'rose', hex: '#fb7185', name: 'Coral' },
  { id: 'violet', hex: '#c084fc', name: 'Violeta' },
  { id: 'orange', hex: '#fb923c', name: 'Naranja' }
];

class ViboraVersusGame {
  constructor(playersInput, opts = {}) {
    this.speed = ['slow', 'normal', 'turbo'].includes(opts.speed) ? opts.speed : 'normal';
    this.wallMode = opts.wallMode === 'wrap' ? 'wrap' : 'classic';
    this.phase = 'playing'; // 'playing' | 'finished'
    this.startAt = Date.now() + 2600; // synced start countdown
    this.winnerId = null;
    this.logs = [];

    this.players = playersInput.map((p, idx) => ({
      id: p.id,
      name: p.name,
      isBot: false,
      color: p.color || AVATAR_COLORS[idx % AVATAR_COLORS.length],
      alive: true,
      score: 0,
      survivedMs: 0,
      diedAt: null
    }));

    this.addLog('⚔️ ¡Modo Supervivencia Víbora Retro! Sobrevive más tiempo que tus rivales.', 'turn');
  }

  addLog(text, type = 'info') {
    this.logs.push({ text, type, at: Date.now() });
    if (this.logs.length > 40) this.logs.shift();
  }

  updatePlayer(playerId, { score, alive, survivedMs }) {
    if (this.phase !== 'playing') return;
    const p = this.players.find((x) => x.id === playerId);
    if (!p || !p.alive) return;

    p.score = Math.max(0, Math.min(20000, Math.floor(Number(score) || 0)));
    const elapsed = Math.max(0, Date.now() - this.startAt);
    p.survivedMs = Math.max(p.survivedMs, Math.floor(Number(survivedMs) || elapsed));

    if (alive === false) {
      p.alive = false;
      p.diedAt = Date.now();
      const sec = Math.round(p.survivedMs / 1000);
      this.addLog(`💀 ${p.name} chocó tras ${sec}s (${p.score} pts).`, 'info');

      const survivors = this.players.filter((x) => x.alive);
      if (this.players.length > 1 && survivors.length === 1) {
        const win = survivors[0];
        win.survivedMs = Math.max(win.survivedMs, Date.now() - this.startAt);
        this.phase = 'finished';
        this.winnerId = win.id;
        this.addLog(`🏆 ¡${win.name} sobrevivió último y ganó la partida (${win.score} pts)!`, 'bonus');
      } else if (survivors.length === 0) {
        const sorted = [...this.players].sort((a, b) => b.survivedMs - a.survivedMs || b.score - a.score);
        this.phase = 'finished';
        this.winnerId = sorted[0] ? sorted[0].id : null;
        if (sorted[0]) {
          this.addLog(`🏆 ¡${sorted[0].name} ganó con ${Math.round(sorted[0].survivedMs / 1000)}s (${sorted[0].score} pts)!`, 'bonus');
        }
      }
    }
  }

  getStateFor(viewerId) {
    return {
      speed: this.speed,
      wallMode: this.wallMode,
      phase: this.phase,
      startAt: this.startAt,
      now: Date.now(),
      winnerId: this.winnerId,
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        alive: p.alive,
        score: p.score,
        survivedMs: p.alive ? Math.max(0, Date.now() - this.startAt) : p.survivedMs,
        isMe: p.id === viewerId
      })),
      logs: this.logs.slice(-30)
    };
  }
}

module.exports = { ViboraVersusGame, AVATAR_COLORS };
