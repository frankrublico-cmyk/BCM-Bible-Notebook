// Audio player sa Cebuano New Testament (Bible Brain / Faith Comes By Hearing)
(() => {
  const IDS = 'MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV'.split(' ');
  const $ = s => document.querySelector(s);
  const box = document.createElement('div');
  box.className = 'card';
  box.innerHTML = '<button class="pri">▶ Paminawa</button> <span class="mu"></span>' +
    '<audio controls preload="none" style="width:100%;margin-top:8px" hidden></audio>' +
    '<div class="mu" style="font-size:12px">Audio: Cebuano RPV, Faith Comes By Hearing (Bible Brain). Mahimong lahi ang pulong sa teksto.</div>';
  $('#vs').before(box);
  const btn = box.querySelector('button'), msg = box.querySelector('span'), au = box.querySelector('audio');
  let now = '';

  function sync() {
    const b = +$('#sB').value - 39, c = +$('#sC').value + 1;
    const show = $('#sV').value === 'ceb' && b >= 0;
    box.style.display = show ? '' : 'none';
    const k = show ? IDS[b] + '.' + c : '';
    if (k === now) return;
    now = k; au.pause(); au.removeAttribute('src'); au.load(); au.hidden = true; msg.textContent = '';
  }

  btn.onclick = async () => {
    const want = now, [book, chapter] = want.split('.');
    msg.textContent = 'Gikuha…';
    try {
      const r = await fetch('/api/audio?book=' + book + '&chapter=' + chapter);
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
  sync();
})();
