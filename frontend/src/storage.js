// Storage for saved results. Replaces the Claude Artifact database with two standard options:
//
//   api   - the FastAPI backend (backend/) stores records in SQLite. Each browser gets an
//           anonymous client id kept in localStorage and sent as the X-Client-Id header,
//           so different browsers keep separate histories. There is no login.
//   local - everything stays in this browser's localStorage (used on static hosting such as
//           GitHub Pages, or whenever the backend can't be reached).
//
// The app always reads from an in-memory copy, so the page stays responsive. Writes to the
// server are queued and retried if the network fails.

import { okRec } from './records.js';

export const LOCAL_KEY = 'iq-history-v1';
export const CLIENT_KEY = 'iq-client-id';

export const STATUS = {
  wait: 'Connecting to your saved history…',
  api: 'Saved on this app’s server under an anonymous ID kept in this browser. Other browsers have their own history.',
  local: 'Your history is saved in this browser only.',
  retry: 'Couldn’t reach the server just now. Your latest changes are kept on this page and will be sent again shortly.',
};

function makeId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') return globalThis.crypto.randomUUID();
  let s = '';
  for (let i = 0; i < 32; i++) s += Math.floor(Math.random() * 16).toString(16);
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}

/** The anonymous id for this browser, created on first use. */
export function clientId(ls) {
  let id = null;
  try {
    id = ls.getItem(CLIENT_KEY);
  } catch {
    /* storage unavailable */
  }
  if (!id || !/^[A-Za-z0-9-]{8,64}$/.test(id)) {
    id = makeId();
    try {
      ls.setItem(CLIENT_KEY, id);
    } catch {
      /* storage unavailable: the id lasts for this page only */
    }
  }
  return id;
}

const memoryStorage = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};

/**
 * Create the store.
 * @param {object} o
 * @param {'auto'|'api'|'local'} [o.prefer] auto tries the API first and falls back to local
 * @param {string} [o.apiBase] prefix for API URLs; '' means same origin
 * @param {Function} [o.onChange] called after any change to the records
 * @param {Function} [o.onStatus] called with a human-readable status line
 */
export function createStore({
  prefer = 'auto',
  apiBase = '',
  onChange = () => {},
  onStatus = () => {},
  fetchImpl = globalThis.fetch ? globalThis.fetch.bind(globalThis) : null,
  storage = (() => {
    try {
      return globalThis.localStorage || memoryStorage();
    } catch {
      return memoryStorage();
    }
  })(),
  retryMs = 15000,
} = {}) {
  let mode = 'wait';
  const recs = new Map();
  const pending = new Map(); // id -> record to PUT, or null to DELETE
  const cid = clientId(storage);
  let flushing = false;
  let retryTimer = null;

  const url = (p) => apiBase.replace(/\/$/, '') + p;
  async function api(path, opt = {}) {
    const res = await fetchImpl(url(path), {
      ...opt,
      headers: { 'Content-Type': 'application/json', 'X-Client-Id': cid },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.status === 204 ? null : res.json();
  }

  function persistLocal() {
    try {
      storage.setItem(LOCAL_KEY, JSON.stringify([...recs.values()]));
    } catch {
      /* quota or private mode: keep working in memory */
    }
  }
  function loadLocal() {
    try {
      const raw = JSON.parse(storage.getItem(LOCAL_KEY) || '[]');
      return Array.isArray(raw) ? raw.map(okRec).filter(Boolean) : [];
    } catch {
      return [];
    }
  }

  function scheduleRetry() {
    if (retryTimer) return;
    retryTimer = setTimeout(() => {
      retryTimer = null;
      flush();
    }, retryMs);
  }

  async function flush() {
    if (mode !== 'api' || flushing || !pending.size) return;
    flushing = true;
    let failed = false;
    try {
      for (const [id, rec] of [...pending]) {
        try {
          const path = `/api/records/${encodeURIComponent(id)}`;
          if (rec === null) await api(path, { method: 'DELETE' });
          else await api(path, { method: 'PUT', body: JSON.stringify(rec) });
          if (pending.get(id) === rec) pending.delete(id);
        } catch {
          failed = true;
          break;
        }
      }
    } finally {
      flushing = false;
    }
    if (failed) {
      onStatus(STATUS.retry);
      scheduleRetry();
    } else if (pending.size) {
      flush();
    } else {
      onStatus(STATUS.api);
    }
    onChange();
  }

  return {
    get mode() {
      return mode;
    },
    get clientId() {
      return cid;
    },

    /** Decide between API and local storage and load existing records. */
    async init() {
      const early = new Map(recs); // anything saved before init finished
      let loaded = null;
      if (prefer !== 'local' && fetchImpl) {
        try {
          const h = await api('/api/health');
          if (h && h.status === 'ok') {
            const list = await api('/api/records');
            loaded = Array.isArray(list) ? list.map(okRec).filter(Boolean) : [];
          }
        } catch {
          loaded = null;
        }
      }
      recs.clear();
      if (loaded) {
        mode = 'api';
        loaded.forEach((r) => recs.set(r.id, r));
        early.forEach((r, id) => recs.set(id, r));
        onStatus(STATUS.api);
        flush();
      } else {
        mode = 'local';
        loadLocal().forEach((r) => recs.set(r.id, r));
        early.forEach((r, id) => recs.set(id, r));
        pending.forEach((r, id) => {
          if (r === null) recs.delete(id);
        });
        pending.clear();
        persistLocal();
        onStatus(STATUS.local);
      }
      onChange();
    },

    /** All records, oldest first. */
    all() {
      return [...recs.values()].sort((a, b) => (a.at || 0) - (b.at || 0));
    },

    /** Insert or replace records. */
    saveMany(list) {
      list.forEach((r) => {
        const c = { ...r };
        recs.set(c.id, c);
        if (mode !== 'local') pending.set(c.id, c);
      });
      if (mode === 'local') persistLocal();
      else flush();
      onChange();
    },

    /** Delete records by id. */
    remove(ids) {
      ids.forEach((id) => {
        recs.delete(id);
        if (mode !== 'local') pending.set(id, null);
      });
      if (mode === 'local') persistLocal();
      else flush();
      onChange();
    },

    /** True once a record is stored durably (in localStorage, or confirmed by the server). */
    isSaved(id) {
      return mode === 'local' ? recs.has(id) : mode === 'api' ? recs.has(id) && !pending.has(id) : false;
    },
  };
}
