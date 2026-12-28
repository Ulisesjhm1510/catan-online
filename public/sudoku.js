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

  const sdNameInput = document.getElementById('sd-player-name');
  if (sdNameInput) {
    sdNameInput.value = localStorage.getItem('dg_player_name') || localStorage.getItem('catan_name') || localStorage.getItem('scrabble_name') || '';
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
    const pName = ((sdNameInput ? sdNameInput.value : '') || localStorage.getItem('dg_player_name') || localStorage.getItem('catan_name') || '').trim().slice(0, 22);
    if (pName) {
      localStorage.setItem('dg_player_name', pName);
      fetch('/api/leaderboard/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ game: 'sudoku', name: pName, seconds, diff }),
      }).catch(() => {});
    }
    modalIcon.textContent = '🏆';
    modalTitle.textContent = '¡Sudoku Completado!';
    modalSub.textContent = `Dificultad: ${diff === 'easy' ? 'Fácil' : diff === 'medium' ? 'Medio' : 'Difícil'} · Tiempo: ${formatTime(seconds)}${pName ? ' · Guardado en ranking semanal' : ''}`;
    modal.classList.remove('hidden');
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

  newGame();
})();
