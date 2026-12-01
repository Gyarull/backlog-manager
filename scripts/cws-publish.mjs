// Sube un zip a la Chrome Web Store y lo envía a revisión (API v2, cuenta de servicio).
// Uso: node scripts/cws-publish.mjs .output/backlog-manager-chrome-cws.zip
// Variables de entorno:
//   CWS_SERVICE_ACCOUNT  JSON de la clave de la cuenta de servicio (secreto de GitHub)
//   CWS_PUBLISHER_ID     ID del publicador (Panel → Configuración)
//   CWS_EXTENSION_ID     ID del elemento en la tienda (32 letras)
// Sin dependencias: el token se obtiene firmando un JWT con node:crypto.
import { readFileSync } from 'node:fs';
import { createSign } from 'node:crypto';

const zipPath = process.argv[2];
const { CWS_SERVICE_ACCOUNT, CWS_PUBLISHER_ID, CWS_EXTENSION_ID } = process.env;
if (!zipPath || !CWS_SERVICE_ACCOUNT || !CWS_PUBLISHER_ID || !CWS_EXTENSION_ID) {
  console.error('Usage: CWS_SERVICE_ACCOUNT=... CWS_PUBLISHER_ID=... CWS_EXTENSION_ID=... node scripts/cws-publish.mjs <zip>');
  process.exit(1);
}

const API = 'https://chromewebstore.googleapis.com';
const ITEM = `publishers/${CWS_PUBLISHER_ID}/items/${CWS_EXTENSION_ID}`;
const SCOPE = 'https://www.googleapis.com/auth/chromewebstore';

const b64url = (data) => Buffer.from(data).toString('base64url');

async function accessToken() {
  const sa = JSON.parse(CWS_SERVICE_ACCOUNT);
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64url(JSON.stringify({ iss: sa.client_email, scope: SCOPE, aud: sa.token_uri, iat: now, exp: now + 3600 }));
  const signature = createSign('RSA-SHA256').update(`${header}.${claims}`).sign(sa.private_key, 'base64url');
  const res = await fetch(sa.token_uri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${header}.${claims}.${signature}`,
    }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`Token: ${res.status} ${JSON.stringify(json)}`);
  return json.access_token;
}

const token = await accessToken();

async function call(method, url, body, headers = {}) {
  const res = await fetch(url, { method, body, headers: { Authorization: `Bearer ${token}`, ...headers } });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { raw: text }; }
  if (!res.ok) throw new Error(`${method} ${url.replace(API, '')}: ${res.status} ${JSON.stringify(json)}`);
  return json;
}

const fetchStatus = () => call('GET', `${API}/v2/${ITEM}:fetchStatus`);

// 1. Si ya hay una versión en revisión, subir otra la reemplazaría y reiniciaría la espera: no se sigue.
const before = await fetchStatus();
console.log('Status:', JSON.stringify(before));
const pending = before.submittedItemRevisionStatus?.state;
if (pending && /PENDING|REVIEW/i.test(pending)) {
  console.log(`::warning::Chrome Web Store: another version is still in review (${pending}). Upload skipped; run the "Chrome Web Store" workflow again once it is approved.`);
  process.exit(0);
}

// 2. Subir el zip (el cuerpo es el archivo).
let upload = await call('POST', `${API}/upload/v2/${ITEM}:upload`, readFileSync(zipPath), {
  'Content-Type': 'application/zip',
});
console.log('Upload:', JSON.stringify(upload));
let state = upload.uploadState ?? '';
for (let i = 0; i < 20 && /IN_PROGRESS/.test(state); i++) {
  await new Promise((r) => setTimeout(r, 5000));
  const s = await fetchStatus();
  state = s.lastAsyncUploadState ?? state;
  console.log('Upload state:', state);
}
if (!/SUCCEEDED|SUCCESS/.test(state)) throw new Error(`Upload did not succeed: ${state} ${JSON.stringify(upload)}`);

// 3. Enviar a revisión. Se publica sola cuando Google la aprueba.
const published = await call('POST', `${API}/v2/${ITEM}:publish`, JSON.stringify({ publishType: 'DEFAULT_PUBLISH' }), {
  'Content-Type': 'application/json',
});
console.log('Publish:', JSON.stringify(published));
console.log(`::notice::Chrome Web Store: version ${upload.crxVersion ?? ''} submitted for review (${published.state ?? 'ok'}).`);
