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
    const usable = Math.max(120, trackEl.clientWidth - 76);
    horses.forEach((h, idx) => {
      const el = document.getElementById(`cb-runner-${idx}`);
      if (el) el.style.left = `${28 + (h.pos / 100) * usable}px`;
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

  function runRace() {
    const bet = effectiveStake();
    if (racing || bet < 1 || bet > chips) return;

    chips -= bet;
    saveChips();
    racing = true;
    resultEl.classList.add('hidden');
    horses.forEach((h) => { h.pos = 0; h.burst = 0; });
    renderTrack();
    renderBetCards();
    if (window.DGSfx) window.DGSfx.play();

    let winnerIdx = -1;
    let lastTs = performance.now();

    function step(now) {
      const dt = Math.min(40, now - lastTs) / 1000;
      lastTs = now;

      for (let i = 0; i < horses.length; i++) {
        const h = horses[i];
        if (Math.random() < 0.08) h.burst = (Math.random() - 0.35) * 9;
        const speed = (13.5 * h.strength) + h.burst + (Math.random() * 6.5);
        h.pos = Math.min(100, h.pos + Math.max(3, speed) * dt);
        if (h.pos >= 100 && winnerIdx === -1) winnerIdx = i;
      }

      updateRunnerPositions();

      if (winnerIdx === -1) {
        requestAnimationFrame(step);
      } else {
        finishRace(winnerIdx, bet);
      }
    }

    requestAnimationFrame(step);
  }

  function finishRace(winnerIdx, bet) {
    racing = false;
    const winner = horses[winnerIdx];
    const won = winnerIdx === pickedIdx;
    document.querySelectorAll('.cb-runner').forEach((el) => el.classList.remove('gallop'));

    if (won) {
      const payout = Math.round(bet * winner.odds);
      chips += payout;
      saveChips();
      resultEl.className = 'cb-result win';
      resultEl.textContent = `🏆 ¡Ganó #${winner.num} ${winner.name} (${winner.odds.toFixed(1)}x)! Cobraste +🪙 ${payout} fichas`;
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
      resultEl.textContent = `🐎 Ganó #${winner.num} ${winner.name} (${winner.odds.toFixed(1)}x) · Perdiste 🪙 ${bet} fichas`;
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
  btnRefill.addEventListener('click', () => {
    if (chips < 10) {
      chips += 500;
      saveChips();
      renderBetCards();
    }
  });

  document.getElementById('btn-play').addEventListener('click', () => {
    const v = nameInput ? nameInput.value.trim().slice(0, 22) : '';
    if (v) localStorage.setItem('dg_player_name', v);
    lobbyView.classList.add('hidden');
    gameView.classList.remove('hidden');
    generateRaceLineup();
  });

  document.getElementById('btn-back-lobby').addEventListener('click', () => {
    racing = false;
    gameView.classList.add('hidden');
    lobbyView.classList.remove('hidden');
    saveChips();
  });
})();
