(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const PALETTE = ['#111827', '#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899', '#78350f', '#ffffff'];

  let ws = null;
  let state = { room: null, youId: null, game: null };
  let brushColor = '#111827';
  let brushSize = 4;
  let isDrawing = false;
  let lastPt = null;
  let reconnectTimer = null;
  let pingTimer = null;
  let victoryShown = false;
  let toastTimer = null;
  let clockOffset = 0;

  const canvas = $('dib-canvas');
  const ctx = canvas.getContext('2d');
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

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

  function drawStroke(st) {
    ctx.strokeStyle = st.color;
    ctx.lineWidth = st.size;
    ctx.beginPath();
    ctx.moveTo(st.x0 * canvas.width, st.y0 * canvas.height);
    ctx.lineTo(st.x1 * canvas.width, st.y1 * canvas.height);
    ctx.stroke();
  }

  function redrawAllStrokes(strokes) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (const st of (strokes || [])) drawStroke(st);
  }

  function scheduleReconnect() {
    if (reconnectTimer) return;
    const savedRoom = sessionStorage.getItem('dib_room');
    const savedToken = sessionStorage.getItem('dib_token');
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
    const socket = new WebSocket(`${proto}//${location.host}/ws-dibuja`);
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
      if (msg.type === 'stroke') { drawStroke(msg.stroke); return; }
      if (msg.type === 'clear_canvas') { redrawAllStrokes([]); return; }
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
        sessionStorage.setItem('dib_room', msg.code);
        sessionStorage.setItem('dib_token', msg.token);
        const url = new URL(location.href);
        url.searchParams.set('room', msg.code);
        history.replaceState(null, '', url.toString());
        $('lobby-error').classList.add('hidden');
        return;
      }
      if (msg.type === 'state') {
        const prevDrawer = state.game ? state.game.drawerId : null;
        const prevPhase = state.game ? state.game.phase : null;
        state.room = msg.room;
        state.youId = msg.youId;
        state.game = msg.game;
        if (state.game && state.game.serverNow) {
          clockOffset = state.game.serverNow - Date.now();
        }
        if (state.game && state.game.phase === 'drawing' && state.game.drawerId === state.youId && (prevDrawer !== state.youId || prevPhase !== 'drawing')) {
          if (window.DGSfx) window.DGSfx.turn();
          if (window.DGBanner) window.DGBanner('¡TE TOCA DIBUJAR!');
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
      const savedRoom = sessionStorage.getItem('dib_room');
      const savedToken = sessionStorage.getItem('dib_token');
      if (savedRoom && savedToken && (!ws || ws.readyState !== WebSocket.OPEN)) {
        connectWS(() => send({ type: 'join_room', code: savedRoom, token: savedToken }));
      }
    }
  });

  function send(payload) {
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(payload));
    else scheduleReconnect();
  }

  // Build color swatches
  const colorsEl = $('dib-colors');
  PALETTE.forEach((col, i) => {
    const sw = document.createElement('button');
    sw.type = 'button';
    sw.className = `dib-color-swatch ${i === 0 ? 'active' : ''}`;
    sw.style.background = col;
    sw.addEventListener('click', () => {
      brushColor = col;
      document.querySelectorAll('.dib-color-swatch').forEach((b) => b.classList.remove('active'));
      sw.classList.add('active');
    });
    colorsEl.appendChild(sw);
  });

  document.querySelectorAll('[data-brush]').forEach((b) => {
    b.addEventListener('click', () => {
      brushSize = Number(b.dataset.brush);
      document.querySelectorAll('[data-brush]').forEach((x) => x.classList.toggle('active', x === b));
    });
  });

  $('btn-eraser').addEventListener('click', () => { brushColor = '#ffffff'; brushSize = 20; });
  $('btn-clear-canvas').addEventListener('click', () => { redrawAllStrokes([]); send({ type: 'clear_canvas' }); });

  // Canvas pointer drawing
  function getNormPoint(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!state.game || state.game.phase !== 'drawing' || state.game.drawerId !== state.youId) return;
    isDrawing = true;
    canvas.setPointerCapture(e.pointerId);
    lastPt = getNormPoint(e);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!isDrawing || !lastPt) return;
    const pt = getNormPoint(e);
    const st = { x0: lastPt.x, y0: lastPt.y, x1: pt.x, y1: pt.y, color: brushColor, size: brushSize };
    drawStroke(st);
    send({ type: 'stroke', stroke: st });
    lastPt = pt;
  });

  const stopDraw = () => { isDrawing = false; lastPt = null; };
  canvas.addEventListener('pointerup', stopDraw);
  canvas.addEventListener('pointercancel', stopDraw);

  // Lobby events
  const savedName = localStorage.getItem('dib_name');
  if (savedName) $('player-name').value = savedName;

  $('btn-create-room').addEventListener('click', () => {
    const name = $('player-name').value.trim() || 'Jugador 1';
    localStorage.setItem('dib_name', name);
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
    localStorage.setItem('dib_name', name);
    connectWS(() => send({ type: 'join_room', code, name }));
  });
  $('btn-start-game').addEventListener('click', () => { victoryShown = false; send({ type: 'start_game' }); });
  $('btn-restart').addEventListener('click', () => { victoryShown = false; $('victory-dialog').close(); send({ type: 'restart_game' }); });

  function copyLink() {
    if (!state.room) return;
    const url = `${location.origin}/dibuja?room=${state.room.code}`;
    navigator.clipboard.writeText(url).then(
      () => showToast(`Enlace copiado: sala ${state.room.code}`),
      () => showToast(`Código: ${state.room.code}`)
    );
  }
  $('btn-copy-link').addEventListener('click', copyLink);
  $('btn-copy-game-link').addEventListener('click', copyLink);

  function leaveRoom() {
    send({ type: 'leave_room' });
    sessionStorage.removeItem('dib_room');
    sessionStorage.removeItem('dib_token');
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

  $('tab-chat').addEventListener('click', () => {
    $('tab-chat').classList.add('active'); $('tab-log').classList.remove('active');
    $('panel-chat').classList.remove('hidden'); $('game-log').classList.add('hidden');
  });
  $('tab-log').addEventListener('click', () => {
    $('tab-log').classList.add('active'); $('tab-chat').classList.remove('active');
    $('game-log').classList.remove('hidden'); $('panel-chat').classList.add('hidden');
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
  const inlineGuessForm = $('dib-inline-guess-form');
  if (inlineGuessForm) {
    inlineGuessForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = $('dib-inline-guess-input');
      if (inp && inp.value.trim()) {
        send({ type: 'chat', text: inp.value.trim() });
        inp.value = '';
      }
    });
  }

  function renderChatList(el, items) {
    el.innerHTML = (items || []).map((m) =>
      `<li><strong style="color:${m.color || '#f472b6'}">${escapeHtml(m.sender)}:</strong> ${escapeHtml(m.text)}</li>`
    ).join('');
    el.scrollTop = el.scrollHeight;
  }

  setInterval(() => {
    const g = state.game;
    const el = $('hud-timer');
    if (!g || !g.roundEndsAt || g.phase !== 'drawing') {
      el.textContent = g && g.phase === 'round_end' ? 'Siguiente...' : '--';
      return;
    }
    const rem = Math.max(0, Math.ceil((g.roundEndsAt - (Date.now() + clockOffset)) / 1000));
    el.textContent = `${rem}s`;
  }, 250);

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
      $('seats-list').innerHTML = state.room.players.map((p) =>
        `<div class="dib-seat"><span class="dib-dot" style="background:${p.color.hex}"></span>${escapeHtml(p.name)}${p.isHost ? ' · Anfitrión' : ''}</div>`
      ).join('');
      $('btn-start-game').disabled = state.room.players.length < 2 || state.room.hostId !== state.youId;
      renderChatList($('lobby-chat-list'), state.room.chat);
      return;
    }

    const g = state.game;
    const isDrawer = g.drawerId === state.youId && g.phase === 'drawing';
    const me = g.players.find((p) => p.id === state.youId);
    const alreadyGuessed = Boolean(me && me.guessed);
    $('hud-round').textContent = `Ronda ${g.roundNumber}/${g.totalRounds}`;
    $('hud-word').textContent = g.wordDisplay;
    $('dib-tools').classList.toggle('hidden', !isDrawer);

    const guessBar = $('dib-guess-bar');
    if (guessBar) {
      guessBar.classList.toggle('hidden', isDrawer || g.phase !== 'drawing');
      const inlineInp = $('dib-inline-guess-input');
      if (inlineInp) {
        inlineInp.disabled = alreadyGuessed;
        inlineInp.placeholder = alreadyGuessed ? '✅ ¡Ya adivinaste esta palabra!' : 'Escribe tu respuesta aquí para adivinar...';
      }
      const recentEl = $('dib-recent-guesses');
      if (recentEl) {
        const last3 = (state.room.chat || []).slice(-3);
        recentEl.innerHTML = last3.map((m) =>
          `<span class="dib-guess-pill"><strong style="color:${m.color || '#f472b6'}">${escapeHtml(m.sender)}:</strong> ${escapeHtml(m.text)}</span>`
        ).join('');
      }
    }

    $('chat-input').placeholder = isDrawer ? 'Estás dibujando...' : 'Escribe tu respuesta aquí...';
    $('chat-input').disabled = isDrawer;

    $('dib-players-strip').innerHTML = g.players.map((p) => {
      const cls = p.id === g.drawerId ? 'drawing' : (p.guessed ? 'guessed' : '');
      const ico = p.id === g.drawerId ? '✏️ ' : (p.guessed ? '✅ ' : '');
      return `<span class="dib-pchip ${cls}">${ico}${escapeHtml(p.name)}: ${p.score}</span>`;
    }).join('');

    redrawAllStrokes(g.strokes);

    $('game-log').innerHTML = g.logs.map((l) => `<li>${escapeHtml(l.text)}</li>`).join('');
    $('game-log').scrollTop = $('game-log').scrollHeight;
    renderChatList($('game-chat'), state.room.chat);

    if (g.phase === 'finished' && !victoryShown) {
      victoryShown = true;
      const sorted = [...g.players].sort((a, b) => b.score - a.score);
      $('victory-title').textContent = sorted[0] && sorted[0].id === state.youId ? '¡Ganaste!' : '¡Fin del juego!';
      $('victory-text').textContent = sorted.map((p, i) => `${i + 1}. ${p.name} (${p.score} pts)`).join(' · ');
      $('victory-dialog').showModal();
    }
  }

  (function init() {
    const params = new URLSearchParams(location.search);
    const urlRoom = (params.get('room') || '').toUpperCase();
    const savedRoom = sessionStorage.getItem('dib_room');
    const savedToken = sessionStorage.getItem('dib_token');
    if (urlRoom) $('room-code-input').value = urlRoom;
    if (savedRoom && savedToken && (!urlRoom || urlRoom === savedRoom)) {
      connectWS(() => send({ type: 'join_room', code: savedRoom, token: savedToken }));
    } else {
      connectWS();
    }
  })();
})();
