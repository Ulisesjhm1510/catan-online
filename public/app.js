'use strict';

(() => {
  const RESOURCES = ['wood', 'brick', 'sheep', 'wheat', 'ore'];
  const RES_META = {
    wood: {
      label: 'Madera', icon: '🌲', grad: 'url(#terr-wood)', badgeBg: '#166534',
      svg: `<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true"><polygon points="16,3 25,16 19,16 26,25 6,25 13,16 7,16" fill="#4ade80" stroke="#14532d" stroke-width="1.5"/><rect x="14" y="25" width="4" height="4" fill="#92400e"/></svg>`
    },
    brick: {
      label: 'Ladrillo', icon: '🧱', grad: 'url(#terr-brick)', badgeBg: '#9a3412',
      svg: `<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true"><rect x="4" y="8" width="11" height="6" rx="1" fill="#fb923c" stroke="#7c2d12" stroke-width="1.3"/><rect x="17" y="8" width="11" height="6" rx="1" fill="#ea580c" stroke="#7c2d12" stroke-width="1.3"/><rect x="9" y="16" width="14" height="6" rx="1" fill="#f97316" stroke="#7c2d12" stroke-width="1.3"/><rect x="4" y="22" width="10" height="5" rx="1" fill="#c2410c" stroke="#7c2d12" stroke-width="1.3"/><rect x="16" y="22" width="12" height="5" rx="1" fill="#ea580c" stroke="#7c2d12" stroke-width="1.3"/></svg>`
    },
    sheep: {
      label: 'Oveja', icon: '🐑', grad: 'url(#terr-sheep)', badgeBg: '#4d7c0f',
      svg: `<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true"><circle cx="13" cy="17" r="6" fill="#f8fafc"/><circle cx="19" cy="16" r="6" fill="#f8fafc"/><circle cx="16" cy="12" r="5" fill="#f8fafc"/><circle cx="24" cy="15" r="3.5" fill="#334155"/><line x1="11" y1="22" x2="11" y2="27" stroke="#334155" stroke-width="2" stroke-linecap="round"/><line x1="20" y1="22" x2="20" y2="27" stroke="#334155" stroke-width="2" stroke-linecap="round"/></svg>`
    },
    wheat: {
      label: 'Trigo', icon: '🌾', grad: 'url(#terr-wheat)', badgeBg: '#a16207',
      svg: `<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true"><path d="M16 28 L16 6" stroke="#fef9c3" stroke-width="2" stroke-linecap="round"/><ellipse cx="12" cy="11" rx="3.5" ry="2" transform="rotate(-35 12 11)" fill="#fef08a"/><ellipse cx="20" cy="11" rx="3.5" ry="2" transform="rotate(35 20 11)" fill="#fef08a"/><ellipse cx="12" cy="17" rx="3.8" ry="2.1" transform="rotate(-35 12 17)" fill="#fde047"/><ellipse cx="20" cy="17" rx="3.8" ry="2.1" transform="rotate(35 20 17)" fill="#fde047"/><ellipse cx="16" cy="7" rx="2.3" ry="3.5" fill="#fef9c3"/></svg>`
    },
    ore: {
      label: 'Piedra', icon: '⛰️', grad: 'url(#terr-ore)', badgeBg: '#475569',
      svg: `<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true"><polygon points="4,26 14,7 22,26" fill="#94a3b8" stroke="#1e293b" stroke-width="1.4"/><polygon points="15,26 22,12 29,26" fill="#cbd5e1" stroke="#1e293b" stroke-width="1.4"/><polygon points="14,7 17,13 14,12 11,13" fill="#f8fafc"/></svg>`
    },
    desert: { label: 'Desierto', icon: '🏜️', grad: 'url(#terr-desert)', badgeBg: '#b45309' },
    gold: { label: 'Oro', icon: '✨', grad: 'url(#terr-gold)', badgeBg: '#b45309' },
    sea: { label: 'Mar', icon: '🌊', grad: 'url(#terr-sea)', badgeBg: '#0369a1' }
  };

  const DEV_META = {
    knight: { name: 'Caballero ⚔️', desc: 'Mueve al ladrón (o pirata) y roba 1 carta. Cuenta para Ejército Más Grande.' },
    vp: { name: 'Punto de Victoria ⭐', desc: '+1 PV secreto (se cuenta automáticamente).' },
    road_building: { name: 'Construcción de Caminos 🛣️', desc: 'Construye 2 caminos (o barcos en Navegantes) gratis inmediatamente.' },
    year_of_plenty: { name: 'Año de la Abundancia 🌾', desc: 'Toma 2 recursos cualesquiera de la banca.' },
    monopoly: { name: 'Monopolio 💰', desc: 'Elige un recurso y toma todas las cartas de ese tipo de los demás.' }
  };

  const BUILD_COSTS = {
    road: { wood: 1, brick: 1 },
    ship: { wood: 1, sheep: 1 },
    settlement: { wood: 1, brick: 1, sheep: 1, wheat: 1 },
    city: { wheat: 2, ore: 3 },
    devCard: { sheep: 1, wheat: 1, ore: 1 }
  };

  const TUTORIALS = {
    classic: [
      {
        title: '1. La Isla y tus Recursos 🏝️',
        body: 'Cada hexágono produce un recurso distinto (Madera, Ladrillo, Oveja, Trigo o Piedra) cuando los dados coinciden con su número. Los números 6 y 8 en rojo son los más frecuentes.'
      },
      {
        title: '2. Colocación Inicial (Serpiente) 🏠',
        body: 'Al empezar, cada jugador coloca 2 poblados y 2 caminos en orden ida y vuelta. Tu segundo poblado te regala 1 recurso de cada hexágono adyacente para arrancar.'
      },
      {
        title: '3. Tu Turno y Temporizadores ⏱️',
        body: 'Tienes 5 segundos para tocar los dados animados (o se tiran solos) y 1:30 por turno completo. Si sale 7, quienes tengan más de 7 cartas descartan la mitad y mueves al Ladrón para bloquear un hexágono y robar 1 carta.'
      },
      {
        title: '4. Construir y Comerciar 🤝',
        body: 'Usa tus mazos de recursos para construir Caminos, Poblados (respetando la distancia de 2 vértices), Ciudades (producen x2) o Cartas de Desarrollo. Puedes negociar con otros jugadores, con los Bots o usar tus Puertos (3:1 / 2:1).'
      },
      {
        title: '5. ¡Alcanza la Meta de Victoria! 🏆',
        body: 'Cada Poblado da 1 PV, cada Ciudad 2 PV, el Camino Más Largo (≥5) da +2 PV y el Ejército Más Grande (≥3 caballeros) da +2 PV. ¡El primero en llegar a la meta (10 PV por defecto) gana!'
      }
    ],
    seafarers: [
      {
        title: '1. El Archipiélago de Navegantes ⛵',
        body: 'Todos comienzan en la Isla Principal, pero alrededor del mar hay islas exteriores ricas en recursos y oro. ¡Deberás construir flotas para cruzar el océano!'
      },
      {
        title: '2. Barcos y Rutas Marítimas 🌊',
        body: 'Un Barco cuesta 1 Madera + 1 Oveja y se coloca en las aristas de mar conectadas a tus poblados costeros u otros barcos. Tus caminos y barcos conectados suman para la Ruta Comercial Más Larga (+2 PV).'
      },
      {
        title: '3. Los Ríos de Oro ✨',
        body: 'Las islas exteriores esconden hexágonos dorados de Río de Oro. Cuando sale su número, ¡puedes elegir libremente el recurso que quieras (2 si tienes ciudad)!'
      },
      {
        title: '4. El Pirata y el Ladrón ☠️',
        body: 'Al sacar 7 o jugar un Caballero, tú decides: toca una casilla de tierra para mover al Ladrón, o toca una casilla de mar para mover al Pirata, bloquear barcos nuevos ahí y robar a un capitán rival.'
      },
      {
        title: '5. Bono de Descubrimiento (+1 PV) 🏆',
        body: 'La primera vez que fundes un poblado en cada isla exterior recibes +1 PV de Descubrimiento automáticamente. La meta estándar de Navegantes es de 12 PV.'
      }
    ]
  };

  let ws = null;
  let state = { room: null, youId: null, game: null, timers: null };
  let serverClockOffset = 0;
  let buildMode = null; // null | 'road' | 'ship' | 'settlement' | 'city'
  let toastTimer = null;
  let victoryShownForTurn = null;

  // Animation & Tutorial state
  let lastAnimatedRollId = 0;
  let activeHighlightHexIds = new Set();
  let activeGainEvents = [];
  let recentMyGains = {};
  let productionTimer = null;
  let lastSeenChatCount = 0;
  let diceBtnRollInterval = null;
  let activeTutMode = 'classic';
  let activeTutStep = 0;

  let p2pGive = emptyRes();
  let p2pWant = emptyRes();
  let discardSelection = emptyRes();
  let goldPicks = [];

  function emptyRes() {
    return { wood: 0, brick: 0, sheep: 0, wheat: 0, ore: 0 };
  }

  function hasRes(res, cost) {
    if (!res) return false;
    return Object.entries(cost).every(([k, v]) => (res[k] || 0) >= v);
  }

  function $(id) {
    return document.getElementById(id);
  }

  // Fallback for <dialog closedby="any"> (Modern Web Guidance)
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => { pressedOutside = isOutside(e, dialog); });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e, dialog)) dialog.close();
      });
    }
  }

  for (const id of ['discard-dialog', 'steal-dialog', 'gold-dialog']) {
    $(id).addEventListener('cancel', (e) => e.preventDefault());
  }

  document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dlg = $(btn.getAttribute('data-close-dialog'));
      if (dlg && dlg.open) dlg.close();
    });
  });

  // Mobile Drawer
  function openDrawer() {
    $('right-drawer').classList.add('drawer-open');
    $('drawer-backdrop').classList.remove('hidden');
    $('chat-unread-dot').classList.add('hidden');
  }

  function closeDrawer() {
    $('right-drawer').classList.remove('drawer-open');
    $('drawer-backdrop').classList.add('hidden');
  }

  $('btn-toggle-drawer').addEventListener('click', openDrawer);
  $('btn-close-drawer').addEventListener('click', closeDrawer);
  $('drawer-backdrop').addEventListener('click', closeDrawer);

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
  }

  function showLobbyError(msg) {
    const el = $('lobby-error');
    el.textContent = msg;
    el.classList.remove('hidden');
  }

  function clearLobbyError() {
    $('lobby-error').classList.add('hidden');
  }

  // --- Interactive Tutorials ---

  function openTutorial(mode = 'classic') {
    activeTutMode = mode === 'seafarers' ? 'seafarers' : 'classic';
    activeTutStep = 0;
    renderTutorial();
    $('rules-dialog').showModal();
  }

  function renderTutorial() {
    const steps = TUTORIALS[activeTutMode];
    const step = steps[activeTutStep];
    $('tut-tab-classic').classList.toggle('active', activeTutMode === 'classic');
    $('tut-tab-seafarers').classList.toggle('active', activeTutMode === 'seafarers');

    $('tutorial-card').innerHTML = `
      <div class="tutorial-step-head">${step.title}</div>
      <p class="tutorial-step-body">${step.body}</p>
    `;

    $('tutorial-dots').innerHTML = steps
      .map((_, i) => `<span class="tut-dot ${i === activeTutStep ? 'active' : ''}"></span>`)
      .join('');

    $('btn-tut-prev').disabled = activeTutStep === 0;
    $('btn-tut-next').disabled = activeTutStep === steps.length - 1;
  }

  $('tut-tab-classic').addEventListener('click', () => { activeTutMode = 'classic'; activeTutStep = 0; renderTutorial(); });
  $('tut-tab-seafarers').addEventListener('click', () => { activeTutMode = 'seafarers'; activeTutStep = 0; renderTutorial(); });
  $('btn-tut-prev').addEventListener('click', () => { if (activeTutStep > 0) { activeTutStep--; renderTutorial(); } });
  $('btn-tut-next').addEventListener('click', () => { if (activeTutStep < TUTORIALS[activeTutMode].length - 1) { activeTutStep++; renderTutorial(); } });

  $('btn-lobby-tut-classic').addEventListener('click', () => openTutorial('classic'));
  $('btn-lobby-tut-seafarers').addEventListener('click', () => openTutorial('seafarers'));
  $('btn-settings-tutorial').addEventListener('click', () => openTutorial(state.room?.settings?.mode || 'classic'));
  $('btn-open-rules').addEventListener('click', () => openTutorial(state.game?.mode || 'classic'));

  // --- WebSocket Connection ---

  function connectWS(onOpenAction) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      if (onOpenAction) onOpenAction();
      return;
    }
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    ws = new WebSocket(`${proto}//${location.host}`);

    ws.addEventListener('open', () => {
      if (onOpenAction) onOpenAction();
    });

    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.type === 'error') {
        if (!state.room) showLobbyError(msg.message);
        else showToast(msg.message);
        return;
      }
      if (msg.type === 'joined') {
        sessionStorage.setItem('catan_room', msg.code);
        sessionStorage.setItem('catan_token', msg.token);
        const url = new URL(location.href);
        url.searchParams.set('room', msg.code);
        history.replaceState(null, '', url.toString());
        clearLobbyError();
        return;
      }
      if (msg.type === 'state') {
        state.room = msg.room;
        state.youId = msg.youId;
        state.game = msg.game;
        state.timers = msg.timers || null;
        if (msg.timers && msg.timers.serverNow) {
          serverClockOffset = msg.timers.serverNow - Date.now();
        }
        if (msg.room && msg.room.chat.length > lastSeenChatCount) {
          if (!$('right-drawer').classList.contains('drawer-open') && lastSeenChatCount > 0) {
            $('chat-unread-dot').classList.remove('hidden');
          }
          lastSeenChatCount = msg.room.chat.length;
        }
        renderAll();
      }
    });

    ws.addEventListener('close', () => {
      if (state.room) {
        showToast('Conexión perdida. Reconectando...');
        setTimeout(() => {
          const savedCode = sessionStorage.getItem('catan_room');
          const savedToken = sessionStorage.getItem('catan_token');
          if (savedCode && savedToken) {
            connectWS(() => send({ type: 'join_room', code: savedCode, token: savedToken }));
          }
        }, 1800);
      }
    });
  }

  function send(payload) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  function sendAction(action, extra = {}) {
    send({ type: 'action', action, ...extra });
  }

  // --- Live Synchronized Timer Ticker (5s dice + 1:30 turn) ---

  function updateTimersUI() {
    const turnPill = $('turn-timer-pill');
    const diceBadge = $('dice-timer-badge');
    const t = state.timers;
    const g = state.game;

    if (!g || g.phase === 'finished' || !t || !t.enabled) {
      turnPill.classList.add('hidden');
      diceBadge.classList.add('hidden');
      return;
    }

    const now = Date.now() + serverClockOffset;

    if (t.turnDeadline) {
      const remSec = Math.max(0, Math.ceil((t.turnDeadline - now) / 1000));
      const m = Math.floor(remSec / 60);
      const s = String(remSec % 60).padStart(2, '0');
      turnPill.textContent = `⏱️ ${m}:${s}`;
      turnPill.classList.remove('hidden', 'warn', 'danger');
      if (remSec <= 10) turnPill.classList.add('danger');
      else if (remSec <= 25) turnPill.classList.add('warn');
    } else {
      turnPill.classList.add('hidden');
    }

    const isMyRoll = g.currentPlayerId === state.youId && g.phase === 'roll';
    if (isMyRoll && t.diceDeadline) {
      const remDice = Math.max(0, Math.ceil((t.diceDeadline - now) / 1000));
      diceBadge.textContent = `${remDice}s`;
      diceBadge.classList.remove('hidden');
      diceBadge.classList.toggle('urgent', remDice <= 2);
    } else {
      diceBadge.classList.add('hidden');
    }
  }

  setInterval(updateTimersUI, 250);

  // --- Lobby Events & Live Room Settings ---

  $('btn-create-room').addEventListener('click', () => {
    clearLobbyError();
    const name = $('player-name').value.trim() || 'Jugador 1';
    connectWS(() => send({ type: 'create_room', name }));
  });

  $('btn-join-room').addEventListener('click', () => {
    clearLobbyError();
    const name = $('player-name').value.trim() || 'Jugador';
    const code = $('room-code-input').value.trim().toUpperCase();
    if (code.length < 4) return showLobbyError('Ingresa el código de 4 letras de la sala.');
    connectWS(() => send({ type: 'join_room', code, name }));
  });

  function pushSettingsChange(partial) {
    send({ type: 'update_settings', settings: partial });
  }

  $('set-mode').addEventListener('change', (e) => pushSettingsChange({ mode: e.target.value }));
  $('set-vp').addEventListener('change', (e) => pushSettingsChange({ victoryPoints: Number(e.target.value) }));
  $('set-bot-speed').addEventListener('change', (e) => pushSettingsChange({ botDelayMs: Number(e.target.value) }));
  $('set-timers').addEventListener('change', (e) => pushSettingsChange({ timersEnabled: e.target.checked }));
  $('set-friendly-robber').addEventListener('change', (e) => pushSettingsChange({ friendlyRobber: e.target.checked }));

  $('btn-add-bot').addEventListener('click', () => send({ type: 'add_bot' }));
  $('btn-start-game').addEventListener('click', () => send({ type: 'start_game' }));
  $('btn-restart-game').addEventListener('click', () => {
    $('victory-dialog').close();
    send({ type: 'restart_game' });
  });

  function copyInviteLink() {
    if (!state.room) return;
    const url = `${location.origin}/?room=${state.room.code}`;
    navigator.clipboard.writeText(url).then(
      () => showToast(`Enlace copiado: sala ${state.room.code}`),
      () => showToast(`Código de sala: ${state.room.code}`)
    );
  }
  $('btn-copy-link').addEventListener('click', copyInviteLink);
  $('btn-copy-game-link').addEventListener('click', copyInviteLink);

  (function initFromUrl() {
    const params = new URLSearchParams(location.search);
    const urlRoom = (params.get('room') || '').toUpperCase();
    const savedRoom = sessionStorage.getItem('catan_room');
    const savedToken = sessionStorage.getItem('catan_token');

    if (urlRoom) $('room-code-input').value = urlRoom;
    if (savedRoom && savedToken && (!urlRoom || urlRoom === savedRoom)) {
      connectWS(() => send({ type: 'join_room', code: savedRoom, token: savedToken }));
    }
  })();

  // --- Sidebar Tabs & Chat ---

  $('tab-log').addEventListener('click', () => {
    $('tab-log').classList.add('active');
    $('tab-chat').classList.remove('active');
    $('panel-log').classList.remove('hidden');
    $('panel-chat').classList.add('hidden');
  });

  $('tab-chat').addEventListener('click', () => {
    $('tab-chat').classList.add('active');
    $('tab-log').classList.remove('active');
    $('panel-chat').classList.remove('hidden');
    $('panel-log').classList.add('hidden');
  });

  $('chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('chat-input');
    const text = input.value.trim();
    if (!text) return;
    send({ type: 'chat', text });
    input.value = '';
  });

  // --- Action Dock & Animated Dual-Dice Button ---

  let pendingDiceTarget = null;

  function animateDiceButton(finalD1, finalD2) {
    const btn = $('btn-roll-dice');
    const d1El = $('btn-die-1');
    const d2El = $('btn-die-2');
    if (!btn || !d1El || !d2El) return;

    if (finalD1 && finalD2) {
      pendingDiceTarget = { d1: finalD1, d2: finalD2 };
    }

    // If already mid-roll from user click, just let it finish and land on pendingDiceTarget!
    if (diceBtnRollInterval) return;

    btn.classList.remove('is-rolling');
    void btn.offsetWidth;
    btn.classList.add('is-rolling');

    let ticks = 0;
    diceBtnRollInterval = setInterval(() => {
      ticks++;
      renderDieFace(d1El, Math.floor(Math.random() * 6) + 1);
      renderDieFace(d2El, Math.floor(Math.random() * 6) + 1);
      if (ticks >= 6) {
        clearInterval(diceBtnRollInterval);
        diceBtnRollInterval = null;
        const target = pendingDiceTarget || (state.game && state.game.lastDice);
        pendingDiceTarget = null;
        if (target) {
          renderDieFace(d1El, target.d1);
          renderDieFace(d2El, target.d2);
        }
        btn.classList.remove('is-rolling');
      }
    }, 65);
  }

  $('btn-roll-dice').addEventListener('click', () => {
    buildMode = null;
    pendingDiceTarget = null;
    animateDiceButton();
    sendAction('roll_dice');
  });

  $('btn-build-road').addEventListener('click', () => {
    buildMode = buildMode === 'road' ? null : 'road';
    renderGame();
  });

  $('btn-build-ship').addEventListener('click', () => {
    buildMode = buildMode === 'ship' ? null : 'ship';
    renderGame();
  });

  $('btn-build-settlement').addEventListener('click', () => {
    buildMode = buildMode === 'settlement' ? null : 'settlement';
    renderGame();
  });

  $('btn-build-city').addEventListener('click', () => {
    buildMode = buildMode === 'city' ? null : 'city';
    renderGame();
  });

  $('btn-buy-dev').addEventListener('click', () => {
    buildMode = null;
    sendAction('buy_dev_card');
  });

  $('btn-end-turn').addEventListener('click', () => {
    buildMode = null;
    sendAction('end_turn');
  });

  // --- Visual Card-Based Trade Dialog (Zero Dropdowns) ---

  let bankGiveSelected = null;
  let bankReceiveSelected = null;

  $('btn-open-trade').addEventListener('click', () => {
    buildMode = null;
    p2pGive = emptyRes();
    p2pWant = emptyRes();
    bankGiveSelected = null;
    bankReceiveSelected = null;
    // Default to Player-to-Player tab
    $('trade-tab-player').classList.add('active');
    $('trade-tab-bank').classList.remove('active');
    $('trade-player-panel').classList.remove('hidden');
    $('trade-bank-panel').classList.add('hidden');
    renderTradeModal();
    $('trade-dialog').showModal();
  });

  $('trade-tab-bank').addEventListener('click', () => {
    $('trade-tab-bank').classList.add('active');
    $('trade-tab-player').classList.remove('active');
    $('trade-bank-panel').classList.remove('hidden');
    $('trade-player-panel').classList.add('hidden');
    renderTradeModal();
  });

  $('trade-tab-player').addEventListener('click', () => {
    $('trade-tab-player').classList.add('active');
    $('trade-tab-bank').classList.remove('active');
    $('trade-player-panel').classList.remove('hidden');
    $('trade-bank-panel').classList.add('hidden');
    renderTradeModal();
  });

  $('btn-clear-p2p').addEventListener('click', () => {
    p2pGive = emptyRes();
    p2pWant = emptyRes();
    renderTradeModal();
  });

  function renderTradeTray(container, mapObj) {
    container.innerHTML = '';
    let total = 0;
    for (const r of RESOURCES) {
      for (let i = 0; i < (mapObj[r] || 0); i++) {
        total++;
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `trade-chip-card card-${r}`;
        chip.title = `Quitar 1 ${RES_META[r].label}`;
        chip.innerHTML = RES_META[r].svg;
        chip.addEventListener('click', () => {
          mapObj[r] = Math.max(0, mapObj[r] - 1);
          renderTradeModal();
        });
        container.appendChild(chip);
      }
    }
    if (total === 0) {
      container.innerHTML = '<span class="tray-empty-hint">Vacío</span>';
    }
    return total;
  }

  function renderTradeModal() {
    const g = state.game;
    if (!g) return;
    const me = g.players.find((p) => p.id === state.youId);

    // 1. Player-to-Player Trays & Visual Card Pickers
    const giveTotal = renderTradeTray($('p2p-give-tray'), p2pGive);
    const wantTotal = renderTradeTray($('p2p-want-tray'), p2pWant);
    $('btn-send-trade-offer').disabled = !(giveTotal > 0 && wantTotal > 0);

    const givePicker = $('p2p-give-picker');
    givePicker.innerHTML = '';
    for (const r of RESOURCES) {
      const remaining = (me.resources[r] || 0) - (p2pGive[r] || 0);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `trade-pick-card card-${r}`;
      btn.disabled = remaining <= 0;
      btn.innerHTML = `
        ${RES_META[r].svg}
        <span class="pick-lbl">${RES_META[r].label}</span>
        <span class="trade-avail-pill">${remaining}</span>
      `;
      btn.addEventListener('click', () => {
        if (remaining > 0) {
          p2pGive[r]++;
          renderTradeModal();
        }
      });
      givePicker.appendChild(btn);
    }

    const wantPicker = $('p2p-want-picker');
    wantPicker.innerHTML = '';
    for (const r of RESOURCES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `trade-pick-card card-${r}`;
      btn.innerHTML = `
        ${RES_META[r].svg}
        <span class="pick-lbl">${RES_META[r].label}</span>
      `;
      btn.addEventListener('click', () => {
        if (p2pWant[r] < 9) {
          p2pWant[r]++;
          renderTradeModal();
        }
      });
      wantPicker.appendChild(btn);
    }

    // 2. Bank / Port Visual Card Pickers
    const bankGivePicker = $('bank-give-picker');
    bankGivePicker.innerHTML = '';
    for (const r of RESOURCES) {
      const rate = g.bankRates[r] || 4;
      const have = me.resources[r] || 0;
      const canAfford = have >= rate;
      if (bankGiveSelected === r && !canAfford) bankGiveSelected = null;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `trade-pick-card card-${r} ${bankGiveSelected === r ? 'selected' : ''}`;
      btn.disabled = !canAfford;
      btn.innerHTML = `
        <span class="trade-rate-pill">${rate}:1</span>
        ${RES_META[r].svg}
        <span class="pick-lbl">${RES_META[r].label}</span>
        <span class="trade-avail-pill">${have}</span>
      `;
      btn.addEventListener('click', () => {
        bankGiveSelected = r;
        if (bankReceiveSelected === r) bankReceiveSelected = null;
        renderTradeModal();
      });
      bankGivePicker.appendChild(btn);
    }

    const bankRecPicker = $('bank-receive-picker');
    bankRecPicker.innerHTML = '';
    for (const r of RESOURCES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `trade-pick-card card-${r} ${bankReceiveSelected === r ? 'selected' : ''}`;
      btn.disabled = bankGiveSelected === r;
      btn.innerHTML = `
        ${RES_META[r].svg}
        <span class="pick-lbl">${RES_META[r].label}</span>
      `;
      btn.addEventListener('click', () => {
        bankReceiveSelected = r;
        renderTradeModal();
      });
      bankRecPicker.appendChild(btn);
    }

    const summaryEl = $('bank-trade-summary');
    const validBank = Boolean(bankGiveSelected && bankReceiveSelected && bankGiveSelected !== bankReceiveSelected);
    $('btn-confirm-bank-trade').disabled = !validBank;
    if (validBank) {
      const rate = g.bankRates[bankGiveSelected] || 4;
      summaryEl.textContent = `⚓ Entregas ${rate} ${RES_META[bankGiveSelected].icon} ${RES_META[bankGiveSelected].label}  ➔  Recibes 1 ${RES_META[bankReceiveSelected].icon} ${RES_META[bankReceiveSelected].label}`;
    } else {
      summaryEl.textContent = 'Toca una carta que puedas entregar y luego la carta que deseas recibir.';
    }
  }

  function renderStepperList(container, mapObj, maxFn, onChange) {
    container.innerHTML = '';
    for (const r of RESOURCES) {
      const row = document.createElement('div');
      row.className = 'stepper-row';
      row.innerHTML = `
        <span>${RES_META[r].icon} ${RES_META[r].label}</span>
        <div class="stepper-btns">
          <button type="button" data-dir="-1">−</button>
          <strong>${mapObj[r]}</strong>
          <button type="button" data-dir="1">+</button>
        </div>
      `;
      row.querySelectorAll('button').forEach((btn) => {
        btn.addEventListener('click', () => {
          const dir = Number(btn.dataset.dir);
          const next = mapObj[r] + dir;
          if (next < 0 || next > maxFn(r)) return;
          mapObj[r] = next;
          renderStepperList(container, mapObj, maxFn, onChange);
          if (onChange) onChange();
        });
      });
      container.appendChild(row);
    }
  }

  $('btn-confirm-bank-trade').addEventListener('click', () => {
    if (!bankGiveSelected || !bankReceiveSelected) return;
    sendAction('bank_trade', { give: bankGiveSelected, receive: bankReceiveSelected });
    $('trade-dialog').close();
  });

  $('btn-send-trade-offer').addEventListener('click', () => {
    sendAction('propose_trade', { give: p2pGive, want: p2pWant });
    $('trade-dialog').close();
  });

  // --- Development Cards (Rendered Directly in Hand + Modal Picker for Year of Plenty / Monopoly) ---

  function renderDevDialog() {
    const g = state.game;
    const me = g.players.find((p) => p.id === state.youId);
    const list = $('dev-cards-list');
    const picker = $('dev-extra-picker');
    picker.classList.add('hidden');
    picker.innerHTML = '';
    list.innerHTML = '';

    if (!me.devCards || me.devCards.length === 0) {
      list.innerHTML = '<p class="helper-text">Aún no tienes cartas de desarrollo.</p>';
      return;
    }

    const isMyTurn = g.currentPlayerId === state.youId;
    for (const card of me.devCards) {
      const meta = DEV_META[card.type];
      const canPlay =
        isMyTurn &&
        !g.playedDevCardThisTurn &&
        card.type !== 'vp' &&
        card.boughtTurn < g.turnNumber &&
        (g.phase === 'main' || (g.phase === 'roll' && card.type === 'knight'));

      const row = document.createElement('div');
      row.className = 'dev-card-row';
      row.innerHTML = `
        <div>
          <strong>${meta.name}</strong>
          <div class="helper-text">${meta.desc}</div>
        </div>
      `;
      if (card.type !== 'vp') {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-primary btn-sm';
        btn.textContent = card.boughtTurn === g.turnNumber ? 'Próx. turno' : 'Jugar';
        btn.disabled = !canPlay;
        btn.addEventListener('click', () => handlePlayDevCard(card));
        row.appendChild(btn);
      }
      list.appendChild(row);
    }
  }

  function handlePlayDevCard(card) {
    if (card.type === 'knight' || card.type === 'road_building') {
      sendAction('play_dev_card', { cardId: card.id });
      $('dev-dialog').close();
      return;
    }

    const picker = $('dev-extra-picker');
    picker.classList.remove('hidden');
    const resOptions = RESOURCES.map((r) => `<option value="${r}">${RES_META[r].icon} ${RES_META[r].label}</option>`).join('');

    if (card.type === 'year_of_plenty') {
      picker.innerHTML = `
        <strong>Elige 2 recursos gratis:</strong>
        <div style="display:flex;gap:8px;">
          <select id="yop-r1">${resOptions}</select>
          <select id="yop-r2">${resOptions}</select>
        </div>
        <button id="btn-confirm-yop" type="button" class="btn btn-primary btn-sm">Confirmar</button>
      `;
      $('btn-confirm-yop').addEventListener('click', () => {
        sendAction('play_dev_card', {
          cardId: card.id,
          payload: { res1: $('yop-r1').value, res2: $('yop-r2').value }
        });
        $('dev-dialog').close();
      });
    } else if (card.type === 'monopoly') {
      picker.innerHTML = `
        <strong>Elige el recurso a monopolizar:</strong>
        <select id="mono-res">${resOptions}</select>
        <button id="btn-confirm-mono" type="button" class="btn btn-primary btn-sm">Confirmar Monopolio</button>
      `;
      $('btn-confirm-mono').addEventListener('click', () => {
        sendAction('play_dev_card', {
          cardId: card.id,
          payload: { resource: $('mono-res').value }
        });
        $('dev-dialog').close();
      });
    }
  }

  $('btn-confirm-discard').addEventListener('click', () => {
    sendAction('discard', { cards: discardSelection });
    $('discard-dialog').close();
  });

  $('btn-clear-gold').addEventListener('click', () => {
    goldPicks = [];
    updateGoldDialogUI();
  });

  $('btn-confirm-gold').addEventListener('click', () => {
    sendAction('pick_gold', { resources: goldPicks });
    goldPicks = [];
    $('gold-dialog').close();
  });

  function updateGoldDialogUI() {
    const need = state.game?.pendingGoldPicks?.[state.youId] || 0;
    $('gold-required-count').textContent = need;
    $('gold-chosen-list').textContent = goldPicks.length
      ? goldPicks.map((r) => `${RES_META[r].icon} ${RES_META[r].label}`).join(', ')
      : '—';
    $('btn-confirm-gold').disabled = goldPicks.length !== need;
  }

  // --- One-Shot Roll & Resource Gain Animations (Never Replayed on Re-Render) ---

  function triggerRollAnimations(prod) {
    const diceEl = $('dice-display');
    diceEl.classList.remove('dice-rolling');
    void diceEl.offsetWidth;
    diceEl.classList.add('dice-rolling');
    setTimeout(() => diceEl.classList.remove('dice-rolling'), 650);

    animateDiceButton(prod.dice.d1, prod.dice.d2);

    const events = prod.events || [];
    recentMyGains = {};
    for (const ev of events) {
      if (ev.playerId === state.youId && RESOURCES.includes(ev.resource)) {
        recentMyGains[ev.resource] = (recentMyGains[ev.resource] || 0) + ev.amount;
      }
    }

    // Spawn one-shot hex halos & floating gain badges in the independent FX SVG overlay
    const fxSvg = $('catan-fx-overlay');
    const g = state.game;
    if (fxSvg && g) {
      fxSvg.setAttribute('viewBox', g.isSeafarers ? '-345 -320 690 640' : '-325 -300 650 600');
      fxSvg.innerHTML = '';

      for (const hid of (prod.hexIds || [])) {
        const hex = g.hexes[hid];
        if (!hex) continue;
        const pts = hex.vertices.map((vid) => `${g.vertices[vid].x},${g.vertices[vid].y}`).join(' ');
        fxSvg.appendChild(svgEl('polygon', { points: pts, class: 'fx-hex-halo' }));
      }

      const offsetByVertex = {};
      for (const ev of events) {
        const v = g.vertices[ev.vertexId];
        if (!v) continue;
        const idx = offsetByVertex[ev.vertexId] || 0;
        offsetByVertex[ev.vertexId] = idx + 1;

        const px = v.x;
        const py = v.y - 20 - idx * 23;
        const popGrp = svgEl('g', { class: 'svg-gain-pop' });
        popGrp.appendChild(svgEl('rect', {
          x: px - 36, y: py - 11, width: 72, height: 21, rx: 10.5,
          fill: '#0b192b', stroke: ev.playerColor, 'stroke-width': 2
        }));
        const label = svgEl('text', {
          x: px, y: py,
          'text-anchor': 'middle', 'dominant-baseline': 'central',
          fill: '#fef3c7', 'font-size': '11', 'font-weight': '800'
        });
        label.textContent = `+${ev.amount}${RES_META[ev.resource].icon} ${ev.playerName.slice(0, 6)}`;
        popGrp.appendChild(label);
        fxSvg.appendChild(popGrp);
      }
    }

    const banner = $('production-banner');
    if (prod.dice.total === 7) {
      banner.innerHTML = `<span class="prod-chip">🎲 7 · 🏴‍☠️ ¡El Ladrón entra en acción!</span>`;
    } else if (events.length === 0) {
      banner.innerHTML = `<span class="prod-chip">🎲 ${prod.dice.total} · Nadie recibe recursos</span>`;
    } else {
      const byPlayer = new Map();
      for (const ev of events) {
        if (!byPlayer.has(ev.playerId)) {
          byPlayer.set(ev.playerId, { name: ev.playerName, color: ev.playerColor, gains: {} });
        }
        const entry = byPlayer.get(ev.playerId);
        entry.gains[ev.resource] = (entry.gains[ev.resource] || 0) + ev.amount;
      }
      const chips = [...byPlayer.values()].map((p) => {
        const resStr = Object.entries(p.gains)
          .map(([r, n]) => `+${n}${RES_META[r].icon}`)
          .join(' ');
        return `<span class="prod-chip"><span class="color-dot" style="background:${p.color}"></span>${escapeHtml(p.name)} ${resStr}</span>`;
      });
      banner.innerHTML = `<span class="prod-chip" style="background:rgba(245,158,11,0.28);color:#fde68a;">🎲 ${prod.dice.total}</span>${chips.join('')}`;
    }
    banner.classList.remove('hidden');

    clearTimeout(productionTimer);
    productionTimer = setTimeout(() => {
      if (fxSvg) fxSvg.innerHTML = '';
      banner.classList.add('hidden');
    }, 2600);
  }

  // --- Visual Fanned Card Deck Helpers ---

  function renderMiniFan(count, backClass) {
    if (count <= 0) {
      return `<span class="mini-fan"><span class="mini-card-empty"></span></span><span class="mini-count-pill">0</span>`;
    }
    const visible = Math.min(count, 5);
    let cardsHtml = '';
    for (let i = 0; i < visible; i++) {
      const rot = (i - (visible - 1) / 2) * 5;
      cardsHtml += `<span class="mini-card-back ${backClass}" style="transform:rotate(${rot}deg)"></span>`;
    }
    return `<span class="mini-fan">${cardsHtml}</span><span class="mini-count-pill">${count}</span>`;
  }

  function renderMyCardHand(resources) {
    const container = $('my-card-hand');
    container.innerHTML = '';

    for (const r of RESOURCES) {
      const count = resources[r] || 0;
      const meta = RES_META[r];
      const gained = recentMyGains[r] || 0;

      const stack = document.createElement('div');
      stack.className = `card-stack ${count === 0 ? 'empty' : ''} ${gained > 0 ? 'card-gained' : ''}`;
      stack.title = `${meta.label}: ${count}`;

      const backLayers = Math.min(Math.max(count - 1, 0), 4);
      for (let i = backLayers; i >= 1; i--) {
        const layer = document.createElement('div');
        layer.className = `card-layer card-${r}`;
        const offsetX = -i * 2.5;
        const offsetY = -i * 2.2;
        const rot = -i * 2.4;
        layer.style.transform = `translate(${offsetX}px, ${offsetY}px) rotate(${rot}deg)`;
        layer.style.filter = `brightness(${1 - i * 0.1})`;
        stack.appendChild(layer);
      }

      const face = document.createElement('div');
      face.className = `card-face card-${r}`;
      face.innerHTML = `${meta.svg}<span class="card-label">${meta.label}</span>`;
      stack.appendChild(face);

      const badge = document.createElement('span');
      badge.className = 'card-count-badge';
      badge.textContent = count;
      stack.appendChild(badge);

      if (gained > 0) {
        const pop = document.createElement('span');
        pop.className = 'card-gain-float';
        pop.textContent = `+${gained}`;
        stack.appendChild(pop);
      }

      container.appendChild(stack);
    }

    // Consume gains immediately so subsequent clicks/renders NEVER replay the bounce or +N float
    recentMyGains = {};
  }

  function renderDieFace(container, value) {
    const pipCoords = {
      1: [[14, 14]],
      2: [[8, 8], [20, 20]],
      3: [[8, 8], [14, 14], [20, 20]],
      4: [[8, 8], [20, 8], [8, 20], [20, 20]],
      5: [[8, 8], [20, 8], [14, 14], [8, 20], [20, 20]],
      6: [[8, 7], [20, 7], [8, 14], [20, 14], [8, 21], [20, 21]]
    };
    const dots = (pipCoords[value] || pipCoords[1])
      .map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="2.8" fill="${value === 1 ? '#dc2626' : '#0f172a'}"/>`)
      .join('');
    container.innerHTML = `<svg viewBox="0 0 28 28" width="26" height="26">${dots}</svg>`;
  }

  // --- Master Render ---

  function renderAll() {
    if (!state.room) return;
    if (!state.room.started) {
      $('lobby-view').classList.remove('hidden');
      $('game-view').classList.add('hidden');
      renderLobby();
    } else {
      $('lobby-view').classList.add('hidden');
      $('game-view').classList.remove('hidden');
      renderGame();
    }
    updateTimersUI();
  }

  function renderLobby() {
    $('entry-panel').classList.add('hidden');
    $('waiting-panel').classList.remove('hidden');
    $('lobby-room-code').textContent = state.room.code;
    $('seat-count').textContent = state.room.players.length;

    const amHost = state.room.hostId === state.youId;
    const s = state.room.settings || {};

    // Sync settings controls (host editable, guests read-only)
    $('set-mode').value = s.mode || 'classic';
    $('set-vp').value = String(s.victoryPoints || 10);
    $('set-bot-speed').value = String(s.botDelayMs || 2000);
    $('set-timers').checked = Boolean(s.timersEnabled);
    $('set-friendly-robber').checked = Boolean(s.friendlyRobber);

    for (const id of ['set-mode', 'set-vp', 'set-bot-speed', 'set-timers', 'set-friendly-robber']) {
      $(id).disabled = !amHost;
    }

    const list = $('lobby-player-list');
    list.innerHTML = '';

    for (const p of state.room.players) {
      const li = document.createElement('li');
      li.className = 'player-seat';
      li.innerHTML = `
        <div class="seat-left">
          <span class="color-dot" style="background:${p.color.hex}"></span>
          <strong>${escapeHtml(p.name)}</strong>
          ${p.isHost ? '<span class="badge badge-host">Anfitrión</span>' : ''}
          ${p.isBot ? '<span class="badge">Bot IA</span>' : ''}
          ${p.id === state.youId ? '<span class="badge">Tú</span>' : ''}
        </div>
      `;
      if (amHost && p.isBot) {
        const rm = document.createElement('button');
        rm.type = 'button';
        rm.className = 'btn btn-ghost btn-sm';
        rm.textContent = 'Quitar';
        rm.addEventListener('click', () => send({ type: 'remove_bot', botId: p.id }));
        li.appendChild(rm);
      }
      list.appendChild(li);
    }

    if (amHost) {
      $('host-controls').classList.remove('hidden');
      $('guest-wait-msg').classList.add('hidden');
      $('btn-add-bot').disabled = state.room.players.length >= 4;
      $('btn-start-game').disabled = state.room.players.length < 3;
    } else {
      $('host-controls').classList.add('hidden');
      $('guest-wait-msg').classList.remove('hidden');
    }
  }

  function renderGame() {
    const g = state.game;
    if (!g) return;
    const me = g.players.find((p) => p.id === state.youId);
    const current = g.players.find((p) => p.id === g.currentPlayerId);
    const isMyTurn = g.currentPlayerId === state.youId;

    if (!isMyTurn || g.phase !== 'main') {
      buildMode = null;
    }

    if (g.lastProduction && g.lastProduction.rollId > lastAnimatedRollId) {
      lastAnimatedRollId = g.lastProduction.rollId;
      triggerRollAnimations(g.lastProduction);
    }

    $('hud-brand').textContent = g.isSeafarers ? '⛵ Navegantes' : '⬡ Catán';
    $('hud-room-code').textContent = state.room.code;
    $('hud-turn-banner').textContent = isMyTurn ? '⭐ ¡Tu turno!' : `Turno: ${current.name}`;
    $('scoreboard-title').textContent = `Colonos · Meta ${g.victoryTarget} PV`;
    $('award-road-label').textContent = g.isSeafarers ? '⛵ Ruta Más Larga' : '🛣️ Camino Más Largo';
    $('phase-prompt').textContent = getPhasePrompt(g, isMyTurn, current);

    // Toggle Seafarers Ship button
    $('btn-build-ship').classList.toggle('hidden', !g.isSeafarers);

    // Dice button wiggle when it's YOUR turn to roll
    const isMyRoll = isMyTurn && g.phase === 'roll';
    $('btn-roll-dice').classList.toggle('dice-my-turn', isMyRoll);

    if (g.lastDice) {
      $('dice-display').classList.remove('hidden');
      renderDieFace($('die-1'), g.lastDice.d1);
      renderDieFace($('die-2'), g.lastDice.d2);
      $('die-total').textContent = g.lastDice.total;
      if (!diceBtnRollInterval) {
        renderDieFace($('btn-die-1'), g.lastDice.d1);
        renderDieFace($('btn-die-2'), g.lastDice.d2);
      }
    } else {
      $('dice-display').classList.add('hidden');
      if (!diceBtnRollInterval) {
        renderDieFace($('btn-die-1'), 5);
        renderDieFace($('btn-die-2'), 2);
      }
    }

    // Scoreboard + Mobile Strip
    const sb = $('scoreboard');
    const mobileStrip = $('mobile-players-strip');
    sb.innerHTML = '';
    mobileStrip.innerHTML = '';

    for (const p of g.players) {
      const vpText = p.totalVP !== null && p.totalVP !== p.publicVP
        ? `${p.publicVP}(+${p.totalVP - p.publicVP}) PV`
        : `${p.publicVP} PV`;

      const card = document.createElement('div');
      card.className = `player-card ${p.id === g.currentPlayerId ? 'active-turn' : ''}`;
      card.innerHTML = `
        <div class="player-card-top">
          <div class="player-name-wrap">
            <span class="color-dot" style="background:${p.color.hex}"></span>
            <span>${escapeHtml(p.name)}${p.id === state.youId ? ' (Tú)' : ''}</span>
          </div>
          <span class="vp-badge">${vpText}</span>
        </div>
        <div class="player-decks-row">
          <span class="mini-fan-group" title="Cartas de recurso">${renderMiniFan(p.resourceCount, 'res-back')}</span>
          <span class="mini-fan-group" title="Cartas de desarrollo">${renderMiniFan(p.devCardCount, 'dev-back')}</span>
          <span class="mini-fan-group" title="Caballeros">⚔️ <strong>${p.knightsPlayed}</strong></span>
          ${g.isSeafarers && p.discoveredIslands > 0 ? `<span class="mini-fan-group" title="Islas descubiertas">🏝️<strong>+${p.discoveredIslands}</strong></span>` : ''}
        </div>
      `;
      sb.appendChild(card);

      const pill = document.createElement('div');
      pill.className = `mobile-player-pill ${p.id === g.currentPlayerId ? 'active-turn' : ''}`;
      pill.innerHTML = `
        <span class="color-dot" style="background:${p.color.hex}"></span>
        <span>${escapeHtml(p.name)}</span>
        <span class="vp-mini">${vpText}</span>
        ${renderMiniFan(p.resourceCount, 'res-back')}
      `;
      mobileStrip.appendChild(pill);
    }

    const lrOwner = g.players.find((p) => p.id === g.longestRoadOwner);
    $('award-road-owner').textContent = lrOwner ? `${lrOwner.name} (${g.longestRoadLength})` : 'Nadie (5+)';
    const laOwner = g.players.find((p) => p.id === g.largestArmyOwner);
    $('award-army-owner').textContent = laOwner ? `${laOwner.name} (${g.largestArmySize})` : 'Nadie (3+)';

    renderMyCardHand(me.resources);
    renderMyDevHand(me, g, isMyTurn);
    $('dev-deck-count').textContent = g.devDeckCount;

    $('btn-roll-dice').disabled = !isMyRoll;
    $('btn-build-road').disabled = !(isMyTurn && g.phase === 'main' && hasRes(me.resources, BUILD_COSTS.road) && g.validActions.roads.length > 0);
    $('btn-build-ship').disabled = !(isMyTurn && g.isSeafarers && g.phase === 'main' && hasRes(me.resources, BUILD_COSTS.ship) && g.validActions.ships.length > 0);
    $('btn-build-settlement').disabled = !(isMyTurn && g.phase === 'main' && hasRes(me.resources, BUILD_COSTS.settlement) && g.validActions.settlements.length > 0);
    $('btn-build-city').disabled = !(isMyTurn && g.phase === 'main' && hasRes(me.resources, BUILD_COSTS.city) && g.validActions.cities.length > 0);
    $('btn-buy-dev').disabled = !(isMyTurn && g.phase === 'main' && g.devDeckCount > 0 && hasRes(me.resources, BUILD_COSTS.devCard));
    $('btn-open-trade').disabled = !(isMyTurn && g.phase === 'main');
    $('btn-end-turn').disabled = !(isMyTurn && g.phase === 'main');

    $('btn-build-road').classList.toggle('active-mode', buildMode === 'road');
    $('btn-build-ship').classList.toggle('active-mode', buildMode === 'ship');
    $('btn-build-settlement').classList.toggle('active-mode', buildMode === 'settlement');
    $('btn-build-city').classList.toggle('active-mode', buildMode === 'city');

    renderTradeBanner(g, me);

    const logList = $('game-log-list');
    logList.innerHTML = g.logs
      .map((l) => `<li class="log-item log-${l.type}">${escapeHtml(l.text)}</li>`)
      .join('');
    logList.scrollTop = logList.scrollHeight;

    const chatList = $('chat-list');
    chatList.innerHTML = state.room.chat
      .map((m) => `<li class="chat-item"><strong>${escapeHtml(m.sender)}:</strong>${escapeHtml(m.text)}</li>`)
      .join('');
    chatList.scrollTop = chatList.scrollHeight;

    renderBoardSVG(g, isMyTurn);
    handleForcedModals(g, me, isMyTurn);
  }

  function getPhasePrompt(g, isMyTurn, current) {
    if (g.phase === 'finished') {
      const winner = g.players.find((p) => p.id === g.winnerId);
      return `🏆 ¡${winner ? winner.name : 'Alguien'} ha ganado la partida!`;
    }
    if (g.phase === 'discard') {
      return g.pendingDiscards[state.youId]
        ? `¡Salió 7! Debes descartar ${g.pendingDiscards[state.youId]} cartas.`
        : 'Esperando a que los jugadores descarten cartas...';
    }
    if (g.phase === 'gold_pick') {
      return g.pendingGoldPicks[state.youId]
        ? `✨ ¡Río de Oro! Elige ${g.pendingGoldPicks[state.youId]} recurso(s) libre(s).`
        : 'Esperando elección de Río de Oro...';
    }
    if (!isMyTurn) return `Esperando a ${current.name}...`;

    switch (g.phase) {
      case 'setup_settlement': return 'Toca una intersección dorada para tu poblado inicial';
      case 'setup_road': return 'Toca una arista dorada para tu camino inicial';
      case 'roll': return '¡Toca los dados para tirar!';
      case 'move_robber': return g.isSeafarers
        ? 'Toca tierra para mover al Ladrón o mar para mover al Pirata'
        : 'Toca un hexágono para mover al ladrón';
      case 'steal': return 'Elige a qué jugador robar 1 carta';
      case 'road_building': return `Coloca ${g.roadBuildingRemaining} camino(s)/barco(s) gratis`;
      case 'main':
        if (buildMode === 'road') return 'Toca una arista dorada en tierra para construir camino';
        if (buildMode === 'ship') return 'Toca una arista dorada en el mar para construir barco';
        if (buildMode === 'settlement') return 'Toca un vértice dorado para construir poblado';
        if (buildMode === 'city') return 'Toca uno de tus poblados para mejorarlo a ciudad';
        return 'Construye, comercia o termina tu turno';
      default: return '';
    }
  }

  function renderMyDevHand(me, g, isMyTurn) {
    const container = $('my-dev-hand');
    container.innerHTML = '';
    const cards = me.devCards || [];
    if (cards.length === 0) {
      container.classList.add('hidden');
      return;
    }
    container.classList.remove('hidden');

    const shortMeta = {
      knight: { ico: '⚔️', lbl: 'Caballero' },
      vp: { ico: '⭐', lbl: '+1 PV' },
      road_building: { ico: '🛣️', lbl: '2 Caminos' },
      year_of_plenty: { ico: '🌾', lbl: 'Abundancia' },
      monopoly: { ico: '💰', lbl: 'Monopolio' }
    };

    for (const card of cards) {
      const m = shortMeta[card.type] || { ico: '🃏', lbl: card.type };
      const isNew = card.boughtTurn === g.turnNumber;
      const canPlay =
        isMyTurn &&
        !g.playedDevCardThisTurn &&
        card.type !== 'vp' &&
        !isNew &&
        (g.phase === 'main' || (g.phase === 'roll' && card.type === 'knight'));

      const el = document.createElement('button');
      el.type = 'button';
      el.className = `dev-hand-card ${card.type === 'vp' ? 'dev-vp' : ''} ${canPlay ? 'playable' : 'locked'}`;
      el.title = `${DEV_META[card.type].name} — ${DEV_META[card.type].desc}`;
      el.innerHTML = `
        <span class="dev-card-ico">${m.ico}</span>
        <span class="dev-card-lbl">${m.lbl}</span>
        ${card.type === 'vp' ? '<span class="dev-card-tag">PV</span>' : (isNew ? '<span class="dev-card-tag">Próx.</span>' : '')}
      `;

      if (canPlay) {
        el.addEventListener('click', () => {
          if (card.type === 'knight' || card.type === 'road_building') {
            sendAction('play_dev_card', { cardId: card.id });
          } else {
            renderDevDialog();
            handlePlayDevCard(card);
            $('dev-dialog').showModal();
          }
        });
      }
      container.appendChild(el);
    }
  }

  function renderInlineMiniCards(resMap) {
    let html = '<span class="banner-cards-inline">';
    for (const r of RESOURCES) {
      for (let i = 0; i < (resMap[r] || 0); i++) {
        html += `<span class="banner-mini-card card-${r}" title="${RES_META[r].label}">${RES_META[r].svg}</span>`;
      }
    }
    return html + '</span>';
  }

  function renderTradeBanner(g, me) {
    const banner = $('trade-offer-banner');
    if (!g.activeTrade) {
      banner.classList.add('hidden');
      return;
    }
    banner.classList.remove('hidden');
    const proposer = g.players.find((p) => p.id === g.activeTrade.fromId);
    $('trade-offer-text').innerHTML = `
      <span class="color-dot" style="display:inline-block;vertical-align:middle;background:${proposer.color.hex}"></span>
      <strong>${escapeHtml(proposer.name)}</strong> ofrece ${renderInlineMiniCards(g.activeTrade.give)} por ${renderInlineMiniCards(g.activeTrade.want)}
    `;
    const actions = $('trade-offer-actions');
    actions.innerHTML = '';

    if (g.activeTrade.fromId === state.youId) {
      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'btn btn-secondary btn-sm';
      cancelBtn.textContent = 'Cancelar';
      cancelBtn.addEventListener('click', () => sendAction('cancel_trade'));
      actions.appendChild(cancelBtn);
    } else if (g.activeTrade.responses[state.youId] === 'pending') {
      const canAccept = hasRes(me.resources, g.activeTrade.want);
      const acc = document.createElement('button');
      acc.type = 'button';
      acc.className = 'btn btn-primary btn-sm';
      acc.textContent = 'Aceptar';
      acc.disabled = !canAccept;
      acc.addEventListener('click', () => sendAction('respond_trade', { tradeId: g.activeTrade.id, accept: true }));

      const dec = document.createElement('button');
      dec.type = 'button';
      dec.className = 'btn btn-secondary btn-sm';
      dec.textContent = 'Rechazar';
      dec.addEventListener('click', () => sendAction('respond_trade', { tradeId: g.activeTrade.id, accept: false }));

      actions.appendChild(acc);
      actions.appendChild(dec);
    } else {
      actions.innerHTML = '<span class="badge">Rechazada</span>';
    }
  }

  function handleForcedModals(g, me, isMyTurn) {
    // 1. Discard modal
    const discDlg = $('discard-dialog');
    const needDiscard = g.phase === 'discard' ? g.pendingDiscards[state.youId] : 0;
    if (needDiscard > 0) {
      if (!discDlg.open) {
        discardSelection = emptyRes();
        $('discard-required-count').textContent = needDiscard;
        $('discard-target-count').textContent = needDiscard;
        const updateDiscardUI = () => {
          const sum = RESOURCES.reduce((s, r) => s + discardSelection[r], 0);
          $('discard-selected-count').textContent = sum;
          $('btn-confirm-discard').disabled = sum !== needDiscard;
        };
        renderStepperList($('discard-controls'), discardSelection, (r) => me.resources[r], updateDiscardUI);
        updateDiscardUI();
        discDlg.showModal();
      }
    } else if (discDlg.open) {
      discDlg.close();
    }

    // 2. Gold River picker modal (Seafarers)
    const goldDlg = $('gold-dialog');
    const needGold = g.phase === 'gold_pick' ? g.pendingGoldPicks[state.youId] : 0;
    if (needGold > 0) {
      if (!goldDlg.open) {
        goldPicks = [];
        const wrap = $('gold-picker-buttons');
        wrap.innerHTML = '';
        for (const r of RESOURCES) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'gold-res-btn';
          btn.innerHTML = `${RES_META[r].svg}<span>${RES_META[r].label}</span>`;
          btn.addEventListener('click', () => {
            if (goldPicks.length < needGold) {
              goldPicks.push(r);
              updateGoldDialogUI();
            }
          });
          wrap.appendChild(btn);
        }
        updateGoldDialogUI();
        goldDlg.showModal();
      }
    } else if (goldDlg.open) {
      goldDlg.close();
    }

    // 3. Steal modal
    const stealDlg = $('steal-dialog');
    if (isMyTurn && g.phase === 'steal' && g.stealCandidates.length > 0) {
      const wrap = $('steal-targets');
      wrap.innerHTML = '';
      for (const tid of g.stealCandidates) {
        const target = g.players.find((p) => p.id === tid);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-secondary';
        btn.innerHTML = `<span class="color-dot" style="background:${target.color.hex}"></span> Robar a ${escapeHtml(target.name)} (${target.resourceCount} cartas)`;
        btn.addEventListener('click', () => {
          sendAction('steal', { targetId: tid });
          stealDlg.close();
        });
        wrap.appendChild(btn);
      }
      if (!stealDlg.open) stealDlg.showModal();
    } else if (stealDlg.open) {
      stealDlg.close();
    }

    // 4. Victory modal
    if (g.phase === 'finished' && victoryShownForTurn !== g.turnNumber) {
      victoryShownForTurn = g.turnNumber;
      const winner = g.players.find((p) => p.id === g.winnerId);
      $('victory-winner-text').textContent = `¡${winner.name} conquistó la isla con ${winner.totalVP} Puntos de Victoria!`;
      const vsb = $('victory-scoreboard');
      vsb.innerHTML = [...g.players]
        .sort((a, b) => (b.totalVP || 0) - (a.totalVP || 0))
        .map((p) => `
          <div class="player-seat">
            <div class="seat-left">
              <span class="color-dot" style="background:${p.color.hex}"></span>
              <strong>${escapeHtml(p.name)}</strong>
            </div>
            <span class="vp-badge">${p.totalVP} PV</span>
          </div>
        `).join('');
      const amHost = state.room.hostId === state.youId;
      $('btn-restart-game').classList.toggle('hidden', !amHost);
      $('victory-dialog').showModal();
    }
  }

  // --- Deluxe Illustrated SVG Board Renderer (Classic + Seafarers) ---

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    return el;
  }

  function buildBoardDefs() {
    const defs = svgEl('defs');
    defs.innerHTML = `
      <radialGradient id="sea-ring" cx="50%" cy="45%" r="55%">
        <stop offset="0%" stop-color="#1e6f9f" stop-opacity="0.72"/>
        <stop offset="68%" stop-color="#0f4c75" stop-opacity="0.58"/>
        <stop offset="100%" stop-color="#08243b" stop-opacity="0.25"/>
      </radialGradient>
      <linearGradient id="terr-sea" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0ea5e9" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#0369a1" stop-opacity="0.65"/>
      </linearGradient>
      <linearGradient id="terr-gold" x1="0" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stop-color="#fef08a"/>
        <stop offset="50%" stop-color="#f59e0b"/>
        <stop offset="100%" stop-color="#b45309"/>
      </linearGradient>
      <linearGradient id="terr-wood" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stop-color="#2f855a"/>
        <stop offset="55%" stop-color="#1e5c40"/>
        <stop offset="100%" stop-color="#143d2b"/>
      </linearGradient>
      <linearGradient id="terr-brick" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stop-color="#d96b38"/>
        <stop offset="55%" stop-color="#b44622"/>
        <stop offset="100%" stop-color="#7c2d12"/>
      </linearGradient>
      <linearGradient id="terr-sheep" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stop-color="#a3e635"/>
        <stop offset="55%" stop-color="#65a30d"/>
        <stop offset="100%" stop-color="#3f6212"/>
      </linearGradient>
      <linearGradient id="terr-wheat" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stop-color="#fde047"/>
        <stop offset="55%" stop-color="#eab308"/>
        <stop offset="100%" stop-color="#a16207"/>
      </linearGradient>
      <linearGradient id="terr-ore" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stop-color="#94a3b8"/>
        <stop offset="55%" stop-color="#64748b"/>
        <stop offset="100%" stop-color="#334155"/>
      </linearGradient>
      <linearGradient id="terr-desert" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stop-color="#f3d5a5"/>
        <stop offset="55%" stop-color="#d4a373"/>
        <stop offset="100%" stop-color="#a47148"/>
      </linearGradient>
      <radialGradient id="token-parchment" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#fffbeb"/>
        <stop offset="75%" stop-color="#f5e6c4"/>
        <stop offset="100%" stop-color="#dcc18d"/>
      </radialGradient>
    `;
    return defs;
  }

  function drawTerrainArtwork(grp, hex, scale = 1) {
    const x = hex.x;
    const y = hex.y;
    const art = svgEl('g', {
      opacity: '0.94',
      'pointer-events': 'none',
      transform: scale !== 1 ? `translate(${x},${y}) scale(${scale}) translate(${-x},${-y})` : ''
    });

    if (hex.terrain === 'sea') {
      art.innerHTML += `
        <path d="M ${x - 22} ${y - 6} Q ${x - 11} ${y - 12} ${x} ${y - 6} T ${x + 22} ${y - 6}" fill="none" stroke="#bae6fd" stroke-width="1.6" opacity="0.4"/>
        <path d="M ${x - 16} ${y + 10} Q ${x - 6} ${y + 4} ${x + 4} ${y + 10} T ${x + 20} ${y + 10}" fill="none" stroke="#bae6fd" stroke-width="1.4" opacity="0.32"/>
      `;
    } else if (hex.terrain === 'gold') {
      art.innerHTML += `
        <path d="M ${x - 36} ${y - 8} Q ${x - 8} ${y - 26} ${x + 12} ${y - 8} T ${x + 36} ${y - 12}" fill="none" stroke="#38bdf8" stroke-width="6" stroke-linecap="round" opacity="0.65"/>
        <circle cx="${x - 16}" cy="${y - 22}" r="4.5" fill="#fef08a" stroke="#92400e" stroke-width="1.2"/>
        <circle cx="${x + 18}" cy="${y - 20}" r="5" fill="#fde047" stroke="#92400e" stroke-width="1.2"/>
        <circle cx="${x}" cy="${y - 29}" r="3.5" fill="#fffbeb"/>
      `;
    } else if (hex.terrain === 'wood') {
      const trees = [
        { dx: -22, dy: -15, s: 0.88 }, { dx: 0, dy: -26, s: 1.0 }, { dx: 22, dy: -14, s: 0.88 }
      ];
      for (const t of trees) {
        const tx = x + t.dx, ty = y + t.dy, s = t.s;
        art.innerHTML += `
          <rect x="${tx - 2 * s}" y="${ty + 7 * s}" width="${4 * s}" height="${6 * s}" fill="#5c3a21"/>
          <polygon points="${tx},${ty - 11 * s} ${tx + 10 * s},${ty + 3 * s} ${tx - 10 * s},${ty + 3 * s}" fill="#22c55e" stroke="#0f3d26" stroke-width="1"/>
          <polygon points="${tx},${ty - 5 * s} ${tx + 12 * s},${ty + 9 * s} ${tx - 12 * s},${ty + 9 * s}" fill="#15803d" stroke="#0f3d26" stroke-width="1"/>
        `;
      }
    } else if (hex.terrain === 'brick') {
      art.innerHTML += `
        <path d="M ${x - 38} ${y - 6} Q ${x - 16} ${y - 32} ${x + 8} ${y - 10} T ${x + 38} ${y - 14}" fill="none" stroke="#fed7aa" stroke-width="2" opacity="0.45"/>
        <g transform="translate(${x - 15}, ${y - 32})">
          <rect x="0" y="0" width="13" height="6" rx="1" fill="#f97316" stroke="#431407" stroke-width="1"/>
          <rect x="15" y="0" width="13" height="6" rx="1" fill="#ea580c" stroke="#431407" stroke-width="1"/>
          <rect x="7" y="7" width="14" height="6" rx="1" fill="#fb923c" stroke="#431407" stroke-width="1"/>
        </g>
      `;
    } else if (hex.terrain === 'sheep') {
      art.innerHTML += `<path d="M ${x - 40} ${y - 12} Q ${x - 10} ${y - 30} ${x + 40} ${y - 14}" fill="#bef264" opacity="0.28"/>`;
      for (const sh of [{ dx: -15, dy: -22, flip: 1 }, { dx: 17, dy: -20, flip: -1 }]) {
        const sx = x + sh.dx, sy = y + sh.dy;
        art.innerHTML += `
          <g transform="translate(${sx},${sy}) scale(${sh.flip},1)">
            <circle cx="-3" cy="0" r="4" fill="#ffffff"/><circle cx="2" cy="-1" r="4.3" fill="#f8fafc"/>
            <circle cx="0" cy="-4" r="3.3" fill="#ffffff"/><circle cx="6.2" cy="-1.5" r="2.4" fill="#1e293b"/>
          </g>
        `;
      }
    } else if (hex.terrain === 'wheat') {
      for (const dx of [-20, -7, 7, 20]) {
        const sx = x + dx, sy = y - 16;
        art.innerHTML += `
          <path d="M ${sx} ${sy + 12} L ${sx} ${sy - 9}" stroke="#fef9c3" stroke-width="1.6" stroke-linecap="round"/>
          <ellipse cx="${sx - 3}" cy="${sy - 3}" rx="2.8" ry="1.5" transform="rotate(-35 ${sx - 3} ${sy - 3})" fill="#fef08a"/>
          <ellipse cx="${sx + 3}" cy="${sy - 3}" rx="2.8" ry="1.5" transform="rotate(35 ${sx + 3} ${sy - 3})" fill="#fef08a"/>
        `;
      }
    } else if (hex.terrain === 'ore') {
      art.innerHTML += `
        <polygon points="${x - 34},${y + 4} ${x - 11},${y - 34} ${x + 11},${y + 4}" fill="#475569" stroke="#1e293b" stroke-width="1.4"/>
        <polygon points="${x - 11},${y - 34} ${x - 4},${y - 21} ${x - 11},${y - 24} ${x - 18},${y - 21}" fill="#f8fafc"/>
        <polygon points="${x - 5},${y + 6} ${x + 15},${y - 28} ${x + 36},${y + 6}" fill="#64748b" stroke="#1e293b" stroke-width="1.4"/>
      `;
    } else if (hex.terrain === 'desert') {
      art.innerHTML += `
        <path d="M ${x - 38} ${y + 10} Q ${x - 10} ${y - 12} ${x + 16} ${y + 8} T ${x + 38} ${y + 4}" fill="#c28e5c" opacity="0.55"/>
        <g transform="translate(${x - 16}, ${y - 3})">
          <rect x="-2.5" y="-11" width="5" height="18" rx="2.5" fill="#15803d"/>
          <path d="M -2.5 -4 H -7 V -9" fill="none" stroke="#15803d" stroke-width="3.2" stroke-linecap="round"/>
        </g>
      `;
    }

    grp.appendChild(art);
  }

  function renderBoardSVG(g, isMyTurn) {
    const svg = $('catan-board');
    svg.setAttribute('viewBox', g.isSeafarers ? '-345 -320 690 640' : '-325 -300 650 600');
    svg.innerHTML = '';
    svg.appendChild(buildBoardDefs());

    const artScale = g.isSeafarers ? 0.78 : 1;
    const playerColorMap = {};
    for (const p of g.players) playerColorMap[p.id] = p.color.hex;

    // 1. Ocean Ring
    const oceanLayer = svgEl('g');
    oceanLayer.appendChild(svgEl('circle', {
      cx: 0, cy: 0, r: g.isSeafarers ? 314 : 292,
      fill: 'url(#sea-ring)',
      stroke: 'rgba(252, 211, 77, 0.25)',
      'stroke-width': 2
    }));
    svg.appendChild(oceanLayer);

    // 2. Illustrated Hexes
    const hexLayer = svgEl('g');
    const canMoveRobber = isMyTurn && g.phase === 'move_robber';
    for (const hex of g.hexes) {
      const canTarget = canMoveRobber && (
        hex.terrain === 'sea' ? (g.isSeafarers && hex.id !== g.pirateHex) : hex.id !== g.robberHex
      );
      const grp = svgEl('g', {
        class: `hex-group ${canTarget ? 'robber-target' : ''}`
      });
      const pts = hex.vertices.map((vid) => `${g.vertices[vid].x},${g.vertices[vid].y}`).join(' ');
      const meta = RES_META[hex.terrain];

      grp.appendChild(svgEl('polygon', {
        points: pts,
        fill: meta.grad,
        class: 'hex-poly',
        style: hex.terrain === 'sea' ? 'stroke: rgba(125,211,252,0.28); stroke-width: 1.5;' : ''
      }));

      drawTerrainArtwork(grp, hex, artScale);

      if (hex.number) {
        const isHot = hex.number === 6 || hex.number === 8;
        const tokR = g.isSeafarers ? 16 : 19.5;
        const tokY = hex.y + (g.isSeafarers ? 10 : 13);
        grp.appendChild(svgEl('circle', { cx: hex.x, cy: tokY, r: tokR, class: 'number-token' }));
        const numText = svgEl('text', {
          x: hex.x, y: tokY - 2.5,
          class: `number-text ${isHot ? 'hot-num' : ''}`,
          style: g.isSeafarers ? 'font-size:14px;' : ''
        });
        numText.textContent = hex.number;
        grp.appendChild(numText);

        const pipsCount = 6 - Math.abs(7 - hex.number);
        const pips = svgEl('text', {
          x: hex.x, y: tokY + 8.5,
          class: `pips-text ${isHot ? 'hot-num' : ''}`
        });
        pips.textContent = '•'.repeat(pipsCount);
        grp.appendChild(pips);
      }

      // Robber Pawn (Land)
      if (hex.id === g.robberHex) {
        const rx = hex.x + (g.isSeafarers ? 17 : 23);
        const ry = hex.y - 4;
        grp.appendChild(svgEl('ellipse', { cx: rx, cy: ry + 13, rx: 9, ry: 4, fill: 'rgba(0,0,0,0.45)' }));
        grp.appendChild(svgEl('path', {
          d: `M ${rx - 9} ${ry + 12} Q ${rx - 7} ${ry - 2} ${rx} ${ry - 5} Q ${rx + 7} ${ry - 2} ${rx + 9} ${ry + 12} Z`,
          fill: '#1e1b4b', stroke: '#f8fafc', 'stroke-width': 1.5
        }));
        grp.appendChild(svgEl('circle', { cx: rx, cy: ry - 10, r: 6.5, fill: '#1e1b4b', stroke: '#f8fafc', 'stroke-width': 1.5 }));
      }

      // Pirate Ship Pawn (Sea - Seafarers)
      if (g.isSeafarers && hex.id === g.pirateHex) {
        const px = hex.x, py = hex.y;
        grp.appendChild(svgEl('path', {
          d: `M ${px - 14} ${py + 4} L ${px + 14} ${py + 4} L ${px + 9} ${py + 12} L ${px - 9} ${py + 12} Z`,
          fill: '#111827', stroke: '#f8fafc', 'stroke-width': 1.3
        }));
        grp.appendChild(svgEl('polygon', {
          points: `${px - 2},${py + 3} ${px - 2},${py - 15} ${px + 11},${py - 4}`,
          fill: '#1f2937', stroke: '#f8fafc', 'stroke-width': 1.2
        }));
        const skull = svgEl('text', { x: px + 2, y: py - 3, 'text-anchor': 'middle', 'font-size': '9' });
        skull.textContent = '☠️';
        grp.appendChild(skull);
      }

      if (canTarget) {
        grp.addEventListener('click', () => sendAction('move_robber', { hexId: hex.id }));
      }
      hexLayer.appendChild(grp);
    }
    svg.appendChild(hexLayer);

    // 3. Deluxe Wooden Harbor Ports (jetties, pilings, vector emblems & 2:1 / 3:1 ribbons)
    const portsLayer = svgEl('g');

    function miniPortIcon(type, cx, cy, s) {
      if (type === '3:1') {
        // Miniature merchant sailboat
        return `
          <g transform="translate(${cx},${cy - 2 * s}) scale(${s})">
            <path d="M -9 3 L 9 3 L 6 8 L -6 8 Z" fill="#b45309" stroke="#fef3c7" stroke-width="0.9"/>
            <line x1="-1" y1="3" x2="-1" y2="-10" stroke="#fef3c7" stroke-width="1.3"/>
            <polygon points="-1,-9 8,1 -1,1" fill="#fffbeb"/>
            <polygon points="-2,-7 -8,1 -2,1" fill="#fde68a"/>
          </g>
        `;
      }
      if (type === 'wood') {
        return `
          <g transform="translate(${cx},${cy - 2 * s}) scale(${s})">
            <rect x="-1.6" y="4" width="3.2" height="4" fill="#78350f"/>
            <polygon points="0,-9 7,0 3,0 8,5 -8,5 -3,0 -7,0" fill="#4ade80" stroke="#14532d" stroke-width="1"/>
          </g>
        `;
      }
      if (type === 'brick') {
        return `
          <g transform="translate(${cx},${cy - 2 * s}) scale(${s})">
            <rect x="-8" y="-5" width="7" height="4" rx="0.8" fill="#fb923c" stroke="#431407" stroke-width="0.9"/>
            <rect x="1" y="-5" width="7" height="4" rx="0.8" fill="#ea580c" stroke="#431407" stroke-width="0.9"/>
            <rect x="-4" y="0" width="8" height="4" rx="0.8" fill="#f97316" stroke="#431407" stroke-width="0.9"/>
            <rect x="-8" y="4" width="7" height="3.5" rx="0.8" fill="#c2410c" stroke="#431407" stroke-width="0.9"/>
            <rect x="1" y="4" width="7" height="3.5" rx="0.8" fill="#ea580c" stroke="#431407" stroke-width="0.9"/>
          </g>
        `;
      }
      if (type === 'sheep') {
        return `
          <g transform="translate(${cx},${cy - 2 * s}) scale(${s})">
            <circle cx="-3" cy="1" r="4" fill="#ffffff"/>
            <circle cx="2" cy="0" r="4.2" fill="#f8fafc"/>
            <circle cx="-0.5" cy="-3" r="3.4" fill="#ffffff"/>
            <circle cx="6.2" cy="-0.8" r="2.4" fill="#1e293b"/>
            <line x1="-3.5" y1="4.5" x2="-3.5" y2="7.5" stroke="#1e293b" stroke-width="1.4" stroke-linecap="round"/>
            <line x1="2.5" y1="4.5" x2="2.5" y2="7.5" stroke="#1e293b" stroke-width="1.4" stroke-linecap="round"/>
          </g>
        `;
      }
      if (type === 'wheat') {
        return `
          <g transform="translate(${cx},${cy - 2 * s}) scale(${s})">
            <line x1="0" y1="7" x2="0" y2="-8" stroke="#fef9c3" stroke-width="1.6" stroke-linecap="round"/>
            <ellipse cx="-3.2" cy="-3" rx="3" ry="1.6" transform="rotate(-35 -3.2 -3)" fill="#fef08a"/>
            <ellipse cx="3.2" cy="-3" rx="3" ry="1.6" transform="rotate(35 3.2 -3)" fill="#fef08a"/>
            <ellipse cx="-3.4" cy="2" rx="3" ry="1.6" transform="rotate(-35 -3.4 2)" fill="#fde047"/>
            <ellipse cx="3.4" cy="2" rx="3" ry="1.6" transform="rotate(35 3.4 2)" fill="#fde047"/>
          </g>
        `;
      }
      // ore
      return `
        <g transform="translate(${cx},${cy - 2 * s}) scale(${s})">
          <polygon points="-9,6 -2,-8 5,6" fill="#cbd5e1" stroke="#0f172a" stroke-width="1"/>
          <polygon points="0,6 5,-4 10,6" fill="#94a3b8" stroke="#0f172a" stroke-width="1"/>
          <polygon points="-2,-8 0.5,-3 -2,-4 -4.5,-3" fill="#ffffff"/>
        </g>
      `;
    }

    const portScale = g.isSeafarers ? 0.82 : 1;
    for (const port of g.ports) {
      const v1 = g.vertices[port.v1];
      const v2 = g.vertices[port.v2];
      const ownedByMe =
        (v1.building && v1.building.playerId === state.youId) ||
        (v2.building && v2.building.playerId === state.youId);

      const pGrp = svgEl('g');
      const titleEl = svgEl('title');
      titleEl.textContent = port.type === '3:1'
        ? 'Puerto Genérico (3:1)'
        : `Puerto de ${RES_META[port.type].label} (2:1)`;
      pGrp.appendChild(titleEl);

      // Wooden jetties + shore pilings
      for (const v of [v1, v2]) {
        pGrp.appendChild(svgEl('line', {
          x1: port.x, y1: port.y, x2: v.x, y2: v.y,
          stroke: '#3b210e', 'stroke-width': 6 * portScale, 'stroke-linecap': 'round'
        }));
        pGrp.appendChild(svgEl('line', {
          x1: port.x, y1: port.y, x2: v.x, y2: v.y,
          stroke: '#b07d4f', 'stroke-width': 3.4 * portScale, 'stroke-linecap': 'round'
        }));
        pGrp.appendChild(svgEl('line', {
          x1: port.x, y1: port.y, x2: v.x, y2: v.y,
          stroke: '#e6c298', 'stroke-width': 1.4 * portScale, 'stroke-dasharray': '2.5 3.5'
        }));
        // Wooden pier post near shore vertex
        const postX = v.x + (port.x - v.x) * 0.22;
        const postY = v.y + (port.y - v.y) * 0.22;
        pGrp.appendChild(svgEl('circle', {
          cx: postX, cy: postY, r: 3.2 * portScale,
          fill: '#d4a373', stroke: '#3b210e', 'stroke-width': 1.2
        }));
      }

      const r = 18.5 * portScale;
      // Subtle water ripple ring around harbor
      pGrp.appendChild(svgEl('circle', {
        cx: port.x, cy: port.y, r: r + 4.5,
        fill: ownedByMe ? 'rgba(253, 224, 71, 0.24)' : 'rgba(186, 230, 253, 0.14)',
        stroke: ownedByMe ? '#fde047' : 'rgba(186, 230, 253, 0.3)',
        'stroke-width': ownedByMe ? 1.8 : 1,
        'stroke-dasharray': ownedByMe ? 'none' : '3 3'
      }));

      // Medallion disc
      const bgFill = port.type === '3:1' ? '#1e3a5f' : RES_META[port.type].badgeBg;
      pGrp.appendChild(svgEl('circle', {
        cx: port.x, cy: port.y, r,
        fill: bgFill,
        stroke: ownedByMe ? '#fde047' : '#d4a373',
        'stroke-width': 2.6 * portScale
      }));
      pGrp.appendChild(svgEl('circle', {
        cx: port.x, cy: port.y, r: r - 2.6 * portScale,
        fill: 'none',
        stroke: 'rgba(254, 243, 199, 0.35)',
        'stroke-width': 0.9
      }));

      // Bespoke vector resource / ship icon
      const iconGrp = svgEl('g');
      iconGrp.innerHTML = miniPortIcon(port.type, port.x, port.y - 1 * portScale, 0.88 * portScale);
      pGrp.appendChild(iconGrp);

      // Parchment ratio ribbon pill at bottom of crest ("2:1" or "3:1")
      const pillW = 24 * portScale;
      const pillH = 11.5 * portScale;
      const pillY = port.y + r - 4.5 * portScale;
      pGrp.appendChild(svgEl('rect', {
        x: port.x - pillW / 2,
        y: pillY - pillH / 2,
        width: pillW,
        height: pillH,
        rx: pillH / 2,
        fill: '#fef3c7',
        stroke: '#78350f',
        'stroke-width': 1.2
      }));
      const ratioTxt = svgEl('text', {
        x: port.x,
        y: pillY + 0.5,
        'text-anchor': 'middle',
        'dominant-baseline': 'central',
        fill: '#451a03',
        'font-size': 8.8 * portScale,
        'font-weight': '900'
      });
      ratioTxt.textContent = port.type === '3:1' ? '3:1' : '2:1';
      pGrp.appendChild(ratioTxt);

      portsLayer.appendChild(pGrp);
    }
    svg.appendChild(portsLayer);

    // 4. Edges (Roads + Seafarers Ships + Clickable Slots)
    const edgeLayer = svgEl('g');
    const validRoadSet = new Set();
    const validShipSet = new Set();
    if (isMyTurn) {
      if (g.phase === 'setup_road') g.validActions.setupRoads.forEach((id) => validRoadSet.add(id));
      else if (g.phase === 'road_building') {
        g.validActions.roads.forEach((id) => validRoadSet.add(id));
        g.validActions.ships.forEach((id) => validShipSet.add(id));
      } else if (g.phase === 'main' && buildMode === 'road') {
        g.validActions.roads.forEach((id) => validRoadSet.add(id));
      } else if (g.phase === 'main' && buildMode === 'ship') {
        g.validActions.ships.forEach((id) => validShipSet.add(id));
      }
    }

    for (const edge of g.edges) {
      const v1 = g.vertices[edge.v1];
      const v2 = g.vertices[edge.v2];

      if (edge.road) {
        edgeLayer.appendChild(svgEl('line', {
          x1: v1.x, y1: v1.y, x2: v2.x, y2: v2.y,
          stroke: '#09121e', 'stroke-width': 9.5, 'stroke-linecap': 'round'
        }));
        edgeLayer.appendChild(svgEl('line', {
          x1: v1.x, y1: v1.y, x2: v2.x, y2: v2.y,
          stroke: playerColorMap[edge.road], 'stroke-width': 5.8, 'stroke-linecap': 'round'
        }));
      } else if (edge.ship) {
        // Render wooden sailboat hull + player-colored sail along sea edge
        const mx = (v1.x + v2.x) / 2;
        const my = (v1.y + v2.y) / 2;
        edgeLayer.appendChild(svgEl('line', {
          x1: v1.x, y1: v1.y, x2: v2.x, y2: v2.y,
          stroke: playerColorMap[edge.ship], 'stroke-width': 3.5, 'stroke-dasharray': '5 4', opacity: '0.75'
        }));
        edgeLayer.appendChild(svgEl('path', {
          d: `M ${mx - 9} ${my + 2} L ${mx + 9} ${my + 2} L ${mx + 6} ${my + 7} L ${mx - 6} ${my + 7} Z`,
          fill: '#78350f', stroke: '#0f172a', 'stroke-width': 1.2
        }));
        edgeLayer.appendChild(svgEl('polygon', {
          points: `${mx - 1},${my + 1} ${mx - 1},${my - 11} ${mx + 8},${my - 2}`,
          fill: playerColorMap[edge.ship], stroke: '#0f172a', 'stroke-width': 1.2
        }));
      } else if (validRoadSet.has(edge.id) || validShipSet.has(edge.id)) {
        const isShipClick = validShipSet.has(edge.id) && !validRoadSet.has(edge.id);
        const validLine = svgEl('line', {
          x1: v1.x, y1: v1.y, x2: v2.x, y2: v2.y,
          class: 'edge-valid',
          style: isShipClick ? 'stroke: rgba(56, 189, 248, 0.92);' : ''
        });
        validLine.addEventListener('click', () => {
          if (g.phase === 'setup_road') sendAction('place_setup_road', { edgeId: edge.id });
          else if (isShipClick || buildMode === 'ship') {
            sendAction('build_ship', { edgeId: edge.id });
            buildMode = null;
          } else {
            sendAction('build_road', { edgeId: edge.id });
            buildMode = null;
          }
        });
        edgeLayer.appendChild(validLine);
      }
    }
    svg.appendChild(edgeLayer);

    // 5. Vertices (Settlements & Cities)
    const vertexLayer = svgEl('g');
    const validVertexSet = new Set();
    if (isMyTurn) {
      if (g.phase === 'setup_settlement') g.validActions.setupSettlements.forEach((id) => validVertexSet.add(id));
      else if (g.phase === 'main' && buildMode === 'settlement') g.validActions.settlements.forEach((id) => validVertexSet.add(id));
      else if (g.phase === 'main' && buildMode === 'city') g.validActions.cities.forEach((id) => validVertexSet.add(id));
    }

    for (const v of g.vertices) {
      if (v.building) {
        const color = playerColorMap[v.building.playerId];
        const isUpgradeTarget = validVertexSet.has(v.id);
        const bGrp = svgEl('g', { style: isUpgradeTarget ? 'cursor:pointer;' : '' });

        if (isUpgradeTarget) {
          bGrp.appendChild(svgEl('circle', {
            cx: v.x, cy: v.y, r: 16,
            fill: 'rgba(253, 224, 71, 0.35)', stroke: '#fde047', 'stroke-width': 2.2
          }));
        }

        bGrp.appendChild(svgEl('ellipse', { cx: v.x, cy: v.y + 9, rx: 10, ry: 3.5, fill: 'rgba(0,0,0,0.42)' }));

        if (v.building.type === 'settlement') {
          bGrp.appendChild(svgEl('polygon', {
            points: `${v.x},${v.y - 11} ${v.x + 10},${v.y - 2} ${v.x + 8},${v.y + 9} ${v.x - 8},${v.y + 9} ${v.x - 10},${v.y - 2}`,
            fill: color, stroke: '#0f172a', 'stroke-width': 2, 'stroke-linejoin': 'round'
          }));
        } else {
          bGrp.appendChild(svgEl('polygon', {
            points: `${v.x - 12},${v.y + 10} ${v.x - 12},${v.y - 3} ${v.x - 4},${v.y - 3} ${v.x - 4},${v.y - 13} ${v.x + 5},${v.y - 13} ${v.x + 5},${v.y - 6} ${v.x + 12},${v.y - 6} ${v.x + 12},${v.y + 10}`,
            fill: color, stroke: '#0f172a', 'stroke-width': 2.2, 'stroke-linejoin': 'round'
          }));
        }

        if (isUpgradeTarget) {
          bGrp.addEventListener('click', () => {
            sendAction('build_city', { vertexId: v.id });
            buildMode = null;
          });
        }
        vertexLayer.appendChild(bGrp);
      } else if (validVertexSet.has(v.id)) {
        const dot = svgEl('circle', {
          cx: v.x, cy: v.y, r: g.isSeafarers ? 8.5 : 9.5,
          class: 'vertex-valid'
        });
        dot.addEventListener('click', () => {
          if (g.phase === 'setup_settlement') sendAction('place_setup_settlement', { vertexId: v.id });
          else {
            sendAction('build_settlement', { vertexId: v.id });
            buildMode = null;
          }
        });
        vertexLayer.appendChild(dot);
      }
    }
    svg.appendChild(vertexLayer);
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }
})();
