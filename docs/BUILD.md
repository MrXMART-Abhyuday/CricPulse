# Development handoff

Version 2.1.0 shares the same score parser, rule definitions, condition evaluation and preferences across three packages. Changes to these belong in extension/. Avoid editing generated copies in dist/ or build/. The Android builder reuses the shared popup and worker and replaces browser-specific startup, delivery, storage and file controls. If a source template changes, check the generated mobile modules as well.

## Rebuild on Linux

Install Python 3.10+, Node.js 22+ and Git. No npm installation is required for runtime code or the included tests. From the repository root run

```sh
node --test tests/*.test.js
python3 tools/build.py
python3 tools/check.py
```

The tests use simulated feed and platform APIs. Tests generate the phone web assets, so run them before compiling Android. Browser archives contain a root manifest. Chrome and Firefox use separate background implementations. Check the Firefox build with Mozilla's web-ext, tested with 10.10.0.

```sh
web-ext lint --source-dir dist/firefox --warnings-as-errors
```

The optional workflow template is in tools/github-check.yml. A repository owner with workflow permission can copy it to .github/workflows/check.yml. It has read-only repository access and never publishes to a store.

## Android

Use a Linux JDK 21 toolchain, Android SDK Platform 35 and Build-Tools 35.0.0. Put javac and keytool on PATH and set ANDROID_HOME to your SDK. CP_BUILD_TOOLS and CP_ANDROID_JAR override the default SDK paths. The app targets API 35, supports Android 10+ and requires a modern WebView. No architecture-specific native libraries are bundled.

```sh
python3 tools/android.py
```

For a local development build this creates a test key in build/local-test.p12 with a standard development password. Never use that key for public distribution. For a private release set CP_KEYSTORE to a protected PKCS12 path outside the checkout, with alias cricpulse, and provide CP_PASSWORD through a secure prompt or secret store. The build creates the key if absent. Use the same protected key for future in-place upgrades. The personal build's key and password are excluded from Git and download packages. If the original key becomes unavailable, export settings, uninstall and reinstall with your new key.

The build compiles Android resources, Java classes and DEX, packages local assets and the generated chime, aligns the APK and verifies its signature. Android uses a persistent foreground service and an ongoing score notification. The app requests an enabled service on opening and attempts to resume after boot and unlock. It has no cloud push backend. Check the phone under actual battery restrictions before relying on it.

## Verification at handoff

- 38 automated tests passed, including offline tests of the generated phone monitor tracking a favourite team, wicket alerts, replay suppression, mute and pause.
- Both desktop ZIPs passed archive, manifest and syntax checks. Firefox lint had zero warnings and errors. A temporary Firefox 153 test confirmed background alarm registration. An instrumented copy reported successful notification registration, window creation and packaged sound playback.
- Chromium and Firefox popup tests used simulated browser APIs. The live ESPN feed check returned 49 fixtures before filtering and two innings with 18 commentary entries for Australia versus New Zealand. Feed results vary over time.
- Packaged Android web assets were exercised at 360 and 393 CSS pixels in Chromium with simulated native methods and captured feed data. Verified match pinning, scorecard and commentary, favourites, import/export, AND/OR editor, volume gestures, test alert, pause/resume and scoreboard computation after closing the UI. Android SDK signature and alignment checks passed. This is not a physical Android run.
- Neither store has reviewed this build. The next checks are physical lock-screen delivery on the Narzo, rights for the live feed, a public privacy URL and developer submission. See RELEASE.md.
