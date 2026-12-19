<div align="center">
  <img src="extension/128.png" width="76" alt="">
  <h1>CricPulse</h1>
  <p><strong>Live cricket scores and alerts for the moments you’d tune in for.</strong></p>
  <p>By <a href="https://github.com/MrXMART-Abhyuday">MrXMART-Abhyuday</a></p>
  <p>
    <a href="https://github.com/MrXMART-Abhyuday/CricPulse/releases/tag/v2.1.0"><strong>Download v2.1.0</strong></a> ·
    <a href="#install">Install</a> ·
    <a href="#your-first-alert">Set an alert</a> ·
    <a href="docs/PHONE.md">Android setup</a> ·
    <a href="docs/PRIVACY.md">Privacy</a>
  </p>
</div>

India need 32 off 22. You only want a heads-up if it gets close. Set a **Close chase** alert for 12 or fewer runs needed in the final over, then close the scorecard.

CricPulse follows the match in the background. Check the score from your browser toolbar or Android notification shade. Open a match to see batting and bowling figures, squads and the latest ball-by-ball commentary.

![Sample games in CricPulse, showing the required rate for India’s chase and the score at stumps in a Test](store/01-matches.png)

## Install

Choose your package from the [v2.1.0 release](https://github.com/MrXMART-Abhyuday/CricPulse/releases/tag/v2.1.0). CricPulse runs on your device without a subscription, account or API key.

| Platform | Package | Setup |
| --- | --- | --- |
| Android 10+ | Signed APK | Install the APK, open CricPulse and allow notifications. Tap **Test**. Keep Android System WebView up to date. |
| Chrome 127+ | Chrome ZIP | Extract the ZIP to a permanent folder. Open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked** and select the folder containing `manifest.json`. |
| Firefox 148+ for desktop | Firefox ZIP | Open `about:debugging#/runtime/this-firefox`, select **Load Temporary Add-on** and choose the ZIP. Firefox removes temporary add-ons on restart. |

**Updating Chrome?** Export your settings, replace the files in the existing extension folder and click **Reload**. For Firefox, export before restarting. A persistent Firefox installation requires a Mozilla-signed package.

### Follow a match on Android

Star a fixture or add a team under **Favourites**. The ongoing notification shows the score and the last successful check time, even with the app screen closed. Expand it for additional matches, tap it to open the first match or choose **Pause** to stop monitoring. Your computer can stay off.

To copy your desktop setup, choose **Settings → Export**, transfer `CricPulse-settings.json` privately to your phone and select **Settings → Import**. Import replaces the settings on that device. Later changes stay local. The [realme Narzo 70 5G guide](docs/PHONE.md) covers background activity, notification channels and lock-screen checks.

## Your first alert

1. Open **Rules → T20 → + Alert**. Choose a fixture or leave **Every eligible match** selected.
2. Select **Close chase**. Set **Maximum runs needed** to `12` and **Balls left at most** to `6`.
3. Under **Batting team**, choose **Favourite matches** to follow either side in a pinned match or a game involving a favourite team.
4. Choose **Save alert**. You can switch the rule on or off from the T20 list.

At **10 needed off 5**, both limits are met. At **10 off 8** or **14 off 5**, CricPulse waits.

![T20 rules for run rate, wickets, Bumrah starting an over and Rohit hitting two boundaries](store/02-rules.png)

### Combine conditions

Each format has its own rules. Use **+ AND condition** when every condition in a group must match. Use **+ OR group** for another way to trigger the same alert.

| Format | What to watch | How to set it up |
| --- | --- | --- |
| T20 | Rohit accelerates | Rohit Sharma hits two boundaries in the last six deliveries **AND** India’s run rate is above 8. |
| ODI | Either seamer starts an over | Select **Starts bowling an over** and enter `Jasprit Bumrah, Arshdeep Singh` in the player field. |
| Test | Two batters reach fifty | Add a **Batter reaches 50** condition for each player and join them with **AND**. |

A comma-separated list matches **any** player in it. Choose **Favourite players** to reuse your saved list. Milestones can combine players observed in the same innings. Delivery events such as hitting a six apply to a single ball. Monitoring starts from the current score so old deliveries don’t trigger fresh alerts.

### Control interruptions

- **Speaker** — Click or tap once to mute or restore the previous volume. Double-click or double-tap for the slider.
- **Repeat delay** — Limit repeats for one rule within an innings. Other rules stay active.
- **Quiet hours** — Send alerts to **History** only. History keeps the latest 100 alerts. **Test** bypasses quiet hours.
- **Mute match** — Silence one fixture while you keep following the rest.

## Match coverage

**Upcoming** shows the next seven days in local time. CricPulse covers men’s internationals between full members, India Women, India men’s Under-19s, the IPL and the WPL. Add a domestic side by its scoreboard name under **Favourites → Teams**. Associate internationals are monitored for exceptional performances.

**Record pace** starts after 12 legal balls. At 36/0 after two overs of a full T20, the current scoring rate projects to 360. CricPulse compares the projection with the saved benchmark. Under **Settings → Record pace**, you can change those totals and the assumed length of a Test innings, which defaults to 180 overs. Benchmarks do not update automatically.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| A chime plays without a banner | On desktop, enable **Settings → Delivery → Top-right alert window** and send a test notification. Check system notification permissions and Do Not Disturb. On Android, check the **Match alerts** channel. |
| The score changes but player alerts are missing | **Scores only** means detailed delivery data is unavailable. Player alerts and commentary depend on ball-by-ball coverage. |
| The score looks old | Check **Settings → Feed status**. During play, checks typically run every 15–30 seconds. Feed delays, browser sleep and Android power saving can extend that interval. |
| A fixture is missing | Check the format under **Settings → Coverage**, the team name under **Favourites** and the date under **Upcoming**. Match classification depends on feed labels. |

## Build and test

Use Node.js 22+ and Python 3.10+ from the repository root. The browser build and offline tests need no npm packages.

```sh
node --test tests/*.test.js
python3 tools/build.py
python3 tools/check.py
```

The browser build writes unpacked folders, ZIPs and `SHA256SUMS` to `dist/`. The [build guide](docs/BUILD.md) covers the Android toolchain, signing and verification.

The [shared rules engine](extension/rules.js) evaluates innings using the [match feed](extension/feed.js). The [browser worker](extension/worker.js) and [Android service](android/src/Monitor.java) manage background checks. The [test suite](tests/) covers match breaks, alert combinations, duplicate suppression and mobile monitoring.

## Privacy and data

Favourites, rules, alert history and cached scores stay on your device. CricPulse has no analytics or advertising. It requests fixtures, match details and commentary from ESPN. See the [privacy policy](docs/PRIVACY.md) and [security review](SECURITY.md).

CricPulse is independent of ESPN and the teams it covers. The feeds are unofficial. Keep distribution private until the intended use is authorised or a licensed feed is available. See the [release guide](docs/RELEASE.md).

Player search uses a local index adapted from the [Cricsheet Register](https://cricsheet.org/register/) under ODC-By 1.0. The [data notice](extension/NOTICE.txt) includes full attribution and licence details.
