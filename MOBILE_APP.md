# Wrapping Golden Key Privé for the Apple App Store and Google Play

This project is a web app. A native shell has to be built around it outside this
editor. This file is the handover note for whoever does that build.

## What is already prepared here

| Item | Where | State |
| --- | --- | --- |
| App id, name, web output folder | `capacitor.config.json` | Written. Confirm `webDir` against the real build output. |
| Home-screen install metadata | `public/manifest.webmanifest` | Portrait, full-screen, navy theme, 192/512 icons. |
| Icons | `public/icon-192.png`, `public/icon-512.png`, `public/apple-touch-icon.png` | Ready for store icon and splash use. |
| Notch and home-bar spacing | `src/components/gk/AppShell.tsx`, `src/routes/__root.tsx` | `viewport-fit=cover` plus `env(safe-area-inset-*)` padding on the header and the bottom menu. |
| Privacy policy page | `src/routes/privacy.tsx` | Public, no sign-in needed. Both stores require its URL. |

## Before the wrapper can be built

1. **Publish the app** and note its address. The shell loads that address, so it has
   to stay live.
2. **Developer accounts:** Google Play $25 one time, Apple Developer Program $99/year.
3. **A Mac with Xcode** for the iPhone package, and Android Studio for the Android one.

## Build steps

```bash
# from the project root
npm install @capacitor/core @capacitor/cli
npx cap add ios
npx cap add android
```

Then point the shell at the published app by adding to `capacitor.config.json`:

```json
"server": {
  "url": "https://<the published address>"
}
```

Without `server.url` the shell packages a snapshot of the build instead, and every
change would need a new store release. With it, the shell stays thin and the web app
keeps updating on its own.

Open the generated projects and upload:

```bash
npx cap open ios      # Xcode -> Product > Archive -> App Store Connect
npx cap open android  # Android Studio -> Build > Generate signed App Bundle
```

## Things that will block review if left alone

- **Social sign-in inside a WebView.** Google's OAuth usually refuses an embedded
  WebView. Either keep email and password only inside the shell, or move social
  sign-in to the system browser with `@capacitor/browser`.
- **Apple requires "Continue with Apple"** whenever any other social sign-in is
  offered. That needs an Apple Services ID and a Supabase provider config.
- **Apple rejects a bare website copy** (Guideline 4.2). The realistic additions are
  push notifications (`@capacitor/push-notifications` plus Firebase Cloud Messaging),
  offline itinerary access, or biometric unlock.
- **Privacy nutrition labels / data-safety form** on both stores: name, email, travel
  details, uploaded documents. Payments are external links, so no card data is stored.
- **A support URL and a privacy URL** are both required fields. The privacy page is
  already in the app at `/privacy`.

## Store assets still to make

- Phone screenshots: iPhone 6.7" and 6.5", and at least one Android phone size.
- A 1024×1024 store icon with no transparency.
- A short listing description for each store (see the listing text in Files).
