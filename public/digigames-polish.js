(() => {
  'use strict';

  const MUTE_KEY = 'dg_sfx_muted';
  let ctx = null;
  let muted = localStorage.getItem(MUTE_KEY) === '1';

  function getCtx() {
    if (muted) return null;
    if (!ctx && (window.AudioContext || window.webkitAudioContext)) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration = 0.12, type = 'sine', gainVal = 0.08, delay = 0) {
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  window.DGSfx = {
    isMuted: () => muted,
    toggleMute: () => {
      muted = !muted;
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
      updateMuteBtn();
      return muted;
    },
    turn: () => {
      tone(523.25, 0.14, 'triangle', 0.09, 0);
      tone(659.25, 0.18, 'triangle', 0.09, 0.11);
    },
    play: () => {
      tone(440, 0.08, 'sine', 0.06, 0);
    },
    chat: () => {
      tone(740, 0.07, 'sine', 0.04, 0);
    },
    error: () => {
      tone(210, 0.16, 'sawtooth', 0.04, 0);
    },
    win: () => {
      tone(523.25, 0.15, 'triangle', 0.1, 0);
      tone(659.25, 0.15, 'triangle', 0.1, 0.12);
      tone(783.99, 0.18, 'triangle', 0.1, 0.24);
      tone(1046.5, 0.38, 'triangle', 0.11, 0.38);
    }
  };

  window.DGBanner = function showBanner(text, variant = 'turn') {
    const existing = document.querySelector('.dg-turn-banner');
    if (existing) existing.remove();
    const el = document.createElement('div');
    el.className = `dg-turn-banner${variant === 'win' ? ' dg-win' : ''}`;
    el.textContent = text;
    document.body.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 2300);
  };

  window.DGConfetti = function launchConfetti() {
    const colors = ['#f59e0b', '#10b981', '#3b82f6', '#ef4444', '#a855f7', '#eab308'];
    for (let i = 0; i < 42; i++) {
      const piece = document.createElement('div');
      piece.className = 'dg-confetti-piece';
      piece.style.left = `${Math.random() * 100}vw`;
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = `${Math.random() * 0.6}s`;
      piece.style.animationDuration = `${2.0 + Math.random() * 1.2}s`;
      document.body.appendChild(piece);
      setTimeout(() => { if (piece.parentNode) piece.remove(); }, 3800);
    }
  };

  let muteBtn = null;
  function updateMuteBtn() {
    if (!muteBtn) return;
    muteBtn.textContent = muted ? '🔇' : '🔊';
    muteBtn.classList.toggle('muted', muted);
    muteBtn.title = muted ? 'Activar sonidos' : 'Silenciar sonidos';
  }

  function mountMuteBtn() {
    if (document.querySelector('.dg-mute-btn')) return;
    const anchor = document.getElementById('btn-copy-game-link');
    const soloBar = !anchor ? document.querySelector('.vb-top-right, .sd-top-right, .pl-top-right, .mj-top-right, .bl-top-right, .ah-top-right, .cb-top-right, .vl-top-right') : null;
    if ((!anchor || !anchor.parentNode) && !soloBar) return;
    muteBtn = document.createElement('button');
    muteBtn.type = 'button';
    muteBtn.className = 'btn btn-ghost btn-sm dg-mute-btn';
    muteBtn.setAttribute('aria-label', 'Sonido');
    muteBtn.addEventListener('click', () => window.DGSfx.toggleMute());
    if (anchor && anchor.parentNode) {
      anchor.parentNode.insertBefore(muteBtn, anchor);
    } else {
      soloBar.insertBefore(muteBtn, soloBar.firstChild);
    }
    updateMuteBtn();
  }

  function findZoomTarget() {
    return document.querySelector(
      '[data-dg-zoom], .scr-board-wrap, .uc-table, .fl-arena, .br-table, .br-players-grid'
    );
  }

  let zoomScale = 1;
  let panX = 0;
  let panY = 0;

  function applyZoom(nextScale) {
    zoomScale = Math.max(0.75, Math.min(3.0, Math.round(nextScale * 100) / 100));
    if (zoomScale <= 1.01) {
      panX = 0;
      panY = 0;
    }
    const target = findZoomTarget();
    if (target) {
      target.classList.add('dg-zoom-target');
      target.style.transform = (zoomScale === 1 && panX === 0 && panY === 0)
        ? ''
        : `translate3d(${panX}px, ${panY}px, 0) scale(${zoomScale})`;
    }
    const pctBtn = document.getElementById('dg-zoom-reset');
    if (pctBtn) pctBtn.textContent = `${Math.round(zoomScale * 100)}%`;
  }

  function isGameVisible() {
    const gv = document.getElementById('game-view');
    return Boolean(gv && !gv.classList.contains('hidden'));
  }

  function syncZoomBarVisibility(bar) {
    if (!bar) return;
    const show = isGameVisible();
    bar.style.display = show ? 'flex' : 'none';
    if (!show && (zoomScale !== 1 || panX !== 0 || panY !== 0)) applyZoom(1);
  }

  function mountZoomBar() {
    if (document.querySelector('.dg-zoom-bar')) return;
    const target = findZoomTarget();
    if (!target) return;
    target.classList.add('dg-zoom-target');
    const host = target.parentNode || document.body;
    host.classList.add('dg-zoom-host');

    const bar = document.createElement('div');
    bar.className = 'dg-zoom-bar';
    bar.setAttribute('aria-label', 'Controles de zoom');

    const btnIn = document.createElement('button');
    btnIn.type = 'button';
    btnIn.title = 'Acercar';
    btnIn.setAttribute('aria-label', 'Acercar');
    btnIn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
    btnIn.addEventListener('click', () => applyZoom(zoomScale + 0.25));

    const btnReset = document.createElement('button');
    btnReset.id = 'dg-zoom-reset';
    btnReset.type = 'button';
    btnReset.className = 'dg-zoom-pct';
    btnReset.title = 'Restablecer zoom';
    btnReset.textContent = '100%';
    btnReset.addEventListener('click', () => { panX = 0; panY = 0; applyZoom(1); });

    const btnOut = document.createElement('button');
    btnOut.type = 'button';
    btnOut.title = 'Alejar';
    btnOut.setAttribute('aria-label', 'Alejar');
    btnOut.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
    btnOut.addEventListener('click', () => applyZoom(zoomScale - 0.25));

    bar.append(btnIn, btnReset, btnOut);
    host.appendChild(bar);
    syncZoomBarVisibility(bar);

    // Mouse wheel zoom (works on first tick anywhere inside the board host)
    host.addEventListener('wheel', (e) => {
      if (!isGameVisible()) return;
      if (e.target.closest('input, select, textarea, .uc-drawer, .fl-drawer, .br-drawer')) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.16 : -0.16;
      applyZoom(zoomScale + delta);
    }, { passive: false });

    // 2-finger pinch-to-zoom + 2-finger pan on touchscreens (Catan-style intuitive pinch)
    let pinching = false;
    let pinchStartDist = 0;
    let pinchStartScale = 1;
    let pinchStartMidX = 0;
    let pinchStartMidY = 0;
    let pinchStartPanX = 0;
    let pinchStartPanY = 0;

    host.addEventListener('touchstart', (e) => {
      if (!isGameVisible() || e.touches.length !== 2) return;
      if (e.target.closest('.dg-zoom-bar, input, select, textarea')) return;
      pinching = true;
      panCandidate = false;
      isPanning = false;
      const [t0, t1] = [e.touches[0], e.touches[1]];
      pinchStartDist = Math.max(10, Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY));
      pinchStartScale = zoomScale;
      pinchStartMidX = (t0.clientX + t1.clientX) / 2;
      pinchStartMidY = (t0.clientY + t1.clientY) / 2;
      pinchStartPanX = panX;
      pinchStartPanY = panY;
    }, { passive: true });

    host.addEventListener('touchmove', (e) => {
      if (!pinching || e.touches.length !== 2) return;
      e.preventDefault();
      const [t0, t1] = [e.touches[0], e.touches[1]];
      const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
      const midX = (t0.clientX + t1.clientX) / 2;
      const midY = (t0.clientY + t1.clientY) / 2;
      const nextScale = pinchStartScale * (dist / pinchStartDist);
      panX = pinchStartPanX + (midX - pinchStartMidX);
      panY = pinchStartPanY + (midY - pinchStartMidY);
      applyZoom(nextScale);
    }, { passive: false });

    host.addEventListener('touchend', (e) => {
      if (pinching && e.touches.length < 2) {
        pinching = false;
        if (zoomScale <= 1.03) {
          panX = 0;
          panY = 0;
          applyZoom(1);
        }
      }
    }, { passive: true });

    // Drag to pan when zoomed in (ignores UI buttons/rack tiles/inputs, allows board cells/tiles with 6px threshold)
    let panCandidate = false;
    let isPanning = false;
    let startX = 0;
    let startY = 0;
    let origX = 0;
    let origY = 0;

    host.addEventListener('pointerdown', (e) => {
      if (!isGameVisible() || pinching) return;
      if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 1) return;
      if (e.target.closest('.dg-zoom-bar, input, select, textarea, canvas, .scr-tile, .uc-card-btn, .fl-answer-card, .br-card-btn')) return;
      const btn = e.target.closest('button');
      const isBoardTile = btn && (
        btn.classList.contains('scr-cell') ||
        btn.classList.contains('aj-sq') ||
        btn.classList.contains('mj-tile') ||
        btn.classList.contains('flota-cell') ||
        btn.classList.contains('go-cell') ||
        btn.classList.contains('sd-cell')
      );
      if (btn && !isBoardTile) return;
      if (zoomScale <= 1.01 && e.button !== 1) return;
      panCandidate = true;
      isPanning = false;
      startX = e.clientX;
      startY = e.clientY;
      origX = panX;
      origY = panY;
    });

    window.addEventListener('pointermove', (e) => {
      if (!panCandidate || pinching) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!isPanning) {
        if (Math.hypot(dx, dy) < 6) return;
        isPanning = true;
        host.style.cursor = 'grabbing';
      }
      panX = origX + dx;
      panY = origY + dy;
      applyZoom(zoomScale);
    });

    window.addEventListener('pointerup', () => {
      if (!panCandidate) return;
      panCandidate = false;
      if (isPanning) {
        isPanning = false;
        host.style.cursor = '';
        // Suppress accidental click on a cell/tile right after panning
        const suppressClick = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
        host.addEventListener('click', suppressClick, { capture: true, once: true });
        setTimeout(() => host.removeEventListener('click', suppressClick, { capture: true }), 60);
      }
    });

    const gv = document.getElementById('game-view');
    if (gv && window.MutationObserver) {
      const obs = new MutationObserver(() => syncZoomBarVisibility(bar));
      obs.observe(gv, { attributes: true, attributeFilter: ['class'] });
    }
  }

  function mountRoomActionFeedback() {
    const wireBtn = (id, busyText) => {
      const btn = document.getElementById(id);
      if (!btn || btn.dataset.dgWired) return;
      btn.dataset.dgWired = '1';
      const origText = btn.textContent;
      let timer = null;
      const restore = () => {
        if (timer) { clearTimeout(timer); timer = null; }
        btn.disabled = false;
        btn.textContent = origText;
      };
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        queueMicrotask(() => {
          const errNow = document.getElementById('lobby-error');
          const waitNow = document.getElementById('waiting-panel');
          if ((errNow && !errNow.classList.contains('hidden')) || (waitNow && !waitNow.classList.contains('hidden'))) return;
          btn.disabled = true;
          btn.textContent = busyText;
          timer = setTimeout(restore, 2500);
        });
      });
      const errEl = document.getElementById('lobby-error');
      const waitEl = document.getElementById('waiting-panel');
      const gameEl = document.getElementById('game-view');
      if (window.MutationObserver) {
        if (errEl) {
          new MutationObserver(() => {
            if (!errEl.classList.contains('hidden')) restore();
          }).observe(errEl, { attributes: true, attributeFilter: ['class'] });
        }
        if (waitEl) {
          new MutationObserver(() => {
            if (!waitEl.classList.contains('hidden')) restore();
          }).observe(waitEl, { attributes: true, attributeFilter: ['class'] });
        }
        if (gameEl) {
          new MutationObserver(() => {
            if (!gameEl.classList.contains('hidden')) restore();
          }).observe(gameEl, { attributes: true, attributeFilter: ['class'] });
        }
      }
    };
    wireBtn('btn-create-room', '⏳ Creando sala...');
    wireBtn('btn-join-room', '⏳ Entrando...');
  }

  function mountGlobalPlayerName() {
    const NAME_KEYS = [
      'dg_player_name', 'catan_name', 'scrabble_name', 'gf_name',
      'cuatro_name', 'ajedrez_name', 'go_name', 'dibuja_name',
      'flota_name', 'cartas_name', 'filtro_name', 'brote_name'
    ];
    const readName = () => {
      for (const k of NAME_KEYS) {
        const v = (localStorage.getItem(k) || '').trim();
        if (v && v.toLowerCase() !== 'jugador') return v.slice(0, 22);
      }
      return '';
    };
    const saveName = (raw) => {
      const v = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 22);
      if (!v) return;
      for (const k of NAME_KEYS) {
        try { localStorage.setItem(k, v); } catch {}
      }
    };
    const selectors = [
      'input[id$="player-name"]',
      'input[id$="-name"]',
      '#playerName',
      '#pName',
      '#name-input'
    ];
    const inputs = document.querySelectorAll(selectors.join(','));
    const saved = readName();
    inputs.forEach((inp) => {
      if (inp.id === 'dgw-name-input' || inp.id === 'dgw-import-input' || inp.id === 'dgw-code-box') return;
      if (saved && !inp.value.trim()) {
        inp.value = saved;
      }
      inp.addEventListener('change', () => saveName(inp.value));
      inp.addEventListener('blur', () => saveName(inp.value));
    });
    window.addEventListener('dg-wallet-change', (e) => {
      const n = e && e.detail && e.detail.name;
      if (!n || n === 'Jugador') return;
      saveName(n);
      inputs.forEach((inp) => {
        if (inp.id === 'dgw-name-input' || inp.id === 'dgw-import-input' || inp.id === 'dgw-code-box') return;
        inp.value = n;
      });
    });
  }

  function mountGameCoinEconomy() {
    const path = (window.location && window.location.pathname) || '';
    // Caballos, Vuelo and Poker manage their own exact bet stakes/settlements directly via DGWallet
    const isBettingGame = path.includes('caballos') || path.includes('vuelo') || path.includes('poker') || path === '/';

    if (!window.DGWallet && !document.querySelector('script[src*="dg-wallet.js"]')) {
      const s = document.createElement('script');
      s.src = '/dg-wallet.js';
      s.async = true;
      document.head.appendChild(s);
    }

    if (isBettingGame) return;

    // Charge 50-coin entry (free if < 50) when starting a new match/game
    let lastEntryAt = 0;
    const triggerEntry = () => {
      const now = Date.now();
      if (now - lastEntryAt < 4000) return;
      lastEntryAt = now;
      if (window.DGWallet && window.DGWallet.enterGame) {
        window.DGWallet.enterGame().catch(() => {});
      }
    };
    ['btn-play', 'btn-start-game', 'btn-start', 'btn-new-game'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', triggerEntry);
    });

    // Automatically award signed coins whenever a non-betting game submits a win/score to /api/leaderboard/score
    if (!window.__dgFetchRewardWrapped && typeof window.fetch === 'function') {
      window.__dgFetchRewardWrapped = true;
      const origFetch = window.fetch.bind(window);
      window.fetch = function (input, init) {
        const url = typeof input === 'string' ? input : (input && input.url) || '';
        const resPromise = origFetch(input, init);
        if (url.includes('/api/leaderboard/score') && init && init.body && typeof init.body === 'string') {
          try {
            const payload = JSON.parse(init.body);
            if (payload && payload.game && payload.game !== 'caballos' && payload.game !== 'vuelo') {
              resPromise.then((resp) => {
                if (resp && resp.ok && window.DGWallet && window.DGWallet.claimReward) {
                  window.DGWallet.claimReward({
                    diff: payload.diff,
                    score: payload.score,
                    name: payload.name
                  }).catch(() => {});
                }
              }).catch(() => {});
            }
          } catch {}
        }
        return resPromise;
      };
    }
  }

  function mountPolish() {
    mountMuteBtn();
    mountZoomBar();
    mountRoomActionFeedback();
    mountGlobalPlayerName();
    mountGameCoinEconomy();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountPolish);
  } else {
    mountPolish();
  }
})();
