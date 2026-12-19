// Audio player: Cebuano (NT), KJV ug NLT (tibuok Bible) gikan sa Bible Brain / Faith Comes By Hearing
(() => {
  const IDS = ('GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL ' +
    'MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV').split(' ');
  const $ = s => document.querySelector(s);
  const box = document.createElement('div');
  box.className = 'card';
  box.innerHTML = '<button class="pri">▶ Paminawa</button> <span class="mu"></span>' +
    '<audio controls preload="none" style="width:100%;margin-top:8px" hidden></audio>' +
    '<div class="mu" style="font-size:12px"></div>';
  $('#vs').before(box);
  const btn = box.querySelector('button'), msg = box.querySelector('span'), au = box.querySelector('audio'), note = box.querySelector('div');
  let now = '';
  // Basahon gamit ang voice sa device (Tagalog): tukma sa teksto nga gipakita
  const tts = document.createElement('button');
  tts.className = 'pri'; tts.textContent = '🔊 Basahon'; tts.style.display = 'none';
  btn.after(tts);
  let talking = false, token = 0;
  function stop() {
    token++; talking = false;
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    tts.textContent = '🔊 Basahon'; mark(-1);
  }
  async function pickVoice() {
    const find = () => speechSynthesis.getVoices().find(x => /^(fil|tl)/i.test(x.lang));
    if (!speechSynthesis.getVoices().length) await new Promise(r => { speechSynthesis.onvoiceschanged = r; setTimeout(r, 1000); });
    return find();
  }
  tts.onclick = async () => {
    if (talking) return stop();
    if (!('speechSynthesis' in window)) { msg.textContent = 'Walay voice niini nga browser.'; return; }
    msg.textContent = '';
    const voice = await pickVoice();
    if (!voice) { msg.textContent = 'Walay Filipino nga voice niini nga device.'; return; }
    const vs = [...document.querySelectorAll('#vs .v')], my = ++token;
    talking = true; tts.textContent = '⏹ Hunonon';
    let i = 0;
    const next = () => {
      if (my !== token) return;
      if (i >= vs.length) return stop();
      const el = vs[i].cloneNode(true);
      el.querySelectorAll('sup').forEach(e => e.remove());
      mark(i);
      const u = new SpeechSynthesisUtterance(el.textContent.trim());
      u.voice = voice; u.lang = voice.lang;
      u.onend = u.onerror = () => { if (my === token) { i++; next(); } };
      speechSynthesis.speak(u);
    };
    next();
  };

  // Pagsunod sa teksto samtang nagplay (gibanabana base sa gitas-on sa matag bersikulo)
  let cur = -1, hold = 0;
  ['wheel', 'touchmove', 'keydown'].forEach(e => addEventListener(e, () => { hold = Date.now() + 6000; }, { passive: true }));
  function mark(i) {
    const vs = document.querySelectorAll('#vs .v');
    if (cur >= 0 && vs[cur]) vs[cur].style.background = '';
    cur = i;
    if (i >= 0 && vs[i]) {
      vs[i].style.background = 'rgba(176,90,40,.15)';
      if (Date.now() > hold) vs[i].scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }
  au.addEventListener('timeupdate', () => {
    const vs = document.querySelectorAll('#vs .v');
    if (!vs.length || !au.duration) return;
    const lead = Math.min(4, au.duration * 0.05);          // pulong sa titulo sa sinugdan
    const f = Math.min(0.999, Math.max(0, (au.currentTime - lead) / (au.duration - lead)));
    const w = Array.from(vs, e => e.textContent.length), tot = w.reduce((a, b) => a + b, 0);
    let acc = 0, i = 0;
    for (; i < w.length - 1; i++) { acc += w[i]; if (acc / tot > f) break; }
    if (i !== cur) mark(i);
  });
  au.addEventListener('ended', () => mark(-1));

  function sync() {
    const v = $('#sV').value, b = +$('#sB').value, c = +$('#sC').value + 1;
    const ok = (v === 'ceb' && b >= 39) || v === 'kjv' || v === 'nlt';
    const tg = false; // gitangtang ang Tagalog text-to-speech
    box.style.display = (ok || tg || v === 'niv') ? '' : 'none';
    btn.style.display = ok ? '' : 'none';
    tts.style.display = tg ? '' : 'none';
    note.textContent = tg ? 'Gibasa sa voice sa imong device ang mismong teksto. Dili kini tinuod nga tawo.' : v === 'niv' ? 'Walay NIV audio sa Bible Brain. Gamita ang KJV o NLT kung gusto nimo paminawon.'
      : 'Audio: ' + ({ ceb: 'Cebuano RPV' }[v] || v.toUpperCase()) + ', Faith Comes By Hearing (Bible Brain). Mahimong lahi ang pulong sa teksto.';
    const k = (ok || tg) ? v + '.' + IDS[b] + '.' + c : '';
    if (k === now) return;
    now = k; stop(); au.pause(); au.removeAttribute('src'); au.load(); au.hidden = true; msg.textContent = '';
  }

  btn.onclick = async () => {
    const want = now, [ver, book, chapter] = want.split('.');
    msg.textContent = 'Gikuha…';
    try {
      const r = await fetch('/api/audio?ver=' + ver + '&book=' + book + '&chapter=' + chapter);
      const j = await r.json();
      if (want !== now) return;
      if (!j.url) throw new Error(j.error);
      au.src = j.url; au.hidden = false; msg.textContent = '';
      au.play().catch(() => {});
    } catch (e) {
      if (want === now) msg.textContent = 'Dili makuha ang audio: ' + (e.message || 'susiha ang internet');
    }
  };

  new MutationObserver(sync).observe($('#vs'), { childList: true });
  $('#sV').addEventListener('change', () => setTimeout(sync, 0));
  sync();
})();
