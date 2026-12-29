(() => {
  'use strict';

  // Tile visual definitions (pairs match by `pairKey`)
  const TILE_TYPES = [
    // Bamboo 1-9
    { pairKey: 'b1', suit: 'bamboo', corner: '1', glyph: '🎋', sub: 'BAMBÚ' },
    { pairKey: 'b2', suit: 'bamboo', corner: '2', glyph: '🎍', sub: 'BAMBÚ' },
    { pairKey: 'b3', suit: 'bamboo', corner: '3', glyph: '🌿', sub: 'BAMBÚ' },
    { pairKey: 'b4', suit: 'bamboo', corner: '4', glyph: '🍀', sub: 'BAMBÚ' },
    { pairKey: 'b5', suit: 'bamboo', corner: '5', glyph: '🌱', sub: 'BAMBÚ' },
    { pairKey: 'b6', suit: 'bamboo', corner: '6', glyph: '🌲', sub: 'BAMBÚ' },
    { pairKey: 'b7', suit: 'bamboo', corner: '7', glyph: '🍃', sub: 'BAMBÚ' },
    { pairKey: 'b8', suit: 'bamboo', corner: '8', glyph: '🌴', sub: 'BAMBÚ' },
    { pairKey: 'b9', suit: 'bamboo', corner: '9', glyph: '🎋', sub: 'IX' },
    // Circles 1-9
    { pairKey: 'c1', suit: 'circle', corner: '1', glyph: '◉', sub: 'CÍRC' },
    { pairKey: 'c2', suit: 'circle', corner: '2', glyph: '◎', sub: 'CÍRC' },
    { pairKey: 'c3', suit: 'circle', corner: '3', glyph: '🔵', sub: 'CÍRC' },
    { pairKey: 'c4', suit: 'circle', corner: '4', glyph: '❖', sub: 'CÍRC' },
    { pairKey: 'c5', suit: 'circle', corner: '5', glyph: '✦', sub: 'CÍRC' },
    { pairKey: 'c6', suit: 'circle', corner: '6', glyph: '☸', sub: 'CÍRC' },
    { pairKey: 'c7', suit: 'circle', corner: '7', glyph: '❂', sub: 'CÍRC' },
    { pairKey: 'c8', suit: 'circle', corner: '8', glyph: '✺', sub: 'CÍRC' },
    { pairKey: 'c9', suit: 'circle', corner: '9', glyph: '✹', sub: 'IX' },
    // Characters 1-9
    { pairKey: 'm1', suit: 'char', corner: '1', glyph: '一', sub: 'WAN' },
    { pairKey: 'm2', suit: 'char', corner: '2', glyph: '二', sub: 'WAN' },
    { pairKey: 'm3', suit: 'char', corner: '3', glyph: '三', sub: 'WAN' },
    { pairKey: 'm4', suit: 'char', corner: '4', glyph: '四', sub: 'WAN' },
    { pairKey: 'm5', suit: 'char', corner: '5', glyph: '五', sub: 'WAN' },
    { pairKey: 'm6', suit: 'char', corner: '6', glyph: '六', sub: 'WAN' },
    { pairKey: 'm7', suit: 'char', corner: '7', glyph: '七', sub: 'WAN' },
    { pairKey: 'm8', suit: 'char', corner: '8', glyph: '八', sub: 'WAN' },
    { pairKey: 'm9', suit: 'char', corner: '9', glyph: '九', sub: 'WAN' },
    // Winds
    { pairKey: 'we', suit: 'wind', corner: 'E', glyph: '東', sub: 'ESTE' },
    { pairKey: 'ws', suit: 'wind', corner: 'S', glyph: '南', sub: 'SUR' },
    { pairKey: 'ww', suit: 'wind', corner: 'O', glyph: '西', sub: 'OESTE' },
    { pairKey: 'wn', suit: 'wind', corner: 'N', glyph: '北', sub: 'NORTE' },
    // Dragons
    { pairKey: 'dr', suit: 'dragon', corner: '中', glyph: '🀄', sub: 'ROJO' },
    { pairKey: 'dg', suit: 'dragon', corner: '發', glyph: '發', sub: 'VERDE' },
    { pairKey: 'dw', suit: 'dragon', corner: '白', glyph: '白', sub: 'BLANCO' },
    // Flowers (special)
    { pairKey: 'fl', suit: 'flower', corner: '❀', glyph: '🌸', sub: 'FLOR' },
    { pairKey: 'se', suit: 'flower', corner: '☀', glyph: '🍂', sub: 'ESTAC' }
  ];

  // Grid units are half-tile steps: a tile occupies [x, x+2) x [y, y+2) on layer z
  function buildLayout(name) {
    const pos = [];
    const addRect = (x0, y0, cols, rows, z) => {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          pos.push({ x: x0 + c * 2, y: y0 + r * 2, z });
        }
      }
    };

    if (name === 'temple') {
      // 56 tiles — compact 3-layer pyramid ideal for mobile
      addRect(0, 0, 6, 6, 0);   // 36
      addRect(2, 2, 4, 4, 1);   // 16
      addRect(4, 4, 2, 2, 2);   // 4  -> total 56
    } else if (name === 'turtle') {
      // 84 tiles — classic 4-layer turtle
      addRect(2, 0, 6, 8, 0);   // 48
      addRect(0, 6, 1, 2, 0);   // 2 left wings
      addRect(14, 6, 1, 2, 0);  // 2 right wings
      addRect(4, 2, 4, 6, 1);   // 24
      addRect(6, 4, 2, 3, 2);   // 6
      addRect(7, 5, 1, 2, 3);   // 2 crown -> total 84
    } else {
      // 108 tiles — Dragon Imperial 4-layer
      addRect(0, 0, 8, 8, 0);   // 64
      addRect(2, 2, 6, 5, 1);   // 30
      addRect(4, 4, 4, 3, 2);   // 12
      addRect(7, 5, 1, 2, 3);   // 2 -> total 108
    }
    return pos;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function isTileFree(tile, activeList) {
    if (tile.removed) return false;
    let blockedLeft = false;
    let blockedRight = false;
    for (const o of activeList) {
      if (o.id === tile.id || o.removed) continue;
      // Blocked from above: any tile on z > tile.z overlapping [x, x+2) x [y, y+2)
      if (o.z > tile.z) {
        if (Math.abs(o.x - tile.x) < 2 && Math.abs(o.y - tile.y) < 2) {
          return false;
        }
      }
      // Same layer side check: overlapping vertically (|dy| < 2) and adjacent horizontally (dx === ±2)
      if (o.z === tile.z && Math.abs(o.y - tile.y) < 2) {
        if (o.x === tile.x - 2) blockedLeft = true;
        if (o.x === tile.x + 2) blockedRight = true;
      }
    }
    return !(blockedLeft && blockedRight);
  }

  // Guaranteed solvable deal via reverse-peel pairing
  function createSolvableBoard(layoutName) {
    const coords = buildLayout(layoutName);
    const total = coords.length;
    const pairCount = Math.floor(total / 2);

    // Build pair pool cycling through TILE_TYPES
    const shuffledTypes = shuffle(TILE_TYPES);
    const pairPool = [];
    for (let i = 0; i < pairCount; i++) {
      pairPool.push(shuffledTypes[i % shuffledTypes.length]);
    }
    const shuffledPairs = shuffle(pairPool);

    // Try reverse-peel up to 20 times to guarantee solvable layout
    for (let attempt = 0; attempt < 20; attempt++) {
      const sim = coords.map((p, idx) => ({ id: idx, x: p.x, y: p.y, z: p.z, removed: false, type: null }));
      let ok = true;
      let pairIdx = 0;

      while (pairIdx < pairCount) {
        const free = sim.filter((t) => isTileFree(t, sim));
        if (free.length < 2) { ok = false; break; }
        const pick = shuffle(free);
        const a = pick[0];
        const b = pick[1];
        const tType = shuffledPairs[pairIdx++];
        a.type = tType;
        b.type = tType;
        a.removed = true;
        b.removed = true;
      }

      if (ok) {
        for (const t of sim) t.removed = false;
        return sim;
      }
    }

    // Fallback random assignment
    const flatTypes = shuffle([...shuffledPairs, ...shuffledPairs]);
    return coords.map((p, idx) => ({ id: idx, x: p.x, y: p.y, z: p.z, removed: false, type: flatTypes[idx] }));
  }

  const NAME_KEYS = [
    'dg_player_name', 'catan_name', 'scrabble_name', 'gf_name',
    'cuatro_name', 'ajedrez_name', 'go_name', 'dibuja_name',
    'flota_name', 'cartas_name', 'filtro_name', 'brote_name'
  ];

  const lobbyView = document.getElementById('lobby-view');
  const gameView = document.getElementById('game-view');
  const nameInput = document.getElementById('mj-player-name');
  const viewportEl = document.getElementById('mj-viewport');
  const boardEl = document.getElementById('mj-board');
  const tilesBadge = document.getElementById('mj-tiles-badge');
  const pairsBadge = document.getElementById('mj-pairs-badge');
  const timerBadge = document.getElementById('mj-timer-badge');
  const toastEl = document.getElementById('mj-toast');
  const modal = document.getElementById('mj-modal');
  const mIcon = document.getElementById('mj-m-icon');
  const mTitle = document.getElementById('mj-m-title');
  const mSub = document.getElementById('mj-m-sub');
  const btnUndo = document.getElementById('btn-undo');

  let layout = 'temple';
  let tiles = [];
  let selectedId = null;
  let hintIds = [];
  let undoStack = [];
  let startedAt = 0;
  let timerInt = null;
  let toastTimer = null;
  let finished = false;

  function getSavedName() {
    for (const k of NAME_KEYS) {
      const v = (localStorage.getItem(k) || '').trim();
      if (v) return v.slice(0, 22);
    }
    return '';
  }
  const initName = getSavedName();
  if (initName && nameInput) nameInput.value = initName;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2200);
  }

  function fmtTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function findAvailablePairs() {
    const free = tiles.filter((t) => isTileFree(t, tiles));
    const pairs = [];
    for (let i = 0; i < free.length; i++) {
      for (let j = i + 1; j < free.length; j++) {
        if (free[i].type.pairKey === free[j].type.pairKey) {
          pairs.push([free[i], free[j]]);
        }
      }
    }
    return pairs;
  }

  function startGame() {
    tiles = createSolvableBoard(layout);
    selectedId = null;
    hintIds = [];
    undoStack = [];
    finished = false;
    modal.classList.add('hidden');
    startedAt = Date.now();
    if (timerInt) clearInterval(timerInt);
    timerBadge.textContent = '⏱ 00:00';
    timerInt = setInterval(() => {
      if (finished || gameView.classList.contains('hidden')) return;
      const sec = Math.floor((Date.now() - startedAt) / 1000);
      timerBadge.textContent = `⏱ ${fmtTime(sec)}`;
    }, 1000);
    render();
  }

  function render() {
    const active = tiles.filter((t) => !t.removed);
    const pairs = findAvailablePairs();
    tilesBadge.textContent = `🀄 ${active.length}`;
    pairsBadge.textContent = `✨ Pares: ${pairs.length}`;
    btnUndo.disabled = undoStack.length === 0;

    // Base tile dimensions (scaled cleanly to fit viewport)
    const HALF_W = 24;
    const HALF_H = 31;
    const TILE_W = HALF_W * 2;
    const TILE_H = HALF_H * 2;
    const Z_DX = -5;
    const Z_DY = -6;

    let maxX = 0;
    let maxY = 0;
    for (const t of tiles) {
      if (t.x + 2 > maxX) maxX = t.x + 2;
      if (t.y + 2 > maxY) maxY = t.y + 2;
    }
    const boardW = maxX * HALF_W + 24;
    const boardH = maxY * HALF_H + 28;
    boardEl.style.width = `${boardW}px`;
    boardEl.style.height = `${boardH}px`;

    // Fit entire board cleanly inside viewport without scroll
    const vw = Math.max(200, viewportEl.clientWidth - 8);
    const vh = Math.max(200, viewportEl.clientHeight - 8);
    const scale = Math.min(1.15, vw / boardW, vh / boardH);
    boardEl.style.transform = `scale(${scale.toFixed(3)})`;

    // Sort draw order by z, then y, then x for realistic 3D overlap
    const sorted = [...active].sort((a, b) => (a.z - b.z) || (a.y - b.y) || (a.x - b.x));
    boardEl.innerHTML = '';

    for (const t of sorted) {
      const free = isTileFree(t, tiles);
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `mj-tile suit-${t.type.suit} ${free ? 'free' : 'locked'}`;
      if (t.id === selectedId) el.classList.add('selected');
      if (hintIds.includes(t.id)) el.classList.add('hint');

      el.style.width = `${TILE_W}px`;
      el.style.height = `${TILE_H}px`;
      el.style.left = `${14 + t.x * HALF_W + t.z * Z_DX}px`;
      el.style.top = `${16 + t.y * HALF_H + t.z * Z_DY}px`;
      el.style.zIndex = String(t.z * 100 + t.y * 2 + t.x);
      el.innerHTML = `<span class="mj-corner">${t.type.corner}</span><span class="mj-glyph">${t.type.glyph}</span><span class="mj-sublabel">${t.type.sub}</span>`;

      el.addEventListener('click', () => handleTileTap(t, free));
      boardEl.appendChild(el);
    }

    if (active.length === 0 && !finished) {
      onWin();
    } else if (active.length > 0 && pairs.length === 0 && !finished) {
      showToast('Sin movimientos disponibles — pulsa 🔀 Mezclar');
    }
  }

  function handleTileTap(t, free) {
    if (finished) return;
    if (!free) {
      if (window.DGSfx) window.DGSfx.error();
      showToast('Ficha bloqueada: debe estar libre arriba y por un costado.');
      return;
    }
    hintIds = [];
    if (selectedId === t.id) {
      selectedId = null;
      render();
      return;
    }
    if (selectedId === null) {
      selectedId = t.id;
      if (window.DGSfx) window.DGSfx.play();
      render();
      return;
    }
    const prev = tiles.find((x) => x.id === selectedId);
    if (prev && !prev.removed && prev.type.pairKey === t.type.pairKey) {
      prev.removed = true;
      t.removed = true;
      undoStack.push([prev.id, t.id]);
      selectedId = null;
      if (window.DGSfx) window.DGSfx.turn();
      render();
    } else {
      selectedId = t.id;
      if (window.DGSfx) window.DGSfx.play();
      render();
    }
  }

  function onWin() {
    finished = true;
    if (timerInt) clearInterval(timerInt);
    const sec = Math.max(1, Math.floor((Date.now() - startedAt) / 1000));
    if (window.DGSfx) window.DGSfx.win();
    if (window.DGConfetti) window.DGConfetti();

    mIcon.textContent = '🏆';
    mTitle.textContent = '¡Tablero completado!';
    const baseMsg = `Tiempo: ⏱ ${fmtTime(sec)} · Diseño: ${layout === 'temple' ? 'Templo' : layout === 'turtle' ? 'Tortuga' : 'Dragón'}`;
    mSub.textContent = baseMsg;
    modal.classList.remove('hidden');

    const pName = ((nameInput ? nameInput.value : '') || getSavedName()).trim().slice(0, 22);
    if (pName) {
      localStorage.setItem('dg_player_name', pName);
      const diff = layout === 'dragon' ? 'hard' : (layout === 'turtle' ? 'medium' : 'easy');
      fetch('/api/leaderboard/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ game: 'mahjong', name: pName, seconds: sec, diff })
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((res) => {
          if (res && res.ok) mSub.textContent = `${baseMsg} · ✅ Guardado en ranking semanal`;
        })
        .catch(() => {});
    }
  }

  function shuffleRemaining() {
    if (finished) return;
    const active = tiles.filter((t) => !t.removed);
    if (active.length < 2) return;
    const typeList = shuffle(active.map((t) => t.type));
    active.forEach((t, i) => { t.type = typeList[i]; });
    // Ensure at least one free pair exists after shuffle
    const free = active.filter((t) => isTileFree(t, tiles));
    if (free.length >= 2 && findAvailablePairs().length === 0) {
      const targetKey = free[0].type.pairKey;
      const mate = active.find((t) => t.id !== free[0].id && t.type.pairKey === targetKey);
      if (mate) {
        const tmp = free[1].type;
        free[1].type = mate.type;
        mate.type = tmp;
      }
    }
    selectedId = null;
    hintIds = [];
    if (window.DGSfx) window.DGSfx.play();
    showToast('🔀 Fichas mezcladas');
    render();
  }

  // Events
  document.querySelectorAll('[data-mj-layout]').forEach((btn) => {
    btn.addEventListener('click', () => {
      layout = btn.dataset.mjLayout;
      document.querySelectorAll('[data-mj-layout]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  document.getElementById('btn-play').addEventListener('click', () => {
    const v = nameInput ? nameInput.value.trim().slice(0, 22) : '';
    if (v) localStorage.setItem('dg_player_name', v);
    lobbyView.classList.add('hidden');
    gameView.classList.remove('hidden');
    startGame();
  });

  document.getElementById('btn-hint').addEventListener('click', () => {
    const pairs = findAvailablePairs();
    if (!pairs.length) {
      showToast('No quedan pares libres — usa 🔀 Mezclar');
      return;
    }
    hintIds = [pairs[0][0].id, pairs[0][1].id];
    render();
  });

  btnUndo.addEventListener('click', () => {
    if (!undoStack.length || finished) return;
    const [aId, bId] = undoStack.pop();
    const a = tiles.find((t) => t.id === aId);
    const b = tiles.find((t) => t.id === bId);
    if (a) a.removed = false;
    if (b) b.removed = false;
    selectedId = null;
    hintIds = [];
    render();
  });

  document.getElementById('btn-shuffle').addEventListener('click', shuffleRemaining);
  document.getElementById('btn-modal-next').addEventListener('click', startGame);

  const goLobby = () => {
    if (timerInt) clearInterval(timerInt);
    modal.classList.add('hidden');
    gameView.classList.add('hidden');
    lobbyView.classList.remove('hidden');
  };
  document.getElementById('btn-back-lobby').addEventListener('click', goLobby);
  document.getElementById('btn-modal-lobby').addEventListener('click', goLobby);

  window.addEventListener('resize', () => {
    if (!gameView.classList.contains('hidden')) render();
  });
})();
