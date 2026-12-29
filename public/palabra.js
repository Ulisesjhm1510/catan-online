(() => {
  'use strict';

  const NORMAL_WORDS = [
    { w: 'PERRO', h: 'Animal fiel de compañía' },
    { w: 'PLAYA', h: 'Arena, sol y mar' },
    { w: 'MUNDO', h: 'El planeta donde vivimos' },
    { w: 'FUEGO', h: 'Elemento caliente con llamas' },
    { w: 'NOCHE', h: 'Cuando sale la luna' },
    { w: 'LIBRO', h: 'Tiene páginas para leer' },
    { w: 'CAMPO', h: 'Zona verde fuera de la ciudad' },
    { w: 'CIELO', h: 'Donde están las nubes' },
    { w: 'BARCO', h: 'Navega por el océano' },
    { w: 'RELOJ', h: 'Marca las horas y minutos' },
    { w: 'TIGRE', h: 'Felino grande con rayas' },
    { w: 'VERDE', h: 'Color de la naturaleza' },
    { w: 'MANGO', h: 'Fruta tropical dulce' },
    { w: 'PIANO', h: 'Instrumento de teclas' },
    { w: 'PLATA', h: 'Metal precioso brillante' },
    { w: 'SUEÑO', h: 'Ocurre al dormir' },
    { w: 'NIÑOS', h: 'Los más pequeños de casa' },
    { w: 'CALOR', h: 'Se siente en verano' },
    { w: 'LLAVE', h: 'Abre puertas y candados' },
    { w: 'ARBOL', h: 'Tiene tronco y hojas' },
    { w: 'CARTA', h: 'Mensaje o naipe de juego' },
    { w: 'GOLPE', h: 'Impacto rápido' },
    { w: 'MOTOR', h: 'Hace andar un vehículo' },
    { w: 'TORRE', h: 'Construcción muy alta' },
    { w: 'RUIDO', h: 'Sonido fuerte y molesto' },
    { w: 'QUESO', h: 'Lácteo favorito en pizza' },
    { w: 'TRIGO', h: 'Cereal para hacer pan' },
    { w: 'NIEVE', h: 'Cae blanca en invierno' },
    { w: 'SELVA', h: 'Bosque tropical denso' },
    { w: 'BAILE', h: 'Moverse al ritmo de música' },
    { w: 'RADIO', h: 'Emite música y noticias' },
    { w: 'DULCE', h: 'Sabor del azúcar' },
    { w: 'BRAVO', h: 'Valiente o furioso' },
    { w: 'CLIMA', h: 'Tiempo atmosférico' },
    { w: 'METRO', h: 'Tren subterráneo o medida' },
    { w: 'PLAZA', h: 'Espacio abierto en la ciudad' },
    { w: 'GENIO', h: 'Persona muy inteligente' },
    { w: 'VELOZ', h: 'Que va muy rápido' },
    { w: 'FLUJO', h: 'Movimiento continuo' },
    { w: 'PULSO', h: 'Latido del corazón' },
    { w: 'NORTE', h: 'Punto cardinal superior' },
    { w: 'CHILE', h: 'País o ají picante' },
    { w: 'ARENA', h: 'Granos finos del desierto' },
    { w: 'MONTE', h: 'Elevación natural del terreno' },
    { w: 'PARED', h: 'Muro de una habitación' },
    { w: 'SABOR', h: 'Sensación al probar comida' },
    { w: 'RITMO', h: 'Compás de una canción' },
    { w: 'FONDO', h: 'La parte más profunda' },
    { w: 'GRITO', h: 'Voz muy fuerte' },
    { w: 'PUNTO', h: 'Marca final o anotación' },
    { w: 'PASEO', h: 'Caminata tranquila' },
    { w: 'GLOBO', h: 'Se infla con aire o helio' },
    { w: 'LIMON', h: 'Cítrico ácido y verde' },
    { w: 'TEXTO', h: 'Conjunto de palabras escritas' },
    { w: 'BANDA', h: 'Grupo musical' },
    { w: 'COSTA', h: 'Orilla del mar' },
    { w: 'HUEVO', h: 'Lo ponen las aves' },
    { w: 'FRUTA', h: 'Alimento dulce natural' },
    { w: 'METAL', h: 'Material duro y conductor' },
    { w: 'ZORRO', h: 'Animal astuto de cola larga' }
  ];

  const GAMBLING_WORDS = [
    { w: 'POKER', h: '🎰 Juego rey de cartas y faroles' },
    { w: 'BLUFF', h: '🃏 Engañar con una mano débil' },
    { w: 'CUOTA', h: '📈 Multiplicador de una apuesta deportiva' },
    { w: 'PARLAY', h: '🎟️ Apuesta combinada de varios picks' },
    { w: 'ALLIN', h: '💥 Meter todas tus fichas al centro' },
    { w: 'BANCA', h: '🏦 La casa contra la que juegas' },
    { w: 'FICHA', h: '🪙 Moneda de plástico del casino' },
    { w: 'DADOS', h: '🎲 Cubos de 6 caras en la mesa' },
    { w: 'SLOTS', h: '🍒 Máquinas tragamonedas' },
    { w: 'RIVER', h: '🌊 Quinta y última carta comunitaria' },
    { w: 'FLUSH', h: '♠️ Cinco cartas del mismo palo' },
    { w: 'RAISE', h: '⬆️ Subir la apuesta en la mesa' },
    { w: 'SPLIT', h: '✂️ Dividir par en Blackjack' },
    { w: 'BINGO', h: '🎱 Cartón con números cantados' },
    { w: 'CASINO', h: '🏛️ Templo de ruletas y cartas' },
    { w: 'RULETA', h: '🎡 Rueda giratoria roja y negra' },
    { w: 'DEALER', h: '🤵 Quien reparte las cartas' },
    { w: 'JACKPOT', h: '💰 Premio mayor acumulado' },
    { w: 'MOMIO', h: '📊 Nombre latino de la cuota deportiva' },
    { w: 'BONOS', h: '🎁 Saldo extra promocional' },
    { w: 'VEGAS', h: '🌆 Capital mundial del juego' },
    { w: 'CRAPS', h: '🎲 Clásico juego de dados de casino' },
    { w: 'SHARK', h: '🦈 Jugador profesional que caza novatos' },
    { w: 'WHALE', h: '🐋 Apostador de montos gigantes' },
    { w: 'STAKES', h: '💵 Nivel de dinero en la mesa' },
    { w: 'COMBO', h: '🔗 Varias selecciones en un ticket' },
    { w: 'SALDO', h: '💳 Dinero disponible para apostar' },
    { w: 'PREMIO', h: '🏆 Lo que cobras al acertar' },
    { w: 'SUERTE', h: '🍀 Factor de azar indispensable' },
    { w: 'DOBLE', h: '✌️ Duplicar tu apuesta en Blackjack' },
    { w: 'TRIOS', h: '3️⃣ Tres cartas del mismo valor' },
    { w: 'COLOR', h: '♥️ Jugada de 5 cartas del mismo palo' },
    { w: 'LINEA', h: '📏 Hándicap o total de puntos del partido' },
    { w: 'GANAR', h: '✅ Objetivo de cada ticket' },
    { w: 'MESAS', h: '🟩 Donde se juega póker o baccarat' },
    { w: 'REYES', h: '👑 Pareja alta (KK) en póker' },
    { w: 'OVER', h: '📈 Apostar a más goles o puntos' },
    { w: 'UNDER', h: '📉 Apostar a menos goles o puntos' },
    { w: 'TILT', h: '😡 Jugar molesto tras una mala racha' },
    { w: 'RAKE', h: '💸 Comisión que cobra la casa' }
  ];

  const MAX_ROWS = 6;
  const KB_ROWS = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ñ'],
    ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', '⌫']
  ];
  const NAME_KEYS = [
    'dg_player_name', 'catan_name', 'scrabble_name', 'gf_name',
    'cuatro_name', 'ajedrez_name', 'go_name', 'dibuja_name',
    'flota_name', 'cartas_name', 'filtro_name', 'brote_name'
  ];

  const lobbyView = document.getElementById('lobby-view');
  const gameView = document.getElementById('game-view');
  const nameInput = document.getElementById('pl-player-name');
  const modeBadge = document.getElementById('pl-mode-badge');
  const streakBadge = document.getElementById('pl-streak-badge');
  const hintPill = document.getElementById('pl-hint-pill');
  const boardEl = document.getElementById('pl-board');
  const kbEl = document.getElementById('pl-keyboard');
  const toastEl = document.getElementById('pl-toast');
  const modal = document.getElementById('pl-modal');
  const mIcon = document.getElementById('pl-m-icon');
  const mTitle = document.getElementById('pl-m-title');
  const mWord = document.getElementById('pl-m-word');
  const mSub = document.getElementById('pl-m-sub');

  let mode = 'normal'; // 'normal' | 'gambling'
  let targetEntry = null;
  let targetWord = '';
  let wordLen = 5;
  let guesses = [];
  let evaluations = [];
  let current = '';
  let finished = false;
  let streak = parseInt(localStorage.getItem('dg_palabra_streak') || '0', 10) || 0;
  let keyStates = {};
  let toastTimer = null;

  function getSavedName() {
    for (const k of NAME_KEYS) {
      const v = (localStorage.getItem(k) || '').trim();
      if (v) return v.slice(0, 22);
    }
    return '';
  }

  const initName = getSavedName();
  if (initName && nameInput) nameInput.value = initName;
  if (nameInput) {
    nameInput.addEventListener('change', () => {
      const v = nameInput.value.trim().slice(0, 22);
      if (v) localStorage.setItem('dg_player_name', v);
    });
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2000);
  }

  function normalizeWord(s) {
    return String(s || '')
      .toUpperCase()
      .replace(/[ÁÄ]/g, 'A')
      .replace(/[ÉË]/g, 'E')
      .replace(/[ÍÏ]/g, 'I')
      .replace(/[ÓÖ]/g, 'O')
      .replace(/[ÚÜ]/g, 'U')
      .replace(/[^A-ZÑ]/g, '');
  }

  function pickNextWord() {
    const bank = mode === 'gambling' ? GAMBLING_WORDS : NORMAL_WORDS;
    let pick = bank[Math.floor(Math.random() * bank.length)];
    if (targetEntry && bank.length > 1 && pick.w === targetEntry.w) {
      pick = bank[(bank.indexOf(pick) + 1) % bank.length];
    }
    return pick;
  }

  function startRound() {
    targetEntry = pickNextWord();
    targetWord = normalizeWord(targetEntry.w);
    wordLen = targetWord.length;
    guesses = [];
    evaluations = [];
    current = '';
    finished = false;
    keyStates = {};
    modal.classList.add('hidden');
    hintPill.classList.add('hidden');
    hintPill.textContent = '';

    modeBadge.textContent = mode === 'gambling' ? `🎰 Apuestas (${wordLen})` : '📖 Normal (5)';
    modeBadge.classList.toggle('gambling', mode === 'gambling');
    streakBadge.textContent = `🔥 Racha: ${streak}`;

    renderBoard();
    renderKeyboard();
  }

  function evaluateGuess(guess, answer) {
    const res = Array(answer.length).fill('absent');
    const counts = {};
    for (let i = 0; i < answer.length; i++) {
      if (guess[i] === answer[i]) {
        res[i] = 'correct';
      } else {
        counts[answer[i]] = (counts[answer[i]] || 0) + 1;
      }
    }
    for (let i = 0; i < answer.length; i++) {
      if (res[i] === 'correct') continue;
      const ch = guess[i];
      if (counts[ch] > 0) {
        res[i] = 'present';
        counts[ch] -= 1;
      }
    }
    return res;
  }

  function updateKeyState(ch, st) {
    const rank = { absent: 1, present: 2, correct: 3 };
    if (!keyStates[ch] || rank[st] > rank[keyStates[ch]]) {
      keyStates[ch] = st;
    }
  }

  function renderBoard(shakeRow = -1) {
    boardEl.innerHTML = '';
    for (let r = 0; r < MAX_ROWS; r++) {
      const row = document.createElement('div');
      row.className = `pl-row${r === shakeRow ? ' shake' : ''}`;
      row.style.gridTemplateColumns = `repeat(${wordLen}, 1fr)`;
      const word = r < guesses.length ? guesses[r] : (r === guesses.length ? current : '');
      const evalRow = evaluations[r] || null;
      for (let c = 0; c < wordLen; c++) {
        const tile = document.createElement('div');
        tile.className = `pl-tile${wordLen >= 6 ? ' wide' : ''}`;
        const ch = word[c] || '';
        tile.textContent = ch;
        if (ch && !evalRow) tile.classList.add('filled');
        if (evalRow) {
          tile.classList.add(evalRow[c]);
          tile.style.animationDelay = `${c * 90}ms`;
        }
        row.appendChild(tile);
      }
      boardEl.appendChild(row);
    }
  }

  function renderKeyboard() {
    kbEl.innerHTML = '';
    for (const rowKeys of KB_ROWS) {
      const row = document.createElement('div');
      row.className = 'pl-kb-row';
      for (const k of rowKeys) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `pl-key${k.length > 1 ? ' wide' : ''}${keyStates[k] ? ` ${keyStates[k]}` : ''}`;
        btn.textContent = k === 'ENTER' ? 'ENVIAR' : k;
        btn.addEventListener('click', () => handleKey(k));
        row.appendChild(btn);
      }
      kbEl.appendChild(row);
    }
  }

  function reportWinToLeaderboard(attempts) {
    const pName = ((nameInput ? nameInput.value : '') || getSavedName()).trim().slice(0, 22);
    if (!pName) return Promise.resolve({ ok: false });
    localStorage.setItem('dg_player_name', pName);
    return fetch('/api/leaderboard/score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ game: 'palabra', name: pName, attempts, mode })
    })
      .then((r) => (r.ok ? r.json() : { ok: false }))
      .catch(() => ({ ok: false }));
  }

  function submitGuess() {
    if (finished) return;
    if (current.length < wordLen) {
      showToast(`Escribe ${wordLen} letras.`);
      renderBoard(guesses.length);
      if (window.DGSfx) window.DGSfx.error();
      return;
    }

    const ev = evaluateGuess(current, targetWord);
    guesses.push(current);
    evaluations.push(ev);
    for (let i = 0; i < wordLen; i++) updateKeyState(current[i], ev[i]);

    const won = current === targetWord;
    current = '';
    renderBoard();
    renderKeyboard();
    if (window.DGSfx) window.DGSfx.play();

    if (won) {
      finished = true;
      streak += 1;
      localStorage.setItem('dg_palabra_streak', String(streak));
      streakBadge.textContent = `🔥 Racha: ${streak}`;
      setTimeout(() => {
        if (window.DGSfx) window.DGSfx.win();
        if (window.DGConfetti) window.DGConfetti();
        mIcon.textContent = '🏆';
        mTitle.textContent = `¡Adivinaste en ${guesses.length}/${MAX_ROWS}!`;
        mWord.textContent = targetWord;
        const baseMsg = `${targetEntry.h} · Racha: ${streak}`;
        mSub.textContent = baseMsg;
        modal.classList.remove('hidden');
        reportWinToLeaderboard(guesses.length).then((res) => {
          if (res && res.ok) mSub.textContent = `${baseMsg} · ✅ Guardado en ranking semanal`;
        });
      }, wordLen * 95 + 220);
    } else if (guesses.length >= MAX_ROWS) {
      finished = true;
      streak = 0;
      localStorage.setItem('dg_palabra_streak', '0');
      streakBadge.textContent = '🔥 Racha: 0';
      setTimeout(() => {
        if (window.DGSfx) window.DGSfx.error();
        mIcon.textContent = '😅';
        mTitle.textContent = '¡Casi! Se acabaron los intentos';
        mWord.textContent = targetWord;
        mSub.textContent = targetEntry.h;
        modal.classList.remove('hidden');
      }, wordLen * 95 + 220);
    }
  }

  function handleKey(k) {
    if (finished || gameView.classList.contains('hidden')) return;
    if (k === 'ENTER') {
      submitGuess();
    } else if (k === '⌫' || k === 'BACKSPACE') {
      current = current.slice(0, -1);
      renderBoard();
    } else if (/^[A-ZÑ]$/.test(k) && current.length < wordLen) {
      current += k;
      renderBoard();
    }
  }

  window.addEventListener('keydown', (e) => {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (gameView.classList.contains('hidden')) return;
    if (e.key === 'Enter') { e.preventDefault(); handleKey('ENTER'); }
    else if (e.key === 'Backspace') { e.preventDefault(); handleKey('BACKSPACE'); }
    else {
      const ch = normalizeWord(e.key);
      if (ch.length === 1) handleKey(ch);
    }
  });

  // Lobby & topbar buttons
  document.querySelectorAll('[data-pl-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.plMode;
      document.querySelectorAll('[data-pl-mode]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  document.getElementById('btn-play').addEventListener('click', () => {
    const v = nameInput ? nameInput.value.trim().slice(0, 22) : '';
    if (v) localStorage.setItem('dg_player_name', v);
    lobbyView.classList.add('hidden');
    gameView.classList.remove('hidden');
    startRound();
  });

  document.getElementById('btn-hint').addEventListener('click', () => {
    if (!targetEntry) return;
    hintPill.textContent = `💡 Pista: ${targetEntry.h} (Empieza por "${targetWord[0]}")`;
    hintPill.classList.remove('hidden');
  });

  document.getElementById('btn-new').addEventListener('click', startRound);
  document.getElementById('btn-modal-next').addEventListener('click', startRound);
  const goLobby = () => {
    modal.classList.add('hidden');
    gameView.classList.add('hidden');
    lobbyView.classList.remove('hidden');
  };
  document.getElementById('btn-back-lobby').addEventListener('click', goLobby);
  document.getElementById('btn-modal-lobby').addEventListener('click', goLobby);
})();
