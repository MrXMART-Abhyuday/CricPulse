# CricPulse

Personal cricket alerts for Android, Chrome and Firefox. Follow favourite teams, check live and upcoming matches, and build player or match rules. The Android app keeps an updating scoreboard in the notification shade, even when the main screen is closed.

[Download the private builds](https://github.com/MrXMART-Abhyuday/CricPulse/releases/tag/v2.1.0) · [Phone setup](docs/PHONE.md) · [Privacy](docs/PRIVACY.md) · [Security review](SECURITY.md) · [Release guide](docs/RELEASE.md)

![CricPulse popup showing example scores](store/01-matches.png)

## Start here

- **Android** — Install the signed APK directly on a phone running Android 10 or later with an up-to-date Android System WebView. Open CricPulse, allow notifications, then tap Test. The [Narzo setup guide](docs/PHONE.md) covers battery settings and importing your desktop preferences.
- **Chrome 127+** — Extract the Chrome ZIP to a permanent folder. Open `chrome://extensions`, enable Developer mode, choose Load unpacked and select the folder containing manifest.json. To upgrade, export settings, replace files in the existing folder and click Reload. This helps retain existing local preferences.
- **Firefox 148+ for desktop** — Open `about:debugging#/runtime/this-firefox`, choose Load Temporary Add-on and select the Firefox ZIP or the extracted manifest.json. Pin it from the Extensions menu and tap Test. Temporary installations end when Firefox restarts. Export your settings before restarting. A persistent installation requires a Mozilla-signed package.

No personal API key, account or subscription is needed for local use. The ZIPs are for desktop browsers. The APK works independently of a computer.

## Choose what deserves an alert

1. Add the teams you follow under Favourites. A star pins a particular match. The speaker on a match mutes that fixture.
2. Open Rules, choose Test, ODI or T20 and select + Alert. Or use + Alert inside a scorecard to target just that match.
3. Choose two boundaries in six deliveries for Rohit Sharma and add an AND condition for run rate above seven. Add an OR group for Jasprit Bumrah starting an over. Player fields accept several names separated by commas.
4. Use Repeat delay to limit repeats for one rule within an innings. The top speaker mutes with one click or tap. Double-click or double-tap for a volume slider.
5. Check History for the last 100 matching alerts. Quiet hours suppress rule notifications. Test bypasses quiet hours.

A player favourite is a reusable selection in rules. To follow a specific player, choose that player or Favourite players in a condition. Event conditions refer to a single delivery. Multiple milestone conditions can use players observed in the current innings. The first reading sets a baseline to avoid replaying past events.

## Coverage and limits

Men's internationals between full members, India women's internationals, India men's U19, IPL, WPL and favourite domestic sides are supported across Test, ODI and T20 categories. Associate internationals use exceptional monitoring only. Classification depends on feed labels. Scores, commentary and squads appear when provided. Player alerts require ball-by-ball coverage.

Record pace uses runs per legal ball after 12 legal balls and a fixed innings length. For Tests the starting assumption is 180 overs, adjustable in Settings. Benchmarks are editable estimates. They are not verified current world records. The feed can be delayed, unavailable, revised or incomplete. A saved score carries a time. There is no guaranteed 30-second delivery.

## Project layout

- `extension/` contains the Chrome source, shared UI, match data parser and rule engine.
- `android/` contains the native service, local screen, notification controller and phone adaptations.
- `tools/` builds each platform from shared source. No runtime npm dependencies or remotely hosted code.
- `tests/` contains the offline regression tests. `store/` holds listing images made with sample match data.
- [Build instructions and handoff](docs/BUILD.md) cover verification, Android signing and future updates.

This is an independent personal build. ESPN feeds are unofficial. Keep distribution private until permission for the intended use is confirmed or a licensed feed is substituted. The player index adapts the Cricsheet Register by Stephen Rushe under ODC-By 1.0. See [attribution](extension/NOTICE.txt).
