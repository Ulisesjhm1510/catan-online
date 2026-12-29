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
  let cellEls = [];
  let tray = [];
  let selectedIdx = -1;
  let score = 0;
  let best = parseInt(localStorage.getItem('dg_bloques_best') || '0', 10) || 0;
  let combo = 0;
  let gameOver = false;
  let hoverAnchor = null;
  let dragState = null;

  function getSavedName() {
    for (const k of NAME_KEYS) {
      const v = (localStorage.getItem(k) || '').trim();
      if (v) return v.slice(0, 22);
    }
    return '';
  }
  const initName = getSavedName();
  if (initName && nameInput) nameInput.value = initName;

  function pieceBounds(piece) {
    let maxR = 0;
    let maxC = 0;
    for (const [r, c] of piece.cells) {
      if (r > maxR) maxR = r;
      if (c > maxC) maxC = c;
    }
    return { rows: maxR + 1, cols: maxC + 1 };
  }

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

  // Build the 8x8 board cells ONCE so hover/preview updates never destroy DOM nodes mid-tap!
  function ensureBoardBuilt() {
    if (cellEls.length === SIZE) return;
    boardEl.innerHTML = '';
    cellEls = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const cell = document.createElement('div');
        cell.className = 'bl-cell';
        cell.dataset.r = String(r);
        cell.dataset.c = String(c);
        cell.addEventListener('pointerenter', (e) => {
          if (e.pointerType === 'mouse' && !dragState && selectedIdx >= 0) {
            hoverAnchor = { r, c };
            updateBoardCells();
          }
        });
        cell.addEventListener('click', () => {
          if (dragState) return;
          placeSelectedAt(r, c);
        });
        boardEl.appendChild(cell);
        cellEls[r][c] = cell;
      }
    }
    boardEl.addEventListener('pointerleave', () => {
      if (!dragState && hoverAnchor) {
        hoverAnchor = null;
        updateBoardCells();
      }
    });
  }

  function startGame() {
    cleanupDrag();
    ensureBoardBuilt();
    grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
    score = 0;
    combo = 0;
    gameOver = false;
    hoverAnchor = null;
    modal.classList.add('hidden');
    comboBadge.classList.add('hidden');
    refillTray();
    renderAll();
  }

  function placeSelectedAt(r0, c0) {
    if (gameOver || selectedIdx < 0) return false;
    const piece = tray[selectedIdx];
    if (!canPlace(piece, r0, c0)) {
      if (window.DGSfx) window.DGSfx.error();
      return false;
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
      for (const r of fullRows) {
        for (let c = 0; c < SIZE; c++) {
          grid[r][c] = null;
          flashCell(r, c);
        }
      }
      for (const c of fullCols) {
        for (let r = 0; r < SIZE; r++) {
          grid[r][c] = null;
          flashCell(r, c);
        }
      }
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
    renderAll();

    if (!anyMoveAvailable()) {
      triggerGameOver();
    }
    return true;
  }

  function flashCell(r, c) {
    const el = cellEls[r] && cellEls[r][c];
    if (!el) return;
    el.classList.remove('clearing');
    void el.offsetWidth;
    el.classList.add('clearing');
  }

  function triggerGameOver() {
    gameOver = true;
    cleanupDrag();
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

  function updateBoardCells() {
    if (cellEls.length !== SIZE) return;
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

    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const cell = cellEls[r][c];
        const color = grid[r][c];
        cell.classList.toggle('filled', Boolean(color));
        cell.style.background = color || '';
        const isPreview = previewSet.has(`${r},${c}`);
        cell.classList.toggle('preview-ok', isPreview && previewOk);
        cell.classList.toggle('preview-bad', isPreview && !previewOk);
      }
    }
  }

  function renderTray() {
    trayEl.innerHTML = '';
    tray.forEach((piece, idx) => {
      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = `bl-piece-slot${idx === selectedIdx && !piece.used ? ' selected' : ''}${piece.used ? ' used' : ''}`;
      if (!piece.used) {
        const { rows, cols } = pieceBounds(piece);
        const mini = document.createElement('div');
        mini.className = 'bl-mini-grid';
        mini.style.gridTemplateColumns = `repeat(${cols}, 15px)`;
        const set = new Set(piece.cells.map(([r, c]) => `${r},${c}`));
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const mc = document.createElement('span');
            mc.className = `bl-mini-cell${set.has(`${r},${c}`) ? '' : ' empty'}`;
            if (set.has(`${r},${c}`)) mc.style.background = piece.color;
            mini.appendChild(mc);
          }
        }
        slot.appendChild(mini);
        slot.addEventListener('pointerdown', (e) => beginPiecePointer(e, idx, slot));
      }
      trayEl.appendChild(slot);
    });
  }

  function renderAll() {
    scoreBadge.textContent = `Pts: ${score}`;
    bestBadge.textContent = `Récord: ${best}`;
    updateBoardCells();
    renderTray();
  }

  // ===== Drag-and-Drop (Touch + Mouse) + Tap-to-Select =====
  function cleanupDrag() {
    if (!dragState) return;
    if (dragState.ghost && dragState.ghost.parentNode) {
      dragState.ghost.parentNode.removeChild(dragState.ghost);
    }
    if (dragState.slotEl) {
      dragState.slotEl.classList.remove('dragging-source');
    }
    window.removeEventListener('pointermove', onDragMove);
    window.removeEventListener('pointerup', onDragEnd);
    window.removeEventListener('pointercancel', onDragCancel);
    dragState = null;
  }

  function createDragGhost(piece) {
    const rect = boardEl.getBoundingClientRect();
    const cellSize = Math.max(24, (rect.width - (SIZE - 1) * 3) / SIZE);
    const { rows, cols } = pieceBounds(piece);
    const ghost = document.createElement('div');
    ghost.className = 'bl-drag-ghost';
    ghost.style.gridTemplateColumns = `repeat(${cols}, ${cellSize}px)`;
    ghost.style.gridTemplateRows = `repeat(${rows}, ${cellSize}px)`;
    const set = new Set(piece.cells.map(([r, c]) => `${r},${c}`));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const gc = document.createElement('div');
        const filled = set.has(`${r},${c}`);
        gc.className = `bl-ghost-cell${filled ? '' : ' empty'}`;
        if (filled) gc.style.background = piece.color;
        ghost.appendChild(gc);
      }
    }
    document.body.appendChild(ghost);
    return {
      ghost,
      cellSize,
      width: cols * cellSize + (cols - 1) * 3,
      height: rows * cellSize + (rows - 1) * 3
    };
  }

  function computeAnchorFromPoint(clientX, clientY, piece, ghostW, ghostH, liftY) {
    const rect = boardEl.getBoundingClientRect();
    const step = (rect.width + 3) / SIZE;
    const topLeftX = clientX - ghostW / 2;
    const topLeftY = clientY - liftY - ghostH / 2;
    const c0 = Math.round((topLeftX - rect.left) / step);
    const r0 = Math.round((topLeftY - rect.top) / step);
    const { rows, cols } = pieceBounds(piece);
    // Check if the piece overlaps the board area at all
    if (r0 + rows <= 0 || r0 >= SIZE || c0 + cols <= 0 || c0 >= SIZE) return null;
    return { r: r0, c: c0 };
  }

  function beginPiecePointer(e, idx, slotEl) {
    if (gameOver || !tray[idx] || tray[idx].used) return;
    if (e.button && e.button !== 0) return;
    e.preventDefault();

    selectedIdx = idx;
    hoverAnchor = null;
    // Highlight selected slot immediately without rebuilding tray during drag
    trayEl.querySelectorAll('.bl-piece-slot').forEach((el, i) => {
      el.classList.toggle('selected', i === idx);
    });
    updateBoardCells();

    const liftY = e.pointerType === 'touch' ? 72 : 12;
    dragState = {
      pointerId: e.pointerId,
      idx,
      slotEl,
      startX: e.clientX,
      startY: e.clientY,
      dragging: false,
      liftY,
      ghost: null,
      ghostW: 0,
      ghostH: 0
    };

    window.addEventListener('pointermove', onDragMove, { passive: false });
    window.addEventListener('pointerup', onDragEnd);
    window.addEventListener('pointercancel', onDragCancel);
  }

  function onDragMove(e) {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    if (!dragState.dragging && Math.hypot(dx, dy) >= 6) {
      dragState.dragging = true;
      const info = createDragGhost(tray[dragState.idx]);
      dragState.ghost = info.ghost;
      dragState.ghostW = info.width;
      dragState.ghostH = info.height;
      if (dragState.slotEl) dragState.slotEl.classList.add('dragging-source');
    }
    if (!dragState.dragging) return;
    e.preventDefault();

    const gx = e.clientX - dragState.ghostW / 2;
    const gy = e.clientY - dragState.liftY - dragState.ghostH / 2;
    dragState.ghost.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;

    const anchor = computeAnchorFromPoint(
      e.clientX,
      e.clientY,
      tray[dragState.idx],
      dragState.ghostW,
      dragState.ghostH,
      dragState.liftY
    );
    const changed =
      (!anchor && hoverAnchor) ||
      (anchor && (!hoverAnchor || hoverAnchor.r !== anchor.r || hoverAnchor.c !== anchor.c));
    if (changed) {
      hoverAnchor = anchor;
      updateBoardCells();
    }
  }

  function onDragEnd(e) {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    const wasDragging = dragState.dragging;
    const anchor = hoverAnchor;
    cleanupDrag();

    if (wasDragging) {
      if (anchor && canPlace(tray[selectedIdx], anchor.r, anchor.c)) {
        placeSelectedAt(anchor.r, anchor.c);
      } else {
        hoverAnchor = null;
        updateBoardCells();
      }
    }
  }

  function onDragCancel(e) {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    cleanupDrag();
    hoverAnchor = null;
    updateBoardCells();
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
    cleanupDrag();
    modal.classList.add('hidden');
    gameView.classList.add('hidden');
    lobbyView.classList.remove('hidden');
  };
  document.getElementById('btn-back-lobby').addEventListener('click', goLobby);
  document.getElementById('btn-modal-lobby').addEventListener('click', goLobby);
})();
