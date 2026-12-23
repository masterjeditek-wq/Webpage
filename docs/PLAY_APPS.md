# JEDI apps on Google Play

Sixteen Claude artifacts, each turned into its own installable web app (PWA) and wrapped as a
Trusted Web Activity for Google Play.

| App | Folder | Package id |
| --- | --- | --- |
| Medivac Portal Hub | `apps/medivac-portal-hub` | `com.jeditek.medivachub` |
| Stand with Donny Paterson | `apps/stand-with-donny` | `com.jeditek.standwithdonny` |
| JEDI MainFrame | `apps/jedi-mainframe` | `com.jeditek.mainframe` |
| TradesMate Jobsite | `apps/tradesmate` | `com.jeditek.tradesmate` |
| Jedi Battle Board | `apps/jedi-battle-board` | `com.jeditek.battleboard` |
| Orazi Theory Interactive | `apps/orazi-theory` | `com.jeditek.orazitheory` |
| App Hitcher Landing Bay | `apps/app-hitcher-landing-bay` | `com.jeditek.apphitcherbay` |
| JediTek App Hitcher | `apps/jeditek-app-hitcher` | `com.jeditek.apphitcher` |
| Culture Club Enterprise | `apps/culture-club-enterprise` | `com.jeditek.cultureclubenterprise` |
| Culture Club | `apps/culture-club-app` | `com.jeditek.cultureclub` |
| Orazi Engine (v11) | `apps/orazi-engine` | `com.jeditek.oraziengine` |
| Orazi Saga Michael | `apps/orazi-saga-michael` | `com.jeditek.orazisaga` |
| JEDI Fleet | `apps/jedi-fleet` | `com.jeditek.fleet` |
| JEDI Fleet Companion | `apps/jedi-fleet-companion` | `com.jeditek.fleetcompanion` |
| JediTek Project Management | `apps/jeditek-project-management` | `com.jeditek.projectmanagement` |
| Goldfields NeuroSwim Explorer | `apps/goldfields-neuroswim` | `com.jeditek.neuroswim` |

A package id can never change after the first upload, so check these before building.

## How it fits together

- `apps/<slug>/index.html` is the artifact as exported from claude.ai, with a manifest link,
  icons and `../pwa.js` injected (between `jedi-pwa` markers).
- `apps/<slug>/sw.js` caches the page, fonts and libraries so the app opens offline, and fetches
  a fresh copy whenever the device is online. `pwa.js` asks the browser to keep local storage
  (so saved work isn't cleared) and shows an "Update available" button when a new version is deployed.
- `apps/.well-known/assetlinks.json` proves to Android that each app owns the site, so it opens
  full screen with no address bar. It is generated from `play/fingerprints.json`.
- `play/twa/<slug>.json` is the Bubblewrap config for each app.
- `play/build_pwas.py` regenerates all of the above. Run it after re-exporting an artifact or
  adding fingerprints: `python3 play/build_pwas.py . play/apps.json apps.jeditek.net`

## Storage: what works in the app

Every app keeps its data on the device (localStorage / IndexedDB), so it works offline.
Features that use claude.ai's shared services (`window.claude.use('db' | 'user' | 'room' | 'sample' | 'dictation')`)
fall back to on-device mode outside claude.ai. That means:

- Stand with Donny: signatures need online storage, so signing is switched off in the app until a backend is added.
- Jedi Battle Board: live lounge and live matches are off; offline battles, the bar and library work.
- JediTek Project Management: records are saved on the device only.
- The "Michael" AI guide and voice dictation are off outside claude.ai.

Online storage: `apps/jedi-cloud.js` gives these pages the same `claude.use('db')` and
`claude.use('user')` they use on claude.ai, backed by Firebase (Firestore + Auth). It is
loaded by the apps flagged `"cloud": true` in `play/apps.json` (Stand with Donny, Jedi Battle Board,
JediTek Project Management) and stays off until `apps/cloud-config.js` has a Firebase config.

To switch it on:
1. Create a Firebase project, add a Web app, and copy its config into `apps/cloud-config.js`.
2. Authentication > Sign-in method: enable **Anonymous** and **Google**. Add `apps.jeditek.net`
   under Authorized domains.
3. Firestore Database > Create database (production mode), then paste `play/firebase/firestore.rules`
   into Rules and publish.
4. Merge; the Pages workflow redeploys.

Visitors get an anonymous account automatically. Stand with Donny asks for Google sign-in before
signing, so one person can't sign twice. Project Management records are readable and writable only by
master@jeditek.net. Each app's data sits under `apps/<slug>/` in Firestore.

## Release steps

1. **Hosting**: Settings > Pages > Source: GitHub Actions. Set the custom domain
   (default `apps.jeditek.net`) and add a DNS `CNAME` record `apps` → `masterjeditek-wq.github.io`.
   Turn on "Enforce HTTPS". The `Deploy JEDI apps site` workflow publishes `apps/`.
2. **Upload key**: one upload key for all 16 apps, kept in `C:\Users\smpoi\.jedi-play` with a backup.
   Put it in this repo's secrets: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`,
   `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
3. **Build**: run `Build JEDI app bundles` (apps: `all`, version code `1`). Each app's .aab is a
   separate download on the run page.
4. **Play Console**: create each app, fill App content, upload its .aab to Internal testing,
   accept Play App Signing.
5. **Verify**: copy each app's *app signing* SHA-256 (Setup > App integrity) into
   `play/fingerprints.json` as `{"com.jeditek.x": ["AB:CD:..."]}`, re-run `build_pwas.py`, merge.
6. **Testers**: add "JEDiTek.net Family" and "MediVac Core Testers" lists.
7. **Production**: personal accounts need a closed test with 12+ testers for 14 days per app.

## Privacy policy

`apps/privacy/` is shared by all the apps. Contact email is master@jeditek.net. Check
each app's Data safety answers match it (apps that link to sign-in pages on other sites may need more).
