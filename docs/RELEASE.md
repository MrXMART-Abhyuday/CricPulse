# Release checklist

The private GitHub repository is the source of truth. The browser ZIPs and personal Android APK are available from the private release. No store submission or public hosting has been made.

## Before going public

1. Resolve live data rights. The public ESPN endpoints have no usage licence supplied with this project. Disney's published [terms of use](https://disneytermsofuse.com/english/) restrict automated access. Verify the terms applicable to the actual feeds, obtain written permission for monitoring and displaying scores and commentary, or switch to an authorised provider. Keep the Cricsheet attribution with distributed versions.
2. Recheck data handling with the chosen feed. Publish [the policy](PRIVACY.md) at a public HTTPS URL with a working support contact. A link to this private repository is not publicly accessible. Check the policy URL while signed out. Update the listing and host permissions if the provider changes.
3. Test installed Chrome, Firefox and Android builds during a live match. Check for missed and duplicate alerts, sound, quiet hours, suspended play, resume and cached data, lock-screen delivery and Android battery use. See [the review](../SECURITY.md).

## Chrome Web Store

Use a registered developer account with two-step verification. Registration can incur a one-time fee. In the [developer dashboard](https://chrome.google.com/webstore/devconsole) choose New item and upload the Chrome ZIP with manifest.json at the root. Use the copy, reviewer steps and permission justifications in [store/LISTING.md](../store/LISTING.md). Upload icon.png, the two 1280 × 800 images and the 440 × 280 small promo tile from store/.

Complete Privacy practices and Distribution accurately, provide the public privacy URL, review any warnings and submit for review. Select deferred publication if you want to review the approval before going live. Increase the manifest version and update the package and Android version references for subsequent releases.

[Official publication guide](https://developer.chrome.com/docs/webstore/publish) · [Listing assets](https://developer.chrome.com/docs/webstore/images)

## Firefox

To test locally, use [temporary installation](https://extensionworkshop.com/documentation/develop/temporary-installation-in-firefox/). For continued installation through restarts submit the Firefox ZIP through the [Mozilla developer hub](https://addons.mozilla.org/developers/). Choose self-distribution for an unlisted personal version, or a public listing if rights permit. Check data declarations and supply corresponding source and build instructions. Retain the stable add-on ID. Install the signed XPI from Mozilla. The provided ZIP is unsigned.

## Android

This is a personal sideload build. There is no Google Play listing. Any store release requires a publisher-controlled signing identity, current target SDK review, foreground service declaration, data disclosures and testing. The special-use service is intended for a user-visible live scoreboard. No store approval is implied.
