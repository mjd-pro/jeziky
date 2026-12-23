import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { HubCore, newHubData, type HubData } from '../src/sync/hub';
import { DEFAULT_PORT, TOKEN_HEADER, type PairInfo, type SyncRequest } from '../src/sync/protocol';

const MAX_BODY = 32 * 1024 * 1024;

export interface HubServer {
  core: HubCore;
  port: number;
  pairInfo(): PairInfo;
  close(): Promise<void>;
  flush(): void;
}

/** Private IPv4 addresses of this machine (Wi-Fi / Ethernet), best candidates first. */
export function lanAddresses(): string[] {
  const out: { addr: string; score: number }[] = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const ni of list ?? []) {
      if (ni.family !== 'IPv4' || ni.internal) continue;
      const a = ni.address;
      const isPrivate = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a);
      if (!isPrivate) continue;
      let score = a.startsWith('192.168.') ? 3 : a.startsWith('10.') ? 2 : 1;
      if (/vEthernet|VirtualBox|VMware|docker|br-|veth|utun|WSL|Hyper-V/i.test(name)) score -= 5;
      out.push({ addr: a, score });
    }
  }
  return out.sort((x, y) => y.score - x.score).map((x) => x.addr);
}

function loadData(file: string, name: string): HubData {
  try {
    const d = JSON.parse(fs.readFileSync(file, 'utf8')) as HubData;
    if (d.hubId && d.token && Array.isArray(d.events)) return d;
  } catch {
    /* first start or unreadable → new hub */
  }
  return newHubData(name);
}

function saveAtomic(file: string, data: HubData) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data));
  fs.renameSync(tmp, file);
}

export async function startHubServer(opts: { dataDir: string; name: string; port?: number; log?: (s: string) => void }): Promise<HubServer> {
  fs.mkdirSync(opts.dataDir, { recursive: true });
  const file = path.join(opts.dataDir, 'jezik-hub.json');
  const core = new HubCore(loadData(file, opts.name));
  const log = opts.log ?? (() => {});

  // keep a backup of the previous state once per start
  if (fs.existsSync(file)) fs.copyFileSync(file, file + '.bak');

  let dirty = false;
  let timer: NodeJS.Timeout | undefined;
  const flush = () => {
    if (!dirty) return;
    dirty = false;
    try {
      saveAtomic(file, core.data);
    } catch (e) {
      log('hub save failed: ' + (e as Error).message);
    }
  };
  core.onChange = () => {
    dirty = true;
    clearTimeout(timer);
    timer = setTimeout(flush, 500);
  };
  saveAtomic(file, core.data);

  const server = http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', `content-type, ${TOKEN_HEADER}`);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Private-Network', 'true');
    if (req.method === 'OPTIONS') return void res.writeHead(204).end();
    const send = (code: number, body: unknown) => {
      res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(body));
    };
    const url = (req.url ?? '').split('?')[0];
    if (url === '/' || url === '/api/ping') return send(200, { app: 'jezik' });
    if (!core.checkToken(req.headers[TOKEN_HEADER] as string)) return send(401, { error: 'bad token' });
    if (url === '/api/hello' && req.method === 'GET') return send(200, core.hello());
    if (url === '/api/sync' && req.method === 'POST') {
      const chunks: Buffer[] = [];
      let size = 0;
      req.on('data', (c: Buffer) => {
        size += c.length;
        if (size > MAX_BODY) {
          send(413, { error: 'too large' });
          req.destroy();
        } else chunks.push(c);
      });
      req.on('end', () => {
        if (res.writableEnded) return;
        try {
          const body = JSON.parse(Buffer.concat(chunks).toString('utf8')) as SyncRequest;
          const out = core.sync(body, req.socket.remoteAddress);
          log(`sync from ${body.devName ?? body.dev}: +${body.events?.length ?? 0} ev, ${out.events.length} back`);
          send(200, out);
        } catch (e) {
          send(400, { error: (e as Error).message });
        }
      });
      return;
    }
    send(404, { error: 'not found' });
  });

  const wanted = opts.port ?? DEFAULT_PORT;
  const port: number = await new Promise((resolve, reject) => {
    let p = wanted;
    const tryListen = () => {
      server.once('error', (e: NodeJS.ErrnoException) => {
        if (e.code === 'EADDRINUSE' && p < wanted + 10) {
          p++;
          tryListen();
        } else reject(e);
      });
      server.listen(p, '0.0.0.0', () => resolve(p));
    };
    tryListen();
  });
  log(`Jeziky hub listening on port ${port}`);

  return {
    core,
    port,
    flush,
    pairInfo: () => ({
      hubId: core.data.hubId,
      name: core.data.name,
      token: core.data.token,
      addrs: lanAddresses().map((a) => `${a}:${port}`),
    }),
    close: () =>
      new Promise<void>((r) => {
        flush();
        server.close(() => r());
      }),
  };
}
