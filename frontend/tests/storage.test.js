import { describe, it, expect, vi } from 'vitest';
import { createStore, LOCAL_KEY, CLIENT_KEY } from '../src/storage.js';

const memStorage = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
};
const rec = (id, at = 1) => ({ id, kind: 'drill', cat: 'Logic', n: 4, of: 6, at });

function fakeServer() {
  const db = new Map();
  const calls = [];
  const fetchImpl = vi.fn(async (url, opt = {}) => {
    const method = opt.method || 'GET';
    calls.push({ url, method, client: opt.headers['X-Client-Id'] });
    const json = (body, status = 200) => ({ ok: status < 300, status, json: async () => body });
    if (url.endsWith('/api/health')) return json({ status: 'ok' });
    if (url.endsWith('/api/records') && method === 'GET') return json([...db.values()]);
    const id = decodeURIComponent(url.split('/api/records/')[1]);
    if (method === 'PUT') {
      db.set(id, JSON.parse(opt.body));
      return json(JSON.parse(opt.body));
    }
    if (method === 'DELETE') {
      db.delete(id);
      return { ok: true, status: 204, json: async () => null };
    }
    return json({}, 404);
  });
  return { db, calls, fetchImpl };
}

describe('local mode', () => {
  it('persists records in localStorage and reloads them', async () => {
    const storage = memStorage();
    const s1 = createStore({ prefer: 'local', storage, fetchImpl: null });
    await s1.init();
    expect(s1.mode).toBe('local');
    s1.saveMany([rec('d1'), rec('d2', 2)]);
    s1.remove(['d1']);
    const s2 = createStore({ prefer: 'local', storage, fetchImpl: null });
    await s2.init();
    expect(s2.all().map((r) => r.id)).toEqual(['d2']);
    expect(JSON.parse(storage.getItem(LOCAL_KEY)).length).toBe(1);
  });

  it('ignores corrupted local data', async () => {
    const storage = memStorage();
    storage.setItem(LOCAL_KEY, '{not json');
    const s = createStore({ prefer: 'local', storage, fetchImpl: null });
    await s.init();
    expect(s.all()).toEqual([]);
  });

  it('falls back to local when the server is unreachable', async () => {
    const statuses = [];
    const s = createStore({
      storage: memStorage(),
      fetchImpl: async () => {
        throw new Error('offline');
      },
      onStatus: (t) => statuses.push(t),
    });
    await s.init();
    expect(s.mode).toBe('local');
    expect(statuses.at(-1)).toMatch(/this browser only/);
  });
});

describe('api mode', () => {
  it('loads, saves and deletes through the API with a stable client id', async () => {
    const storage = memStorage();
    const srv = fakeServer();
    srv.db.set('old', rec('old', 0));
    const s = createStore({ storage, fetchImpl: srv.fetchImpl });
    await s.init();
    expect(s.mode).toBe('api');
    expect(s.all().map((r) => r.id)).toEqual(['old']);
    s.saveMany([rec('d1', 5)]);
    await vi.waitFor(() => expect(s.isSaved('d1')).toBe(true));
    expect(srv.db.has('d1')).toBe(true);
    s.remove(['old']);
    await vi.waitFor(() => expect(srv.db.has('old')).toBe(false));
    const ids = new Set(srv.calls.map((c) => c.client));
    expect(ids.size).toBe(1);
    expect([...ids][0]).toBe(storage.getItem(CLIENT_KEY));
  });

  it('keeps unsent changes and retries after a failure', async () => {
    const srv = fakeServer();
    let down = false;
    const flaky = async (url, opt) => {
      if (down && opt && opt.method === 'PUT') throw new Error('network');
      return srv.fetchImpl(url, opt);
    };
    const statuses = [];
    const s = createStore({ storage: memStorage(), fetchImpl: flaky, retryMs: 20, onStatus: (t) => statuses.push(t) });
    await s.init();
    down = true;
    s.saveMany([rec('d9', 9)]);
    await vi.waitFor(() => expect(statuses.at(-1)).toMatch(/Couldn’t reach the server/));
    expect(s.isSaved('d9')).toBe(false);
    expect(s.all().some((r) => r.id === 'd9')).toBe(true);
    down = false;
    await vi.waitFor(() => expect(s.isSaved('d9')).toBe(true));
    expect(srv.db.has('d9')).toBe(true);
  });

  it('keeps records saved before the store finished connecting', async () => {
    const srv = fakeServer();
    const s = createStore({ storage: memStorage(), fetchImpl: srv.fetchImpl });
    s.saveMany([rec('early', 3)]);
    await s.init();
    await vi.waitFor(() => expect(srv.db.has('early')).toBe(true));
  });
});
