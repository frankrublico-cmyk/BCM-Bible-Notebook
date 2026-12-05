// BCM Notifier - Cloudflare Worker (push reminders matag 15 minutos + oras sa pag-ampo; walay payload)
// Bindings nga kinahanglan: KV namespace "SUBS"; Variables: VAPID_PUBLIC, VAPID_PRIVATE (secret), VAPID_SUBJECT
// Cron: */15 * * * *  (matag 15 minutos)
const NUDGE_FROM = 5;                         // 5:00 AM - sugod sa 15-minutos nga pahinumdom (oras sa user)
const NUDGE_TO = 22;                          // hangtud 9:59 PM (dili na mo-nudge sa 10 PM paingon)
const PRAY_HOURS = [0, 3, 6, 10, 12, 15, 18, 21]; // oras sa pag-ampo (para sa nakahuman na)
const MAX_SEND = 45;                          // limit kada cron run (free plan: 50 subrequests)

const b64uToBytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0));
const bytesToB64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const enc = new TextEncoder();

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
const json = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { 'Content-Type': 'application/json', ...CORS } });

async function keyOf(endpoint) {
  const h = await crypto.subtle.digest('SHA-256', enc.encode(endpoint));
  return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join('');
}

// local day number, oras ug quarter base sa tz (minutos gikan sa UTC)
function localInfo(nowMs, tz) {
  const l = nowMs + tz * 60000, dt = new Date(l);
  return { n: Math.floor(l / 864e5), h: dt.getUTCHours(), q: Math.floor(dt.getUTCMinutes() / 15) };
}

// Kinahanglan ba nga padad-an karon? (walay KV write kada send)
function isDue(meta, nowMs) {
  const { n, h, q } = localInfo(nowMs, meta.z || 0);
  const doneToday = meta.d === n;
  const doneYesterday = meta.d === n - 1;
  // Oras sa pag-ampo (sa tumoy sa oras)
  if (q === 0 && PRAY_HOURS.includes(h)) {
    if (h < NUDGE_FROM) return doneToday || doneYesterday;   // 12AM, 3AM: para ra sa nagpadayon nga nag-devotion
    return true;                                              // 6AM-9PM: ang SW mo-add og "wala pa nahuman" kung kinahanglan
  }
  // Matag 15 minutos kung wala pa nahuman ang devotion karon
  if (!doneToday && h >= NUDGE_FROM && h < NUDGE_TO) return true;
  return false;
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
  
  let meta;
  if (!old) meta = { e: ep, z: tz, d: done };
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
  const due = [];
  let cursor;
  do {
    const page = await env.SUBS.list({ cursor, limit: 1000 });
    for (const k of page.keys) {
      const meta = k.metadata;
      if (meta && meta.e && isDue(meta, now)) due.push(k);
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  if (!due.length) return;
  // i-rotate aron patas ang tanan kung daghan ang user kaysa MAX_SEND
  const off = (Math.floor(now / 900000) * MAX_SEND) % due.length;
  const batch = due.slice(off).concat(due.slice(0, off)).slice(0, MAX_SEND);
  await Promise.all(batch.map(async k => {
    try {
      const res = await sendPush(env, k.metadata.e, 600); // TTL 10 min: ayaw ipadala ang daan na
      if (res.status === 404 || res.status === 410) await env.SUBS.delete(k.name);
    } catch (e) {}
  }));
}
