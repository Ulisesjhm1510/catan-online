(() => {
  'use strict';

  const WORDS = {
    es: {
      animales: [
        { w: 'ELEFANTE', h: 'Mamífero gigante con trompa' },
        { w: 'PINGUINO', h: 'Ave que nada en el hielo' },
        { w: 'COCODRILO', h: 'Reptil con grandes mandíbulas' },
        { w: 'CANGURO', h: 'Salta por Australia con bolsa' },
        { w: 'TIBURON', h: 'Depredador marino con aleta' },
        { w: 'MARIPOSA', h: 'Insecto de alas coloridas' },
        { w: 'BALLENA', h: 'El animal más grande del océano' },
        { w: 'CAMALEON', h: 'Cambia de color para camuflarse' }
      ],
      paises: [
        { w: 'VENEZUELA', h: 'País del Salto Ángel y el Caribe' },
        { w: 'COLOMBIA', h: 'Famoso por su café y esmeraldas' },
        { w: 'ARGENTINA', h: 'Tierra del tango y la Patagonia' },
        { w: 'PORTUGAL', h: 'Vecino atlántico de España' },
        { w: 'ALEMANIA', h: 'Potencia europea de autos y fútbol' },
        { w: 'AUSTRALIA', h: 'Isla continente de koalas' },
        { w: 'MARRUECOS', h: 'País del norte de África' },
        { w: 'TAILANDIA', h: 'Reino del sudeste asiático' }
      ],
      deportes: [
        { w: 'BALONCESTO', h: 'Se juega encestando en aros' },
        { w: 'BEISBOL', h: 'Bate, guante y cuatro bases' },
        { w: 'NATACION', h: 'Carreras en piscina por estilos' },
        { w: 'CICLISMO', h: 'Competencias sobre dos ruedas' },
        { w: 'VOLEIBOL', h: 'Pasar el balón por encima de la red' },
        { w: 'ATLETISMO', h: 'Velocidad, saltos y lanzamientos' },
        { w: 'BOXEO', h: 'Combate con guantes en un ring' }
      ],
      cultura: [
        { w: 'ASTRONAUTA', h: 'Viaja al espacio exterior' },
        { w: 'GUITARRA', h: 'Instrumento de seis cuerdas' },
        { w: 'CHOCOLATE', h: 'Dulce delicioso hecho de cacao' },
        { w: 'LABERINTO', h: 'Caminos confusos sin salida fácil' },
        { w: 'PIRAMIDE', h: 'Monumento antiguo de Egipto' },
        { w: 'DINOSAURIO', h: 'Reptil gigante extinguido' },
        { w: 'TELESCOPIO', h: 'Sirve para ver estrellas lejanas' }
      ],
      apuestas: [
        { w: 'BLACKJACK', h: 'Sumar 21 sin pasarse' },
        { w: 'RULETA', h: 'Rueda giratoria roja y negra' },
        { w: 'JACKPOT', h: 'Premio mayor acumulado' },
        { w: 'COMBINADA', h: 'Varios picks en un mismo ticket' },
        { w: 'HIPODROMO', h: 'Pista donde corren caballos' },
        { w: 'CRUPIER', h: 'Reparte cartas en la mesa' },
        { w: 'ESCALERA', h: 'Cinco cartas consecutivas en póker' }
      ]
    },
    en: {
      animales: [
        { w: 'ELEPHANT', h: 'Giant mammal with a long trunk' },
        { w: 'PENGUIN', h: 'Flightless bird living on ice' },
        { w: 'KANGAROO', h: 'Australian jumper with a pouch' },
        { w: 'DOLPHIN', h: 'Smart playful ocean swimmer' },
        { w: 'CHEETAH', h: 'Fastest land cat on Earth' },
        { w: 'OCTOPUS', h: 'Eight-armed sea creature' }
      ],
      paises: [
        { w: 'VENEZUELA', h: 'Home of Angel Falls' },
        { w: 'PORTUGAL', h: 'Atlantic neighbor of Spain' },
        { w: 'AUSTRALIA', h: 'Continent of kangaroos' },
        { w: 'ARGENTINA', h: 'Land of tango and Patagonia' },
        { w: 'THAILAND', h: 'Southeast Asian kingdom' },
        { w: 'SCOTLAND', h: 'Highlands and bagpipes' }
      ],
      deportes: [
        { w: 'BASKETBALL', h: 'Hoops, dunks, and three-pointers' },
        { w: 'BASEBALL', h: 'Bat, glove, and home runs' },
        { w: 'SWIMMING', h: 'Racing laps in the pool' },
        { w: 'VOLLEYBALL', h: 'Spiking over a high net' },
        { w: 'WRESTLING', h: 'Grappling on the mat' },
        { w: 'FOOTBALL', h: 'Touchdowns or goals on grass' }
      ],
      cultura: [
        { w: 'ASTRONAUT', h: 'Explorer flying into orbit' },
        { w: 'CHOCOLATE', h: 'Sweet treat made from cocoa' },
        { w: 'LABYRINTH', h: 'Twisting maze of paths' },
        { w: 'TELESCOPE', h: 'Instrument to observe stars' },
        { w: 'PYRAMIDS', h: 'Ancient Egyptian monuments' },
        { w: 'SYMPHONY', h: 'Full orchestra musical work' }
      ],
      apuestas: [
        { w: 'BLACKJACK', h: 'Hit 21 without going bust' },
        { w: 'ROULETTE', h: 'Spinning red and black wheel' },
        { w: 'JACKPOT', h: 'Massive top casino payout' },
        { w: 'SPORTSBOOK', h: 'Place to wager on live games' },
        { w: 'HIGHROLLER', h: 'VIP betting huge stakes' },
        { w: 'ROYALFLUSH', h: 'Unbeatable poker hand' }
      ]
    }
  };

  const MAX_WRONG = 6;
  const KB_ES = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ñ'],
    ['Z', 'X', 'C', 'V', 'B', 'N', 'M']
  ];
  const KB_EN = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['Z', 'X', 'C', 'V', 'B', 'N', 'M']
  ];
  const NAME_KEYS = [
    'dg_player_name', 'catan_name', 'scrabble_name', 'gf_name',
    'cuatro_name', 'ajedrez_name', 'go_name', 'dibuja_name',
    'flota_name', 'cartas_name', 'filtro_name', 'brote_name'
  ];

  const lobbyView = document.getElementById('lobby-view');
  const gameView = document.getElementById('game-view');
  const nameInput = document.getElementById('ah-player-name');
  const catBadge = document.getElementById('ah-cat-badge');
  const livesBadge = document.getElementById('ah-lives-badge');
  const streakBadge = document.getElementById('ah-streak-badge');
  const hintPill = document.getElementById('ah-hint-pill');
  const wordEl = document.getElementById('ah-word');
  const kbEl = document.getElementById('ah-keyboard');
  const modal = document.getElementById('ah-modal');
  const mIcon = document.getElementById('ah-m-icon');
  const mTitle = document.getElementById('ah-m-title');
  const mWord = document.getElementById('ah-m-word');
  const mSub = document.getElementById('ah-m-sub');

  let lang = localStorage.getItem('dg_ahorcado_lang') === 'en' ? 'en' : 'es';
  let cat = 'all';
  let target = null;
  let guessed = new Set();
  let wrong = 0;
  let finished = false;
  let streak = parseInt(localStorage.getItem('dg_ahorcado_streak') || '0', 10) || 0;

  function getSavedName() {
    for (const k of NAME_KEYS) {
      const v = (localStorage.getItem(k) || '').trim();
      if (v) return v.slice(0, 22);
    }
    return '';
  }
  const initName = getSavedName();
  if (initName && nameInput) nameInput.value = initName;

  function pickWord() {
    const langMap = WORDS[lang];
    let pool = [];
    if (cat === 'all') {
      for (const list of Object.values(langMap)) pool = pool.concat(list);
    } else {
      pool = langMap[cat] || langMap.cultura;
    }
    let pick = pool[Math.floor(Math.random() * pool.length)];
    if (target && pool.length > 1 && pick.w === target.w) {
      pick = pool[(pool.indexOf(pick) + 1) % pool.length];
    }
    return pick;
  }

  function startRound() {
    target = pickWord();
    guessed = new Set();
    wrong = 0;
    finished = false;
    modal.classList.add('hidden');
    hintPill.classList.add('hidden');
    hintPill.textContent = '';

    const flag = lang === 'en' ? '🇺🇸' : '🇪🇸';
    catBadge.textContent = `${flag} ${cat === 'all' ? (lang === 'en' ? 'Mixed' : 'Mixto') : cat}`;
    render();
  }

  function render() {
    livesBadge.textContent = `❤️ ${MAX_WRONG - wrong}/${MAX_WRONG}`;
    streakBadge.textContent = `🔥 ${streak}`;

    for (let i = 1; i <= MAX_WRONG; i++) {
      const part = document.getElementById(`ah-part-${i}`);
      if (part) part.classList.toggle('hidden', i > wrong);
    }

    wordEl.innerHTML = '';
    for (const ch of target.w) {
      const slot = document.createElement('div');
      slot.className = 'ah-letter-slot';
      if (guessed.has(ch)) {
        slot.textContent = ch;
        slot.classList.add('revealed');
      } else if (finished) {
        slot.textContent = ch;
        slot.classList.add('missed');
      }
      wordEl.appendChild(slot);
    }

    kbEl.innerHTML = '';
    const rows = lang === 'en' ? KB_EN : KB_ES;
    for (const r of rows) {
      const row = document.createElement('div');
      row.className = 'ah-kb-row';
      for (const k of r) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ah-key';
        btn.textContent = k;
        if (guessed.has(k)) {
          btn.disabled = true;
          btn.classList.add(target.w.includes(k) ? 'ok' : 'bad');
        }
        btn.addEventListener('click', () => guessLetter(k));
        row.appendChild(btn);
      }
      kbEl.appendChild(row);
    }
  }

  function guessLetter(ch) {
    if (finished || guessed.has(ch)) return;
    guessed.add(ch);
    if (target.w.includes(ch)) {
      if (window.DGSfx) window.DGSfx.play();
    } else {
      wrong += 1;
      if (window.DGSfx) window.DGSfx.error();
    }

    const won = target.w.split('').every((c) => guessed.has(c));
    if (won) {
      finished = true;
      streak += 1;
      localStorage.setItem('dg_ahorcado_streak', String(streak));
      render();
      if (window.DGSfx) window.DGSfx.win();
      if (window.DGConfetti) window.DGConfetti();
      mIcon.textContent = '🏆';
      mTitle.textContent = lang === 'en' ? 'You saved him!' : '¡Lo salvaste!';
      mWord.textContent = target.w;
      const base = `${target.h} · 🔥 ${streak}`;
      mSub.textContent = base;
      modal.classList.remove('hidden');

      const pName = ((nameInput ? nameInput.value : '') || getSavedName()).trim().slice(0, 22);
      if (pName) {
        localStorage.setItem('dg_player_name', pName);
        fetch('/api/leaderboard/score', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ game: 'ahorcado', name: pName })
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((res) => { if (res && res.ok) mSub.textContent = `${base} · ✅ Ranking semanal`; })
          .catch(() => {});
      }
      return;
    }

    if (wrong >= MAX_WRONG) {
      finished = true;
      streak = 0;
      localStorage.setItem('dg_ahorcado_streak', '0');
      render();
      mIcon.textContent = '💀';
      mTitle.textContent = lang === 'en' ? 'Game over!' : '¡Ahorcado!';
      mWord.textContent = target.w;
      mSub.textContent = target.h;
      modal.classList.remove('hidden');
      return;
    }

    render();
  }

  window.addEventListener('keydown', (e) => {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (gameView.classList.contains('hidden') || finished) return;
    const ch = String(e.key || '').toUpperCase().replace(/[^A-ZÑ]/g, '');
    if (ch.length === 1 && !(lang === 'en' && ch === 'Ñ')) guessLetter(ch);
  });

  document.querySelectorAll('[data-ah-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      lang = btn.dataset.ahLang === 'en' ? 'en' : 'es';
      localStorage.setItem('dg_ahorcado_lang', lang);
      document.querySelectorAll('[data-ah-lang]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });
  document.querySelectorAll('[data-ah-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      cat = btn.dataset.ahCat || 'all';
      document.querySelectorAll('[data-ah-cat]').forEach((b) => b.classList.toggle('active', b === btn));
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
    if (!target) return;
    hintPill.textContent = `💡 ${target.h}`;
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
