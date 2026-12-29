(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);

  let ws = null;
  let state = { room: null, youId: null, game: null };
  let toastTimer = null;
  let victoryShown = false;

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

  let reconnectTimer = null;
  let pingTimer = null;

  function scheduleReconnect() {
    if (reconnectTimer) return;
    const savedRoom = sessionStorage.getItem('fl_room');
    const savedToken = sessionStorage.getItem('fl_token');
    if (!savedRoom || !savedToken) return;
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connectWS(() => {
        send({ type: 'join_room', code: savedRoom, token: savedToken });
      });
    }, 1500);
  }

  function connectWS(onOpen) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      if (onOpen) onOpen();
      return;
    }
    if (ws && ws.readyState === WebSocket.CONNECTING) {
      if (onOpen) ws.addEventListener('open', onOpen, { once: true });
      return;
    }
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(`${proto}//${location.host}/ws-filtro`);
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
        sessionStorage.setItem('fl_room', msg.code);
        sessionStorage.setItem('fl_token', msg.token);
        const url = new URL(location.href);
        url.searchParams.set('room', msg.code);
        history.replaceState(null, '', url.toString());
        $('lobby-error').classList.add('hidden');
        return;
      }
      if (msg.type === 'state') {
        const prevPhase = state.game ? state.game.phase : null;
        const prevRound = state.game ? state.game.roundNumber : null;
        state.room = msg.room;
        state.youId = msg.youId;
        state.game = msg.game;
        if (state.game && state.game.phase === 'judging' && prevPhase !== 'judging' && state.game.czarId === state.youId) {
          if (window.DGSfx) window.DGSfx.turn();
          if (window.DGBanner) window.DGBanner('¡TE TOCA JUZGAR!');
        } else if (state.game && state.game.phase === 'submitting' && prevRound !== null && state.game.roundNumber !== prevRound && state.game.czarId !== state.youId) {
          if (window.DGSfx) window.DGSfx.turn();
          if (window.DGBanner) window.DGBanner(`RONDA ${state.game.roundNumber}`);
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
      const savedRoom = sessionStorage.getItem('fl_room');
      const savedToken = sessionStorage.getItem('fl_token');
      if (savedRoom && savedToken && (!ws || ws.readyState !== WebSocket.OPEN)) {
        connectWS(() => send({ type: 'join_room', code: savedRoom, token: savedToken }));
      }
    }
  });

  function send(payload) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    } else {
      scheduleReconnect();
    }
  }

  document.querySelectorAll('[data-close]').forEach((b) => {
    b.addEventListener('click', () => $(b.dataset.close).close());
  });

  // Lobby handlers
  const savedName = localStorage.getItem('fl_name');
  if (savedName) $('player-name').value = savedName;

  $('btn-create-room').addEventListener('click', () => {
    const name = $('player-name').value.trim() || 'Jugador 1';
    localStorage.setItem('fl_name', name);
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
    localStorage.setItem('fl_name', name);
    connectWS(() => send({ type: 'join_room', code, name }));
  });

  $('btn-add-bot').addEventListener('click', () => send({ type: 'add_bot' }));
  $('btn-start-game').addEventListener('click', () => { victoryShown = false; send({ type: 'start_game', targetPoints: 5 }); });
  $('btn-restart').addEventListener('click', () => { victoryShown = false; $('victory-dialog').close(); send({ type: 'restart_game', targetPoints: 5 }); });
  $('btn-next-round').addEventListener('click', () => send({ type: 'next_round' }));

  function copyLink() {
    if (!state.room) return;
    const url = `${location.origin}/filtro?room=${state.room.code}`;
    navigator.clipboard.writeText(url).then(
      () => showToast(`Enlace copiado: sala ${state.room.code}`),
      () => showToast(`Código: ${state.room.code}`)
    );
  }
  $('btn-copy-link').addEventListener('click', copyLink);
  $('btn-copy-game-link').addEventListener('click', copyLink);

  function leaveRoom() {
    send({ type: 'leave_room' });
    sessionStorage.removeItem('fl_room');
    sessionStorage.removeItem('fl_token');
    const url = new URL(location.href);
    url.searchParams.delete('room');
    history.replaceState(null, '', url.pathname + url.search);
    state = { room: null, youId: null, game: null };
    victoryShown = false;
    closeDrawer();
    document.querySelectorAll('dialog[open]').forEach((d) => d.close());
    $('game-view').classList.add('hidden');
    $('waiting-panel').classList.add('hidden');
    $('lobby-view').classList.remove('hidden');
    $('entry-panel').classList.remove('hidden');
  }
  $('btn-leave-lobby').addEventListener('click', leaveRoom);
  $('btn-leave-game').addEventListener('click', leaveRoom);
  $('btn-victory-leave').addEventListener('click', leaveRoom);

  // Drawer & chat
  const openDrawer = () => { $('right-drawer').classList.add('open'); $('drawer-backdrop').classList.remove('hidden'); };
  const closeDrawer = () => { $('right-drawer').classList.remove('open'); $('drawer-backdrop').classList.add('hidden'); };
  $('btn-toggle-drawer').addEventListener('click', openDrawer);
  $('btn-close-drawer').addEventListener('click', closeDrawer);
  $('drawer-backdrop').addEventListener('click', closeDrawer);
  $('tab-log').addEventListener('click', () => {
    $('tab-log').classList.add('active'); $('tab-chat').classList.remove('active');
    $('game-log').classList.remove('hidden'); $('panel-chat').classList.add('hidden');
  });
  $('tab-chat').addEventListener('click', () => {
    $('tab-chat').classList.add('active'); $('tab-log').classList.remove('active');
    $('panel-chat').classList.remove('hidden'); $('game-log').classList.add('hidden');
  });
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
    $('lobby-code').textContent = state.room.code;
    $('seat-count').textContent = state.room.players.length;
    const amHost = state.room.hostId === state.youId;

    const list = $('lobby-players');
    list.innerHTML = '';
    for (const p of state.room.players) {
      const li = document.createElement('li');
      li.className = 'fl-seat';
      li.innerHTML = `<span><span class="dot" style="background:${p.color}"></span><strong>${escapeHtml(p.name)}</strong>${p.isBot ? ' · Bot IA' : ''}${p.isHost ? ' · Anfitrión' : ''}</span>`;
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

    $('host-controls').classList.toggle('hidden', !amHost);
    $('guest-wait-msg').classList.toggle('hidden', amHost);
    $('btn-add-bot').disabled = state.room.players.length >= 8;
    $('btn-start-game').disabled = state.room.players.length < 3;

    const chatEl = $('lobby-chat-list');
    chatEl.innerHTML = (state.room.chat || []).map((m) => `<li class="fl-chat-item"><strong style="color:${m.color}">${escapeHtml(m.sender)}:</strong> ${escapeHtml(m.text)}</li>`).join('');
    chatEl.scrollTop = chatEl.scrollHeight;
  }

  function renderGame() {
    const g = state.game;
    if (!g) return;
    const me = g.players.find((p) => p.id === state.youId);
    const czar = g.players.find((p) => p.id === g.czarId);

    $('hud-code').textContent = state.room.code;
    $('hud-round').textContent = `Ronda ${g.roundNumber}`;
    $('hud-goal').textContent = `Meta: ${g.targetPoints}`;
    $('czar-label').textContent = `Juez: ${czar ? czar.name : '—'}`;
    $('prompt-text').textContent = g.currentPrompt;

    // Players strip
    const strip = $('players-strip');
    strip.innerHTML = g.players.map((p) => `
      <span class="fl-pchip ${p.isCzar ? 'is-czar' : ''} ${p.hasSubmitted ? 'is-done' : ''}">
        <span class="dot" style="background:${p.color};margin:0"></span>
        <span>${escapeHtml(p.name)}${p.isCzar ? ' ⚖️' : (p.hasSubmitted ? ' ✓' : '')}</span>
        <span class="pts">${p.score}</span>
      </span>
    `).join('');

    // Phase prompt & submissions grid
    const subGrid = $('submissions-grid');
    const endBox = $('round-end-actions');
    endBox.classList.add('hidden');

    if (g.phase === 'submitting') {
      subGrid.classList.add('hidden');
      if (g.isCzar) {
        $('phase-msg').textContent = `Eres el Juez. Esperando respuestas (${g.submittedCount}/${g.neededCount})...`;
      } else if (g.hasSubmitted) {
        $('phase-msg').textContent = `¡Carta enviada! Esperando a los demás (${g.submittedCount}/${g.neededCount})...`;
      } else {
        $('phase-msg').textContent = `Elige tu carta blanca más graciosa (${g.submittedCount}/${g.neededCount} listas).`;
      }
    } else if (g.phase === 'judging') {
      subGrid.classList.remove('hidden');
      $('phase-msg').textContent = g.isCzar
        ? '¡Toca la respuesta más graciosa para elegir al ganador!'
        : `El Juez (${czar ? czar.name : ''}) está leyendo y eligiendo...`;
      subGrid.innerHTML = '';
      for (const s of g.submissions) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'fl-white-card';
        btn.disabled = !g.isCzar;
        btn.textContent = s.text;
        if (g.isCzar) {
          btn.addEventListener('click', () => send({ type: 'pick_winner', cardId: s.cardId }));
        }
        subGrid.appendChild(btn);
      }
    } else if (g.phase === 'round_end' || g.phase === 'finished') {
      subGrid.classList.remove('hidden');
      const win = g.lastRoundWinner;
      $('phase-msg').textContent = win
        ? `🏆 Ganó la ronda ${win.playerName} (+1 pt)`
        : 'Ronda terminada';
      subGrid.innerHTML = '';
      for (const s of g.submissions) {
        const isWin = win && win.playerId === s.playerId;
        const card = document.createElement('div');
        card.className = `fl-white-card ${isWin ? 'is-winner' : ''}`;
        card.innerHTML = `<span>${escapeHtml(s.text)}</span><span class="fl-author">${isWin ? '🏆 ' : ''}${escapeHtml(s.playerName || '')}</span>`;
        subGrid.appendChild(card);
      }
      if (g.phase === 'round_end') endBox.classList.remove('hidden');
    }

    // Hand
    const handEl = $('player-hand');
    const canSubmit = g.phase === 'submitting' && !g.isCzar && !g.hasSubmitted;
    $('hand-label').textContent = g.isCzar
      ? 'Eres el Juez esta ronda (espera para votar)'
      : (g.hasSubmitted ? 'Ya enviaste tu carta esta ronda' : 'Tu mano — toca una carta para enviarla');
    handEl.innerHTML = '';
    if (me && me.hand) {
      for (const c of me.hand) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `fl-white-card ${canSubmit ? '' : 'is-dim'}`;
        btn.disabled = !canSubmit;
        btn.textContent = c.text;
        btn.addEventListener('click', () => {
          if (!canSubmit) return;
          send({ type: 'submit_card', cardId: c.id });
        });
        handEl.appendChild(btn);
      }
    }

    // Log & chat
    const logEl = $('game-log');
    logEl.innerHTML = g.logs.map((l) => `<li class="fl-chat-item">${escapeHtml(l.text)}</li>`).join('');
    logEl.scrollTop = logEl.scrollHeight;
    const chatEl = $('game-chat');
    chatEl.innerHTML = (state.room.chat || []).map((m) => `<li class="fl-chat-item"><strong style="color:${m.color}">${escapeHtml(m.sender)}:</strong> ${escapeHtml(m.text)}</li>`).join('');
    chatEl.scrollTop = chatEl.scrollHeight;

    // Victory modal
    if (g.phase === 'finished' && !victoryShown) {
      victoryShown = true;
      const sorted = [...g.players].sort((a, b) => b.score - a.score);
      $('victory-winner').textContent = `🏆 ¡Ganó ${sorted[0].name} con ${sorted[0].score} puntos!`;
      $('victory-list').innerHTML = sorted.map((p) => `<div class="fl-seat"><span><span class="dot" style="background:${p.color}"></span><strong>${escapeHtml(p.name)}</strong></span><strong>${p.score} pts</strong></div>`).join('');
      $('btn-restart').classList.toggle('hidden', state.room.hostId !== state.youId);
      $('victory-dialog').showModal();
    }
  }

  (function init() {
    const params = new URLSearchParams(location.search);
    const urlRoom = (params.get('room') || '').toUpperCase();
    const savedRoom = sessionStorage.getItem('fl_room');
    const savedToken = sessionStorage.getItem('fl_token');
    if (urlRoom) $('room-code-input').value = urlRoom;
    if (savedRoom && savedToken && (!urlRoom || urlRoom === savedRoom)) {
      connectWS(() => send({ type: 'join_room', code: savedRoom, token: savedToken }));
    } else {
      connectWS();
    }
  })();
})();
