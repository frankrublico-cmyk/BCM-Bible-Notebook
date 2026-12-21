// BCM Bible Notebook - offline support
// cebuano_bible.js awtomatik nga mo-update (dili na kinahanglan usbon ang VERSION).
// Usbon ra ang VERSION kung giusab nimo ang ver_*.js (KJV, NIV, ug uban pa).
try { importScripts('verse-notes.js', 'lang-en.js'); } catch (e) {}   // mubo nga pasabot sa matag bersikulo (self.BCM_NOTES)
const VERSION = 'v11';
const CORE = `bcm-core-${VERSION}`;      // gamay nga mga file, ma-update dayon
const DATA = `bcm-data-${VERSION}`;      // dagko nga Bibliya (cache-first)
const EXT  = 'bcm-ext-v1';               // fonts, pdf.js gikan sa CDN

const CORE_FILES = ['./', 'index.html', 'manifest.webmanifest', 'verse-notes.js', 'lang-en.js', 'i18n.js', 'i18n-en.js', 'icon-192.png', 'icon-512.png',
  'icon-maskable-512.png', 'apple-touch-icon.png',
  'icons/logo.png', 'icons/bible.png', 'icons/search.png', 'icons/notebook.png', 'icons/microphone.png', 'icons/pdf.png', 'icons/notification-bell.png', 'icons/amen-praying-hands.png', 'icons/dark-light-toggle.png', 'icons/settings.png', 'icons/home.png', 'icons/pencil.png', 'icons/trash-bin.png', 'icons/paperclip.png', 'icons/document.png', 'icons/note-add.png', 'icons/download-file.png', 'icons/upload-file.png', 'icons/cloud-upload.png', 'icons/music-note.png', 'icons/folder.png', 'icons/note-edit-pencil.png', 'icons/bible-check.png', 'icons/bulb-search.png', 'icons/sparkles.png', 'backgrounds/01_warm_parchment.jpg', 'backgrounds/02_midnight_plum_gold.jpg', 'backgrounds/03_sage_cream.jpg', 'backgrounds/04_deep_teal_light.jpg', 'backgrounds/05_soft_sand_gold.jpg'];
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
    const keep = [CORE, DATA, EXT, 'bcm-state'];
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

// ---- Push notifications (pahinumdom sa devotion ug pag-ampo) ----
// Ang Worker mo-push matag 15 minutos (kung wala pa nahuman ang devotion) ug sa piho nga oras sa pag-ampo.
// Ang SW ang mopili sa mensahe base sa oras sa device ug kung nahuman na ba ang devotion (gikan sa 'bcm-state').

// Mga oras sa pag-ampo: [title, [mga mensahe...]]  (usbon dinhi kung gusto nimo)
const PRAY = {
  0:  ['🌙 12:00 AM — Oras sa Pag-ampo ug Pagpamalandong', [
        'Hatinggabi na. Samtang hilom ang kalibotan, pag-ampo ug pamalandonga ang Pulong sa Dios. (Salmo 119:62)',
        'Mobarog ka ba karong gabii? Ang Ginoo nagpaabot kanimo. Ampo ug pamalandong sa Iyang Pulong. (Salmo 63:6)']],
  3:  ['🕒 3:00 AM — Mata ug Pag-ampo', [
        'Ang Ginoo nagtawag kanimo karon. Pag-ampo ug pamalandonga ang Iyang Pulong. (Jeremias 33:3)',
        'Kung naay lawom nga problema o dako nga panginahanglan, panahon kini sa pag-ampo — ug kung mahimo, mag-ayuno. (Mateo 17:21)']],
  6:  ['🌅 6:00 AM — Pag-ampo ug Pagpamalandong', [
        'Sugdi ang adlaw uban sa Dios. Pag-ampo una, unya pamalandonga ang Iyang Pulong. (Salmo 5:3)',
        'Bag-ong adlaw, bag-ong grasya! Ihatag ang imong adlaw sa Ginoo ug pamalandonga ang Iyang Pulong. (Panultihon 3:5-6)']],
  10: ['🛡️ 10:00 AM — Amping ug Likayi ang Pagpakasala', [
        'Amping karong orasa. Bantayi ang imong kasingkasing, mata, ug dila. Likayi ang pagpakasala. (Panultihon 4:23)',
        'Ang tentasyon dali moabot sa taliwala sa adlaw. Pag-ampo ug barog sa kamatuoran. (Mateo 26:41)']],
  12: ['🍽️ 12:00 PM — Ampo Una Mokaon', [
        'Pag-ampo ug pasalamat una mokaon — ayaw kaona nga walay pagpasalamat sa Dios. (1 Timoteo 4:4-5)',
        'Likayi ang mga "tabi-tabi" ug laing mga buhat nga makapatay sa imong espiritu ug makabalda sa imong relasyon sa Dios. Pasalamati ang Ginoo sa imong pagkaon. (Salmo 118:1)']],
  15: ['🙏 3:00 PM — Pasalamati ang Dios', [
        'Hunong kadiyot ug pasalamati ang Ginoo sa Iyang kaayo karong adlawa. (1 Tesalonica 5:18)',
        'Isulti sa Dios ang imong pasalamat — ang kasingkasing nga mapasalamaton nagpaduol kanimo Kaniya. (Salmo 100:4)']],
  18: ['🌇 6:00 PM — Oras sa Pag-ampo', [
        'Gabii na. Ampo ug itugyan ang imong adlaw sa Ginoo. (Salmo 141:2)',
        'Ibutang sa Dios ang tanan mong kabalaka karong gabii, kay Siya nagabantay kanimo. (1 Pedro 5:7)']],
  21: ['🌙 9:00 PM — Ayaw Pahutda ang Oras sa Kalibotanon', [
        'Ayaw hatagi ang tanan nimong oras sa cellphone ug sa kalibotanon. Pag-ampo una sa dili pa matulog. (Salmo 4:8)',
        'Sa dili pa matulog, ibutang ang imong telepono ug ihalad ang katapusan nga oras sa adlaw sa Dios. (Salmo 119:148)']]
};
const PRAY_HOURS = Object.keys(PRAY).map(Number);

// Mga pahinumdom matag 15 minutos (kung wala pa nahuman ang devotional)
const NUDGE = [
  ['📖 Nakabasa ka na ba sa imong devotion?', 'Ablihi ang BCM Notebook ug basaha ang Pulong sa Dios karong adlawa. Pag-ampo una. (Salmo 119:105)'],
  ['🕊️ Wala pa nahuman ang imong devotion', 'Hatagi og panahon ang Dios. Tulo lang ka kapitulo — ablihi ang app karon.'],
  ['🙏 Pag-ampo una, unya basaha', 'Pangayoa ang Balaang Espiritu nga mo-giya nimo, unya sugdi ang devotion. (Juan 16:13)'],
  ['🔥 Ayaw pasagdi ang imong kalayo sa Dios', 'Ang Pulong sa Dios mao ang pagkaon sa imong espiritu. Basaha na karon. (Mateo 4:4)'],
  ['⏰ Panahon na sa devotion', 'Ang Ginoo naghulat nimo. Usa ka kapitulo, duha, tulo — sugdi lang karon!'],
  ['📖 Dili pa ulahi', 'Naa pa kay panahon karong adlawa. Ablihi ang app ug basaha ang imong devotion.'],
  ['💛 Gimingaw ka sa Dios', 'Siya nagpaabot kanimo. Hatagi Siya og pipila ka minuto karon. (Santiago 4:8)'],
  ['🌿 Pagpabilin sa Pulong', 'Kung dili ka magbasa karon, unsa ang mokaon sa imong espiritu? Ablihi ang BCM Bible karon. (Juan 15:7)'],
  ['🛐 May lawom ka bang problema?', 'Ipaubos ang imong kaugalingon sa Dios — pag-ampo ug, kung gikinahanglan, mag-ayuno. Sugdi sa imong devotion. (Joel 2:12)'],
  ['📣 Hinumdomi: Devotion Karon', 'Dili mo-hunong ning pahinumdom hangtud nga mahuman nimo ang devotional o mapislit ang "Nakabasa ko karon".'],
  ['✨ Ang Pulong sa Dios maoy kahayag', 'Ayaw pagpadayon sa kangitngit. Basaha ang Pulong karon. (Salmo 119:130)'],
  ['🙌 Kinahanglan nimo ang Dios karon', 'Ampo ug basaha ang Iyang Pulong. Ang gamay nga panahon uban Kaniya dako ang bayad. (Mateo 6:33)'],
  ['🌅 Sugdi ang devotion karon', 'Ayaw ipaabot ang ugma. Karon ang adlaw sa Ginoo. (Salmo 118:24)'],
  ['📚 Ang imong Bibliya naghulat', 'Ablihi ang BCM Notebook & Bible ug sugdi ang devotional karong adlawa.'],
  ['🕯️ Pahinumdom gikan sa BCM', 'Ang matag adlaw nga naay Pulong sa Dios, mao ang matag adlaw nga naay kusog. Basaha na!'],
  ['💬 Ampo ug basaha', 'Mubo ra ang panahon, apan dako ang epekto. Sugdi ang imong devotion karon. (Josue 1:8)']
];

// Dugang nga mga mensahe aron dili magbalikbalik (kada oras karon 4 na ka lahi)
const PRAY_MORE = {"0": ["Tungang gabii na, panahon sa hilom nga pag-ampo. Ablihi ang imong kasingkasing sa Ginoo. (Salmo 55:17)", "Kung dili ka makatulog, ipaubos ang imong kabalaka sa Dios ug pag-ampo. (Filipos 4:6)"], "3": ["Mata ka pa? Gamita kini nga orasa sa pag-ampo para sa imong pamilya ug sa imong simbahan. (Santiago 5:16)", "Ilha ang Dios ingon nga labawng Pangulo. Pag-ampo sa kahilom sa kadlawon. (Salmo 46:10)"], "6": ["Maayong buntag! Pasalamati ang Dios sa bag-ong adlaw ug hangyoa ang Iyang giya. (Salmo 143:8)", "Ayaw dali-dali sa adlaw nga wala pa ka makigsulti sa Dios. Pag-ampo una. (Marcos 1:35)"], "10": ["Panahon sa pagbantay. Pag-ampo nga mohatag ug kusog sa dili pagpakasala. (1 Corinto 10:13)", "Ang Ginoo nagtan-aw kanimo. Pangayoa Siya nga susihon ang imong kasingkasing. (Salmo 139:23)"], "12": ["Hunong kadiyot. Pasalamati ang Dios sa pagkaon, ug ampo alang sa mga walay makaon. (Mateo 6:11)", "Sa tunga sa adlaw, hinumdomi ang Ginoo. Siya ang naghatag sa imong gikinahanglan. (Filipos 4:19)"], "15": ["Oras sa pag-ampo! Dayega ug pasalamati ang Ginoo karon. (Salmo 34:1)", "Nakaampo na ba ka karon? Hunong ug pag-ampo karon dayon. (1 Tesalonica 5:17)"], "18": ["Itugyan ang buntag, udto, ug gabii sa Ginoo. Pasalamati Siya sa tibuok adlaw. (Salmo 55:22)", "Panahon sa pamilya ug pag-ampo. Pag-ampo kauban ang imong pamilya. (Colosas 4:2)"], "21": ["Sa dili pa ka matulog, pasayloa ang uban ug pangayoa ang kapasayloan sa Dios. (Mateo 6:14)", "Katapusang oras sa adlaw. Ibutang ang telepono, ablihi ang kasingkasing, ug pag-ampo. (Salmo 3:5)"]};
for (const h in PRAY_MORE) PRAY[h][1].push(...PRAY_MORE[h]);
NUDGE.push(...([["📖 Usa ka kapitulo lang", "Dili kinahanglan taas. Ablihi ang app ug basaha ang imong devotion karon. (Salmo 119:11)"], ["🌱 Pakan-a ang imong espiritu", "Gigutom na ba ang imong espiritu? Ang Pulong sa Dios mao ang pagkaon. (Jeremias 15:16)"], ["🕊️ Ang Ginoo nagpaabot", "Ayaw pagpalayo. Duol Kaniya pinaagi sa Iyang Pulong karon. (Salmo 25:4)"], ["🔔 Hinumdomi ang imong devotion", "Usa ka gamay nga lakang karon, dako nga pagtubo ugma. (Salmo 1:2)"], ["💪 Kusog gikan sa Pulong", "Basaha ang devotion karon ug pangayoa ang kusog sa Ginoo. (Isaias 40:31)"], ["🙏 Pangayoa ang gana sa pagbasa", "Pangayoa sa Dios ang kinaadman, dayon sugdi ang devotion. (Santiago 1:5)"], ["📜 Ang Pulong makabag-o", "Ang imong basahon karon makabag-o sa imong hunahuna. Ablihi ang app. (Roma 12:2)"], ["🌤️ Ang pagtuo motubo sa pagpamati", "Matag adlaw nga magbasa ka, motubo ang imong pagtuo. (Roma 10:17)"]]));
const GENERIC_DONE = ['🙏 Padayon sa pag-ampo', 'Salamat sa imong devotion karong adlawa. Padayon sa pag-ampo ug pagpasalamat sa Ginoo.'];

// Mga bersikulo gikan sa Cebuano Bible (Cebuano Pinadayag) — eksakto nga teksto
const VERSES = {
 "1 Pedro 5:7": "Itugyan kaniya ang tanan ninyong kabalaka kay siya nag-atiman kaninyo.",
 "1 Tesalonica 5:18": "ug pagpasalamat kamo bisag unsay modangat kaninyo. Kini mao ang kabubut-on sa Dios nga buhaton ninyo sa ngalan ni Cristo Jesus.",
 "1 Timoteo 4:4-5": "Ang tanan nga gibuhat sa Dios maayo. Ang tanan angay dawaton uban ang pagpasalamat ug walay isalikway bisan unsa kay ang pulong sa Dios ug ang pag-ampo maoy nakapabalaan niini.",
 "Jeremias 33:3": "Tawgon mo ako, ug ako motubag kanimo, ug magapakita kanimo ug dagkung mga butang, ug malisud, nga wala mo hibaloi.",
 "Joel 2:12": "bumalik kamo kanako uban ang bug-os ninyong kasingkasig, ug uban ang pagpuasa, ug uban ang paghilak, ug uban ang pagbalata…",
 "Josue 1:8": "Ayaw pag-ibulag kining basahon sa Kasugalan sa imong baba; hinonoa magpalandung ka niana sa adlaw ug sa gabii…",
 "Juan 15:7": "Kon magpabilin kamo kanako ug ang akong mga pulong magpabilin kaninyo, makapangayo kamog bisan unsa ug madawat ninyo kini.",
 "Juan 16:13": "Apan inig-abot sa Espiritu sa kamatuoran, tultolan kamo niya sa tibuok kamatuoran.",
 "Mateo 17:21": "Apan kining matanga dili mahimo sa pagpagula gawas sa paagi sa pag-ampo ug pagpuasa.",
 "Mateo 26:41": "Pagtukaw kamo ug pag-ampo aron dili kamo madaog sa panulay. Andam ang espiritu apan luya ang lawas.",
 "Mateo 4:4": "Ang tawo mabuhi dili sa tinapay lamang, kondili sa matag-pulong nga magagula sa baba sa Dios",
 "Mateo 6:33": "Apan maoy unaha ninyo pagpangita ang gingharian ug ang pagkamatarung gikan sa Dios, ug unya kining tanang mga butanga igadugang ra kaninyo.",
 "Panultihon 3:5-6": "Salig sa Ginoo sa bug-os mong kasingkasing. Ayaw gayod pagsalig sa imong kaalam. Hinumdomi siya sa tanan mong buhaton ug tultolan ka niya sa matarong nga dalan.",
 "Panultihon 4:23": "Ang imong mga hunahuna maoy tinubdan sa kinabuhi busa bantayi sila ingon nga labing bililhon mong bahandi.",
 "Salmo 100:4": "Sulod kamo sa iyang Templo ug pasalamati siya didto… Pasalamati ug dayga siya!",
 "Salmo 118:1": "Pasalamati ninyo ang Ginoo tungod kay siya maayo ug ang iyang gugma molungtad hangtod sa kahangtoran!",
 "Salmo 118:24": "Mao kini ang adlaw nga hinumdoman nato ang pagluwas sa Ginoo kanato; maglipay ug magmaya kita niini.",
 "Salmo 119:105": "Ang imong pulong maoy suga nga magtultol kanako ug maoy kahayag sa akong agianan.",
 "Salmo 119:130": "Ang kahulogan sa imong mga pagtulon-an naghatag ug kahayag, ug naghatag ug salabotan sa mga walay kahibalo.",
 "Salmo 119:148": "Nagtukaw ako tibuok gabii aron pagpamalandong sa imong mga pulong.",
 "Salmo 119:62": "Sa tungang gabii momata ako aron pagdayeg kanimo tungod sa matarong mong mga hukom.",
 "Salmo 141:2": "Dawata ang akong pag-ampo sama sa insenso ug ang akong binayaw nga mga kamot ingon nga halad panahon sa kagabhion.",
 "Salmo 4:8": "Mohigda ug matulog ako nga malinawon kay ikaw lamang, O Ginoo, ang magbantay kanako.",
 "Salmo 5:3": "Sa kabuntagon, O Ginoo, dungga ang akong pag-ampo; sa kabuntagon nag-andam akog mga halad ug naghulat ako kanimo.",
 "Salmo 63:6": "Inighigda nako maghandom ako kanimo, ug sa tibuok gabii ikaw ang akong gihunahuna,",
 "Santiago 4:8": "Duol kamo sa Dios ug moduol siya kaninyo. Paghinulsol kamo, mga makasasala! Hinloi ang inyong kasingkasing, mga tigpakaaron-ingnon!"
};

Object.assign(VERSES, {"Salmo 55:17": "Buntag, udto ug gabii, mangaliya ako kaniya ug dunggon niya ako.", "Filipos 4:6": "Ayaw kamo kabalaka sa bisan unsa kondili pangayoa sa Dios ang inyong gikinahanglan uban ang pagpasalamat sa tanan ninyong pag-ampo.", "Santiago 5:16": "Busa pagsugiray kamo sa inyong mga sala ug pag-ampo alang sa usag-usa aron kamo mangaayo. Ang pag-ampo sa tawo nga matarong dakog kahimoan.", "Salmo 46:10": "Miingon siya, “Hunonga ang inyong panag-away ug ilha ako nga mao ang Dios, ang labawng pangulo sa kanasoran ug sa tibuok kalibotan!”", "Salmo 143:8": "Misalig ako kanimo; pahinumdomi ako matag buntag sa gugma mong walay paglubad. Nag-ampo ako kanimo; tultoli ako sa dalan nga akong agian.", "Marcos 1:35": "Kaadlawon pa gani, mibangon na si Jesus ug migawas sa balay. Miadto siya sa usa ka dapit nga mingaw ug nag-ampo didto.", "1 Corinto 10:13": "Ang tanang tintasyon nga naagian ninyo naagian usab sa kadaghanan. Kay ang Dios motuman gayod sa iyang saad ug dili siya motugot nga tintalon kamo labaw sa inyong madaog. Sa panahon nga tintalon kamo, maghatag siya kaninyo ug kusog aron kamo makalahutay ug unya makalingkawas gikan niini.", "Salmo 139:23": "Susiha ako, O Dios, ug sutaa ang akong kasingkasing; sulayi ako ug sutaa ang akong mga hunahuna.", "Mateo 6:11": "Hatagi kami karon sa pagkaon namo sa matag-adlaw;", "Filipos 4:19": "Ug ang akong Dios magsangkap sa tanan ninyong gikinahanglan sumala sa naghingapin niyang bahandi diha ni Cristo Jesus.", "Salmo 34:1": "Pasalamatan ko kanunay ang Ginoo; dili gayod ako mohunong paglitok ug mga pagdayeg alang kaniya.", "1 Tesalonica 5:17": "Pag-ampo sa tanang panahon", "Salmo 55:22": "Itugyan kang Yahweh ang imong mga kabalaka ug lig-onon ka niya. Dili gayod siya motugot nga mabuntog ang mga matarong.", "Colosas 4:2": "Padayon kamo sa pag-ampo ug pagmabinantayon uban ang pagpasalamat sa Dios.", "Mateo 6:14": "Kay kon pasayloon ninyo ang mga nakasala kaninyo, pasayloon usab kamo sa inyong Amahan nga langitnon.", "Salmo 3:5": "Mohigda ako ug matulog ug momata nga malinawon kay nagbantay man kanako ang Ginoo.", "Salmo 119:11": "Giampingan ko ang imong balaod sulod sa akong kasingkasing aron dili ako makasala kanimo.", "Jeremias 15:16": "Ang imong mga pulong hikaplagan, ug gikaon ko sila; ug ang imong mga pulong alang kanako maoy kalipay ug pagmaya sa akong kasingkasing: kay ako ginatawag sa imong ngalan, Oh Jehova, Dios sa mga panon.", "Salmo 25:4": "Tultoli ako, O Ginoo, sa dalan mo ug itudlo kini kanako.", "Salmo 1:2": "Maoy iyang kalipay ang pagtuman sa Balaod sa Ginoo, ug nagtuon siya niini adlaw ug gabii.", "Isaias 40:31": "apan kadtong mosalig sa Ginoo makabaton ug bag-ong kusog; manglupad sila daw agila, managan sila ug dili kapuyan, manlakaw ug dili maluya.", "Santiago 1:5": "Apan kon diha kaninyo may nakulangan ug kaalam, papangayoa siya sa Dios ug dili gayod siya mapakyas kay ang Dios mahinatagon ug maluluy-on man sa tanan.", "Roma 12:2": "Ayaw kamo pagpahiuyon sa pamatasan niining panahona. Ipabag-o hinuon sa Dios ang inyong kaugalingon pinaagi sa pagbag-o sa inyong panghunahuna aron masayran ninyo ang kabubut-on sa Dios—unsay maayo, hingpit ug makapahimuot kaniya.", "Roma 10:17": "Busa ang pagtuo naggikan sa pagpamati sa mensahe ug ang nabati naggikan sa pulong ni Cristo."});
// Ang ' (Reperensya)' sa katapusan sa mensahe mapulihan sa tinuod nga bersikulo
const withVerse = t => t.replace(/ \(([^()]+)\)$/, (m, r) => VERSES[r] ? '\n\u201C' + VERSES[r] + '\u201D \u2014 ' + r : m);

async function getState() {
  try {
    const c = await caches.open('bcm-state');
    const r = await c.match('state');
    return r ? await r.json() : {};
  } catch (e) { return {}; }
}

// Matag klase sa notification naay kaugalingong "tono": vibration pattern (Android) ug hitsura.
// (Ang tunog mismo gikan sa notification sound sa device; dili mapili sa website.)
const TONE = {
  pray:  { vibrate: [220, 90, 220, 90, 420], label: 'Oras sa Pag-ampo' },
  nudge: { vibrate: [140, 70, 140],          label: 'Pahinumdom sa Devotion' },
  done:  { vibrate: [260],                   label: 'Padayon sa Pag-ampo' }
};
const IS_MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test((self.navigator && self.navigator.userAgent) || '');

// Pili sa sulod base sa pinulongan (ceb / en) nga gi-save sa app
function pack(lang) {
  if (lang === 'en') {
    return { pray: self.BCM_EN_PRAY || PRAY, nudge: self.BCM_EN_NUDGE || NUDGE, done: self.BCM_EN_DONE || GENERIC_DONE,
             verses: self.BCM_EN_V || VERSES, notes: self.BCM_EN_NOTES || {}, wait: '\n📖 Your devotional for today isn\'t done yet.' };
  }
  return { pray: PRAY, nudge: NUDGE, done: GENERIC_DONE, verses: VERSES, notes: self.BCM_NOTES || {},
           wait: '\n📖 Wala pa nahuman ang imong devotional karong adlawa.' };
}

// Bahinon ang mensahe: { msg, ref } (ref = " (Reperensya)" sa katapusan kung naa sa verses)
function splitMsg(t, verses) {
  const m = t.match(/ \(([^()]+)\)$/);
  return m && verses[m[1]] ? { msg: t.slice(0, m.index), ref: m[1] } : { msg: t, ref: null };
}

// Himoa ang sulod sa notification + ang datos nga ipakita sa design view inig click
function buildNotif(d, done, lang) {
  const P = pack(lang), keys = Object.keys(P.verses);
  const h = d.getHours(), m = d.getMinutes();
  const n = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5);
  const slot = Math.floor(m / 15);
  const idx = n * 96 + h * 4 + slot;
  let title, raw, tag = 'bcm-devo', kind = 'nudge';
  if (m < 20 && P.pray[h]) {
    const [t, arr] = P.pray[h];
    title = t; raw = arr[n % arr.length]; tag = 'bcm-pray-' + h; kind = 'pray';
  } else if (!done) {
    [title, raw] = P.nudge[idx % P.nudge.length];
  } else {
    [title, raw] = P.done; kind = 'done';
  }
  const sp = splitMsg(raw, P.verses);
  // kung wala'y bersikulo ang mensahe, pilia ang usa gikan sa lista (lahi matag higayon)
  const ref = sp.ref || keys[(n * 7 + h * 3 + slot) % keys.length];
  let body = raw.replace(/ \(([^()]+)\)$/, (mm, r) => P.verses[r] ? '\n“' + P.verses[r] + '” — ' + r : mm);
  if (kind === 'pray' && !done && h >= 5 && h <= 21) body += P.wait;
  return {
    title, body, tag, kind,
    view: { t: title, m: sp.msg, r: ref, v: P.verses[ref], x: P.notes[ref] || '', k: kind, d: done ? 1 : 0, l: lang === 'en' ? 'en' : 'ceb' }
  };
}

async function showBcm(done, lang) {
  const x = buildNotif(new Date(), done, lang);
  const opts = {
    body: x.body, icon: 'icon-192.png', badge: 'icon-192.png', tag: x.tag, renotify: true,
    vibrate: TONE[x.kind].vibrate, timestamp: Date.now(), lang: 'ceb',
    // desktop (Windows/Mac/Linux): ayaw hawani dayon ang oras sa pag-ampo
    requireInteraction: !IS_MOBILE && x.kind === 'pray',
    data: { url: './', view: x.view }
  };
  try {
    if (self.Notification && Notification.maxActions > 0) {
      opts.actions = [{ action: 'read', title: '📖 Basaha na' }, { action: 'later', title: 'Sa ulahi' }];
    }
  } catch (e) {}
  await self.registration.showNotification(x.title, opts);
}

async function setState(patch) {
  const c = await caches.open('bcm-state');
  const cur = await getState();
  await c.put('state', new Response(JSON.stringify(Object.assign({}, cur, patch))));
}

self.addEventListener('push', e => {
  e.waitUntil((async () => {
    const st = await getState();
    const d = new Date();
    const n = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5);
    await showBcm(st.d === n, st.l);
  })());
});

// Gi-save sa app ang kahimtang (nahuman na ba ang devotion karon) aron mahibal-an sa SW
self.addEventListener('message', e => {
  const d = e.data;
  if (d && d.type === 'bcm-test') { e.waitUntil((async () => { const st = await getState(); await showBcm(false, st.l); })()); return; }
  if (d && d.type === 'bcm-lang') { e.waitUntil(setState({ l: d.lang === 'en' ? 'en' : 'ceb' })); return; }   // "Sulayi ang notification" button sa app
  if (d && d.type === 'bcm-state') {
    e.waitUntil((async () => {
      await setState({ d: d.done || 0 });
    })());
  }
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  if (e.action === 'later') return;
  const view = Object.assign({}, (e.notification.data || {}).view || {});
  if (e.action === 'read') view.go = 'dev';           // gi-tap ang "Basaha na": diretso sa devotional
  e.waitUntil((async () => {
    const all = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if ('focus' in c) {
        try { c.postMessage({ type: 'bcm-open-notif', view }); } catch (err) {}
        return c.focus();
      }
    }
    const q = view && view.t ? '?n=' + encodeURIComponent(JSON.stringify(view)) : '';
    return clients.openWindow('./' + q);
  })());
});
