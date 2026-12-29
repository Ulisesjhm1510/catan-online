(() => {
  'use strict';

  const STORAGE_KEY = 'bingo_session_v1';
  const NAME_KEY = 'bingo_name';
  const LETTER_COLORS = { B: '#3b82f6', I: '#ef4444', N: '#a855f7', G: '#10b981', O: '#f59e0b' };

  const $ = (id) => document.getElementById(id);

  let ws = null;
  let state = null;
  let youId = null;
  let roomCode = null;
  let reconnectTimer = null;
  let lastBallNum = null;
  let victoryShownFor = null;
  let rewardClaimedFor = null;

  function ballLetter(n) {
    if (n <= 15) return 'B';
    if (n <= 30) return 'I';
    if (n <= 45) return 'N';
    if (n <= 60) return 'G';
    return 'O';
  }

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
    try { return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null'); } catch { return null; }
  }

  function clearSession() {
    try { sessionStorage.removeItem(STORAGE_KEY); } catch {}
  }

  function send(payload) {
    if (ws && ws.readyState === 1) ws.send(JSON.stringify(payload));
  }

  function connect(onOpen) {
    if (ws && (ws.readyState === 0 || ws.readyState === 1)) {
      if (ws.readyState === 1 && onOpen) onOpen();
      return;
    }
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    ws = new WebSocket(`${proto}//${location.host}/ws-bingo`);
    ws.onopen = () => { if (onOpen) onOpen(); };
    ws.onmessage = (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.type === 'joined') {
        roomCode = msg.code;
        youId = msg.playerId;
        const name = ($('player-name')?.value || '').trim();
        saveSession(msg.code, msg.token, name);
        history.replaceState(null, '', `/bingo?room=${encodeURIComponent(msg.code)}`);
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
        lastBallNum = null;
        victoryShownFor = null;
        history.replaceState(null, '', '/bingo');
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

  function renderChatList(listEl, items) {
    if (!listEl) return;
    listEl.innerHTML = '';
    for (const m of items) {
      const li = document.createElement('li');
      const strong = document.createElement('strong');
      strong.style.color = m.color || '#d8b4fe';
      strong.textContent = `${m.sender}: `;
      li.appendChild(strong);
      li.appendChild(document.createTextNode(m.text));
      listEl.appendChild(li);
    }
    listEl.scrollTop = listEl.scrollHeight;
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

    document.querySelectorAll('#mode-group .dg-level-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === (room.mode || 'linea'));
      btn.disabled = !isHost;
    });
    document.querySelectorAll('#speed-group .dg-level-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.speed === (room.speed || 'normal'));
      btn.disabled = !isHost;
    });
    document.querySelectorAll('#bot-level-group .dg-level-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.level === (room.botLevel || 'medium'));
      btn.disabled = !isHost;
    });

    $('btn-add-bot').disabled = !isHost || room.players.length >= 6;
    $('btn-start-game').disabled = !isHost;

    renderChatList($('lobby-chat-list'), room.chat || []);
  }

  function renderBoard75(calledSet) {
    const grid = $('board75-grid');
    if (!grid) return;
    if (grid.childElementCount === 0) {
      for (let n = 1; n <= 75; n++) {
        const d = document.createElement('div');
        d.className = 'b75-cell';
        d.dataset.num = String(n);
        d.textContent = String(n);
        grid.appendChild(d);
      }
    }
    for (const cell of grid.children) {
      const n = Number(cell.dataset.num);
      cell.classList.toggle('called', calledSet.has(n));
    }
  }

  function renderGame(room, game) {
    $('lobby-view').classList.add('hidden');
    $('game-view').classList.remove('hidden');

    $('hud-code').textContent = room.code;
    $('hud-mode').textContent = game.modeLabel || 'Línea';

    const called = game.calledBalls || [];
    const calledSet = new Set(called);
    $('balls-count').textContent = `${called.length} / 75`;

    // Current ball
    const ballEl = $('current-ball');
    if (game.currentBall) {
      const { letter, num } = game.currentBall;
      $('ball-letter').textContent = letter;
      $('ball-num').textContent = String(num);
      ballEl.className = `bingo-ball ball-${letter}`;
      if (lastBallNum !== num) {
        lastBallNum = num;
        void ballEl.offsetWidth;
        ballEl.classList.add('pop');
        if (window.DGSfx) window.DGSfx.play();
      }
      $('caller-status').textContent = game.phase === 'finished'
        ? `🏆 Ganó ${game.winnerName || 'Nadie'}`
        : `Salió ${letter}-${num} · ¡Revisa tu cartón!`;
    } else {
      $('ball-letter').textContent = '🎱';
      $('ball-num').textContent = '--';
      ballEl.className = 'bingo-ball';
      $('caller-status').textContent = 'Girando tómbola...';
    }

    // Recent balls (last 6 excluding current or including latest first)
    const recentEl = $('recent-balls');
    recentEl.innerHTML = '';
    const recent = called.slice(-7).reverse();
    for (const n of recent) {
      const l = ballLetter(n);
      const chip = document.createElement('span');
      chip.className = 'mini-ball';
      chip.style.setProperty('--bcol', LETTER_COLORS[l]);
      chip.textContent = `${l}-${n}`;
      recentEl.appendChild(chip);
    }

    // Players strip
    const strip = $('players-strip');
    strip.innerHTML = '';
    for (const p of game.players) {
      const pill = document.createElement('div');
      pill.className = `bingo-ppill${p.id === youId ? ' me' : ''}`;
      pill.innerHTML = `
        <span class="bingo-pdot" style="background:${p.color}"></span>
        <span class="bingo-pname"></span>
        <span class="bingo-pprog">${p.progress.current}/${p.progress.target}</span>
      `;
      pill.querySelector('.bingo-pname').textContent = p.name + (p.id === youId ? ' (Tú)' : '');
      strip.appendChild(pill);
    }

    // 5x5 Card
    const gridEl = $('bingo-grid');
    const card = game.myCard;
    const marked = game.myMarked;
    const winSet = new Set((game.winningCells || []).map(([r, c]) => `${r},${c}`));

    if (card && marked) {
      if (gridEl.childElementCount !== 25) {
        gridEl.innerHTML = '';
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 5; c++) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'bingo-cell';
            btn.dataset.r = String(r);
            btn.dataset.c = String(c);
            const sp = document.createElement('span');
            btn.appendChild(sp);
            btn.addEventListener('click', () => {
              if (r === 2 && c === 2) return;
              if (window.DGSfx) window.DGSfx.play();
              send({ type: 'toggle_mark', row: r, col: c });
            });
            gridEl.appendChild(btn);
          }
        }
      }

      let i = 0;
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
          const btn = gridEl.children[i++];
          const val = card[r][c];
          const isFree = r === 2 && c === 2;
          const isMarked = Boolean(marked[r][c]);
          const isCallable = !isFree && !isMarked && calledSet.has(val);
          const isWin = game.winnerId === youId && winSet.has(`${r},${c}`);

          btn.firstElementChild.textContent = isFree ? '★ FREE' : String(val);
          btn.classList.toggle('free', isFree);
          btn.classList.toggle('marked', isMarked && !isFree);
          btn.classList.toggle('callable', isCallable);
          btn.classList.toggle('win-cell', isWin);
        }
      }
    }

    // Auto-mark & Claim button
    const chkAuto = $('chk-auto-mark');
    if (chkAuto) chkAuto.checked = Boolean(game.myAutoMark);

    const claimBtn = $('btn-claim-bingo');
    claimBtn.disabled = game.phase !== 'playing';
    claimBtn.classList.toggle('ready', Boolean(game.myWinReady) && game.phase === 'playing');

    // Update 75-ball board
    renderBoard75(calledSet);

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
    if (game.phase === 'finished') {
      const key = `${room.code}_${game.winnerId || 'none'}_${called.length}`;
      if (victoryShownFor !== key) {
        victoryShownFor = key;
        const iWon = game.winnerId === youId;
        $('victory-title').textContent = iWon ? '🏆 ¡BINGO! ¡Ganaste!' : game.winnerName ? `🎱 ¡BINGO de ${game.winnerName}!` : '🎱 Fin de la tómbola';
        $('victory-text').textContent = iWon
          ? `Completaste ${game.winPattern} en ${called.length} balotas. ¡Monedas añadidas a tu cartera!`
          : game.winnerName
            ? `${game.winnerName} cantó Bingo (${game.winPattern}) en ${called.length} balotas.`
            : 'Se acabaron las 75 balotas sin ganador.';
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
      lastBallNum = null;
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
    lastBallNum = null;
    send({ type: 'restart_game' });
  });

  document.querySelectorAll('#mode-group .dg-level-btn').forEach((btn) => {
    btn.addEventListener('click', () => send({ type: 'set_options', mode: btn.dataset.mode }));
  });
  document.querySelectorAll('#speed-group .dg-level-btn').forEach((btn) => {
    btn.addEventListener('click', () => send({ type: 'set_options', speed: btn.dataset.speed }));
  });
  document.querySelectorAll('#bot-level-group .dg-level-btn').forEach((btn) => {
    btn.addEventListener('click', () => send({ type: 'set_options', botLevel: btn.dataset.level }));
  });

  $('chk-auto-mark').addEventListener('change', (e) => {
    send({ type: 'set_auto_mark', enabled: e.target.checked });
  });

  $('btn-claim-bingo').addEventListener('click', () => {
    send({ type: 'claim_bingo' });
  });

  $('btn-open-board75').addEventListener('click', () => {
    const dlg = $('board75-dialog');
    if (dlg && !dlg.open) dlg.showModal();
  });
  $('btn-close-board75').addEventListener('click', () => {
    const dlg = $('board75-dialog');
    if (dlg && dlg.open) dlg.close();
  });

  const copyInvite = () => {
    if (!roomCode) return;
    const url = `${location.origin}/bingo?room=${encodeURIComponent(roomCode)}`;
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

  // URL room / reconnect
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
