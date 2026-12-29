(() => {
  'use strict';

  const TOKEN_KEY = 'dg_wallet_token';
  const CHIPS_KEY = 'dg_chips';
  const NAME_KEYS = [
    'dg_player_name', 'catan_name', 'scrabble_name', 'gf_name',
    'cuatro_name', 'ajedrez_name', 'go_name', 'dibuja_name',
    'flota_name', 'cartas_name', 'filtro_name', 'brote_name',
    'ludo_name', 'bingo_name', 'bomba_name'
  ];

  let state = {
    token: localStorage.getItem(TOKEN_KEY) || '',
    chips: Math.max(0, parseInt(localStorage.getItem(CHIPS_KEY) || '1000', 10) || 1000),
    name: '',
    synced: false
  };

  function readSavedName() {
    for (const k of NAME_KEYS) {
      const v = (localStorage.getItem(k) || '').trim();
      if (v) return v.slice(0, 22);
    }
    return '';
  }
  state.name = readSavedName() || 'Jugador';

  function saveNameEverywhere(raw) {
    const clean = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 22);
    if (!clean || clean === 'Jugador') return;
    for (const k of NAME_KEYS) {
      try { localStorage.setItem(k, clean); } catch {}
    }
  }

  function applyState(next) {
    if (typeof next.token === 'string' && next.token) {
      state.token = next.token;
      localStorage.setItem(TOKEN_KEY, next.token);
    }
    if (Number.isFinite(Number(next.chips))) {
      state.chips = Math.max(0, Math.floor(Number(next.chips)));
      localStorage.setItem(CHIPS_KEY, String(state.chips));
    }
    if (typeof next.name === 'string' && next.name.trim()) {
      state.name = next.name.trim().slice(0, 22);
      if (state.name !== 'Jugador') {
        saveNameEverywhere(state.name);
      }
    }
    state.synced = true;
    updateAllBadges();
    window.dispatchEvent(new CustomEvent('dg-wallet-change', { detail: { ...state } }));
  }

  function updateAllBadges() {
    const label = state.name && state.name !== 'Jugador'
      ? `👤 ${state.name} · 🪙 ${state.chips.toLocaleString('es-ES')}`
      : `🪙 ${state.chips.toLocaleString('es-ES')}`;
    document.querySelectorAll('[data-dg-wallet-chips]').forEach((el) => {
      el.textContent = label;
    });
    const modalBal = document.getElementById('dgw-balance');
    if (modalBal) modalBal.textContent = `🪙 ${state.chips.toLocaleString('es-ES')} fichas`;
    const modalCode = document.getElementById('dgw-code-box');
    if (modalCode) modalCode.value = state.token || '';
    const modalName = document.getElementById('dgw-name-input');
    if (modalName && document.activeElement !== modalName) {
      modalName.value = state.name && state.name !== 'Jugador' ? state.name : '';
    }
  }

  async function postJson(url, body) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    });
    const data = await res.json().catch(() => ({ ok: false, error: 'Error de red' }));
    if (!res.ok && !data.error) data.error = `HTTP ${res.status}`;
    return data;
  }

  let txQueue = Promise.resolve();
  let mutationSeq = 0;

  function enqueueTx(fn) {
    const run = txQueue.then(fn, fn);
    txQueue = run.then(() => {}, () => {});
    return run;
  }

  async function sync(overrideName) {
    const startMut = mutationSeq;
    return enqueueTx(async () => {
      if (mutationSeq !== startMut) return { ok: true, skipped: true, chips: state.chips, token: state.token, name: state.name };
      const name = (overrideName || readSavedName() || state.name || 'Jugador').trim().slice(0, 22);
      const data = await postJson('/api/wallet/sync', { token: state.token, name });
      if (data && data.ok && mutationSeq === startMut) {
        applyState(data);
      }
      return data;
    });
  }

  async function importCode(code, overrideName) {
    return enqueueTx(async () => {
      const clean = String(code || '').trim();
      if (!clean) return { ok: false, error: 'Pega un código de cartera válido.' };
      const name = (overrideName || '').trim().slice(0, 22);
      const data = await postJson('/api/wallet/sync', { importCode: clean, name });
      if (data && data.ok) {
        mutationSeq += 1;
        applyState(data);
      }
      return data;
    });
  }

  async function refill(overrideName) {
    return enqueueTx(async () => {
      const name = (overrideName || readSavedName() || state.name).trim().slice(0, 22);
      const data = await postJson('/api/wallet/refill', { token: state.token, name });
      if (data && data.ok) {
        mutationSeq += 1;
        applyState(data);
      }
      return data;
    });
  }

  async function betCaballos({ stake, horseIdx, oddsList, name }) {
    return enqueueTx(async () => {
      const data = await postJson('/api/wallet/caballos/bet', {
        token: state.token,
        name: (name || readSavedName() || state.name).trim().slice(0, 22),
        stake,
        horseIdx,
        oddsList
      });
      if (data && data.ok) {
        mutationSeq += 1;
        applyState(data);
      }
      return data;
    });
  }

  async function startVuelo({ stake, name }) {
    return enqueueTx(async () => {
      const data = await postJson('/api/wallet/vuelo/start', {
        token: state.token,
        name: (name || readSavedName() || state.name).trim().slice(0, 22),
        stake
      });
      if (data && data.ok) {
        mutationSeq += 1;
        applyState(data);
      }
      return data;
    });
  }

  async function watchVuelo(roundId, signal) {
    const res = await fetch(`/api/wallet/vuelo/watch/${encodeURIComponent(roundId)}`, { signal });
    return res.json().catch(() => ({ ok: false }));
  }

  async function cashoutVuelo({ roundId, autoTarget }) {
    return enqueueTx(async () => {
      const data = await postJson('/api/wallet/vuelo/cashout', { roundId, autoTarget });
      if (data && data.ok) {
        mutationSeq += 1;
        applyState(data);
      }
      return data;
    });
  }

  async function enterGame(overrideName) {
    return enqueueTx(async () => {
      const name = (overrideName || readSavedName() || state.name).trim().slice(0, 22);
      const data = await postJson('/api/wallet/game/enter', { token: state.token, name });
      if (data && data.ok) {
        mutationSeq += 1;
        applyState(data);
        if (data.fee > 0) showCoinToast(`-🪙 ${data.fee} entrada`, false);
      }
      return data;
    });
  }

  async function claimReward({ diff, score, name }) {
    return enqueueTx(async () => {
      const finalName = (name || readSavedName() || state.name).trim().slice(0, 22);
      const data = await postJson('/api/wallet/game/reward', {
        token: state.token,
        name: finalName,
        diff,
        score
      });
      if (data && data.ok) {
        mutationSeq += 1;
        applyState(data);
        if (data.reward > 0) showCoinToast(`+🪙 ${data.reward} ¡Premio!`, true);
      }
      return data;
    });
  }

  async function settlePoker(settlement, name) {
    if (!settlement) return { ok: false };
    return enqueueTx(async () => {
      const finalName = (name || readSavedName() || state.name).trim().slice(0, 22);
      const data = await postJson('/api/wallet/poker/settle', {
        token: state.token,
        name: finalName,
        settlement
      });
      if (data && data.ok) {
        mutationSeq += 1;
        applyState(data);
        if (!data.alreadySettled && data.delta > 0) {
          showCoinToast(`+🪙 ${data.delta.toLocaleString('es-ES')} ganancia neta`, true);
        } else if (!data.alreadySettled && data.delta < 0) {
          showCoinToast(`-🪙 ${Math.abs(data.delta).toLocaleString('es-ES')} en mano`, false);
        }
      }
      return data;
    });
  }

  function showCoinToast(text, positive = true) {
    if (!document.body) return;
    let toast = document.getElementById('dgw-coin-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'dgw-coin-toast';
      toast.style.cssText = [
        'position:fixed', 'top:62px', 'left:50%', 'transform:translate(-50%,-10px)',
        'z-index:9998', 'padding:7px 14px', 'border-radius:999px',
        'font-family:"Plus Jakarta Sans",system-ui,sans-serif',
        'font-size:0.82rem', 'font-weight:800', 'pointer-events:none',
        'opacity:0', 'transition:opacity 0.22s ease, transform 0.22s ease',
        'box-shadow:0 10px 26px rgba(0,0,0,0.45)', 'white-space:nowrap'
      ].join(';');
      document.body.appendChild(toast);
    }
    toast.textContent = text;
    toast.style.background = positive
      ? 'linear-gradient(135deg, #16a34a, #059669)'
      : 'linear-gradient(135deg, #b45309, #92400e)';
    toast.style.color = '#fff';
    toast.style.border = positive
      ? '1px solid rgba(134, 239, 172, 0.7)'
      : '1px solid rgba(253, 224, 71, 0.65)';
    toast.style.opacity = '1';
    toast.style.transform = 'translate(-50%, 0)';
    clearTimeout(toast._t);
    toast._t = setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translate(-50%, -10px)';
    }, 2400);
  }

  // ===== Transfer / Backup & Global Name Modal UI =====
  let modalInjected = false;
  function ensureModal() {
    if (modalInjected) return;
    modalInjected = true;

    const style = document.createElement('style');
    style.textContent = `
      .dgw-overlay {
        position: fixed; inset: 0; z-index: 9999;
        background: rgba(2, 6, 23, 0.78); backdrop-filter: blur(6px);
        display: flex; align-items: center; justify-content: center; padding: 14px;
      }
      .dgw-overlay.hidden { display: none !important; }
      .dgw-card {
        width: min(410px, 100%); border-radius: 18px; padding: 18px;
        background: #0f172a; border: 1px solid rgba(251, 191, 36, 0.42);
        color: #f8fafc; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
        font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
        display: flex; flex-direction: column; gap: 12px;
      }
      .dgw-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .dgw-title { font-size: 1.05rem; font-weight: 800; display: flex; align-items: center; gap: 6px; }
      .dgw-close {
        background: rgba(255,255,255,0.08); border: 1px solid rgba(148,163,184,0.3);
        color: #f8fafc; border-radius: 8px; width: 30px; height: 30px; cursor: pointer; font-weight: 800;
      }
      .dgw-bal-box {
        background: linear-gradient(135deg, rgba(245, 158, 11, 0.18), rgba(16, 185, 129, 0.12));
        border: 1px solid rgba(251, 191, 36, 0.45); border-radius: 12px; padding: 10px 12px;
        display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
      }
      .dgw-bal { font-size: 1.15rem; font-weight: 900; color: #fde68a; }
      .dgw-shield {
        font-size: 0.68rem; font-weight: 800; color: #86efac;
        background: rgba(16, 185, 129, 0.18); border: 1px solid rgba(52, 211, 153, 0.4);
        padding: 3px 8px; border-radius: 999px;
      }
      .dgw-sec { display: flex; flex-direction: column; gap: 6px; }
      .dgw-label { font-size: 0.74rem; font-weight: 700; color: #cbd5e1; }
      .dgw-code-row { display: flex; gap: 6px; }
      .dgw-input {
        flex: 1; min-width: 0; padding: 8px 10px; border-radius: 9px;
        border: 1px solid rgba(148, 163, 184, 0.35); background: rgba(2, 6, 23, 0.78);
        color: #f8fafc; font-size: 0.8rem; font-family: inherit;
      }
      .dgw-input.mono { font-size: 0.76rem; font-family: ui-monospace, monospace; }
      .dgw-btn {
        padding: 8px 12px; border-radius: 9px; border: 1px solid transparent;
        font-size: 0.78rem; font-weight: 800; cursor: pointer; white-space: nowrap;
      }
      .dgw-btn-gold { background: linear-gradient(135deg, #f59e0b, #d97706); color: #111827; }
      .dgw-btn-blue { background: linear-gradient(135deg, #38bdf8, #6366f1); color: #fff; }
      .dgw-btn-green { background: linear-gradient(135deg, #10b981, #059669); color: #fff; }
      .dgw-msg { font-size: 0.76rem; font-weight: 700; min-height: 18px; }
      .dgw-msg.ok { color: #4ade80; }
      .dgw-msg.err { color: #fda4af; }
      .dgw-hint { font-size: 0.71rem; color: #94a3b8; line-height: 1.35; }
    `;
    document.head.appendChild(style);

    const overlay = document.createElement('div');
    overlay.id = 'dgw-overlay';
    overlay.className = 'dgw-overlay hidden';
    overlay.innerHTML = `
      <div class="dgw-card" role="dialog" aria-modal="true" aria-label="Mi Perfil y Cartera DigiGames">
        <div class="dgw-head">
          <div class="dgw-title">👤 Mi Perfil & Cartera</div>
          <button type="button" class="dgw-close" id="dgw-close" aria-label="Cerrar">✕</button>
        </div>
        <div class="dgw-bal-box">
          <span class="dgw-bal" id="dgw-balance">🪙 1,000 fichas</span>
          <span class="dgw-shield">🔒 Firma segura</span>
        </div>
        <div class="dgw-sec">
          <label class="dgw-label" for="dgw-name-input">Tu nombre global (se rellena solo en los 19 juegos)</label>
          <div class="dgw-code-row">
            <input id="dgw-name-input" class="dgw-input" type="text" maxlength="22" placeholder="Ej. Ulises" autocomplete="off" />
            <button type="button" class="dgw-btn dgw-btn-green" id="dgw-save-name">Guardar</button>
          </div>
        </div>
        <div class="dgw-sec">
          <label class="dgw-label" for="dgw-code-box">Tu código de respaldo (llévalo a otro teléfono o PC)</label>
          <div class="dgw-code-row">
            <input id="dgw-code-box" class="dgw-input mono" type="text" readonly />
            <button type="button" class="dgw-btn dgw-btn-gold" id="dgw-copy">📋 Copiar</button>
          </div>
        </div>
        <div class="dgw-sec">
          <label class="dgw-label" for="dgw-import-input">¿Ya tienes un código? Pégalo aquí para cargar tus fichas</label>
          <div class="dgw-code-row">
            <input id="dgw-import-input" class="dgw-input mono" type="text" placeholder="DG2.eyJ2Ijox..." autocomplete="off" />
            <button type="button" class="dgw-btn dgw-btn-blue" id="dgw-import-btn">Cargar</button>
          </div>
        </div>
        <div class="dgw-msg" id="dgw-msg"></div>
        <p class="dgw-hint">Tus fichas y nombre se firman en el servidor sin usar Firestore ni gastar créditos. Si alguien altera las fichas en el navegador, la firma se rechaza.</p>
      </div>
    `;
    document.body.appendChild(overlay);

    const close = () => overlay.classList.add('hidden');
    overlay.querySelector('#dgw-close').addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });

    const msgEl = overlay.querySelector('#dgw-msg');
    const setMsg = (text, ok) => {
      msgEl.textContent = text;
      msgEl.className = `dgw-msg ${ok ? 'ok' : 'err'}`;
    };

    const saveNameHandler = async () => {
      const inp = overlay.querySelector('#dgw-name-input');
      const v = inp.value.replace(/\s+/g, ' ').trim().slice(0, 22);
      if (!v) return setMsg('❌ Escribe un nombre válido.', false);
      saveNameEverywhere(v);
      const res = await sync(v);
      if (res && res.ok) {
        setMsg(`✅ Nombre guardado: "${res.name}" (se usará en todos los juegos).`, true);
      } else {
        setMsg('✅ Nombre guardado localmente.', true);
      }
    };
    overlay.querySelector('#dgw-save-name').addEventListener('click', saveNameHandler);
    overlay.querySelector('#dgw-name-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); saveNameHandler(); }
    });

    overlay.querySelector('#dgw-copy').addEventListener('click', async () => {
      const code = state.token;
      if (!code) return setMsg('Esperando sincronización...', false);
      try {
        await navigator.clipboard.writeText(code);
        setMsg('✅ Código copiado. Guárdalo o pégalo en otro dispositivo.', true);
      } catch {
        const box = overlay.querySelector('#dgw-code-box');
        box.select();
        document.execCommand('copy');
        setMsg('✅ Código copiado.', true);
      }
    });

    overlay.querySelector('#dgw-import-btn').addEventListener('click', async () => {
      const inp = overlay.querySelector('#dgw-import-input');
      const res = await importCode(inp.value);
      if (res && res.ok) {
        inp.value = '';
        setMsg(`✅ Cartera cargada (${res.name}): 🪙 ${res.chips.toLocaleString('es-ES')} fichas`, true);
      } else {
        setMsg(`❌ ${(res && res.error) || 'Código inválido.'}`, false);
      }
    });
  }

  async function openModal() {
    ensureModal();
    if (!state.synced || !state.token) {
      await sync();
    }
    updateAllBadges();
    const msgEl = document.getElementById('dgw-msg');
    if (msgEl) msgEl.textContent = '';
    document.getElementById('dgw-overlay').classList.remove('hidden');
  }

  // Auto-bind any [data-dg-wallet-open] buttons and sync once on load
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-dg-wallet-open]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        openModal();
      });
    });
    updateAllBadges();
    sync().catch(() => {});
  });

  window.DGWallet = {
    get chips() { return state.chips; },
    get token() { return state.token; },
    get name() { return state.name; },
    sync,
    importCode,
    refill,
    betCaballos,
    startVuelo,
    watchVuelo,
    cashoutVuelo,
    enterGame,
    claimReward,
    settlePoker,
    showCoinToast,
    openModal
  };
})();
