'use strict';

(() => {
  const RESOURCES = ['wood', 'brick', 'sheep', 'wheat', 'ore'];
  const RES_META = {
    wood: {
      label: 'Madera',
      icon: '🌲',
      grad: 'url(#terr-wood)',
      badgeBg: '#166534',
      svg: `<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
        <polygon points="16,3 25,16 19,16 26,25 6,25 13,16 7,16" fill="#4ade80" stroke="#14532d" stroke-width="1.5"/>
        <rect x="14" y="25" width="4" height="4" fill="#92400e"/>
      </svg>`
    },
    brick: {
      label: 'Ladrillo',
      icon: '🧱',
      grad: 'url(#terr-brick)',
      badgeBg: '#9a3412',
      svg: `<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
        <rect x="4" y="8" width="11" height="6" rx="1" fill="#fb923c" stroke="#7c2d12" stroke-width="1.3"/>
        <rect x="17" y="8" width="11" height="6" rx="1" fill="#ea580c" stroke="#7c2d12" stroke-width="1.3"/>
        <rect x="9" y="16" width="14" height="6" rx="1" fill="#f97316" stroke="#7c2d12" stroke-width="1.3"/>
        <rect x="4" y="22" width="10" height="5" rx="1" fill="#c2410c" stroke="#7c2d12" stroke-width="1.3"/>
        <rect x="16" y="22" width="12" height="5" rx="1" fill="#ea580c" stroke="#7c2d12" stroke-width="1.3"/>
      </svg>`
    },
    sheep: {
      label: 'Oveja',
      icon: '🐑',
      grad: 'url(#terr-sheep)',
      badgeBg: '#4d7c0f',
      svg: `<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
        <circle cx="13" cy="17" r="6" fill="#f8fafc"/>
        <circle cx="19" cy="16" r="6" fill="#f8fafc"/>
        <circle cx="16" cy="12" r="5" fill="#f8fafc"/>
        <circle cx="24" cy="15" r="3.5" fill="#334155"/>
        <line x1="11" y1="22" x2="11" y2="27" stroke="#334155" stroke-width="2" stroke-linecap="round"/>
        <line x1="20" y1="22" x2="20" y2="27" stroke="#334155" stroke-width="2" stroke-linecap="round"/>
      </svg>`
    },
    wheat: {
      label: 'Trigo',
      icon: '🌾',
      grad: 'url(#terr-wheat)',
      badgeBg: '#a16207',
      svg: `<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
        <path d="M16 28 L16 6" stroke="#fef9c3" stroke-width="2" stroke-linecap="round"/>
        <ellipse cx="12" cy="11" rx="3.5" ry="2" transform="rotate(-35 12 11)" fill="#fef08a"/>
        <ellipse cx="20" cy="11" rx="3.5" ry="2" transform="rotate(35 20 11)" fill="#fef08a"/>
        <ellipse cx="12" cy="17" rx="3.8" ry="2.1" transform="rotate(-35 12 17)" fill="#fde047"/>
        <ellipse cx="20" cy="17" rx="3.8" ry="2.1" transform="rotate(35 20 17)" fill="#fde047"/>
        <ellipse cx="16" cy="7" rx="2.3" ry="3.5" fill="#fef9c3"/>
      </svg>`
    },
    ore: {
      label: 'Piedra',
      icon: '⛰️',
      grad: 'url(#terr-ore)',
      badgeBg: '#475569',
      svg: `<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
        <polygon points="4,26 14,7 22,26" fill="#94a3b8" stroke="#1e293b" stroke-width="1.4"/>
        <polygon points="15,26 22,12 29,26" fill="#cbd5e1" stroke="#1e293b" stroke-width="1.4"/>
        <polygon points="14,7 17,13 14,12 11,13" fill="#f8fafc"/>
      </svg>`
    },
    desert: { label: 'Desierto', icon: '🏜️', grad: 'url(#terr-desert)', badgeBg: '#b45309' }
  };

  const DEV_META = {
    knight: { name: 'Caballero ⚔️', desc: 'Mueve al ladrón y roba 1 carta. Cuenta para Ejército Más Grande.' },
    vp: { name: 'Punto de Victoria ⭐', desc: '+1 PV secreto (se cuenta automáticamente).' },
    road_building: { name: 'Construcción de Caminos 🛣️', desc: 'Construye 2 caminos gratis inmediatamente.' },
    year_of_plenty: { name: 'Año de la Abundancia 🌾', desc: 'Toma 2 recursos cualesquiera de la banca.' },
    monopoly: { name: 'Monopolio 💰', desc: 'Elige un recurso y toma todas las cartas de ese tipo de los demás.' }
  };

  const BUILD_COSTS = {
    road: { wood: 1, brick: 1 },
    settlement: { wood: 1, brick: 1, sheep: 1, wheat: 1 },
    city: { wheat: 2, ore: 3 },
    devCard: { sheep: 1, wheat: 1, ore: 1 }
  };

  let ws = null;
  let state = { room: null, youId: null, game: null };
  let buildMode = null;
  let toastTimer = null;
  let victoryShownForTurn = null;

  // Animation state
  let lastAnimatedRollId = 0;
  let activeHighlightHexIds = new Set();
  let activeGainEvents = [];
  let recentMyGains = {}; // resource -> amount
  let productionTimer = null;
  let lastSeenChatCount = 0;

  let p2pGive = emptyRes();
  let p2pWant = emptyRes();
  let discardSelection = emptyRes();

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

  for (const id of ['discard-dialog', 'steal-dialog']) {
    $(id).addEventListener('cancel', (e) => e.preventDefault());
  }

  document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dlg = $(btn.getAttribute('data-close-dialog'));
      if (dlg && dlg.open) dlg.close();
    });
  });

  // Mobile Drawer Controls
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

  // --- Lobby Events ---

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

  // --- Action Dock Buttons ---

  $('btn-roll-dice').addEventListener('click', () => {
    buildMode = null;
    sendAction('roll_dice');
  });

  $('btn-build-road').addEventListener('click', () => {
    buildMode = buildMode === 'road' ? null : 'road';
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

  $('btn-open-rules').addEventListener('click', () => $('rules-dialog').showModal());

  // --- Trade Dialog ---

  $('btn-open-trade').addEventListener('click', () => {
    buildMode = null;
    p2pGive = emptyRes();
    p2pWant = emptyRes();
    populateTradeDialog();
    $('trade-dialog').showModal();
  });

  $('trade-tab-bank').addEventListener('click', () => {
    $('trade-tab-bank').classList.add('active');
    $('trade-tab-player').classList.remove('active');
    $('trade-bank-panel').classList.remove('hidden');
    $('trade-player-panel').classList.add('hidden');
  });

  $('trade-tab-player').addEventListener('click', () => {
    $('trade-tab-player').classList.add('active');
    $('trade-tab-bank').classList.remove('active');
    $('trade-player-panel').classList.remove('hidden');
    $('trade-bank-panel').classList.add('hidden');
  });

  function populateTradeDialog() {
    const g = state.game;
    const me = g.players.find((p) => p.id === state.youId);
    const giveSel = $('bank-give-select');
    giveSel.innerHTML = '';
    for (const r of RESOURCES) {
      const rate = g.bankRates[r] || 4;
      const opt = document.createElement('option');
      opt.value = r;
      opt.textContent = `${RES_META[r].icon} ${RES_META[r].label} (${rate}:1 · tienes ${me.resources[r]})`;
      giveSel.appendChild(opt);
    }

    renderStepperList($('p2p-give-controls'), p2pGive, (r) => me.resources[r]);
    renderStepperList($('p2p-want-controls'), p2pWant, () => 9);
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
    const give = $('bank-give-select').value;
    const receive = $('bank-receive-select').value;
    if (give === receive) return showToast('Elige un recurso distinto para recibir.');
    sendAction('bank_trade', { give, receive });
    $('trade-dialog').close();
  });

  $('btn-send-trade-offer').addEventListener('click', () => {
    sendAction('propose_trade', { give: p2pGive, want: p2pWant });
    $('trade-dialog').close();
  });

  // --- Development Cards Dialog ---

  $('btn-open-dev').addEventListener('click', () => {
    renderDevDialog();
    $('dev-dialog').showModal();
  });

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

  // --- Roll & Resource Gain Animations ---

  function triggerRollAnimations(prod) {
    // 1. Dice tumble animation
    const diceEl = $('dice-display');
    diceEl.classList.remove('dice-rolling');
    void diceEl.offsetWidth; // reflow to restart CSS animation
    diceEl.classList.add('dice-rolling');

    // 2. Highlight producing hexes and spawn SVG floating badges
    activeHighlightHexIds = new Set(prod.hexIds || []);
    activeGainEvents = prod.events || [];

    // 3. Track viewer's own gained resources to bounce their card decks
    recentMyGains = {};
    for (const ev of activeGainEvents) {
      if (ev.playerId === state.youId) {
        recentMyGains[ev.resource] = (recentMyGains[ev.resource] || 0) + ev.amount;
      }
    }

    // 4. Show animated Production Banner
    const banner = $('production-banner');
    if (prod.dice.total === 7) {
      banner.innerHTML = `<span class="prod-chip">🎲 7 · 🏴‍☠️ ¡El Ladrón entra en acción!</span>`;
    } else if (activeGainEvents.length === 0) {
      banner.innerHTML = `<span class="prod-chip">🎲 ${prod.dice.total} · Nadie recibe recursos</span>`;
    } else {
      // Group by player
      const byPlayer = new Map();
      for (const ev of activeGainEvents) {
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
      activeHighlightHexIds = new Set();
      activeGainEvents = [];
      recentMyGains = {};
      banner.classList.add('hidden');
      if (state.game) {
        renderBoardSVG(state.game, state.game.currentPlayerId === state.youId);
      }
    }, 3200);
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

      // Render layered fanned card backs underneath (up to 4 extra layers for thickness)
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

      // Top illustrated card face
      const face = document.createElement('div');
      face.className = `card-face card-${r}`;
      face.innerHTML = `
        ${meta.svg}
        <span class="card-label">${meta.label}</span>
      `;
      stack.appendChild(face);

      // Corner badge showing total cards in this deck
      const badge = document.createElement('span');
      badge.className = 'card-count-badge';
      badge.textContent = count;
      stack.appendChild(badge);

      // Floating "+N" popup when viewer just received this resource
      if (gained > 0) {
        const pop = document.createElement('span');
        pop.className = 'card-gain-float';
        pop.textContent = `+${gained}`;
        stack.appendChild(pop);
      }

      container.appendChild(stack);
    }
  }

  // --- SVG Die Face Renderer ---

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
      .map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="2.7" fill="${value === 1 ? '#b91c1c' : '#0f172a'}"/>`)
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
  }

  function renderLobby() {
    $('entry-panel').classList.add('hidden');
    $('waiting-panel').classList.remove('hidden');
    $('lobby-room-code').textContent = state.room.code;
    $('seat-count').textContent = state.room.players.length;

    const list = $('lobby-player-list');
    list.innerHTML = '';
    const amHost = state.room.hostId === state.youId;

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

    // Trigger roll & resource production animations once per new rollId
    if (g.lastProduction && g.lastProduction.rollId > lastAnimatedRollId) {
      lastAnimatedRollId = g.lastProduction.rollId;
      triggerRollAnimations(g.lastProduction);
    }

    $('hud-room-code').textContent = state.room.code;
    $('hud-turn-banner').textContent = isMyTurn ? '⭐ ¡Tu turno!' : `Turno: ${current.name}`;
    $('phase-prompt').textContent = getPhasePrompt(g, isMyTurn, current);

    // Dice
    if (g.lastDice) {
      $('dice-display').classList.remove('hidden');
      renderDieFace($('die-1'), g.lastDice.d1);
      renderDieFace($('die-2'), g.lastDice.d2);
      $('die-total').textContent = g.lastDice.total;
    } else {
      $('dice-display').classList.add('hidden');
    }

    // Desktop Scoreboard + Mobile Compact Strip
    const sb = $('scoreboard');
    const mobileStrip = $('mobile-players-strip');
    sb.innerHTML = '';
    mobileStrip.innerHTML = '';

    for (const p of g.players) {
      const vpText = p.totalVP !== null && p.totalVP !== p.publicVP
        ? `${p.publicVP}(+${p.totalVP - p.publicVP}) PV`
        : `${p.publicVP} PV`;

      // Desktop card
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
          <span class="mini-fan-group" title="Caballeros jugados">⚔️ <strong>${p.knightsPlayed}</strong></span>
        </div>
      `;
      sb.appendChild(card);

      // Mobile horizontal pill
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

    // Fanned Card Decks for Viewer's Hand
    renderMyCardHand(me.resources);
    $('dev-deck-count').textContent = g.devDeckCount;
    $('my-dev-count').textContent = me.devCards.length;

    $('btn-roll-dice').disabled = !(isMyTurn && g.phase === 'roll');
    $('btn-build-road').disabled = !(isMyTurn && g.phase === 'main' && hasRes(me.resources, BUILD_COSTS.road) && g.validActions.roads.length > 0);
    $('btn-build-settlement').disabled = !(isMyTurn && g.phase === 'main' && hasRes(me.resources, BUILD_COSTS.settlement) && g.validActions.settlements.length > 0);
    $('btn-build-city').disabled = !(isMyTurn && g.phase === 'main' && hasRes(me.resources, BUILD_COSTS.city) && g.validActions.cities.length > 0);
    $('btn-buy-dev').disabled = !(isMyTurn && g.phase === 'main' && g.devDeckCount > 0 && hasRes(me.resources, BUILD_COSTS.devCard));
    $('btn-open-trade').disabled = !(isMyTurn && g.phase === 'main');
    $('btn-end-turn').disabled = !(isMyTurn && g.phase === 'main');

    $('btn-build-road').classList.toggle('active-mode', buildMode === 'road');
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
    if (!isMyTurn) return `Esperando a ${current.name}...`;

    switch (g.phase) {
      case 'setup_settlement': return 'Toca una intersección dorada para tu poblado inicial';
      case 'setup_road': return 'Toca una arista dorada para tu camino inicial';
      case 'roll': return 'Tira los dados para comenzar tu turno';
      case 'move_robber': return 'Toca un hexágono para mover al ladrón';
      case 'steal': return 'Elige a qué jugador robar 1 carta';
      case 'road_building': return `Coloca ${g.roadBuildingRemaining} camino(s) gratis`;
      case 'main':
        if (buildMode === 'road') return 'Toca una arista dorada para construir camino';
        if (buildMode === 'settlement') return 'Toca un vértice dorado para construir poblado';
        if (buildMode === 'city') return 'Toca uno de tus poblados para mejorarlo a ciudad';
        return 'Construye, comercia o termina tu turno';
      default: return '';
    }
  }

  function renderTradeBanner(g, me) {
    const banner = $('trade-offer-banner');
    if (!g.activeTrade) {
      banner.classList.add('hidden');
      return;
    }
    banner.classList.remove('hidden');
    const proposer = g.players.find((p) => p.id === g.activeTrade.fromId);
    const giveStr = RESOURCES.filter((r) => g.activeTrade.give[r] > 0)
      .map((r) => `${g.activeTrade.give[r]} ${RES_META[r].icon}`).join(' ');
    const wantStr = RESOURCES.filter((r) => g.activeTrade.want[r] > 0)
      .map((r) => `${g.activeTrade.want[r]} ${RES_META[r].icon}`).join(' ');

    $('trade-offer-text').textContent = `🤝 ${proposer.name} ofrece ${giveStr} por ${wantStr}`;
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

  // --- Deluxe Illustrated SVG Board Renderer ---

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

  function drawTerrainArtwork(grp, hex) {
    const x = hex.x;
    const y = hex.y;
    const art = svgEl('g', { opacity: '0.94', 'pointer-events': 'none' });

    if (hex.terrain === 'wood') {
      const trees = [
        { dx: -24, dy: -16, s: 0.9 },
        { dx: 0, dy: -28, s: 1.05 },
        { dx: 24, dy: -15, s: 0.92 },
        { dx: -27, dy: 16, s: 0.85 },
        { dx: 27, dy: 16, s: 0.85 }
      ];
      for (const t of trees) {
        const tx = x + t.dx;
        const ty = y + t.dy;
        const s = t.s;
        art.innerHTML += `
          <rect x="${tx - 2 * s}" y="${ty + 7 * s}" width="${4 * s}" height="${6 * s}" fill="#5c3a21"/>
          <polygon points="${tx},${ty - 11 * s} ${tx + 10 * s},${ty + 3 * s} ${tx - 10 * s},${ty + 3 * s}" fill="#22c55e" stroke="#0f3d26" stroke-width="1"/>
          <polygon points="${tx},${ty - 5 * s} ${tx + 12 * s},${ty + 9 * s} ${tx - 12 * s},${ty + 9 * s}" fill="#15803d" stroke="#0f3d26" stroke-width="1"/>
        `;
      }
    } else if (hex.terrain === 'brick') {
      art.innerHTML += `
        <path d="M ${x - 42} ${y - 6} Q ${x - 18} ${y - 34} ${x + 8} ${y - 10} T ${x + 42} ${y - 14}" fill="none" stroke="#fed7aa" stroke-width="2" opacity="0.45"/>
        <g transform="translate(${x - 16}, ${y - 34})">
          <rect x="0" y="0" width="13" height="6" rx="1" fill="#f97316" stroke="#431407" stroke-width="1"/>
          <rect x="15" y="0" width="13" height="6" rx="1" fill="#ea580c" stroke="#431407" stroke-width="1"/>
          <rect x="7" y="7" width="14" height="6" rx="1" fill="#fb923c" stroke="#431407" stroke-width="1"/>
        </g>
        <path d="M ${x - 36} ${y + 24} Q ${x} ${y + 8} ${x + 36} ${y + 24}" fill="#9a3412" opacity="0.5"/>
      `;
    } else if (hex.terrain === 'sheep') {
      art.innerHTML += `
        <path d="M ${x - 42} ${y - 12} Q ${x - 10} ${y - 32} ${x + 42} ${y - 14}" fill="#bef264" opacity="0.28"/>
        <path d="M ${x - 38} ${y + 22} Q ${x + 5} ${y + 6} ${x + 38} ${y + 22}" fill="#4d7c0f" opacity="0.4"/>
      `;
      const sheepList = [
        { dx: -16, dy: -24, flip: 1 },
        { dx: 18, dy: -22, flip: -1 },
        { dx: -24, dy: 18, flip: 1 }
      ];
      for (const sh of sheepList) {
        const sx = x + sh.dx;
        const sy = y + sh.dy;
        art.innerHTML += `
          <g transform="translate(${sx},${sy}) scale(${sh.flip},1)">
            <circle cx="-3" cy="0" r="4.2" fill="#ffffff"/>
            <circle cx="2" cy="-1" r="4.5" fill="#f8fafc"/>
            <circle cx="0" cy="-4" r="3.5" fill="#ffffff"/>
            <circle cx="6.5" cy="-1.5" r="2.6" fill="#1e293b"/>
            <line x1="-3" y1="4" x2="-3" y2="7.5" stroke="#1e293b" stroke-width="1.3"/>
            <line x1="3" y1="4" x2="3" y2="7.5" stroke="#1e293b" stroke-width="1.3"/>
          </g>
        `;
      }
    } else if (hex.terrain === 'wheat') {
      const stalks = [-24, -12, 0, 12, 24];
      for (const dx of stalks) {
        const sx = x + dx;
        const sy = y - 16 - (Math.abs(dx) === 12 ? 5 : 0);
        art.innerHTML += `
          <path d="M ${sx} ${sy + 14} Q ${sx + 2} ${sy + 4} ${sx} ${sy - 10}" stroke="#fef9c3" stroke-width="1.7" fill="none" stroke-linecap="round"/>
          <ellipse cx="${sx - 3}" cy="${sy - 4}" rx="3" ry="1.6" transform="rotate(-35 ${sx - 3} ${sy - 4})" fill="#fef08a"/>
          <ellipse cx="${sx + 3}" cy="${sy - 4}" rx="3" ry="1.6" transform="rotate(35 ${sx + 3} ${sy - 4})" fill="#fef08a"/>
          <ellipse cx="${sx - 3}" cy="${sy + 2}" rx="3" ry="1.6" transform="rotate(-35 ${sx - 3} ${sy + 2})" fill="#fde047"/>
          <ellipse cx="${sx + 3}" cy="${sy + 2}" rx="3" ry="1.6" transform="rotate(35 ${sx + 3} ${sy + 2})" fill="#fde047"/>
        `;
      }
    } else if (hex.terrain === 'ore') {
      art.innerHTML += `
        <polygon points="${x - 36},${y + 4} ${x - 12},${y - 36} ${x + 12},${y + 4}" fill="#475569" stroke="#1e293b" stroke-width="1.4"/>
        <polygon points="${x - 12},${y - 36} ${x - 4},${y - 22} ${x - 12},${y - 25} ${x - 19},${y - 22}" fill="#f8fafc"/>
        <polygon points="${x - 6},${y + 6} ${x + 16},${y - 30} ${x + 38},${y + 6}" fill="#64748b" stroke="#1e293b" stroke-width="1.4"/>
        <polygon points="${x + 16},${y - 30} ${x + 22},${y - 19} ${x + 16},${y - 21} ${x + 10},${y - 19}" fill="#e2e8f0"/>
      `;
    } else if (hex.terrain === 'desert') {
      art.innerHTML += `
        <path d="M ${x - 42} ${y + 12} Q ${x - 12} ${y - 14} ${x + 16} ${y + 10} T ${x + 42} ${y + 4}" fill="#c28e5c" opacity="0.55"/>
        <path d="M ${x - 34} ${y - 8} Q ${x} ${y - 28} ${x + 34} ${y - 8}" fill="none" stroke="#fef3c7" stroke-width="2" opacity="0.55"/>
        <g transform="translate(${x - 18}, ${y - 4})">
          <rect x="-2.5" y="-12" width="5" height="19" rx="2.5" fill="#15803d" stroke="#14532d" stroke-width="1"/>
          <path d="M -2.5 -4 H -7 V -9" fill="none" stroke="#15803d" stroke-width="3.5" stroke-linecap="round"/>
          <path d="M 2.5 -1 H 7 V -7" fill="none" stroke="#15803d" stroke-width="3.5" stroke-linecap="round"/>
        </g>
      `;
    }

    grp.appendChild(art);
  }

  function renderBoardSVG(g, isMyTurn) {
    const svg = $('catan-board');
    svg.innerHTML = '';
    svg.appendChild(buildBoardDefs());

    const playerColorMap = {};
    for (const p of g.players) playerColorMap[p.id] = p.color.hex;

    // 1. Ocean Ring
    const oceanLayer = svgEl('g');
    oceanLayer.appendChild(svgEl('circle', {
      cx: 0, cy: 0, r: 292,
      fill: 'url(#sea-ring)',
      stroke: 'rgba(252, 211, 77, 0.25)',
      'stroke-width': 2
    }));
    oceanLayer.appendChild(svgEl('circle', {
      cx: 0, cy: 0, r: 278,
      fill: 'none',
      stroke: 'rgba(186, 230, 253, 0.16)',
      'stroke-width': 1,
      'stroke-dasharray': '6 6'
    }));
    svg.appendChild(oceanLayer);

    // 2. Ports
    const portsLayer = svgEl('g');
    for (const port of g.ports) {
      const v1 = g.vertices[port.v1];
      const v2 = g.vertices[port.v2];
      for (const v of [v1, v2]) {
        portsLayer.appendChild(svgEl('line', {
          x1: port.x, y1: port.y, x2: v.x, y2: v.y,
          stroke: '#5c3a21', 'stroke-width': 5.5, 'stroke-linecap': 'round'
        }));
        portsLayer.appendChild(svgEl('line', {
          x1: port.x, y1: port.y, x2: v.x, y2: v.y,
          stroke: '#d4a373', 'stroke-width': 2.6, 'stroke-dasharray': '4 3'
        }));
      }

      const bgFill = port.type === '3:1' ? '#1e293b' : RES_META[port.type].badgeBg;
      portsLayer.appendChild(svgEl('circle', {
        cx: port.x, cy: port.y, r: 19,
        fill: bgFill, stroke: '#fcd34d', 'stroke-width': 2.2
      }));
      const txt = svgEl('text', {
        x: port.x, y: port.y,
        'text-anchor': 'middle', 'dominant-baseline': 'central',
        fill: '#fffbeb', 'font-size': '10.5', 'font-weight': '800'
      });
      txt.textContent = port.type === '3:1' ? '⚓3:1' : `${RES_META[port.type].icon}2:1`;
      portsLayer.appendChild(txt);
    }
    svg.appendChild(portsLayer);

    // 3. Illustrated Hexes
    const hexLayer = svgEl('g');
    const canMoveRobber = isMyTurn && g.phase === 'move_robber';
    for (const hex of g.hexes) {
      const isProducing = activeHighlightHexIds.has(hex.id);
      const grp = svgEl('g', {
        class: `hex-group ${canMoveRobber && hex.id !== g.robberHex ? 'robber-target' : ''} ${isProducing ? 'hex-producing' : ''}`
      });
      const pts = hex.vertices.map((vid) => `${g.vertices[vid].x},${g.vertices[vid].y}`).join(' ');
      const meta = RES_META[hex.terrain];

      grp.appendChild(svgEl('polygon', {
        points: pts,
        fill: meta.grad,
        class: 'hex-poly'
      }));

      drawTerrainArtwork(grp, hex);

      if (hex.number) {
        const isHot = hex.number === 6 || hex.number === 8;
        grp.appendChild(svgEl('circle', {
          cx: hex.x, cy: hex.y + 13, r: 19.5,
          class: 'number-token'
        }));
        grp.appendChild(svgEl('circle', {
          cx: hex.x, cy: hex.y + 13, r: 16.5,
          fill: 'none', stroke: 'rgba(133, 77, 14, 0.35)', 'stroke-width': 1
        }));
        const numText = svgEl('text', {
          x: hex.x, y: hex.y + 10,
          class: `number-text ${isHot ? 'hot-num' : ''}`
        });
        numText.textContent = hex.number;
        grp.appendChild(numText);

        const pipsCount = 6 - Math.abs(7 - hex.number);
        const pips = svgEl('text', {
          x: hex.x, y: hex.y + 23,
          class: `pips-text ${isHot ? 'hot-num' : ''}`
        });
        pips.textContent = '•'.repeat(pipsCount);
        grp.appendChild(pips);
      }

      if (hex.id === g.robberHex) {
        const rx = hex.x + 23;
        const ry = hex.y - 4;
        grp.appendChild(svgEl('ellipse', { cx: rx, cy: ry + 14, rx: 10, ry: 4.5, fill: 'rgba(0,0,0,0.45)' }));
        grp.appendChild(svgEl('path', {
          d: `M ${rx - 10} ${ry + 13} Q ${rx - 8} ${ry - 2} ${rx} ${ry - 5} Q ${rx + 8} ${ry - 2} ${rx + 10} ${ry + 13} Z`,
          fill: '#1e1b4b', stroke: '#f8fafc', 'stroke-width': 1.6
        }));
        grp.appendChild(svgEl('circle', {
          cx: rx, cy: ry - 11, r: 7.2,
          fill: '#1e1b4b', stroke: '#f8fafc', 'stroke-width': 1.6
        }));
      }

      if (canMoveRobber && hex.id !== g.robberHex) {
        grp.addEventListener('click', () => sendAction('move_robber', { hexId: hex.id }));
      }
      hexLayer.appendChild(grp);
    }
    svg.appendChild(hexLayer);

    // 4. Edges
    const edgeLayer = svgEl('g');
    const validEdgeSet = new Set();
    if (isMyTurn) {
      if (g.phase === 'setup_road') g.validActions.setupRoads.forEach((id) => validEdgeSet.add(id));
      else if (g.phase === 'road_building' || (g.phase === 'main' && buildMode === 'road')) {
        g.validActions.roads.forEach((id) => validEdgeSet.add(id));
      }
    }

    for (const edge of g.edges) {
      const v1 = g.vertices[edge.v1];
      const v2 = g.vertices[edge.v2];

      if (edge.road) {
        edgeLayer.appendChild(svgEl('line', {
          x1: v1.x, y1: v1.y, x2: v2.x, y2: v2.y,
          stroke: '#09121e', 'stroke-width': 10.5, 'stroke-linecap': 'round'
        }));
        edgeLayer.appendChild(svgEl('line', {
          x1: v1.x, y1: v1.y, x2: v2.x, y2: v2.y,
          stroke: playerColorMap[edge.road], 'stroke-width': 6.5, 'stroke-linecap': 'round'
        }));
        edgeLayer.appendChild(svgEl('line', {
          x1: v1.x, y1: v1.y, x2: v2.x, y2: v2.y,
          stroke: 'rgba(255,255,255,0.35)', 'stroke-width': 1.8, 'stroke-linecap': 'round'
        }));
      } else if (validEdgeSet.has(edge.id)) {
        const validLine = svgEl('line', {
          x1: v1.x, y1: v1.y, x2: v2.x, y2: v2.y,
          class: 'edge-valid'
        });
        validLine.addEventListener('click', () => {
          if (g.phase === 'setup_road') sendAction('place_setup_road', { edgeId: edge.id });
          else {
            sendAction('build_road', { edgeId: edge.id });
            buildMode = null;
          }
        });
        edgeLayer.appendChild(validLine);
      }
    }
    svg.appendChild(edgeLayer);

    // 5. Vertices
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
            cx: v.x, cy: v.y, r: 17,
            fill: 'rgba(253, 224, 71, 0.35)', stroke: '#fde047', 'stroke-width': 2.2
          }));
        }

        bGrp.appendChild(svgEl('ellipse', {
          cx: v.x, cy: v.y + 10, rx: 11, ry: 4,
          fill: 'rgba(0,0,0,0.42)'
        }));

        if (v.building.type === 'settlement') {
          bGrp.appendChild(svgEl('polygon', {
            points: `${v.x},${v.y - 12} ${v.x + 11},${v.y - 2} ${v.x + 9},${v.y + 10} ${v.x - 9},${v.y + 10} ${v.x - 11},${v.y - 2}`,
            fill: color, stroke: '#0f172a', 'stroke-width': 2.2, 'stroke-linejoin': 'round'
          }));
          bGrp.appendChild(svgEl('polygon', {
            points: `${v.x},${v.y - 11} ${v.x + 10},${v.y - 2} ${v.x},${v.y - 2}`,
            fill: 'rgba(255,255,255,0.28)'
          }));
        } else {
          bGrp.appendChild(svgEl('polygon', {
            points: `${v.x - 13},${v.y + 11} ${v.x - 13},${v.y - 3} ${v.x - 5},${v.y - 3} ${v.x - 5},${v.y - 14} ${v.x + 5},${v.y - 14} ${v.x + 5},${v.y - 6} ${v.x + 13},${v.y - 6} ${v.x + 13},${v.y + 11}`,
            fill: color, stroke: '#0f172a', 'stroke-width': 2.3, 'stroke-linejoin': 'round'
          }));
          bGrp.appendChild(svgEl('rect', {
            x: v.x - 2, y: v.y - 11, width: 4, height: 6, rx: 1,
            fill: 'rgba(255,255,255,0.45)'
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
          cx: v.x, cy: v.y, r: 9.5,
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

    // 6. Floating Animated Resource Gain Badges on Producing Vertices
    if (activeGainEvents.length > 0) {
      const fxLayer = svgEl('g');
      const offsetByVertex = {};
      for (const ev of activeGainEvents) {
        const v = g.vertices[ev.vertexId];
        if (!v) continue;
        const idx = offsetByVertex[ev.vertexId] || 0;
        offsetByVertex[ev.vertexId] = idx + 1;

        const px = v.x;
        const py = v.y - 22 - idx * 24;
        const popGrp = svgEl('g', { class: 'svg-gain-pop' });
        popGrp.appendChild(svgEl('rect', {
          x: px - 36, y: py - 12, width: 72, height: 22, rx: 11,
          fill: '#0b192b', stroke: ev.playerColor, 'stroke-width': 2
        }));
        const label = svgEl('text', {
          x: px, y: py,
          'text-anchor': 'middle', 'dominant-baseline': 'central',
          fill: '#fef3c7', 'font-size': '11.5', 'font-weight': '800'
        });
        const shortName = ev.playerName.slice(0, 6);
        label.textContent = `+${ev.amount}${RES_META[ev.resource].icon} ${shortName}`;
        popGrp.appendChild(label);
        fxLayer.appendChild(popGrp);
      }
      svg.appendChild(fxLayer);
    }
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }
})();
