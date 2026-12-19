# Security and reliability review

Review date 19 December 2026. Scope includes the shared JavaScript, manifests, permission declarations, network paths, notification windows, audio, settings importer, local caching, Android host and build inputs. This was a source review and functional testing, not an independent certification.

| Finding | Change or control |
| --- | --- |
| Optional all-site access for banners | Removed website scripting and broad host permissions. Browser banners run in a dedicated extension window. |
| Weak backup validation | Import is capped at 1 MB. Lists, identifiers, clocks, rule structure and numeric ranges are validated. Unknown fields are discarded. Invalid imports leave preferences in place. |
| Remote content in templates | Escaped text, inert parsing with allowed elements and attributes, a restrictive content security policy and bundled local scripts. |
| Requests, malformed feeds and payload size | Two HTTPS hosts, no redirects or user credentials, bounded decoded responses, event-ID checks, request timeouts, retry and cached data. |
| Untrusted messages and storage | Extension messages must come from the same extension. Chrome local storage access is restricted to trusted contexts when available. No content scripts or external message listener. |
| Breaks and slow scorecards | Retain figures through stumps. Try a second ESPN host, fetch commentary independently and show totals on failure. |
| Rule correctness | Corrected byes charged to the bowler, non-striker dismissal, stale current-bowler data and excessive rule deduplication state. |
| Android privileges | Private application storage, non-exported service and broadcast receiver, immutable pending intents, scoped document picker, no broad file or overlay permission. |
| Android WebView boundary | Only packaged HTML and scripts. Navigation, file access, content access and mixed content are disabled. The native HTTPS client allows exact cricket endpoint patterns, rejects redirects and caps payloads. A small device bridge handles storage, sound, notifications and user-selected backups. |
| Build and release hygiene | Explicit browser file list, no third-party runtime package installs, signing credentials outside source control, pinned GitHub Actions template, offline checks. |

## Remaining risks

- ESPN controls data accuracy, availability and retention of network metadata. Both hosts can fail simultaneously. The endpoints are unofficial. There is no verified licence for automated access and redistribution. Obtain appropriate permission or replace the data source before distributing.
- The interface and Android background screen share the local app origin. Keep Android System WebView current. Any future expansion of the bridge or remote content needs a new security review.
- Local preferences and JSON exports are not separately encrypted. System notifications can display personal interests. Avoid sharing backups and hide notification previews if needed.
- Background timing, sound and visibility depend on the OS. Deep sleep, power saving, browser suspension and network loss can suppress events. Monitoring can use significant battery and data.
- No physical Narzo test, device security audit, store review or independent penetration test has been completed. Check the phone checklist before relying on alerts.
- Keep Android signing material private. The distributed APK is for personal testing. A new signing identity requires a fresh install and settings import.

Report suspected issues to the repository owner privately, with platform, version and steps. Redact tokens, backups and personal information.
