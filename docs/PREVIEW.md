# Isolated preview environment

**Status: prepared, not published (decision D7).** Nothing on this page has been set up on a server. The commands in the last section are for you to run after you approve an option.

This page is for you, the project owner. It explains how to run a test version of Imitatio 0.2 on your Mac, iPhone and Android phone without touching the public site, which still serves 0.1.0.

## 1. What has to be isolated, and how

Browsers keep each website's data per **origin**: scheme + host + port, for example `https://danilotedesco.github.io`. Everything below is stored per origin:
- IndexedDB (your library);
- local storage (settings);
- the service worker and Cache Storage (offline copy);
- installation.

| Item | Production (public site) | Preview | Isolated by |
|---|---|---|---|
| Address | `https://danilotedesco.github.io/imitatio/` | A different host (see §3) | Different origin |
| IndexedDB database `imitatio` | Production data | Preview data | Origin. The name is deliberately the same, so the 0.1 → 0.2 upgrade can be tested on the preview |
| Local storage `imitatio.settings.v1` | Production settings | Preview settings | Origin |
| Service worker and Cache Storage | Production files | Preview files | Origin |
| App identity (manifest) | Name "Imitatio — Listen. Imitate. Improve.", no `id` (unchanged) | Name "Imitatio Preview (test build)", short name "Imitatio Test", `id` `./?channel=preview`, brown theme colour | Manifest. An installed preview is a separate app with a separate icon label |
| Visible marker | None | Banner: "Preview build for testing…" | Build flag `IMITATIO_CHANNEL=preview` |
| Updates | When `main` is deployed | Only when you rebuild the preview | Separate build and host |
| Build configuration | `npm run build` → `dist/` | `npm run build:preview` → `dist-preview/` | Separate output folder (not committed) |

**Why a sub-path is not enough.** A preview at `https://danilotedesco.github.io/imitatio-preview/` would have the **same origin** as the public site. It would then:
- share the same database, so testing would upgrade your real library;
- share local storage;
- leave the two service workers' scopes depending on path details.

The isolation check below shows this directly.

## 2. Evidence (automated, Chrome on macOS)

`testing/preview/isolation-check.mjs` serves the production build at `http://localhost:4177`, the preview build at `http://127.0.0.1:4178` (a different origin), and both on one origin at `http://localhost:4179` and `/preview/`. In real Chrome it then:
1. creates a text and a different theme in each;
2. reads back each origin's IndexedDB, local storage, service-worker registrations, Cache Storage, manifest and banner.

Result on 6 December 2026: all checks passed.
- Separate origins: no data, settings, service worker or cache crossed over; the manifests differ; the banner appears only in the preview.
- Same origin, `/preview/` path: the preview **saw the production text and theme**. Storage is shared, as expected.

Re-run it:

```bash
npm run build && npm run build:preview && node testing/preview/isolation-check.mjs
```

What this does **not** show:
- behaviour on a phone;
- installation of two apps side by side on iOS or Android;
- the hosting option itself.

Those are workbook tests I-01 and I-02, run on the preview.

## 3. Hosting options

| Option | Access | Is it private? | Separate origin | What you need |
|---|---|---|---|---|
| **A. Tailscale Serve** from your Mac (recommended) | `https://<mac-name>.<tailnet-name>.ts.net` | **Yes, authenticated.** Only devices signed in to your Tailscale account can reach it. Nothing is uploaded to a host | Yes | Free Tailscale account; the Tailscale app on the Mac, iPhone and Android phone; the Mac awake while testing |
| B. Cloudflare Pages + Cloudflare Access | `https://<project>.pages.dev` | **Yes, if** an Access policy covers the production address **and** every preview-deployment address (`*.<project>.pages.dev`). Without it, anyone with the link can open it | Yes | Cloudflare account; Zero Trust (free for up to 50 users) |
| C. Netlify, Vercel, GitHub Pages (separate project) | A public URL | **No.** An unlisted URL is public. Netlify's password protection is not on the free plan; Vercel's free protection asks every visitor to sign in to Vercel | Yes | An account |
| D. Local HTTPS on Wi-Fi (mkcert) | `https://<mac-ip>:4173` | Only your network, and only devices that trust your certificate | Yes | Installing a root certificate on each phone (several steps on iOS) |
| Not suitable: plain `http://<mac-ip>:4173` on Wi-Fi | — | — | — | Not a secure context: no microphone on phones, no service worker, no installation |

Microphone access, installation and offline mode all require HTTPS, which is why plain Wi-Fi access is not enough.

## 4. Steps for option A (after approval)

On the Mac:
1. Install Tailscale from https://tailscale.com/download, sign in, and enable **MagicDNS** and **HTTPS certificates** in the admin console (DNS page).
2. In the project folder:
   ```bash
   npm run build:preview
   node tests/support/offline-switch-server.mjs dist-preview 4190 127.0.0.1
   ```
   This is a plain static server for the built files. It accepts connections from this Mac only; Tailscale passes your phones' requests to it. Leave it running.
3. In a second terminal:
   ```bash
   tailscale serve --bg 4190
   tailscale serve status        # shows the https://…ts.net address
   ```
   Use `tailscale serve`, **not** `tailscale funnel`: Funnel makes it public on the internet.

On the iPhone and Android phone:
1. Install the Tailscale app and sign in with the same account. Keep it connected while testing.
2. Open the address from `tailscale serve status` in Safari (iPhone) or Chrome (Android).

To stop:
- run `tailscale serve --https=443 off`, or `tailscale serve reset`;
- stop the server with Ctrl-C.

The test data stays on your phones until you delete it (Settings → Delete all data… in the preview, or remove the installed preview app).

**Testing the 0.1 → 0.2 upgrade on a phone** (workbook D-03), optional:
1. Serve the 0.1 build first: `git archive production-0.1.0-live`, build it, then serve its `dist/` on the same port.
2. Create some data on the phone.
3. Replace the served files with `dist-preview/`.

The pre-upgrade screen should then appear.

## 5. Removing the preview

- **A:** `tailscale serve reset`; uninstall the preview app on each device.
- **B:** delete the Cloudflare Pages project and its Access application.
