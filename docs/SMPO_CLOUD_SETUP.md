# SMPO Cloud setup (Firebase, free Spark plan)

SMPO Cloud gives the JEDI apps online sign-in and storage. It runs on Firebase's free
**Spark** plan: Firestore (storage), Authentication (anonymous + Google) and Hosting, with
`smpo.jeditek.net` as its address. No server, no billing account.

Steps marked **[owner]** need Stephen himself (terms, sign-in approvals, captchas).
Everything else can be done in his signed-in Chrome or with Desktop Commander.

## 1. Create the project
1. Open https://console.firebase.google.com and click **Create a project**.
2. Signed in as **stephenorazi@gmail.com** (the owner account, already in Chrome). master@jeditek.net is only the public contact. Name: `smpo-cloud`. Firebase may add a suffix to the project ID (e.g. `smpo-cloud-1a2b3`). **Note the project ID**.
3. **[owner]** Accept the Firebase terms if asked.
4. Turn **Google Analytics off**, then **Create project**.
5. Leave the plan on **Spark (free)**. Do not upgrade or add billing.

## 2. Register the web app and copy its config
1. Project overview > **</>** (Web). Nickname `JEDI apps`. Leave "Also set up Firebase Hosting" unticked. **Register app**.
2. Copy the `firebaseConfig` object (apiKey, authDomain, projectId, appId, …). These values are public by design; they are not secrets.

## 3. Turn on sign-in
1. Build > **Authentication** > Get started > **Sign-in method**.
2. **Anonymous**: Enable > Save.
3. **Google**: Enable, support email `stephenorazi@gmail.com` (Google only offers the owner's own addresses here), Save. Then in Google Cloud > Google Auth Platform > Branding, set app name "SMPO Cloud", home page https://smpo.jeditek.net, privacy policy https://apps.jeditek.net/privacy/, and **Developer contact email `master@jeditek.net`** (the public face).
4. Authentication > **Settings** > **Authorized domains** > Add `apps.jeditek.net` and `smpo.jeditek.net`.

## 4. Create the database
1. Build > **Firestore Database** > Create database.
2. Location: **australia-southeast1 (Sydney)**. This cannot be changed later.
3. Start in **production mode** > Create.

## 5. Publish the rules and the smpo.jeditek.net page (Desktop Commander, PowerShell)
```powershell
cd C:\Users\smpoi
if (Test-Path Webpage) { git -C Webpage pull } else { git clone https://github.com/masterjeditek-wq/Webpage.git }
git -C Webpage checkout claude/jedi-cloud-1798023677
npm install -g firebase-tools
firebase login            # [owner] approve in the browser window that opens
cd Webpage\firebase
firebase use --add        # pick the project ID from step 1, alias: default
firebase deploy --only firestore:rules,hosting
```
Expected output ends with `Deploy complete!` and a Hosting URL like `https://<project-id>.web.app`.

(No CLI? Firestore > **Rules** tab: paste `firebase/firestore.rules`, **Publish**. Hosting then needs the CLI.)

## 6. Connect smpo.jeditek.net
1. Build > **Hosting** > **Add custom domain** > `smpo.jeditek.net` > Continue. Leave "redirect" unticked.
2. Firebase shows DNS records: a **TXT** record (ownership) and one or two **A** records (or a CNAME).
3. At HostPapa: My cPanel > **Zone Editor** > `jeditek.net` > Manage. **[owner]** if HostPapa asks for a captcha or 2-step code.
   - Add each record Firebase shows, with **Name** `smpo.jeditek.net` (or `smpo`), the exact type and value, TTL 3600.
   - Remove any existing A/AAAA/CNAME record for `smpo` first, if there is one.
4. Back in Firebase, click **Verify**. Status goes from "Needs setup" to "Pending" to "Connected" (the HTTPS certificate can take up to 24 hours).

## 7. Let Google sign-in use smpo.jeditek.net
1. https://console.cloud.google.com > select the same project > APIs & Services > **Credentials**.
2. Open **Web client (auto created by Google Service)** > Authorized redirect URIs > add `https://smpo.jeditek.net/__/auth/handler` > Save.
3. Until step 6 says Connected, keep `authDomain` as `<project-id>.firebaseapp.com` in the config below.

## 8. Switch the apps on
Put the config from step 2 into `apps/cloud-config.js`:
```js
window.JEDI_CLOUD_CONFIG = {
  firebase: { apiKey: "…", authDomain: "smpo.jeditek.net", projectId: "…", appId: "…" },
  googleSignInApps: ["stand-with-donny"]
};
```
Commit it to the PR 6 branch (or send the config to Claude), merge PR 6, and the Pages workflow redeploys
apps.jeditek.net. Stand with Donny, Jedi Battle Board and JediTek Project Management then save online.

## Check it works
- Open https://apps.jeditek.net/stand-with-donny/, tap **Sign in with Google**, add a signature, reload: the count stays.
- Firebase console > Firestore > Data shows `apps/stand-with-donny/signatures/<uid>`.
- `https://smpo.jeditek.net` shows the SMPO Cloud page with a padlock.

## Free-plan limits (Spark)
50,000 reads, 20,000 writes and 20,000 deletes a day; 1 GiB stored; Hosting 10 GB storage and 360 MB/day transfer.
When a limit is reached, online features pause until the next day; the apps keep working on the device.
