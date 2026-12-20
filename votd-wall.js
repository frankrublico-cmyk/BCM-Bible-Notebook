// Bersikulo Karon: usa ka kard (design sa site), i-share o i-download isip wallpaper, ug hide/show
(() => {
  const $ = s => document.querySelector(s);
  const card = $('.vd');
  if (!card) return;

  // ---- design sa kard ----
  const st = document.createElement('style');
  st.textContent = `
#home .vd{padding:22px 24px 20px;overflow:hidden;background:radial-gradient(circle at 8% 18%,rgba(255,233,168,0.9) 0 1.4px,transparent 2.4px),radial-gradient(circle at 22% 78%,rgba(255,233,168,0.6) 0 1.4px,transparent 2.4px),radial-gradient(circle at 36% 12%,rgba(255,233,168,0.5) 0 1.4px,transparent 2.4px),radial-gradient(circle at 58% 88%,rgba(255,233,168,0.7) 0 1.4px,transparent 2.4px),radial-gradient(circle at 72% 22%,rgba(255,233,168,0.8) 0 1.4px,transparent 2.4px),radial-gradient(circle at 90% 60%,rgba(255,233,168,0.7) 0 1.4px,transparent 2.4px),radial-gradient(circle at 94% 12%,rgba(255,233,168,0.5) 0 1.4px,transparent 2.4px),radial-gradient(circle at 14% 50%,rgba(255,233,168,0.5) 0 1.4px,transparent 2.4px),radial-gradient(circle at 48% 46%,rgba(255,233,168,0.35) 0 1.4px,transparent 2.4px),radial-gradient(circle at 80% 84%,rgba(255,233,168,0.6) 0 1.4px,transparent 2.4px),radial-gradient(120% 140% at 0% 0%,rgba(255,214,112,.26),rgba(255,255,255,.04) 55%),linear-gradient(135deg,rgba(90,70,190,.42),rgba(20,14,50,.55) 60%,rgba(90,50,30,.35));border:1px solid rgba(255,214,112,.55);box-shadow:0 12px 40px rgba(0,0,0,.45),0 0 30px rgba(255,200,90,.16),inset 0 0 36px rgba(255,214,112,.07)}
#home .vd::before{content:"\\201C";position:absolute;top:-14px;left:12px;font:700 150px/1 Georgia,serif;color:rgba(255,214,112,.13);pointer-events:none}
#home .vd::after{content:"";position:absolute;inset:7px;border:1px solid rgba(255,214,112,.28);border-radius:16px;pointer-events:none}
#home .vd q{font-size:1.16em;line-height:1.6;text-shadow:0 1px 8px rgba(0,0,0,.25)}
#home .vd em{display:block;width:fit-content;margin:12px 0 0 auto;padding:4px 14px;border-radius:999px;background:rgba(255,180,84,.16);border:1px solid rgba(255,180,84,.4)}
#home .vd .vdT{position:absolute;top:12px;right:14px;z-index:2;border:0;border-radius:999px;padding:4px 11px;font:600 12px Outfit,sans-serif;color:#ffd670;background:rgba(0,0,0,.3);cursor:pointer}
#home .vd .vdB{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:14px}
#home .vd .vdB button{border:1px solid rgba(255,214,112,.45);border-radius:999px;padding:9px 16px;font:600 13px Outfit,sans-serif;color:#ffe9b0;background:rgba(255,214,112,.12);cursor:pointer}
#home .vd .vdB button:active{transform:scale(.97)}
#home .vd.cl{padding:12px 18px}
#home .vd.cl>:not(small):not(.vdT){display:none!important}
#home .vd.cl small{margin:0}`;
  document.head.appendChild(st);

  // ---- hide / show ----
  const tg = document.createElement('button'); tg.className = 'vdT'; card.appendChild(tg);
  let hid = false; try { hid = localStorage.getItem('bcm-vd-hide') === '1'; } catch (e) {}
  const apply = () => { card.classList.toggle('cl', hid); tg.textContent = hid ? '▸ Ipakita' : '▾ Tagoa'; };
  tg.onclick = () => { hid = !hid; apply(); try { localStorage.setItem('bcm-vd-hide', hid ? '1' : '0'); } catch (e) {} };
  apply();

  // ---- share / download ----
  const bar = document.createElement('div'); bar.className = 'vdB';
  bar.innerHTML = '<button>📤 I-share</button><button>⬇️ I-download</button>';
  card.appendChild(bar);
  const [bShare, bSave] = bar.children;

  function wrap(g, text, w) {
    const out = []; let line = '';
    for (const word of text.split(/\s+/)) {
      const tr = line ? line + ' ' + word : word;
        if (g.measureText(tr).width > w && line) { out.push(line); line = word; } else line = tr;
    }
    return line ? out.concat(line) : out;
  }

  // Wallpaper: parehas sa itsura sa site (gabii nga purple, ginto)
  async function draw() {
    const W = 1080, H = 1920;
    try { await document.fonts.load('italic 600 60px Outfit'); await document.fonts.load('300 60px Outfit'); } catch (e) {}
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, W * .6, H);
    bg.addColorStop(0, '#4a34a6'); bg.addColorStop(.5, '#1b1340'); bg.addColorStop(1, '#3a2217');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const glow = g.createRadialGradient(W * .2, H * .15, 20, W * .2, H * .15, 700);
    glow.addColorStop(0, 'rgba(255,214,112,.28)'); glow.addColorStop(1, 'rgba(255,214,112,0)');
    g.fillStyle = glow; g.fillRect(0, 0, W, H);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // mga bituon
    for (let i = 0; i < 70; i++) { g.globalAlpha = .15 + rnd() * .5; g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(rnd() * W, rnd() * H, 1.5 + rnd() * 3.5, 0, 7); g.fill(); }
    g.globalAlpha = .6; g.strokeStyle = '#ffd670'; g.lineWidth = 3; g.strokeRect(60, 60, W - 120, H - 120);
    g.globalAlpha = .08; g.fillStyle = '#ffd670'; g.font = '700 700px Georgia,serif'; g.textAlign = 'left'; g.fillText('\u201C', 70, 700);
    g.globalAlpha = 1; g.textAlign = 'center';
    g.fillStyle = '#ffd670'; g.font = '300 52px Outfit,sans-serif'; g.fillText('\u2726  BERSIKULO KARON  \u2726', W / 2, 260);

    const quote = $('#hVq').textContent.trim(), ref = $('#hVr').textContent.trim();
    let fs = 78, lines;
    for (; fs > 40; fs -= 3) { g.font = 'italic 600 ' + fs + 'px Outfit,sans-serif'; lines = wrap(g, quote, W - 260); if (lines.length * fs * 1.45 <= 1000) break; }
    const lh = fs * 1.45, y0 = H / 2 - (lines.length * lh) / 2 + fs * .4;
    g.fillStyle = '#fff7e6'; lines.forEach((l, i) => g.fillText(l, W / 2, y0 + i * lh));
    const ry = y0 + lines.length * lh + 70;
    g.font = '700 54px Outfit,sans-serif'; const rw = g.measureText(ref).width + 90;
    g.fillStyle = 'rgba(255,180,84,.18)'; g.strokeStyle = 'rgba(255,180,84,.55)'; g.lineWidth = 2;
    g.beginPath(); g.roundRect ? g.roundRect(W / 2 - rw / 2, ry - 52, rw, 80, 40) : g.rect(W / 2 - rw / 2, ry - 52, rw, 80); g.fill(); g.stroke();
    g.fillStyle = '#ffb454'; g.fillText(ref, W / 2, ry + 4);
    g.fillStyle = '#e4d8ff'; g.globalAlpha = .8; g.font = '300 44px Outfit,sans-serif'; g.fillText('BCM Notebook & Bible', W / 2, H - 150);
    return new Promise(r => c.toBlob(r, 'image/png'));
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
      try { await navigator.share({ files: [f], title: 'Bersikulo Karon' }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    bSave.onclick(); // kung dili suportado ang share, i-download na lang
  };
})();
