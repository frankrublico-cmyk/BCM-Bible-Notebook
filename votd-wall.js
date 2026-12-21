// Home: light/dark mode + Bersikulo Karon nga naay wallpaper (7 ka hulagway, usa kada adlaw)
(() => {
  const $ = s => document.querySelector(s);
  const home = $('#home'), card = $('.vd');
  if (!home || !card) return;
  const N = 7;                                   // 7 landscape (kard) + 7 portrait (i-share)
  let t = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5) % N;

  const st = document.createElement('style');
  st.textContent = `
/* ===== Light mode sa home ===== */
#home.lt{color:#2a2118;background:radial-gradient(120% 80% at 50% -10%,#fff6e0 0%,#f7ecd4 45%,#ecdcbc 100%)}
#home.lt .au i{opacity:.2}
#home.lt h2{background:linear-gradient(100deg,#7a2f0c 20%,#c0641f 40%,#7a2f0c 60%,#b4571f 80%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent}
#home.lt .gr{color:#8a5a2b}
#home.lt .sb{color:#6b5640}
#home.lt .cd{color:#2a2118;border-color:rgba(120,90,50,.25);background:linear-gradient(160deg,rgba(255,255,255,.92),rgba(255,255,255,.6));box-shadow:0 4px 16px rgba(120,80,30,.12)}
#home.lt .cd span{color:#7a6a58}
#home.lt .ft{color:#8a7a66}
#home .hTh{position:fixed;top:calc(env(safe-area-inset-top,0px) + 12px);right:14px;z-index:3;width:42px;height:42px;border-radius:50%;border:1px solid rgba(255,214,112,.5);background:rgba(0,0,0,.3);color:#ffd670;font-size:19px;cursor:pointer;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
#home.lt .hTh{background:rgba(255,255,255,.75);border-color:rgba(120,90,50,.3);color:#8a3b12}
/* ===== Kard sa Bersikulo Karon (hulagway) ===== */
#home .vd{padding:22px 24px 20px;overflow:hidden;color:#fff7e6;border:1px solid rgba(255,214,112,.65);box-shadow:0 12px 36px rgba(0,0,0,.32);backdrop-filter:none;-webkit-backdrop-filter:none;background-color:#1a2a5a}
#home .vd::before{content:"\\201C";position:absolute;top:-14px;left:12px;font:700 150px/1 Georgia,serif;color:#fff;opacity:.14;pointer-events:none}
#home .vd small{color:#ffe08a;text-shadow:0 1px 6px rgba(0,0,0,.7)}
#home .vd q{font-size:1.16em;line-height:1.6;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.7)}
#home .vd em{display:block;width:fit-content;margin:12px 0 0 auto;padding:4px 14px;border-radius:999px;color:#ffd670;background:rgba(0,0,0,.38);border:1px solid rgba(255,214,112,.75)}
#home .vd .vx{border-top-color:rgba(255,255,255,.4)}
#home .vd .vx p{color:#fff;opacity:1;text-shadow:0 1px 6px rgba(0,0,0,.75)}
#home .vd .vxH{text-shadow:0 1px 6px rgba(0,0,0,.75)}
#home .vd .vdT{position:absolute;top:12px;right:14px;z-index:2;border:0;border-radius:999px;padding:4px 11px;font:600 12px Outfit,sans-serif;color:#ffd670;background:rgba(0,0,0,.4);cursor:pointer}
#home .vd .vdB{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:14px;position:relative;z-index:1}
#home .vd .vdB button{border:1px solid rgba(255,214,112,.8);border-radius:999px;padding:9px 16px;font:600 13px Outfit,sans-serif;color:#fff;background:rgba(0,0,0,.4);cursor:pointer}
#home .vd .vdB button:active{transform:scale(.97)}
#home .vd.cl .vdB{display:none!important}
#home .vd .ani{position:absolute;inset:0;overflow:hidden;pointer-events:none;border-radius:inherit}
#home .vd .ani i{position:absolute;width:6px;height:6px;border-radius:50%;background:#fbffb0;box-shadow:0 0 8px 3px rgba(220,255,90,.75),0 0 18px 7px rgba(255,220,90,.3);opacity:0;animation:aniFly 8s ease-in-out infinite,aniGlow 2.6s ease-in-out infinite}
@keyframes aniFly{0%,100%{translate:0 0}25%{translate:18px -22px}50%{translate:-8px -38px}75%{translate:-22px -12px}}
@keyframes aniGlow{0%,100%{opacity:.1}50%{opacity:.95}}
@media (prefers-reduced-motion:reduce){#home .vd .ani{display:none}}`;
  document.head.appendChild(st);

  // ---- light / dark (sunod sa tema sa app) ----
  const root = document.documentElement, mq = matchMedia('(prefers-color-scheme:dark)');
  const light = () => (root.dataset.theme ? root.dataset.theme === 'light' : !mq.matches);
  const th = document.createElement('button'); th.className = 'hTh'; th.setAttribute('aria-label', 'Light / Dark mode');
  // wala na i-append ang daang bulan nga button; ang icon button sa index.html na ang gamiton
  const sync = () => { const l = light(); home.classList.toggle('lt', l); th.textContent = l ? '🌙' : '☀️'; };
  th.onclick = () => { const b = $('#bTh'); if (b) b.click(); setTimeout(sync, 50); };
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  mq.addEventListener && mq.addEventListener('change', sync);
  sync();

  // ---- wallpaper sa kard ----
  const paint = () => {
    card.style.background = 'linear-gradient(180deg,rgba(8,14,44,.08),rgba(8,14,44,.42)),url(votd/l' + (t + 1) + '.jpg) center/cover no-repeat';
  };
  const tg = document.createElement('button'); tg.className = 'vdT'; card.appendChild(tg);
  let hid = false; try { hid = localStorage.getItem('bcm-vd-hide') === '1'; } catch (e) {}
  const apply = () => { card.classList.toggle('cl', hid); tg.textContent = hid ? '▸ Ipakita' : '▾ Tagoa'; };
  tg.onclick = () => { hid = !hid; apply(); try { localStorage.setItem('bcm-vd-hide', hid ? '1' : '0'); } catch (e) {} };
  apply(); paint();

  const ani = document.createElement('div'); ani.className = 'ani'; ani.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 18; i++) { const f = document.createElement('i'); f.style.cssText = 'left:' + (4 + Math.random() * 90) + '%;top:' + (10 + Math.random() * 85) + '%;animation-duration:' + (6 + Math.random() * 7) + 's,' + (2 + Math.random() * 2) + 's;animation-delay:-' + Math.random() * 8 + 's,-' + Math.random() * 3 + 's'; ani.appendChild(f); }
  card.appendChild(ani);

  const bar = document.createElement('div'); bar.className = 'vdB';
  bar.innerHTML = '<button>📤 I-share</button><button>⬇️ I-download</button><button>🎨 Lain nga wallpaper</button>';
  card.appendChild(bar);
  const [bShare, bSave, bNext] = bar.children;
  bNext.onclick = () => { t = (t + 1) % N; paint(); };

  function wrap(g, text, w) {
    const out = []; let line = '';
    for (const word of text.split(/\s+/)) {
      const tr = line ? line + ' ' + word : word;
      if (g.measureText(tr).width > w && line) { out.push(line); line = word; } else line = tr;
    }
    return line ? out.concat(line) : out;
  }
  const load = url => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = url; });

  // Portrait 1024x1536: gigamit sa orihinal nga gidak-on, busa klaro (walay pixelation)
  async function draw() {
    const W = 1024, H = 1536;
    try { await document.fonts.load('italic 600 60px Outfit'); await document.fonts.load('300 60px Outfit'); } catch (e) {}
    const img = await load('votd/p' + (t + 1) + '.jpg');
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    if (img) g.drawImage(img, 0, 0, W, H); else { g.fillStyle = '#1a2a5a'; g.fillRect(0, 0, W, H); }
    const sc = g.createLinearGradient(0, 0, 0, H);           // landong aron mabasa ang teksto
    [[0, .22], [.22, .38], [.5, .62], [.78, .4], [1, .5]].forEach(([p, a]) => sc.addColorStop(p, 'rgba(6,12,40,' + a + ')'));
    g.fillStyle = sc; g.fillRect(0, 0, W, H);
    g.textAlign = 'center';
    g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 14;
    g.fillStyle = '#ffe08a'; g.font = '300 38px Outfit,sans-serif'; g.fillText(window.i18n && i18n.lang() === 'en' ? '\u2726  VERSE OF THE DAY  \u2726' : '\u2726  BERSIKULO KARON  \u2726', W / 2, 150);

    const quote = $('#hVq').textContent.trim(), ref = $('#hVr').textContent.trim();
    let fs = 70, lines;
    for (; fs > 34; fs -= 2) { g.font = 'italic 600 ' + fs + 'px Outfit,sans-serif'; lines = wrap(g, quote, W - 200); if (lines.length * fs * 1.45 <= 780) break; }
    const lh = fs * 1.45, y0 = H / 2 - (lines.length * lh) / 2 + fs * .35;
    g.fillStyle = '#fff'; lines.forEach((l, i) => g.fillText(l, W / 2, y0 + i * lh));
    const ry = y0 + lines.length * lh + 56;
    g.shadowBlur = 0; g.font = '700 46px Outfit,sans-serif'; const rw = g.measureText(ref).width + 80;
    g.fillStyle = 'rgba(0,0,0,.42)'; g.strokeStyle = 'rgba(255,214,112,.85)'; g.lineWidth = 2;
    g.beginPath(); g.roundRect ? g.roundRect(W / 2 - rw / 2, ry - 44, rw, 68, 34) : g.rect(W / 2 - rw / 2, ry - 44, rw, 68); g.fill(); g.stroke();
    g.fillStyle = '#ffd670'; g.fillText(ref, W / 2, ry + 4);
    g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 10;
    g.fillStyle = '#fff'; g.font = '300 34px Outfit,sans-serif'; g.fillText('BCM Notebook & Bible', W / 2, H - 90);
    return new Promise(r => cv.toBlob(r, 'image/png'));
  }

  const file = async () => new File([await draw()], 'bersikulo-karon.png', { type: 'image/png' });
  bSave.onclick = async () => {
    const f = await file(), a = document.createElement('a');
    a.href = URL.createObjectURL(f); a.download = f.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  bShare.onclick = async () => {
    const f = await file();
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      try { await navigator.share({ files: [f], title: window.i18n && i18n.lang() === 'en' ? 'Verse of the Day' : 'Bersikulo Karon' }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    bSave.onclick();
  };
})();
