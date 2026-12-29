(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  let ws = null;
  let state = { room: null, youId: null, game: null };
  let reconnectTimer = null;
  let pingTimer = null;
  let victoryShown = false;
  let toastTimer = null;

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function scheduleReconnect() {
    if (reconnectTimer) return;
    const savedRoom = sessionStorage.getItem('flota_room');
    const savedToken = sessionStorage.getItem('flota_token');
    if (!savedRoom || !savedToken) return;
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connectWS(() => send({ type: 'join_room', code: savedRoom, token: savedToken }));
    }, 1500);
  }

  function connectWS(onOpen) {
    if (ws && ws.readyState === WebSocket.OPEN) { if (onOpen) onOpen(); return; }
    if (ws && ws.readyState === WebSocket.CONNECTING) {
      if (onOpen) ws.addEventListener('open', onOpen, { once: true });
      return;
    }
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(`${proto}//${location.host}/ws-flota`);
    ws = socket;
    socket.addEventListener('open', () => {
      if (ws !== socket) return;
      if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
      if (pingTimer) clearInterval(pingTimer);
      pingTimer = setInterval(() => {
        if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'ping' }));
      }, 25000);
      if (onOpen) onOpen();
    });
    socket.addEventListener('message', (ev) => {
      if (ws !== socket) return;
      const msg = JSON.parse(ev.data);
      if (msg.type === 'pong') return;
      if (msg.type === 'error') {
        if (!state.room) {
          $('lobby-error').textContent = msg.message;
          $('lobby-error').classList.remove('hidden');
        } else {
          showToast(msg.message);
        }
        return;
      }
      if (msg.type === 'joined') {
        sessionStorage.setItem('flota_room', msg.code);
        sessionStorage.setItem('flota_token', msg.token);
        const url = new URL(location.href);
        url.searchParams.set('room', msg.code);
        history.replaceState(null, '', url.toString());
        $('lobby-error').classList.add('hidden');
        return;
      }
      if (msg.type === 'state') {
        const prevIsMine = Boolean(state.game && state.game.currentPlayerId === state.youId && state.game.phase === 'playing');
        const prevPhase = state.game ? state.game.phase : null;
        state.room = msg.room;
        state.youId = msg.youId;
        state.game = msg.game;
        const nowIsMine = Boolean(state.game && state.game.currentPlayerId === state.youId && state.game.phase === 'playing');
        if (nowIsMine && !prevIsMine) {
          if (window.DGSfx) window.DGSfx.turn();
          if (window.DGBanner) window.DGBanner('¡TU TURNO!');
        }
        if (state.game && state.game.phase === 'finished' && prevPhase !== 'finished') {
          if (window.DGSfx) window.DGSfx.win();
          if (window.DGConfetti) window.DGConfetti();
        }
        renderAll();
      }
    });
    socket.addEventListener('close', () => {
      if (ws !== socket) return;
      if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
      scheduleReconnect();
    });
    socket.addEventListener('error', () => {
      if (ws !== socket) return;
      try { socket.close(); } catch (_e) {}
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      const savedRoom = sessionStorage.getItem('flota_room');
      const savedToken = sessionStorage.getItem('flota_token');
      if (savedRoom && savedToken && (!ws || ws.readyState !== WebSocket.OPEN)) {
        connectWS(() => send({ type: 'join_room', code: savedRoom, token: savedToken }));
      }
    }
  });

  function send(payload) {
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(payload));
    else scheduleReconnect();
  }

  const savedName = localStorage.getItem('flota_name');
  if (savedName) $('player-name').value = savedName;

  $('btn-create-room').addEventListener('click', () => {
    const name = $('player-name').value.trim() || 'Jugador 1';
    localStorage.setItem('flota_name', name);
    connectWS(() => send({ type: 'create_room', name }));
  });
  $('btn-join-room').addEventListener('click', () => {
    const name = $('player-name').value.trim() || 'Jugador';
    const code = $('room-code-input').value.trim().toUpperCase();
    if (code.length < 4) {
      $('lobby-error').textContent = 'Ingresa el código de 4 letras.';
      $('lobby-error').classList.remove('hidden');
      return;
    }
    localStorage.setItem('flota_name', name);
    connectWS(() => send({ type: 'join_room', code, name }));
  });
  $('btn-add-bot').addEventListener('click', () => send({ type: 'add_bot' }));
  document.querySelectorAll('#bot-level-group .dg-level-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!state.room || state.room.hostId !== state.youId) return;
      send({ type: 'set_bot_level', botLevel: btn.dataset.level });
    });
  });
  $('btn-start-game').addEventListener('click', () => { victoryShown = false; send({ type: 'start_game' }); });
  $('btn-restart').addEventListener('click', () => { victoryShown = false; $('victory-dialog').close(); send({ type: 'restart_game' }); });
  $('btn-shuffle-fleet').addEventListener('click', () => send({ type: 'randomize_fleet' }));

  function copyLink() {
    if (!state.room) return;
    const url = `${location.origin}/flota?room=${state.room.code}`;
    navigator.clipboard.writeText(url).then(
      () => showToast(`Enlace copiado: sala ${state.room.code}`),
      () => showToast(`Código: ${state.room.code}`)
    );
  }
  $('btn-copy-link').addEventListener('click', copyLink);
  $('btn-copy-game-link').addEventListener('click', copyLink);

  function leaveRoom() {
    send({ type: 'leave_room' });
    sessionStorage.removeItem('flota_room');
    sessionStorage.removeItem('flota_token');
    const url = new URL(location.href);
    url.searchParams.delete('room');
    history.replaceState(null, '', url.pathname + url.search);
    state = { room: null, youId: null, game: null };
    victoryShown = false;
    $('victory-dialog').close();
    $('game-view').classList.add('hidden');
    $('waiting-panel').classList.add('hidden');
    $('lobby-view').classList.remove('hidden');
    $('entry-panel').classList.remove('hidden');
  }
  $('btn-leave-lobby').addEventListener('click', leaveRoom);
  $('btn-leave-game').addEventListener('click', leaveRoom);
  $('btn-victory-leave').addEventListener('click', leaveRoom);

  $('tab-log').addEventListener('click', () => {
    $('tab-log').classList.add('active'); $('tab-chat').classList.remove('active');
    $('game-log').classList.remove('hidden'); $('panel-chat').classList.add('hidden');
  });
  $('tab-chat').addEventListener('click', () => {
    $('tab-chat').classList.add('active'); $('tab-log').classList.remove('active');
    $('panel-chat').classList.remove('hidden'); $('game-log').classList.add('hidden');
  });
  $('btn-toggle-drawer').addEventListener('click', () => $('right-drawer').classList.toggle('open'));
  $('btn-close-drawer').addEventListener('click', () => $('right-drawer').classList.remove('open'));

  $('lobby-chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = $('lobby-chat-input');
    if (inp.value.trim()) { send({ type: 'chat', text: inp.value.trim() }); inp.value = ''; }
  });
  $('chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = $('chat-input');
    if (inp.value.trim()) { send({ type: 'chat', text: inp.value.trim() }); inp.value = ''; }
  });

  function renderChatList(el, items) {
    el.innerHTML = (items || []).map((m) =>
      `<li><strong style="color:${m.color || '#38bdf8'}">${escapeHtml(m.sender)}:</strong> ${escapeHtml(m.text)}</li>`
    ).join('');
    el.scrollTop = el.scrollHeight;
  }

  function renderAll() {
    if (!state.room) return;
    const inGame = Boolean(state.game);
    $('entry-panel').classList.toggle('hidden', inGame || Boolean(state.room));
    $('lobby-view').classList.toggle('hidden', inGame);
    $('waiting-panel').classList.toggle('hidden', inGame);
    $('game-view').classList.toggle('hidden', !inGame);

    if (!inGame) {
      $('room-code-display').textContent = state.room.code;
      $('seat-count').textContent = state.room.players.length;
      let html = '';
      for (const p of state.room.players) {
        html += `<div class="flota-seat"><span class="flota-dot" style="background:${p.color.hex}"></span>${escapeHtml(p.name)}${p.isHost ? ' · Anfitrión' : ''}${p.isBot ? ' · IA' : ''}</div>`;
      }
      for (let i = state.room.players.length; i < 2; i++) {
        html += `<div class="flota-seat empty">Asiento ${i + 1} · Esperando...</div>`;
      }
      $('seats-list').innerHTML = html;
      const isHost = state.room.hostId === state.youId;
      const lvl = state.room.botLevel || 'medium';
      document.querySelectorAll('#bot-level-group .dg-level-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.level === lvl);
        btn.disabled = !isHost;
      });
      $('btn-add-bot').disabled = state.room.players.length >= 2 || !isHost;
      $('btn-start-game').disabled = state.room.players.length < 2 || !isHost;
      renderChatList($('lobby-chat-list'), state.room.chat);
      return;
    }

    const g = state.game;
    const isPlacement = g.phase === 'placement';
    const isMyTurn = g.currentPlayerId === state.youId && g.phase === 'playing';
    const cur = g.players.find((p) => p.id === g.currentPlayerId);
    const me = g.players.find((p) => p.id === state.youId);
    const myReady = Boolean(me && me.ready);

    $('hud-code').textContent = state.room.code;
    $('hud-turn').textContent = isPlacement
      ? (myReady ? 'Esperando rival…' : 'Coloca tu flota')
      : (g.phase === 'finished' ? 'Finalizada' : (isMyTurn ? 'Tu turno' : `Turno: ${cur ? cur.name : ''}`));
    $('btn-shuffle-fleet').classList.add('hidden');

    const placeBar = $('flota-place-bar');
    if (placeBar) placeBar.classList.toggle('hidden', !isPlacement);
    const enemyCard = $('enemy-board-card');
    if (enemyCard) enemyCard.classList.toggle('hidden', isPlacement);
    const boardsWrap = document.querySelector('.flota-boards');
    if (boardsWrap) boardsWrap.classList.toggle('placement-mode', isPlacement);

    if (!renderAll._placeInit) {
      renderAll._placeInit = true;
      renderAll._selectedShipId = null;
      renderAll._horiz = true;
      const btnRot = $('btn-rotate-ship');
      const btnRand = $('btn-place-random');
      const btnConf = $('btn-confirm-fleet');
      if (btnRot) {
        btnRot.addEventListener('click', () => {
          renderAll._horiz = !renderAll._horiz;
          btnRot.textContent = renderAll._horiz ? '↻ Horizontal' : '↻ Vertical';
        });
      }
      if (btnRand) btnRand.addEventListener('click', () => send({ type: 'randomize_fleet' }));
      if (btnConf) btnConf.addEventListener('click', () => send({ type: 'confirm_placement' }));
    }

    if (isPlacement && !renderAll._selectedShipId && g.myBoard.ships.length) {
      renderAll._selectedShipId = g.myBoard.ships[0].id;
    }

    if (isPlacement) {
      const dock = $('flota-ship-dock');
      const btnConf = $('btn-confirm-fleet');
      if (btnConf) btnConf.disabled = myReady;
      if (dock) {
        dock.innerHTML = '';
        for (const ship of g.myBoard.ships) {
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = `flota-ship-chip${renderAll._selectedShipId === ship.id ? ' selected' : ''}`;
          chip.draggable = !myReady;
          chip.textContent = `🚢 ${ship.name} (${ship.size})`;
          chip.addEventListener('click', () => {
            renderAll._selectedShipId = ship.id;
            renderAll();
          });
          chip.addEventListener('dragstart', (ev) => {
            renderAll._selectedShipId = ship.id;
            ev.dataTransfer.setData('text/plain', ship.id);
          });
          dock.appendChild(chip);
        }
      }
    }

    $('my-ships-left').textContent = `${me ? me.shipsRemaining : 0}/${me ? me.totalShips : 5}`;
    $('enemy-ships-left').textContent = `${g.enemyBoard.shipsRemaining}/${g.enemyBoard.shipsTotal}`;

    // Render my board
    const myEl = $('my-board');
    myEl.innerHTML = '';
    for (let r = 0; r < g.boardSize; r++) {
      for (let c = 0; c < g.boardSize; c++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'flota-cell';
        const rawCell = g.myBoard.grid[r][c];
        const shipId = rawCell && typeof rawCell === 'object' ? rawCell.shipId : rawCell;
        const hasShip = Boolean(shipId);
        const shot = g.myBoard.enemyShots[r][c];
        if (hasShip) btn.classList.add('ship');
        if (isPlacement && shipId && shipId === renderAll._selectedShipId) btn.classList.add('ship-selected');
        if (shot === 'miss') { btn.classList.add('miss'); btn.textContent = '•'; }
        else if (shot === 'hit') { btn.classList.add('hit'); btn.textContent = '✕'; }
        else if (shot === 'sunk') { btn.classList.add('sunk'); btn.textContent = '☠'; }

        if (isPlacement && !myReady) {
          if (hasShip) {
            btn.draggable = true;
            btn.addEventListener('dragstart', (ev) => {
              renderAll._selectedShipId = shipId;
              ev.dataTransfer.setData('text/plain', shipId);
            });
          }
          btn.addEventListener('dragover', (ev) => { ev.preventDefault(); btn.classList.add('drop-ok'); });
          btn.addEventListener('dragleave', () => btn.classList.remove('drop-ok'));
          btn.addEventListener('drop', (ev) => {
            ev.preventDefault();
            btn.classList.remove('drop-ok');
            const sid = ev.dataTransfer.getData('text/plain') || renderAll._selectedShipId;
            if (sid) send({ type: 'place_ship', shipId: sid, row: r, col: c, horiz: renderAll._horiz });
          });
          btn.addEventListener('click', () => {
            if (shipId && shipId !== renderAll._selectedShipId) {
              renderAll._selectedShipId = shipId;
              renderAll();
            } else if (renderAll._selectedShipId) {
              send({ type: 'place_ship', shipId: renderAll._selectedShipId, row: r, col: c, horiz: renderAll._horiz });
            }
          });
        }
        myEl.appendChild(btn);
      }
    }

    // Render enemy board
    const enEl = $('enemy-board');
    enEl.innerHTML = '';
    for (let r = 0; r < g.boardSize; r++) {
      for (let c = 0; c < g.boardSize; c++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'flota-cell enemy-cell';
        const shot = g.enemyBoard.shots[r][c];
        if (shot === 'miss') { btn.classList.add('miss'); btn.textContent = '•'; }
        else if (shot === 'hit') { btn.classList.add('hit'); btn.textContent = '✕'; }
        else if (shot === 'sunk') { btn.classList.add('sunk'); btn.textContent = '☠'; }
        else if (isMyTurn) {
          btn.addEventListener('click', () => send({ type: 'fire', row: r, col: c }));
        }
        enEl.appendChild(btn);
      }
    }

    $('game-log').innerHTML = g.logs.map((l) => `<li>${escapeHtml(l.text)}</li>`).join('');
    $('game-log').scrollTop = $('game-log').scrollHeight;
    renderChatList($('game-chat'), state.room.chat);

    if (g.phase === 'finished' && !victoryShown) {
      victoryShown = true;
      const w = g.players.find((p) => p.id === g.winnerId);
      $('victory-title').textContent = g.winnerId === state.youId ? '¡Victoria Naval!' : 'Derrota';
      $('victory-text').textContent = w ? `${w.name} hundió toda la flota rival.` : 'Partida finalizada.';
      $('victory-dialog').showModal();
    }
  }

  (function init() {
    const params = new URLSearchParams(location.search);
    const urlRoom = (params.get('room') || '').toUpperCase();
    const savedRoom = sessionStorage.getItem('flota_room');
    const savedToken = sessionStorage.getItem('flota_token');
    if (urlRoom) $('room-code-input').value = urlRoom;
    if (savedRoom && savedToken && (!urlRoom || urlRoom === savedRoom)) {
      connectWS(() => send({ type: 'join_room', code: savedRoom, token: savedToken }));
    } else {
      connectWS();
    }
  })();
})();
