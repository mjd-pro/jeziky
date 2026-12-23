// Headless Jeziky hub — e.g. for an always-on PC, a NAS or a Raspberry Pi.
//   node dist-electron/hub-cli.cjs [--data <dir>] [--name <name>] [--port 47821]
import os from 'node:os';
import path from 'node:path';
import QRCode from 'qrcode';
import { startHubServer } from './hubServer';
import { formatCode, pairUri } from '../src/sync/protocol';

function arg(name: string) {
  const i = process.argv.indexOf('--' + name);
  return i > 0 ? process.argv[i + 1] : undefined;
}

(async () => {
  const hub = await startHubServer({
    dataDir: arg('data') ?? path.join(os.homedir(), '.jezik-hub'),
    name: arg('name') ?? os.hostname(),
    port: arg('port') ? Number(arg('port')) : undefined,
    log: (s) => console.log(new Date().toISOString(), s),
  });
  const p = hub.pairInfo();
  console.log(`\nJeziky hub "${p.name}" (id ${p.hubId})`);
  console.log(`Addresses: ${p.addrs.join(', ') || '(no LAN address found)'}`);
  console.log(`Pairing code: ${formatCode(p.token)}\n`);
  console.log(await QRCode.toString(pairUri(p), { type: 'terminal', small: true }));
  const stop = async () => {
    await hub.close();
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
})();
