// Audio player sa Cebuano New Testament (Bible Brain / Faith Comes By Hearing)
(() => {
  const IDS = 'MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV'.split(' ');
  const $ = s => document.querySelector(s);
  const box = document.createElement('div');
  box.className = 'card';
  box.style.cssText = 'border-radius:18px;padding:14px 16px;background:linear-gradient(135deg,rgba(176,90,40,.16),rgba(255,190,100,.10));border:1px solid rgba(176,90,40,.28);box-shadow:0 4px 14px rgba(120,60,20,.12)';
  box.innerHTML = '<div style="font-weight:600;margin-bottom:8px">🎧 Paminawa ang Pulong</div>' +
    '<button class="pri" style="border-radius:999px;padding:10px 20px;font-weight:600">▶ Paminawa</button> ' +
    '<select class="rate" title="Katulin" style="border-radius:999px;padding:8px 10px"><option value="0.8">0.8×</option><option value="1" selected>1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option></select> <span class="mu"></span>' +
    '<audio controls preload="none" style="width:100%;margin-top:10px;accent-color:#b05a28" hidden></audio>' +
    '<div class="mu" style="font-size:12px">Audio: Cebuano RPV, Faith Comes By Hearing (Bible Brain). Mahimong lahi ang pulong sa teksto.</div>';
  $('#vs').before(box);
  const rate = box.querySelector('.rate'), btn = box.querySelector('button'), msg = box.querySelector('span'), au = box.querySelector('audio');
  let now = '';
  rate.onchange = () => { au.playbackRate = +rate.value; };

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
      au.src = j.url; au.playbackRate = +rate.value; au.hidden = false; msg.textContent = '';
      au.play().catch(() => {});
    } catch (e) {
      if (want === now) msg.textContent = 'Dili makuha ang audio: ' + (e.message || 'susiha ang internet');
    }
  };

  new MutationObserver(sync).observe($('#vs'), { childList: true });
  sync();
})();
