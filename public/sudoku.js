(() => {
  'use strict';

  const CLUES_BY_DIFF = { easy: 40, medium: 32, hard: 25 };

  const gridEl = document.getElementById('sd-grid');
  const timerEl = document.getElementById('sd-timer');
  const mistakesEl = document.getElementById('sd-mistakes');
  const hintsLeftEl = document.getElementById('sd-hints-left');
  const statusEl = document.getElementById('sd-status');
  const btnNotes = document.getElementById('btn-notes');
  const btnErase = document.getElementById('btn-erase');
  const btnHint = document.getElementById('btn-hint');
  const btnCheck = document.getElementById('btn-check');
  const btnNew = document.getElementById('btn-new');
  const modal = document.getElementById('sd-modal');
  const modalIcon = document.getElementById('sd-m-icon');
  const modalTitle = document.getElementById('sd-m-title');
  const modalSub = document.getElementById('sd-m-sub');
  const btnModalNew = document.getElementById('btn-modal-new');

  let diff = 'easy';
  let solution = [];
  let puzzle = [];
  let board = [];
  let notes = [];
  let selected = null; // 0..80
  let notesMode = false;
  let mistakes = 0;
  let hintsLeft = 3;
  let seconds = 0;
  let timerId = null;
  let finished = false;
  let lastAnimatedIdx = -1;

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function isValid(grid, r, c, val) {
    for (let i = 0; i < 9; i++) {
      if (grid[r * 9 + i] === val || grid[i * 9 + c] === val) return false;
    }
    const br = Math.floor(r / 3) * 3;
    const bc = Math.floor(c / 3) * 3;
    for (let dr = 0; dr < 3; dr++) {
      for (let dc = 0; dc < 3; dc++) {
        if (grid[(br + dr) * 9 + (bc + dc)] === val) return false;
      }
    }
    return true;
  }

  function fillGrid(grid) {
    const idx = grid.indexOf(0);
    if (idx === -1) return true;
    const r = Math.floor(idx / 9);
    const c = idx % 9;
    const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    for (const n of nums) {
      if (isValid(grid, r, c, n)) {
        grid[idx] = n;
        if (fillGrid(grid)) return true;
        grid[idx] = 0;
      }
    }
    return false;
  }

  function countSolutions(grid, limit = 2) {
    let idx = -1;
    let bestOpts = null;
    for (let i = 0; i < 81; i++) {
      if (grid[i] !== 0) continue;
      const r = Math.floor(i / 9);
      const c = i % 9;
      const opts = [];
      for (let n = 1; n <= 9; n++) {
        if (isValid(grid, r, c, n)) opts.push(n);
      }
      if (opts.length === 0) return 0;
      if (!bestOpts || opts.length < bestOpts.length) {
        bestOpts = opts;
        idx = i;
        if (opts.length === 1) break;
      }
    }
    if (idx === -1) return 1;
    let total = 0;
    for (const n of bestOpts) {
      grid[idx] = n;
      total += countSolutions(grid, limit - total);
      grid[idx] = 0;
      if (total >= limit) return total;
    }
    return total;
  }

  function generatePuzzle(cluesTarget) {
    const solved = new Array(81).fill(0);
    fillGrid(solved);
    const puz = solved.slice();
    const order = shuffle(Array.from({ length: 81 }, (_, i) => i));
    let clues = 81;
    for (const idx of order) {
      if (clues <= cluesTarget) break;
      const backup = puz[idx];
      puz[idx] = 0;
      if (countSolutions(puz.slice(), 2) === 1) {
        clues--;
      } else {
        puz[idx] = backup;
      }
    }
    return { solved, puz };
  }

  function formatTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function startTimer() {
    clearInterval(timerId);
    seconds = 0;
    timerEl.textContent = '⏱ 00:00';
    timerId = setInterval(() => {
      if (!finished) {
        seconds++;
        timerEl.textContent = `⏱ ${formatTime(seconds)}`;
      }
    }, 1000);
  }

  function newGame() {
    const { solved, puz } = generatePuzzle(CLUES_BY_DIFF[diff] || 36);
    solution = solved;
    puzzle = puz;
    board = puz.slice();
    notes = Array.from({ length: 81 }, () => new Set());
    selected = board.indexOf(0);
    mistakes = 0;
    hintsLeft = 3;
    finished = false;
    lastAnimatedIdx = -1;
    modal.classList.add('hidden');
    mistakesEl.textContent = 'Errores: 0/3';
    hintsLeftEl.textContent = '3';
    statusEl.textContent = 'Selecciona una casilla y elige un número (o usa teclas 1–9).';
    startTimer();
    render();
  }

  function hasConflict(idx) {
    const val = board[idx];
    if (!val) return false;
    if (puzzle[idx] === 0 && val !== solution[idx]) return true;
    const r = Math.floor(idx / 9);
    const c = idx % 9;
    const br = Math.floor(r / 3) * 3;
    const bc = Math.floor(c / 3) * 3;
    for (let i = 0; i < 9; i++) {
      if (r * 9 + i !== idx && board[r * 9 + i] === val) return true;
      if (i * 9 + c !== idx && board[i * 9 + c] === val) return true;
    }
    for (let dr = 0; dr < 3; dr++) {
      for (let dc = 0; dc < 3; dc++) {
        const j = (br + dr) * 9 + (bc + dc);
        if (j !== idx && board[j] === val) return true;
      }
    }
    return false;
  }

  function render() {
    const selR = selected !== null ? Math.floor(selected / 9) : -1;
    const selC = selected !== null ? selected % 9 : -1;
    const selVal = selected !== null ? board[selected] : 0;

    gridEl.innerHTML = '';
    for (let i = 0; i < 81; i++) {
      const r = Math.floor(i / 9);
      const c = i % 9;
      const cell = document.createElement('div');
      cell.className = 'sd-cell';
      cell.setAttribute('role', 'gridcell');
      if (c === 2 || c === 5) cell.classList.add('box-right');
      if (r === 2 || r === 5) cell.classList.add('box-bottom');
      if (puzzle[i] !== 0) cell.classList.add('fixed');

      const inSameBox = selected !== null && Math.floor(r / 3) === Math.floor(selR / 3) && Math.floor(c / 3) === Math.floor(selC / 3);
      if (selected !== null && (r === selR || c === selC || inSameBox)) {
        cell.classList.add('peer');
      }
      if (selVal && board[i] === selVal) cell.classList.add('same-num');
      if (i === selected) cell.classList.add('selected');
      if (hasConflict(i)) cell.classList.add('conflict');
      if (i === lastAnimatedIdx) cell.classList.add('pop');

      if (board[i] !== 0) {
        cell.textContent = String(board[i]);
      } else if (notes[i].size > 0) {
        const nDiv = document.createElement('div');
        nDiv.className = 'sd-notes';
        for (let n = 1; n <= 9; n++) {
          const sp = document.createElement('span');
          sp.textContent = notes[i].has(n) ? String(n) : '';
          nDiv.appendChild(sp);
        }
        cell.appendChild(nDiv);
      }

      cell.addEventListener('click', () => {
        selected = i;
        lastAnimatedIdx = -1;
        render();
      });
      gridEl.appendChild(cell);
    }

    // Update numpad completion indicator
    const counts = new Array(10).fill(0);
    for (let i = 0; i < 81; i++) {
      if (board[i] > 0 && board[i] === solution[i]) counts[board[i]]++;
    }
    document.querySelectorAll('.sd-num').forEach((btn) => {
      const n = parseInt(btn.dataset.num, 10);
      btn.classList.toggle('completed', counts[n] >= 9);
    });
  }

  function clearPeerNotes(idx, num) {
    const r = Math.floor(idx / 9);
    const c = idx % 9;
    const br = Math.floor(r / 3) * 3;
    const bc = Math.floor(c / 3) * 3;
    for (let i = 0; i < 9; i++) {
      notes[r * 9 + i].delete(num);
      notes[i * 9 + c].delete(num);
    }
    for (let dr = 0; dr < 3; dr++) {
      for (let dc = 0; dc < 3; dc++) {
        notes[(br + dr) * 9 + (bc + dc)].delete(num);
      }
    }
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

  const sdNameInput = document.getElementById('sd-player-name');
  if (sdNameInput) {
    const initialName = getSavedName();
    if (initialName) {
      sdNameInput.value = initialName;
      localStorage.setItem('dg_player_name', initialName);
    }
    sdNameInput.addEventListener('change', () => {
      const v = sdNameInput.value.trim().slice(0, 22);
      if (v) localStorage.setItem('dg_player_name', v);
    });
  }

  function checkWin() {
    for (let i = 0; i < 81; i++) {
      if (board[i] !== solution[i]) return;
    }
    finished = true;
    clearInterval(timerId);
    if (window.DGSfx) window.DGSfx.win();
    if (window.DGConfetti) window.DGConfetti();
    const diffLabel = diff === 'easy' ? 'Fácil' : diff === 'medium' ? 'Medio' : 'Difícil';
    const baseSub = `Dificultad: ${diffLabel} · Tiempo: ${formatTime(seconds)}`;
    const pName = ((sdNameInput ? sdNameInput.value : '') || getSavedName()).trim().slice(0, 22);
    modalIcon.textContent = '🏆';
    modalTitle.textContent = '¡Sudoku Completado!';
    modalSub.textContent = pName ? `${baseSub} · Guardando…` : `${baseSub} · Escribe tu nombre arriba para el ranking.`;
    modal.classList.remove('hidden');

    if (pName) {
      localStorage.setItem('dg_player_name', pName);
      fetch('/api/leaderboard/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ game: 'sudoku', name: pName, seconds, diff }),
      })
        .then((r) => (r.ok ? r.json() : { ok: false }))
        .then((res) => {
          modalSub.textContent = res && res.ok
            ? `${baseSub} · ✅ Guardado en ranking semanal`
            : `${baseSub} · ⚠️ No se pudo guardar en el servidor`;
        })
        .catch(() => {
          modalSub.textContent = `${baseSub} · ⚠️ No se pudo guardar en el servidor`;
        });
    }
  }

  function enterNumber(num) {
    if (finished || selected === null) return;
    if (puzzle[selected] !== 0) {
      statusEl.textContent = 'Esa casilla es fija del tablero inicial.';
      return;
    }

    if (notesMode) {
      if (board[selected] !== 0) board[selected] = 0;
      if (notes[selected].has(num)) notes[selected].delete(num);
      else notes[selected].add(num);
      if (window.DGSfx) window.DGSfx.play();
      lastAnimatedIdx = -1;
      render();
      return;
    }

    board[selected] = num;
    notes[selected].clear();
    lastAnimatedIdx = selected;

    if (num !== solution[selected]) {
      mistakes++;
      mistakesEl.textContent = `Errores: ${mistakes}/3`;
      statusEl.textContent = 'Ese número no encaja en esa casilla.';
      if (window.DGSfx) window.DGSfx.error();
      render();
      if (mistakes >= 3) {
        finished = true;
        clearInterval(timerId);
        modalIcon.textContent = '💥';
        modalTitle.textContent = '3 errores alcanzados';
        modalSub.textContent = `Tiempo jugado: ${formatTime(seconds)}. ¡Intenta una nueva partida!`;
        modal.classList.remove('hidden');
      }
      return;
    }

    clearPeerNotes(selected, num);
    if (window.DGSfx) window.DGSfx.play();
    statusEl.textContent = '¡Bien colocado!';
    render();
    checkWin();
  }

  function eraseCell() {
    if (finished || selected === null || puzzle[selected] !== 0) return;
    board[selected] = 0;
    notes[selected].clear();
    lastAnimatedIdx = -1;
    render();
  }

  function useHint() {
    if (finished || hintsLeft <= 0) return;
    let target = selected;
    if (target === null || board[target] === solution[target]) {
      const empties = [];
      for (let i = 0; i < 81; i++) {
        if (board[i] !== solution[i]) empties.push(i);
      }
      if (!empties.length) return;
      target = empties[Math.floor(Math.random() * empties.length)];
    }
    selected = target;
    board[target] = solution[target];
    notes[target].clear();
    clearPeerNotes(target, solution[target]);
    hintsLeft--;
    hintsLeftEl.textContent = String(hintsLeft);
    lastAnimatedIdx = target;
    if (window.DGSfx) window.DGSfx.turn();
    statusEl.textContent = `Pista aplicada en fila ${Math.floor(target / 9) + 1}, columna ${(target % 9) + 1}.`;
    render();
    checkWin();
  }

  // Events
  document.querySelectorAll('.sd-num').forEach((btn) => {
    btn.addEventListener('click', () => enterNumber(parseInt(btn.dataset.num, 10)));
  });

  btnNotes.addEventListener('click', () => {
    notesMode = !notesMode;
    btnNotes.classList.toggle('active', notesMode);
    btnNotes.textContent = `✏️ Notas: ${notesMode ? 'ON' : 'OFF'}`;
  });
  btnErase.addEventListener('click', eraseCell);
  btnHint.addEventListener('click', useHint);
  btnCheck.addEventListener('click', () => {
    let wrong = 0;
    let empty = 0;
    for (let i = 0; i < 81; i++) {
      if (board[i] === 0) empty++;
      else if (board[i] !== solution[i]) wrong++;
    }
    if (wrong > 0) statusEl.textContent = `Hay ${wrong} casilla(s) incorrecta(s) marcadas en rojo.`;
    else if (empty > 0) statusEl.textContent = `¡Todo correcto hasta ahora! Faltan ${empty} casillas.`;
    else checkWin();
    render();
  });

  btnNew.addEventListener('click', newGame);
  btnModalNew.addEventListener('click', newGame);

  document.querySelectorAll('[data-diff]').forEach((btn) => {
    btn.addEventListener('click', () => {
      diff = btn.dataset.diff;
      document.querySelectorAll('[data-diff]').forEach((b) => b.classList.toggle('active', b === btn));
      newGame();
    });
  });

  window.addEventListener('keydown', (e) => {
    if (finished || (e.target && e.target.tagName === 'INPUT')) return;
    if (e.key >= '1' && e.key <= '9') {
      enterNumber(parseInt(e.key, 10));
    } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
      eraseCell();
    } else if (e.key.toLowerCase() === 'n') {
      btnNotes.click();
    } else if (selected !== null) {
      let r = Math.floor(selected / 9);
      let c = selected % 9;
      if (e.key === 'ArrowUp') { r = (r + 8) % 9; e.preventDefault(); }
      else if (e.key === 'ArrowDown') { r = (r + 1) % 9; e.preventDefault(); }
      else if (e.key === 'ArrowLeft') { c = (c + 8) % 9; e.preventDefault(); }
      else if (e.key === 'ArrowRight') { c = (c + 1) % 9; e.preventDefault(); }
      else return;
      selected = r * 9 + c;
      lastAnimatedIdx = -1;
      render();
    }
  });

  // --- Lobby & Versus Mode (/ws-sudoku) ---
  let vsWs = null;
  let vsState = { room: null, youId: null, game: null };
  let vsActive = false;
  let vsStartedRef = null;

  const lobbyView = document.getElementById('lobby-view');
  const gameView = document.getElementById('game-view');
  const vsBar = document.getElementById('sd-vs-bar');
  const vsEntry = document.getElementById('sd-entry-panel');
  const vsLobby = document.getElementById('sd-vs-lobby');
  const vsCodeDisp = document.getElementById('sd-vs-code-display');
  const vsPlayersEl = document.getElementById('sd-vs-players');
  const vsErr = document.getElementById('sd-vs-err');
  const vsStartBtn = document.getElementById('btn-vs-start');

  function openGameView() {
    lobbyView.classList.add('hidden');
    gameView.classList.remove('hidden');
  }
  function backToLobby() {
    if (vsActive || vsState.room) vsSend({ type: 'leave_room' });
    vsActive = false;
    clearInterval(timerId);
    modal.classList.add('hidden');
    gameView.classList.add('hidden');
    lobbyView.classList.remove('hidden');
  }

  document.getElementById('btn-play-solo').addEventListener('click', () => {
    vsActive = false;
    vsBar.classList.add('hidden');
    btnHint.disabled = false;
    openGameView();
    newGame();
  });
  document.getElementById('btn-back-lobby').addEventListener('click', backToLobby);
  const btnModalLobby = document.getElementById('btn-modal-lobby');
  if (btnModalLobby) btnModalLobby.addEventListener('click', backToLobby);

  function vsSend(payload) {
    if (vsWs && vsWs.readyState === WebSocket.OPEN) vsWs.send(JSON.stringify(payload));
  }

  function vsConnect(onOpen) {
    if (vsWs && vsWs.readyState === WebSocket.OPEN) { if (onOpen) onOpen(); return; }
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const sock = new WebSocket(`${proto}//${location.host}/ws-sudoku`);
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
        vsStartedRef = null;
        vsBar.classList.add('hidden');
        vsLobby.classList.add('hidden');
        vsEntry.classList.remove('hidden');
        btnHint.disabled = false;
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

  function countMyCorrectFilled() {
    let n = 0;
    for (let i = 0; i < 81; i++) {
      if (puzzle[i] === 0 && board[i] === solution[i]) n++;
    }
    return n;
  }

  function reportVersusProgress(completed = false) {
    if (!vsActive || !vsState.game || vsState.game.phase !== 'playing') return;
    vsSend({ type: 'progress', filledCount: countMyCorrectFilled(), mistakes, completed });
  }

  function startVersusBoard(g) {
    vsActive = true;
    diff = g.diff || 'easy';
    document.querySelectorAll('[data-diff]').forEach((b) => b.classList.toggle('active', b.dataset.diff === diff));
    solution = g.solution.slice();
    puzzle = g.puzzle.slice();
    board = g.puzzle.slice();
    notes = Array.from({ length: 81 }, () => new Set());
    selected = board.indexOf(0);
    mistakes = 0;
    hintsLeft = 0;
    finished = false;
    lastAnimatedIdx = -1;
    modal.classList.add('hidden');
    openGameView();
    mistakesEl.textContent = 'Errores: 0/3';
    hintsLeftEl.textContent = '0';
    btnHint.disabled = true;
    statusEl.textContent = '⚔️ ¡Carrera Versus! Quien complete el tablero primero gana.';
    startTimer();
    render();
    if (window.DGBanner) window.DGBanner('⚔️ ¡CARRERA SUDOKU!');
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

    if (g.startedAt !== vsStartedRef) {
      vsStartedRef = g.startedAt;
      startVersusBoard(g);
    }

    vsBar.classList.remove('hidden');
    vsBar.innerHTML = g.players.map((p) => `
      <div class="sd-vs-chip ${p.isMe ? 'me' : ''} ${p.status === 'eliminated' ? 'elim' : ''}">
        <div class="sd-vs-chip-top">
          <span>${p.status === 'finished' ? '🏆 ' : p.status === 'eliminated' ? '💥 ' : ''}${p.name}</span>
          <span>${p.pct}% · ${p.mistakes}/3</span>
        </div>
        <div class="sd-vs-track"><div class="sd-vs-fill" style="width:${p.pct}%;background:${p.color.hex}"></div></div>
      </div>
    `).join('');

    if (g.phase === 'finished' && !finished) {
      finished = true;
      clearInterval(timerId);
      const winner = g.players.find((p) => p.id === g.winnerId);
      const iWon = winner && winner.id === vsState.youId;
      if (iWon) {
        if (window.DGSfx) window.DGSfx.win();
        if (window.DGConfetti) window.DGConfetti();
      } else if (window.DGSfx) {
        window.DGSfx.error();
      }
      modalIcon.textContent = iWon ? '🏆' : '⚔️';
      modalTitle.textContent = iWon ? '¡Ganaste la carrera!' : `Ganó ${winner ? winner.name : 'tu rival'}`;
      modalSub.textContent = winner && winner.finishSeconds
        ? `Completado en ${formatTime(winner.finishSeconds)} · ${g.players.map((p) => `${p.name}: ${p.pct}%`).join(' | ')}`
        : g.players.map((p) => `${p.name}: ${p.pct}%`).join(' | ');
      modal.classList.remove('hidden');
    }
  }

  const origEnter = enterNumber;
  enterNumber = function wrappedEnter(num) {
    origEnter(num);
    if (vsActive) {
      let done = true;
      for (let i = 0; i < 81; i++) {
        if (board[i] !== solution[i]) { done = false; break; }
      }
      reportVersusProgress(done);
    }
  };

  document.getElementById('btn-vs-create').addEventListener('click', () => {
    const name = ((sdNameInput ? sdNameInput.value : '') || getSavedName() || 'Jugador 1').trim().slice(0, 18);
    if (sdNameInput && !sdNameInput.value.trim()) sdNameInput.value = name;
    localStorage.setItem('dg_player_name', name);
    vsConnect(() => vsSend({ type: 'create_room', name, diff }));
  });
  document.getElementById('btn-vs-join').addEventListener('click', () => {
    const code = (document.getElementById('sd-vs-code-input').value || '').trim().toUpperCase();
    if (code.length < 4) { vsErr.textContent = 'Ingresa un código de 4 letras.'; return; }
    const name = ((sdNameInput ? sdNameInput.value : '') || getSavedName() || 'Jugador').trim().slice(0, 18);
    if (sdNameInput && !sdNameInput.value.trim()) sdNameInput.value = name;
    localStorage.setItem('dg_player_name', name);
    vsConnect(() => vsSend({ type: 'join_room', code, name }));
  });
  document.getElementById('btn-vs-copy').addEventListener('click', () => {
    if (!vsState.room) return;
    const url = `${location.origin}/sudoku?room=${vsState.room.code}`;
    navigator.clipboard.writeText(url).then(
      () => { vsErr.textContent = `✅ Enlace copiado: sala ${vsState.room.code}`; },
      () => { vsErr.textContent = `Código: ${vsState.room.code}`; }
    );
  });
  vsStartBtn.addEventListener('click', () => vsSend({ type: 'start_game' }));
  document.getElementById('btn-vs-leave').addEventListener('click', () => vsSend({ type: 'leave_room' }));

  const urlRoom = new URLSearchParams(location.search).get('room');
  if (urlRoom) {
    document.getElementById('sd-vs-code-input').value = urlRoom.toUpperCase();
  }
})();
