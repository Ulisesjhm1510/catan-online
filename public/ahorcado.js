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
        { w: 'CAMALEON', h: 'Cambia de color para camuflarse' },
        { w: 'JAGUAR', h: 'Gran felino manchado de América' },
        { w: 'FLAMENCO', h: 'Ave rosada de patas muy largas' },
        { w: 'RINOCERONTE', h: 'Gigante africano con cuerno nasal' },
        { w: 'HIPOPOTAMO', h: 'Pasa el día sumergido en ríos' },
        { w: 'MURCIELAGO', h: 'Único mamífero capaz de volar' },
        { w: 'TORTUGA', h: 'Lleva su caparazón a cuestas' },
        { w: 'DELFIN', h: 'Mamífero marino muy inteligente' },
        { w: 'LEOPARDO', h: 'Felino veloz que sube a los árboles' },
        { w: 'ARDILLA', h: 'Roedor ágil que guarda nueces' },
        { w: 'ESCORPION', h: 'Arácnido con aguijón en la cola' },
        { w: 'MEDUSA', h: 'Criatura marina transparente con tentáculos' },
        { w: 'COLIBRI', h: 'Ave diminuta que bate alas rapidísimo' },
        { w: 'GORILA', h: 'Primate fuerte de la selva africana' },
        { w: 'AVESTRUZ', h: 'El ave más grande y veloz al correr' },
        { w: 'PANTERA', h: 'Felino oscuro y sigiloso' },
        { w: 'CASTOR', h: 'Construye presas de madera en ríos' },
        { w: 'PELICANO', h: 'Ave marina con gran bolsa en el pico' }
      ],
      paises: [
        { w: 'VENEZUELA', h: 'País del Salto Ángel y el Caribe' },
        { w: 'COLOMBIA', h: 'Famoso por su café y esmeraldas' },
        { w: 'ARGENTINA', h: 'Tierra del tango y la Patagonia' },
        { w: 'PORTUGAL', h: 'Vecino atlántico de España' },
        { w: 'ALEMANIA', h: 'Potencia europea de autos y fútbol' },
        { w: 'AUSTRALIA', h: 'Isla continente de koalas' },
        { w: 'MARRUECOS', h: 'País del norte de África' },
        { w: 'TAILANDIA', h: 'Reino del sudeste asiático' },
        { w: 'MEXICO', h: 'Tierra de mariachis y pirámides mayas' },
        { w: 'BRASIL', h: 'Carnaval de Río y selva amazónica' },
        { w: 'ESPAÑA', h: 'Famosa por la paella y el flamenco' },
        { w: 'FRANCIA', h: 'Hogar de la Torre Eiffel' },
        { w: 'ITALIA', h: 'País con forma de bota y gran pasta' },
        { w: 'JAPON', h: 'Tierra del sol naciente y el sushi' },
        { w: 'CANADA', h: 'Famoso por su hoja de arce y lagos' },
        { w: 'EGIPTO', h: 'Cuna de faraones y el río Nilo' },
        { w: 'GRECIA', h: 'Cuna de la democracia y el Olimpo' },
        { w: 'TURQUIA', h: 'Une Europa y Asia por Estambul' },
        { w: 'NORUEGA', h: 'Famosa por sus fiordos y auroras' },
        { w: 'ISLANDIA', h: 'Isla volcánica de glaciares y géiseres' },
        { w: 'URUGUAY', h: 'Pequeño gigante futbolero del Río de la Plata' },
        { w: 'ECUADOR', h: 'Hogar de las islas Galápagos' },
        { w: 'SUIZA', h: 'Montañas alpinas, relojes y chocolate' },
        { w: 'COREA', h: 'Famosa por el K-pop y la tecnología' },
        { w: 'IRLANDA', h: 'La isla esmeralda de los tréboles' }
      ],
      deportes: [
        { w: 'BALONCESTO', h: 'Se juega encestando en aros' },
        { w: 'BEISBOL', h: 'Bate, guante y cuatro bases' },
        { w: 'NATACION', h: 'Carreras en piscina por estilos' },
        { w: 'CICLISMO', h: 'Competencias sobre dos ruedas' },
        { w: 'VOLEIBOL', h: 'Pasar el balón por encima de la red' },
        { w: 'ATLETISMO', h: 'Velocidad, saltos y lanzamientos' },
        { w: 'BOXEO', h: 'Combate con guantes en un ring' },
        { w: 'ESGRIMA', h: 'Duelo olímpico con florete o sable' },
        { w: 'GIMNASIA', h: 'Acrobacias en barra, suelo y anillas' },
        { w: 'MARATON', h: 'Carrera de resistencia de 42 kilómetros' },
        { w: 'PATINAJE', h: 'Deslizarse sobre ruedas o hielo' },
        { w: 'ALPINISMO', h: 'Escalar las cumbres más altas' },
        { w: 'TRIATLON', h: 'Combina nadar, pedalear y correr' },
        { w: 'BALONMANO', h: 'Goles con la mano en cancha cubierta' },
        { w: 'KARATE', h: 'Arte marcial japonés de golpes precisos' },
        { w: 'TAEKWONDO', h: 'Arte marcial coreano famoso por patadas' },
        { w: 'BADMINTON', h: 'Raqueta ligera y volante con plumas' },
        { w: 'SNOWBOARD', h: 'Descenso en tabla sobre la nieve' },
        { w: 'WATERPOLO', h: 'Fútbol y balonmano dentro de la piscina' },
        { w: 'AUTOMOVILISMO', h: 'Carreras de velocidad en circuito' },
        { w: 'HALTEROFILIA', h: 'Levantamiento olímpico de pesas' },
        { w: 'BILLAR', h: 'Taco, bolas numeradas y mesa verde' },
        { w: 'CRICKET', h: 'Deporte de bate y wickets muy popular' },
        { w: 'ESCALADA', h: 'Subir paredes de roca o rocódromo' }
      ],
      cultura: [
        { w: 'ASTRONAUTA', h: 'Viaja al espacio exterior' },
        { w: 'GUITARRA', h: 'Instrumento de seis cuerdas' },
        { w: 'CHOCOLATE', h: 'Dulce delicioso hecho de cacao' },
        { w: 'LABERINTO', h: 'Caminos confusos sin salida fácil' },
        { w: 'PIRAMIDE', h: 'Monumento antiguo de Egipto' },
        { w: 'DINOSAURIO', h: 'Reptil gigante extinguido' },
        { w: 'TELESCOPIO', h: 'Sirve para ver estrellas lejanas' },
        { w: 'BIBLIOTECA', h: 'Lugar lleno de libros para estudiar' },
        { w: 'ORQUESTA', h: 'Gran conjunto de músicos sinfónicos' },
        { w: 'ARQUITECTO', h: 'Diseña casas, puentes y rascacielos' },
        { w: 'ESCULTURA', h: 'Obra de arte tallada en piedra o bronce' },
        { w: 'FOTOGRAFIA', h: 'Arte de capturar momentos con cámara' },
        { w: 'CARNAVAL', h: 'Fiesta llena de disfraces y comparsas' },
        { w: 'GALAXIA', h: 'Sistema gigante de millones de estrellas' },
        { w: 'VOLCAN', h: 'Montaña capaz de expulsar lava' },
        { w: 'BRUJULA', h: 'Instrumento magnético que marca el norte' },
        { w: 'PERGAMINO', h: 'Antiguo papel enrollado para escribir' },
        { w: 'MICROSCOPIO', h: 'Permite ver células y bacterias' },
        { w: 'ACUARELA', h: 'Técnica de pintura diluida en agua' },
        { w: 'MITOLOGIA', h: 'Relatos antiguos de dioses y héroes' },
        { w: 'SINFONIA', h: 'Composición musical de varios movimientos' },
        { w: 'CATEDRAL', h: 'Templo monumental de arquitectura histórica' },
        { w: 'SUBMARINO', h: 'Nave que explora las profundidades' },
        { w: 'ALQUIMIA', h: 'Antigua práctica que buscaba crear oro' },
        { w: 'HORIZONTE', h: 'Línea donde parecen unirse cielo y mar' }
      ],
      apuestas: [
        { w: 'BLACKJACK', h: 'Sumar 21 sin pasarse' },
        { w: 'RULETA', h: 'Rueda giratoria roja y negra' },
        { w: 'JACKPOT', h: 'Premio mayor acumulado' },
        { w: 'COMBINADA', h: 'Varios picks en un mismo ticket' },
        { w: 'HIPODROMO', h: 'Pista donde corren caballos' },
        { w: 'CRUPIER', h: 'Reparte cartas en la mesa' },
        { w: 'ESCALERA', h: 'Cinco cartas consecutivas en póker' },
        { w: 'HANDICAP', h: 'Ventaja o desventaja virtual en apuestas' },
        { w: 'DIVIDENDO', h: 'Pago proporcional según la cuota' },
        { w: 'BACCARAT', h: 'Juego clásico de banca contra punto' },
        { w: 'TRAGAMONEDAS', h: 'Máquina de rodillos con símbolos' },
        { w: 'PRONOSTICO', h: 'Predicción deportiva antes del partido' },
        { w: 'ACUMULADO', h: 'Pozo que crece cada ronda sin ganador' },
        { w: 'BANKROLL', h: 'Capital total destinado para jugar' },
        { w: 'FAROLEAR', h: 'Apostar fuerte teniendo mano débil' },
        { w: 'SHOWDOWN', h: 'Momento de mostrar cartas al final' },
        { w: 'FULLHOUSE', h: 'Trío más pareja en la misma mano' },
        { w: 'OVERUNDER', h: 'Apostar si habrá más o menos goles' },
        { w: 'CASHOUT', h: 'Retirar tu ganancia antes que acabe' },
        { w: 'MULTIPLICADOR', h: 'Aumenta tus ganancias por un factor' },
        { w: 'TORNEO', h: 'Competencia de varias mesas por premios' },
        { w: 'RECOMPRA', h: 'Volver a cargar fichas al quedar en cero' }
      ]
    },
    en: {
      animales: [
        { w: 'ELEPHANT', h: 'Giant mammal with a long trunk' },
        { w: 'PENGUIN', h: 'Flightless bird living on ice' },
        { w: 'KANGAROO', h: 'Australian jumper with a pouch' },
        { w: 'DOLPHIN', h: 'Smart playful ocean swimmer' },
        { w: 'CHEETAH', h: 'Fastest land cat on Earth' },
        { w: 'OCTOPUS', h: 'Eight-armed sea creature' },
        { w: 'FLAMINGO', h: 'Pink long-legged wading bird' },
        { w: 'CHAMELEON', h: 'Lizard that shifts its skin color' },
        { w: 'CROCODILE', h: 'Armored river reptile with huge jaws' },
        { w: 'BUTTERFLY', h: 'Colorful winged insect from a cocoon' },
        { w: 'SCORPION', h: 'Desert arachnid with a stinging tail' },
        { w: 'SQUIRREL', h: 'Bushy-tailed tree climber storing nuts' },
        { w: 'HEDGEHOG', h: 'Small spiny mammal that rolls up' },
        { w: 'PLATYPUS', h: 'Duck-billed egg-laying Australian mammal' },
        { w: 'PANTHER', h: 'Sleek dark jungle big cat' },
        { w: 'GORILLA', h: 'Powerful great ape of African forests' },
        { w: 'OSTRICH', h: 'Tallest flightless running bird' },
        { w: 'JELLYFISH', h: 'Translucent drifting sea creature' },
        { w: 'PELICAN', h: 'Seabird with a huge throat pouch' },
        { w: 'RACCOON', h: 'Masked nocturnal bandit of the woods' }
      ],
      paises: [
        { w: 'VENEZUELA', h: 'Home of Angel Falls' },
        { w: 'PORTUGAL', h: 'Atlantic neighbor of Spain' },
        { w: 'AUSTRALIA', h: 'Continent of kangaroos' },
        { w: 'ARGENTINA', h: 'Land of tango and Patagonia' },
        { w: 'THAILAND', h: 'Southeast Asian kingdom' },
        { w: 'SCOTLAND', h: 'Highlands and bagpipes' },
        { w: 'COLOMBIA', h: 'Famous for coffee and emeralds' },
        { w: 'GERMANY', h: 'European hub of engineering and football' },
        { w: 'ICELAND', h: 'Volcanic island of glaciers and geysers' },
        { w: 'MOROCCO', h: 'North African nation of spice markets' },
        { w: 'SWITZERLAND', h: 'Alps, watches, and fine chocolate' },
        { w: 'JAPAN', h: 'Land of the rising sun and sushi' },
        { w: 'BRAZIL', h: 'Amazon rainforest and Rio carnival' },
        { w: 'IRELAND', h: 'The green Emerald Isle' },
        { w: 'NORWAY', h: 'Scandinavian land of deep fjords' },
        { w: 'GREECE', h: 'Birthplace of democracy and mythology' },
        { w: 'CANADA', h: 'Maple leaf flag and endless lakes' },
        { w: 'MEXICO', h: 'Mariachi, tacos, and ancient pyramids' },
        { w: 'TURKEY', h: 'Bridges Europe and Asia at Istanbul' },
        { w: 'URUGUAY', h: 'South American football powerhouse' }
      ],
      deportes: [
        { w: 'BASKETBALL', h: 'Hoops, dunks, and three-pointers' },
        { w: 'BASEBALL', h: 'Bat, glove, and home runs' },
        { w: 'SWIMMING', h: 'Racing laps in the pool' },
        { w: 'VOLLEYBALL', h: 'Spiking over a high net' },
        { w: 'WRESTLING', h: 'Grappling on the mat' },
        { w: 'FOOTBALL', h: 'Touchdowns or goals on grass' },
        { w: 'MARATHON', h: 'Grueling 26.2-mile distance race' },
        { w: 'GYMNASTICS', h: 'Flips on bars, rings, and floor' },
        { w: 'TRIATHLON', h: 'Swim, bike, and run back-to-back' },
        { w: 'BADMINTON', h: 'Fast racket sport with a shuttlecock' },
        { w: 'SNOWBOARD', h: 'Carving down snowy mountain slopes' },
        { w: 'FENCING', h: 'Olympic sword duel with foils' },
        { w: 'ARCHERY', h: 'Shooting arrows at a bullseye' },
        { w: 'CYCLING', h: 'High-speed racing on two wheels' },
        { w: 'CLIMBING', h: 'Scaling steep rock walls' },
        { w: 'HANDBALL', h: 'Fast indoor court ball game' },
        { w: 'SKATING', h: 'Gliding across ice or pavement' },
        { w: 'WATERPOLO', h: 'Scoring goals while treading water' },
        { w: 'BILLIARDS', h: 'Cue stick and numbered balls on felt' },
        { w: 'TAEKWONDO', h: 'Korean martial art known for kicks' }
      ],
      cultura: [
        { w: 'ASTRONAUT', h: 'Explorer flying into orbit' },
        { w: 'CHOCOLATE', h: 'Sweet treat made from cocoa' },
        { w: 'LABYRINTH', h: 'Twisting maze of paths' },
        { w: 'TELESCOPE', h: 'Instrument to observe stars' },
        { w: 'PYRAMIDS', h: 'Ancient Egyptian monuments' },
        { w: 'SYMPHONY', h: 'Full orchestra musical work' },
        { w: 'ARCHITECT', h: 'Designs buildings and skylines' },
        { w: 'SCULPTURE', h: 'Artwork carved in stone or bronze' },
        { w: 'MICROSCOPE', h: 'Reveals tiny cells and microbes' },
        { w: 'SUBMARINE', h: 'Vessel built for deep ocean travel' },
        { w: 'MYTHOLOGY', h: 'Ancient legends of gods and heroes' },
        { w: 'CARNIVAL', h: 'Vibrant parade of masks and music' },
        { w: 'COMPASS', h: 'Magnetic needle pointing north' },
        { w: 'GALAXY', h: 'Billions of stars bound by gravity' },
        { w: 'VOLCANO', h: 'Mountain that erupts molten lava' },
        { w: 'CATHEDRAL', h: 'Grand historic house of worship' },
        { w: 'LIBRARY', h: 'Quiet hall filled with books' },
        { w: 'HORIZON', h: 'Line where earth meets the sky' },
        { w: 'ALCHEMY', h: 'Medieval quest to turn lead into gold' },
        { w: 'PHOTOGRAPH', h: 'Moment frozen by a camera lens' }
      ],
      apuestas: [
        { w: 'BLACKJACK', h: 'Hit 21 without going bust' },
        { w: 'ROULETTE', h: 'Spinning red and black wheel' },
        { w: 'JACKPOT', h: 'Massive top casino payout' },
        { w: 'SPORTSBOOK', h: 'Place to wager on live games' },
        { w: 'HIGHROLLER', h: 'VIP betting huge stakes' },
        { w: 'ROYALFLUSH', h: 'Unbeatable poker hand' },
        { w: 'BANKROLL', h: 'Total funds set aside for play' },
        { w: 'SHOWDOWN', h: 'Revealing cards at the river' },
        { w: 'FULLHOUSE', h: 'Three of a kind plus a pair' },
        { w: 'BACCARAT', h: 'Classic banker vs player card game' },
        { w: 'HANDICAP', h: 'Point spread leveling two teams' },
        { w: 'MULTIPLIER', h: 'Boosts your payout by a factor' },
        { w: 'TOURNAMENT', h: 'Multi-table poker competition' },
        { w: 'BOOKMAKER', h: 'Pro who sets the betting odds' },
        { w: 'MONEYLINE', h: 'Straight-up bet on the winner' },
        { w: 'CASHOUT', h: 'Locking profit before the end' },
        { w: 'STRAIGHT', h: 'Five cards in numerical sequence' },
        { w: 'UNDERDOG', h: 'Team expected to lose with big odds' },
        { w: 'PARLAY', h: 'Multi-leg combined ticket' },
        { w: 'DEALER', h: 'Person running the casino table' }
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

    const seenKey = `dg_ah_seen_${lang}_${cat}`;
    let seen = [];
    try { seen = JSON.parse(localStorage.getItem(seenKey) || '[]'); } catch { seen = []; }
    if (!Array.isArray(seen)) seen = [];

    let unseen = pool.filter((item) => !seen.includes(item.w));
    if (unseen.length === 0) {
      seen = target ? [target.w] : [];
      unseen = pool.filter((item) => !seen.includes(item.w));
      if (unseen.length === 0) unseen = pool;
    }
    const pick = unseen[Math.floor(Math.random() * unseen.length)];
    seen.push(pick.w);
    try { localStorage.setItem(seenKey, JSON.stringify(seen.slice(-pool.length))); } catch {}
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
