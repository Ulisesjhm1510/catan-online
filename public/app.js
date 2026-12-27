'use strict';

(() => {
  const RESOURCES = ['wood', 'brick', 'sheep', 'wheat', 'ore'];
  const RES_META = {
    wood: { label: 'Madera', icon: '🌲', fill: '#2d6a4f', stroke: '#1b4332' },
    brick: { label: 'Ladrillo', icon: '🧱', fill: '#b45309', stroke: '#78350f' },
    sheep: { label: 'Oveja', icon: '🐑', fill: '#65a30d', stroke: '#3f6212' },
    wheat: { label: 'Trigo', icon: '🌾', fill: '#ca8a04', stroke: '#854d0e' },
    ore: { label: 'Piedra', icon: '⛰️', fill: '#64748b', stroke: '#334155' },
    desert: { label: 'Desierto', icon: '🏜️', fill: '#d4a373', stroke: '#9c6644' }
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
  let state = {
    room: null,
    youId: null,
    game: null
  };
  let buildMode = null; // null | 'road' | 'settlement' | 'city'
  let toastTimer = null;
  let victoryShownForTurn = null;

  // Stepper state for P2P trade & discard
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

  // Fallback for <dialog closedby="any"> in browsers without native closedBy support (Modern Web Guidance)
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

  // Prevent Esc closing mandatory dialogs (discard / steal)
  for (const id of ['discard-dialog', 'steal-dialog']) {
    $(id).addEventListener('cancel', (e) => e.preventDefault());
  }

  // Wire close buttons for dialogs
  document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dlg = $(btn.getAttribute('data-close-dialog'));
      if (dlg && dlg.open) dlg.close();
    });
  });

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

  // Auto-fill room code from URL or reconnect on reload
  (function initFromUrl() {
    const params = new URLSearchParams(location.search);
    const urlRoom = (params.get('room') || '').toUpperCase();
    const savedRoom = sessionStorage.getItem('catan_room');
    const savedToken = sessionStorage.getItem('catan_token');

    if (urlRoom) {
      $('room-code-input').value = urlRoom;
    }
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

  // --- Discard Dialog ---

  $('btn-confirm-discard').addEventListener('click', () => {
    sendAction('discard', { cards: discardSelection });
    $('discard-dialog').close();
  });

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

    $('hud-room-code').textContent = state.room.code;
    $('hud-turn-banner').textContent = isMyTurn ? '⭐ ¡Es tu turno!' : `Turno de ${current.name}`;

    // Phase prompt
    const promptEl = $('phase-prompt');
    promptEl.textContent = getPhasePrompt(g, isMyTurn, current);

    // Dice
    if (g.lastDice) {
      $('dice-display').classList.remove('hidden');
      $('die-1').textContent = g.lastDice.d1;
      $('die-2').textContent = g.lastDice.d2;
      $('die-total').textContent = `= ${g.lastDice.total}`;
    } else {
      $('dice-display').classList.add('hidden');
    }

    // Scoreboard
    const sb = $('scoreboard');
    sb.innerHTML = '';
    for (const p of g.players) {
      const card = document.createElement('div');
      card.className = `player-card ${p.id === g.currentPlayerId ? 'active-turn' : ''}`;
      const vpText = p.totalVP !== null && p.totalVP !== p.publicVP
        ? `${p.publicVP} (+${p.totalVP - p.publicVP}) PV`
        : `${p.publicVP} PV`;
      card.innerHTML = `
        <div class="player-card-top">
          <div class="player-name-wrap">
            <span class="color-dot" style="background:${p.color.hex}"></span>
            <span>${escapeHtml(p.name)}${p.id === state.youId ? ' (Tú)' : ''}</span>
          </div>
          <span class="vp-badge">${vpText}</span>
        </div>
        <div class="player-stats">
          <span>🃏 ${p.resourceCount} rec.</span>
          <span>📜 ${p.devCardCount} des.</span>
          <span>⚔️ ${p.knightsPlayed}</span>
        </div>
      `;
      sb.appendChild(card);
    }

    // Special awards
    const lrOwner = g.players.find((p) => p.id === g.longestRoadOwner);
    $('award-road-owner').textContent = lrOwner ? `${lrOwner.name} (${g.longestRoadLength})` : 'Nadie (5+)';
    const laOwner = g.players.find((p) => p.id === g.largestArmyOwner);
    $('award-army-owner').textContent = laOwner ? `${laOwner.name} (${g.largestArmySize})` : 'Nadie (3+)';

    // My Resources & Dock buttons
    for (const r of RESOURCES) {
      $(`my-${r}`).textContent = me.resources[r];
    }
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

    // Active Trade Banner
    renderTradeBanner(g, me);

    // Log & Chat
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

    // SVG Board
    renderBoardSVG(g, isMyTurn);

    // Mandatory Modals: Discard, Steal, Victory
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
      case 'setup_settlement': return 'Coloca un poblado inicial en una intersección dorada';
      case 'setup_road': return 'Coloca un camino inicial conectado a tu poblado';
      case 'roll': return 'Tira los dados para comenzar tu turno (o juega un Caballero)';
      case 'move_robber': return 'Haz clic en un hexágono para mover al ladrón';
      case 'steal': return 'Elige a qué jugador robar 1 carta';
      case 'road_building': return `Construcción de Caminos: coloca ${g.roadBuildingRemaining} camino(s) gratis`;
      case 'main':
        if (buildMode === 'road') return 'Haz clic en una arista dorada para construir un camino';
        if (buildMode === 'settlement') return 'Haz clic en un vértice dorado para construir un poblado';
        if (buildMode === 'city') return 'Haz clic en uno de tus poblados para mejorarlo a ciudad';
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
      cancelBtn.textContent = 'Cancelar oferta';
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

    // 2. Steal modal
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

    // 3. Victory modal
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

  // --- SVG Board Renderer ---

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    return el;
  }

  function renderBoardSVG(g, isMyTurn) {
    const svg = $('catan-board');
    svg.innerHTML = '';

    const playerColorMap = {};
    for (const p of g.players) playerColorMap[p.id] = p.color.hex;

    // 1. Ocean ring backdrop
    svg.appendChild(svgEl('circle', {
      cx: 0, cy: 0, r: 282,
      fill: 'rgba(14, 116, 144, 0.22)',
      stroke: 'rgba(186, 230, 253, 0.22)',
      'stroke-width': 2
    }));

    // 2. Ports (docks + badges)
    const portsLayer = svgEl('g');
    for (const port of g.ports) {
      const v1 = g.vertices[port.v1];
      const v2 = g.vertices[port.v2];
      portsLayer.appendChild(svgEl('line', {
        x1: port.x, y1: port.y, x2: v1.x, y2: v1.y,
        stroke: '#d4a373', 'stroke-width': 3, 'stroke-dasharray': '4 3'
      }));
      portsLayer.appendChild(svgEl('line', {
        x1: port.x, y1: port.y, x2: v2.x, y2: v2.y,
        stroke: '#d4a373', 'stroke-width': 3, 'stroke-dasharray': '4 3'
      }));
      portsLayer.appendChild(svgEl('circle', {
        cx: port.x, cy: port.y, r: 17,
        fill: '#0f172a', stroke: '#f59e0b', 'stroke-width': 1.8
      }));
      const txt = svgEl('text', {
        x: port.x, y: port.y,
        'text-anchor': 'middle', 'dominant-baseline': 'central',
        fill: '#fef3c7', 'font-size': port.type === '3:1' ? '10' : '11', 'font-weight': '700'
      });
      txt.textContent = port.type === '3:1' ? '3:1' : `${RES_META[port.type].icon}2:1`;
      portsLayer.appendChild(txt);
    }
    svg.appendChild(portsLayer);

    // 3. Hexes
    const hexLayer = svgEl('g');
    const canMoveRobber = isMyTurn && g.phase === 'move_robber';
    for (const hex of g.hexes) {
      const grp = svgEl('g', {
        class: `hex-group ${canMoveRobber && hex.id !== g.robberHex ? 'robber-target' : ''}`
      });
      const pts = hex.vertices.map((vid) => `${g.vertices[vid].x},${g.vertices[vid].y}`).join(' ');
      const meta = RES_META[hex.terrain];

      grp.appendChild(svgEl('polygon', {
        points: pts,
        fill: meta.fill,
        class: 'hex-poly'
      }));

      // Terrain emoji emblem
      const iconEl = svgEl('text', {
        x: hex.x, y: hex.number ? hex.y - 24 : hex.y - 4,
        'text-anchor': 'middle', 'dominant-baseline': 'central',
        'font-size': hex.number ? '18' : '24',
        opacity: '0.9'
      });
      iconEl.textContent = meta.icon;
      grp.appendChild(iconEl);

      // Number token
      if (hex.number) {
        const isHot = hex.number === 6 || hex.number === 8;
        grp.appendChild(svgEl('circle', {
          cx: hex.x, cy: hex.y + 8, r: 19,
          class: 'number-token'
        }));
        const numText = svgEl('text', {
          x: hex.x, y: hex.y + 5,
          class: `number-text ${isHot ? 'hot-num' : ''}`
        });
        numText.textContent = hex.number;
        grp.appendChild(numText);

        const pipsCount = 6 - Math.abs(7 - hex.number);
        const pips = svgEl('text', {
          x: hex.x, y: hex.y + 18,
          class: `pips-text ${isHot ? 'hot-num' : ''}`
        });
        pips.textContent = '•'.repeat(pipsCount);
        grp.appendChild(pips);
      }

      // Robber pawn
      if (hex.id === g.robberHex) {
        const rx = hex.x + 22;
        const ry = hex.y - 10;
        grp.appendChild(svgEl('circle', { cx: rx, cy: ry - 10, r: 7, fill: '#111827', stroke: '#f8fafc', 'stroke-width': 1.5 }));
        grp.appendChild(svgEl('path', {
          d: `M ${rx - 9} ${ry + 12} Q ${rx} ${ry - 6} ${rx + 9} ${ry + 12} Z`,
          fill: '#111827', stroke: '#f8fafc', 'stroke-width': 1.5
        }));
      }

      if (canMoveRobber && hex.id !== g.robberHex) {
        grp.addEventListener('click', () => sendAction('move_robber', { hexId: hex.id }));
      }
      hexLayer.appendChild(grp);
    }
    svg.appendChild(hexLayer);

    // 4. Edges (Roads + Clickable Road Slots)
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
          stroke: '#0f172a', 'stroke-width': 9, 'stroke-linecap': 'round'
        }));
        edgeLayer.appendChild(svgEl('line', {
          x1: v1.x, y1: v1.y, x2: v2.x, y2: v2.y,
          stroke: playerColorMap[edge.road], 'stroke-width': 5.5, 'stroke-linecap': 'round'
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

    // 5. Vertices (Settlements, Cities + Clickable Slots)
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
        const bGrp = svgEl('g', {
          style: isUpgradeTarget ? 'cursor:pointer;' : ''
        });

        if (isUpgradeTarget) {
          bGrp.appendChild(svgEl('circle', {
            cx: v.x, cy: v.y, r: 16,
            fill: 'rgba(251, 191, 36, 0.35)', stroke: '#fbbf24', 'stroke-width': 2
          }));
        }

        if (v.building.type === 'settlement') {
          // House icon
          bGrp.appendChild(svgEl('polygon', {
            points: `${v.x},${v.y - 11} ${v.x + 10},${v.y - 2} ${v.x + 8},${v.y + 9} ${v.x - 8},${v.y + 9} ${v.x - 10},${v.y - 2}`,
            fill: color, stroke: '#0f172a', 'stroke-width': 2
          }));
        } else {
          // City castle icon
          bGrp.appendChild(svgEl('polygon', {
            points: `${v.x - 12},${v.y + 10} ${v.x - 12},${v.y - 3} ${v.x - 5},${v.y - 3} ${v.x - 5},${v.y - 12} ${v.x + 5},${v.y - 12} ${v.x + 5},${v.y - 6} ${v.x + 12},${v.y - 6} ${v.x + 12},${v.y + 10}`,
            fill: color, stroke: '#0f172a', 'stroke-width': 2.2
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
          cx: v.x, cy: v.y, r: 9,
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
