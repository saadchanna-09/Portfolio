# Security Audit Report — Saad Gul Channa Portfolio

**Scope:** Static single-page portfolio (HTML/CSS/JS, no backend, no database, contact form via EmailJS client SDK).
**Auditor stance:** OWASP Top 10 (Web Application) mapped onto a static-site threat model.
**Result:** No design, layout, colors, animations, typography, or responsiveness were changed. All fixes are structural/behind-the-scenes.

---

## 1. Findings

| # | Finding | OWASP Category | Risk | Fix |
|---|---------|-----------------|------|-----|
| 1 | All CSS and JS were inlined in `<style>`/`<script>` tags, which forces a Content-Security-Policy to allow `'unsafe-inline'` for scripts — the single biggest enabler of DOM-based XSS. | A03: Injection / XSS | **High** | Extracted to `assets/css/styles.css` and `assets/js/main.js`, loaded via `<link>`/`<script src>` with `defer`. CSP now sets `script-src 'self' https://cdn.jsdelivr.net` with **no** `unsafe-inline` or `unsafe-eval`. |
| 2 | `typeTerminal()` and the submit-button loading state built markup with `innerHTML` (e.g. `` row.innerHTML = `<span>...` ``). Currently fed only by hardcoded strings, but `innerHTML` is a standing DOM-XSS foot-gun the moment anyone edits the code to include dynamic data. | A03: Injection / DOM XSS | **Medium** | Rewrote both to build nodes via `document.createElement` + `textContent`. Zero `innerHTML` calls remain in the codebase. |
| 3 | No Content-Security-Policy, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, or Permissions-Policy were set anywhere. | A05: Security Misconfiguration / Clickjacking | **High** | Added a CSP `<meta>` tag (the only directive type meta can enforce) plus full header sets in `vercel.json` and `_headers` (Netlify) covering CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Strict-Transport-Security`. |
| 4 | EmailJS `SERVICE_ID`, `TEMPLATE_ID`, and `PUBLIC_KEY` were hardcoded as string literals directly in the shipped JS. | A02: Cryptographic/Sensitive Data Handling, A05: Security Misconfiguration | **Medium** | Moved to `assets/js/config.js`, itself generated at **build time** from environment variables (`EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`) by `scripts/generate-config.js`. Real values are set in the Vercel/Netlify dashboard, never committed. (Note: EmailJS's *public* key is designed to be public — like a Stripe publishable key — so this is about clean config hygiene and swappability per environment, not hiding a true secret.) |
| 5 | Contact form had no protection against duplicate/rapid/automated submissions — a user (or bot) could hammer "Send" repeatedly. | A04: Insecure Design (spam/abuse), Availability | **Medium** | Added: (a) a hidden honeypot field bots fill but humans never see, (b) a minimum 1.5s time-to-fill check, (c) a 15s client-side cooldown between submissions, (d) EmailJS SDK's own `blockHeadless` and `limitRate` options as a second, harder-to-bypass layer. |
| 6 | Form fields had no `maxlength`, so arbitrarily large payloads could be typed/pasted into `name`/`email`/`message` and forwarded to the EmailJS API. | A03: Injection (resource exhaustion / template abuse) | **Low** | Added `maxlength` (100 / 254 / 2000) at the HTML level and mirrored limits in JS validation as defense in depth. |
| 7 | Form values were trimmed but not stripped of angle brackets or control characters before being sent to EmailJS or embedded in a `mailto:` body. Low likelihood of exploitation (EmailJS templates own their own escaping, and the mailto path URI-encodes everything), but no reason to skip it. | A03: Injection | **Low** | Added a `sanitize()` step that strips `<`, `>`, and control characters from all three fields before use, on top of the existing `encodeURIComponent()` for the mailto fallback. |
| 8 | On a submission failure, the code path was already generic ("Something went wrong…") — verified this is preserved and that no `catch` block logs or surfaces `err.message`, provider response bodies, or stack traces to the UI. | A09: Security Logging & Error Handling | **Low** (already mostly correct — confirmed, no change needed) | Confirmed `catch` blocks only ever set the fixed, user-facing string. No `console.error(err)` anywhere. |
| 9 | The EmailJS SDK was loaded from a version-floating CDN path (`@emailjs/browser@4/dist/...`), meaning a future `4.x` release could change behavior without warning. | A06: Vulnerable & Outdated Components | **Low** | Pinned to the exact, currently-latest release, `@emailjs/browser@4.4.1`, plus `crossorigin="anonymous"` and `referrerpolicy="no-referrer"` on the loader `<script>` tag. |
| 10 | No `robots.txt`, no cache headers, no protection against directory listing on the hosting platform (relevant if a bucket/static host is misconfigured to allow it). | A05: Security Misconfiguration | **Low** | Added `robots.txt`; `vercel.json` / `_headers` set explicit `Cache-Control` per asset type (long-lived + immutable for hashed/static assets, short-lived for the env-driven `config.js`); Vercel/Netlify serve only the declared publish directory by default, which prevents directory listing. |
| 11 | `<meta name="viewport">` and other head tags were fine, but there was no `Referrer-Policy`, so full URLs (including any query strings) could leak to third parties via the `Referer` header on outbound links/fonts. | A05: Security Misconfiguration / Sensitive Data Exposure | **Low** | Added `Referrer-Policy: strict-origin-when-cross-origin` via both `<meta>` and HTTP header. |
| 12 | A handful of static, author-written `style=""` attributes exist in the markup (e.g. `style="margin-top:30px;"`) for one-off spacing — these required allowing `'unsafe-inline'` in the CSP's `style-src` to avoid a full markup rewrite that would have violated "do not change the design." | A05: Security Misconfiguration | **Low (accepted, documented)** | Left as `style-src 'self' 'unsafe-inline' ...` **only** for styles — `script-src` remains fully locked down with no `unsafe-inline`/`unsafe-eval`. None of these attributes are ever populated from user input, so the residual risk is CSS-only injection with no existing injection point — not exploitable today. See "Remaining Recommendations" if you want this fully closed out later. |

### Explicitly checked and found not applicable
- **CSRF** — no server-side session/cookie-based state exists; the only state-changing action is a client-to-EmailJS API call authenticated by a public key + domain allow-list configured in the EmailJS dashboard, not by ambient browser credentials. Recommend restricting the EmailJS "Allowed origins" to your production domain in their dashboard as the equivalent control.
- **Broken Authentication / IDOR / Broken Access Control** — no login, no user accounts, no per-user resources to authorize. Not applicable to this site.
- **SQL/NoSQL/Command Injection** — no backend, no database, no server-executed queries.
- **Insecure Dependencies** — the project has **zero runtime npm dependencies**. The only third-party code loaded in the browser is Google Fonts (CSS only) and the EmailJS SDK (pinned version, loaded only when configured, from `cdn.jsdelivr.net` which is allow-listed in CSP).

---

## 2. What changed, structurally

```
index.html                 → same markup/structure, head hardened, links updated
assets/css/styles.css      → byte-for-byte the old inline CSS, just externalized
assets/js/main.js          → old inline JS, hardened (no innerHTML, sanitization,
                              anti-spam, generic errors), externalized + deferred
assets/js/config.js        → public runtime config; placeholders in source,
                              overwritten at build time from env vars
scripts/generate-config.js → build step that reads env vars → writes config.js
package.json                → "build" script wires the above into Vercel/Netlify
.env.example                → documents the 4 env vars, no real values
.gitignore                  → keeps .env, node_modules, editor/OS files out of git
_headers / vercel.json      → HTTP-level security headers + caching for Netlify/Vercel
netlify.toml                → build command wiring for Netlify
robots.txt                  → basic crawler policy
```

Visually and functionally, the rendered page is identical to before — verified the CSS file is a byte-for-byte copy of what was previously inline, and every JS behavior (scroll reveal, magnetic buttons, tilt, terminal typing, skill bars, contact form UX) was preserved, only the implementation underneath was hardened.

## 3. Real details wired in
- **GitHub:** `https://github.com/saadchanna-09`
- **Email:** `saadchanna786110@gmail.com` (used for the mailto link, the mailto fallback, and as the `CONTACT_EMAIL` default in config)
- **LinkedIn:** `https://www.linkedin.com/in/saad-gul-channa-2616572a5/`

## 4. Remaining recommendations (not fixed here — require decisions or accounts only you can make)
1. **Create the EmailJS account** and set `EMAILJS_SERVICE_ID` / `EMAILJS_TEMPLATE_ID` / `EMAILJS_PUBLIC_KEY` as environment variables in your Vercel/Netlify project. Until then the form correctly falls back to a pre-filled `mailto:`.
2. **In the EmailJS dashboard**, restrict "Allowed origins" to your production domain — this is EmailJS's equivalent of CSRF protection for the public key.
3. **Upload a real resume PDF** to `assets/Saad_Gul_Channa_Resume.pdf` — the button already auto-detects presence/absence and shows "Resume Coming Soon" until it exists.
4. If you later add a real backend (e.g. a serverless function proxy instead of calling EmailJS directly from the browser), add **server-side rate limiting** (e.g. 5 requests/hour/IP) — the client-side cooldown here raises the bar but a determined attacker can still script around it, since there's no server to enforce a hard limit.
5. **Subresource Integrity (SRI)** for the EmailJS CDN script: jsDelivr supports SRI hashes; add an `integrity="sha384-..."` attribute once you're ready to pin exactly — I didn't hardcode one here since it changes if you bump the version, and getting it wrong silently breaks the contact form.
6. If this is served over plain HTTP anywhere in your pipeline (e.g. an internal preview), be aware `Strict-Transport-Security` only takes effect once you're actually on HTTPS — Vercel/Netlify both provide free HTTPS by default, so this should be automatic in production.
7. Optional, low-priority: migrate the dozen or so static `style=""` attributes into utility CSS classes if you ever want `style-src` to drop `'unsafe-inline'` entirely (see Finding #12) — purely cosmetic to the CSP, not urgent.

## 5. Performance notes (bundled into the same pass)
- Confirmed no `console.log`/`debugger` statements ship to production in any file.
- CSS/JS are now cacheable as immutable, long-lived static assets (`Cache-Control: public, max-age=31536000, immutable`) since they're no longer inline and change independently of `index.html`.
- `config.js` is cached for only 5 minutes since its content is environment-driven and may change between deploys.
- Scripts load with `defer`, so they no longer block HTML parsing (previously the trailing inline `<script>` executed synchronously at the bottom of `<body>` — functionally similar, but `defer` on external files also lets the browser fetch them in parallel with parsing instead of waiting until that point in the document).
- Google Fonts request uses the existing `preconnect` + `display=swap`, which was already correct and untouched.
