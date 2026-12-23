// Creates the key that identifies this server to the services that deliver notifications.
// The key goes straight to Cloudflare and is never shown. With --local, it goes to .dev.vars, for this computer only.
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';

const NAME = 'VAPID_JWK';
const local = process.argv.includes('--local');
const wrangler = (args, options) => execFileSync('npx', ['wrangler', ...args], { encoding: 'utf8', ...options });

const exists = local
  ? existsSync('.dev.vars') && readFileSync('.dev.vars', 'utf8').includes(`${NAME}=`)
  : JSON.parse(wrangler(['secret', 'list', '--format', 'json'])).some(({ name }) => name === NAME);

if (exists) {
  // With a new key, every phone would have to turn reminders on again.
  console.log('There is already a key. Nothing changed.');
} else {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const { kty, crv, x, y, d } = await crypto.subtle.exportKey('jwk', pair.privateKey);
  const key = JSON.stringify({ kty, crv, x, y, d });
  if (local) appendFileSync('.dev.vars', `${NAME}='${key}'\n`, { mode: 0o600 });
  else wrangler(['secret', 'put', NAME], { input: key, stdio: ['pipe', 'inherit', 'inherit'] });
  console.log(local ? 'The key is in .dev.vars.' : 'The key is saved in Cloudflare.');
}
