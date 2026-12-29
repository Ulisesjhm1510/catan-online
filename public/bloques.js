(() => {
  'use strict';

  const SIZE = 8;
  const COLORS = ['#38bdf8', '#f59e0b', '#ec4899', '#10b981', '#a855f7', '#ef4444', '#eab308'];
  const SHAPES = [
    [[0, 0]],
    [[0, 0], [0, 1]],
    [[0, 0], [1, 0]],
    [[0, 0], [0, 1], [0, 2]],
    [[0, 0], [1, 0], [2, 0]],
    [[0, 0], [0, 1], [1, 0], [1, 1]], // 2x2
    [[0, 0], [0, 1], [0, 2], [0, 3]],
    [[0, 0], [1, 0], [2, 0], [3, 0]],
    [[0, 0], [1, 0], [1, 1]], // small L
    [[0, 0], [0, 1], [1, 0]],
    [[0, 0], [0, 1], [1, 1]],
    [[0, 1], [1, 0], [1, 1]],
    [[0, 0], [1, 0], [2, 0], [2, 1]], // L
    [[0, 0], [0, 1], [0, 2], [1, 0]],
    [[0, 0], [0, 1], [0, 2], [1, 1]], // T
    [[0, 0], [1, 0], [2, 0], [1, 1]],
    [[0, 0], [0, 1], [1, 1], [1, 2]], // Z
    [[0, 1], [0, 2], [1, 0], [1, 1]], // S
    [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]] // 3x3
  ];

  const NAME_KEYS = [
    'dg_player_name', 'catan_name', 'scrabble_name', 'gf_name',
    'cuatro_name', 'ajedrez_name', 'go_name', 'dibuja_name',
    'flota_name', 'cartas_name', 'filtro_name', 'brote_name'
  ];

  const lobbyView = document.getElementById('lobby-view');
  const gameView = document.getElementById('game-view');
  const nameInput = document.getElementById('bl-player-name');
  const boardEl = document.getElementById('bl-board');
  const trayEl = document.getElementById('bl-tray');
  const scoreBadge = document.getElementById('bl-score-badge');
  const bestBadge = document.getElementById('bl-best-badge');
  const comboBadge = document.getElementById('bl-combo-badge');
  const modal = document.getElementById('bl-modal');
  const mScore = document.getElementById('bl-m-score');
  const mSub = document.getElementById('bl-m-sub');

  let grid = [];
  let tray = [];
  let selectedIdx = -1;
  let score = 0;
  let best = parseInt(localStorage.getItem('dg_bloques_best') || '0', 10) || 0;
  let combo = 0;
  let gameOver = false;
  let hoverAnchor = null;

  function getSavedName() {
    for (const k of NAME_KEYS) {
      const v = (localStorage.getItem(k) || '').trim();
      if (v) return v.slice(0, 22);
    }
    return '';
  }
  const initName = getSavedName();
  if (initName && nameInput) nameInput.value = initName;

  function randomPiece() {
    const cells = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    const color = COLORS[Math.floor(Math.random() * COLORS.length)];
    return { cells, color, used: false };
  }

  function refillTray() {
    tray = [randomPiece(), randomPiece(), randomPiece()];
    selectedIdx = 0;
  }

  function canPlace(piece, r0, c0) {
    if (!piece || piece.used) return false;
    for (const [dr, dc] of piece.cells) {
      const r = r0 + dr;
      const c = c0 + dc;
      if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) return false;
      if (grid[r][c]) return false;
    }
    return true;
  }

  function anyMoveAvailable() {
    for (const piece of tray) {
      if (piece.used) continue;
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          if (canPlace(piece, r, c)) return true;
        }
      }
    }
    return false;
  }

  function startGame() {
    grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
    score = 0;
    combo = 0;
    gameOver = false;
    hoverAnchor = null;
    modal.classList.add('hidden');
    comboBadge.classList.add('hidden');
    refillTray();
    render();
  }

  function placeSelectedAt(r0, c0) {
    if (gameOver || selectedIdx < 0) return;
    const piece = tray[selectedIdx];
    if (!canPlace(piece, r0, c0)) {
      if (window.DGSfx) window.DGSfx.error();
      return;
    }
    for (const [dr, dc] of piece.cells) {
      grid[r0 + dr][c0 + dc] = piece.color;
    }
    piece.used = true;
    score += piece.cells.length * 10;

    // Check full rows and columns
    const fullRows = [];
    const fullCols = [];
    for (let r = 0; r < SIZE; r++) {
      if (grid[r].every((v) => v !== null)) fullRows.push(r);
    }
    for (let c = 0; c < SIZE; c++) {
      let all = true;
      for (let r = 0; r < SIZE; r++) if (!grid[r][c]) { all = false; break; }
      if (all) fullCols.push(c);
    }

    const lines = fullRows.length + fullCols.length;
    if (lines > 0) {
      combo += 1;
      const bonus = lines * 100 * combo;
      score += bonus;
      for (const r of fullRows) for (let c = 0; c < SIZE; c++) grid[r][c] = null;
      for (const c of fullCols) for (let r = 0; r < SIZE; r++) grid[r][c] = null;
      comboBadge.textContent = `🔥 Combo ×${combo} (+${bonus})`;
      comboBadge.classList.remove('hidden');
      if (window.DGSfx) window.DGSfx.turn();
    } else {
      combo = 0;
      comboBadge.classList.add('hidden');
      if (window.DGSfx) window.DGSfx.play();
    }

    if (score > best) {
      best = score;
      localStorage.setItem('dg_bloques_best', String(best));
    }

    if (tray.every((p) => p.used)) {
      refillTray();
    } else {
      selectedIdx = tray.findIndex((p) => !p.used);
    }
    hoverAnchor = null;
    render();

    if (!anyMoveAvailable()) {
      triggerGameOver();
    }
  }

  function triggerGameOver() {
    gameOver = true;
    if (window.DGSfx) window.DGSfx.error();
    mScore.textContent = `${score} pts`;
    mSub.textContent = `Récord personal: ${best} pts`;
    modal.classList.remove('hidden');

    const pName = ((nameInput ? nameInput.value : '') || getSavedName()).trim().slice(0, 22);
    if (pName && score > 0) {
      localStorage.setItem('dg_player_name', pName);
      fetch('/api/leaderboard/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ game: 'bloques', name: pName, score })
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((res) => {
          if (res && res.ok) mSub.textContent = `Récord: ${best} pts · ✅ Guardado en ranking semanal`;
        })
        .catch(() => {});
    }
  }

  function render() {
    scoreBadge.textContent = `Pts: ${score}`;
    bestBadge.textContent = `Récord: ${best}`;

    const previewSet = new Set();
    let previewOk = false;
    if (hoverAnchor && selectedIdx >= 0 && tray[selectedIdx] && !tray[selectedIdx].used) {
      previewOk = canPlace(tray[selectedIdx], hoverAnchor.r, hoverAnchor.c);
      for (const [dr, dc] of tray[selectedIdx].cells) {
        const rr = hoverAnchor.r + dr;
        const cc = hoverAnchor.c + dc;
        if (rr >= 0 && rr < SIZE && cc >= 0 && cc < SIZE) previewSet.add(`${rr},${cc}`);
      }
    }

    boardEl.innerHTML = '';
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const cell = document.createElement('div');
        cell.className = 'bl-cell';
        if (grid[r][c]) {
          cell.classList.add('filled');
          cell.style.background = grid[r][c];
        }
        if (previewSet.has(`${r},${c}`)) {
          cell.classList.add(previewOk ? 'preview-ok' : 'preview-bad');
        }
        cell.addEventListener('pointerenter', () => {
          if (selectedIdx >= 0) { hoverAnchor = { r, c }; render(); }
        });
        cell.addEventListener('click', () => placeSelectedAt(r, c));
        boardEl.appendChild(cell);
      }
    }

    trayEl.innerHTML = '';
    tray.forEach((piece, idx) => {
      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = `bl-piece-slot${idx === selectedIdx && !piece.used ? ' selected' : ''}${piece.used ? ' used' : ''}`;
      if (!piece.used) {
        const maxR = Math.max(...piece.cells.map(([r]) => r)) + 1;
        const maxC = Math.max(...piece.cells.map(([, c]) => c)) + 1;
        const mini = document.createElement('div');
        mini.className = 'bl-mini-grid';
        mini.style.gridTemplateColumns = `repeat(${maxC}, 15px)`;
        const set = new Set(piece.cells.map(([r, c]) => `${r},${c}`));
        for (let r = 0; r < maxR; r++) {
          for (let c = 0; c < maxC; c++) {
            const mc = document.createElement('span');
            mc.className = `bl-mini-cell${set.has(`${r},${c}`) ? '' : ' empty'}`;
            if (set.has(`${r},${c}`)) mc.style.background = piece.color;
            mini.appendChild(mc);
          }
        }
        slot.appendChild(mini);
        slot.addEventListener('click', () => {
          selectedIdx = idx;
          hoverAnchor = null;
          render();
        });
      }
      trayEl.appendChild(slot);
    });
  }

  document.getElementById('btn-play').addEventListener('click', () => {
    const v = nameInput ? nameInput.value.trim().slice(0, 22) : '';
    if (v) localStorage.setItem('dg_player_name', v);
    lobbyView.classList.add('hidden');
    gameView.classList.remove('hidden');
    startGame();
  });
  document.getElementById('btn-restart').addEventListener('click', startGame);
  document.getElementById('btn-modal-retry').addEventListener('click', startGame);
  const goLobby = () => {
    modal.classList.add('hidden');
    gameView.classList.add('hidden');
    lobbyView.classList.remove('hidden');
  };
  document.getElementById('btn-back-lobby').addEventListener('click', goLobby);
  document.getElementById('btn-modal-lobby').addEventListener('click', goLobby);
})();
