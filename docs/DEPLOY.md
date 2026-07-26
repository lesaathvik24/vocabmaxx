# Deploying VocabMaxx and installing it on iPhone

VocabMaxx installs to the iOS home screen as a PWA — no App Store, no Apple
Developer account, no Mac, no `$99/yr`. Anyone you send the URL to can install it
in about ten seconds.

The catch: **iOS only lets you install from a live HTTPS site.** So deployment
comes first. Budget ~30 minutes for the whole thing the first time.

---

## Part 1 — Supabase (the database)

1. Create a project at [supabase.com](https://supabase.com/dashboard). Save the
   database password it shows you — it appears once.
2. Open **SQL Editor** and run every file in [`drizzle/`](../drizzle) **in
   numeric order, `0000` through `0007`**. Order matters: `0001_rls.sql` adds the
   row-level-security policies that later files depend on. Paste one file, run,
   confirm success, move to the next.
3. From **Settings → API**, copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` `public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (**server-only — never put
     this in a `NEXT_PUBLIC_*` variable**)
4. From **Settings → Database → Connection string → Transaction pooler (port
   6543)**, copy the URI into `DATABASE_URL` and substitute your password.

   Use the **transaction** pooler, not the session pooler or the direct
   connection. Serverless functions open a connection per invocation and will
   exhaust a direct connection pool under any real traffic.

### Auth redirect URLs

Under **Authentication → URL Configuration**, set:

- **Site URL** → your production URL (e.g. `https://vocabmaxx.vercel.app`)
- **Redirect URLs** → add `https://<your-domain>/auth/callback`

Skip this and magic-link sign-in bounces users to `localhost:3000`.

---

## Part 2 — Push notification keys

Review reminders need a VAPID keypair. This is also what makes notifications
work in the installed iOS app, so don't skip it:

```bash
npx web-push generate-vapid-keys
```

Map the output to:

| Output | Variable |
|---|---|
| Public Key | `NEXT_PUBLIC_VAPID_PUBLIC_KEY` |
| Private Key | `VAPID_PRIVATE_KEY` |
| — | `VAPID_SUBJECT` → `mailto:your@email.com` |

Generate these **once** and reuse them forever. Rotating the keypair
invalidates every existing subscription — every user silently stops receiving
reminders until they toggle notifications off and on again.

---

## Part 3 — Vercel

1. Push this branch to GitHub.
2. At [vercel.com/new](https://vercel.com/new), import the repo. Vercel detects
   Next.js on its own — leave the build settings alone.
3. Add the environment variables below under **Settings → Environment
   Variables**, for **Production**, **Preview** and **Development**.
4. Deploy.
5. Copy the deployment URL back into `NEXT_PUBLIC_APP_URL` and **redeploy**.
   This one is baked into the client bundle at build time, so it only takes
   effect on a rebuild — it's what digest emails and push notifications link to.

### Every environment variable

| Variable | Required | What it's for |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Client-side Supabase key (RLS-guarded) |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | Definition-cache writes + cron. Server-only |
| `DATABASE_URL` | ✅ | Transaction pooler URI, port 6543 |
| `NEXT_PUBLIC_APP_URL` | ✅ | Your deployed URL. Links in emails and pushes |
| `DEEPSEEK_API_KEY` | ✅ | LLM fallback when the dictionary has no example |
| `DEEPSEEK_BASE_URL` | — | Defaults to `https://api.deepseek.com` |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | push | Public half of the VAPID pair |
| `VAPID_PRIVATE_KEY` | push | Private half. Server-only |
| `VAPID_SUBJECT` | push | `mailto:` contact for push services |
| `RESEND_API_KEY` | digest | Daily digest email |
| `EMAIL_FROM` | digest | Verified Resend sender |
| `CRON_SECRET` | digest | Bearer token guarding `/api/cron/daily-digest` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | — | Google sign-in. Also configure in Supabase → Auth → Providers |
| `NEXT_PUBLIC_POSTHOG_KEY` / `NEXT_PUBLIC_POSTHOG_HOST` | — | Analytics |

Rows marked "push" or "digest" are optional — those features degrade to no-ops
without them rather than erroring. Everything marked ✅ is required to boot.

`CRON_SECRET` can be any long random string: `openssl rand -hex 32`.
[`vercel.json`](../vercel.json) already schedules the digest for `0 14 * * *`.

> **Note on Vercel's free plan:** Hobby accounts are limited to cron jobs
> running once per day, which is exactly what the digest schedule uses. If you
> later want more frequent reminders, that needs a paid plan.

---

## Part 4 — Install it on your iPhone

Send this to anyone you want using it.

1. Open the URL **in Safari**. This only works in Safari — Chrome, Firefox and
   Edge on iOS are WebKit wrappers whose share sheet has no install option. (The
   app detects this and won't show install instructions in the wrong browser.)
2. Sign in.
3. Tap the **Share** button in the toolbar (square with an arrow).
4. Scroll down and tap **Add to Home Screen**, then **Add**.
5. Launch it from the new home-screen icon — not from Safari.
6. Go to **Settings → Browser notifications → Enable** and allow the permission
   prompt.

Step 5 is not optional if you want reminders. iOS only delivers web push to apps
launched from the home screen; opening the same site in a Safari tab has no
notification API at all. The settings screen detects this case and says so
rather than claiming your browser is unsupported.

### What you get

- Its own icon and name on the home screen
- Full screen, no Safari address bar or toolbars
- Review reminders as real iOS notifications
- A proper offline screen instead of Safari's error page

### What a PWA can't do

Worth knowing up front so nobody goes looking:

- **No Share Sheet target.** You can't highlight a word in another app and send
  it to VocabMaxx. An iOS Shortcut pointed at `/capture` gets close.
- **No home screen widget.** WidgetKit is native-only.
- **Browse-offline is limited.** The app opens offline and shows a proper
  screen, but your words won't load — every page is server-rendered per request.
  See "Offline scope" below.
- **Safari-only install**, as above.

---

## Offline scope, precisely

The service worker ([`public/sw.js`](../public/sw.js)) caches the hashed build
output and a precached `/offline` screen. It deliberately **does not** cache
HTML pages or `/api/*` responses: every screen is auth-gated and rendered
per-request, so caching them would risk serving one account's vocabulary to the
next person signed in on the same device.

Practically:

| Offline | Works? |
|---|---|
| App launches, no browser error page | ✅ |
| Branded offline screen, auto-reloads on reconnect | ✅ |
| Offline banner while you're disconnected | ✅ |
| Browsing your saved words | ❌ |
| Reviewing / grading cards | ❌ |

Making review work offline is a real feature, not a config flag: reads would
have to move from server components to a client-side cache, and grades would
need an IndexedDB queue that replays in order on reconnect. It's a sensible next
step, but it is not part of the install layer.

---

## Verifying a deploy

```bash
curl -s https://<your-domain>/manifest.webmanifest   # 200 + JSON
curl -s -o /dev/null -w "%{http_code}\n" https://<your-domain>/sw.js   # 200
```

Then, against a running build:

```bash
pnpm build && pnpm start
pnpm exec playwright test --project=chromium tests/e2e/pwa.spec.ts
```

That spec pins the things that fail silently in production — a dropped meta tag
doesn't throw, it just quietly makes the app open in a browser tab with no push.

---

## Troubleshooting

**"Add to Home Screen" is missing from the share sheet.**
You're not in Safari, or the site isn't on HTTPS. Both are hard iOS
requirements.

**The app opens in Safari with an address bar.**
The manifest didn't load, or it's being served from a different origin than the
page. Confirm `/manifest.webmanifest` returns 200 and that `display` is
`standalone`.

**The icon is a blurry screenshot of the page.**
iOS couldn't fetch `/apple-icon.png`. Check it returns 200, then delete the
home-screen icon and re-add it — iOS caches the tile aggressively.

**Notifications won't enable on iPhone.**
Almost always: you're in a Safari tab, not the installed app. Settings will say
"Add VocabMaxx to your Home Screen first" when it detects this. If you're
already installed, check `NEXT_PUBLIC_VAPID_PUBLIC_KEY` is set in Production and
that you redeployed after adding it.

**Sign-in redirects to localhost.**
Supabase **Site URL** is still the default. See Part 1.

**Changes don't show up after a deploy.**
The old service worker is still active. Fully close the app (swipe it away from
the app switcher) and reopen. `VERSION` in `sw.js` must be bumped whenever the
caching rules change — `activate` deletes every cache that doesn't match it.
