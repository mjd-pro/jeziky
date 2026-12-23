import { describe, expect, it } from 'vitest';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { Store, MemoryBackend } from '../src/core/store';
import { HubCore, newHubData } from '../src/sync/hub';
import { Syncer, fetchTransport, remoteFromPair, type Transport } from '../src/sync/client';
import { startHubServer } from '../electron/hubServer';
import { parsePairUri, pairUri } from '../src/sync/protocol';

async function client(name: string) {
  return new Store(new MemoryBackend()).init(name);
}
function memTransport(hub: HubCore): Transport {
  return async (_addr, token, p, body) => {
    if (!hub.checkToken(token)) throw new Error('wrong pairing code');
    const r = p === '/api/hello' ? hub.hello() : hub.sync(JSON.parse(JSON.stringify(body)));
    return JSON.parse(JSON.stringify(r));
  };
}

describe('sync via hub core', () => {
  it('two devices converge (events union, docs LWW)', async () => {
    const hub = new HubCore(newHubData('PC'));
    const tr = memTransport(hub);
    const pair = { hubId: hub.data.hubId, name: 'PC', token: hub.data.token, addrs: ['mem'] };
    const phone = await client('phone'), pc = await client('pc');
    for (const s of [phone, pc]) await s.saveMeta({ remotes: [remoteFromPair(pair)] });

    await phone.putDoc('person:k', { id: 'k', name: 'Kaja', color: '#000', ui: 'cs' });
    await phone.record({ k: 'rev', course: 'c', item: 'a1-01-001', r: 3, m: 'recog' } as never);
    await pc.record({ k: 'rev', course: 'c', item: 'a1-01-002', r: 4, m: 'intro' } as never);
    await new Promise((r) => setTimeout(r, 5));
    await pc.putDoc('person:k', { id: 'k', name: 'Kaja N.', color: '#000', ui: 'cs' });

    const sp = new Syncer(phone, tr), sc = new Syncer(pc, tr);
    await sp.syncAll(); await sc.syncAll(); await sp.syncAll();
    expect(sp.state.lastError).toBeUndefined();
    expect(phone.events.size).toBe(2);
    expect(pc.events.size).toBe(2);
    expect(phone.persons()[0].name).toBe('Kaja N.');
    expect(pc.persons()[0].name).toBe('Kaja N.');
    // idempotent: nothing new on repeat, and no echo pushes
    const before = hub.data.seq;
    await sp.syncAll(); await sc.syncAll();
    expect(hub.data.seq).toBe(before);
    expect(sp.state.lastResult).toBe('↓0 ↑0');
  });

  it('rejects a wrong token and pages large logs', async () => {
    const hub = new HubCore(newHubData('PC'));
    const s = await client('x');
    await s.saveMeta({ remotes: [remoteFromPair({ hubId: hub.data.hubId, name: 'PC', token: 'WRONGTOK', addrs: ['mem'] })] });
    const res = await new Syncer(s, memTransport(hub)).syncAll();
    expect(res.lastError).toMatch(/pairing code/);

    const big = await client('big');
    const evs = Array.from({ length: 4500 }, (_, i) => big.newEvent({ k: 'drill', course: 'c', drill: 'd' + i, ok: true } as never));
    await big.addEvents(evs);
    await big.saveMeta({ remotes: [remoteFromPair({ hubId: hub.data.hubId, name: 'PC', token: hub.data.token, addrs: ['mem'] })] });
    await new Syncer(big, memTransport(hub)).syncAll();
    const fresh = await client('fresh');
    await fresh.saveMeta({ remotes: [remoteFromPair({ hubId: hub.data.hubId, name: 'PC', token: hub.data.token, addrs: ['mem'] })] });
    await new Syncer(fresh, memTransport(hub)).syncAll();
    expect(fresh.events.size).toBe(4500);
  });

  it('pair URI round-trips', () => {
    const p = { hubId: 'abc', name: 'Matic PC', token: 'ABCD2345', addrs: ['192.168.1.5:47821', '10.0.0.2:47821'] };
    expect(parsePairUri(pairUri(p))).toEqual(p);
    expect(parsePairUri('hello')).toBeNull();
  });
});

describe('real HTTP hub server', () => {
  it('syncs two clients over HTTP and persists to disk', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jezik-hub-'));
    const srv = await startHubServer({ dataDir: dir, name: 'Test', port: 47900 });
    const info = srv.pairInfo();
    const pair = { ...info, addrs: [`127.0.0.1:${srv.port}`] };
    const a = await client('a'), b = await client('b');
    for (const s of [a, b]) await s.saveMeta({ remotes: [remoteFromPair(pair)] });
    await a.record({ k: 'act', course: 'c', a: 'session', ref: '2026-10-03' } as never);
    await new Syncer(a, fetchTransport).syncAll();
    const r = await new Syncer(b, fetchTransport).syncAll();
    expect(r.lastError).toBeUndefined();
    expect(b.events.size).toBe(1);
    // unauthorized
    const bad = await fetch(`http://127.0.0.1:${srv.port}/api/hello`, { headers: { 'x-jezik-token': 'nope' } });
    expect(bad.status).toBe(401);
    await srv.close();
    const saved = JSON.parse(fs.readFileSync(path.join(dir, 'jezik-hub.json'), 'utf8'));
    expect(saved.events.length).toBe(1);
    // restart keeps identity and data
    const srv2 = await startHubServer({ dataDir: dir, name: 'Test', port: 47900 });
    expect(srv2.pairInfo().hubId).toBe(info.hubId);
    expect(srv2.core.data.events.length).toBe(1);
    await srv2.close();
  });
});
