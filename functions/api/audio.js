// Cloudflare Pages Function: /api/audio?book=MAT&chapter=1
// Secret: BIBLE_BRAIN_KEY   (opsyonal: CEB_FILESET)
const API = 'https://4.dbt.io/api';
// Mga fileset para sa English (gikan sa ?list=eng); sulayan sunod-sunod hangtod naay mugana
const PREF = {
  kjv: { NT: ['ENGKJVN2DA', 'ENGKJVN1DA', 'ENGKJVN2DA-opus16', 'ENGKJVN1DA-opus16'],
         OT: ['ENGKJVO2DA', 'ENGKJVO1DA', 'ENGKJVO2DA-opus16', 'ENGKJVO1DA-opus16'] },
  nlt: { NT: ['ENGNLTN2DA', 'ENGNLTN2DA-opus16'],
         OT: ['ENGNLTO2DA', 'ENGNLTO2DA-opus16'] }
};
const NT = 'MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV'.split(' ');
const out = (status, body) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

async function dbp(path, key) {
  const r = await fetch(API + path + (path.includes('?') ? '&' : '?') + 'v=4&key=' + encodeURIComponent(key));
  if (!r.ok) throw new Error('Bible Brain HTTP ' + r.status);
  return r.json();
}

// Tanang Cebuano audio nga New Testament nga gitugotan sa imong key
async function filesets(key) {
  const j = await dbp('/bibles?language_code=ceb&limit=50', key);
  const all = (j.data || []).flatMap(b => Object.values(b.filesets || {}).flat());
  return all.filter(f => /^audio/.test(f.type) && /N[12]DA$/.test(f.id)).map(f => f.id);
}

export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams;
  const key = env.BIBLE_BRAIN_KEY;
  if (!key) return out(500, { error: 'Wala pa gibutang ang BIBLE_BRAIN_KEY' });
  try {
    if (q.has('list')) {
      const lang = /^[a-z]{3}$/.test(q.get('list')) ? q.get('list') : 'ceb';
      if (lang === 'ceb' && !q.has('all')) return out(200, { filesets: await filesets(key) });
      // Diagnostiko: unsa nga audio ang anaa sa usa ka pinulongan (pananglit ?list=eng)
      const j = await dbp('/bibles?language_code=' + lang + '&limit=100', key);
      const rows = (j.data || []).map(b => ({ bible: b.abbr + ' ' + (b.name || ''),
        audio: Object.values(b.filesets || {}).flat().filter(f => /^audio/.test(f.type)).map(f => f.id + ' ' + f.size),
        text: Object.values(b.filesets || {}).flat().filter(f => /^text/.test(f.type)).map(f => f.id + ' ' + f.size) }))
        .filter(r => r.audio.length || r.text.length);
      return out(200, { rows });
    }
    const book = q.get('book') || '', chapter = q.get('chapter') || '';
    if (!/^[1-3A-Z]{3}$/.test(book) || !/^\d{1,3}$/.test(chapter)) return out(400, { error: 'Sayop nga libro o kapitulo' });
    const ver = q.get('ver') || 'ceb';
    let ids;
    if (ver === 'ceb') {
      let id = env.CEB_FILESET;
      if (!id) {
        const all = await filesets(key);
        id = all.find(x => /^CEBRPVN2/.test(x)) || all.find(x => /^CEBRPV/.test(x)) || all[0];
      }
      ids = id ? [id] : [];
    } else if (PREF[ver]) {
      ids = PREF[ver][NT.includes(book) ? 'NT' : 'OT'];
    } else return out(400, { error: 'Walay audio para niining bersyona' });
    if (!ids.length) return out(404, { error: 'Walay audio para sa imong key' });
    for (const id of ids) {
      try {
        const j = await dbp('/bibles/filesets/' + encodeURIComponent(id) + '/' + book + '/' + chapter, key);
        const url = j.data && j.data[0] && j.data[0].path;
        if (url) {
          let times = [];
          try { // tinuod nga oras sa matag bersikulo (kung naa)
            const t = await dbp('/timestamps/' + encodeURIComponent(id) + '/' + book + '/' + chapter, key);
            times = (t.data || []).map(x => ({ verse_start: x.verse_start, timestamp: x.timestamp }));
          } catch (e) { /* walay timing: banabana na lang */ }
          return out(200, { url, fileset: id, times });
        }
      } catch (e) { /* sunod nga fileset */ }
    }
    return out(404, { error: 'Walay audio niining kapituloha' });
  } catch (e) {
    return out(502, { error: e.message });
  }
}
