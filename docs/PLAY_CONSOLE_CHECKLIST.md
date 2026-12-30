# Google Play Console launch checklist (new personal developer account)

Last checked: **3 December 2026**. Google changes these rules often, so re-check the linked
sources before each submission. Items marked **(blocker)** stop the app from being published.

---

## 0. Account setup (one time)

- [ ] **Developer account identity verified** (blocker). Personal accounts must verify legal name,
      address, email and phone number in Play Console.
- [ ] **Android device verified** through the Play Console mobile app (required for new personal
      accounts before you can publish).
- [ ] **Android developer verification / package registration.** From 2026 Google requires every
      app installed on certified Android devices to come from a verified developer with a registered
      package name. Play developers complete this inside Play Console, and apps distributed on Play
      are registered automatically. Enforcement started **30 September 2026** in Brazil, Indonesia,
      Singapore and Thailand and goes global in **2027**. If you also ship the same app outside Play
      (website download, other stores), register that package and signing key in Play Console too.
      Source: <https://developer.android.com/developer-verification/guides>
- [ ] Payments profile set up (only needed for paid apps or in-app purchases).

## 1. Build requirements for the `.aab`

- [ ] **Android App Bundle (`.aab`)**, not APK, for new apps (blocker).
- [ ] **Target API level 36 (Android 16) or higher** for new apps and every update (blocker).
      In force since **31 August 2026**; the extension window closed **1 November 2026**.
      Wear OS and Automotive: API 35+. Android TV and XR: API 34+.
      Source: <https://developer.android.com/google/play/requirements/target-sdk>
- [ ] **Play App Signing** enrolled (mandatory for new apps). Keep your **upload key** keystore and
      passwords backed up somewhere safe; losing it means a key-reset request to Google.
- [ ] **`versionCode` increases** on every upload, including test tracks.
- [ ] **Unique `applicationId`** (package name). It can never be changed after the first upload.
- [ ] **16 KB memory page size support** if the app contains native code (`.so` libraries,
      e.g. React Native, Flutter, Unity, game engines). Rebuild with an up-to-date NDK/AGP.
- [ ] For a PWA wrapped as a TWA (Bubblewrap / PWABuilder): host
      `/.well-known/assetlinks.json` on the website with the **Play App Signing** SHA-256
      fingerprint (from Play Console > Setup > App signing), or the app will show a browser
      address bar.

Quick check of a built bundle:

```bash
# targetSdk, versionCode, package
bundletool dump manifest --bundle=app-release.aab | grep -E 'package=|versionCode|targetSdkVersion'
```

## 2. Testing tracks and the 12-tester rule

Applies to **personal accounts created after 13 November 2023**.
Source: <https://support.google.com/googleplay/android-developer/answer/14151465>

| Track | Who can install | Review | Use it for |
|---|---|---|---|
| Internal testing | Up to 100 testers you list by email | Usually minutes, no full review | Smoke-testing every build |
| Closed testing | Email lists or Google Groups you control | Full review | **Required 12-tester / 14-day test** |
| Open testing | Anyone with the link / Play listing | Full review | Only unlocked after production access |
| Production | Everyone | Full review | Only unlocked after production access |

- [ ] Upload the `.aab` to **Internal testing** first and install it from the opt-in link on a
      real device.
- [ ] Create a **Closed testing** track and add testers (a Google Group is easiest).
- [ ] **At least 12 testers opted in continuously for at least 14 days** (blocker). Anyone who
      opts out and back in restarts their own 14 days. Recruit 15 to 20 to leave a margin.
- [ ] Testers actually **use the app** during the 14 days. Google checks engagement, not only
      sign-ups. Push at least one update during the test and collect feedback.
- [ ] Keep notes as you go. The **Apply for production** form asks about:
  - your closed test: how you recruited testers, how engaged they were, the feedback you got
    and how you collected it;
  - your app: target audience, what value it offers, expected installs in year one;
  - production readiness: what you changed because of testing and how you decided it is ready.
- [ ] Submit **Apply for production** (Dashboard). Review is usually **7 days or less**.
      Google can ask you to keep testing if engagement was too low.

## 3. "Set up your app" tasks (Dashboard > App content)

Every item below must be complete before any track except internal testing can go out.

- [ ] **Privacy policy URL** (blocker). Public, active, not a PDF, not geo-blocked, names the
      developer and a contact, and matches what the Data safety form says.
      Template: [`../privacy-policy.html`](../privacy-policy.html). Publish it with GitHub Pages
      and paste the URL into Play Console and the in-app settings/about screen.
- [ ] **App access.** If any part of the app is behind a login, give reviewers working test
      credentials and instructions (and no 2FA they can't complete).
- [ ] **Ads declaration.** Say whether the app contains ads, including ads from SDKs.
- [ ] **Content rating** (IARC questionnaire). Unrated apps are not allowed on Play.
- [ ] **Target audience and content.** Pick age groups. Choosing under-13 triggers the
      Families policy (stricter ads and data rules).
- [ ] **Data safety form** (blocker). Declare every data type collected or shared, by you **and
      by every SDK** (analytics, crash reporting, ads, Firebase, AI APIs), whether it's encrypted
      in transit, and whether users can request deletion. Since mid-2026 the User Data policy also
      covers data sent to **third-party AI services**.
- [ ] **Account deletion.** If users can create an account, provide both an in-app deletion
      path and a **web link** where they can request deletion without reinstalling.
- [ ] **Government apps / Financial features / Health apps / News apps** declarations: answer
      each one (usually "No" for a general app).
- [ ] **Sensitive permissions declarations** if you use SMS, call log, all-files access,
      background location, exact alarms, foreground service types, accessibility, etc.
      Note: `READ_CALL_LOG` is no longer allowed for phone-call account verification.
- [ ] **Location disclosure**: if you use location, show a prominent in-app disclosure before
      the permission prompt.

## 4. Store listing (Grow > Store presence > Main store listing)

- [ ] **App name**: up to 30 characters, no emoji or ranking claims ("#1", "best").
- [ ] **Short description**: up to 80 characters.
- [ ] **Full description**: up to 4,000 characters, no keyword stuffing or fake testimonials.
- [ ] **App icon**: 512 x 512 px, 32-bit PNG, up to 1 MB.
- [ ] **Feature graphic**: 1024 x 500 px, JPG or 24-bit PNG (no transparency).
- [ ] **Phone screenshots**: 2 to 8, JPG or 24-bit PNG, each side 320 to 3,840 px, longest side
      no more than 2x the shortest. Use at least 4 at 1080 px or larger to be eligible for
      featuring.
- [ ] Tablet (7" and 10") screenshots if you support tablets; Chromebook / Wear / TV if relevant.
- [ ] **App category** and **contact email** (shown publicly). Website optional.
- [ ] Optional: YouTube promo video URL.

## 5. Release flow

1. Build signed `.aab` (target API 36+, new `versionCode`).
2. Internal testing: upload, install, sanity check.
3. Promote the same release to Closed testing (Testing > Closed > Promote release) and start
   the 14-day clock with 12+ testers.
4. Finish every App content item above while the test runs.
5. Day 15+: Apply for production, answer the questionnaire.
6. After approval: promote to Open testing and/or Production, ideally as a **staged rollout**
   (e.g. 10% then 50% then 100%).
7. Every later update: new `versionCode`, keep target API current (expect API 37 next August).

## Sources

- Target API level requirements: <https://developer.android.com/google/play/requirements/target-sdk>
- App testing requirements for new personal accounts: <https://support.google.com/googleplay/android-developer/answer/14151465>
- Android developer verification: <https://developer.android.com/developer-verification/guides>
- Target API FAQ (Play Console Help): <https://support.google.com/googleplay/android-developer/answer/11926878>
