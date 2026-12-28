(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const canvas = $('golf-canvas');
  const ctx = canvas.getContext('2d');
  const W = 800;
  const H = 460;
  const PAD = 20;
  const BALL_R = 10;
  const CUP_R = 16;

  let ws = null;
  let state = { room: null, youId: null, game: null };
  let reconnectTimer = null;
  let pingTimer = null;
  let victoryShown = false;
  let toastTimer = null;

  // Local 2D physics state for the current hole
  let activeHoleIndex = -1;
  let ball = { x: 120, y: 230, vx: 0, vy: 0, safeX: 120, safeY: 230, sunk: false };
  let strokes = 0;
  let aiming = false;
  let dragPt = null;
  let submittedThisHole = false;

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

  function resetBallForHole(hole) {
    ball = { x: hole.tee.x, y: hole.tee.y, vx: 0, vy: 0, safeX: hole.tee.x, safeY: hole.tee.y, sunk: false };
    strokes = 0;
    aiming = false;
    dragPt = null;
    submittedThisHole = false;
    $('hud-strokes').textContent = 'Golpes: 0';
  }

  function scheduleReconnect() {
    if (reconnectTimer) return;
    const savedRoom = sessionStorage.getItem('gf_room');
    const savedToken = sessionStorage.getItem('gf_token');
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
    const socket = new WebSocket(`${proto}//${location.host}/ws-golf`);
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
        sessionStorage.setItem('gf_room', msg.code);
        sessionStorage.setItem('gf_token', msg.token);
        const url = new URL(location.href);
        url.searchParams.set('room', msg.code);
        history.replaceState(null, '', url.toString());
        $('lobby-error').classList.add('hidden');
        return;
      }
      if (msg.type === 'state') {
        const prevPhase = state.game ? state.game.phase : null;
        state.room = msg.room;
        state.youId = msg.youId;
        state.game = msg.game;
        if (state.game && state.game.phase === 'playing' && state.game.holeIndex !== activeHoleIndex) {
          activeHoleIndex = state.game.holeIndex;
          resetBallForHole(state.game.hole);
          if (window.DGBanner) window.DGBanner(`HOYO ${state.game.hole.num} · PAR ${state.game.hole.par}`);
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
      const savedRoom = sessionStorage.getItem('gf_room');
      const savedToken = sessionStorage.getItem('gf_token');
      if (savedRoom && savedToken && (!ws || ws.readyState !== WebSocket.OPEN)) {
        connectWS(() => send({ type: 'join_room', code: savedRoom, token: savedToken }));
      }
    }
  });

  function send(payload) {
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(payload));
    else scheduleReconnect();
  }

  // Pointer aiming
  function canvasPt(e) {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  }

  let aimOrigin = null;

  canvas.addEventListener('pointerdown', (e) => {
    if (!state.game || state.game.phase !== 'playing' || ball.sunk || submittedThisHole) return;
    if (Math.hypot(ball.vx, ball.vy) > 0.15) return;
    const pt = canvasPt(e);
    aiming = true;
    aimOrigin = pt;
    dragPt = pt;
    try { canvas.setPointerCapture(e.pointerId); } catch (_e) {}
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!aiming) return;
    dragPt = canvasPt(e);
  });

  canvas.addEventListener('pointerup', () => {
    if (!aiming || !dragPt || !aimOrigin) return;
    aiming = false;
    const dx = aimOrigin.x - dragPt.x;
    const dy = aimOrigin.y - dragPt.y;
    const dist = Math.min(150, Math.hypot(dx, dy));
    aimOrigin = null;
    dragPt = null;
    if (dist < 10) return;
    const power = dist * 0.115;
    const ang = Math.atan2(dy, dx);
    ball.safeX = ball.x;
    ball.safeY = ball.y;
    ball.vx = Math.cos(ang) * power;
    ball.vy = Math.sin(ang) * power;
    strokes += 1;
    $('hud-strokes').textContent = `Golpes: ${strokes}`;
    if (window.DGSfx) window.DGSfx.play();
  });

  canvas.addEventListener('pointercancel', () => {
    aiming = false;
    aimOrigin = null;
    dragPt = null;
  });

  // Physics + Render Loop
  function stepPhysics() {
    if (!state.game || state.game.phase !== 'playing' || !state.game.hole) return;
    const hole = state.game.hole;
    if (!ball.sunk) {
      ball.x += ball.vx;
      ball.y += ball.vy;

      // Sand friction vs grass friction
      let inSand = false;
      for (const s of hole.sand) {
        if (Math.hypot(ball.x - s.x, ball.y - s.y) < s.r) { inSand = true; break; }
      }
      const friction = inSand ? 0.92 : 0.982;
      ball.vx *= friction;
      ball.vy *= friction;
      if (Math.hypot(ball.vx, ball.vy) < 0.08) { ball.vx = 0; ball.vy = 0; }

      // Outer border bounce
      if (ball.x - BALL_R < PAD) { ball.x = PAD + BALL_R; ball.vx = Math.abs(ball.vx) * 0.85; }
      if (ball.x + BALL_R > W - PAD) { ball.x = W - PAD - BALL_R; ball.vx = -Math.abs(ball.vx) * 0.85; }
      if (ball.y - BALL_R < PAD) { ball.y = PAD + BALL_R; ball.vy = Math.abs(ball.vy) * 0.85; }
      if (ball.y + BALL_R > H - PAD) { ball.y = H - PAD - BALL_R; ball.vy = -Math.abs(ball.vy) * 0.85; }

      // Water hazard
      for (const wt of hole.water) {
        if (ball.x > wt.x && ball.x < wt.x + wt.w && ball.y > wt.y && ball.y < wt.y + wt.h) {
          ball.x = ball.safeX;
          ball.y = ball.safeY;
          ball.vx = 0;
          ball.vy = 0;
          strokes += 1;
          $('hud-strokes').textContent = `Golpes: ${strokes}`;
          showToast('💧 ¡Agua! +1 golpe de penalización.');
          break;
        }
      }

      // Wall rectangle collisions
      for (const wl of hole.walls) {
        const cx = Math.max(wl.x, Math.min(ball.x, wl.x + wl.w));
        const cy = Math.max(wl.y, Math.min(ball.y, wl.y + wl.h));
        const dx = ball.x - cx;
        const dy = ball.y - cy;
        const d = Math.hypot(dx, dy);
        if (d < BALL_R) {
          if (Math.abs(dx) > Math.abs(dy)) {
            ball.x = dx > 0 ? wl.x + wl.w + BALL_R : wl.x - BALL_R;
            ball.vx = -ball.vx * 0.85;
          } else {
            ball.y = dy > 0 ? wl.y + wl.h + BALL_R : wl.y - BALL_R;
            ball.vy = -ball.vy * 0.85;
          }
        }
      }

      // Cup check
      const cupDist = Math.hypot(ball.x - hole.cup.x, ball.y - hole.cup.y);
      if (cupDist < CUP_R && Math.hypot(ball.vx, ball.vy) < 7.5) {
        ball.sunk = true;
        ball.vx = 0;
        ball.vy = 0;
        ball.x = hole.cup.x;
        ball.y = hole.cup.y;
        if (!submittedThisHole) {
          submittedThisHole = true;
          if (window.DGSfx) window.DGSfx.turn();
          send({ type: 'hole_done', strokes });
        }
      }
    }

    // Draw course
    ctx.fillStyle = '#5c3310';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(PAD, PAD, W - PAD * 2, H - PAD * 2);

    // Subtle grass stripes
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let x = PAD; x < W - PAD; x += 44) {
      ctx.fillRect(x, PAD, 22, H - PAD * 2);
    }

    // Sand traps
    for (const s of hole.sand) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = '#fde68a';
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Water hazards
    for (const wt of hole.water) {
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(wt.x, wt.y, wt.w, wt.h);
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 2;
      ctx.strokeRect(wt.x, wt.y, wt.w, wt.h);
    }

    // Walls
    for (const wl of hole.walls) {
      ctx.fillStyle = '#92400e';
      ctx.fillRect(wl.x, wl.y, wl.w, wl.h);
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(wl.x, wl.y, wl.w, wl.h);
    }

    // Cup & flag
    ctx.beginPath();
    ctx.arc(hole.cup.x, hole.cup.y, CUP_R, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(hole.cup.x, hole.cup.y);
    ctx.lineTo(hole.cup.x, hole.cup.y - 42);
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(hole.cup.x, hole.cup.y - 42);
    ctx.lineTo(hole.cup.x + 22, hole.cup.y - 34);
    ctx.lineTo(hole.cup.x, hole.cup.y - 26);
    ctx.closePath();
    ctx.fill();

    // Aim slingshot line
    if (aiming && dragPt && aimOrigin) {
      const dx = aimOrigin.x - dragPt.x;
      const dy = aimOrigin.y - dragPt.y;
      const dist = Math.min(150, Math.hypot(dx, dy));
      if (dist >= 10) {
        const ang = Math.atan2(dy, dx);
        ctx.strokeStyle = dist > 105 ? '#f87171' : '#fde047';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(ball.x, ball.y);
        ctx.lineTo(ball.x + Math.cos(ang) * dist * 1.1, ball.y + Math.sin(ang) * dist * 1.1);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Ball
    if (!ball.sunk) {
      ctx.beginPath();
      ctx.arc(ball.x + 2, ball.y + 3, BALL_R, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  function loop() {
    stepPhysics();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // Lobby events
  const savedName = localStorage.getItem('gf_name');
  if (savedName) $('player-name').value = savedName;

  $('btn-create-room').addEventListener('click', () => {
    const name = $('player-name').value.trim() || 'Jugador 1';
    localStorage.setItem('gf_name', name);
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
    localStorage.setItem('gf_name', name);
    connectWS(() => send({ type: 'join_room', code, name }));
  });
  $('btn-add-bot').addEventListener('click', () => send({ type: 'add_bot' }));
  $('btn-start-game').addEventListener('click', () => { victoryShown = false; activeHoleIndex = -1; send({ type: 'start_game' }); });
  $('btn-restart').addEventListener('click', () => { victoryShown = false; activeHoleIndex = -1; $('victory-dialog').close(); send({ type: 'restart_game' }); });

  function copyLink() {
    if (!state.room) return;
    const url = `${location.origin}/golf?room=${state.room.code}`;
    navigator.clipboard.writeText(url).then(
      () => showToast(`Enlace copiado: sala ${state.room.code}`),
      () => showToast(`Código: ${state.room.code}`)
    );
  }
  $('btn-copy-link').addEventListener('click', copyLink);
  $('btn-copy-game-link').addEventListener('click', copyLink);

  function leaveRoom() {
    send({ type: 'leave_room' });
    sessionStorage.removeItem('gf_room');
    sessionStorage.removeItem('gf_token');
    const url = new URL(location.href);
    url.searchParams.delete('room');
    history.replaceState(null, '', url.pathname + url.search);
    state = { room: null, youId: null, game: null };
    activeHoleIndex = -1;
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
      `<li><strong style="color:${m.color || '#34d399'}">${escapeHtml(m.sender)}:</strong> ${escapeHtml(m.text)}</li>`
    ).join('');
    el.scrollTop = el.scrollHeight;
  }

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
        `<div class="gf-seat"><span class="gf-dot" style="background:${p.color.hex}"></span>${escapeHtml(p.name)}${p.isHost ? ' · Anfitrión' : ''}${p.isBot ? ' · IA' : ''}</div>`
      ).join('');
      $('btn-add-bot').disabled = state.room.players.length >= 4 || state.room.hostId !== state.youId;
      $('btn-start-game').disabled = state.room.hostId !== state.youId;
      renderChatList($('lobby-chat-list'), state.room.chat);
      return;
    }

    const g = state.game;
    $('hud-hole').textContent = `Hoyo ${g.hole.num}/${g.totalHoles} · ${g.hole.name}`;
    $('hud-par').textContent = `Par ${g.hole.par}`;
    $('gf-scores-bar').innerHTML = g.players.map((p) =>
      `<span class="gf-score-chip ${p.finishedHole ? 'done' : ''}">${p.finishedHole ? '✅ ' : ''}${escapeHtml(p.name)}: ${p.totalStrokes}</span>`
    ).join('');

    const me = g.players.find((p) => p.isMe);
    $('gf-hint').textContent = me && me.finishedHole
      ? '¡Hoyo completado! Esperando a los demás jugadores...'
      : 'Arrastra desde la pelota hacia atrás y suelta para golpear';

    $('game-log').innerHTML = g.logs.map((l) => `<li>${escapeHtml(l.text)}</li>`).join('');
    $('game-log').scrollTop = $('game-log').scrollHeight;
    renderChatList($('game-chat'), state.room.chat);

    if (g.phase === 'finished' && !victoryShown) {
      victoryShown = true;
      const sorted = [...g.players].sort((a, b) => a.totalStrokes - b.totalStrokes);
      $('victory-title').textContent = sorted[0] && sorted[0].id === state.youId ? '¡Campeón del Campo!' : '¡Torneo Finalizado!';
      $('victory-text').textContent = sorted.map((p, i) => `${i + 1}. ${p.name} (${p.totalStrokes} golpes)`).join(' · ') + ` (Par total ${g.totalPar})`;
      $('victory-dialog').showModal();
    }
  }

  (function init() {
    const params = new URLSearchParams(location.search);
    const urlRoom = (params.get('room') || '').toUpperCase();
    const savedRoom = sessionStorage.getItem('gf_room');
    const savedToken = sessionStorage.getItem('gf_token');
    if (urlRoom) $('room-code-input').value = urlRoom;
    if (savedRoom && savedToken && (!urlRoom || urlRoom === savedRoom)) {
      connectWS(() => send({ type: 'join_room', code: savedRoom, token: savedToken }));
    }
  })();
})();
