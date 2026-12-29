(() => {
  'use strict';

  const STORAGE_KEY = 'ludo_session_v1';
  const NAME_KEY = 'ludo_name';

  // Exact 52-square clockwise outer track (row, col) in 15x15 grid
  const OUTER_TRACK = [
    [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
    [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6], [0, 7], [0, 8],
    [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
    [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14], [7, 14], [8, 14],
    [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
    [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8], [14, 7], [14, 6],
    [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
    [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0], [7, 0], [6, 0]
  ];

  const HOME_STRETCH = {
    red: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
    green: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
    yellow: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
    blue: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]]
  };

  const YARD_SLOTS = {
    red: [[1.75, 1.75], [1.75, 4.25], [4.25, 1.75], [4.25, 4.25]],
    green: [[1.75, 10.75], [1.75, 13.25], [4.25, 10.75], [4.25, 13.25]],
    yellow: [[10.75, 10.75], [10.75, 13.25], [13.25, 10.75], [13.25, 13.25]],
    blue: [[10.75, 1.75], [10.75, 4.25], [13.25, 1.75], [13.25, 4.25]]
  };

  const HOME_FINISH_POS = {
    red: [7.5, 6.55],
    green: [6.55, 7.5],
    yellow: [7.5, 8.45],
    blue: [8.45, 7.5]
  };

  const SAFE_STARS = new Set([8, 21, 34, 47]);
  const DICE_GLYPHS = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

  const $ = (id) => document.getElementById(id);

  let ws = null;
  let state = null;
  let youId = null;
  let roomCode = null;
  let reconnectTimer = null;
  let lastActionAt = 0;
  let victoryShownFor = null;
  let rewardClaimedFor = null;

  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.add('hidden'), 2600);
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
    try {
      return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null');
    } catch { return null; }
  }

  function clearSession() {
    try { sessionStorage.removeItem(STORAGE_KEY); } catch {}
  }

  function send(payload) {
    if (ws && ws.readyState === 1) {
      ws.send(JSON.stringify(payload));
    }
  }

  function connect(onOpen) {
    if (ws && (ws.readyState === 0 || ws.readyState === 1)) {
      if (ws.readyState === 1 && onOpen) onOpen();
      return;
    }
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    ws = new WebSocket(`${proto}//${location.host}/ws-ludo`);
    ws.onopen = () => {
      if (onOpen) onOpen();
    };
    ws.onmessage = (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.type === 'joined') {
        roomCode = msg.code;
        youId = msg.playerId;
        const name = ($('player-name')?.value || '').trim();
        saveSession(msg.code, msg.token, name);
        history.replaceState(null, '', `/ludo?room=${encodeURIComponent(msg.code)}`);
        showLobbyError('');
      } else if (msg.type === 'state') {
        state = msg;
        youId = msg.youId;
        roomCode = msg.room.code;
        renderAll();
      } else if (msg.type === 'left_room') {
        clearSession();
        state = null;
        roomCode = null;
        youId = null;
        victoryShownFor = null;
        history.replaceState(null, '', '/ludo');
        $('game-view').classList.add('hidden');
        $('lobby-view').classList.remove('hidden');
        $('waiting-panel').classList.add('hidden');
        $('entry-panel').classList.remove('hidden');
        const dlg = $('victory-dialog');
        if (dlg && dlg.open) dlg.close();
      } else if (msg.type === 'error') {
        if (window.DGSfx) window.DGSfx.error();
        if (!state || !state.room.started) showLobbyError(msg.message);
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

  // Build static crisp 15x15 SVG Ludo board once
  function buildBoardSvg() {
    const svg = $('ludo-board-svg');
    if (!svg || svg.childElementCount > 0) return;

    const NS = 'http://www.w3.org/2000/svg';
    const el = (tag, attrs = {}, text = null) => {
      const n = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
      if (text !== null) n.textContent = text;
      return n;
    };

    // Base white grid background
    svg.appendChild(el('rect', { x: 0, y: 0, width: 150, height: 150, fill: '#f8fafc' }));

    // Draw all 52 track cells
    const startColors = { 0: '#ef4444', 13: '#22c55e', 26: '#eab308', 39: '#3b82f6' };
    OUTER_TRACK.forEach(([r, c], idx) => {
      const fill = startColors[idx] || (SAFE_STARS.has(idx) ? '#fef3c7' : '#ffffff');
      svg.appendChild(el('rect', {
        x: c * 10, y: r * 10, width: 10, height: 10,
        fill, stroke: '#cbd5e1', 'stroke-width': 0.5
      }));
      if (SAFE_STARS.has(idx) || startColors[idx]) {
        svg.appendChild(el('text', {
          x: c * 10 + 5, y: r * 10 + 6.7,
          'text-anchor': 'middle', 'font-size': startColors[idx] ? '5.4' : '5.8',
          fill: startColors[idx] ? '#ffffff' : '#d97706',
          'font-weight': '700'
        }, '★'));
      }
    });

    // Draw 4 colored home stretches
    const stretchColors = { red: '#ef4444', green: '#22c55e', yellow: '#eab308', blue: '#3b82f6' };
    for (const [key, cells] of Object.entries(HOME_STRETCH)) {
      for (const [r, c] of cells) {
        svg.appendChild(el('rect', {
          x: c * 10, y: r * 10, width: 10, height: 10,
          fill: stretchColors[key], stroke: 'rgba(255,255,255,0.65)', 'stroke-width': 0.5
        }));
      }
    }

    // Draw 4 home yards (6x6 corners)
    const yards = [
      { key: 'red', x: 0, y: 0, color: '#dc2626', light: '#fee2e2' },
      { key: 'green', x: 90, y: 0, color: '#16a34a', light: '#dcfce7' },
      { key: 'yellow', x: 90, y: 90, color: '#ca8a04', light: '#fef9c3' },
      { key: 'blue', x: 0, y: 90, color: '#2563eb', light: '#dbeafe' }
    ];
    for (const y of yards) {
      svg.appendChild(el('rect', { x: y.x, y: y.y, width: 60, height: 60, fill: y.color, stroke: '#1e293b', 'stroke-width': 0.6 }));
      svg.appendChild(el('rect', { x: y.x + 8, y: y.y + 8, width: 44, height: 44, rx: 6, fill: '#ffffff', stroke: 'rgba(15,23,42,0.18)', 'stroke-width': 0.6 }));
      for (const [sr, sc] of YARD_SLOTS[y.key]) {
        svg.appendChild(el('circle', {
          cx: sc * 10, cy: sr * 10, r: 5.8,
          fill: y.light, stroke: y.color, 'stroke-width': 1
        }));
      }
    }

    // Center 3x3 Home Crown (4 colored triangles)
    svg.appendChild(el('polygon', { points: '60,60 75,75 60,90', fill: '#ef4444', stroke: '#fff', 'stroke-width': 0.5 }));
    svg.appendChild(el('polygon', { points: '60,60 90,60 75,75', fill: '#22c55e', stroke: '#fff', 'stroke-width': 0.5 }));
    svg.appendChild(el('polygon', { points: '90,60 90,90 75,75', fill: '#eab308', stroke: '#fff', 'stroke-width': 0.5 }));
    svg.appendChild(el('polygon', { points: '60,90 90,90 75,75', fill: '#3b82f6', stroke: '#fff', 'stroke-width': 0.5 }));
    svg.appendChild(el('circle', { cx: 75, cy: 75, r: 5.8, fill: '#0f172a', stroke: '#facc15', 'stroke-width': 1 }));
    svg.appendChild(el('text', { x: 75, y: 77.2, 'text-anchor': 'middle', 'font-size': '6.2', fill: '#facc15' }, '👑'));
  }

  function tokenGridPos(player, tokenIdx, prog) {
    if (prog === -1) {
      return YARD_SLOTS[player.colorKey][tokenIdx];
    }
    if (prog >= 0 && prog <= 50) {
      const trackIdx = (player.startTrack + prog) % 52;
      const [r, c] = OUTER_TRACK[trackIdx];
      return [r + 0.5, c + 0.5];
    }
    if (prog >= 51 && prog <= 55) {
      const [r, c] = HOME_STRETCH[player.colorKey][prog - 51];
      return [r + 0.5, c + 0.5];
    }
    return HOME_FINISH_POS[player.colorKey];
  }

  function renderTokens(game) {
    const layer = $('ludo-tokens-layer');
    if (!layer) return;

    const isMyTurn = game.phase === 'playing' && game.currentPlayerId === youId;
    const legalSet = new Set(isMyTurn && game.step === 'move' ? (game.legalTokens || []) : []);

    // Group tokens sharing the same square so we can offset them cleanly
    const cellGroups = new Map();
    const items = [];
    for (const p of game.players) {
      p.tokens.forEach((prog, idx) => {
        const [r, c] = tokenGridPos(p, idx, prog);
        const key = `${r.toFixed(2)},${c.toFixed(2)}`;
        if (!cellGroups.has(key)) cellGroups.set(key, []);
        const entry = { p, idx, prog, r, c, key };
        cellGroups.get(key).push(entry);
        items.push(entry);
      });
    }

    const offsets = [
      [0, 0],
      [-0.22, -0.22],
      [0.22, 0.22],
      [-0.22, 0.22],
      [0.22, -0.22]
    ];

    // Reuse existing DOM nodes by key so CSS transitions animate smoothly!
    const existing = new Map();
    for (const node of layer.children) {
      existing.set(node.dataset.tk, node);
    }

    const seen = new Set();
    for (const item of items) {
      const tk = `${item.p.id}_${item.idx}`;
      seen.add(tk);
      const group = cellGroups.get(item.key);
      const gIdx = group.indexOf(item);
      const [offR, offC] = group.length > 1 ? offsets[(gIdx % (offsets.length - 1)) + 1] : offsets[0];

      const leftPct = ((item.c + offC) / 15) * 100;
      const topPct = ((item.r + offR) / 15) * 100;
      const movable = item.p.id === youId && legalSet.has(item.idx);

      let btn = existing.get(tk);
      if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ludo-token';
        btn.dataset.tk = tk;
        btn.textContent = String(item.idx + 1);
        btn.addEventListener('click', () => {
          if (!btn.classList.contains('movable')) return;
          if (window.DGSfx) window.DGSfx.play();
          send({ type: 'move_token', tokenIdx: item.idx });
        });
        layer.appendChild(btn);
      }

      btn.style.background = item.p.color;
      btn.style.left = `${leftPct}%`;
      btn.style.top = `${topPct}%`;
      btn.classList.toggle('movable', movable);
      btn.disabled = !movable;
      btn.setAttribute('aria-label', `${item.p.name} ficha ${item.idx + 1}`);
    }

    for (const [tk, node] of existing.entries()) {
      if (!seen.has(tk)) node.remove();
    }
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

    document.querySelectorAll('#bot-level-group .dg-level-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.level === (room.botLevel || 'medium'));
      btn.disabled = !isHost;
    });

    $('btn-add-bot').disabled = !isHost || room.players.length >= 4;
    $('btn-start-game').disabled = !isHost || room.players.length < 2;

    renderChatList($('lobby-chat-list'), room.chat || []);
  }

  function renderChatList(listEl, items) {
    if (!listEl) return;
    listEl.innerHTML = '';
    for (const m of items) {
      const li = document.createElement('li');
      const strong = document.createElement('strong');
      strong.style.color = m.color || '#93c5fd';
      strong.textContent = `${m.sender}: `;
      li.appendChild(strong);
      li.appendChild(document.createTextNode(m.text));
      listEl.appendChild(li);
    }
    listEl.scrollTop = listEl.scrollHeight;
  }

  function renderGame(room, game) {
    $('lobby-view').classList.add('hidden');
    $('game-view').classList.remove('hidden');
    buildBoardSvg();

    $('hud-code').textContent = room.code;
    const isMyTurn = game.phase === 'playing' && game.currentPlayerId === youId;
    const turnPill = $('hud-turn');
    turnPill.textContent = game.phase === 'finished'
      ? `🏆 ${game.winnerName}`
      : isMyTurn
        ? 'Tu turno'
        : `Turno: ${game.currentPlayerName}`;

    // Players strip
    const strip = $('players-strip');
    strip.innerHTML = '';
    for (const p of game.players) {
      const card = document.createElement('div');
      card.className = `ludo-pcard${game.phase === 'playing' && game.currentPlayerId === p.id ? ' active' : ''}`;
      card.style.setProperty('--pcolor', p.color);
      card.innerHTML = `
        <div class="ludo-pcard-left">
          <span class="ludo-pdot" style="background:${p.color};color:${p.color}"></span>
          <span class="ludo-pname"></span>
        </div>
        <span class="ludo-pgoal">👑 ${p.finished}/4</span>
      `;
      card.querySelector('.ludo-pname').textContent = p.name + (p.id === youId ? ' (Tú)' : '');
      strip.appendChild(card);
    }

    // Tokens
    renderTokens(game);

    // Dice button + hint
    const diceBtn = $('btn-roll-dice');
    const diceFace = $('dice-face');
    const diceLabel = $('dice-btn-label');
    const hint = $('ludo-hint');

    const shownDice = game.dice || (game.lastAction && game.lastAction.dice) || null;
    diceFace.textContent = shownDice ? DICE_GLYPHS[shownDice] : '🎲';

    if (game.lastAction && game.lastAction.at && game.lastAction.at !== lastActionAt) {
      lastActionAt = game.lastAction.at;
      diceBtn.classList.remove('rolling');
      void diceBtn.offsetWidth;
      diceBtn.classList.add('rolling');
      if (game.lastAction.captured && window.DGSfx) window.DGSfx.turn();
    }

    if (game.phase === 'finished') {
      diceBtn.disabled = true;
      diceLabel.textContent = 'Finalizada';
      hint.textContent = `🏆 Ganó ${game.winnerName}`;
    } else if (isMyTurn && game.step === 'roll') {
      diceBtn.disabled = false;
      diceLabel.textContent = 'Tirar Dado';
      hint.textContent = '¡Es tu turno! Toca el dado para lanzar.';
    } else if (isMyTurn && game.step === 'move') {
      diceBtn.disabled = true;
      diceLabel.textContent = `Sacaste ${game.dice}`;
      hint.textContent = 'Toca una de tus fichas brillantes para moverla.';
    } else {
      diceBtn.disabled = true;
      diceLabel.textContent = game.dice ? `Dado: ${game.dice}` : 'Esperando...';
      hint.textContent = `Turno de ${game.currentPlayerName}`;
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
    if (game.phase === 'finished' && game.winnerId) {
      const key = `${room.code}_${game.winnerId}_${(game.log || []).length}`;
      if (victoryShownFor !== key) {
        victoryShownFor = key;
        const iWon = game.winnerId === youId;
        $('victory-title').textContent = iWon ? '🏆 ¡Ganaste Ludo!' : `🏆 Ganó ${game.winnerName}`;
        $('victory-text').textContent = iWon
          ? '¡Llevaste tus 4 fichas a la corona! (+monedas en tu cartera)'
          : `${game.winnerName} completó sus 4 fichas primero.`;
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
    send({ type: 'restart_game' });
  });

  document.querySelectorAll('#bot-level-group .dg-level-btn').forEach((btn) => {
    btn.addEventListener('click', () => send({ type: 'set_bot_level', botLevel: btn.dataset.level }));
  });

  $('btn-roll-dice').addEventListener('click', () => {
    if (window.DGSfx) window.DGSfx.play();
    send({ type: 'roll_dice' });
  });

  const copyInvite = () => {
    if (!roomCode) return;
    const url = `${location.origin}/ludo?room=${encodeURIComponent(roomCode)}`;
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

  // Auto-fill URL room or reconnect session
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
