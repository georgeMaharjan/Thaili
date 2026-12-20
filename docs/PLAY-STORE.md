# Publishing on Google Play

What Thaili needs to ship on Google Play, what the code already does, and what only the developer can do in Play
Console. Checked against Play policy on 11 December 2026; re-check the linked pages before submitting, they change.

## Build

The Play build is the same app and package (`com.george.thaili`) as the GitHub APK, with one difference: Play
forbids apps that update themselves outside Play, so `-PplayStore` drops `REQUEST_INSTALL_PACKAGES`, never asks
GitHub for a newer APK, and turns Settings → App update into a link to the Play listing.

```bash
npm run sync
cd android && ./gradlew bundleRelease -PplayStore
# → android/app/build/play-store/outputs/bundle/release/app-release.aab
```

CI builds `-PplayStore` on every push and fails if the merged manifest still requests `REQUEST_INSTALL_PACKAGES`.

Ship the same `versionCode`/`versionName` to GitHub and Play from the same commit. Both channels share one
versionCode sequence, so a phone can move from the GitHub APK to Play (or back) without a downgrade.

## Already in place

| Requirement | Status |
| --- | --- |
| Target API level (Play requires API 36 for new apps and updates from 31 Aug 2026) | `targetSdkVersion 36` |
| Android App Bundle | `bundleRelease -PplayStore` |
| No self-update outside Play | Play build: permission removed, native installer refuses, no GitHub check |
| Cleartext traffic | Off (API 28+ default; only HTTPS hosts are contacted) |
| Android backup of financial data | `allowBackup=false`, cloud backup and device transfer excluded |
| Exported components | Only the launcher activity and the SMS receiver (guarded by `BROADCAST_SMS`) |
| Firebase / ads / analytics SDKs | None (the unused `google-services.json` was removed) |
| Account deletion requirement | Not applicable: no accounts are created off the phone. In-app reset is under Settings |
| Privacy policy in the app | Settings and the permission screen, English and Nepali |

## Developer's own steps in Play Console

1. **Developer account.** A new personal account must run a **closed test with at least 12 testers opted in for
   14 days in a row** before it can apply for production. Plan for this; it is the longest step.
2. **App signing — decide before the first upload.** Existing users have the GitHub APK signed with your
   keystore. Under *Play App Signing*, choose **"Use existing app signing key"** and upload that key with Google's
   PEPK tool, then create a new *upload key* for Play uploads. If you let Google generate a new signing key, the
   Play app and the GitHub APK will have different signatures and nobody can move between them without
   uninstalling, which deletes their data. This choice can't be undone. Back up the keystore and its passwords
   somewhere other than this laptop.
3. **SMS permissions declaration.** `READ_SMS` and `RECEIVE_SMS` are restricted. Fill in the *Permissions
   Declaration Form* under the **"SMS-based money management"** exception ("apps that track and manage budget").
   Have ready:
   - a short video (screen recording) of onboarding: the disclosure, choosing banks, the Android SMS prompt, and a
     bank SMS becoming a transaction;
   - the core-feature explanation: SMS reading is the app's core function; only sender names are listed until the
     user selects banks, bodies are read only from selected senders, OTPs and non-money messages are dropped on the
     phone, nothing is uploaded;
   - Google says budgeting apps "may not exfiltrate or share non-financial or personal SMS history". Thaili
     doesn't; say so explicitly.
   Expect review to take days and possibly a rejection round. If rejected, the fallback is a Play build without the
   SMS permissions (notification capture and manual entry still work).
4. **Notification listener and installed-app discovery.** No form, but reviewers check for a *prominent
   disclosure* shown in the app before the user is sent to Android's notification-access page and before app
   discovery runs. Confirm the onboarding text covers what is read, why, and that it stays on the phone.
5. **Data safety form.** Thaili collects nothing off the phone (on-device processing isn't "collection"), so the
   honest answer is *No data collected* and *No data shared*; deletion is available in the app (Settings → Delete or
   reset all data). One caveat: after an update the app fetches release notes from the public
   GitHub API, which exposes the IP address to GitHub. Mention it in the privacy policy (already there).
6. **Privacy policy URL.** Use the website's `/privacy` page. Before submitting, update it so it describes the Play
   build plainly (no self-update; release notes from GitHub) rather than the v1.3/v1.4 history, and add a contact
   email; Play also requires a developer email on the listing.
7. **Financial features declaration.** Every app must complete it. Thaili: personal finance / budgeting only; no
   loans, payments, banking, crypto or trading.
8. **Content rating, target audience (18+ or 13+; not children), ads (none), app access** (no login needed;
   reviewers can use "Skip" on SMS access and add a manual account).
9. **Store listing.** App name, 80-character short description, full description, 512×512 icon, 1024×500 feature
   graphic, at least 2 phone screenshots, category *Finance*, contact email.

## Recommended later (not blockers)

- **R8 / minify.** `minifyEnabled false` keeps the build simple; turning on R8 shrinks the bundle but needs keep
  rules for Capacitor plugins and a full device test.
- **Screenshots of money screens.** The app already covers its screen in the recent-apps switcher. Setting
  `FLAG_SECURE` would also block screenshots and screen recording; that is a product decision.
- **Encrypted backups.** Export files are readable JSON by design (documented). A passphrase option would protect
  files saved to cloud drives.
- **Sideloaded APK in 2027.** Google is rolling out *Android developer verification* for apps installed outside
  Play (Indonesia, Singapore and Thailand from 30 Sept 2026, globally in 2027). Registering as a verified developer
  and registering the package name will be needed to keep the GitHub APK installable on certified phones.

## Sources

- [SMS and Call Log permissions and exceptions](https://support.google.com/googleplay/android-developer/answer/10208820)
- [REQUEST_INSTALL_PACKAGES policy](https://support.google.com/googleplay/android-developer/answer/12085295)
- [Target API level requirements](https://developer.android.com/google/play/requirements/target-sdk)
- [Testing requirements for new personal accounts](https://support.google.com/googleplay/android-developer/answer/14151465)
- [Android developer verification](https://support.google.com/android-developer-console/answer/16561738)
