# Pag-set up sa Phone Notification (Pahinumdom sa Devotion)

Ang notification mogawas bisan **sirado ang app**: 6:00 AM sa buntag, ug 7:00 PM sa gabii kung wala pa nahuman.
Mohunong kini kung nahuman na ang 3 ka kapitulo sa devotional o napislit ang "Nakabasa ko karon".

Kinahanglan ang usa ka gamay nga **Cloudflare Worker** (libre). Buhaton lang kini kausa.

## 1. Himoa ang KV storage
1. Cloudflare Dashboard → **Storage & Databases → KV** → **Create a namespace**.
2. Ngalan: `bcm-subs` → Add.

## 2. Himoa ang Worker
1. **Workers & Pages → Create → Create Worker**. Ngalan: `bcm-notifier` → **Deploy**.
2. I-klik ang **Edit code**. Papasa ang tibuok sulod sa `notifier-worker/notifier.js`, ilisi ang naa didto, unya **Deploy**.

## 3. I-connect ang KV ug mga value
Sa Worker `bcm-notifier` → **Settings**:
1. **Bindings → Add → KV namespace**: Variable name = `SUBS`, namespace = `bcm-subs`.
2. **Variables and Secrets → Add**:
   - `VAPID_PUBLIC` (Text) = ang public key nga gihatag sa chat
   - `VAPID_PRIVATE` (**Secret**) = ang private key nga gihatag sa chat
   - `VAPID_SUBJECT` (Text) = `mailto:imong-email@gmail.com`
3. **Deploy** pag-usab kung gipangayo.

> ⚠️ Ayaw i-upload ang private key sa GitHub. Sa Cloudflare ra kini ibutang.

## 4. Cron trigger
Worker → **Settings → Trigger Events → Cron Triggers → Add**: `0 * * * *` (matag usa ka oras, sa tumoy sa oras).

## 5. I-connect ang app
1. Kopyaha ang URL sa Worker (pananglitan `https://bcm-notifier.imong-name.workers.dev`).
2. Sa `index.html`, pangitaa ang `const PUSH_URL='';` ug himoa nga:
   `const PUSH_URL='https://bcm-notifier.imong-name.workers.dev';`
3. Commit ug push.

## 6. Sa phone sa user
- **Android (Chrome):** Ablihi ang app → 🙏 Devotional → **🔔 I-on ang pahinumdom** → Allow.
- **iPhone/iPad (iOS 16.4+):** Safari → Share → **Add to Home Screen** → ablihi gikan sa Home Screen → i-on ang pahinumdom.
- **Computer:** mo-work pud sa Chrome/Edge, apan kinahanglan nga naka-open ang browser.

## Mga timaan
- Ang oras (6 AM / 7 PM) naka-base sa oras sa kada user. Usbon sa `notifier.js`: `MORNING` ug `EVENING`.
- Free KV limit: 1,000 writes/adlaw. Igo para sa mga 300 ka user.
- Kung giusab ang `sw.js`, i-refresh ang app kausa aron ma-update.
