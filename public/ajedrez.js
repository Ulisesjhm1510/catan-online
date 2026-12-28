(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const GLYPHS = {
    w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
    b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
  };

  let ws = null;
  let state = { room: null, youId: null, game: null };
  let selectedMode = 'classic';
  let selectedSq = null; // { r, c }
  let pendingPromo = null; // { fromR, fromC, toR, toC }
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
    const savedRoom = sessionStorage.getItem('aj_room');
    const savedToken = sessionStorage.getItem('aj_token');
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
    const socket = new WebSocket(`${proto}//${location.host}/ws-ajedrez`);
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
        sessionStorage.setItem('aj_room', msg.code);
        sessionStorage.setItem('aj_token', msg.token);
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
        selectedSq = null;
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
      const savedRoom = sessionStorage.getItem('aj_room');
      const savedToken = sessionStorage.getItem('aj_token');
      if (savedRoom && savedToken && (!ws || ws.readyState !== WebSocket.OPEN)) {
        connectWS(() => send({ type: 'join_room', code: savedRoom, token: savedToken }));
      }
    }
  });

  function send(payload) {
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(payload));
    else scheduleReconnect();
  }

  // Mode buttons in entry panel
  function syncModeButtons(mode) {
    selectedMode = mode === '960' ? '960' : 'classic';
    document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b.dataset.mode === selectedMode));
    document.querySelectorAll('[data-lobby-mode]').forEach((b) => b.classList.toggle('active', b.dataset.lobbyMode === selectedMode));
  }
  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => syncModeButtons(btn.dataset.mode));
  });
  document.querySelectorAll('[data-lobby-mode]').forEach((btn) => {
    btn.addEventListener('click', () => send({ type: 'set_mode', mode: btn.dataset.lobbyMode }));
  });

  const savedName = localStorage.getItem('aj_name');
  if (savedName) $('player-name').value = savedName;

  $('btn-create-room').addEventListener('click', () => {
    const name = $('player-name').value.trim() || 'Jugador 1';
    localStorage.setItem('aj_name', name);
    connectWS(() => send({ type: 'create_room', name, mode: selectedMode }));
  });
  $('btn-join-room').addEventListener('click', () => {
    const name = $('player-name').value.trim() || 'Jugador';
    const code = $('room-code-input').value.trim().toUpperCase();
    if (code.length < 4) {
      $('lobby-error').textContent = 'Ingresa el código de 4 letras.';
      $('lobby-error').classList.remove('hidden');
      return;
    }
    localStorage.setItem('aj_name', name);
    connectWS(() => send({ type: 'join_room', code, name }));
  });
  $('btn-add-bot').addEventListener('click', () => send({ type: 'add_bot' }));
  $('btn-start-game').addEventListener('click', () => { victoryShown = false; send({ type: 'start_game', mode: state.room ? state.room.mode : selectedMode }); });
  $('btn-restart').addEventListener('click', () => { victoryShown = false; $('victory-dialog').close(); send({ type: 'restart_game' }); });
  $('btn-resign').addEventListener('click', () => { if (state.game && state.game.phase === 'playing') send({ type: 'resign' }); });

  function copyLink() {
    if (!state.room) return;
    const url = `${location.origin}/ajedrez?room=${state.room.code}`;
    navigator.clipboard.writeText(url).then(
      () => showToast(`Enlace copiado: sala ${state.room.code}`),
      () => showToast(`Código: ${state.room.code}`)
    );
  }
  $('btn-copy-link').addEventListener('click', copyLink);
  $('btn-copy-game-link').addEventListener('click', copyLink);

  function leaveRoom() {
    send({ type: 'leave_room' });
    sessionStorage.removeItem('aj_room');
    sessionStorage.removeItem('aj_token');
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
      `<li><strong style="color:${m.color || '#fde047'}">${escapeHtml(m.sender)}:</strong> ${escapeHtml(m.text)}</li>`
    ).join('');
    el.scrollTop = el.scrollHeight;
  }

  function openPromoDialog(side, fromR, fromC, toR, toC) {
    pendingPromo = { fromR, fromC, toR, toC };
    const wrap = $('promo-options');
    wrap.innerHTML = '';
    for (const type of ['q', 'r', 'b', 'n']) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'aj-promo-btn';
      btn.textContent = GLYPHS[side][type];
      btn.addEventListener('click', () => {
        if (pendingPromo) {
          send({ type: 'move', ...pendingPromo, promotion: type });
          pendingPromo = null;
        }
        $('promo-dialog').close();
      });
      wrap.appendChild(btn);
    }
    $('promo-dialog').showModal();
  }

  function renderBoard() {
    const g = state.game;
    const boardEl = $('chess-board');
    boardEl.innerHTML = '';
    const flip = g.yourSide === 'b';
    const isMyTurn = g.phase === 'playing' && g.currentPlayerId === state.youId;
    const legalFromSelected = selectedSq
      ? g.legalMoves.filter((m) => m.fromR === selectedSq.r && m.fromC === selectedSq.c)
      : [];

    for (let vr = 0; vr < 8; vr++) {
      for (let vc = 0; vc < 8; vc++) {
        const r = flip ? 7 - vr : vr;
        const c = flip ? 7 - vc : vc;
        const piece = g.board[r][c];
        const sq = document.createElement('button');
        sq.type = 'button';
        sq.className = `aj-sq ${(r + c) % 2 === 0 ? 'light' : 'dark'}`;

        if (g.lastMove && ((g.lastMove.fromR === r && g.lastMove.fromC === c) || (g.lastMove.toR === r && g.lastMove.toC === c))) {
          sq.classList.add('last-move');
        }
        if (selectedSq && selectedSq.r === r && selectedSq.c === c) {
          sq.classList.add('selected');
        }
        if (g.inCheck && piece && piece.type === 'k' && piece.color === g.turn) {
          sq.classList.add('in-check');
        }
        const mvTarget = legalFromSelected.find((m) => m.toR === r && m.toC === c);
        if (mvTarget) {
          sq.classList.add(piece ? 'legal-capture' : 'legal-empty');
        }

        if (piece) {
          const span = document.createElement('span');
          span.className = piece.color === 'w' ? 'aj-piece-w' : 'aj-piece-b';
          span.textContent = GLYPHS[piece.color][piece.type];
          sq.appendChild(span);
        }

        sq.addEventListener('click', () => {
          if (!isMyTurn) return;
          if (mvTarget) {
            if (mvTarget.promo) {
              openPromoDialog(g.yourSide, selectedSq.r, selectedSq.c, r, c);
            } else {
              send({ type: 'move', fromR: selectedSq.r, fromC: selectedSq.c, toR: r, toC: c });
            }
            selectedSq = null;
            return;
          }
          if (piece && piece.color === g.yourSide) {
            selectedSq = { r, c };
            renderBoard();
          } else {
            selectedSq = null;
            renderBoard();
          }
        });

        boardEl.appendChild(sq);
      }
    }
  }

  function renderAll() {
    if (!state.room) return;
    const inGame = Boolean(state.game);
    $('entry-panel').classList.toggle('hidden', inGame || Boolean(state.room));
    $('lobby-view').classList.toggle('hidden', inGame);
    $('waiting-panel').classList.toggle('hidden', inGame);
    $('game-view').classList.toggle('hidden', !inGame);

    if (!inGame) {
      syncModeButtons(state.room.mode);
      $('room-mode-label').textContent = state.room.mode === '960' ? 'SALA DE AJEDREZ 960' : 'SALA DE AJEDREZ CLÁSICO';
      $('room-code-display').textContent = state.room.code;
      $('seat-count').textContent = state.room.players.length;
      const isHost = state.room.hostId === state.youId;
      document.querySelectorAll('[data-lobby-mode]').forEach((b) => { b.disabled = !isHost; });
      let html = '';
      for (const p of state.room.players) {
        html += `<div class="aj-seat"><span class="aj-dot" style="background:${p.color.hex}"></span>${escapeHtml(p.name)}${p.isHost ? ' · Anfitrión' : ''}${p.isBot ? ' · IA' : ''}</div>`;
      }
      for (let i = state.room.players.length; i < 2; i++) {
        html += `<div class="aj-seat empty">Asiento ${i + 1} · Esperando...</div>`;
      }
      $('seats-list').innerHTML = html;
      $('btn-add-bot').disabled = state.room.players.length >= 2 || !isHost;
      $('btn-start-game').disabled = state.room.players.length < 2 || !isHost;
      renderChatList($('lobby-chat-list'), state.room.chat);
      return;
    }

    const g = state.game;
    const isMyTurn = g.currentPlayerId === state.youId && g.phase === 'playing';
    const cur = g.players.find((p) => p.id === g.currentPlayerId);
    $('hud-mode').textContent = g.mode === '960' ? '960' : 'Clásico';
    $('hud-code').textContent = state.room.code;
    $('hud-turn').textContent = g.phase === 'finished'
      ? (g.isDraw ? 'Tablas' : 'Finalizada')
      : (isMyTurn ? (g.inCheck ? '¡Jaque! Tu turno' : 'Tu turno') : `Turno: ${cur ? cur.name : ''}`);

    const me = g.players.find((p) => p.id === state.youId) || g.players[0];
    const opp = g.players.find((p) => p.id !== me.id) || g.players[1];
    const renderCap = (side) => (g.captured[side] || []).map((t) => GLYPHS[side === 'w' ? 'b' : 'w'][t]).join('');
    $('top-player-bar').className = `aj-player-bar ${opp && opp.id === g.currentPlayerId && g.phase === 'playing' ? 'active' : ''}`;
    $('top-player-bar').innerHTML = `<span>${opp ? (opp.side === 'w' ? '♔ ' : '♚ ') + escapeHtml(opp.name) : ''}</span><span class="aj-captured">${opp ? renderCap(opp.side) : ''}</span>`;
    $('bottom-player-bar').className = `aj-player-bar ${me && me.id === g.currentPlayerId && g.phase === 'playing' ? 'active' : ''}`;
    $('bottom-player-bar').innerHTML = `<span>${me ? (me.side === 'w' ? '♔ ' : '♚ ') + escapeHtml(me.name) : ''}</span><span class="aj-captured">${me ? renderCap(me.side) : ''}</span>`;

    renderBoard();

    $('game-log').innerHTML = g.logs.map((l) => `<li>${escapeHtml(l.text)}</li>`).join('');
    $('game-log').scrollTop = $('game-log').scrollHeight;
    renderChatList($('game-chat'), state.room.chat);

    if (g.phase === 'finished' && !victoryShown) {
      victoryShown = true;
      if (g.isDraw) {
        $('victory-title').textContent = 'Tablas';
        $('victory-text').textContent = g.drawReason || 'Empate.';
      } else {
        const w = g.players.find((p) => p.id === g.winnerId);
        $('victory-title').textContent = g.winnerId === state.youId ? '¡Victoria!' : 'Derrota';
        $('victory-text').textContent = w ? `Ganador: ${w.name}.` : 'Partida finalizada.';
      }
      $('victory-dialog').showModal();
    }
  }

  (function init() {
    const params = new URLSearchParams(location.search);
    const urlMode = params.get('mode');
    if (urlMode === '960') syncModeButtons('960');
    const urlRoom = (params.get('room') || '').toUpperCase();
    const savedRoom = sessionStorage.getItem('aj_room');
    const savedToken = sessionStorage.getItem('aj_token');
    if (urlRoom) $('room-code-input').value = urlRoom;
    if (savedRoom && savedToken && (!urlRoom || urlRoom === savedRoom)) {
      connectWS(() => send({ type: 'join_room', code: savedRoom, token: savedToken }));
    }
  })();
})();
