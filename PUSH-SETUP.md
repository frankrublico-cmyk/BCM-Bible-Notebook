# Pag-set up sa Phone Notification (Pahinumdom sa Devotion)

Ang notification mogawas bisan **sirado ang app**: **matag 15 minutos** (5:00 AM–9:59 PM) kung wala pa nahuman ang devotional.
Kung nahuman na, mo-remind na lang sa pag-ampo: **12AM, 3AM, 6AM, 10AM, 12PM, 3PM, 6PM, 9PM** — lahi ang mensahe kada higayon.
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
Worker → **Settings → Trigger Events → Cron Triggers → Add**: `*/15 * * * *` (matag 15 minutos). **Importante:** usbon ang daan nga `0 * * * *` ngadto niini.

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
- Naka-base sa oras sa kada user. Usbon sa `notifier.js`: `NUDGE_FROM`, `NUDGE_TO`, `PRAY_HOURS`. Ang mga mensahe naa sa `sw.js` (`PRAY` ug `NUDGE`).
- Free plan: hangtod ~45 ka device kada 15 minutos (limit sa Cloudflare subrequests). Kung molapas ang user, i-upgrade sa Workers Paid ($5/bulan) ug taasa ang `MAX_SEND` (hangtod ~900).
- Wala na'y KV write kada padala, mao nga dili na mo-igo ang 1,000 writes/adlaw.
- Desktop: mo-work lang kung naka-open ang browser. Sa phone, mo-pop up bisan sirado ang app.
- Free KV limit: 1,000 writes/adlaw. Igo para sa mga 300 ka user.
- Kung giusab ang `sw.js`, i-refresh ang app kausa aron ma-update.
