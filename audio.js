// Cloudflare Pages Function: /api/audio?book=MAT&chapter=1
// Secret: BIBLE_BRAIN_KEY   (opsyonal: CEB_FILESET)
const API = 'https://4.dbt.io/api';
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
      if (lang === 'ceb') return out(200, { filesets: await filesets(key) });
      // Diagnostiko: unsa nga audio ang anaa sa usa ka pinulongan (pananglit ?list=eng)
      const j = await dbp('/bibles?language_code=' + lang + '&limit=100', key);
      const rows = (j.data || []).map(b => ({ bible: b.abbr + ' ' + (b.name || ''),
        audio: Object.values(b.filesets || {}).flat().filter(f => /^audio/.test(f.type)).map(f => f.id + ' ' + f.size) }))
        .filter(r => r.audio.length);
      return out(200, { rows });
    }
    const book = q.get('book') || '', chapter = q.get('chapter') || '';
    if (!/^[1-3A-Z]{3}$/.test(book) || !/^\d{1,3}$/.test(chapter)) return out(400, { error: 'Sayop nga libro o kapitulo' });
    let id = env.CEB_FILESET;
    if (!id) {
      const ids = await filesets(key);
      id = ids.find(x => /^CEBRPVN2/.test(x)) || ids.find(x => /^CEBRPV/.test(x)) || ids[0];
    }
    if (!id) return out(404, { error: 'Walay Cebuano audio para sa imong key' });
    const j = await dbp('/bibles/filesets/' + encodeURIComponent(id) + '/' + book + '/' + chapter, key);
    const url = j.data && j.data[0] && j.data[0].path;
    return url ? out(200, { url, fileset: id }) : out(404, { error: 'Walay audio niining kapituloha' });
  } catch (e) {
    return out(502, { error: e.message });
  }
}
