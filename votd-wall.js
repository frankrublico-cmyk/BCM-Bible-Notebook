// Wallpaper sa Bersikulo Karon: i-share (Facebook/Messenger) o i-download
(() => {
  const $ = s => document.querySelector(s);
  const TH = [ // [ngalan, gradient, kolor sa teksto, kolor sa accent]
    ['Parchment', ['#fbf1dc', '#ecd3a2'], '#3b2412', '#b05a28'],
    ['Midnight', ['#2a1b4d', '#0d0a20'], '#f7eefc', '#ffc766'],
    ['Sage', ['#eef3e4', '#c5d6b0'], '#24331d', '#5f7f3d'],
    ['Teal', ['#12525c', '#0a2a31'], '#effafa', '#8be0d0'],
    ['Sand', ['#fdf0d5', '#f0c987'], '#40280f', '#c0781f']];
  let t = Math.floor(Date.now() / 864e5) % TH.length;

  const bar = document.createElement('div');
  bar.style.cssText = 'display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:12px';
  bar.innerHTML = ['📤 I-share', '⬇️ I-download', '🎨 Usba ang design'].map(x =>
    '<button style="border:0;border-radius:999px;padding:9px 14px;font:600 13px Outfit,sans-serif;color:#fff;background:rgba(255,255,255,.16);cursor:pointer">' + x + '</button>').join('');
  $('.vd').appendChild(bar);
  const [bShare, bSave, bTheme] = bar.children;
  const pv = document.createElement('img'); // preview sa wallpaper sulod sa kard
  pv.alt = 'Wallpaper sa bersikulo karon';
  pv.style.cssText = 'display:none;margin:14px auto 0;width:min(46%,210px);border-radius:14px;box-shadow:0 6px 18px rgba(0,0,0,.4)';
  $('.vd').insertBefore(pv, bar);

  function wrap(g, text, w) {
    const out = []; let line = '';
    for (const word of text.split(/\s+/)) {
      const tr = line ? line + ' ' + word : word;
      if (g.measureText(tr).width > w && line) { out.push(line); line = word; } else line = tr;
    }
    return line ? out.concat(line) : out;
  }

  async function draw() {
    const W = 1080, H = 1920, th = TH[t];
    try { await document.fonts.load('600 60px Outfit'); await document.fonts.load('300 60px Outfit'); } catch (e) {}
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, W * .4, H); bg.addColorStop(0, th[1][0]); bg.addColorStop(1, th[1][1]);
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.globalAlpha = .12; g.fillStyle = th[3];
    [[W * .85, H * .1, 380], [W * .1, H * .88, 460], [W * .95, H * .75, 220]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
    g.globalAlpha = .55; g.strokeStyle = th[3]; g.lineWidth = 3; g.strokeRect(60, 60, W - 120, H - 120);
    g.globalAlpha = 1;
    g.textAlign = 'center'; g.fillStyle = th[3]; g.font = '300 56px Outfit,sans-serif';
    g.fillText('✦  BERSIKULO KARON  ✦', W / 2, 260);

    const quote = $('#hVq').textContent.trim(), ref = $('#hVr').textContent.trim();
    let fs = 78, lines;
    for (; fs > 40; fs -= 3) { g.font = '600 ' + fs + 'px Outfit,sans-serif'; lines = wrap(g, quote, W - 260); if (lines.length * fs * 1.4 <= 1000) break; }
    const lh = fs * 1.4, y0 = H / 2 - (lines.length * lh) / 2 + fs * .4;
    g.fillStyle = th[2]; lines.forEach((l, i) => g.fillText(l, W / 2, y0 + i * lh));
    g.fillStyle = th[3]; g.font = '600 54px Outfit,sans-serif';
    g.fillText(ref, W / 2, y0 + lines.length * lh + 60);

    g.fillStyle = th[2]; g.globalAlpha = .75; g.font = '300 44px Outfit,sans-serif';
    g.fillText('BCM Notebook & Bible', W / 2, H - 150);
    return new Promise(r => c.toBlob(r, 'image/png'));
  }

  let pt = 0;
  const preview = () => { clearTimeout(pt); pt = setTimeout(async () => {
    if (!$('#hVq').textContent.trim()) return;
    const u = URL.createObjectURL(await draw()); if (pv.src) URL.revokeObjectURL(pv.src);
    pv.src = u; pv.style.display = 'block';
  }, 250); };
  const file = async () => new File([await draw()], 'bersikulo-karon.png', { type: 'image/png' });

  bTheme.onclick = () => { t = (t + 1) % TH.length; bTheme.textContent = '🎨 ' + TH[t][0]; preview(); };
  bSave.onclick = async () => {
    const f = await file(), a = document.createElement('a');
    a.href = URL.createObjectURL(f); a.download = f.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  bShare.onclick = async () => {
    const f = await file();
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      try { await navigator.share({ files: [f], title: 'Bersikulo Karon' }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    bSave.onclick(); // kung dili suportado ang share, i-download na lang
  };
  new MutationObserver(preview).observe($('#hVq'), { childList: true, characterData: true, subtree: true });
  preview();
})();
