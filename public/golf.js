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
  const rivalBalls = new Map();
  let clockOffset = 0;
  let lastSyncMs = 0;
  let lastBumpMs = 0;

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

  function maxStrokes() {
    return (state.game && state.game.maxStrokes) || 8;
  }

  function resetBallForHole(hole) {
    ball = { x: hole.tee.x, y: hole.tee.y, vx: 0, vy: 0, safeX: hole.tee.x, safeY: hole.tee.y, sunk: false };
    strokes = 0;
    aiming = false;
    dragPt = null;
    submittedThisHole = false;
    $('hud-strokes').textContent = `Golpes: 0/${maxStrokes()}`;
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
      if (msg.type === 'balls' && Array.isArray(msg.balls)) {
        for (const b of msg.balls) {
          if (b.id !== state.youId) rivalBalls.set(b.id, b);
        }
        return;
      }
      if (msg.type === 'bumped' && !ball.sunk && !submittedThisHole) {
        ball.vx += (Number(msg.vx) || 0) * 0.85;
        ball.vy += (Number(msg.vy) || 0) * 0.85;
        if (window.DGSfx) window.DGSfx.play();
        showToast(`💥 ¡${msg.byName || 'Un rival'} te chocó!`);
        return;
      }
      if (msg.type === 'state') {
        const prevPhase = state.game ? state.game.phase : null;
        state.room = msg.room;
        state.youId = msg.youId;
        state.game = msg.game;
        if (state.game && state.game.now) {
          clockOffset = state.game.now - Date.now();
        }
        if (state.game && state.game.players) {
          for (const p of state.game.players) {
            if (p.id !== state.youId && p.ball) {
              rivalBalls.set(p.id, {
                id: p.id, name: p.name, color: p.color.hex || p.color,
                strokesThisHole: p.strokesThisHole || 0, finishedHole: p.finishedHole,
                ...p.ball
              });
            }
          }
        }
        if (state.game && state.game.phase === 'playing' && state.game.holeIndex !== activeHoleIndex) {
          activeHoleIndex = state.game.holeIndex;
          rivalBalls.clear();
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

  // Portrait mode on vertical phones (rotates 800x460 course to 460x800 vertical: tee at bottom, cup at top)
  let portraitMode = false;
  function syncOrientation() {
    const next = window.innerWidth <= 760 && window.innerHeight >= window.innerWidth;
    const targetW = next ? H : W;
    const targetH = next ? W : H;
    if (next !== portraitMode || canvas.width !== targetW || canvas.height !== targetH) {
      portraitMode = next;
      canvas.width = targetW;
      canvas.height = targetH;
      const shell = canvas.closest('.gf-canvas-shell');
      if (shell) shell.classList.toggle('portrait', portraitMode);
    }
  }
  window.addEventListener('resize', syncOrientation);
  syncOrientation();

  // Pointer aiming
  function canvasPt(e) {
    const r = canvas.getBoundingClientRect();
    if (portraitMode) {
      const px = ((e.clientX - r.left) / r.width) * H;
      const py = ((e.clientY - r.top) / r.height) * W;
      return { x: W - py, y: px };
    }
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  }

  let aimOrigin = null;
  const MAX_PULL = 180;
  const CANCEL_PULL = 12;

  function computeShot(origin, current) {
    const dx = origin.x - current.x;
    const dy = origin.y - current.y;
    const rawDist = Math.hypot(dx, dy);
    if (rawDist < CANCEL_PULL) {
      return { canceled: true, pct: 0, speed: 0, ang: 0, pull: rawDist };
    }
    const pull = Math.min(MAX_PULL, rawDist);
    const t = (pull - CANCEL_PULL) / (MAX_PULL - CANCEL_PULL);
    // Smooth curve: fine control for short putts, strong drive at 100%
    const speed = 1.4 + Math.pow(t, 1.35) * 12.1;
    const ang = Math.atan2(dy, dx);
    return { canceled: false, pct: Math.round(t * 100), t, speed, ang, pull };
  }

  function powerColor(t) {
    if (t < 0.45) return '#4ade80';
    if (t < 0.8) return '#facc15';
    return '#f87171';
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!state.game || state.game.phase !== 'playing' || ball.sunk || submittedThisHole) return;
    if (Math.hypot(ball.vx, ball.vy) > 0.09) return;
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
    const shot = computeShot(aimOrigin, dragPt);
    aiming = false;
    aimOrigin = null;
    dragPt = null;
    if (shot.canceled) return;
    ball.safeX = ball.x;
    ball.safeY = ball.y;
    ball.vx = Math.cos(shot.ang) * shot.speed;
    ball.vy = Math.sin(shot.ang) * shot.speed;
    strokes += 1;
    $('hud-strokes').textContent = `Golpes: ${strokes}`;
    if (window.DGSfx) window.DGSfx.play();
  });

  canvas.addEventListener('pointercancel', () => {
    aiming = false;
    aimOrigin = null;
    dragPt = null;
  });

  function resolveWalls(b, hole) {
    // Outer border bounce
    if (b.x - BALL_R < PAD) { b.x = PAD + BALL_R; b.vx = Math.abs(b.vx) * 0.82; }
    if (b.x + BALL_R > W - PAD) { b.x = W - PAD - BALL_R; b.vx = -Math.abs(b.vx) * 0.82; }
    if (b.y - BALL_R < PAD) { b.y = PAD + BALL_R; b.vy = Math.abs(b.vy) * 0.82; }
    if (b.y + BALL_R > H - PAD) { b.y = H - PAD - BALL_R; b.vy = -Math.abs(b.vy) * 0.82; }

    // Wall rectangle collisions
    for (const wl of hole.walls) {
      const cx = Math.max(wl.x, Math.min(b.x, wl.x + wl.w));
      const cy = Math.max(wl.y, Math.min(b.y, wl.y + wl.h));
      const dx = b.x - cx;
      const dy = b.y - cy;
      const d = Math.hypot(dx, dy);
      if (d < BALL_R) {
        if (Math.abs(dx) > Math.abs(dy)) {
          b.x = dx > 0 ? wl.x + wl.w + BALL_R : wl.x - BALL_R;
          b.vx = -b.vx * 0.82;
        } else {
          b.y = dy > 0 ? wl.y + wl.h + BALL_R : wl.y - BALL_R;
          b.vy = -b.vy * 0.82;
        }
      }
    }
  }

  function advancePhysicsTick(hole) {
    if (ball.sunk) return;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed === 0) return;

    // Sub-step movement so fast shots never tunnel through walls
    const subSteps = 4;
    for (let s = 0; s < subSteps; s++) {
      ball.x += ball.vx / subSteps;
      ball.y += ball.vy / subSteps;
      resolveWalls(ball, hole);
    }

    // Sand friction vs grass friction
    let inSand = false;
    for (const s of hole.sand) {
      if (Math.hypot(ball.x - s.x, ball.y - s.y) < s.r) { inSand = true; break; }
    }
    const friction = inSand ? 0.915 : 0.980;
    ball.vx *= friction;
    ball.vy *= friction;
    if (Math.hypot(ball.vx, ball.vy) < 0.07) { ball.vx = 0; ball.vy = 0; }

    // Ball-vs-ball elastic collision with rival balls (bump rivals!)
    const nowMs = Date.now();
    for (const rb of rivalBalls.values()) {
      if (rb.sunk || rb.finishedHole) continue;
      const dx = ball.x - rb.x;
      const dy = ball.y - rb.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.1 && dist < BALL_R * 2) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = BALL_R * 2 - dist;
        ball.x += nx * overlap * 0.6;
        ball.y += ny * overlap * 0.6;
        const impactVx = ball.vx;
        const impactVy = ball.vy;
        ball.vx = nx * Math.hypot(impactVx, impactVy) * 0.55;
        ball.vy = ny * Math.hypot(impactVx, impactVy) * 0.55;
        if (nowMs - lastBumpMs > 220) {
          lastBumpMs = nowMs;
          send({ type: 'ball_bump', targetId: rb.id, vx: -nx * Math.max(3, Math.hypot(impactVx, impactVy) * 0.9), vy: -ny * Math.max(3, Math.hypot(impactVx, impactVy) * 0.9) });
          if (window.DGSfx) window.DGSfx.play();
        }
      }
    }

    // Water hazard
    for (const wt of hole.water) {
      if (ball.x > wt.x && ball.x < wt.x + wt.w && ball.y > wt.y && ball.y < wt.y + wt.h) {
        ball.x = ball.safeX;
        ball.y = ball.safeY;
        ball.vx = 0;
        ball.vy = 0;
        strokes = Math.min(maxStrokes(), strokes + 1);
        $('hud-strokes').textContent = `Golpes: ${strokes}/${maxStrokes()}`;
        showToast('💧 ¡Agua! +1 golpe de penalización.');
        send({ type: 'ball_sync', x: ball.x, y: ball.y, vx: 0, vy: 0, strokes });
        return;
      }
    }

    // Cup gravity + sink check
    const cupDx = hole.cup.x - ball.x;
    const cupDy = hole.cup.y - ball.y;
    const cupDist = Math.hypot(cupDx, cupDy);
    const curSpeed = Math.hypot(ball.vx, ball.vy);
    if (cupDist < CUP_R + 4 && curSpeed < 6.8 && cupDist > 0.5) {
      ball.vx += (cupDx / cupDist) * 0.22;
      ball.vy += (cupDy / cupDist) * 0.22;
    }
    if (cupDist < CUP_R && curSpeed < 7.2) {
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
      return;
    }

    // Max strokes limit check once ball stops
    if (curSpeed === 0 && strokes >= maxStrokes() && !submittedThisHole) {
      submittedThisHole = true;
      ball.sunk = true;
      showToast(`⛳ Límite de ${maxStrokes()} golpes alcanzado en este hoyo.`);
      send({ type: 'hole_done', strokes: maxStrokes() });
      return;
    }

    // Sync ball position to rivals (~14Hz while moving or on stop)
    if (curSpeed === 0 || nowMs - lastSyncMs > 70) {
      lastSyncMs = nowMs;
      send({ type: 'ball_sync', x: Math.round(ball.x), y: Math.round(ball.y), vx: ball.vx, vy: ball.vy, strokes });
    }
  }

  function drawAimPreview(hole, shot) {
    const col = powerColor(shot.t);

    // Pullback indicator behind the ball
    const pullLen = Math.min(72, shot.pull * 0.45);
    const backX = ball.x - Math.cos(shot.ang) * pullLen;
    const backY = ball.y - Math.sin(shot.ang) * pullLen;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(ball.x, ball.y);
    ctx.lineTo(backX, backY);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(backX, backY, 5, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();

    // Simulate forward path (with wall bounces) for intuitive distance + bounce preview
    const ghost = {
      x: ball.x,
      y: ball.y,
      vx: Math.cos(shot.ang) * shot.speed,
      vy: Math.sin(shot.ang) * shot.speed
    };
    const totalTicks = 28;
    for (let tick = 1; tick <= totalTicks; tick++) {
      for (let s = 0; s < 3; s++) {
        ghost.x += ghost.vx / 3;
        ghost.y += ghost.vy / 3;
        resolveWalls(ghost, hole);
      }
      ghost.vx *= 0.980;
      ghost.vy *= 0.980;
      if (tick % 3 === 0) {
        const alpha = Math.max(0.15, 1 - tick / (totalTicks + 4));
        const r = Math.max(2.2, 4.6 - tick * 0.08);
        ctx.beginPath();
        ctx.arc(ghost.x, ghost.y, r, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.globalAlpha = alpha;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    // Power percentage badge + mini bar near the ball
    const bx = Math.max(58, Math.min(W - 58, ball.x));
    const by = ball.y > 72 ? ball.y - 38 : ball.y + 38;
    ctx.save();
    ctx.translate(bx, by);
    if (portraitMode) ctx.rotate(Math.PI / 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-42, -14, 84, 24, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Fuerza ${shot.pct}%`, 0, -1);
    // Mini bar
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(-34, 3, 68, 4);
    ctx.fillStyle = col;
    ctx.fillRect(-34, 3, Math.round(68 * shot.t), 4);
    ctx.restore();
  }

  // Fixed-timestep Physics + Render Loop (identical on 60Hz, 120Hz, 144Hz screens)
  let lastFrameMs = 0;
  let accumMs = 0;
  const STEP_MS = 1000 / 60;

  function renderFrame(now) {
    if (!state.game || state.game.phase !== 'playing' || !state.game.hole) return;
    syncOrientation();
    const hole = state.game.hole;

    if (!lastFrameMs) lastFrameMs = now;
    const dt = Math.min(50, now - lastFrameMs);
    lastFrameMs = now;
    accumMs += dt;
    while (accumMs >= STEP_MS) {
      advancePhysicsTick(hole);
      accumMs -= STEP_MS;
    }

    ctx.save();
    if (portraitMode) {
      ctx.translate(0, W);
      ctx.rotate(-Math.PI / 2);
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

    // Cup & upright flag
    ctx.beginPath();
    ctx.arc(hole.cup.x, hole.cup.y, CUP_R, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.save();
    ctx.translate(hole.cup.x, hole.cup.y);
    if (portraitMode) ctx.rotate(Math.PI / 2);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -42);
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(0, -42);
    ctx.lineTo(22, -34);
    ctx.lineTo(0, -26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Ready-to-shoot subtle pulse ring around ball
    const isStill = !ball.sunk && !submittedThisHole && Math.hypot(ball.vx, ball.vy) <= 0.09;
    if (isStill && !aiming) {
      const pulse = 0.5 + 0.5 * Math.sin(now / 260);
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, BALL_R + 5 + pulse * 4, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(254, 240, 138, ${0.25 + pulse * 0.35})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Aim slingshot + simulated trajectory preview
    if (aiming && dragPt && aimOrigin) {
      const shot = computeShot(aimOrigin, dragPt);
      if (!shot.canceled) {
        drawAimPreview(hole, shot);
      } else {
        ctx.save();
        ctx.translate(ball.x, ball.y);
        if (portraitMode) ctx.rotate(Math.PI / 2);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.beginPath();
        ctx.roundRect(-38, -36, 76, 20, 7);
        ctx.fill();
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Cancelar tiro', 0, -23);
        ctx.restore();
      }
    }

    // Live hole countdown timer
    const timerEl = $('hud-timer');
    if (timerEl && state.game && state.game.holeEndsAt) {
      const rem = Math.max(0, Math.ceil((state.game.holeEndsAt - (Date.now() + clockOffset)) / 1000));
      timerEl.textContent = `⏱ ${rem}s`;
    }

    // Rival players' balls (simultaneous play!)
    for (const rb of rivalBalls.values()) {
      if (rb.sunk || rb.finishedHole) continue;
      ctx.beginPath();
      ctx.arc(rb.x + 2, rb.y + 3, BALL_R, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(rb.x, rb.y, BALL_R, 0, Math.PI * 2);
      ctx.fillStyle = rb.color || '#38bdf8';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.save();
      ctx.translate(rb.x, rb.y);
      if (portraitMode) ctx.rotate(Math.PI / 2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(rb.name || 'Rival', 0, -14);
      ctx.restore();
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

    ctx.restore();
  }

  function loop(now) {
    if (!document.hidden && state.game && state.game.phase === 'playing') {
      renderFrame(now);
    } else {
      lastFrameMs = 0;
    }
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
  document.querySelectorAll('#bot-level-group .dg-level-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!state.room || state.room.hostId !== state.youId) return;
      send({ type: 'set_bot_level', botLevel: btn.dataset.level });
    });
  });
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
      const isHost = state.room.hostId === state.youId;
      const lvl = state.room.botLevel || 'medium';
      document.querySelectorAll('#bot-level-group .dg-level-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.level === lvl);
        btn.disabled = !isHost;
      });
      $('btn-add-bot').disabled = state.room.players.length >= 4 || !isHost;
      $('btn-start-game').disabled = !isHost;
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
    } else {
      connectWS();
    }
  })();
})();
