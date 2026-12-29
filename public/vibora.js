(() => {
  'use strict';

  const GRID = 20;
  const SPEEDS = { slow: 155, normal: 105, turbo: 68 };
  const SPEED_LABELS = { slow: 'LENTO', normal: 'NORMAL', turbo: 'TURBO' };

  const canvas = document.getElementById('vb-canvas');
  const ctx = canvas.getContext('2d');
  const bezel = document.getElementById('vb-bezel');
  const overlay = document.getElementById('vb-overlay');
  const ovIcon = document.getElementById('vb-ov-icon');
  const ovTitle = document.getElementById('vb-ov-title');
  const ovSub = document.getElementById('vb-ov-sub');
  const btnStart = document.getElementById('btn-start');
  const btnPause = document.getElementById('btn-pause');
  const btnPadPause = document.getElementById('btn-pad-pause');
  const btnRestart = document.getElementById('btn-restart');
  const btnTheme = document.getElementById('btn-theme');
  const scoreBadge = document.getElementById('vb-score-badge');
  const bestBadge = document.getElementById('vb-best-badge');
  const hudScore = document.getElementById('vb-hud-score');
  const hudSpeed = document.getElementById('vb-hud-speed');
  const hudBest = document.getElementById('vb-hud-best');

  let speedKey = 'normal';
  let wallMode = 'classic'; // 'classic' | 'wrap'
  let theme = localStorage.getItem('dg_vibora_theme') || 'lcd';
  let bestScore = parseInt(localStorage.getItem('dg_vibora_best') || '0', 10) || 0;

  let snake = [];
  let dir = { x: 1, y: 0 };
  let dirQueue = [];
  let food = { x: 14, y: 10 };
  let bonusFood = null;
  let bonusTimer = 0;
  let score = 0;
  let state = 'ready'; // 'ready' | 'playing' | 'paused' | 'over'
  let lastStep = 0;
  let animFrame = 0;
  let eatPulse = 0;

  function playSfx(kind) {
    if (!window.DGSfx) return;
    if (kind === 'pop' && window.DGSfx.play) window.DGSfx.play();
    else if (typeof window.DGSfx[kind] === 'function') window.DGSfx[kind]();
  }

  function applyTheme() {
    bezel.classList.toggle('neon', theme === 'neon');
    btnTheme.textContent = theme === 'neon' ? '⚡ Neón' : '📟 LCD';
    localStorage.setItem('dg_vibora_theme', theme);
  }

  function updateHud() {
    scoreBadge.textContent = `Puntos: ${score}`;
    bestBadge.textContent = `Récord: ${bestScore}`;
    hudScore.textContent = `SCORE ${String(score).padStart(3, '0')}`;
    hudBest.textContent = `HI ${String(bestScore).padStart(3, '0')}`;
    hudSpeed.textContent = `${SPEED_LABELS[speedKey]}${wallMode === 'wrap' ? ' ∞' : ''}`;
  }

  function spawnFood() {
    const occupied = new Set(snake.map((s) => `${s.x},${s.y}`));
    if (bonusFood) occupied.add(`${bonusFood.x},${bonusFood.y}`);
    const free = [];
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        if (!occupied.has(`${x},${y}`)) free.push({ x, y });
      }
    }
    if (!free.length) return null;
    return free[Math.floor(Math.random() * free.length)];
  }

  function resetGame(autoStart = false) {
    snake = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
      { x: 7, y: 10 },
    ];
    dir = { x: 1, y: 0 };
    dirQueue = [];
    score = 0;
    bonusFood = null;
    bonusTimer = 0;
    eatPulse = 0;
    food = spawnFood() || { x: 15, y: 10 };
    updateHud();

    if (autoStart) {
      state = 'playing';
      overlay.classList.add('hidden');
      btnPause.textContent = '⏸ Pausa';
      lastStep = performance.now();
    } else {
      state = 'ready';
      showOverlay('🐍', 'Víbora Retro', 'Come manzanas para crecer. ¡No choques contigo mismo!', '▶ Jugar');
    }
  }

  function showOverlay(icon, title, sub, btnLabel) {
    ovIcon.textContent = icon;
    ovTitle.textContent = title;
    ovSub.textContent = sub;
    btnStart.textContent = btnLabel;
    overlay.classList.remove('hidden');
  }

  function queueDir(nx, ny) {
    const ref = dirQueue.length ? dirQueue[dirQueue.length - 1] : dir;
    if (ref.x + nx === 0 && ref.y + ny === 0) return; // no 180-degree reversal
    if (ref.x === nx && ref.y === ny) return;
    if (dirQueue.length < 2) dirQueue.push({ x: nx, y: ny });
    if (state === 'ready') {
      state = 'playing';
      overlay.classList.add('hidden');
      lastStep = performance.now();
    }
  }

  function togglePause() {
    if (state === 'playing') {
      state = 'paused';
      btnPause.textContent = '▶ Seguir';
      showOverlay('⏸️', 'Pausa', 'Tómate un respiro y continúa cuando quieras.', '▶ Continuar');
    } else if (state === 'paused') {
      state = 'playing';
      btnPause.textContent = '⏸ Pausa';
      overlay.classList.add('hidden');
      lastStep = performance.now();
    } else if (state === 'ready' || state === 'over') {
      resetGame(true);
    }
  }

  function step() {
    if (dirQueue.length) dir = dirQueue.shift();

    let nx = snake[0].x + dir.x;
    let ny = snake[0].y + dir.y;

    if (wallMode === 'wrap') {
      nx = (nx + GRID) % GRID;
      ny = (ny + GRID) % GRID;
    } else if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID) {
      return gameOver();
    }

    const willEatNormal = food && nx === food.x && ny === food.y;
    const willEatBonus = bonusFood && nx === bonusFood.x && ny === bonusFood.y;
    const bodyToCheck = (willEatNormal || willEatBonus) ? snake : snake.slice(0, -1);
    if (bodyToCheck.some((s) => s.x === nx && s.y === ny)) {
      return gameOver();
    }

    snake.unshift({ x: nx, y: ny });

    if (willEatNormal) {
      score += 10;
      eatPulse = 1;
      playSfx('pop');
      food = spawnFood();
      if (!food) {
        return gameWin();
      }
      if (score > 0 && score % 50 === 0 && !bonusFood) {
        bonusFood = spawnFood();
        bonusTimer = 38;
      }
    } else if (willEatBonus) {
      score += 30;
      eatPulse = 1.4;
      playSfx('win');
      bonusFood = null;
      bonusTimer = 0;
    } else {
      snake.pop();
    }

    if (bonusFood) {
      bonusTimer -= 1;
      if (bonusTimer <= 0) bonusFood = null;
    }

    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem('dg_vibora_best', String(bestScore));
    }
    updateHud();
  }

  const NAME_KEYS = [
    'dg_player_name', 'catan_name', 'scrabble_name', 'gf_name',
    'cuatro_name', 'ajedrez_name', 'go_name', 'dibuja_name',
    'flota_name', 'cartas_name', 'filtro_name', 'brote_name'
  ];

  function getSavedName() {
    for (const k of NAME_KEYS) {
      const v = (localStorage.getItem(k) || '').trim();
      if (v) return v.slice(0, 22);
    }
    return '';
  }

  function getPlayerName() {
    const inp = document.getElementById('vb-player-name');
    const raw = (inp ? inp.value : '').trim() || getSavedName();
    return raw.trim().slice(0, 22);
  }

  function submitWeeklyScore(pts) {
    const name = getPlayerName();
    if (!name || pts <= 0) return Promise.resolve({ ok: false, missingName: !name });
    localStorage.setItem('dg_player_name', name);
    return fetch('/api/leaderboard/score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ game: 'vibora', name, score: pts }),
    })
      .then((r) => (r.ok ? r.json() : { ok: false }))
      .catch(() => ({ ok: false }));
  }

  const nameInputEl = document.getElementById('vb-player-name');
  if (nameInputEl) {
    const initialName = getSavedName();
    if (initialName) {
      nameInputEl.value = initialName;
      localStorage.setItem('dg_player_name', initialName);
    }
    nameInputEl.addEventListener('change', () => {
      const v = nameInputEl.value.trim().slice(0, 22);
      if (v) localStorage.setItem('dg_player_name', v);
    });
  }

  function finishWithScore(icon, title, baseMsg, btnLabel) {
    state = 'over';
    showOverlay(icon, title, baseMsg, btnLabel);
    if (score <= 0) return;
    if (!getPlayerName()) {
      ovSub.textContent = `${baseMsg} · Escribe tu nombre arriba para guardar tu récord.`;
      return;
    }
    submitWeeklyScore(score).then((res) => {
      if (state !== 'over') return;
      if (res && res.ok) {
        ovSub.textContent = `${baseMsg} · ✅ Guardado en el ranking semanal`;
      } else {
        ovSub.textContent = `${baseMsg} · ⚠️ No se pudo guardar en el servidor`;
      }
    });
  }

  function gameOver() {
    playSfx('error');
    finishWithScore('💥', '¡Fin de la partida!', `Puntuación: ${score} · Récord: ${bestScore}`, '↻ Jugar de nuevo');
  }

  function gameWin() {
    playSfx('win');
    finishWithScore('🏆', '¡Tablero completo!', `¡Leyenda! Conseguiste ${score} puntos.`, '↻ Jugar de nuevo');
  }

  function draw(now) {
    const cell = canvas.width / GRID;
    const isNeon = theme === 'neon';

    // Background
    ctx.fillStyle = isNeon ? '#050b18' : '#9bbc0f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle grid
    ctx.strokeStyle = isNeon ? 'rgba(56, 189, 248, 0.08)' : 'rgba(15, 56, 15, 0.1)';
    ctx.lineWidth = 1;
    for (let i = 1; i < GRID; i++) {
      const p = Math.round(i * cell) + 0.5;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(canvas.width, p);
      ctx.stroke();
    }

    const pulse = 0.5 + 0.5 * Math.sin(now / 180);

    // Food
    if (food) {
      const fx = food.x * cell;
      const fy = food.y * cell;
      const pad = 3 - pulse * 1.1;
      if (isNeon) {
        ctx.save();
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.arc(fx + cell / 2, fy + cell / 2, cell / 2 - pad, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = '#0f380f';
        const s = cell / 3;
        ctx.fillRect(fx + s, fy + 2, s, s - 1);
        ctx.fillRect(fx + s, fy + cell - s - 1, s, s - 1);
        ctx.fillRect(fx + 2, fy + s, s - 1, s);
        ctx.fillRect(fx + cell - s - 1, fy + s, s - 1, s);
      }
    }

    // Bonus food
    if (bonusFood) {
      const bx = bonusFood.x * cell;
      const by = bonusFood.y * cell;
      ctx.save();
      ctx.fillStyle = isNeon ? '#facc15' : '#0f380f';
      if (isNeon) {
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 14;
      }
      const r = cell * (0.36 + 0.08 * pulse);
      ctx.beginPath();
      ctx.arc(bx + cell / 2, by + cell / 2, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Snake
    if (eatPulse > 0) eatPulse = Math.max(0, eatPulse - 0.06);
    for (let i = snake.length - 1; i >= 0; i--) {
      const seg = snake[i];
      const sx = seg.x * cell;
      const sy = seg.y * cell;
      const isHead = i === 0;
      const pad = isHead ? 1.2 : 2.2;
      const grow = isHead ? eatPulse * 1.4 : 0;

      if (isNeon) {
        ctx.save();
        ctx.fillStyle = isHead ? '#4ade80' : (i % 2 === 0 ? '#22c55e' : '#16a34a');
        if (isHead) {
          ctx.shadowColor = '#22c55e';
          ctx.shadowBlur = 12;
        }
        roundRect(ctx, sx + pad - grow, sy + pad - grow, cell - (pad - grow) * 2, cell - (pad - grow) * 2, isHead ? 6 : 4);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = isHead ? '#0f380f' : '#306230';
        ctx.fillRect(sx + pad - grow, sy + pad - grow, cell - (pad - grow) * 2, cell - (pad - grow) * 2);
        if (!isHead) {
          ctx.fillStyle = '#0f380f';
          ctx.fillRect(sx + 5, sy + 5, cell - 10, cell - 10);
        }
      }

      // Eyes on head
      if (isHead) {
        ctx.fillStyle = isNeon ? '#052e16' : '#9bbc0f';
        const ex1 = dir.x === 1 ? sx + cell - 7 : dir.x === -1 ? sx + 4 : sx + 5;
        const ey1 = dir.y === 1 ? sy + cell - 7 : dir.y === -1 ? sy + 4 : sy + 5;
        const ex2 = dir.x !== 0 ? ex1 : sx + cell - 8;
        const ey2 = dir.y !== 0 ? ey1 : sy + cell - 8;
        ctx.fillRect(ex1, ey1, 3, 3);
        ctx.fillRect(ex2, ey2, 3, 3);
      }
    }
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function loop(now) {
    const interval = Math.max(46, SPEEDS[speedKey] - Math.floor(score / 60) * 3);
    if (state === 'playing' && now - lastStep >= interval) {
      lastStep = now;
      step();
    }
    draw(now);
    animFrame = requestAnimationFrame(loop);
  }

  // Controls: Keyboard
  window.addEventListener('keydown', (e) => {
    if (e.target && e.target.tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    if (k === 'arrowup' || k === 'w') { e.preventDefault(); queueDir(0, -1); }
    else if (k === 'arrowdown' || k === 's') { e.preventDefault(); queueDir(0, 1); }
    else if (k === 'arrowleft' || k === 'a') { e.preventDefault(); queueDir(-1, 0); }
    else if (k === 'arrowright' || k === 'd') { e.preventDefault(); queueDir(1, 0); }
    else if (k === ' ' || k === 'p') { e.preventDefault(); togglePause(); }
    else if (k === 'r') { e.preventDefault(); resetGame(true); }
  });

  // Controls: Touch swipe on canvas
  let touchStart = null;
  canvas.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });
  canvas.addEventListener('touchmove', (e) => {
    if (!touchStart || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - touchStart.x;
    const dy = e.touches[0].clientY - touchStart.y;
    if (Math.hypot(dx, dy) < 22) return;
    if (Math.abs(dx) > Math.abs(dy)) queueDir(dx > 0 ? 1 : -1, 0);
    else queueDir(0, dy > 0 ? 1 : -1);
    touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });
  canvas.addEventListener('touchend', () => { touchStart = null; });

  // Controls: On-screen D-pad
  document.querySelectorAll('.vb-pad-btn[data-dir]').forEach((btn) => {
    const fire = (e) => {
      e.preventDefault();
      const d = btn.dataset.dir;
      if (d === 'up') queueDir(0, -1);
      else if (d === 'down') queueDir(0, 1);
      else if (d === 'left') queueDir(-1, 0);
      else if (d === 'right') queueDir(1, 0);
    };
    btn.addEventListener('pointerdown', fire);
  });

  // Topbar controls
  btnStart.addEventListener('click', () => {
    if (state === 'paused') togglePause();
    else resetGame(true);
  });
  btnPause.addEventListener('click', togglePause);
  btnPadPause.addEventListener('click', togglePause);
  btnRestart.addEventListener('click', () => resetGame(true));
  btnTheme.addEventListener('click', () => {
    theme = theme === 'lcd' ? 'neon' : 'lcd';
    applyTheme();
  });

  document.querySelectorAll('[data-speed]').forEach((btn) => {
    btn.addEventListener('click', () => {
      speedKey = btn.dataset.speed;
      document.querySelectorAll('[data-speed]').forEach((b) => b.classList.toggle('active', b === btn));
      updateHud();
    });
  });

  document.querySelectorAll('[data-walls]').forEach((btn) => {
    btn.addEventListener('click', () => {
      wallMode = btn.dataset.walls;
      document.querySelectorAll('[data-walls]').forEach((b) => b.classList.toggle('active', b === btn));
      updateHud();
    });
  });

  // --- Lobby & Versus Survival Mode (/ws-vibora) ---
  let vsWs = null;
  let vsState = { room: null, youId: null, game: null };
  let vsActive = false;
  let vsStartRef = null;
  let vsStartTimeMs = 0;
  let vsCountdownTimer = null;
  let vsHeartbeat = null;

  const lobbyView = document.getElementById('lobby-view');
  const gameView = document.getElementById('game-view');
  const vsBar = document.getElementById('vb-vs-bar');
  const vsEntry = document.getElementById('vb-entry-panel');
  const vsLobby = document.getElementById('vb-vs-lobby');
  const vsCodeDisp = document.getElementById('vb-vs-code-display');
  const vsPlayersEl = document.getElementById('vb-vs-players');
  const vsErr = document.getElementById('vb-vs-err');
  const vsStartBtn = document.getElementById('btn-vs-start');

  function openGameView() {
    lobbyView.classList.add('hidden');
    gameView.classList.remove('hidden');
  }
  function backToLobby() {
    if (vsActive || vsState.room) vsSend({ type: 'leave_room' });
    vsActive = false;
    state = 'ready';
    clearInterval(vsHeartbeat);
    clearInterval(vsCountdownTimer);
    gameView.classList.add('hidden');
    lobbyView.classList.remove('hidden');
  }

  document.getElementById('btn-play-solo').addEventListener('click', () => {
    vsActive = false;
    vsBar.classList.add('hidden');
    openGameView();
    resetGame(true);
  });
  document.getElementById('btn-back-lobby').addEventListener('click', backToLobby);

  function vsSend(payload) {
    if (vsWs && vsWs.readyState === WebSocket.OPEN) vsWs.send(JSON.stringify(payload));
  }

  function vsConnect(onOpen) {
    if (vsWs && vsWs.readyState === WebSocket.OPEN) { if (onOpen) onOpen(); return; }
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const sock = new WebSocket(`${proto}//${location.host}/ws-vibora`);
    vsWs = sock;
    sock.addEventListener('open', () => { if (vsWs === sock && onOpen) onOpen(); });
    sock.addEventListener('message', (ev) => {
      if (vsWs !== sock) return;
      const msg = JSON.parse(ev.data);
      if (msg.type === 'error') { vsErr.textContent = msg.message || 'Error en sala Versus.'; return; }
      if (msg.type === 'joined') {
        vsErr.textContent = '';
        const url = new URL(location.href);
        url.searchParams.set('room', msg.code);
        history.replaceState(null, '', url.toString());
        return;
      }
      if (msg.type === 'left_room') {
        vsState = { room: null, youId: null, game: null };
        vsActive = false;
        vsStartRef = null;
        clearInterval(vsHeartbeat);
        clearInterval(vsCountdownTimer);
        vsBar.classList.add('hidden');
        vsLobby.classList.add('hidden');
        vsEntry.classList.remove('hidden');
        return;
      }
      if (msg.type === 'state') {
        vsState.room = msg.room;
        vsState.youId = msg.youId;
        vsState.game = msg.game;
        renderVersus();
      }
    });
  }

  function beginVersusCountdown(g) {
    vsActive = true;
    speedKey = g.speed || 'normal';
    wallMode = g.wallMode || 'classic';
    document.querySelectorAll('[data-speed]').forEach((b) => b.classList.toggle('active', b.dataset.speed === speedKey));
    document.querySelectorAll('[data-walls]').forEach((b) => b.classList.toggle('active', b.dataset.walls === wallMode));
    openGameView();
    resetGame(false);
    clearInterval(vsCountdownTimer);
    clearInterval(vsHeartbeat);

    const delay = Math.max(400, (g.startAt || Date.now()) - (g.now || Date.now()));
    const targetLocal = Date.now() + delay;
    vsStartTimeMs = targetLocal;

    const tickCd = () => {
      const rem = Math.ceil((targetLocal - Date.now()) / 1000);
      if (rem > 0) {
        showOverlay('⚔️', `Empieza en ${rem}...`, '¡Sobrevive más tiempo que tus rivales!', 'Listo');
      } else {
        clearInterval(vsCountdownTimer);
        resetGame(true);
        vsHeartbeat = setInterval(() => {
          if (vsActive && state === 'playing') {
            vsSend({ type: 'progress', score, alive: true, survivedMs: Math.max(0, Date.now() - vsStartTimeMs) });
          }
        }, 1200);
      }
    };
    tickCd();
    vsCountdownTimer = setInterval(tickCd, 250);
  }

  function renderVersus() {
    if (!vsState.room) return;
    vsEntry.classList.add('hidden');
    vsLobby.classList.remove('hidden');
    vsCodeDisp.textContent = vsState.room.code;
    vsPlayersEl.innerHTML = vsState.room.players.map((p) =>
      `<li><span style="width:10px;height:10px;border-radius:50%;background:${p.color.hex};display:inline-block"></span>${p.name}${p.isHost ? ' · Anfitrión' : ''}</li>`
    ).join('');
    const isHost = vsState.room.hostId === vsState.youId;
    vsStartBtn.disabled = !isHost || vsState.room.players.length < 2;

    const g = vsState.game;
    if (!g) return;

    if (g.startAt !== vsStartRef) {
      vsStartRef = g.startAt;
      beginVersusCountdown(g);
    }

    vsBar.classList.remove('hidden');
    vsBar.innerHTML = g.players.map((p) => {
      const sec = Math.floor((p.survivedMs || 0) / 1000);
      return `<span class="vb-vs-chip ${p.isMe ? 'me' : ''} ${p.alive ? '' : 'dead'}">${p.alive ? '🟢' : '💀'} ${p.name} · ${sec}s · ${p.score}pts</span>`;
    }).join('');

    if (g.phase === 'finished') {
      clearInterval(vsHeartbeat);
      const winner = g.players.find((p) => p.id === g.winnerId);
      const iWon = winner && winner.id === vsState.youId;
      if (state === 'playing') state = 'over';
      if (iWon) {
        playSfx('win');
        if (window.DGConfetti) window.DGConfetti();
      }
      showOverlay(
        iWon ? '🏆' : '⚔️',
        iWon ? '¡Última víbora en pie!' : `Ganó ${winner ? winner.name : 'tu rival'}`,
        g.players.map((p) => `${p.name}: ${Math.floor((p.survivedMs || 0) / 1000)}s (${p.score}pts)`).join(' · '),
        isHost ? '↻ Revancha Versus' : 'Esperando anfitrión'
      );
    }
  }

  const origFinishWithScore = finishWithScore;
  finishWithScore = function wrappedFinish(icon, title, baseMsg, btnLabel) {
    origFinishWithScore(icon, title, baseMsg, btnLabel);
    if (vsActive && vsState.game && vsState.game.phase === 'playing') {
      clearInterval(vsHeartbeat);
      vsSend({ type: 'progress', score, alive: false, survivedMs: Math.max(0, Date.now() - vsStartTimeMs) });
    }
  };

  btnStart.addEventListener('click', (e) => {
    if (vsActive && vsState.room && vsState.game && vsState.game.phase === 'finished') {
      e.stopImmediatePropagation();
      if (vsState.room.hostId === vsState.youId) vsSend({ type: 'restart_game' });
    }
  }, true);

  document.getElementById('btn-vs-create').addEventListener('click', () => {
    const name = (getPlayerName() || 'Jugador 1').slice(0, 18);
    if (nameInputEl && !nameInputEl.value.trim()) nameInputEl.value = name;
    localStorage.setItem('dg_player_name', name);
    vsConnect(() => vsSend({ type: 'create_room', name, speed: speedKey, wallMode }));
  });
  document.getElementById('btn-vs-join').addEventListener('click', () => {
    const code = (document.getElementById('vb-vs-code-input').value || '').trim().toUpperCase();
    if (code.length < 4) { vsErr.textContent = 'Ingresa un código de 4 letras.'; return; }
    const name = (getPlayerName() || 'Jugador').slice(0, 18);
    if (nameInputEl && !nameInputEl.value.trim()) nameInputEl.value = name;
    localStorage.setItem('dg_player_name', name);
    vsConnect(() => vsSend({ type: 'join_room', code, name }));
  });
  document.getElementById('btn-vs-copy').addEventListener('click', () => {
    if (!vsState.room) return;
    const url = `${location.origin}/vibora?room=${vsState.room.code}`;
    navigator.clipboard.writeText(url).then(
      () => { vsErr.textContent = `✅ Enlace copiado: sala ${vsState.room.code}`; },
      () => { vsErr.textContent = `Código: ${vsState.room.code}`; }
    );
  });
  vsStartBtn.addEventListener('click', () => vsSend({ type: 'start_game' }));
  document.getElementById('btn-vs-leave').addEventListener('click', () => vsSend({ type: 'leave_room' }));

  const vbUrlRoom = new URLSearchParams(location.search).get('room');
  if (vbUrlRoom) {
    document.getElementById('vb-vs-code-input').value = vbUrlRoom.toUpperCase();
  }

  applyTheme();
  resetGame(false);
  animFrame = requestAnimationFrame(loop);
})();
