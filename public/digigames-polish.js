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
    if (!anchor || !anchor.parentNode) return;
    muteBtn = document.createElement('button');
    muteBtn.type = 'button';
    muteBtn.className = 'btn btn-ghost btn-sm dg-mute-btn';
    muteBtn.setAttribute('aria-label', 'Sonido');
    muteBtn.addEventListener('click', () => window.DGSfx.toggleMute());
    anchor.parentNode.insertBefore(muteBtn, anchor);
    updateMuteBtn();
  }

  function findZoomTarget() {
    return document.querySelector(
      '[data-dg-zoom], #scrabble-board, .scr-board, .uc-table, .fl-arena, .br-table, .br-players-grid'
    );
  }

  let zoomScale = 1;
  function applyZoom(nextScale) {
    zoomScale = Math.max(0.6, Math.min(1.8, Math.round(nextScale * 10) / 10));
    const target = findZoomTarget();
    if (target) {
      target.classList.add('dg-zoom-target');
      target.style.transform = zoomScale === 1 ? '' : `scale(${zoomScale})`;
    }
    const label = document.getElementById('dg-zoom-level');
    if (label) label.textContent = `${Math.round(zoomScale * 100)}%`;
  }

  function isGameVisible() {
    const gv = document.getElementById('game-view');
    return Boolean(gv && !gv.classList.contains('hidden'));
  }

  function syncZoomBarVisibility(bar) {
    if (!bar) return;
    const show = isGameVisible();
    bar.style.display = show ? 'inline-flex' : 'none';
    if (!show && zoomScale !== 1) applyZoom(1);
  }

  function mountZoomBar() {
    if (document.querySelector('.dg-zoom-bar')) return;
    if (!findZoomTarget()) return;
    const bar = document.createElement('div');
    bar.className = 'dg-zoom-bar';
    bar.setAttribute('aria-label', 'Controles de zoom');

    const btnOut = document.createElement('button');
    btnOut.type = 'button';
    btnOut.textContent = '−';
    btnOut.title = 'Alejar';
    btnOut.addEventListener('click', () => applyZoom(zoomScale - 0.1));

    const label = document.createElement('span');
    label.id = 'dg-zoom-level';
    label.className = 'dg-zoom-level';
    label.textContent = '100%';

    const btnIn = document.createElement('button');
    btnIn.type = 'button';
    btnIn.textContent = '+';
    btnIn.title = 'Acercar';
    btnIn.addEventListener('click', () => applyZoom(zoomScale + 0.1));

    const btnReset = document.createElement('button');
    btnReset.type = 'button';
    btnReset.textContent = '↺';
    btnReset.title = 'Restablecer zoom';
    btnReset.addEventListener('click', () => applyZoom(1));

    bar.append(btnOut, label, btnIn, btnReset);
    const target = findZoomTarget();
    if (target && target.parentNode) {
      target.parentNode.insertBefore(bar, target);
    } else {
      document.body.appendChild(bar);
    }
    syncZoomBarVisibility(bar);

    const gv = document.getElementById('game-view');
    if (gv && window.MutationObserver) {
      const obs = new MutationObserver(() => syncZoomBarVisibility(bar));
      obs.observe(gv, { attributes: true, attributeFilter: ['class'] });
    }
  }

  function mountPolish() {
    mountMuteBtn();
    mountZoomBar();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountPolish);
  } else {
    mountPolish();
  }
})();
