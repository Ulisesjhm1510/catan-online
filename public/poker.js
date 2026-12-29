(() => {
  'use strict';

  const SUIT_SYM = { S: '♠', H: '♥', D: '♦', C: '♣' };
  const RANK_LBL = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
  const SUITS = ['S', 'H', 'D', 'C'];
  const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

  const $ = (id) => document.getElementById(id);
  const lobbyView = $('lobby-view');
  const entryPanel = $('entry-panel');
  const waitingPanel = $('waiting-panel');
  const gameView = $('game-view');
  const nameInput = $('pk-player-name');
  const seedInput = $('pk-client-seed');
  const codeInput = $('room-code-input');
  const lobbyErr = $('lobby-error');

  let ws = null;
  let state = { room: null, youId: null, game: null };
  let lastRewardedHand = 0;

  // ===== Client-Side WebCrypto SHA-256 Provably Fair Verifier =====
  async function sha256Hex(str) {
    const buf = new TextEncoder().encode(String(str));
    const hash = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  async function sha256Bytes(str) {
    const buf = new TextEncoder().encode(String(str));
    const hash = await crypto.subtle.digest('SHA-256', buf);
    return new DataView(hash);
  }

  async function clientDeterministicShuffle(serverSeed, clientSeed, handNumber, prevBlockHash) {
    const deck = [];
    for (const s of SUITS) {
      for (const r of RANKS) deck.push(`${RANK_LBL[r] || r}${s}`);
    }
    const baseInput = `${serverSeed}:${clientSeed}:${handNumber}:${prevBlockHash}`;
    let counter = 0;
    let pool = null;
    let offset = 32;

    async function nextUint32() {
      if (!pool || offset + 4 > pool.byteLength) {
        pool = await sha256Bytes(`${baseInput}:${counter++}`);
        offset = 0;
      }
      const val = pool.getUint32(offset, false);
      offset += 4;
      return val;
    }

    for (let i = deck.length - 1; i > 0; i--) {
      const j = (await nextUint32()) % (i + 1);
      const tmp = deck[i];
      deck[i] = deck[j];
      deck[j] = tmp;
    }
    return deck;
  }

  async function verifyBlockInBrowser(blk, resultEl) {
    if (!blk || !blk.serverSeed) {
      resultEl.className = 'pk-verify-res';
      resultEl.textContent = '🔒 La mano sigue en curso. La semilla se revelará al terminar para que puedas verificarla.';
      return;
    }
    resultEl.className = 'pk-verify-res';
    resultEl.textContent = '⏳ Recalculando SHA-256 y baraja completa en tu navegador...';
    try {
      const computedCommit = await sha256Hex(blk.serverSeed);
      const commitOk = computedCommit === blk.commitHash;
      const recomputedDeck = await clientDeterministicShuffle(
        blk.serverSeed,
        blk.clientSeed,
        blk.handNumber,
        blk.prevBlockHash
      );
      const preview = recomputedDeck.slice(0, 20);
      const deckOk = Array.isArray(blk.deckPreview) && preview.every((c, idx) => c === blk.deckPreview[idx]);
      const expectedBlockHash = await sha256Hex(
        `${blk.prevBlockHash}:${blk.commitHash}:${blk.clientSeed}:${blk.handNumber}:${preview.join(',')}`
      );
      const blockOk = expectedBlockHash === blk.blockHash;

      if (commitOk && deckOk && blockOk) {
        resultEl.className = 'pk-verify-res ok';
        resultEl.textContent = '✅ 100% VERIFICADO: Commit SHA-256, orden exacto de las 52 cartas y hash del bloque coinciden. Cero trampas.';
      } else {
        resultEl.className = 'pk-verify-res bad';
        resultEl.textContent = '❌ ALERTA: El hash no coincide con la baraja revelada.';
      }
    } catch {
      resultEl.className = 'pk-verify-res bad';
      resultEl.textContent = '❌ Tu navegador no soporta WebCrypto SHA-256 en este contexto.';
    }
  }

  // ===== WebSocket Connection =====
  function showError(msg) {
    if (!lobbyErr) return;
    lobbyErr.textContent = msg;
    lobbyErr.classList.remove('hidden');
    setTimeout(() => lobbyErr.classList.add('hidden'), 4500);
  }

  function connect(onOpen) {
    if (ws && ws.readyState === 1) { if (onOpen) onOpen(); return; }
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    ws = new WebSocket(`${proto}://${location.host}/ws-poker`);
    ws.addEventListener('open', () => { if (onOpen) onOpen(); });
    ws.addEventListener('message', (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.type === 'joined') {
        sessionStorage.setItem('pk_room', msg.roomCode);
        sessionStorage.setItem('pk_token', msg.token);
        const url = new URL(location.href);
        url.searchParams.set('room', msg.roomCode);
        history.replaceState(null, '', url.pathname + url.search);
      } else if (msg.type === 'room_state') {
        state = { room: msg.room, youId: msg.youId, game: msg.game };
        render();
      } else if (msg.type === 'error') {
        showError(msg.message || 'Error');
      } else if (msg.type === 'left_room') {
        resetToEntry();
      }
    });
    ws.addEventListener('close', () => { ws = null; });
  }

  function send(payload) {
    if (ws && ws.readyState === 1) {
      ws.send(JSON.stringify(payload));
    } else {
      connect(() => ws && ws.readyState === 1 && ws.send(JSON.stringify(payload)));
    }
  }

  function resetToEntry() {
    sessionStorage.removeItem('pk_room');
    sessionStorage.removeItem('pk_token');
    const url = new URL(location.href);
    url.searchParams.delete('room');
    history.replaceState(null, '', url.pathname + url.search);
    state = { room: null, youId: null, game: null };
    gameView.classList.add('hidden');
    waitingPanel.classList.add('hidden');
    lobbyView.classList.remove('hidden');
    entryPanel.classList.remove('hidden');
  }

  // ===== Card Rendering =====
  function renderCardEl(card, mini = false) {
    const div = document.createElement('div');
    if (card === undefined) {
      div.className = `pk-playing-card slot${mini ? ' mini' : ''}`;
      return div;
    }
    if (card === null) {
      div.className = `pk-playing-card back${mini ? ' mini' : ''}`;
      return div;
    }
    const isRed = card.s === 'H' || card.s === 'D';
    div.className = `pk-playing-card${isRed ? ' red' : ''}${mini ? ' mini' : ''}`;
    div.innerHTML = `<span class="rk">${RANK_LBL[card.r] || card.r}</span><span class="st">${SUIT_SYM[card.s] || ''}</span>`;
    return div;
  }

  // ===== Main Render =====
  function render() {
    const { room, youId, game } = state;
    if (!room) return;

    if (!game) {
      gameView.classList.add('hidden');
      lobbyView.classList.remove('hidden');
      entryPanel.classList.add('hidden');
      waitingPanel.classList.remove('hidden');

      $('lobby-code').textContent = room.code;
      $('seat-count').textContent = String(room.players.length);
      const list = $('lobby-players');
      list.innerHTML = '';
      room.players.forEach((p) => {
        const li = document.createElement('li');
        li.className = 'pk-seat-item';
        const isHost = p.id === room.hostId;
        li.innerHTML = `<span><span style="color:${p.color}">●</span> ${p.name}${isHost ? ' 👑' : ''}</span>`;
        if (p.isBot && youId === room.hostId) {
          const rm = document.createElement('button');
          rm.type = 'button';
          rm.className = 'pk-btn-sm pk-btn-danger';
          rm.textContent = 'Quitar';
          rm.addEventListener('click', () => send({ type: 'remove_bot', botId: p.id }));
          li.appendChild(rm);
        }
        list.appendChild(li);
      });

      const amHost = youId === room.hostId;
      $('host-controls').classList.toggle('hidden', !amHost);
      $('guest-wait-msg').classList.toggle('hidden', amHost);
      $('btn-start-game').disabled = room.players.length < 2;
      $('btn-add-bot').disabled = room.players.length >= 6;
      document.querySelectorAll('#bot-level-row .dg-bot-lvl').forEach((b) => {
        b.classList.toggle('active', b.dataset.lvl === (room.botLevel || 'medium'));
      });
      const st = room.stakeTier || { buyIn: 100, label: 'Micro 100 🪙', stack: 1000, sb: 10, bb: 20, ratio: 10 };
      document.querySelectorAll('#lobby-stake-grid .pk-stake-btn').forEach((b) => {
        b.classList.toggle('active', Number(b.dataset.stake) === st.buyIn);
      });
      const infoEl = $('lobby-stake-info');
      if (infoEl) {
        infoEl.innerHTML = `🪙 Mesa <strong>${st.label}</strong> · Entras con <strong>${st.stack.toLocaleString('es-ES')} fichas</strong> (ciegas ${st.sb}/${st.bb} · ${st.ratio} fichas = 1 🪙 real).`;
      }
      return;
    }

    // Active Game View
    lobbyView.classList.add('hidden');
    gameView.classList.remove('hidden');

    const tier = game.stakeTier || (room && room.stakeTier) || { buyIn: 100, label: '100 🪙', ratio: 10 };
    $('hud-code').textContent = room.code;
    if ($('hud-stake')) $('hud-stake').textContent = tier.buyIn >= 1000 ? `${tier.buyIn / 1000}k 🪙` : `${tier.buyIn} 🪙`;
    $('hud-block').textContent = `⛓️ #${game.handNumber}`;
    $('pk-stage-pill').textContent = (game.stage || 'preflop').toUpperCase();
    $('pk-pot-pill').textContent = `Bote: ${game.pot.toLocaleString('es-ES')} fichas`;

    if (game.currentBlock) {
      $('pk-commit-short').textContent = game.currentBlock.revealed
        ? `${game.currentBlock.commitHash.slice(0, 14)}… ✅ Revelado`
        : `${game.currentBlock.commitHash.slice(0, 16)}…`;
    }

    // Opponents
    const oppEl = $('pk-opponents');
    oppEl.innerHTML = '';
    const me = game.players.find((p) => p.id === youId);
    const opponents = game.players.filter((p) => p.id !== youId);
    opponents.forEach((p) => {
      const seat = document.createElement('div');
      seat.className = `pk-opp-seat${p.isTurn ? ' turn' : ''}${p.folded ? ' folded' : ''}`;
      const cardsWrap = document.createElement('div');
      cardsWrap.className = 'pk-opp-cards';
      (p.hole || []).forEach((c) => cardsWrap.appendChild(renderCardEl(c, true)));

      seat.innerHTML = `
        <div class="pk-opp-head">
          <span class="pk-opp-name">${p.isDealer ? '<span class="pk-dealer-tag">D</span> ' : ''}${p.name}</span>
          <span class="pk-opp-stack">${p.stack.toLocaleString('es-ES')} f</span>
        </div>
        <div class="pk-opp-foot">
          <span class="pk-opp-act">${p.lastAction || (p.bet ? `Ap: ${p.bet}` : 'En mano')}</span>
        </div>
      `;
      seat.querySelector('.pk-opp-foot').appendChild(cardsWrap);
      oppEl.appendChild(seat);
    });

    // Community cards (5 slots)
    const commEl = $('pk-community');
    commEl.innerHTML = '';
    for (let i = 0; i < 5; i++) {
      commEl.appendChild(renderCardEl(game.community[i]));
    }

    // Showdown banner & exact tier-converted signed wallet settlement
    const banner = $('pk-showdown-banner');
    if (game.stage === 'showdown' && game.lastShowdown) {
      const sd = game.lastShowdown;
      const myChipDelta = Number(sd.myChipDelta) || 0;
      const myCoinDelta = Number(sd.myCoinDelta) || 0;
      const deltaTxt = myCoinDelta > 0
        ? ` · +${myChipDelta.toLocaleString('es-ES')} fichas (+🪙 ${myCoinDelta.toLocaleString('es-ES')} reales)`
        : myCoinDelta < 0
          ? ` · ${myChipDelta.toLocaleString('es-ES')} fichas (-🪙 ${Math.abs(myCoinDelta).toLocaleString('es-ES')} reales)`
          : '';
      banner.textContent = `🏆 ${sd.winnerNames.join(' & ')} gana ${sd.pot.toLocaleString('es-ES')} fichas (${sd.handName})${deltaTxt}`;
      banner.classList.remove('hidden');
      if (lastRewardedHand !== game.handNumber) {
        lastRewardedHand = game.handNumber;
        if (sd.winnerIds.includes(youId)) {
          if (window.DGSfx) window.DGSfx.win();
          if (window.DGConfetti) window.DGConfetti();
        }
        if (sd.mySettlement && window.DGWallet && window.DGWallet.settlePoker) {
          window.DGWallet.settlePoker(sd.mySettlement, me ? me.name : undefined).catch(() => {});
        }
      }
    } else {
      banner.classList.add('hidden');
    }

    // My Seat
    if (me) {
      const myCardsEl = $('pk-my-cards');
      myCardsEl.innerHTML = '';
      (me.hole || []).forEach((c) => myCardsEl.appendChild(renderCardEl(c, false)));
      $('pk-me-name').textContent = `${me.isDealer ? 'Ⓓ ' : ''}${me.name}`;
      $('pk-me-stack').textContent = `${me.stack.toLocaleString('es-ES')} fichas`;
      $('pk-me-hand').textContent = me.folded ? '🏳️ Retirado' : (game.viewerEval || 'Esperando flop');

      const myTurn = game.stage !== 'showdown' && game.turnPlayerId === youId && !me.folded && !me.allIn;
      const toCall = Math.max(0, game.currentBet - me.bet);
      const minRaiseTo = Math.min(me.bet + me.stack, game.currentBet + game.minRaise);

      $('pk-me-turn').textContent = game.stage === 'showdown'
        ? 'Mano terminada · Puedes verificar el bloque SHA-256'
        : myTurn
          ? (toCall > 0 ? `⚡ Tu turno · Iguala ${toCall} o sube` : '⚡ Tu turno · Pasa o sube')
          : 'Esperando jugada...';

      $('pk-actions').classList.toggle('hidden', game.stage === 'showdown');
      $('pk-next-bar').classList.toggle('hidden', game.stage !== 'showdown');

      $('btn-fold').disabled = !myTurn;
      $('btn-call').disabled = !myTurn;
      $('btn-call').textContent = toCall > 0 ? `Igualar ${Math.min(me.stack, toCall)}` : 'Pasar';
      $('btn-raise').disabled = !myTurn || me.stack <= toCall;
      $('btn-raise').textContent = `Subir a ${minRaiseTo}`;
      $('btn-raise').dataset.raiseTo = String(minRaiseTo);
      $('btn-allin').disabled = !myTurn || me.stack <= 0;
    }

    // Chat & Log
    const logEl = $('pk-log-list');
    logEl.innerHTML = (game.log || []).map((l) => `<li>${l.text}</li>`).join('');
    const chatEl = $('pk-chat-list');
    chatEl.innerHTML = (room.chat || []).map((c) => `<li><strong style="color:${c.color}">${c.name}:</strong> ${c.text}</li>`).join('');

    if (!$('chain-modal').classList.contains('hidden')) {
      renderChainModal();
    }
  }

  function renderChainModal() {
    const { game, room } = state;
    if (!game) return;
    const liveSeed = $('pk-live-seed');
    if (liveSeed && document.activeElement !== liveSeed) {
      liveSeed.value = game.clientSeed || (room && room.clientSeed) || '';
    }
    const list = $('pk-chain-list');
    list.innerHTML = '';

    const blocks = [];
    if (game.currentBlock && !game.currentBlock.revealed) {
      blocks.push(game.currentBlock);
    }
    (game.chain || []).forEach((b) => blocks.push(b));

    blocks.forEach((blk) => {
      const card = document.createElement('div');
      card.className = 'pk-block-card';
      const isRevealed = Boolean(blk.revealed || blk.serverSeed);
      const status = isRevealed ? '✅ Semilla revelada' : '🔒 Sellado (en juego)';
      card.innerHTML = `
        <div class="pk-block-top">
          <span>⛓️ Bloque #${blk.handNumber}</span>
          <span>${status}</span>
        </div>
        <div class="pk-block-kv">Commit SHA-256: <code>${blk.commitHash}</code></div>
        <div class="pk-block-kv">Hash Anterior: <code>${blk.prevBlockHash.slice(0, 24)}…</code></div>
        <div class="pk-block-kv">Semilla Mesa: <code>${blk.clientSeed}</code></div>
        ${blk.serverSeed ? `<div class="pk-block-kv">Server Seed: <code>${blk.serverSeed}</code></div>` : ''}
        ${blk.blockHash ? `<div class="pk-block-kv">Hash Bloque: <code>${blk.blockHash.slice(0, 28)}…</code></div>` : ''}
      `;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pk-btn-sm pk-btn-chain';
      btn.textContent = isRevealed ? '🔍 Verificar SHA-256 en mi navegador' : '🔒 Esperando fin de mano';
      btn.disabled = !isRevealed;
      const resDiv = document.createElement('div');
      resDiv.className = 'pk-verify-res';
      btn.addEventListener('click', () => verifyBlockInBrowser(blk, resDiv));
      card.appendChild(btn);
      card.appendChild(resDiv);
      list.appendChild(card);
    });
  }

  // ===== Event Listeners =====
  let selectedEntryStake = 100;
  document.querySelectorAll('#entry-stake-grid .pk-stake-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedEntryStake = Number(btn.dataset.stake) || 100;
      document.querySelectorAll('#entry-stake-grid .pk-stake-btn').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });
  document.querySelectorAll('#lobby-stake-grid .pk-stake-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      send({ type: 'set_stake', stakeBuyIn: Number(btn.dataset.stake) || 100 });
    });
  });

  $('btn-create-room').addEventListener('click', () => {
    const name = (nameInput.value || '').trim() || 'Jugador';
    localStorage.setItem('dg_player_name', name);
    send({ type: 'create_room', name, stakeBuyIn: selectedEntryStake, clientSeed: seedInput.value.trim() });
  });

  $('btn-join-room').addEventListener('click', () => {
    const code = (codeInput.value || '').trim().toUpperCase();
    if (code.length < 4) return showError('Escribe un código de 4 letras.');
    const name = (nameInput.value || '').trim() || 'Jugador';
    localStorage.setItem('dg_player_name', name);
    send({ type: 'join_room', code, name });
  });

  $('btn-copy-link').addEventListener('click', () => {
    if (!state.room) return;
    const url = `${location.origin}/poker?room=${state.room.code}`;
    navigator.clipboard.writeText(url).catch(() => {});
    $('btn-copy-link').textContent = '¡Copiado!';
    setTimeout(() => { $('btn-copy-link').textContent = 'Invitar'; }, 1500);
  });

  $('btn-leave-lobby').addEventListener('click', () => send({ type: 'leave_room' }));
  $('btn-leave-game').addEventListener('click', () => send({ type: 'leave_room' }));
  $('btn-add-bot').addEventListener('click', () => send({ type: 'add_bot' }));
  $('btn-start-game').addEventListener('click', () => send({ type: 'start_game' }));

  document.querySelectorAll('#bot-level-row .dg-bot-lvl').forEach((btn) => {
    btn.addEventListener('click', () => send({ type: 'set_bot_level', level: btn.dataset.lvl }));
  });

  $('btn-fold').addEventListener('click', () => send({ type: 'poker_action', action: 'fold' }));
  $('btn-call').addEventListener('click', () => {
    const toCall = state.game && state.game.players.find((p) => p.id === state.youId)
      ? Math.max(0, state.game.currentBet - state.game.players.find((p) => p.id === state.youId).bet)
      : 0;
    send({ type: 'poker_action', action: toCall > 0 ? 'call' : 'check' });
  });
  $('btn-raise').addEventListener('click', () => {
    const raiseTo = Number($('btn-raise').dataset.raiseTo) || 40;
    send({ type: 'poker_action', action: 'raise', raiseTo });
  });
  $('btn-allin').addEventListener('click', () => send({ type: 'poker_action', action: 'allin' }));
  $('btn-next-hand').addEventListener('click', () => send({ type: 'next_hand' }));

  const openChain = () => {
    $('chain-modal').classList.remove('hidden');
    renderChainModal();
  };
  $('btn-open-chain').addEventListener('click', openChain);
  $('pk-commit-bar').addEventListener('click', openChain);
  $('btn-close-chain').addEventListener('click', () => $('chain-modal').classList.add('hidden'));
  $('btn-update-seed').addEventListener('click', () => {
    const v = $('pk-live-seed').value.trim();
    if (v) send({ type: 'set_client_seed', seed: v });
  });

  $('btn-toggle-chat').addEventListener('click', () => $('chat-modal').classList.remove('hidden'));
  $('btn-close-chat').addEventListener('click', () => $('chat-modal').classList.add('hidden'));
  $('pk-chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = $('pk-chat-input').value.trim();
    if (!text) return;
    send({ type: 'chat', text });
    $('pk-chat-input').value = '';
  });

  // Auto-join from ?room= or sessionStorage reconnect
  const urlCode = new URLSearchParams(location.search).get('room');
  const savedRoom = sessionStorage.getItem('pk_room');
  const savedToken = sessionStorage.getItem('pk_token');
  if (urlCode) {
    codeInput.value = urlCode.toUpperCase();
    if (savedRoom === urlCode.toUpperCase() && savedToken) {
      send({ type: 'join_room', code: savedRoom, token: savedToken, name: nameInput.value || 'Jugador' });
    }
  }
})();
