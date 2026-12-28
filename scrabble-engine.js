'use strict';

// Load official Spanish word dictionary (normalized uppercase, accents stripped, Ñ preserved)
function normalizeWord(w) {
  return String(w || '')
    .trim()
    .toUpperCase()
    .replace(/Á/g, 'A')
    .replace(/É/g, 'E')
    .replace(/Í/g, 'I')
    .replace(/Ó/g, 'O')
    .replace(/Ú/g, 'U')
    .replace(/Ü/g, 'U');
}

// Official Spanish 2-letter words (excludes non-Spanish noise like IN, ET, etc.)
const OFFICIAL_2_LETTER_ES = [
  'AD', 'AH', 'AJ', 'AL', 'AR', 'AS', 'AX', 'AY', 'BE', 'CA', 'CE',
  'DA', 'DE', 'DI', 'DO', 'EA', 'EH', 'EL', 'EN', 'ES', 'EX', 'FA',
  'FE', 'FI', 'FU', 'GE', 'HA', 'HE', 'HI', 'ID', 'IR', 'JA', 'JE',
  'JI', 'JO', 'KA', 'LA', 'LE', 'LO', 'MA', 'ME', 'MI', 'NA', 'NE',
  'NI', 'NO', 'OA', 'OH', 'OI', 'OS', 'OX', 'PE', 'PI', 'RE', 'RO',
  'SE', 'SI', 'SO', 'SU', 'TA', 'TE', 'TI', 'TU', 'UF', 'UH', 'UN',
  'UY', 'VA', 'VE', 'VI', 'YA', 'YO'
];

const SPANISH_DICT = new Set(OFFICIAL_2_LETTER_ES);
try {
  const rawWords = require('an-array-of-spanish-words');
  for (let i = 0; i < rawWords.length; i++) {
    const w = normalizeWord(rawWords[i]);
    if (w.length >= 3 && w.length <= 15 && /^[A-ZÑ]+$/.test(w)) {
      SPANISH_DICT.add(w);
    }
  }
} catch (_e) {
  // Fallback handled gracefully if package missing
}

function isValidSpanishWord(word) {
  if (SPANISH_DICT.size === 0) return true;
  return SPANISH_DICT.has(normalizeWord(word));
}

// Official 15x15 Letras Cruzadas Board Bonus Layout
// TW = Triple Word, DW = Double Word, TL = Triple Letter, DL = Double Letter
const BOARD_SIZE = 15;

const TW_COORDS = [
  [0,0],[0,7],[0,14],[7,0],[7,14],[14,0],[14,7],[14,14]
];
const DW_COORDS = [
  [1,1],[2,2],[3,3],[4,4],[7,7],
  [1,13],[2,12],[3,11],[4,10],
  [13,1],[12,2],[11,3],[10,4],
  [13,13],[12,12],[11,11],[10,10]
];
const TL_COORDS = [
  [1,5],[1,9],[5,1],[5,5],[5,9],[5,13],
  [9,1],[9,5],[9,9],[9,13],[13,5],[13,9]
];
const DL_COORDS = [
  [0,3],[0,11],[2,6],[2,8],[3,0],[3,7],[3,14],
  [6,2],[6,6],[6,8],[6,12],[7,3],[7,11],
  [8,2],[8,6],[8,8],[8,12],[11,0],[11,7],[11,14],
  [12,6],[12,8],[14,3],[14,11]
];

function buildBonusGrid() {
  const grid = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));
  for (const [r, c] of TW_COORDS) grid[r][c] = 'TW';
  for (const [r, c] of DW_COORDS) grid[r][c] = 'DW';
  for (const [r, c] of TL_COORDS) grid[r][c] = 'TL';
  for (const [r, c] of DL_COORDS) grid[r][c] = 'DL';
  grid[7][7] = 'CENTER';
  return grid;
}

const BONUS_GRID = buildBonusGrid();

// Official Spanish Letras Cruzadas Distribution (100 tiles)
const SPANISH_TILES = [
  { letter: 'A', count: 12, points: 1 },
  { letter: 'E', count: 12, points: 1 },
  { letter: 'O', count: 9, points: 1 },
  { letter: 'I', count: 6, points: 1 },
  { letter: 'S', count: 6, points: 1 },
  { letter: 'N', count: 5, points: 1 },
  { letter: 'L', count: 5, points: 1 },
  { letter: 'R', count: 5, points: 1 },
  { letter: 'U', count: 5, points: 1 },
  { letter: 'T', count: 4, points: 1 },
  { letter: 'D', count: 5, points: 2 },
  { letter: 'G', count: 2, points: 2 },
  { letter: 'C', count: 4, points: 3 },
  { letter: 'B', count: 2, points: 3 },
  { letter: 'M', count: 2, points: 3 },
  { letter: 'P', count: 2, points: 3 },
  { letter: 'H', count: 2, points: 4 },
  { letter: 'F', count: 2, points: 4 },
  { letter: 'V', count: 2, points: 4 },
  { letter: 'Y', count: 1, points: 4 },
  { letter: 'Q', count: 1, points: 5 },
  { letter: 'J', count: 1, points: 8 },
  { letter: 'Ñ', count: 1, points: 8 },
  { letter: 'X', count: 1, points: 8 },
  { letter: 'Z', count: 1, points: 10 },
  { letter: '', count: 2, points: 0, blank: true }
];

const PLAYER_COLORS = [
  { id: 'sky', hex: '#38bdf8', name: 'Cielo' },
  { id: 'rose', hex: '#fb7185', name: 'Coral' },
  { id: 'emerald', hex: '#34d399', name: 'Esmeralda' },
  { id: 'amber', hex: '#fbbf24', name: 'Ámbar' }
];

// Curated common Spanish words for Bot AI play (uppercase, no accents)
const BOT_SPANISH_WORDS = [
  'CASA','SOL','MAR','PAN','LUZ','MESA','SILLA','AGUA','FUEGO','TIERRA',
  'AIRE','VIDA','AMOR','AMIGO','GATO','PERRO','FLOR','ARBOL','RIO','LAGO',
  'NUBE','LUNA','VIENTO','CAMINO','PUERTA','LIBRO','MAPA','JUEGO','MUNDO',
  'CIELO','NOCHE','DIA','TARDE','HORA','MANO','PIE','OJO','BOCA','PELO',
  'ROJO','AZUL','VERDE','ORO','PLATA','SAL','MIEL','VINO','CAFE','QUESO',
  'FRUTA','HOJA','RAMA','PIEDRA','ARENA','PLAYA','ISLA','BARCO','VELA',
  'TORRE','MURO','PUENTE','CALLE','PLAZA','CARTA','DADO','FICHA','MES',
  'AÑO','VER','SER','ESTAR','TENER','DAR','IR','VENIR','COMER','BEBER',
  'LEER','ESCRIBIR','JUGAR','GANAR','SUBIR','BAJAR','ABRIR','SON','DOS',
  'TRES','MIL','UNO','OTRO','ALGO','TODO','NADA','BIEN','MAL','GRANDE',
  'CORTO','LARGO','ALTO','BAJO','NUEVO','VIEJO','BUENO','MALO','DULCE',
  'FIN','PAZ','REY','REINA','DAMA','NIÑO','NIÑA','SALA','PISO','TECHO',
  'PASO','PESO','RATO','LADO','MODO','TONO','CORO','TORO','LORO','LOBO',
  'ZORRO','RANA','PATO','AVE','PEZ','OSOS','OLA','ALA','ERA','IRA','OSA',
  'USO','UNA','CON','SIN','POR','PARA','MAS','MUY','YA','SI','NO','EL',
  'LA','LAS','LOS','DE','DEL','EN','AL','LE','ME','TE','SE','MI','TU','SU',
  'CAJA','ROPA','BOTA','TELA','LANA','SEDA','PALA','BOLA','COLA','MALA',
  'GOMA','TOMA','SOMA','LOMA','CAMA','FAMA','RAMA','NATA','PATA','RATA',
  'BATA','DATA','LATA','MATA','CITA','PITA','VITA','BOTO','FOTO','MOTO',
  'ROTO','VOTO','NOTA','GOTA','ROCA','FOCA','LOCA','POCA','TOCA','SECA',
  'BECA','PECA','VELA','CELA','PELA','TELA','SOLA','TOLA','MULA','NULA',
  'PUMA','SUMA','DUDA','MUDA','RUDA','SEDA','VIDA','PIDA','MIDA','CENA',
  'PENA','VENA','NENA','LENA','SENA','LONA','ZONA','MONA','BONA','DONA',
  'TINA','FINA','MINA','PINA','VINA','CUNA','DUNA','LUNA','TUNA','PURA',
  'CURA','DURA','MURA','SURA','TARA','CARA','PARA','RARA','VARA','FARO',
  'CARO','RARO','PARO','TARO','SACO','TACO','PACO','MACO','LACO','RACO',
  'POZO','GOZO','MOZO','ROZO','CAZA','MAZA','PAZA','RAZA','TAZA','REZA',
  'LEÑA','PEÑA','SEÑA','NIÑA','PIÑA','RIÑA','VIÑA','DAÑO','BAÑO','PAÑO'
];

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function createBag() {
  const bag = [];
  let seq = 1;
  for (const spec of SPANISH_TILES) {
    for (let i = 0; i < spec.count; i++) {
      bag.push({
        id: `tile_${seq++}`,
        letter: spec.letter,
        points: spec.points,
        blank: Boolean(spec.blank)
      });
    }
  }
  return shuffle(bag);
}

class ScrabbleGame {
  constructor(playersInput) {
    this.boardSize = BOARD_SIZE;
    this.bonusGrid = BONUS_GRID;
    this.board = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));
    this.bag = createBag();
    this.phase = 'playing'; // 'playing' | 'finished'
    this.turnNumber = 1;
    this.currentPlayerIndex = 0;
    this.consecutivePasses = 0;
    this.winnerId = null;
    this.lastMove = null;
    this.logs = [];

    const orderedPlayers = shuffle([...playersInput]);
    this.players = orderedPlayers.map((p, idx) => {
      const rack = [];
      for (let i = 0; i < 7 && this.bag.length > 0; i++) {
        rack.push(this.bag.pop());
      }
      return {
        id: p.id,
        name: p.name,
        isBot: Boolean(p.isBot),
        color: p.color || PLAYER_COLORS[idx % PLAYER_COLORS.length],
        score: 0,
        rack,
        wordsPlayed: 0,
        bestWord: null
      };
    });

    this.addLog(`🔤 ¡Comienza Letras Cruzadas! ${this.currentPlayer.name} abre la partida en la estrella central (★).`, 'turn');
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
    if (this.logs.length > 80) this.logs.shift();
  }

  assertTurn(playerId) {
    if (this.phase !== 'playing') throw new Error('La partida ya terminó.');
    if (this.currentPlayer.id !== playerId) throw new Error('No es tu turno.');
  }

  isBoardEmpty() {
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (this.board[r][c]) return false;
      }
    }
    return true;
  }

  // Validate and score a move without mutating board state
  evaluateMove(playerId, placements) {
    if (!Array.isArray(placements) || placements.length === 0) {
      throw new Error('Debes colocar al menos 1 ficha en el tablero.');
    }
    const p = this.getPlayer(playerId);
    if (!p) throw new Error('Jugador no encontrado.');

    const seenCoords = new Set();
    const seenTiles = new Set();
    const rackMap = new Map(p.rack.map((t) => [t.id, t]));
    const resolved = [];

    for (const pl of placements) {
      const r = Number(pl.row);
      const c = Number(pl.col);
      if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) {
        throw new Error('Coordenada fuera del tablero.');
      }
      const key = `${r},${c}`;
      if (seenCoords.has(key)) throw new Error('No puedes poner dos fichas en la misma casilla.');
      if (this.board[r][c]) throw new Error('Una de las casillas ya está ocupada.');
      seenCoords.add(key);

      const tile = rackMap.get(pl.tileId);
      if (!tile) throw new Error('Una ficha seleccionada no está en tu atril.');
      if (seenTiles.has(tile.id)) throw new Error('Ficha duplicada.');
      seenTiles.add(tile.id);

      let chosenLetter = tile.letter;
      if (tile.blank) {
        chosenLetter = String(pl.letter || '').trim().toUpperCase();
        if (!/^[A-ZÑ]$/.test(chosenLetter)) {
          throw new Error('El comodín necesita una letra válida (A–Z o Ñ).');
        }
      }

      resolved.push({
        row: r,
        col: c,
        tileId: tile.id,
        letter: chosenLetter,
        points: tile.points,
        blank: tile.blank,
        playerId
      });
    }

    const boardEmpty = this.isBoardEmpty();
    if (boardEmpty) {
      const coversCenter = resolved.some((t) => t.row === 7 && t.col === 7);
      if (!coversCenter) throw new Error('La primera palabra debe pasar por la estrella central (★).');
      if (resolved.length < 2) throw new Error('La primera palabra debe tener al menos 2 letras.');
    }

    // Must align in a single row or single column
    const rows = [...new Set(resolved.map((t) => t.row))];
    const cols = [...new Set(resolved.map((t) => t.col))];
    if (rows.length > 1 && cols.length > 1) {
      throw new Error('Todas las fichas deben ir en una misma fila o columna.');
    }

    // Temporary map of placed tiles
    const placedMap = new Map(resolved.map((t) => [`${t.row},${t.col}`, t]));
    const cellAt = (r, c) => {
      if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) return null;
      return placedMap.get(`${r},${c}`) || this.board[r][c] || null;
    };

    // Determine primary orientation
    let horizontal = rows.length === 1;
    if (resolved.length === 1) {
      const { row, col } = resolved[0];
      const hasH = Boolean(cellAt(row, col - 1) || cellAt(row, col + 1));
      const hasV = Boolean(cellAt(row - 1, col) || cellAt(row + 1, col));
      if (!hasH && hasV) horizontal = false;
    }

    // Check contiguity between min and max along main axis
    if (horizontal) {
      const r = resolved[0].row;
      const minC = Math.min(...resolved.map((t) => t.col));
      const maxC = Math.max(...resolved.map((t) => t.col));
      for (let c = minC; c <= maxC; c++) {
        if (!cellAt(r, c)) throw new Error('No puedes dejar espacios vacíos dentro de la palabra.');
      }
    } else {
      const c = resolved[0].col;
      const minR = Math.min(...resolved.map((t) => t.row));
      const maxR = Math.max(...resolved.map((t) => t.row));
      for (let r = minR; r <= maxR; r++) {
        if (!cellAt(r, c)) throw new Error('No puedes dejar espacios vacíos dentro de la palabra.');
      }
    }

    // Must touch at least one existing board tile (unless first move)
    if (!boardEmpty) {
      let connected = false;
      for (const t of resolved) {
        const neighbors = [
          [t.row - 1, t.col], [t.row + 1, t.col],
          [t.row, t.col - 1], [t.row, t.col + 1]
        ];
        if (neighbors.some(([nr, nc]) => nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && this.board[nr][nc])) {
          connected = true;
          break;
        }
      }
      if (!connected) {
        throw new Error('Tu palabra debe conectarse con al menos una ficha ya colocada.');
      }
    }

    // Extract & score a word starting at (r, c) along (dr, dc)
    const scoreLine = (startR, startC, dr, dc) => {
      let r = startR;
      let c = startC;
      while (cellAt(r - dr, c - dc)) {
        r -= dr;
        c -= dc;
      }
      const cells = [];
      while (cellAt(r, c)) {
        cells.push({ r, c, tile: cellAt(r, c) });
        r += dr;
        c += dc;
      }
      if (cells.length < 2) return null;

      let word = '';
      let sum = 0;
      let wordMult = 1;
      for (const { r: cr, c: cc, tile } of cells) {
        word += tile.letter;
        let pts = tile.points;
        const isNew = placedMap.has(`${cr},${cc}`);
        if (isNew) {
          const bonus = BONUS_GRID[cr][cc];
          if (bonus === 'DL') pts *= 2;
          else if (bonus === 'TL') pts *= 3;
          else if (bonus === 'DW' || bonus === 'CENTER') wordMult *= 2;
          else if (bonus === 'TW') wordMult *= 3;
        }
        sum += pts;
      }
      return { word, score: sum * wordMult, cells: cells.map((x) => ({ row: x.r, col: x.c })) };
    };

    const words = [];
    const mainWord = horizontal
      ? scoreLine(resolved[0].row, resolved[0].col, 0, 1)
      : scoreLine(resolved[0].row, resolved[0].col, 1, 0);
    if (mainWord) words.push(mainWord);

    // Cross words
    for (const t of resolved) {
      const cross = horizontal
        ? scoreLine(t.row, t.col, 1, 0)
        : scoreLine(t.row, t.col, 0, 1);
      if (cross) words.push(cross);
    }

    if (words.length === 0) {
      throw new Error('Debes formar al menos una palabra de 2 o más letras.');
    }

    for (const w of words) {
      if (!isValidSpanishWord(w.word)) {
        throw new Error(`La palabra "${w.word}" no está en el diccionario español.`);
      }
    }

    let totalScore = words.reduce((s, w) => s + w.score, 0);
    const isBingo = resolved.length === 7;
    if (isBingo) totalScore += 50;

    return { resolved, words, totalScore, isBingo };
  }

  playWord(playerId, placements) {
    this.assertTurn(playerId);
    const p = this.currentPlayer;
    const evalRes = this.evaluateMove(playerId, placements);

    const usedIds = new Set(evalRes.resolved.map((t) => t.tileId));
    for (const t of evalRes.resolved) {
      this.board[t.row][t.col] = {
        letter: t.letter,
        points: t.points,
        blank: t.blank,
        playerId
      };
    }

    p.rack = p.rack.filter((t) => !usedIds.has(t.id));
    while (p.rack.length < 7 && this.bag.length > 0) {
      p.rack.push(this.bag.pop());
    }

    p.score += evalRes.totalScore;
    p.wordsPlayed++;
    const mainWord = evalRes.words[0];
    if (!p.bestWord || evalRes.totalScore > p.bestWord.score) {
      p.bestWord = { word: mainWord.word, score: evalRes.totalScore };
    }

    this.consecutivePasses = 0;
    this.lastMove = {
      playerId,
      playerName: p.name,
      words: evalRes.words.map((w) => w.word),
      score: evalRes.totalScore,
      isBingo: evalRes.isBingo,
      coords: evalRes.resolved.map((t) => ({ row: t.row, col: t.col }))
    };

    const wordList = evalRes.words.map((w) => `"${w.word}"`).join(', ');
    this.addLog(
      `✨ ${p.name} jugó ${wordList} por +${evalRes.totalScore} pts${evalRes.isBingo ? ' (¡BINGO +50!)' : ''}.`,
      'word'
    );

    if (p.rack.length === 0 && this.bag.length === 0) {
      this.finishGame(playerId);
      return this.lastMove;
    }

    this.advanceTurn();
    return this.lastMove;
  }

  passTurn(playerId) {
    this.assertTurn(playerId);
    const p = this.currentPlayer;
    this.consecutivePasses++;
    this.addLog(`⏭️ ${p.name} pasó su turno.`, 'info');

    if (this.consecutivePasses >= this.players.length * 2) {
      this.finishGame(null);
      return;
    }
    this.advanceTurn();
  }

  exchangeTiles(playerId, tileIds) {
    this.assertTurn(playerId);
    if (this.bag.length < 7) {
      throw new Error('Quedan menos de 7 fichas en la bolsa; no puedes cambiar fichas.');
    }
    if (!Array.isArray(tileIds) || tileIds.length === 0) {
      throw new Error('Selecciona al menos 1 ficha para cambiar.');
    }
    const p = this.currentPlayer;
    const toSwap = [];
    const swapSet = new Set(tileIds);
    const keep = [];
    for (const t of p.rack) {
      if (swapSet.has(t.id)) toSwap.push(t);
      else keep.push(t);
    }
    if (toSwap.length === 0) throw new Error('No se encontraron las fichas seleccionadas.');

    const drawn = [];
    for (let i = 0; i < toSwap.length && this.bag.length > 0; i++) {
      drawn.push(this.bag.pop());
    }
    this.bag.push(...toSwap);
    shuffle(this.bag);
    p.rack = keep.concat(drawn);
    this.consecutivePasses = 0;
    this.addLog(`🔄 ${p.name} cambió ${toSwap.length} ficha(s).`, 'info');
    this.advanceTurn();
  }

  advanceTurn() {
    this.turnNumber++;
    this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
  }

  finishGame(emptiedPlayerId) {
    this.phase = 'finished';
    let bonusPool = 0;
    for (const pl of this.players) {
      if (pl.id === emptiedPlayerId) continue;
      const rem = pl.rack.reduce((s, t) => s + t.points, 0);
      pl.score = Math.max(0, pl.score - rem);
      bonusPool += rem;
    }
    if (emptiedPlayerId) {
      const finisher = this.getPlayer(emptiedPlayerId);
      if (finisher) finisher.score += bonusPool;
    }
    const sorted = [...this.players].sort((a, b) => b.score - a.score);
    this.winnerId = sorted[0].id;
    this.addLog(`🏆 ¡Fin del juego! Ganador: ${sorted[0].name} (${sorted[0].score} pts).`, 'bonus');
  }

  // Bot AI: tries to place a real Spanish word from BOT_SPANISH_WORDS
  findBotMove(botId) {
    const bot = this.getPlayer(botId);
    if (!bot) return null;

    const tryMatchWord = (word, anchorR, anchorC, anchorLetter, horizontal) => {
      const rackCopy = bot.rack.map((t) => ({ ...t }));
      const placements = [];
      const startIdx = anchorLetter ? word.indexOf(anchorLetter) : 0;
      if (anchorLetter && startIdx === -1) return null;

      for (let i = 0; i < word.length; i++) {
        const ch = word[i];
        const r = horizontal ? anchorR : anchorR - startIdx + i;
        const c = horizontal ? anchorC - startIdx + i : anchorC;
        if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) return null;
        const existing = this.board[r][c];
        if (existing) {
          if (existing.letter !== ch) return null;
          continue;
        }
        let idx = rackCopy.findIndex((t) => !t.blank && t.letter === ch);
        if (idx === -1) idx = rackCopy.findIndex((t) => t.blank);
        if (idx === -1) return null;
        const chosen = rackCopy.splice(idx, 1)[0];
        placements.push({ row: r, col: c, tileId: chosen.id, letter: ch });
      }
      if (placements.length === 0) return null;
      try {
        const ev = this.evaluateMove(botId, placements);
        return { placements, score: ev.totalScore };
      } catch (_e) {
        return null;
      }
    };

    const wordsShuffled = shuffle([...BOT_SPANISH_WORDS]);
    if (this.isBoardEmpty()) {
      for (const w of wordsShuffled) {
        const mv = tryMatchWord(w, 7, 7, null, true);
        if (mv) return mv.placements;
      }
      return null;
    }

    const anchors = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (this.board[r][c]) anchors.push({ r, c, letter: this.board[r][c].letter });
      }
    }
    shuffle(anchors);

    let best = null;
    for (const a of anchors.slice(0, 12)) {
      for (const w of wordsShuffled.slice(0, 120)) {
        if (!w.includes(a.letter)) continue;
        for (const horiz of [true, false]) {
          const mv = tryMatchWord(w, a.r, a.c, a.letter, horiz);
          if (mv && (!best || mv.score > best.score)) {
            best = mv;
          }
        }
      }
      if (best && best.score >= 10) break;
    }
    return best ? best.placements : null;
  }

  getStateFor(viewerId) {
    return {
      boardSize: this.boardSize,
      bonusGrid: this.bonusGrid,
      board: this.board,
      bagCount: this.bag.length,
      phase: this.phase,
      turnNumber: this.turnNumber,
      currentPlayerId: this.currentPlayer.id,
      winnerId: this.winnerId,
      lastMove: this.lastMove,
      logs: this.logs.slice(-40),
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        isBot: p.isBot,
        color: p.color,
        score: p.score,
        rackCount: p.rack.length,
        rack: (p.id === viewerId || this.phase === 'finished') ? p.rack : null,
        wordsPlayed: p.wordsPlayed,
        bestWord: p.bestWord
      }))
    };
  }
}

module.exports = {
  ScrabbleGame,
  BOARD_SIZE,
  BONUS_GRID,
  PLAYER_COLORS
};
