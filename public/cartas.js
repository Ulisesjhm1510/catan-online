(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const SYMBOLS = { skip: '⊘', reverse: '⇄', draw2: '+2', wild: '★', draw4: '+4' };
  const COLOR_ES = { red: 'Rojo', blue: 'Azul', green: 'Verde', yellow: 'Amarillo' };

  let ws = null;
  let state = { room: null, youId: null, game: null };
  let pendingWildCardId = null;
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
    const savedRoom = sessionStorage.getItem('uc_room');
    const savedToken = sessionStorage.getItem('uc_token');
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
    const socket = new WebSocket(`${proto}//${location.host}/ws-cartas`);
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
        sessionStorage.setItem('uc_room', msg.code);
        sessionStorage.setItem('uc_token', msg.token);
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
      const savedRoom = sessionStorage.getItem('uc_room');
      const savedToken = sessionStorage.getItem('uc_token');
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
  const savedName = localStorage.getItem('uc_name');
  if (savedName) $('player-name').value = savedName;

  $('btn-create-room').addEventListener('click', () => {
    const name = $('player-name').value.trim() || 'Jugador 1';
    localStorage.setItem('uc_name', name);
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
    localStorage.setItem('uc_name', name);
    connectWS(() => send({ type: 'join_room', code, name }));
  });

  $('btn-add-bot').addEventListener('click', () => send({ type: 'add_bot' }));
  $('btn-start-game').addEventListener('click', () => { victoryShown = false; send({ type: 'start_game' }); });
  $('btn-restart').addEventListener('click', () => { victoryShown = false; $('victory-dialog').close(); send({ type: 'restart_game' }); });

  function copyLink() {
    if (!state.room) return;
    const url = `${location.origin}/cartas?room=${state.room.code}`;
    navigator.clipboard.writeText(url).then(
      () => showToast(`Enlace copiado: sala ${state.room.code}`),
      () => showToast(`Código: ${state.room.code}`)
    );
  }
  $('btn-copy-link').addEventListener('click', copyLink);
  $('btn-copy-game-link').addEventListener('click', copyLink);

  function leaveRoom() {
    send({ type: 'leave_room' });
    sessionStorage.removeItem('uc_room');
    sessionStorage.removeItem('uc_token');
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

  function flyCard(fromEl, toEl, colorClass, innerHtml) {
    if (!fromEl || !toEl) return;
    const r1 = fromEl.getBoundingClientRect();
    const r2 = toEl.getBoundingClientRect();
    const clone = document.createElement('div');
    clone.className = `play-card ${colorClass} uc-flying-card`;
    clone.innerHTML = innerHtml;
    clone.style.left = `${r1.left}px`;
    clone.style.top = `${r1.top}px`;
    clone.style.width = `${r1.width}px`;
    clone.style.height = `${r1.height}px`;
    document.body.appendChild(clone);
    const dx = (r2.left + r2.width / 2) - (r1.left + r1.width / 2);
    const dy = (r2.top + r2.height / 2) - (r1.top + r1.height / 2);
    requestAnimationFrame(() => {
      clone.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(0.95) rotate(${dx > 0 ? 8 : -8}deg)`;
      clone.style.opacity = '0.9';
    });
    setTimeout(() => { if (clone.parentNode) clone.remove(); }, 360);
  }

  let selectedMode = 'classic';
  document.querySelectorAll('[data-uc-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedMode = btn.dataset.ucMode;
      document.querySelectorAll('[data-uc-mode]').forEach((b) => b.classList.toggle('active', b === btn));
      send({ type: 'set_mode', mode: selectedMode });
    });
  });

  // Actions
  const triggerDraw = () => {
    flyCard($('btn-draw-pile'), $('player-hand'), 'card-back', '<span class="card-oval">🃏</span>');
    send({ type: 'draw_card' });
  };
  $('btn-draw-pile').addEventListener('click', triggerDraw);
  $('btn-draw-btn').addEventListener('click', triggerDraw);
  $('btn-pass-btn').addEventListener('click', () => send({ type: 'pass_after_draw' }));
  $('btn-call-last').addEventListener('click', () => send({ type: 'call_last' }));

  document.querySelectorAll('.uc-color-choice').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (pendingWildCardId) {
        send({ type: 'play_card', cardId: pendingWildCardId, chosenColor: btn.dataset.color });
        pendingWildCardId = null;
      }
      $('color-dialog').close();
    });
  });

  function cardHTML(card) {
    const sym = SYMBOLS[card.value] || card.value;
    return `
      <span class="card-corner-tl">${sym}</span>
      <span class="card-oval">${sym}</span>
      <span class="card-corner-br">${sym}</span>
    `;
  }

  function canPlay(card, g) {
    if (!card || !g) return false;
    if (g.pendingDraw > 0) {
      if (g.topCard && g.topCard.value === 'draw4') return card.value === 'draw4';
      return card.value === 'draw2' || card.value === 'draw4';
    }
    if (g.drawnCardId && g.drawnCardId !== card.id) return false;
    if (card.color === 'wild') return true;
    return card.color === g.currentColor || card.value === g.topCard.value;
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
      li.className = 'uc-seat';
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
    for (let i = state.room.players.length; i < 6; i++) {
      const li = document.createElement('li');
      li.className = 'uc-seat empty';
      li.textContent = `Asiento ${i + 1} · Esperando...`;
      list.appendChild(li);
    }

    $('host-controls').classList.toggle('hidden', !amHost);
    $('guest-wait-msg').classList.toggle('hidden', amHost);
    $('btn-add-bot').disabled = state.room.players.length >= 6;
    $('btn-start-game').disabled = state.room.players.length < 2;

    const chatEl = $('lobby-chat-list');
    chatEl.innerHTML = (state.room.chat || []).map((m) => `<li class="uc-chat-item"><strong style="color:${m.color}">${escapeHtml(m.sender)}:</strong> ${escapeHtml(m.text)}</li>`).join('');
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
    $('hud-dir').textContent = g.direction === 1 ? '↻' : '↺';
    $('hud-deck').textContent = g.deckCount;

    // Opponents
    const oppRow = $('opponents-row');
    oppRow.innerHTML = '';
    for (const p of g.players) {
      if (p.id === state.youId) continue;
      const box = document.createElement('div');
      box.className = `uc-opp-card ${p.id === g.currentPlayerId && g.phase === 'playing' ? 'active' : ''}`;
      box.innerHTML = `
        <span class="uc-opp-name"><span class="dot" style="background:${p.color}"></span>${escapeHtml(p.name)}</span>
        <span class="uc-opp-count">${p.cardCount} ${p.cardCount === 1 ? 'carta' : 'cartas'}</span>
      `;
      if (p.cardCount === 1) {
        if (p.saidLast) {
          const badge = document.createElement('span');
          badge.className = 'uc-opp-last';
          badge.textContent = '¡ÚLTIMA!';
          box.appendChild(badge);
        } else {
          const catchBtn = document.createElement('button');
          catchBtn.type = 'button';
          catchBtn.className = 'btn-catch';
          catchBtn.textContent = '¡Atrapado! +2';
          catchBtn.addEventListener('click', () => send({ type: 'catch_last', targetId: p.id }));
          box.appendChild(catchBtn);
        }
      }
      oppRow.appendChild(box);
    }

    // Center discard card with landing animation when changed
    const slot = $('discard-card-slot');
    const topKey = `${g.topCard.id}:${g.currentColor}`;
    const landed = topKey !== renderGame._lastTopKey;
    renderGame._lastTopKey = topKey;
    slot.innerHTML = `<div class="play-card card-${g.topCard.color}${landed ? ' uc-card-land' : ''}">${cardHTML(g.topCard)}</div>`;
    const cp = $('active-color-pill');
    cp.className = `uc-color-pill col-${g.currentColor}`;
    cp.textContent = COLOR_ES[g.currentColor] || g.currentColor;

    // Phase prompt & buttons
    $('btn-draw-pile').disabled = !(isMyTurn && !g.drawnCardId);
    $('btn-draw-btn').disabled = !(isMyTurn && !g.drawnCardId);
    $('btn-draw-btn').textContent = g.pendingDraw > 0 ? `Robar +${g.pendingDraw}` : 'Robar';
    $('btn-pass-btn').classList.toggle('hidden', !(isMyTurn && g.drawnCardId));
    $('btn-call-last').disabled = !(me && me.cardCount <= 2 && !me.saidLast);

    if (g.phase === 'finished') {
      const w = g.players.find((p) => p.id === g.winnerId);
      $('phase-msg').textContent = `¡${w ? w.name : ''} ganó la partida!`;
    } else if (isMyTurn && g.pendingDraw > 0) {
      $('phase-msg').textContent = `🔥 ¡Castigo de +${g.pendingDraw}! Apila un +2/+4 o pulsa Robar +${g.pendingDraw}.`;
    } else if (isMyTurn && g.drawnCardId) {
      $('phase-msg').textContent = 'Robaste una carta jugable: tírala o pulsa Pasar.';
    } else if (isMyTurn) {
      $('phase-msg').textContent = 'Toca una carta iluminada para jugarla o roba del mazo.';
    } else {
      $('phase-msg').textContent = `Esperando jugada de ${cur ? cur.name : ''}...`;
    }

    // Player hand
    const handEl = $('player-hand');
    handEl.innerHTML = '';
    if (me && me.hand) {
      for (const card of me.hand) {
        const playable = isMyTurn && canPlay(card, g);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `play-card card-${card.color} ${playable ? 'is-playable' : 'is-dim'}`;
        btn.innerHTML = cardHTML(card);
        btn.addEventListener('click', () => {
          if (!playable) return;
          if (card.color === 'wild') {
            pendingWildCardId = card.id;
            $('color-dialog').showModal();
          } else {
            flyCard(btn, $('discard-card-slot'), `card-${card.color}`, cardHTML(card));
            send({ type: 'play_card', cardId: card.id });
          }
        });
        handEl.appendChild(btn);
      }
    }

    // Log & chat
    const logEl = $('game-log');
    logEl.innerHTML = g.logs.map((l) => `<li class="uc-chat-item">${escapeHtml(l.text)}</li>`).join('');
    logEl.scrollTop = logEl.scrollHeight;
    const chatEl = $('game-chat');
    chatEl.innerHTML = (state.room.chat || []).map((m) => `<li class="uc-chat-item"><strong style="color:${m.color}">${escapeHtml(m.sender)}:</strong> ${escapeHtml(m.text)}</li>`).join('');
    chatEl.scrollTop = chatEl.scrollHeight;

    // Victory modal
    if (g.phase === 'finished' && !victoryShown) {
      victoryShown = true;
      const sorted = [...g.players].sort((a, b) => a.cardCount - b.cardCount);
      $('victory-winner').textContent = `🏆 ¡Ganó ${sorted[0].name}!`;
      $('victory-list').innerHTML = sorted.map((p) => `<div class="uc-seat"><span><span class="dot" style="background:${p.color}"></span><strong>${escapeHtml(p.name)}</strong></span><span>${p.cardCount} cartas</span></div>`).join('');
      $('btn-restart').classList.toggle('hidden', state.room.hostId !== state.youId);
      $('victory-dialog').showModal();
    }
  }

  (function init() {
    const params = new URLSearchParams(location.search);
    const urlRoom = (params.get('room') || '').toUpperCase();
    const savedRoom = sessionStorage.getItem('uc_room');
    const savedToken = sessionStorage.getItem('uc_token');
    if (urlRoom) $('room-code-input').value = urlRoom;
    if (savedRoom && savedToken && (!urlRoom || urlRoom === savedRoom)) {
      connectWS(() => send({ type: 'join_room', code: savedRoom, token: savedToken }));
    } else {
      connectWS();
    }
  })();
})();
