// Persists in-progress Islas de Comercio rooms to a single Firestore document so a Cloud Run
// instance restart/recycle does not wipe ongoing games. 1 gzip+v8 snapshot, debounced writes.
const v8 = require('v8');
const zlib = require('zlib');

const GCP_PROJECT = process.env.GOOGLE_CLOUD_PROJECT || process.env.GCP_PROJECT || 'starlit-axis-m8spf';
const FIRESTORE_DB = process.env.FIRESTORE_DB || 'digigames-rank-db';
const DOC_URL = `https://firestore.googleapis.com/v1/projects/${GCP_PROJECT}/databases/${FIRESTORE_DB}/documents/room_snapshots/islas`;
const DEBOUNCE_MS = 20000;
const MAX_AGE_MS = 6 * 60 * 60 * 1000;

let tokenCache = null;
let tokenExp = 0;
async function getToken() {
  const now = Date.now();
  if (tokenCache && now < tokenExp - 60000) return tokenCache;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 2000);
    const res = await fetch('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token',
      { headers: { 'Metadata-Flavor': 'Google' }, signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) return null;
    const j = await res.json();
    tokenCache = j.access_token;
    tokenExp = now + (Number(j.expires_in) || 1800) * 1000;
    return tokenCache;
  } catch { return null; }
}

function serializeRooms(rooms) {
  const out = [];
  const now = Date.now();
  for (const room of rooms.values()) {
    if (!room || now - (room.createdAt || now) > MAX_AGE_MS) continue;
    if (room.game && room.game.phase === 'finished') continue;
    if (!room.players.some((p) => !p.isBot)) continue;
    out.push({
      code: room.code,
      hostId: room.hostId,
      settings: room.settings,
      chat: (room.chat || []).slice(-40),
      createdAt: room.createdAt,
      players: room.players.map((p) => ({
        id: p.id, token: p.token, name: p.name, isBot: p.isBot, style: p.style,
        colorId: p.colorId, leftByChoice: p.leftByChoice || false
      })),
      game: room.game || null
    });
  }
  return out;
}

function createPersister({ rooms, CatanGame, onRestored }) {
  let dirty = false;
  let timer = null;
  let saving = Promise.resolve();

  async function save() {
    dirty = false;
    const token = await getToken();
    if (!token) return;
    try {
      const snap = serializeRooms(rooms);
      const payload = zlib.gzipSync(v8.serialize(snap), { level: 6 }).toString('base64');
      if (payload.length > 900000) { console.error('[persist] snapshot too large', payload.length); return; }
      const res = await fetch(DOC_URL, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: { updatedAt: { integerValue: String(Date.now()) }, payload: { stringValue: payload } } })
      });
      if (!res.ok) console.error('[persist] PATCH failed', res.status, (await res.text().catch(() => '')).slice(0, 160));
    } catch (e) { console.error('[persist] save error', e && e.message); }
  }

  function markDirty() {
    dirty = true;
    if (timer) return;
    timer = setTimeout(() => {
      timer = null;
      if (dirty) saving = saving.then(save);
    }, DEBOUNCE_MS);
    if (timer.unref) timer.unref();
  }

  async function flushNow() {
    if (timer) { clearTimeout(timer); timer = null; }
    saving = saving.then(save);
    return saving;
  }

  async function restore() {
    const token = await getToken();
    if (!token) return 0;
    try {
      const res = await fetch(DOC_URL, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) return 0;
      const doc = await res.json();
      const b64 = doc && doc.fields && doc.fields.payload && doc.fields.payload.stringValue;
      if (!b64) return 0;
      const snap = v8.deserialize(zlib.gunzipSync(Buffer.from(b64, 'base64')));
      let n = 0;
      for (const r of snap) {
        if (rooms.has(r.code)) continue;
        if (r.game) Object.setPrototypeOf(r.game, CatanGame.prototype);
        const room = {
          code: r.code, hostId: r.hostId, settings: r.settings, chat: r.chat || [],
          createdAt: r.createdAt || Date.now(), game: r.game || null,
          players: r.players.map((p) => ({ ...p, ws: null })),
          botTimer: null, turnDeadline: null, diceDeadline: null, lastTurnKey: null,
          botOfferedTradeThisTurn: false
        };
        rooms.set(room.code, room);
        n++;
        if (onRestored) onRestored(room);
      }
      return n;
    } catch (e) { console.error('[persist] restore error', e && e.message); return 0; }
  }

  return { markDirty, flushNow, restore };
}

module.exports = { createPersister };
