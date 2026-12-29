(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const GLYPHS = {
    w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
    b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
  };

  function pieceSvg(color, type) {
    const fill = color === 'w' ? '#ffffff' : '#1e293b';
    const stroke = color === 'w' ? '#1e293b' : '#020617';
    const detail = color === 'w' ? '#1e293b' : '#e2e8f0';
    const paths = {
      p: `<path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round"/>`,
      r: `<g fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5"/><path d="M34 14l-3 3H14l-3-3"/><path d="M31 17v12.5H14V17"/><path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/><path d="M11 14h23" fill="none" stroke="${detail}" stroke-width="1.2"/></g>`,
      n: `<g fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"/><circle cx="15" cy="15.5" r="1.2" fill="${detail}" stroke="none"/></g>`,
      b: `<g fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><circle cx="22.5" cy="8" r="2.5"/><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" fill="none" stroke="${detail}" stroke-width="1.4"/></g>`,
      q: `<g fill="${fill}" stroke="${stroke}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2.3"/><circle cx="14" cy="9" r="2.3"/><circle cx="22.5" cy="8" r="2.3"/><circle cx="31" cy="9" r="2.3"/><circle cx="39" cy="12" r="2.3"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/><path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none" stroke="${detail}" stroke-width="1.3"/></g>`,
      k: `<g fill="${fill}" stroke="${stroke}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6M20 8h5" fill="none" stroke="${stroke}" stroke-width="2"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z"/><path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0" fill="none" stroke="${detail}" stroke-width="1.3"/></g>`
    };
    return `<svg class="aj-piece" viewBox="0 0 45 45" aria-hidden="true">${paths[type] || ''}</svg>`;
  }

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
      btn.innerHTML = pieceSvg(side, type);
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
          sq.innerHTML = pieceSvg(piece.color, piece.type);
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
    } else {
      connectWS();
    }
  })();
})();
