# Turning on push notifications (Android)

The app and the server already send notifications. Android phones only receive them once Firebase is connected. This takes about 15 minutes, it's free, and it only needs doing once.

You'll get two files from Firebase:

| File | What it is | Where it goes |
|---|---|---|
| `google-services.json` | Public app identifiers | This folder (`Cravings/`). Safe to commit. |
| Service account key (`…-firebase-adminsdk-….json`) | **Secret** | Uploaded to Expo, then deleted from your computer. Never commit it. |

## 1. Create the Firebase project and get `google-services.json`

1. Go to **https://console.firebase.google.com** and click **Create a project**. Name it `Cravings`. You can turn Google Analytics off.
2. On the project page, click the **Android** icon ("Add app"):
   - **Android package name:** `in.itspravat.cravings` (it must be exactly this)
   - **App nickname:** Cravings
   - Leave the SHA-1 field empty.
3. Click **Register app**, then **Download google-services.json**.
4. Put the file in this folder, next to `app.json`:
   ```
   Cravings/google-services.json
   ```
5. Skip the remaining Firebase steps ("Add Firebase SDK"). Expo handles that part.

You don't need to change `app.json`: `app.config.js` picks up the file automatically.

## 2. Give Expo permission to send through Firebase

1. In Firebase, click the gear icon, then **Project settings**, then the **Service accounts** tab.
2. Click **Generate new private key**, then **Generate key**. A `.json` file downloads.
3. Upload it to Expo:
   ```bash
   cd ~/Projects/Github_repos/Cravings
   npx eas-cli@latest credentials
   ```
   Choose, in order:
   1. `Android`
   2. `production` (the key applies to every build of the app)
   3. `Google Service Account`
   4. `Manage your Google Service Account Key for Push Notifications (FCM V1)`
   5. `Set up a Google Service Account Key for Push Notifications (FCM V1)`
   6. `Upload a new service account key`, then pick the downloaded file.

   Instead of the CLI, you can upload it on the website: **expo.dev → your project → Credentials → Android → FCM V1 service account key → Add a service account key**.
4. Delete the downloaded key file from your computer. Expo keeps its own copy.

## 3. Build and install

```bash
git add google-services.json && git commit -m "Add Firebase config for push notifications"
npx eas-cli@latest build --platform android --profile preview
```

Install the new APK over the old one. You stay logged in.

## 4. Check it works

1. Open the app and allow notifications when it asks.
2. Go to **Profile → Notifications**. It should say notifications are on.
3. Ask a friend in one of your groups to create a plan or send a chat message. Your phone should get the notification, even with the app closed.

To test on your own:
1. Go to **https://expo.dev/notifications**.
2. Paste your device's push token. It starts with `ExponentPushToken[`, and you'll find it in the `push_tokens` table in Neon.
3. Send a message.

## If it doesn't work

| Symptom | Fix |
|---|---|
| Settings says notifications are "unavailable" | The build was made before `google-services.json` was added. Rebuild (step 3). |
| Settings says "denied" | Android settings → Apps → Cravings → Notifications → allow. |
| Token registers but nothing arrives | The FCM V1 key isn't uploaded to Expo, or it was uploaded for a different package name (step 2). |
| `PERMISSION_DENIED` / 403 in the build logs | The API key in `google-services.json` has restrictions in Google Cloud. Remove them, or allow "Firebase Installations API" and "FCM Registration API". |
