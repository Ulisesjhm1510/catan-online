(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const SVG_NS = 'http://www.w3.org/2000/svg';

  let ws = null;
  let state = { room: null, youId: null, game: null };
  let selectedSize = 9;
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
    const savedRoom = sessionStorage.getItem('go_room');
    const savedToken = sessionStorage.getItem('go_token');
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
    const socket = new WebSocket(`${proto}//${location.host}/ws-go`);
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
        sessionStorage.setItem('go_room', msg.code);
        sessionStorage.setItem('go_token', msg.token);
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
      const savedRoom = sessionStorage.getItem('go_room');
      const savedToken = sessionStorage.getItem('go_token');
      if (savedRoom && savedToken && (!ws || ws.readyState !== WebSocket.OPEN)) {
        connectWS(() => send({ type: 'join_room', code: savedRoom, token: savedToken }));
      }
    }
  });

  function send(payload) {
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(payload));
    else scheduleReconnect();
  }

  function syncSizeButtons(size) {
    selectedSize = [9, 13, 19].includes(Number(size)) ? Number(size) : 9;
    document.querySelectorAll('[data-size]').forEach((b) => b.classList.toggle('active', Number(b.dataset.size) === selectedSize));
    document.querySelectorAll('[data-lobby-size]').forEach((b) => b.classList.toggle('active', Number(b.dataset.lobbySize) === selectedSize));
  }
  document.querySelectorAll('[data-size]').forEach((btn) => {
    btn.addEventListener('click', () => syncSizeButtons(btn.dataset.size));
  });
  document.querySelectorAll('[data-lobby-size]').forEach((btn) => {
    btn.addEventListener('click', () => send({ type: 'set_size', size: Number(btn.dataset.lobbySize) }));
  });

  const savedName = localStorage.getItem('go_name');
  if (savedName) $('player-name').value = savedName;

  $('btn-create-room').addEventListener('click', () => {
    const name = $('player-name').value.trim() || 'Jugador 1';
    localStorage.setItem('go_name', name);
    connectWS(() => send({ type: 'create_room', name, size: selectedSize }));
  });
  $('btn-join-room').addEventListener('click', () => {
    const name = $('player-name').value.trim() || 'Jugador';
    const code = $('room-code-input').value.trim().toUpperCase();
    if (code.length < 4) {
      $('lobby-error').textContent = 'Ingresa el código de 4 letras.';
      $('lobby-error').classList.remove('hidden');
      return;
    }
    localStorage.setItem('go_name', name);
    connectWS(() => send({ type: 'join_room', code, name }));
  });
  $('btn-add-bot').addEventListener('click', () => send({ type: 'add_bot' }));
  $('btn-start-game').addEventListener('click', () => { victoryShown = false; send({ type: 'start_game', size: state.room ? state.room.size : selectedSize }); });
  $('btn-restart').addEventListener('click', () => { victoryShown = false; $('victory-dialog').close(); send({ type: 'restart_game' }); });
  $('btn-pass').addEventListener('click', () => { if (state.game && state.game.phase === 'playing') send({ type: 'pass' }); });
  $('btn-resign').addEventListener('click', () => { if (state.game && state.game.phase === 'playing') send({ type: 'resign' }); });

  function copyLink() {
    if (!state.room) return;
    const url = `${location.origin}/go?room=${state.room.code}`;
    navigator.clipboard.writeText(url).then(
      () => showToast(`Enlace copiado: sala ${state.room.code}`),
      () => showToast(`Código: ${state.room.code}`)
    );
  }
  $('btn-copy-link').addEventListener('click', copyLink);
  $('btn-copy-game-link').addEventListener('click', copyLink);

  function leaveRoom() {
    send({ type: 'leave_room' });
    sessionStorage.removeItem('go_room');
    sessionStorage.removeItem('go_token');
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

  function hoshiPoints(size) {
    if (size === 9) return [[2, 2], [2, 6], [4, 4], [6, 2], [6, 6]];
    if (size === 13) return [[3, 3], [3, 9], [6, 6], [9, 3], [9, 9]];
    return [[3, 3], [3, 9], [3, 15], [9, 3], [9, 9], [9, 15], [15, 3], [15, 9], [15, 15]];
  }

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  }

  function renderBoard() {
    const g = state.game;
    const svg = $('go-board');
    const size = g.size;
    const pad = 30;
    const step = 36;
    const span = (size - 1) * step;
    const total = span + pad * 2;
    svg.setAttribute('viewBox', `0 0 ${total} ${total}`);
    svg.innerHTML = '';

    // Defs for glossy stones
    const defs = svgEl('defs');
    defs.innerHTML = `
      <radialGradient id="go-stone-b" cx="35%" cy="30%" r="65%">
        <stop offset="0%" stop-color="#64748b"/>
        <stop offset="45%" stop-color="#1e293b"/>
        <stop offset="100%" stop-color="#020617"/>
      </radialGradient>
      <radialGradient id="go-stone-w" cx="35%" cy="30%" r="65%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="70%" stop-color="#e2e8f0"/>
        <stop offset="100%" stop-color="#94a3b8"/>
      </radialGradient>
    `;
    svg.appendChild(defs);

    // Grid lines
    for (let i = 0; i < size; i++) {
      const pos = pad + i * step;
      svg.appendChild(svgEl('line', { x1: pad, y1: pos, x2: pad + span, y2: pos, stroke: '#3b240b', 'stroke-width': 1.25 }));
      svg.appendChild(svgEl('line', { x1: pos, y1: pad, x2: pos, y2: pad + span, stroke: '#3b240b', 'stroke-width': 1.25 }));
    }

    // Star points (hoshi)
    for (const [hr, hc] of hoshiPoints(size)) {
      svg.appendChild(svgEl('circle', { cx: pad + hc * step, cy: pad + hr * step, r: 3.4, fill: '#2c1905' }));
    }

    const isMyTurn = g.phase === 'playing' && g.currentPlayerId === state.youId;
    const stoneR = step * 0.45;

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cx = pad + c * step;
        const cy = pad + r * step;
        const cell = g.board[r][c];
        if (cell) {
          svg.appendChild(svgEl('circle', { cx: cx + 1.5, cy: cy + 2, r: stoneR, fill: 'rgba(0,0,0,0.32)' }));
          svg.appendChild(svgEl('circle', {
            cx, cy, r: stoneR,
            fill: cell === 'b' ? 'url(#go-stone-b)' : 'url(#go-stone-w)',
            stroke: cell === 'b' ? '#0f172a' : '#64748b',
            'stroke-width': 0.8
          }));
          if (g.lastMove && !g.lastMove.pass && g.lastMove.r === r && g.lastMove.c === c) {
            svg.appendChild(svgEl('circle', {
              cx, cy, r: stoneR * 0.28,
              fill: cell === 'b' ? '#fbbf24' : '#dc2626'
            }));
          }
        } else {
          const hit = svgEl('circle', { cx, cy, r: step * 0.46, fill: 'transparent', class: isMyTurn ? 'go-hit' : '' });
          if (isMyTurn) {
            hit.addEventListener('click', () => send({ type: 'place', r, c }));
          }
          svg.appendChild(hit);
        }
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
      syncSizeButtons(state.room.size);
      $('room-size-label').textContent = `SALA DE GO · ${state.room.size}×${state.room.size}`;
      $('room-code-display').textContent = state.room.code;
      $('seat-count').textContent = state.room.players.length;
      const isHost = state.room.hostId === state.youId;
      document.querySelectorAll('[data-lobby-size]').forEach((b) => { b.disabled = !isHost; });
      let html = '';
      for (const p of state.room.players) {
        html += `<div class="go-seat"><span class="go-dot" style="background:${p.color.hex}"></span>${escapeHtml(p.name)}${p.isHost ? ' · Anfitrión' : ''}${p.isBot ? ' · IA' : ''}</div>`;
      }
      for (let i = state.room.players.length; i < 2; i++) {
        html += `<div class="go-seat empty">Asiento ${i + 1} · Esperando...</div>`;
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
    $('hud-size').textContent = `${g.size}×${g.size}`;
    $('hud-code').textContent = state.room.code;
    $('hud-turn').textContent = g.phase === 'finished' ? 'Finalizada' : (isMyTurn ? 'Tu turno' : `Turno: ${cur ? cur.name : ''}`);
    $('btn-pass').disabled = !isMyTurn;

    const pb = g.players.find((p) => p.side === 'b');
    const pw = g.players.find((p) => p.side === 'w');
    $('chip-black').className = `go-player-chip ${g.turn === 'b' && g.phase === 'playing' ? 'active' : ''}`;
    $('chip-black').textContent = `⚫ ${pb ? pb.name : 'Negras'} · Capturas: ${g.captures.b}`;
    $('chip-white').className = `go-player-chip ${g.turn === 'w' && g.phase === 'playing' ? 'active' : ''}`;
    $('chip-white').textContent = `⚪ ${pw ? pw.name : 'Blancas'} · Capturas: ${g.captures.w} · Komi ${g.komi}`;

    renderBoard();

    $('game-log').innerHTML = g.logs.map((l) => `<li>${escapeHtml(l.text)}</li>`).join('');
    $('game-log').scrollTop = $('game-log').scrollHeight;
    renderChatList($('game-chat'), state.room.chat);

    if (g.phase === 'finished' && !victoryShown) {
      victoryShown = true;
      const w = g.players.find((p) => p.id === g.winnerId);
      $('victory-title').textContent = g.winnerId === state.youId ? '¡Victoria!' : 'Fin de la partida';
      if (g.score) {
        $('victory-text').textContent = `Negras: ${g.score.blackTotal} pts (terr. ${g.score.blackTerr} + cap. ${g.captures.b}) · Blancas: ${g.score.whiteTotal} pts (terr. ${g.score.whiteTerr} + cap. ${g.captures.w} + komi ${g.komi}). Ganador: ${w ? w.name : ''}.`;
      } else {
        $('victory-text').textContent = w ? `Ganador: ${w.name}.` : 'Partida finalizada.';
      }
      $('victory-dialog').showModal();
    }
  }

  (function init() {
    const params = new URLSearchParams(location.search);
    const urlRoom = (params.get('room') || '').toUpperCase();
    const savedRoom = sessionStorage.getItem('go_room');
    const savedToken = sessionStorage.getItem('go_token');
    if (urlRoom) $('room-code-input').value = urlRoom;
    if (savedRoom && savedToken && (!urlRoom || urlRoom === savedRoom)) {
      connectWS(() => send({ type: 'join_room', code: savedRoom, token: savedToken }));
    } else {
      connectWS();
    }
  })();
})();
