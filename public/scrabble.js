(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const ALPHABET = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'.split('');
  const BONUS_LABELS = { TW: '3P', DW: '2P', TL: '3L', DL: '2L', CENTER: '★' };

  let ws = null;
  let state = { room: null, youId: null, game: null };
  let selectedTileId = null;
  let draftPlacements = []; // [{ row, col, tileId, letter, points, blank }]
  let pendingBlankPlacement = null;
  let exchangeSelection = new Set();
  let toastTimer = null;
  let victoryShown = false;

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 3000);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function getSavedRoom() {
    return sessionStorage.getItem('scr_room') || localStorage.getItem('scr_room') || '';
  }
  function getSavedToken() {
    return sessionStorage.getItem('scr_token') || localStorage.getItem('scr_token') || '';
  }
  function saveSeat(code, token) {
    if (code) {
      sessionStorage.setItem('scr_room', code);
      try { localStorage.setItem('scr_room', code); } catch (_e) {}
    }
    if (token) {
      sessionStorage.setItem('scr_token', token);
      try { localStorage.setItem('scr_token', token); } catch (_e) {}
    }
  }
  function clearSeat() {
    sessionStorage.removeItem('scr_room');
    sessionStorage.removeItem('scr_token');
    try {
      localStorage.removeItem('scr_room');
      localStorage.removeItem('scr_token');
    } catch (_e) {}
  }

  let reconnectTimer = null;
  let pingTimer = null;
  let manualClose = false;

  function scheduleReconnect() {
    if (manualClose || reconnectTimer) return;
    const savedRoom = getSavedRoom();
    const savedToken = getSavedToken();
    if (!savedRoom || !savedToken) return;
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connectWS(() => {
        send({ type: 'join_room', code: savedRoom, token: savedToken, name: localStorage.getItem('scr_name') || '' });
      });
    }, 1500);
  }

  function connectWS(onOpen) {
    manualClose = false;
    if (ws && ws.readyState === WebSocket.OPEN) {
      if (onOpen) onOpen();
      return;
    }
    if (ws && ws.readyState === WebSocket.CONNECTING) {
      if (onOpen) ws.addEventListener('open', onOpen, { once: true });
      return;
    }
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(`${proto}//${location.host}/ws-scrabble`);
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
        if (/No existe la sala/i.test(msg.message || '')) clearSeat();
        if (!state.room) {
          $('lobby-error').textContent = msg.message;
          $('lobby-error').classList.remove('hidden');
        } else {
          showToast(msg.message);
        }
        return;
      }
      if (msg.type === 'joined') {
        state.spectator = Boolean(msg.spectator);
        if (!msg.spectator && msg.token) {
          saveSeat(msg.code, msg.token);
        }
        const url = new URL(location.href);
        url.searchParams.set('room', msg.code);
        if (msg.spectator) url.searchParams.set('watch', '1');
        else url.searchParams.delete('watch');
        history.replaceState(null, '', url.toString());
        $('lobby-error').classList.add('hidden');
        return;
      }
      if (msg.type === 'state') {
        const prevTurn = state.game ? state.game.turnNumber : null;
        const prevIsMine = Boolean(!msg.spectator && state.game && state.game.currentPlayerId === state.youId && state.game.phase === 'playing');
        const prevPhase = state.game ? state.game.phase : null;
        state.room = msg.room;
        state.youId = msg.youId;
        state.spectator = Boolean(msg.spectator);
        state.game = msg.game;
        if (prevTurn !== null && state.game && state.game.turnNumber !== prevTurn) {
          draftPlacements = [];
          selectedTileId = null;
        }
        const nowIsMine = Boolean(!state.spectator && state.game && state.game.currentPlayerId === state.youId && state.game.phase === 'playing');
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
      const savedRoom = getSavedRoom();
      const savedToken = getSavedToken();
      if (savedRoom && savedToken && (!ws || ws.readyState !== WebSocket.OPEN)) {
        connectWS(() => send({ type: 'join_room', code: savedRoom, token: savedToken, name: localStorage.getItem('scr_name') || '' }));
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

  // Board color theme selector (classic | ocean | sunset)
  const themeSelect = $('scr-theme-select');
  function applyBoardTheme(theme) {
    const valid = ['classic', 'ocean', 'sunset'].includes(theme) ? theme : 'classic';
    const wrap = document.querySelector('.scr-board-wrap');
    if (wrap) wrap.setAttribute('data-board-theme', valid);
    if (themeSelect) themeSelect.value = valid;
    localStorage.setItem('scr_board_theme', valid);
  }
  applyBoardTheme(localStorage.getItem('scr_board_theme') || 'classic');
  if (themeSelect) {
    themeSelect.addEventListener('change', (e) => applyBoardTheme(e.target.value));
  }

  // Close dialog buttons
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => $(btn.dataset.close).close());
  });

  // Lobby events
  const savedName = localStorage.getItem('scr_name');
  if (savedName) $('player-name').value = savedName;

  $('btn-create-room').addEventListener('click', () => {
    const name = $('player-name').value.trim() || 'Jugador 1';
    localStorage.setItem('scr_name', name);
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
    localStorage.setItem('scr_name', name);
    const savedRoom = getSavedRoom();
    const token = savedRoom === code ? getSavedToken() : null;
    connectWS(() => send({ type: 'join_room', code, name, token, allowSpectate: true }));
  });

  $('btn-add-bot').addEventListener('click', () => send({ type: 'add_bot' }));
  $('btn-start-game').addEventListener('click', () => { victoryShown = false; send({ type: 'start_game' }); });
  $('btn-restart').addEventListener('click', () => { victoryShown = false; $('victory-dialog').close(); send({ type: 'restart_game' }); });

  function copyLink() {
    if (!state.room) return;
    const url = `${location.origin}/letras?room=${state.room.code}`;
    navigator.clipboard.writeText(url).then(
      () => showToast(`Enlace copiado: sala ${state.room.code}`),
      () => showToast(`Código: ${state.room.code}`)
    );
  }
  $('btn-copy-link').addEventListener('click', copyLink);
  $('btn-copy-game-link').addEventListener('click', copyLink);

  function leaveRoom() {
    send({ type: 'leave_room' });
    clearSeat();
    const url = new URL(location.href);
    url.searchParams.delete('room');
    url.searchParams.delete('watch');
    history.replaceState(null, '', url.pathname + url.search);
    state = { room: null, youId: null, game: null, spectator: false };
    draftPlacements = [];
    selectedTileId = null;
    victoryShown = false;
    document.querySelectorAll('dialog[open]').forEach((d) => d.close());
    $('game-view').classList.add('hidden');
    $('waiting-panel').classList.add('hidden');
    $('lobby-view').classList.remove('hidden');
    $('entry-panel').classList.remove('hidden');
  }
  $('btn-leave-lobby').addEventListener('click', leaveRoom);
  $('btn-leave-game').addEventListener('click', leaveRoom);
  $('btn-victory-leave').addEventListener('click', leaveRoom);

  // Chat & Tabs
  $('tab-log').addEventListener('click', () => {
    $('tab-log').classList.add('active'); $('tab-chat').classList.remove('active');
    $('panel-log').classList.remove('hidden'); $('panel-chat').classList.add('hidden');
  });
  $('tab-chat').addEventListener('click', () => {
    $('tab-chat').classList.add('active'); $('tab-log').classList.remove('active');
    $('panel-chat').classList.remove('hidden'); $('panel-log').classList.add('hidden');
  });
  $('btn-toggle-drawer').addEventListener('click', () => {
    $('right-drawer').classList.add('open'); $('drawer-backdrop').classList.remove('hidden');
  });
  const closeDrawer = () => { $('right-drawer').classList.remove('open'); $('drawer-backdrop').classList.add('hidden'); };
  $('btn-close-drawer').addEventListener('click', closeDrawer);
  $('drawer-backdrop').addEventListener('click', closeDrawer);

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

  // Rack actions
  $('btn-shuffle').addEventListener('click', () => {
    const me = state.game && state.game.players.find((p) => p.id === state.youId);
    if (!me || !me.rack) return;
    getOrderedRack(me);
    for (let i = rackOrder.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rackOrder[i], rackOrder[j]] = [rackOrder[j], rackOrder[i]];
    }
    renderRack(me);
  });

  $('btn-clear').addEventListener('click', () => {
    draftPlacements = [];
    selectedTileId = null;
    renderGame();
  });

  $('btn-pass').addEventListener('click', () => {
    draftPlacements = [];
    send({ type: 'pass_turn' });
  });

  $('btn-submit-word').addEventListener('click', () => {
    if (draftPlacements.length === 0) return;
    send({
      type: 'play_word',
      placements: draftPlacements.map((d) => ({ row: d.row, col: d.col, tileId: d.tileId, letter: d.letter }))
    });
  });

  // Blank letter picker
  const blankGrid = $('blank-letters');
  for (const ch of ALPHABET) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'blank-btn';
    b.textContent = ch;
    b.addEventListener('click', () => {
      if (pendingBlankPlacement) {
        draftPlacements.push({ ...pendingBlankPlacement, letter: ch });
        pendingBlankPlacement = null;
        selectedTileId = null;
      }
      $('blank-dialog').close();
      renderGame();
    });
    blankGrid.appendChild(b);
  }

  // Exchange dialog
  $('btn-exchange').addEventListener('click', () => {
    const g = state.game;
    const me = g && g.players.find((p) => p.id === state.youId);
    if (!me || !me.rack || g.bagCount < 7) {
      showToast('Quedan menos de 7 fichas en la bolsa.');
      return;
    }
    exchangeSelection.clear();
    renderExchangeDialog(me);
    $('exchange-dialog').showModal();
  });

  function renderExchangeDialog(me) {
    const wrap = $('exchange-rack');
    wrap.innerHTML = '';
    for (const t of me.rack) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `scr-rack-tile ${exchangeSelection.has(t.id) ? 'selected' : ''}`;
      btn.innerHTML = `${t.blank ? '★' : t.letter}<span class="pt">${t.points}</span>`;
      btn.addEventListener('click', () => {
        if (exchangeSelection.has(t.id)) exchangeSelection.delete(t.id);
        else exchangeSelection.add(t.id);
        renderExchangeDialog(me);
      });
      wrap.appendChild(btn);
    }
    $('btn-confirm-exchange').disabled = exchangeSelection.size === 0;
  }

  $('btn-confirm-exchange').addEventListener('click', () => {
    if (exchangeSelection.size === 0) return;
    draftPlacements = [];
    send({ type: 'exchange_tiles', tileIds: [...exchangeSelection] });
    $('exchange-dialog').close();
  });

  // Rendering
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
      li.className = 'scr-seat';
      li.innerHTML = `<div class="scr-seat-left"><span class="dot" style="background:${p.color.hex}"></span><strong>${escapeHtml(p.name)}</strong>${p.isBot ? ' · Bot IA' : ''}${p.isHost ? ' · Anfitrión' : ''}</div>`;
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
    for (let i = state.room.players.length; i < 4; i++) {
      const li = document.createElement('li');
      li.className = 'scr-seat empty';
      li.textContent = `Asiento ${i + 1} · Esperando...`;
      list.appendChild(li);
    }

    $('host-controls').classList.toggle('hidden', !amHost);
    $('guest-wait-msg').classList.toggle('hidden', amHost);
    $('btn-add-bot').disabled = state.room.players.length >= 4;
    $('btn-start-game').disabled = state.room.players.length < 2;

    const chatEl = $('lobby-chat-list');
    chatEl.innerHTML = (state.room.chat || []).map((m) => `<li class="scr-chat-item"><strong style="color:${m.color}">${escapeHtml(m.sender)}:</strong> ${escapeHtml(m.text)}</li>`).join('');
    chatEl.scrollTop = chatEl.scrollHeight;
  }

  function renderGame() {
    const g = state.game;
    if (!g) return;
    const me = g.players.find((p) => p.id === state.youId);
    const cur = g.players.find((p) => p.id === g.currentPlayerId);
    const isMyTurn = g.currentPlayerId === state.youId && g.phase === 'playing';

    $('hud-code').textContent = state.room.code;
    $('hud-turn').textContent = state.spectator
      ? `👁️ Viendo · Turno: ${cur ? cur.name : ''}`
      : isMyTurn ? '★ ¡Tu turno!' : `Turno: ${cur ? cur.name : ''}`;
    $('hud-bag').textContent = `Bolsa: ${g.bagCount}`;

    // Scoreboard + mobile strip
    const sb = $('scoreboard');
    const ms = $('mobile-players-strip');
    sb.innerHTML = '';
    ms.innerHTML = '';
    for (const p of g.players) {
      const active = p.id === g.currentPlayerId && g.phase === 'playing';
      const card = document.createElement('div');
      card.className = `scr-pcard ${active ? 'active' : ''}`;
      card.innerHTML = `
        <div class="scr-pcard-top">
          <span><span class="dot" style="display:inline-block;margin-right:6px;background:${p.color.hex}"></span>${escapeHtml(p.name)}${p.id === state.youId ? ' (Tú)' : ''}</span>
          <span class="scr-score">${p.score} pts</span>
        </div>
        <div class="scr-pcard-meta">${p.rackCount} fichas · ${p.wordsPlayed} palabras${p.bestWord ? ` · Mejor: ${p.bestWord.word} (${p.bestWord.score})` : ''}</div>
      `;
      sb.appendChild(card);

      const pill = document.createElement('div');
      pill.className = `scr-mpill ${active ? 'active' : ''}`;
      pill.innerHTML = `<span class="dot" style="background:${p.color.hex}"></span>${escapeHtml(p.name)} <strong style="color:#fde047">${p.score}</strong>`;
      ms.appendChild(pill);
    }

    // Board 15x15
    const boardEl = $('scrabble-board');
    boardEl.innerHTML = '';
    const lastCoords = new Set(((g.lastMove && g.lastMove.coords) || []).map((c) => `${c.row},${c.col}`));
    const draftMap = new Map(draftPlacements.map((d) => [`${d.row},${d.col}`, d]));

    for (let r = 0; r < g.boardSize; r++) {
      for (let c = 0; c < g.boardSize; c++) {
        const bonus = g.bonusGrid[r][c];
        const fixed = g.board[r][c];
        const draft = draftMap.get(`${r},${c}`);
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.dataset.row = String(r);
        cell.dataset.col = String(c);
        cell.className = `scr-cell ${bonus ? `bonus-${bonus}` : ''} ${fixed || draft ? 'occupied' : ''}`;
        if (!fixed && !draft && bonus) cell.textContent = BONUS_LABELS[bonus] || '';

        if (fixed) {
          const tile = document.createElement('div');
          tile.className = `scr-board-tile ${lastCoords.has(`${r},${c}`) ? 'is-last' : ''}`;
          tile.innerHTML = `${escapeHtml(fixed.letter)}<span class="pt">${fixed.points}</span>`;
          cell.appendChild(tile);
        } else if (draft) {
          const tile = document.createElement('div');
          tile.className = 'scr-board-tile is-draft';
          tile.innerHTML = `${escapeHtml(draft.letter)}<span class="pt">${draft.points}</span>`;
          tile.addEventListener('click', (e) => {
            e.stopPropagation();
            draftPlacements = draftPlacements.filter((d) => !(d.row === r && d.col === c));
            renderGame();
          });
          cell.appendChild(tile);
        } else {
          cell.addEventListener('click', () => {
            if (!isMyTurn) return showToast('Espera tu turno.');
            if (!selectedTileId) return showToast('Toca primero una ficha de tu atril.');
            const rackTile = me && me.rack && me.rack.find((t) => t.id === selectedTileId);
            if (!rackTile) return;
            if (rackTile.blank) {
              pendingBlankPlacement = { row: r, col: c, tileId: rackTile.id, points: 0, blank: true };
              $('blank-dialog').showModal();
              return;
            }
            draftPlacements.push({ row: r, col: c, tileId: rackTile.id, letter: rackTile.letter, points: rackTile.points, blank: false });
            selectedTileId = null;
            renderGame();
          });
        }
        boardEl.appendChild(cell);
      }
    }

    renderRack(me);

    $('btn-submit-word').disabled = !(isMyTurn && draftPlacements.length > 0);
    $('btn-clear').disabled = draftPlacements.length === 0;
    $('btn-pass').disabled = !isMyTurn;
    $('btn-exchange').disabled = !(isMyTurn && g.bagCount >= 7);

    const preview = $('rack-preview');
    if (draftPlacements.length > 0) {
      preview.textContent = `${draftPlacements.length} ficha(s) en el tablero — toca una ficha colocada para quitarla`;
    } else if (isMyTurn) {
      preview.textContent = '¡Tu turno! Toca una ficha y luego una casilla del tablero';
    } else {
      preview.textContent = `Esperando jugada de ${cur ? cur.name : '...'}`;
    }

    // Logs & chat
    const logEl = $('game-log');
    logEl.innerHTML = g.logs.map((l) => `<li class="scr-log-item ${l.type}">${escapeHtml(l.text)}</li>`).join('');
    logEl.scrollTop = logEl.scrollHeight;

    const chatEl = $('game-chat');
    chatEl.innerHTML = (state.room.chat || []).map((m) => `<li class="scr-chat-item"><strong style="color:${m.color}">${escapeHtml(m.sender)}:</strong> ${escapeHtml(m.text)}</li>`).join('');
    chatEl.scrollTop = chatEl.scrollHeight;

    // Victory modal
    if (g.phase === 'finished' && !victoryShown) {
      victoryShown = true;
      const sorted = [...g.players].sort((a, b) => b.score - a.score);
      $('victory-winner').textContent = `🏆 ¡Ganó ${sorted[0].name} con ${sorted[0].score} puntos!`;
      $('victory-scores').innerHTML = sorted.map((p) => `
        <div class="scr-pcard">
          <div class="scr-pcard-top">
            <span><span class="dot" style="display:inline-block;margin-right:6px;background:${p.color.hex}"></span>${escapeHtml(p.name)}</span>
            <span class="scr-score">${p.score} pts</span>
          </div>
          <div class="scr-pcard-meta">${p.wordsPlayed} palabras${p.bestWord ? ` · Mejor: ${p.bestWord.word} (${p.bestWord.score})` : ''}</div>
        </div>
      `).join('');
      $('btn-restart').classList.toggle('hidden', state.room.hostId !== state.youId);
      $('victory-dialog').showModal();
    }
  }

  let rackOrder = []; // Persists custom tile order across WebSocket state updates

  function getOrderedRack(me) {
    if (!me || !me.rack) return [];
    const byId = new Map(me.rack.map((t) => [t.id, t]));
    rackOrder = rackOrder.filter((id) => byId.has(id));
    for (const t of me.rack) {
      if (!rackOrder.includes(t.id)) rackOrder.push(t.id);
    }
    return rackOrder.map((id) => byId.get(id));
  }

  function renderRack(me) {
    const rackEl = $('player-rack');
    rackEl.innerHTML = '';
    const ordered = getOrderedRack(me);
    if (ordered.length === 0) return;

    const usedIds = new Set(draftPlacements.map((d) => d.tileId));
    for (const t of ordered) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isUsed = usedIds.has(t.id);
      btn.dataset.tileId = t.id;
      btn.className = `scr-rack-tile ${selectedTileId === t.id ? 'selected' : ''} ${isUsed ? 'placed' : ''}`;
      btn.disabled = isUsed;
      btn.innerHTML = `${t.blank ? '★' : t.letter}<span class="pt">${t.points}</span>`;

      let startX = 0;
      let startY = 0;
      let dragging = false;
      let activePointerId = null;

      btn.addEventListener('pointerdown', (e) => {
        if (isUsed || e.button > 0) return;
        activePointerId = e.pointerId;
        startX = e.clientX;
        startY = e.clientY;
        dragging = false;
        try { btn.setPointerCapture(e.pointerId); } catch (_err) { /* ignore */ }
      });

      btn.addEventListener('pointermove', (e) => {
        if (activePointerId !== e.pointerId) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (!dragging && Math.hypot(dx, dy) > 7) {
          dragging = true;
          btn.classList.add('is-dragging');
        }
        if (!dragging) return;
        btn.style.transform = `translate(${dx}px, ${dy - 6}px) scale(1.06)`;
        // Highlight closest tile slot
        const tiles = [...rackEl.querySelectorAll('.scr-rack-tile')];
        for (const other of tiles) other.classList.remove('is-drop-target');
        const target = tiles.find((other) => {
          if (other === btn) return false;
          const r = other.getBoundingClientRect();
          return e.clientX >= r.left - 4 && e.clientX <= r.right + 4;
        });
        if (target) target.classList.add('is-drop-target');
      });

      const finishPointer = (e, cancelled = false) => {
        if (activePointerId !== e.pointerId) return;
        activePointerId = null;
        try { btn.releasePointerCapture(e.pointerId); } catch (_err) { /* ignore */ }
        btn.classList.remove('is-dragging');
        btn.style.transform = '';

        const tiles = [...rackEl.querySelectorAll('.scr-rack-tile')];
        tiles.forEach((other) => other.classList.remove('is-drop-target'));

        if (dragging && !cancelled) {
          dragging = false;
          // Check if dropped onto an empty board cell
          const prevDisplay = btn.style.visibility;
          btn.style.visibility = 'hidden';
          const under = document.elementFromPoint(e.clientX, e.clientY);
          btn.style.visibility = prevDisplay;
          const dropCell = under && under.closest ? under.closest('.scr-cell') : null;
          if (dropCell && dropCell.dataset.row !== undefined && dropCell.dataset.col !== undefined) {
            const g = state.game;
            const isMyTurn = g && g.currentPlayerId === state.youId && g.phase === 'playing';
            const r = Number(dropCell.dataset.row);
            const c = Number(dropCell.dataset.col);
            const occupied = (g && g.board[r] && g.board[r][c]) || draftPlacements.some((d) => d.row === r && d.col === c);
            if (!isMyTurn) {
              showToast('Espera tu turno.');
              return;
            }
            if (!occupied) {
              if (t.blank) {
                pendingBlankPlacement = { row: r, col: c, tileId: t.id, points: 0, blank: true };
                $('blank-dialog').showModal();
              } else {
                draftPlacements.push({ row: r, col: c, tileId: t.id, letter: t.letter, points: t.points, blank: false });
                selectedTileId = null;
                renderGame();
              }
              return;
            }
          }

          // Otherwise reorder within the rack
          let targetIdx = rackOrder.length - 1;
          for (let i = 0; i < tiles.length; i++) {
            const rect = tiles[i].getBoundingClientRect();
            if (e.clientX < rect.left + rect.width / 2) {
              targetIdx = i;
              break;
            }
          }
          const fromIdx = rackOrder.indexOf(t.id);
          if (fromIdx !== -1 && fromIdx !== targetIdx) {
            rackOrder.splice(fromIdx, 1);
            rackOrder.splice(targetIdx, 0, t.id);
            renderRack(me);
            return;
          }
          return;
        }

        if (!cancelled) {
          selectedTileId = selectedTileId === t.id ? null : t.id;
          renderRack(me);
        }
      };

      btn.addEventListener('pointerup', (e) => finishPointer(e, false));
      btn.addEventListener('pointercancel', (e) => finishPointer(e, true));
      rackEl.appendChild(btn);
    }
  }

  // Auto-reconnect from URL / persistent storage / spectator mode
  (function init() {
    const params = new URLSearchParams(location.search);
    const urlRoom = (params.get('room') || '').toUpperCase();
    const watchMode = params.get('watch') === '1';
    const savedRoom = getSavedRoom();
    const savedToken = getSavedToken();
    const playerName = localStorage.getItem('scr_name') || localStorage.getItem('dg_player_name') || '';
    if (urlRoom) $('room-code-input').value = urlRoom;
    if (urlRoom && watchMode) {
      connectWS(() => send({ type: 'spectate_room', code: urlRoom, name: playerName || 'Espectador' }));
    } else if (savedRoom && savedToken && (!urlRoom || urlRoom === savedRoom)) {
      connectWS(() => send({ type: 'join_room', code: savedRoom, token: savedToken, name: playerName }));
    }
  })();
})();
