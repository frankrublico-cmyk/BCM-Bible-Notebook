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
    const ok = ((v === 'ceb' || v === 'tgl' || v === 'tab') && b >= 39) || v === 'kjv' || v === 'nlt';
    box.style.display = (ok || v === 'niv') ? '' : 'none';
    btn.style.display = ok ? '' : 'none';
    note.textContent = v === 'niv' ? 'Walay NIV audio sa Bible Brain. Gamita ang KJV o NLT kung gusto nimo paminawon.'
      : 'Audio: ' + ({ ceb: 'Cebuano RPV', tgl: 'Tagalog Magandang Balita Biblia', tab: 'Tagalog Magandang Balita Biblia' }[v] || v.toUpperCase()) + ', Faith Comes By Hearing (Bible Brain). Mahimong lahi ang pulong sa teksto.';
    const k = ok ? v + '.' + IDS[b] + '.' + c : '';
    if (k === now) return;
    now = k; mark(-1); au.pause(); au.removeAttribute('src'); au.load(); au.hidden = true; msg.textContent = '';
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
