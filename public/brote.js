(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const ORGAN_ICO = { heart: '❤️', brain: '🧠', lung: '🫁', bone: '🦴', wild: '🌈' };
  const COLOR_ES = { heart: 'Corazón', brain: 'Cerebro', lung: 'Pulmón', bone: 'Hueso', wild: 'Comodín' };
  const STATE_ES = { healthy: 'Sano', infected: '🦠 Infectado', vaccinated: '💊 Vacunado', immunized: '🛡️ Inmune' };

  let ws = null;
  let state = { room: null, youId: null, game: null };
  let selectedCard = null;
  let swapMyOrganId = null;
  let discardMode = false;
  let discardIds = new Set();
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
    const savedRoom = sessionStorage.getItem('br_room');
    const savedToken = sessionStorage.getItem('br_token');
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
    const socket = new WebSocket(`${proto}//${location.host}/ws-brote`);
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
        sessionStorage.setItem('br_room', msg.code);
        sessionStorage.setItem('br_token', msg.token);
        const url = new URL(location.href);
        url.searchParams.set('room', msg.code);
        history.replaceState(null, '', url.toString());
        $('lobby-error').classList.add('hidden');
        return;
      }
      if (msg.type === 'state') {
        const prevTurn = state.game ? state.game.turnNumber : null;
        const prevIsMine = Boolean(state.game && state.game.currentPlayerId === state.youId && state.game.phase === 'playing');
        const prevPhase = state.game ? state.game.phase : null;
        state.room = msg.room;
        state.youId = msg.youId;
        state.game = msg.game;
        if (prevTurn !== null && state.game && state.game.turnNumber !== prevTurn) {
          selectedCard = null;
          swapMyOrganId = null;
          discardMode = false;
          discardIds.clear();
        }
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
      const savedRoom = sessionStorage.getItem('br_room');
      const savedToken = sessionStorage.getItem('br_token');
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
  const savedName = localStorage.getItem('br_name');
  if (savedName) $('player-name').value = savedName;

  $('btn-create-room').addEventListener('click', () => {
    const name = $('player-name').value.trim() || 'Jugador 1';
    localStorage.setItem('br_name', name);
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
    localStorage.setItem('br_name', name);
    connectWS(() => send({ type: 'join_room', code, name }));
  });

  $('btn-add-bot').addEventListener('click', () => send({ type: 'add_bot' }));
  $('btn-start-game').addEventListener('click', () => { victoryShown = false; send({ type: 'start_game' }); });
  $('btn-restart').addEventListener('click', () => { victoryShown = false; $('victory-dialog').close(); send({ type: 'restart_game' }); });

  function copyLink() {
    if (!state.room) return;
    const url = `${location.origin}/brote?room=${state.room.code}`;
    navigator.clipboard.writeText(url).then(
      () => showToast(`Enlace copiado: sala ${state.room.code}`),
      () => showToast(`Código: ${state.room.code}`)
    );
  }
  $('btn-copy-link').addEventListener('click', copyLink);
  $('btn-copy-game-link').addEventListener('click', copyLink);

  function leaveRoom() {
    send({ type: 'leave_room' });
    sessionStorage.removeItem('br_room');
    sessionStorage.removeItem('br_token');
    const url = new URL(location.href);
    url.searchParams.delete('room');
    history.replaceState(null, '', url.pathname + url.search);
    state = { room: null, youId: null, game: null };
    selectedCard = null; swapMyOrganId = null; discardMode = false; discardIds.clear(); victoryShown = false;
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

  // Mode controls
  $('btn-cancel-mode').addEventListener('click', () => {
    selectedCard = null;
    swapMyOrganId = null;
    discardMode = false;
    discardIds.clear();
    renderGame();
  });
  $('btn-discard-mode').addEventListener('click', () => {
    selectedCard = null;
    swapMyOrganId = null;
    discardMode = true;
    discardIds.clear();
    renderGame();
  });
  $('btn-confirm-discard').addEventListener('click', () => {
    if (discardIds.size === 0) return;
    send({ type: 'discard_cards', cardIds: [...discardIds] });
  });

  function colorsMatch(c1, c2) {
    return c1 === 'wild' || c2 === 'wild' || c1 === c2;
  }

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
      li.className = 'br-seat';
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
    $('btn-add-bot').disabled = state.room.players.length >= 6;
    $('btn-start-game').disabled = state.room.players.length < 2;

    const chatEl = $('lobby-chat-list');
    chatEl.innerHTML = (state.room.chat || []).map((m) => `<li class="br-chat-item"><strong style="color:${m.color}">${escapeHtml(m.sender)}:</strong> ${escapeHtml(m.text)}</li>`).join('');
    chatEl.scrollTop = chatEl.scrollHeight;
  }

  function renderGame() {
    const g = state.game;
    if (!g) return;
    const me = g.players.find((p) => p.id === state.youId);
    const cur = g.players.find((p) => p.id === g.currentPlayerId);
    const isMyTurn = g.currentPlayerId === state.youId && g.phase === 'playing';

    $('hud-code').textContent = state.room.code;
    $('hud-turn').textContent = isMyTurn ? '★ ¡Tu turno!' : `Turno: ${cur ? cur.name : ''}`;
    $('hud-deck').textContent = `Mazo: ${g.deckCount}`;

    if (g.phase === 'finished') {
      const w = g.players.find((p) => p.id === g.winnerId);
      $('phase-msg').textContent = `🏆 ¡${w ? w.name : ''} ganó Brote Lab!`;
    } else if (!isMyTurn) {
      $('phase-msg').textContent = `Esperando jugada de ${cur ? cur.name : ''}...`;
    } else if (discardMode) {
      $('phase-msg').textContent = `Modo descarte: toca 1 a 3 cartas y confirma.`;
    } else if (selectedCard) {
      if (selectedCard.type === 'medicine') $('phase-msg').textContent = 'Toca uno de TUS órganos para medicar/vacunar.';
      else if (selectedCard.type === 'virus') $('phase-msg').textContent = 'Toca un órgano de un RIVAL para infectarlo.';
      else if (selectedCard.action === 'steal') $('phase-msg').textContent = 'Toca un órgano no inmunizado de un RIVAL para robarlo.';
      else if (selectedCard.action === 'swap') {
        $('phase-msg').textContent = swapMyOrganId
          ? 'Paso 2/2: Toca un órgano del RIVAL para intercambiar.'
          : 'Paso 1/2: Toca uno de TUS órganos para intercambiar.';
      }
    } else {
      $('phase-msg').textContent = 'Toca una carta de tu mano para jugarla o pulsa Descartar.';
    }

    // Bodies grid
    const grid = $('players-bodies');
    grid.innerHTML = '';
    for (const p of g.players) {
      const isMe = p.id === state.youId;
      const box = document.createElement('section');
      box.className = `br-body-card ${p.id === g.currentPlayerId && g.phase === 'playing' ? 'active' : ''} ${isMe ? 'is-me' : ''}`;
      box.innerHTML = `
        <div class="br-body-head">
          <span><span class="dot" style="background:${p.color}"></span>${escapeHtml(p.name)}${isMe ? ' (Tú)' : ''}</span>
          <span class="br-healthy-badge">${p.healthyCount}/4 sanos</span>
        </div>
      `;
      const row = document.createElement('div');
      row.className = 'br-organs-row';
      if (p.organs.length === 0) {
        row.innerHTML = '<span class="br-empty-organs">Sin órganos aún</span>';
      } else {
        for (const o of p.organs) {
          const isValidTarget = Boolean(
            isMyTurn && selectedCard && (
              (selectedCard.type === 'medicine' && isMe && o.medicines < 2 && colorsMatch(selectedCard.color, o.color)) ||
              (selectedCard.type === 'virus' && !isMe && o.medicines < 2 && colorsMatch(selectedCard.color, o.color)) ||
              (selectedCard.action === 'steal' && !isMe && o.medicines < 2) ||
              (selectedCard.action === 'swap' && !swapMyOrganId && isMe) ||
              (selectedCard.action === 'swap' && swapMyOrganId && !isMe && o.medicines < 2)
            )
          );
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `br-organ-slot col-${o.color} state-${o.state} ${isValidTarget ? 'is-target' : ''}`;
          btn.innerHTML = `
            <span class="o-ico">${ORGAN_ICO[o.color] || '🫀'}</span>
            <span>${COLOR_ES[o.color] || o.color}</span>
            <span class="o-state">${STATE_ES[o.state] || o.state}</span>
          `;
          btn.addEventListener('click', () => {
            if (!isValidTarget || !selectedCard) return;
            if (selectedCard.type === 'medicine') {
              send({ type: 'play_card', cardId: selectedCard.id, payload: { targetOrganId: o.id } });
              selectedCard = null;
            } else if (selectedCard.type === 'virus') {
              send({ type: 'play_card', cardId: selectedCard.id, payload: { targetPlayerId: p.id, targetOrganId: o.id } });
              selectedCard = null;
            } else if (selectedCard.action === 'steal') {
              send({ type: 'play_card', cardId: selectedCard.id, payload: { targetPlayerId: p.id, targetOrganId: o.id } });
              selectedCard = null;
            } else if (selectedCard.action === 'swap') {
              if (!swapMyOrganId) {
                swapMyOrganId = o.id;
                renderGame();
              } else {
                send({ type: 'play_card', cardId: selectedCard.id, payload: { myOrganId: swapMyOrganId, targetPlayerId: p.id, targetOrganId: o.id } });
                selectedCard = null;
                swapMyOrganId = null;
              }
            }
          });
          row.appendChild(btn);
        }
      }
      box.appendChild(row);
      grid.appendChild(box);
    }

    // Controls
    $('btn-cancel-mode').classList.toggle('hidden', !selectedCard && !discardMode);
    $('btn-discard-mode').classList.toggle('hidden', discardMode);
    $('btn-discard-mode').disabled = !isMyTurn;
    $('btn-confirm-discard').classList.toggle('hidden', !discardMode);
    $('btn-confirm-discard').disabled = discardIds.size === 0;
    $('selection-hint').textContent = discardMode
      ? `Seleccionadas para descartar: ${discardIds.size}`
      : (selectedCard ? `Carta elegida: ${cardTitle(selectedCard)}` : 'Toca una carta para jugarla');

    // Hand
    const handEl = $('player-hand');
    handEl.innerHTML = '';
    if (me && me.hand) {
      for (const c of me.hand) {
        const isSelected = (selectedCard && selectedCard.id === c.id) || discardIds.has(c.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `br-hand-card col-${c.color} ${isSelected ? 'selected' : ''}`;
        btn.disabled = !isMyTurn;
        btn.innerHTML = `
          <span class="c-ico">${cardIcon(c)}</span>
          <span>${cardTitle(c)}</span>
          <span class="c-type">${cardTypeLabel(c)}</span>
        `;
        btn.addEventListener('click', () => {
          if (!isMyTurn) return;
          if (discardMode) {
            if (discardIds.has(c.id)) discardIds.delete(c.id);
            else discardIds.add(c.id);
            renderGame();
            return;
          }
          if (c.type === 'organ' || (c.type === 'treatment' && c.action === 'cure_all')) {
            send({ type: 'play_card', cardId: c.id });
            selectedCard = null;
            return;
          }
          selectedCard = selectedCard && selectedCard.id === c.id ? null : c;
          swapMyOrganId = null;
          renderGame();
        });
        handEl.appendChild(btn);
      }
    }

    // Log & chat
    const logEl = $('game-log');
    logEl.innerHTML = g.logs.map((l) => `<li class="br-chat-item">${escapeHtml(l.text)}</li>`).join('');
    logEl.scrollTop = logEl.scrollHeight;
    const chatEl = $('game-chat');
    chatEl.innerHTML = (state.room.chat || []).map((m) => `<li class="br-chat-item"><strong style="color:${m.color}">${escapeHtml(m.sender)}:</strong> ${escapeHtml(m.text)}</li>`).join('');
    chatEl.scrollTop = chatEl.scrollHeight;

    // Victory modal
    if (g.phase === 'finished' && !victoryShown) {
      victoryShown = true;
      const sorted = [...g.players].sort((a, b) => b.healthyCount - a.healthyCount);
      $('victory-winner').textContent = `🏆 ¡Ganó ${sorted[0].name}!`;
      $('victory-list').innerHTML = sorted.map((p) => `<div class="br-seat"><span><span class="dot" style="background:${p.color}"></span><strong>${escapeHtml(p.name)}</strong></span><span>${p.healthyCount}/4 sanos</span></div>`).join('');
      $('btn-restart').classList.toggle('hidden', state.room.hostId !== state.youId);
      $('victory-dialog').showModal();
    }
  }

  function cardIcon(c) {
    if (c.type === 'organ') return ORGAN_ICO[c.color] || '🫀';
    if (c.type === 'medicine') return '💊';
    if (c.type === 'virus') return '🦠';
    if (c.action === 'steal') return '🧤';
    if (c.action === 'swap') return '🔁';
    return '🧪';
  }

  function cardTitle(c) {
    if (c.type === 'treatment') return c.label || 'Tratamiento';
    return COLOR_ES[c.color] || c.color;
  }

  function cardTypeLabel(c) {
    if (c.type === 'organ') return 'Órgano';
    if (c.type === 'medicine') return 'Vacuna';
    if (c.type === 'virus') return 'Virus';
    return 'Tratamiento';
  }

  (function init() {
    const params = new URLSearchParams(location.search);
    const urlRoom = (params.get('room') || '').toUpperCase();
    const savedRoom = sessionStorage.getItem('br_room');
    const savedToken = sessionStorage.getItem('br_token');
    if (urlRoom) $('room-code-input').value = urlRoom;
    if (savedRoom && savedToken && (!urlRoom || urlRoom === savedRoom)) {
      connectWS(() => send({ type: 'join_room', code: savedRoom, token: savedToken }));
    } else {
      connectWS();
    }
  })();
})();
