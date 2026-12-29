(() => {
  'use strict';

  const CHIPS_KEY = 'dg_chips';
  const NAME_KEYS = [
    'dg_player_name', 'catan_name', 'scrabble_name', 'gf_name',
    'cuatro_name', 'ajedrez_name', 'go_name', 'dibuja_name',
    'flota_name', 'cartas_name', 'filtro_name', 'brote_name'
  ];

  const lobbyView = document.getElementById('lobby-view');
  const gameView = document.getElementById('game-view');
  const nameInput = document.getElementById('vl-player-name');
  const lobbyChipsEl = document.getElementById('vl-lobby-chips');
  const chipsBadge = document.getElementById('vl-chips-badge');
  const bestBadge = document.getElementById('vl-best-badge');
  const historyEl = document.getElementById('vl-history');
  const canvas = document.getElementById('vl-canvas');
  const ctx = canvas.getContext('2d');
  const multEl = document.getElementById('vl-mult');
  const statusEl = document.getElementById('vl-status');
  const btnAction = document.getElementById('btn-action');
  const btnRefill = document.getElementById('btn-refill');
  const autoCheck = document.getElementById('vl-auto-enabled');
  const autoInput = document.getElementById('vl-auto-target');

  let chips = parseInt(localStorage.getItem(CHIPS_KEY) || '', 10);
  if (!Number.isFinite(chips) || chips < 0) chips = 1000;
  let bestMult = parseFloat(localStorage.getItem('dg_vuelo_best') || '1') || 1;
  let betAmount = 50;
  let phase = 'idle'; // 'idle' | 'flying' | 'crashed'
  let crashAt = 2.0;
  let currentMult = 1.0;
  let flightStartMs = 0;
  let cashedOut = false;
  let activeBet = 0;
  let rafId = null;
  let history = [1.45, 2.82, 1.12, 5.64, 1.93];

  function saveChips() {
    chips = Math.max(0, Math.floor(chips));
    localStorage.setItem(CHIPS_KEY, String(chips));
    const txt = `🪙 ${chips.toLocaleString('es-ES')}`;
    if (lobbyChipsEl) lobbyChipsEl.textContent = `${txt} fichas`;
    if (chipsBadge) chipsBadge.textContent = txt;
    if (bestBadge) bestBadge.textContent = `Máx: ${bestMult.toFixed(2)}x`;
    if (btnRefill) btnRefill.classList.toggle('hidden', chips >= 10);
  }
  saveChips();

  function getSavedName() {
    for (const k of NAME_KEYS) {
      const v = (localStorage.getItem(k) || '').trim();
      if (v) return v.slice(0, 22);
    }
    return '';
  }
  const initName = getSavedName();
  if (initName && nameInput) nameInput.value = initName;

  // Heavy-tailed crash distribution (~97% RTP, occasional big 10x-50x runs)
  function sampleCrashPoint() {
    const r = Math.random();
    if (r < 0.03) return 1.00;
    const raw = 0.97 / (1 - r);
    return Math.min(50, Math.max(1.01, Math.floor(raw * 100) / 100));
  }

  function renderHistory() {
    historyEl.innerHTML = history.slice(0, 12).map((v) => {
      const cls = v >= 5 ? 'high' : (v >= 2 ? 'mid' : 'low');
      return `<span class="vl-hist-pill ${cls}">${v.toFixed(2)}x</span>`;
    }).join('');
  }

  function updateActionBtn() {
    const clampedBet = Math.max(1, Math.min(chips, Math.floor(betAmount)));
    if (phase === 'flying') {
      if (!cashedOut) {
        const liveWin = Math.floor(activeBet * currentMult);
        btnAction.className = 'vl-btn-lg vl-btn-cashout';
        btnAction.disabled = false;
        btnAction.textContent = `💰 RETIRAR +🪙 ${liveWin.toLocaleString('es-ES')}`;
      } else {
        btnAction.className = 'vl-btn-lg vl-btn-go';
        btnAction.disabled = true;
        btnAction.textContent = '✅ ¡Cobrado! Esperando fin de vuelo...';
      }
    } else {
      btnAction.className = 'vl-btn-lg vl-btn-go';
      btnAction.disabled = chips < 1;
      btnAction.textContent = chips < 1
        ? 'Sin fichas — pulsa +500 🪙 arriba'
        : `✈️ DESPEGAR (🪙 ${clampedBet.toLocaleString('es-ES')})`;
    }
  }

  function drawScene(elapsedSec, crashed) {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle radar grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 60; x < w; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 40; y < h; y += 54) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    if (elapsedSec <= 0) return;

    const padX = 36;
    const padY = 34;
    const progX = Math.min(1, elapsedSec / 9);
    const progY = Math.min(1, Math.log(currentMult) / Math.log(12));
    const endX = padX + progX * (w - padX * 2.2);
    const endY = (h - padY) - progY * (h - padY * 2.1);

    // Filled glow under curve
    const grad = ctx.createLinearGradient(0, endY, 0, h - padY);
    grad.addColorStop(0, crashed ? 'rgba(244, 63, 94, 0.42)' : 'rgba(225, 29, 72, 0.45)');
    grad.addColorStop(1, 'rgba(225, 29, 72, 0.02)');

    ctx.beginPath();
    ctx.moveTo(padX, h - padY);
    ctx.quadraticCurveTo(padX + (endX - padX) * 0.55, h - padY, endX, endY);
    ctx.lineTo(endX, h - padY);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Curve stroke
    ctx.beginPath();
    ctx.moveTo(padX, h - padY);
    ctx.quadraticCurveTo(padX + (endX - padX) * 0.55, h - padY, endX, endY);
    ctx.strokeStyle = crashed ? '#fb7185' : '#f43f5e';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Plane or explosion icon at tip
    ctx.save();
    ctx.translate(endX, endY);
    ctx.font = '32px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (crashed) {
      ctx.fillText('💥', 0, 0);
    } else {
      ctx.rotate(-0.28);
      ctx.fillText('✈️', 0, 0);
    }
    ctx.restore();
  }

  let activeRoundId = null;
  let watchAbort = null;
  let cashingOut = false;

  function syncChipsDisplay(val) {
    chips = Math.max(0, Math.floor(Number.isFinite(val) ? val : chips));
    const txt = `🪙 ${chips.toLocaleString('es-ES')}`;
    if (lobbyChipsEl) lobbyChipsEl.textContent = `${txt} fichas`;
    if (chipsBadge) chipsBadge.textContent = txt;
    if (bestBadge) bestBadge.textContent = `Máx: ${bestMult.toFixed(2)}x`;
    if (btnRefill) btnRefill.classList.toggle('hidden', chips >= 10);
  }

  window.addEventListener('dg-wallet-change', (e) => {
    if (e.detail && Number.isFinite(e.detail.chips)) {
      syncChipsDisplay(e.detail.chips);
      if (phase !== 'flying') updateActionBtn();
    }
  });

  function triggerCrash(serverCrashAt, elapsedSec) {
    if (phase === 'crashed') return;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    if (watchAbort) { watchAbort.abort(); watchAbort = null; }

    crashAt = Number(serverCrashAt) || currentMult;
    currentMult = crashAt;
    phase = 'crashed';
    activeRoundId = null;
    history.unshift(crashAt);
    if (history.length > 14) history.pop();
    renderHistory();
    multEl.textContent = `${crashAt.toFixed(2)}x`;
    if (!cashedOut) {
      multEl.className = 'vl-mult crashed';
      statusEl.textContent = `💥 ¡Se estrelló en ${crashAt.toFixed(2)}x! Perdiste 🪙 ${activeBet}`;
      if (window.DGSfx) window.DGSfx.error();
    } else {
      statusEl.textContent = `💥 Se estrelló en ${crashAt.toFixed(2)}x · ¡Tú ya habías cobrado!`;
    }
    drawScene(Math.max(0.2, elapsedSec || (Math.log(Math.max(1.01, crashAt)) / 0.15)), true);
    updateActionBtn();
  }

  async function cashOut(autoTarget) {
    if (phase !== 'flying' || cashedOut || cashingOut || !activeRoundId) return;
    cashingOut = true;
    const roundId = activeRoundId;

    const res = window.DGWallet
      ? await window.DGWallet.cashoutVuelo({ roundId, autoTarget })
      : null;
    cashingOut = false;

    if (!res || !res.ok) return;

    if (res.crashed || !res.cashedOut) {
      const elapsedSec = Math.max(0, (performance.now() - flightStartMs) / 1000);
      syncChipsDisplay(res.chips);
      triggerCrash(res.crashAt, elapsedSec);
      return;
    }

    cashedOut = true;
    const cashMult = Number(res.mult) || currentMult;
    const win = Number(res.payout) || 0;
    syncChipsDisplay(res.chips);
    if (window.DGWallet && window.DGWallet.showCoinToast) {
      window.DGWallet.showCoinToast(`+🪙 ${win.toLocaleString('es-ES')} (${cashMult.toFixed(2)}x)`, true);
    }
    if (cashMult > bestMult) {
      bestMult = cashMult;
      localStorage.setItem('dg_vuelo_best', bestMult.toFixed(2));
      if (bestBadge) bestBadge.textContent = `Máx: ${bestMult.toFixed(2)}x`;
    }
    multEl.className = 'vl-mult cashed';
    statusEl.textContent = `✅ ¡Retiraste en ${cashMult.toFixed(2)}x! (+🪙 ${win.toLocaleString('es-ES')})`;
    updateActionBtn();
    if (window.DGSfx) window.DGSfx.win();
    if (window.DGConfetti) window.DGConfetti();

    const pName = ((nameInput ? nameInput.value : '') || getSavedName()).trim().slice(0, 22);
    if (pName) {
      localStorage.setItem('dg_player_name', pName);
      fetch('/api/leaderboard/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ game: 'vuelo', name: pName, score: chips })
      }).catch(() => {});
    }
  }

  async function startFlight() {
    const bet = Math.max(1, Math.min(chips, Math.floor(betAmount)));
    if (phase === 'flying' || bet < 1 || bet > chips) return;

    btnAction.disabled = true;
    btnAction.textContent = '⏳ Despegando...';

    const pName = ((nameInput ? nameInput.value : '') || getSavedName()).trim().slice(0, 22);
    const res = window.DGWallet
      ? await window.DGWallet.startVuelo({ stake: bet, name: pName })
      : null;

    if (!res || !res.ok) {
      statusEl.textContent = `❌ ${(res && res.error) || 'No se pudo iniciar el vuelo.'}`;
      if (window.DGWallet) syncChipsDisplay(window.DGWallet.chips);
      updateActionBtn();
      return;
    }

    activeBet = res.stake;
    activeRoundId = res.roundId;
    syncChipsDisplay(res.chips);
    phase = 'flying';
    cashedOut = false;
    cashingOut = false;
    currentMult = 1.00;
    flightStartMs = performance.now();
    multEl.className = 'vl-mult';
    multEl.textContent = '1.00x';
    statusEl.textContent = `En vuelo · Apuesta 🪙 ${activeBet}`;
    updateActionBtn();
    if (window.DGSfx) window.DGSfx.play();

    // Single lightweight server watch that resolves at exact crash moment (crashAt stays hidden until crash!)
    if (watchAbort) watchAbort.abort();
    watchAbort = new AbortController();
    const myRoundId = activeRoundId;
    window.DGWallet.watchVuelo(myRoundId, watchAbort.signal)
      .then((watchRes) => {
        if (activeRoundId !== myRoundId || phase !== 'flying') return;
        const applyCrash = () => {
          if (activeRoundId !== myRoundId || phase !== 'flying') return;
          const elapsedSec = Math.max(0, (performance.now() - flightStartMs) / 1000);
          triggerCrash((watchRes && watchRes.crashAt) || currentMult, elapsedSec);
        };
        // If cashOut is in-flight, wait briefly so cashout completes first!
        if (cashingOut) setTimeout(applyCrash, 320);
        else applyCrash();
      })
      .catch(() => {});

    const autoTarget = autoCheck.checked ? Math.max(1.1, parseFloat(autoInput.value) || 2.0) : Infinity;

    function tick(now) {
      if (phase !== 'flying' || activeRoundId !== myRoundId) return;
      const elapsedSec = Math.max(0, (now - flightStartMs) / 1000);
      currentMult = Math.min(50, Math.floor(Math.exp(0.15 * elapsedSec) * 100) / 100);

      if (!cashedOut && !cashingOut && currentMult >= autoTarget) {
        cashOut(autoTarget);
      }

      multEl.textContent = `${currentMult.toFixed(2)}x`;
      drawScene(elapsedSec, false);
      updateActionBtn();
      rafId = requestAnimationFrame(tick);
    }

    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(tick);
  }

  btnAction.addEventListener('click', () => {
    if (phase === 'flying') cashOut();
    else startFlight();
  });

  document.querySelectorAll('.vl-chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (phase === 'flying') return;
      const v = btn.dataset.stake;
      if (v === 'half') betAmount = Math.max(10, Math.floor(betAmount / 2));
      else if (v === 'double') betAmount = Math.min(chips || 50, Math.max(10, betAmount * 2));
      else if (v === 'max') betAmount = Math.max(10, chips);
      else betAmount = Number(v) || 50;
      document.querySelectorAll('.vl-chip-btn').forEach((b) => b.classList.toggle('active', b === btn));
      updateActionBtn();
    });
  });

  btnRefill.addEventListener('click', async () => {
    if (chips >= 10 || !window.DGWallet) return;
    const pName = ((nameInput ? nameInput.value : '') || getSavedName()).trim().slice(0, 22);
    const res = await window.DGWallet.refill(pName);
    if (res && res.ok) {
      syncChipsDisplay(res.chips);
      updateActionBtn();
    }
  });

  document.getElementById('btn-play').addEventListener('click', () => {
    const v = nameInput ? nameInput.value.trim().slice(0, 22) : '';
    if (v) {
      localStorage.setItem('dg_player_name', v);
      if (window.DGWallet) window.DGWallet.sync(v);
    }
    lobbyView.classList.add('hidden');
    gameView.classList.remove('hidden');
    if (window.DGWallet) syncChipsDisplay(window.DGWallet.chips);
    renderHistory();
    drawScene(0, false);
    updateActionBtn();
  });

  document.getElementById('btn-back-lobby').addEventListener('click', () => {
    if (rafId) cancelAnimationFrame(rafId);
    if (watchAbort) { watchAbort.abort(); watchAbort = null; }
    phase = 'idle';
    activeRoundId = null;
    gameView.classList.add('hidden');
    lobbyView.classList.remove('hidden');
    if (window.DGWallet) syncChipsDisplay(window.DGWallet.chips);
  });
})();
