// BCM Notifier - Cloudflare Worker (push reminders, walay payload = walay encryption)
// Bindings nga kinahanglan: KV namespace "SUBS"; Variables: VAPID_PUBLIC, VAPID_PRIVATE (secret), VAPID_SUBJECT
const MORNING = 6;    // 6:00 AM (oras sa user)
const EVENING = 19;   // 7:00 PM (oras sa user)
const MAX_SEND = 40;  // limit kada cron run (free plan: 50 subrequests)

const b64uToBytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0));
const bytesToB64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const enc = new TextEncoder();

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
const json = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { 'Content-Type': 'application/json', ...CORS } });

async function keyOf(endpoint) {
  const h = await crypto.subtle.digest('SHA-256', enc.encode(endpoint));
  return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join('');
}

// local day number ug oras base sa tz (minutos gikan sa UTC)
function localInfo(nowMs, tz) {
  const l = nowMs + tz * 60000;
  return { n: Math.floor(l / 864e5), h: new Date(l).getUTCHours() };
}

function isDue(meta, nowMs) {
  const { n, h } = localInfo(nowMs, meta.z || 0);
  if (meta.d === n) return null;                                  // nahuman na karon
  if (h >= MORNING && h < MORNING + 4 && meta.m !== n) return 'm'; // 6:00-9:59 AM
  if (h >= EVENING && h < 23 && meta.v !== n) return 'v';          // 7:00-10:59 PM
  return null;
}

let jwtCache = {};
async function vapidHeader(env, endpoint) {
  const aud = new URL(endpoint).origin;
  const now = Math.floor(Date.now() / 1000);
  const c = jwtCache[aud];
  if (c && c.exp - now > 3600) return c.h;
  const pub = b64uToBytes(env.VAPID_PUBLIC);
  const jwk = { kty: 'EC', crv: 'P-256', x: bytesToB64u(pub.slice(1, 33)), y: bytesToB64u(pub.slice(33, 65)), d: env.VAPID_PRIVATE, ext: true };
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const exp = now + 12 * 3600;
  const head = bytesToB64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = bytesToB64u(enc.encode(JSON.stringify({ aud, exp, sub: env.VAPID_SUBJECT || 'mailto:admin@example.com' })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head + '.' + body));
  const h = `vapid t=${head}.${body}.${bytesToB64u(sig)}, k=${env.VAPID_PUBLIC}`;
  jwtCache[aud] = { h, exp };
  return h;
}

async function sendPush(env, endpoint, ttl) {
  return fetch(endpoint, { method: 'POST', headers: { Authorization: await vapidHeader(env, endpoint), TTL: String(ttl), Urgency: 'normal' } });
}

async function handleSync(req, env) {
  let b; try { b = JSON.parse(await req.text()); } catch (e) { return json({ error: 'bad json' }, 400); }
  const ep = b.endpoint;
  if (typeof ep !== 'string' || !ep.startsWith('https://') || ep.length > 700) return json({ error: 'bad endpoint' }, 400);
  const tz = Math.max(-840, Math.min(840, parseInt(b.tz) || 0));
  const done = Number.isInteger(b.done) ? b.done : 0;
  const key = await keyOf(ep);
  const { metadata: old } = await env.SUBS.getWithMetadata(key);
  const now = Date.now(), { n, h } = localInfo(now, tz);
  let meta;
  if (!old) meta = { e: ep, z: tz, d: done, m: n, v: h >= EVENING ? n : 0 };  // bag-o: walay dayon nga notification karon
  else meta = { ...old, z: tz, d: Math.max(old.d || 0, done) };
  if (!old || old.z !== meta.z || old.d !== meta.d) await env.SUBS.put(key, '1', { metadata: meta });
  return json({ ok: true });
}

async function handleUnsub(req, env) {
  let b; try { b = JSON.parse(await req.text()); } catch (e) { return json({ error: 'bad json' }, 400); }
  if (typeof b.endpoint === 'string') await env.SUBS.delete(await keyOf(b.endpoint));
  return json({ ok: true });
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const p = new URL(req.url).pathname;
    if (req.method === 'POST' && p === '/sync') return handleSync(req, env);
    if (req.method === 'POST' && p === '/unsub') return handleUnsub(req, env);
    return json({ ok: true, service: 'bcm-notifier' });
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(run(env));
  }
};

async function run(env) {
  const now = Date.now();
  let cursor, sent = 0;
  do {
    const page = await env.SUBS.list({ cursor, limit: 1000 });
    for (const k of page.keys) {
      const meta = k.metadata;
      if (!meta || !meta.e) continue;
      const kind = isDue(meta, now);
      if (!kind) continue;
      if (sent >= MAX_SEND) return;
      sent++;
      let res;
      try { res = await sendPush(env, meta.e, kind === 'm' ? 7200 : 7200); } catch (e) { continue; }
      if (res.status === 404 || res.status === 410) { await env.SUBS.delete(k.name); continue; }
      if (res.status >= 200 && res.status < 300) {
        const { n } = localInfo(now, meta.z || 0);
        await env.SUBS.put(k.name, '1', { metadata: { ...meta, [kind]: n } });
      }
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
}
