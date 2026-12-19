# Android setup for realme Narzo 70 5G

You do not need an RMX number, a USB cable, a computer running in the background or a browser extension on the phone.

1. On the phone, download the Android APK from the [v2.1.0 release](https://github.com/MrXMART-Abhyuday/CricPulse/releases/tag/v2.1.0). Tap the downloaded file. If Android asks, allow installation from that specific browser or file manager. Turn that permission back off after installing. Keep Play Protect enabled.
2. Open CricPulse and allow notifications. In Settings → Phone alerts, open Android notification settings. Enable **Live scoreboard** and **Match alerts**. Enable banner or pop-up alerts for Match alerts if realme UI offers the option. The system decides whether a heads-up or lock-screen alert appears.
3. Go to Settings → Battery → App battery management → CricPulse. Allow background activity and auto launch where available. Some versions put these under App info → Battery usage. Search Settings for “background activity” or “auto launch” if the names differ. Keep the app out of power-saving restrictions only if you want continuous updates. Monitoring uses battery and mobile data.
4. Open CricPulse. Leave the top switch on. Tap Test and check the notification shade and sound. The ongoing notification updates silently. Rule alerts use the chime according to your volume, quiet hours, phone ringer and Do Not Disturb settings.
5. Use Favourites → Teams to add a team by its scoreboard name, or tap the star on a match. India, India Women and India Under-19s are defaults. Pinning a game puts it on the ongoing scoreboard. While more than one favourite is playing, expand the notification for additional scores. Tap the notification for the first match. Select other games from Matches.
6. To copy your Chrome setup, choose Settings → Export in Chrome. Transfer that JSON file privately to the phone, then choose Settings → Import in the Android app. Import replaces the settings on that device. Settings do not sync automatically.
7. To check background behaviour during a live match, pin it, press Home, lock the screen briefly, and compare the scoreboard time after unlocking. If it stops advancing, check battery restrictions, notification channels, mobile data and the in-app feed status. Open the app once after a force stop. Android can delay work during deep sleep. No application can guarantee constant delivery when the OS stops it or a network is unavailable.

The persistent notification includes Pause. Resume with the top switch in CricPulse. Android may restart an enabled service after reboot and unlock. Force stop, restricted battery modes and vendor settings can prevent automatic restart. The optional 11-second alert maps to Android's heads-up notification behaviour. Android controls the exact duration, position and lock-screen visibility.

## Verify your download

The package ID is `app.cricpulse.monitor`. This personal build uses an independent signing certificate. Its SHA-256 fingerprint is
`f1fcef696879f118c48b68eaf58c40927eabeb6b426c19d7bd5e4d60eb3eca61`.

Export settings before uninstalling or switching signing keys. A build signed with another key requires uninstalling the old one first. Uninstalling removes local history and preferences. The APK is sideloaded and has not been reviewed by Google Play.

[realme support](https://www.realme.com/global/support/faq) · [Android power management](https://developer.android.com/training/monitoring-device-state/doze-standby)
