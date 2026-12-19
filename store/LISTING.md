# CricPulse – Cricket Alerts

**Short description**

Track cricket scores, fixtures and commentary. Create personal alerts for players, wickets, chases and record pace.

**Category** — Sports

**Listing copy**

Follow cricket from your browser toolbar. Check live matches, upcoming fixtures and recent results. Open a scorecard to switch innings, inspect batting and bowling figures, or follow the latest deliveries when available.

Choose the teams and players you care about. Set different rules for Tests, ODIs and T20s. Combine a run-rate threshold with two boundaries in six balls, or get an alert when a particular bowler starts an over.

Pin matches, mute individual games, adjust alert volume and set quiet hours. Review recent events in History. You can export settings and import them on another device.

Coverage includes major men's internationals, India Women, India men's U19, IPL, WPL and selected domestic matches. Exceptional alerts can highlight big totals, chases and projected record pace. Projections are estimates based on editable benchmarks.

CricPulse runs while the browser is running and monitoring is on. Network conditions, browser suspension and feed availability affect timing. Player rules depend on ball-by-ball coverage. This independent project is unaffiliated with ESPN, teams or leagues.

## Dashboard notes for the developer

**Single purpose** — Monitor cricket matches and notify the user about selected cricket events.

| Permission | Justification |
| --- | --- |
| storage | Keep local preferences, favourite teams and players, score caches, rule state and alert history. |
| alarms | Schedule score and fixture checks while monitoring is enabled. |
| notifications | Show cricket alerts and the user-initiated test alert. |
| offscreen, Chrome only | Play a local two-note sound while the toolbar is closed. |
| site.api.espn.com and site.web.api.espn.com | Request JSON schedules, scores, player figures and recent deliveries, including alternate requests if one host fails. |

Remote code is not loaded. Local player indexes and bundled audio support the extension. Requests for match data contain dates, competition IDs, fixture IDs and pagination. These can reflect what fixtures a user follows. Disclose these requests and normal network metadata in the privacy form. Review the declarations against the actual provider and the current dashboard before certifying.

**Reviewer steps** — Open the pinned toolbar. Test sends a simulated alert using current settings. Open Rules → T20 → + Alert and add an AND or OR group. Use Upcoming if there is no live match, or open Results → Scorecard. A live match is needed to exercise real player alerts. No login is necessary.
