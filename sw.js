// BCM Bible Notebook - offline support
// cebuano_bible.js awtomatik nga mo-update (dili na kinahanglan usbon ang VERSION).
// Usbon ra ang VERSION kung giusab nimo ang ver_*.js (KJV, NIV, ug uban pa).
const VERSION = 'v2';
const CORE = `bcm-core-${VERSION}`;      // gamay nga mga file, ma-update dayon
const DATA = `bcm-data-${VERSION}`;      // dagko nga Bibliya (cache-first)
const EXT  = 'bcm-ext-v1';               // fonts, pdf.js gikan sa CDN

const CORE_FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'icon-maskable-512.png', 'apple-touch-icon.png',
  'icons/logo.png', 'icons/bible.png', 'icons/search.png', 'icons/notebook.png', 'icons/microphone.png', 'icons/pdf.png', 'icons/notification-bell.png', 'icons/amen-praying-hands.png', 'icons/dark-light-toggle.png', 'icons/settings.png', 'icons/home.png', 'icons/pencil.png', 'icons/trash-bin.png', 'icons/paperclip.png', 'icons/document.png', 'icons/note-add.png', 'icons/download-file.png', 'icons/upload-file.png', 'icons/cloud-upload.png', 'icons/music-note.png', 'icons/folder.png', 'icons/note-edit-pencil.png', 'icons/bible-check.png', 'icons/bulb-search.png', 'icons/sparkles.png'];
const DATA_FILES = ['cebuano_bible.js'];
const LAZY_DATA = /\/(ver_[a-z]+\.js|pptxgen\.bundle\.js)$/;
const CEB = /\/cebuano_bible\.js$/;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const core = await caches.open(CORE);
    await core.addAll(CORE_FILES);
    const data = await caches.open(DATA);
    await Promise.all(DATA_FILES.map(f => data.add(f).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keep = [CORE, DATA, EXT];
    for (const k of await caches.keys()) if (!keep.includes(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;                       // POST (Gemini) dili hilabtan
  if (url.pathname.startsWith('/api/')) return;           // Cloudflare function
  if (url.hostname === 'api.nlt.to') return;              // NLT online lang (naa nay kaugalingong cache sa app)

  // 1) Panid / index: network-first aron mo-update dayon human sa GitHub push, offline fallback
  if (req.mode === 'navigate' || (url.origin === location.origin && /\/(index\.html)?$/.test(url.pathname))) {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res.ok) (await caches.open(CORE)).put('index.html', res.clone());
        return res;
      } catch (err) {
        return (await caches.match('index.html')) || (await caches.match('./')) || Response.error();
      }
    })());
    return;
  }

  // 2a) Cebuano Bible (imong giusab): kanunay mangita og bag-o, offline fallback sa na-save
  if (url.origin === location.origin && CEB.test(url.pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(DATA);
      const cached = await cache.match('cebuano_bible.js');
      const sig = r => r && (r.headers.get('etag') || r.headers.get('last-modified') || r.headers.get('content-length'));
      const net = fetch(req, { cache: 'no-cache' }).then(async r => {
        if (r.ok && sig(r) !== sig(cached)) await cache.put('cebuano_bible.js', r.clone());
        return r;
      });
      if (!cached) return net;                       // unang higayon
      const quick = await Promise.race([
        net.catch(() => null),
        new Promise(ok => setTimeout(() => ok(null), 4000))   // hinay ang net: gamita ang na-save
      ]);
      net.catch(() => {});
      return quick || cached;
    })());
    return;
  }

  // 2b) Uban nga dagko nga Bibliya: cache-first
  if (url.origin === location.origin && LAZY_DATA.test(url.pathname)) {
    e.respondWith((async () => {
      const hit = await caches.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) (await caches.open(DATA)).put(req, res.clone());
      return res;
    })());
    return;
  }

  // 3) Uban pang same-origin (icons, manifest): cache, then network
  if (url.origin === location.origin) {
    e.respondWith((async () => {
      const hit = await caches.match(req);
      const net = fetch(req).then(async r => { if (r.ok) (await caches.open(CORE)).put(req, r.clone()); return r }).catch(() => null);
      return hit || (await net) || Response.error();
    })());
    return;
  }

  // 4) Fonts ug pdf.js gikan sa CDN: i-save human mahibaw-an
  if (/fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com/.test(url.hostname)) {
    e.respondWith((async () => {
      const hit = await caches.match(req);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok || res.type === 'opaque') (await caches.open(EXT)).put(req, res.clone());
        return res;
      } catch (err) { return Response.error(); }
    })());
  }
});

// ---- Push notifications (pahinumdom sa devotion) ----
const MSG_AM = [
  ['🙏 Maayong buntag!', 'Nakabasa ka na ba sa imong devotion karong adlawa? Sugdi ang adlaw uban sa Pulong sa Dios.'],
  ['📖 Panahon na sa devotion', 'Tulo lang ka kapitulo karon. Ablihi ang BCM Notebook ug basaha ang Pulong sa Dios.'],
  ['🌅 Bag-ong adlaw, bag-ong grasya', 'Ayaw kalimot sa imong devotion karon. Pag-ampo una, unya basaha.']
];
const MSG_PM = [
  ['🌙 Wala pa natala ang imong devotion', 'Hatagi og panahon ang Pulong sa Dios sa dili pa matulog. Pislita ang "Nahuman na" kung nahuman na.'],
  ['📖 Dili pa ulahi', 'Naa pa ka og gamay nga panahon karong gabii. Ablihi ang app ug basaha ang imong devotion.'],
  ['🕊️ Kumusta ang imong devotion?', 'Kung nakabasa ka na, pislita ang button sa app. Kung wala pa, basaha una ug ayaw kalimot pag-ampo.']
];

self.addEventListener('push', e => {
  const d = new Date(), h = d.getHours();
  const day = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5);
  const set = h < 12 ? MSG_AM : MSG_PM;
  const [title, body] = set[day % set.length];
  e.waitUntil(self.registration.showNotification(title, {
    body, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'bcm-devo', renotify: true, data: { url: './' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const all = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { if ('focus' in c) return c.focus(); }
    return clients.openWindow('./');
  })());
});
