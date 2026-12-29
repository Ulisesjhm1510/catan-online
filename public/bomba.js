(() => {
  'use strict';

  const STORAGE_KEY = 'bomba_session_v1';
  const NAME_KEY = 'bomba_name';
  const RING_CIRC = 2 * Math.PI * 52; // ~326.73

  const $ = (id) => document.getElementById(id);

  let ws = null;
  let state = null;
  let youId = null;
  let roomCode = null;
  let reconnectTimer = null;
  let lastEventAt = 0;
  let localDeadlineAt = 0;
  let localDurationMs = 10000;
  let rafId = null;
  let victoryShownFor = null;
  let rewardClaimedFor = null;
  let lastTurnId = null;

  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  function showLobbyError(msg) {
    const el = $('lobby-error');
    if (!el) return;
    if (!msg) { el.classList.add('hidden'); return; }
    el.textContent = msg;
    el.classList.remove('hidden');
  }

  function saveSession(code, token, name) {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ code, token, name }));
      if (name) localStorage.setItem(NAME_KEY, name);
    } catch {}
  }

  function loadSession() {
    try { return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null'); } catch { return null; }
  }

  function clearSession() {
    try { sessionStorage.removeItem(STORAGE_KEY); } catch {}
  }

  function send(payload) {
    if (ws && ws.readyState === 1) ws.send(JSON.stringify(payload));
  }

  function shakeInput() {
    const bar = $('word-form');
    if (!bar) return;
    bar.classList.remove('shake');
    void bar.offsetWidth;
    bar.classList.add('shake');
  }

  function startFuseLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    const tick = () => {
      if (!state || !state.game || state.game.phase !== 'playing') return;
      const rem = Math.max(0, localDeadlineAt - Date.now());
      const frac = Math.max(0, Math.min(1, rem / Math.max(1, localDurationMs)));
      const ring = $('bomb-ring-fg');
      const timerEl = $('bomb-timer');
      const orb = $('bomb-orb');

      if (ring) {
        ring.style.strokeDashoffset = String(RING_CIRC * (1 - frac));
        ring.style.stroke = frac > 0.5 ? '#38bdf8' : frac > 0.25 ? '#f59e0b' : '#ef4444';
      }
      if (timerEl) {
        timerEl.textContent = `${(rem / 1000).toFixed(1)}s`;
      }
      if (orb) {
        orb.classList.toggle('danger', frac <= 0.3 && rem > 0);
      }

      if (rem > 0) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
  }

  function connect(onOpen) {
    if (ws && (ws.readyState === 0 || ws.readyState === 1)) {
      if (ws.readyState === 1 && onOpen) onOpen();
      return;
    }
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    ws = new WebSocket(`${proto}//${location.host}/ws-bomba`);
    ws.onopen = () => { if (onOpen) onOpen(); };
    ws.onmessage = (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.type === 'joined') {
        roomCode = msg.code;
        youId = msg.playerId;
        const name = ($('player-name')?.value || '').trim();
        saveSession(msg.code, msg.token, name);
        history.replaceState(null, '', `/bomba?room=${encodeURIComponent(msg.code)}`);
        showLobbyError('');
      } else if (msg.type === 'state') {
        state = msg;
        youId = msg.youId;
        roomCode = msg.room.code;
        if (msg.game && msg.game.phase === 'playing') {
          localDurationMs = msg.game.turnDurationMs || 10000;
          localDeadlineAt = Date.now() + (msg.game.remainingMs || 0);
        }
        renderAll();
      } else if (msg.type === 'left_room') {
        clearSession();
        state = null;
        roomCode = null;
        youId = null;
        victoryShownFor = null;
        if (rafId) cancelAnimationFrame(rafId);
        history.replaceState(null, '', '/bomba');
        $('game-view').classList.add('hidden');
        $('lobby-view').classList.remove('hidden');
        $('waiting-panel').classList.add('hidden');
        $('entry-panel').classList.remove('hidden');
        const dlg = $('victory-dialog');
        if (dlg && dlg.open) dlg.close();
      } else if (msg.type === 'error') {
        if (window.DGSfx) window.DGSfx.error();
        if (!state || !state.room.started) showLobbyError(msg.message);
        else shakeInput();
        showToast(msg.message);
      }
    };
    ws.onclose = () => {
      ws = null;
      const sess = loadSession();
      if (sess && sess.code && sess.token) {
        clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(() => {
          connect(() => send({ type: 'join_room', code: sess.code, name: sess.name || 'Jugador', token: sess.token }));
        }, 1600);
      }
    };
  }

  function renderChatList(listEl, items) {
    if (!listEl) return;
    listEl.innerHTML = '';
    for (const m of items) {
      const li = document.createElement('li');
      const strong = document.createElement('strong');
      strong.style.color = m.color || '#fdba74';
      strong.textContent = `${m.sender}: `;
      li.appendChild(strong);
      li.appendChild(document.createTextNode(m.text));
      listEl.appendChild(li);
    }
    listEl.scrollTop = listEl.scrollHeight;
  }

  function renderLobby(room) {
    $('lobby-view').classList.remove('hidden');
    $('game-view').classList.add('hidden');
    $('entry-panel').classList.add('hidden');
    $('waiting-panel').classList.remove('hidden');

    $('room-code-display').textContent = room.code;
    $('seat-count').textContent = String(room.players.length);

    const isHost = room.hostId === youId;
    const seatsEl = $('seats-list');
    seatsEl.innerHTML = '';
    for (const p of room.players) {
      const row = document.createElement('div');
      row.className = 'dg-seat';
      row.innerHTML = `
        <div class="dg-seat-left">
          <span class="dg-seat-dot" style="background:${p.color}"></span>
          <span class="dg-seat-name"></span>
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          <span class="dg-seat-tag">${p.isHost ? 'Anfitrión' : p.isBot ? '🤖 Bot IA' : 'Jugador'}</span>
          ${isHost && p.isBot ? `<button type="button" class="btn btn-ghost btn-sm btn-danger" data-rm="${p.id}">✕</button>` : ''}
        </div>
      `;
      row.querySelector('.dg-seat-name').textContent = p.name;
      const rmBtn = row.querySelector('[data-rm]');
      if (rmBtn) rmBtn.addEventListener('click', () => send({ type: 'remove_bot', botId: p.id }));
      seatsEl.appendChild(row);
    }

    document.querySelectorAll('#lang-group .dg-level-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === (room.lang || 'es'));
      btn.disabled = !isHost;
    });
    document.querySelectorAll('#speed-group .dg-level-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.speed === (room.speed || 'normal'));
      btn.disabled = !isHost;
    });
    document.querySelectorAll('#bot-level-group .dg-level-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.level === (room.botLevel || 'medium'));
      btn.disabled = !isHost;
    });

    $('btn-add-bot').disabled = !isHost || room.players.length >= 6;
    $('btn-start-game').disabled = !isHost;

    renderChatList($('lobby-chat-list'), room.chat || []);
  }

  function renderGame(room, game) {
    $('lobby-view').classList.add('hidden');
    $('game-view').classList.remove('hidden');

    $('hud-code').textContent = room.code;
    $('hud-lang').textContent = game.lang === 'en' ? '🇺🇸 EN' : '🇪🇸 ES';

    const isMyTurn = game.phase === 'playing' && game.currentPlayerId === youId;

    // Players strip
    const strip = $('players-strip');
    strip.innerHTML = '';
    for (const p of game.players) {
      const card = document.createElement('div');
      const active = game.phase === 'playing' && game.currentPlayerId === p.id;
      card.className = `bomba-pcard${active ? ' active' : ''}${!p.alive ? ' dead' : ''}`;
      const hearts = p.lives > 0 ? '❤️'.repeat(p.lives) : '💀';
      card.innerHTML = `
        <div class="bomba-pcard-left">
          <span class="bomba-pdot" style="background:${p.color}"></span>
          <span class="bomba-pname"></span>
        </div>
        <span class="bomba-hearts">${active ? '💣 ' : ''}${hearts}</span>
      `;
      card.querySelector('.bomba-pname').textContent = p.name + (p.id === youId ? ' (Tú)' : '');
      strip.appendChild(card);
    }

    // Turn banner + syllable
    const banner = $('bomb-turn-banner');
    banner.classList.toggle('mine', isMyTurn);
    banner.textContent = game.phase === 'finished'
      ? `🏆 Ganó ${game.winnerName || ''}`
      : isMyTurn
        ? '🔥 ¡TU TURNO! ¡ESCRIBE RÁPIDO!'
        : `💣 Turno de ${game.currentPlayerName}`;

    $('bomb-syllable').textContent = game.syllable || '---';

    // Flash animations on events
    const orb = $('bomb-orb');
    const flash = $('last-word-flash');
    if (game.lastEvent && game.lastEvent.at && game.lastEvent.at !== lastEventAt) {
      lastEventAt = game.lastEvent.at;
      orb.classList.remove('boom', 'ok');
      void orb.offsetWidth;
      if (game.lastEvent.type === 'boom') {
        orb.classList.add('boom');
        if (window.DGSfx) window.DGSfx.error();
        flash.textContent = `💥 ¡BOOM! ${game.lastEvent.playerName} perdió una vida`;
      } else if (game.lastEvent.type === 'word') {
        orb.classList.add('ok');
        if (window.DGSfx) window.DGSfx.play();
        flash.textContent = `✅ ${game.lastEvent.playerName}: ${game.lastEvent.word}${game.lastEvent.healed ? ' (+1 ❤️)' : ''}`;
      }
    } else if (!game.lastEvent) {
      flash.textContent = `Escribe una palabra con "${game.syllable}"`;
    }

    // Alphabet tracker
    const alphaEl = $('alpha-track');
    const usedSet = new Set(game.myUsedLetters || []);
    alphaEl.innerHTML = '';
    for (const ch of (game.alphabet || [])) {
      const sp = document.createElement('span');
      sp.className = `alpha-chip${usedSet.has(ch) ? ' used' : ''}`;
      sp.textContent = ch;
      alphaEl.appendChild(sp);
    }

    // Input bar state + auto-focus on turn start
    const form = $('word-form');
    const inp = $('word-input');
    const btn = $('btn-submit-word');
    form.classList.toggle('mine', isMyTurn);
    inp.disabled = !isMyTurn;
    btn.disabled = !isMyTurn;
    inp.placeholder = isMyTurn ? `Palabra con "${game.syllable}"...` : `Esperando a ${game.currentPlayerName}...`;

    const turnKey = `${game.round}_${game.currentPlayerId}`;
    if (isMyTurn && lastTurnId !== turnKey) {
      lastTurnId = turnKey;
      inp.value = '';
      if (window.DGSfx) window.DGSfx.turn();
      setTimeout(() => { try { inp.focus(); } catch {} }, 30);
    }

    if (game.phase === 'playing') {
      startFuseLoop();
    } else {
      if (rafId) cancelAnimationFrame(rafId);
      $('bomb-timer').textContent = 'FIN';
      orb.classList.remove('danger');
    }

    // Log & Chat
    const logEl = $('game-log');
    logEl.innerHTML = '';
    for (const line of (game.log || [])) {
      const li = document.createElement('li');
      li.textContent = line;
      logEl.appendChild(li);
    }
    logEl.scrollTop = logEl.scrollHeight;
    renderChatList($('game-chat'), room.chat || []);

    // Victory dialog
    if (game.phase === 'finished') {
      const key = `${room.code}_${game.winnerId || 'none'}_${game.round}`;
      if (victoryShownFor !== key) {
        victoryShownFor = key;
        const iWon = game.winnerId === youId;
        $('victory-title').textContent = iWon ? '🏆 ¡Sobreviviste a la Bomba!' : `💥 Ganó ${game.winnerName || 'el Bot'}`;
        $('victory-text').textContent = iWon
          ? `¡Último en pie tras ${game.usedCount} palabras! (+monedas en tu cartera)`
          : `${game.winnerName} resistió hasta el final (${game.usedCount} palabras jugadas).`;
        $('btn-restart').classList.toggle('hidden', room.hostId !== youId);
        const dlg = $('victory-dialog');
        if (dlg && !dlg.open) dlg.showModal();
        if (iWon) {
          if (window.DGSfx) window.DGSfx.win();
          if (window.DGConfetti) window.DGConfetti();
          if (rewardClaimedFor !== key && window.DGWallet && window.DGWallet.claimReward) {
            rewardClaimedFor = key;
            const me = game.players.find((p) => p.id === youId);
            window.DGWallet.claimReward({ diff: game.botLevel || 'medium', name: me ? me.name : undefined }).catch(() => {});
          }
        }
      }
    }
  }

  function renderAll() {
    if (!state || !state.room) return;
    if (!state.room.started || !state.game) {
      const dlg = $('victory-dialog');
      if (dlg && dlg.open) dlg.close();
      victoryShownFor = null;
      lastTurnId = null;
      if (rafId) cancelAnimationFrame(rafId);
      renderLobby(state.room);
    } else {
      renderGame(state.room, state.game);
    }
  }

  // Event bindings
  $('btn-create-room').addEventListener('click', () => {
    const name = ($('player-name').value || '').trim() || 'Jugador 1';
    connect(() => send({ type: 'create_room', name }));
  });

  $('btn-join-room').addEventListener('click', () => {
    const code = ($('room-code-input').value || '').trim().toUpperCase();
    const name = ($('player-name').value || '').trim() || 'Jugador';
    if (!code) { showLobbyError('Escribe el código de la sala.'); return; }
    connect(() => send({ type: 'join_room', code, name }));
  });

  $('btn-add-bot').addEventListener('click', () => send({ type: 'add_bot' }));
  $('btn-start-game').addEventListener('click', () => send({ type: 'start_game' }));
  $('btn-restart').addEventListener('click', () => {
    const dlg = $('victory-dialog');
    if (dlg && dlg.open) dlg.close();
    victoryShownFor = null;
    lastTurnId = null;
    send({ type: 'restart_game' });
  });

  document.querySelectorAll('#lang-group .dg-level-btn').forEach((btn) => {
    btn.addEventListener('click', () => send({ type: 'set_options', lang: btn.dataset.lang }));
  });
  document.querySelectorAll('#speed-group .dg-level-btn').forEach((btn) => {
    btn.addEventListener('click', () => send({ type: 'set_options', speed: btn.dataset.speed }));
  });
  document.querySelectorAll('#bot-level-group .dg-level-btn').forEach((btn) => {
    btn.addEventListener('click', () => send({ type: 'set_options', botLevel: btn.dataset.level }));
  });

  $('word-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = $('word-input');
    const word = inp.value.trim();
    if (!word) return;
    send({ type: 'submit_word', word });
    inp.value = '';
  });

  const copyInvite = () => {
    if (!roomCode) return;
    const url = `${location.origin}/bomba?room=${encodeURIComponent(roomCode)}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => showToast('Enlace de sala copiado')).catch(() => showToast(url));
    } else {
      showToast(url);
    }
  };
  $('btn-copy-link').addEventListener('click', copyInvite);
  $('btn-copy-game-link').addEventListener('click', copyInvite);

  const leaveRoom = () => send({ type: 'leave_room' });
  $('btn-leave-lobby').addEventListener('click', leaveRoom);
  $('btn-leave-game').addEventListener('click', leaveRoom);
  $('btn-victory-leave').addEventListener('click', leaveRoom);

  $('lobby-chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = $('lobby-chat-input');
    const text = inp.value.trim();
    if (!text) return;
    inp.value = '';
    send({ type: 'chat', text });
  });

  $('chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = $('chat-input');
    const text = inp.value.trim();
    if (!text) return;
    inp.value = '';
    send({ type: 'chat', text });
  });

  // Drawer controls
  const drawer = $('right-drawer');
  $('btn-toggle-drawer').addEventListener('click', () => drawer.classList.toggle('open'));
  $('btn-close-drawer').addEventListener('click', () => drawer.classList.remove('open'));
  $('tab-log').addEventListener('click', () => {
    $('tab-log').classList.add('active');
    $('tab-chat').classList.remove('active');
    $('game-log').classList.remove('hidden');
    $('panel-chat').classList.add('hidden');
  });
  $('tab-chat').addEventListener('click', () => {
    $('tab-chat').classList.add('active');
    $('tab-log').classList.remove('active');
    $('panel-chat').classList.remove('hidden');
    $('game-log').classList.add('hidden');
  });

  // URL room / reconnect
  const params = new URLSearchParams(location.search);
  const urlRoom = (params.get('room') || '').trim().toUpperCase();
  if (urlRoom) $('room-code-input').value = urlRoom;

  const savedName = localStorage.getItem(NAME_KEY) || localStorage.getItem('dg_player_name') || '';
  if (savedName && !$('player-name').value) $('player-name').value = savedName;

  const sess = loadSession();
  if (sess && sess.code && sess.token && (!urlRoom || urlRoom === sess.code)) {
    connect(() => send({ type: 'join_room', code: sess.code, name: sess.name || savedName || 'Jugador', token: sess.token }));
  }
})();
