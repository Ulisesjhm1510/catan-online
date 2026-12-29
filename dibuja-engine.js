'use strict';

// Authoritative multiplayer drawing & guessing game: "Dibuja y Adivina" (2-8 players)

const AVATAR_COLORS = [
  { id: 'amber', hex: '#fbbf24', name: 'Ámbar' },
  { id: 'sky', hex: '#38bdf8', name: 'Cielo' },
  { id: 'rose', hex: '#fb7185', name: 'Coral' },
  { id: 'emerald', hex: '#34d399', name: 'Esmeralda' },
  { id: 'violet', hex: '#c084fc', name: 'Violeta' },
  { id: 'orange', hex: '#fb923c', name: 'Naranja' },
  { id: 'teal', hex: '#2dd4bf', name: 'Turquesa' },
  { id: 'lime', hex: '#a3e635', name: 'Lima' }
];

const WORD_BANK = [
  'gato', 'perro', 'casa', 'sol', 'luna', 'arbol', 'playa', 'montana', 'pizza', 'hamburguesa',
  'helado', 'pastel', 'cafe', 'avion', 'barco', 'bicicleta', 'cohete', 'tren', 'auto', 'camion',
  'estrella', 'nube', 'lluvia', 'arcoiris', 'volcan', 'isla', 'castillo', 'puente', 'faro', 'reloj',
  'guitarra', 'piano', 'tambor', 'microfono', 'camara', 'telefono', 'computadora', 'robot', 'alien', 'fantasma',
  'dragon', 'dinosaurio', 'elefante', 'jirafa', 'pinguino', 'tiburon', 'pulpo', 'mariposa', 'abeja', 'tortuga',
  'león', 'tigre', 'mono', 'conejo', 'serpiente', 'rana', 'ballena', 'delfin', 'aguila', 'buho',
  'manzana', 'banana', 'sandia', 'fresa', 'uvas', 'naranja', 'limon', 'piña', 'zanahoria', 'tomate',
  'sombrero', 'corona', 'gafas', 'zapato', 'paraguas', 'mochila', 'llave', 'candado', 'espada', 'escudo',
  'futbol', 'baloncesto', 'tenis', 'natacion', 'patineta', 'trofeo', 'medalla', 'dados', 'ajedrez', 'globo',
  'fuego', 'agua', 'hielo', 'rayo', 'nieve', 'cactus', 'flor', 'rosa', 'girasol', 'hongo',
  'pirata', 'astronauta', 'bombero', 'doctor', 'cocinero', 'mago', 'payaso', 'ninja', 'rey', 'princesa',
  'hospital', 'escuela', 'cine', 'circo', 'museo', 'estadio', 'parque', 'biblioteca', 'supermercado', 'granja',
  // Expanded variety (+125 words)
  'arepa', 'empanada', 'taco', 'sushi', 'dona', 'queso', 'huevo', 'pan', 'pollo', 'pescado',
  'palomitas', 'chocolate', 'galleta', 'caramelo', 'sanduche', 'sopa', 'ensalada', 'aguacate', 'mango', 'cereza',
  'palmera', 'cascada', 'desierto', 'cueva', 'bosque', 'rio', 'lago', 'iceberg', 'tornado', 'cometa',
  'planeta', 'saturno', 'telescopio', 'brujula', 'mapa', 'tesoro', 'ancla', 'submarino', 'helicoptero', 'motocicleta',
  'ambulancia', 'tractor', 'velero', 'canoa', 'globo aerostatico', 'teleferico', 'semaforo', 'carretera', 'tunel', 'molino',
  'piramide', 'iglu', 'carpa', 'rascacielos', 'iglesia', 'fuente', 'columpio', 'tobogan', 'piscina', 'fogata',
  'cocodrilo', 'hipopotamo', 'rinoceronte', 'canguro', 'koala', 'panda', 'zorro', 'lobo', 'oso', 'caballo',
  'vaca', 'cerdo', 'oveja', 'gallina', 'pato', 'flamenco', 'loro', 'colibri', 'murcielago', 'ardilla',
  'cangrejo', 'estrella de mar', 'medusa', 'caballito de mar', 'caracol', 'araña', 'escorpion', 'hormiga', 'mariquita', 'camello',
  'violin', 'trompeta', 'flauta', 'bateria', 'audifonos', 'altavoz', 'televisor', 'control', 'teclado', 'raton',
  'linterna', 'vela', 'bombillo', 'imán', 'tijeras', 'martillo', 'serrucho', 'escalera', 'escoba', 'cepillo',
  'espejo', 'cama', 'silla', 'mesa', 'sofa', 'nevera', 'horno', 'sarten', 'taza', 'botella',
  'diamante', 'anillo', 'collar', 'bandera', 'carta', 'regalo', 'piñata', 'mascara', 'vampiro', 'momia',
  'sirena', 'unicornio', 'superheroe', 'vaquero', 'detective', 'cientifico', 'pintor', 'boxeador', 'surfista', 'arquero'
];

function normalizeText(s) {
  return String(s || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9ñ ]/g, '')
    .replace(/\s+/g, ' ');
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

class DibujaGame {
  constructor(playersInput, totalRounds = 3) {
    const ordered = shuffle([...playersInput]);
    this.players = ordered.map((p, idx) => ({
      id: p.id,
      name: p.name,
      isBot: Boolean(p.isBot),
      color: p.color || AVATAR_COLORS[idx % AVATAR_COLORS.length],
      score: 0
    }));
    this.totalRounds = Math.max(1, Math.min(5, Number(totalRounds) || 3));
    this.roundNumber = 1;
    this.drawerIndex = 0;
    this.wordPool = shuffle(WORD_BANK);
    this.currentWord = '';
    this.roundSeconds = 65;
    this.roundEndsAt = null;
    this.phase = 'drawing'; // 'drawing' | 'round_end' | 'finished'
    this.guessedIds = new Set();
    this.strokes = []; // [{ x0, y0, x1, y1, color, size }]
    this.winnerId = null;
    this.logs = [];

    this.addLog(`🎨 ¡Comienza Dibuja y Adivina! (${this.totalRounds} rondas)`, 'turn');
    this.addLog(`🎲 Orden aleatorio de dibujantes: ${this.players.map((p) => p.name).join(' → ')}.`, 'turn');
    this.startTurn();
  }

  get currentDrawer() {
    return this.players[this.drawerIndex];
  }

  addLog(text, type = 'info') {
    this.logs.push({ text, type, at: Date.now() });
    if (this.logs.length > 60) this.logs.shift();
  }

  nextWord() {
    if (this.wordPool.length === 0) this.wordPool = shuffle(WORD_BANK);
    return this.wordPool.pop();
  }

  startTurn() {
    this.currentWord = this.nextWord();
    this.guessedIds = new Set();
    this.strokes = [];
    this.phase = 'drawing';
    this.roundEndsAt = Date.now() + this.roundSeconds * 1000;
    this.addLog(`✏️ Ronda ${this.roundNumber}/${this.totalRounds}: dibuja ${this.currentDrawer.name}.`, 'turn');
  }

  addStroke(playerId, stroke) {
    if (this.phase !== 'drawing') return false;
    if (this.currentDrawer.id !== playerId) return false;
    if (!stroke) return false;
    const clean = {
      x0: Math.max(0, Math.min(1, Number(stroke.x0) || 0)),
      y0: Math.max(0, Math.min(1, Number(stroke.y0) || 0)),
      x1: Math.max(0, Math.min(1, Number(stroke.x1) || 0)),
      y1: Math.max(0, Math.min(1, Number(stroke.y1) || 0)),
      color: String(stroke.color || '#111827').slice(0, 24),
      size: Math.max(1, Math.min(40, Number(stroke.size) || 4))
    };
    this.strokes.push(clean);
    if (this.strokes.length > 3500) this.strokes.shift();
    return clean;
  }

  clearCanvas(playerId) {
    if (this.phase !== 'drawing') return false;
    if (this.currentDrawer.id !== playerId) return false;
    this.strokes = [];
    return true;
  }

  submitGuess(playerId, rawText) {
    const text = String(rawText || '').trim().slice(0, 120);
    if (!text) return { matched: false };
    if (this.phase !== 'drawing') return { matched: false, chatText: text };
    if (playerId === this.currentDrawer.id) return { matched: false, blockedDrawer: true };
    if (this.guessedIds.has(playerId)) return { matched: false, chatText: text };

    const normGuess = normalizeText(text);
    const normWord = normalizeText(this.currentWord);
    if (normGuess === normWord) {
      this.guessedIds.add(playerId);
      const gu = this.players.find((p) => p.id === playerId);
      const remRatio = Math.max(0.15, Math.min(1, (this.roundEndsAt - Date.now()) / (this.roundSeconds * 1000)));
      const pts = Math.round(50 + remRatio * 100);
      if (gu) gu.score += pts;
      this.currentDrawer.score += 35;
      this.addLog(`🎉 ¡${gu ? gu.name : 'Jugador'} adivinó la palabra! (+${pts} pts)`, 'bonus');

      const guessersTotal = this.players.filter((p) => p.id !== this.currentDrawer.id && !p.isBot).length;
      if (this.guessedIds.size >= Math.max(1, guessersTotal)) {
        this.endTurn('¡Todos adivinaron!');
      }
      return { matched: true, points: pts };
    }
    return { matched: false, chatText: text };
  }

  endTurn(reason = 'Se acabó el tiempo.') {
    if (this.phase !== 'drawing') return;
    this.phase = 'round_end';
    this.roundEndsAt = null;
    this.addLog(`🔎 ${reason} La palabra era: "${this.currentWord.toUpperCase()}".`, 'info');
  }

  advanceTurn() {
    if (this.phase === 'finished') return;
    this.drawerIndex += 1;
    if (this.drawerIndex >= this.players.length) {
      this.drawerIndex = 0;
      this.roundNumber += 1;
    }
    if (this.roundNumber > this.totalRounds) {
      this.phase = 'finished';
      const sorted = [...this.players].sort((a, b) => b.score - a.score);
      this.winnerId = sorted[0] ? sorted[0].id : null;
      this.addLog(`🏆 ¡Fin del juego! Ganador: ${sorted[0].name} (${sorted[0].score} pts).`, 'bonus');
      return;
    }
    this.startTurn();
  }

  getMaskedWord() {
    return this.currentWord
      .split('')
      .map((ch) => (ch === ' ' ? '  ' : '_'))
      .join(' ');
  }

  getStateFor(viewerId) {
    const isDrawer = this.currentDrawer && this.currentDrawer.id === viewerId;
    const reveal = isDrawer || this.phase !== 'drawing' || this.guessedIds.has(viewerId);
    return {
      phase: this.phase,
      roundNumber: this.roundNumber,
      totalRounds: this.totalRounds,
      drawerId: this.currentDrawer ? this.currentDrawer.id : null,
      currentPlayerId: this.currentDrawer ? this.currentDrawer.id : null,
      wordDisplay: reveal ? this.currentWord.toUpperCase() : this.getMaskedWord(),
      wordLength: this.currentWord.replace(/\s/g, '').length,
      roundEndsAt: this.roundEndsAt,
      serverNow: Date.now(),
      guessedIds: [...this.guessedIds],
      strokes: this.strokes,
      winnerId: this.winnerId,
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        isBot: p.isBot,
        color: p.color,
        score: p.score,
        guessed: this.guessedIds.has(p.id)
      })),
      logs: this.logs.slice(-40)
    };
  }
}

module.exports = {
  DibujaGame,
  AVATAR_COLORS
};
