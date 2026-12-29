(() => {
  'use strict';

  const CHIPS_KEY = 'dg_chips';
  const HORSE_POOL = [
    { name: 'Relámpago', color: '#ef4444' },
    { name: 'Trueno Azul', color: '#3b82f6' },
    { name: 'Oro Puro', color: '#eab308' },
    { name: 'Sombra Negra', color: '#8b5cf6' },
    { name: 'Tornado Verde', color: '#10b981' },
    { name: 'Furia Rosa', color: '#ec4899' },
    { name: 'Cometa', color: '#f97316' },
    { name: 'Centella', color: '#06b6d4' },
    { name: 'Imperial', color: '#a855f7' },
    { name: 'Huracán', color: '#f43f5e' }
  ];
  const NAME_KEYS = [
    'dg_player_name', 'catan_name', 'scrabble_name', 'gf_name',
    'cuatro_name', 'ajedrez_name', 'go_name', 'dibuja_name',
    'flota_name', 'cartas_name', 'filtro_name', 'brote_name'
  ];

  const lobbyView = document.getElementById('lobby-view');
  const gameView = document.getElementById('game-view');
  const nameInput = document.getElementById('cb-player-name');
  const lobbyChipsEl = document.getElementById('cb-lobby-chips');
  const chipsBadge = document.getElementById('cb-chips-badge');
  const raceBadge = document.getElementById('cb-race-badge');
  const trackEl = document.getElementById('cb-track');
  const gridEl = document.getElementById('cb-horses-grid');
  const resultEl = document.getElementById('cb-result');
  const btnStart = document.getElementById('btn-start-race');
  const btnRefill = document.getElementById('btn-refill');

  let chips = parseInt(localStorage.getItem(CHIPS_KEY) || '', 10);
  if (!Number.isFinite(chips) || chips < 0) chips = 1000;
  let stake = 50;
  let raceNum = 1;
  let horses = [];
  let pickedIdx = 0;
  let racing = false;

  function saveChips() {
    chips = Math.max(0, Math.floor(chips));
    localStorage.setItem(CHIPS_KEY, String(chips));
    const txt = `🪙 ${chips.toLocaleString('es-ES')}`;
    if (lobbyChipsEl) lobbyChipsEl.textContent = `${txt} fichas`;
    if (chipsBadge) chipsBadge.textContent = txt;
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

  function generateRaceLineup() {
    const shuffled = [...HORSE_POOL].sort(() => Math.random() - 0.5).slice(0, 6);
    // Assign realistic strengths -> convert to fair odds between 2.1x and 11.5x
    const strengths = [1.08, 1.04, 1.0, 0.96, 0.92, 0.87].sort(() => Math.random() - 0.5);
    const weights = strengths.map((s) => Math.pow(s, 7));
    const sumW = weights.reduce((a, b) => a + b, 0);

    horses = shuffled.map((h, i) => {
      const prob = weights[i] / sumW;
      const odds = Math.max(1.9, Math.min(12.0, Math.round((0.94 / prob) * 10) / 10));
      return {
        num: i + 1,
        name: h.name,
        color: h.color,
        strength: strengths[i],
        odds,
        pos: 0 // 0..100
      };
    });
    pickedIdx = 0;
    raceBadge.textContent = `Carrera #${raceNum}`;
    renderTrack();
    renderBetCards();
  }

  function effectiveStake() {
    if (stake === 'all') return chips;
    return Math.min(chips, Number(stake) || 50);
  }

  function renderTrack() {
    trackEl.innerHTML = '';
    horses.forEach((h, idx) => {
      const lane = document.createElement('div');
      lane.className = `cb-lane${idx === pickedIdx ? ' picked' : ''}`;
      lane.innerHTML = `
        <span class="cb-lane-num" style="background:${h.color}">${h.num}</span>
        <span class="cb-lane-name">${h.name} (${h.odds.toFixed(1)}x)</span>
        <span class="cb-runner${racing ? ' gallop' : ''}" id="cb-runner-${idx}">🐎</span>
      `;
      trackEl.appendChild(lane);
    });
    updateRunnerPositions();
  }

  function updateRunnerPositions() {
    const usable = Math.max(120, trackEl.clientWidth - 82);
    horses.forEach((h, idx) => {
      const el = document.getElementById(`cb-runner-${idx}`);
      if (el) el.style.left = `${32 + (h.pos / 100) * usable}px`;
    });
  }

  function renderBetCards() {
    const bet = effectiveStake();
    gridEl.innerHTML = '';
    horses.forEach((h, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `cb-horse-card${idx === pickedIdx ? ' selected' : ''}`;
      card.disabled = racing;
      const payout = Math.round(bet * h.odds);
      card.innerHTML = `
        <div class="cb-hc-top">
          <span class="cb-hc-num" style="background:${h.color}">#${h.num}</span>
          <span class="cb-hc-odds">${h.odds.toFixed(1)}x</span>
        </div>
        <div class="cb-hc-name">${h.name}</div>
        <div class="cb-hc-pay">Paga: 🪙 ${payout}</div>
      `;
      card.addEventListener('click', () => {
        if (racing) return;
        pickedIdx = idx;
        renderTrack();
        renderBetCards();
      });
      gridEl.appendChild(card);
    });
    btnStart.disabled = racing || chips < 1;
    btnStart.textContent = racing
      ? '🐎 ¡Carrera en curso!'
      : `🏁 Apostar 🪙 ${bet} a #${horses[pickedIdx].num} ${horses[pickedIdx].name}`;
  }

  function syncChipsDisplay(val) {
    chips = Math.max(0, Math.floor(Number.isFinite(val) ? val : chips));
    const txt = `🪙 ${chips.toLocaleString('es-ES')}`;
    if (lobbyChipsEl) lobbyChipsEl.textContent = `${txt} fichas`;
    if (chipsBadge) chipsBadge.textContent = txt;
    if (btnRefill) btnRefill.classList.toggle('hidden', chips >= 10);
  }

  window.addEventListener('dg-wallet-change', (e) => {
    if (!racing && e.detail && Number.isFinite(e.detail.chips)) {
      syncChipsDisplay(e.detail.chips);
      if (horses.length) renderBetCards();
    }
  });

  async function runRace() {
    const bet = effectiveStake();
    if (racing || bet < 1 || bet > chips) return;

    racing = true;
    btnStart.disabled = true;
    btnStart.textContent = '⏳ Validando apuesta...';
    resultEl.classList.add('hidden');

    const pName = ((nameInput ? nameInput.value : '') || getSavedName()).trim().slice(0, 22);
    const res = window.DGWallet
      ? await window.DGWallet.betCaballos({
          stake: bet,
          horseIdx: pickedIdx,
          oddsList: horses.map((h) => h.odds),
          name: pName
        })
      : null;

    if (!res || !res.ok) {
      racing = false;
      resultEl.className = 'cb-result lose';
      resultEl.textContent = `❌ ${(res && res.error) || 'Error al validar la apuesta.'}`;
      resultEl.classList.remove('hidden');
      if (window.DGWallet) syncChipsDisplay(window.DGWallet.chips);
      renderBetCards();
      return;
    }

    // Visually deduct stake while horses run; final signed balance applies at finish line
    syncChipsDisplay(Math.max(0, chips - bet));
    horses.forEach((h) => { h.pos = 0; h.burst = 0; });
    renderTrack();
    renderBetCards();
    if (window.DGSfx) window.DGSfx.play();

    const targetWinner = res.winnerIdx;
    // Assign scripted finish targets so the server-chosen winner crosses 100 first with realistic drama
    const finishTargets = horses.map((_, i) => (i === targetWinner ? 100 : 84 + Math.random() * 13));
    const raceDurationSec = 4.6 + Math.random() * 1.1;
    const startTs = performance.now();

    function step(now) {
      const t = Math.min(1, (now - startTs) / (raceDurationSec * 1000));
      for (let i = 0; i < horses.length; i++) {
        const h = horses[i];
        // Smooth organic surge wave that fades to 0 at t=1 so targetWinner finishes cleanly at 100
        const wave = Math.sin(t * Math.PI * (3 + (i % 3))) * Math.sin(t * Math.PI) * 4.5;
        const base = finishTargets[i] * Math.pow(t, 0.94);
        h.pos = Math.max(0, Math.min(i === targetWinner ? 100 : 97.5, base + wave));
      }
      if (t >= 1) {
        horses[targetWinner].pos = 100;
      }

      updateRunnerPositions();

      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        finishRace(res);
      }
    }

    requestAnimationFrame(step);
  }

  function finishRace(res) {
    racing = false;
    const winner = horses[res.winnerIdx];
    document.querySelectorAll('.cb-runner').forEach((el) => el.classList.remove('gallop'));

    // Apply exact server-signed balance
    syncChipsDisplay(res.chips);

    if (res.won) {
      resultEl.className = 'cb-result win';
      resultEl.textContent = `🏆 ¡Ganó #${winner.num} ${winner.name} (${winner.odds.toFixed(1)}x)! Cobraste +🪙 ${res.payout} fichas`;
      if (window.DGWallet && window.DGWallet.showCoinToast) {
        window.DGWallet.showCoinToast(`+🪙 ${res.payout.toLocaleString('es-ES')} ¡Ganaste!`, true);
      }
      if (window.DGSfx) window.DGSfx.win();
      if (window.DGConfetti) window.DGConfetti();

      const pName = ((nameInput ? nameInput.value : '') || getSavedName()).trim().slice(0, 22);
      if (pName) {
        localStorage.setItem('dg_player_name', pName);
        fetch('/api/leaderboard/score', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ game: 'caballos', name: pName, score: chips })
        }).catch(() => {});
      }
    } else {
      resultEl.className = 'cb-result lose';
      resultEl.textContent = `🐎 Ganó #${winner.num} ${winner.name} (${winner.odds.toFixed(1)}x) · Perdiste 🪙 ${res.stake} fichas`;
      if (window.DGSfx) window.DGSfx.error();
    }
    resultEl.classList.remove('hidden');

    setTimeout(() => {
      if (!racing) {
        raceNum += 1;
        generateRaceLineup();
      }
    }, 2400);
  }

  document.querySelectorAll('.cb-chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (racing) return;
      stake = btn.dataset.stake === 'all' ? 'all' : Number(btn.dataset.stake);
      document.querySelectorAll('.cb-chip-btn').forEach((b) => b.classList.toggle('active', b === btn));
      renderBetCards();
    });
  });

  btnStart.addEventListener('click', runRace);
  btnRefill.addEventListener('click', async () => {
    if (chips >= 10 || !window.DGWallet) return;
    const pName = ((nameInput ? nameInput.value : '') || getSavedName()).trim().slice(0, 22);
    const res = await window.DGWallet.refill(pName);
    if (res && res.ok) {
      syncChipsDisplay(res.chips);
      renderBetCards();
    }
  });

  document.getElementById('btn-play').addEventListener('click', () => {
    const v = nameInput ? nameInput.value.trim().slice(0, 22) : '';
    if (v) {
      localStorage.setItem('dg_player_name', v);
      if (window.DGWallet && v !== window.DGWallet.name) window.DGWallet.sync(v);
    }
    lobbyView.classList.add('hidden');
    gameView.classList.remove('hidden');
    if (window.DGWallet) syncChipsDisplay(window.DGWallet.chips);
    generateRaceLineup();
  });

  document.getElementById('btn-back-lobby').addEventListener('click', () => {
    racing = false;
    gameView.classList.add('hidden');
    lobbyView.classList.remove('hidden');
    if (window.DGWallet) syncChipsDisplay(window.DGWallet.chips);
  });
})();
