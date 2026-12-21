# Apple beta delivery

## iOS and tvOS 0.8.25 (7) — 2026-12-20

Both internal-only uploads to [App Store Connect](https://appstoreconnect.apple.com/apps/6836149390/testflight) succeeded. Apple reported processing started at 21:19 Eastern for tvOS and 21:20 for iOS. Tester assignment and readiness remain unverified. The iPhone simulator loaded the channel screen. The Apple TV simulator displayed video from Cha-Ka in the Krofft preset. No physical Apple device was tested.

The [catalog report](../docs/krofft-1220/README.md) covers the web transition test and native limits. The original checkout retains local evidence under `mobile/artifacts/YATA-Krofft-1220/` in `ios-upload.log`, `tvos-upload.log`, `iphone-loaded.png`, `tv-start.png`, `tv-play.png` and `tv-tests.log`.

## iOS and tvOS 0.8.24 (6) — 2026-12-20

Xcode reported successful internal-only uploads of both builds to [Yet Another Television App](https://appstoreconnect.apple.com/apps/6836149390/testflight). Processing started at upload. Test availability and group assignment require a separate check. No external invitations or public beta submissions were sent.

The iOS build includes the same Open in YouTube control verified on the website. The iPhone simulator loaded the channel lineup. For Apple TV, [Library](tvos/YATA/YATAApp.swift) opens a handoff screen for episodes with a canonical YouTube watch URL and no playable Archive file. Open in YouTube requests a universal link. The same screen provides a phone QR code and short link. Channel playback uses verified Archive sources. Direct YouTube app acceptance on a physical Apple TV remains unverified.

The simulator test used a separate launch harness to display the actual handoff view with The Love Boat S1E10 from the bundled catalog. Apple Vision decoded the QR screenshot to [the reviewed episode](https://www.youtube.com/watch?v=flXLK8Vb31M). The normal app was then installed and launched. Both distribution archives use normal startup.

The original checkout holds local evidence under `mobile/artifacts/YATA-links-1220/`, including the two upload logs, Apple-TV-YouTube.png, qr-verified.log, tv-tests.log, iphone-loaded.png and final-tests.log.

## iOS and tvOS 0.8.23 (5) — 2026-12-20

Xcode 27.3 uploaded both archives to [Yet Another Television App](https://appstoreconnect.apple.com/apps/6836149390/testflight) for internal testing only. Both exports returned success and reported that Apple had started processing. Verify processing, export compliance and group assignment in App Store Connect before announcing availability. No invitations or public beta submissions were sent.

Build 5 combines main `eb4d2d1` with the Apple targets from `35bbe5c`. Both platforms bundled the [357-collection snapshot](https://doctorew.com/tv/data/catalogs/05e2656b4a8fcb372f9005d4693e41a21f07d62a5e2c49a0d017ade14ff34405.json). The 324 Node tests and the [Swift checks](tvos/Tests/CatalogTests.swift) passed. The Apple builds use the existing catalog. The separate Sunday break mockup is excluded.

- iPhone 18 Pro simulator on iOS 27.2 loaded Watch and the shared lineup. Video, audio, physical devices and background behavior remain unverified.
- Apple TV 4K simulator on tvOS 27.2 listed channel 11. [Catalog.swift](tvos/YATA/Catalog.swift) validates the v3 manifest contract and snapshot digest. [Watch](tvos/YATA/YATAApp.swift) advances on failed startup or a 20-second startup timeout, with at most three attempts and no repeat on short playlists. The opening Archive source returned 403. The simulator advanced to Knight Rider and displayed changing video frames. Audio and physical TV playback remain unverified.
- The tvOS channel rotation starts locally. Wall-clock scheduling, commercial breaks, YouTube, Channel 00, Arcade and buddy chat are outside the tvOS build.

Local evidence is in the original checkout under `mobile/artifacts/Apple-0.8.23-5/`. See `ios-upload.log`, `tvos-upload.log`, `ExportOptions.plist`, `iPhone.png`, `tvOS-1.png`, `tvOS-2.png`, `test.log` and `catalog-tests.log`. The artifacts are excluded from git.

## iOS 0.8.21 update — 2026-11-19

Integrated main commit `1b5ffad` with the existing Apple target, URL scheme and Android-derived icon. This update includes the validated remote buddy roster and existing remote catalog reader, cached/bundled fallback, companion search, chat routing and shared UI fixes through 0.8.21. New approved show/profile data can refresh without a new binary; new capabilities still require a release.

All 299 JavaScript tests and the syntax checks passed. Roster tests cover a newly downloaded profile, alias resolution, retained pins and offline cache. The signed iOS 0.8.21 (3) archive and simulator build succeeded; the simulator installed and launched. Physical device playback and a newly published production buddy were not tested. No production catalog or roster was modified for testing. Apple background audio remains unimplemented. tvOS was not updated in this build.

Build/upload evidence: `/private/tmp/yata-ios-0821-build3.log`; tests: `/private/tmp/yata-ios-update-tests.log`; simulator: `/private/tmp/yata-ios-0821-sim.log`. Xcode confirmed EXPORT SUCCEEDED and upload success on November 19 at 19:52 Eastern. Apple processing, tester assignment and external review remain separate gates; this upload is not yet a claim of tester availability.

## Historical 0.8.10 status

Updated on 2026-11-17 on branch `feature/apple-testflight`. App Store Connect app 6836149390, **Yet Another Television App**, contains iOS and tvOS version 0.8.10 build 1. Both uploads succeeded and both builds show **Ready to Test**. Export-compliance questionnaires are complete. The YATA Internal group contains both builds and one account-holder tester with status **Invited**. Automatic distribution is disabled; future builds must be added explicitly. Both platform builds were subsequently submitted for external beta review and verified Waiting for Review in YATA Public Beta. The public invitation link is https://testflight.apple.com/join/f7ZWnFZx (open to anyone, no custom tester limit). Apple states testers cannot join until the group has an approved build. No public App Store release was submitted.

Evidence: [TestFlight group](https://appstoreconnect.apple.com/apps/6836149390/testflight/groups/21781e18-a544-4c6c-a6a9-653e4acdb2a3/builds). Both projects use bundle identifier `com.doctorew.yata`; the archive helper takes the marketing version from `mobile/package.json` and requires an explicit build number. Build numbers must be checked against App Store Connect before uploading.

## Targets

- iOS: `ios/App/App.xcodeproj`, scheme `App`. Reuses the existing Capacitor interface. The `yata` custom URL scheme connects to the existing shared-link handler. Android background audio remains Android-only.
- tvOS: `tvos/YATA.xcodeproj`, scheme `YATA`. Native SwiftUI library, show search, episode selection and AVKit playback of checked HTTPS Archive sources. Unavailable or unsupported providers remain visible and cannot launch. YouTube playback, wall-clock scheduling, saved queues, buddy chat and Arcade are not implemented. This is a first native foundation, not feature parity with iOS.

`tvos/prepare.mjs` copies the mobile build's published catalog only after checking its content hash. The app verifies the bundled snapshot and remote updates independently. It does not publish catalogs or bundle video. Licenses and attribution are bundled and accessible from About. Apple icons reuse the Android launcher vector at `android/app/src/main/res/drawable/yata_icon.xml`. Regenerate them with `node mobile/apple-icons.mjs` from the repository root (requires librsvg and ImageMagick). The vector is rasterized without changing its paths or colors; tvOS uses a centered foreground and matching full-width background.

## Archive and upload

Install mobile dependencies with `npm ci` from `mobile`. The executable helper is `mobile/apple-release.mjs`. Supply `--platform ios` or `--platform tvos`, an unused `--build NUMBER`, and `--team TEAMID`. The helper builds assets, syncs the selected platform, and archives with automatic provisioning. For a tvOS upload it defers signing until distribution export, avoiding the need to register a development Apple TV. Add `--upload --internal` for internal-only TestFlight builds. Omitting `--internal` allows potential external distribution after Apple review. Use `--unsigned` instead of a team only for compile validation; this mode does not upload or sign. The tvOS upload flow signs its intermediate unsigned archive during export.

An authenticated Apple Developer Program team, signing certificates/profiles and an App Store Connect app record with both platforms are required. The account holder signed in and accepted the updated Apple agreement. Automatic distribution signing and uploads succeeded for both platforms. No passwords or signing credentials are stored in this repository.

After upload, check Apple's processing result, export-compliance questions, required beta metadata and tester group. External testers may require beta review. Internal testing was authorized and configured. The tvOS feature limitations above remain.

Apple references: [upload builds](https://developer.apple.com/help/app-store-connect/manage-builds/upload-builds), [add platforms](https://developer.apple.com/help/app-store-connect/create-an-app-record/add-platforms), [TestFlight](https://developer.apple.com/testflight/). Capacitor's supported targets are documented in [environment setup](https://capacitorjs.com/docs/getting-started/environment-setup).

## Verification

- Xcode 27.2 / build 27B52 was available locally.
- iOS simulator Debug build passed. Installed and launched in an owned iPhone 17 Pro simulator running iOS 26.0; initial screen and loaded episode metadata were visually inspected. Evidence: `/private/tmp/yata-ios-build.log` and `/private/tmp/yata-ios-first-launch.png`.
- tvOS device Debug build and unsigned Release archive passed. Evidence: `/private/tmp/yata-tvos-build.log` and `/private/tmp/yata-tvos-archive.log`.
- tvOS simulator Debug build passed. Installed and launched in an owned Apple TV 4K simulator running tvOS 27.2. Library and successful public catalog refresh were visually inspected. Evidence: `/private/tmp/yata-tvos-simulator.log` and `/private/tmp/yata-tvos-first-launch.png`.
- iOS unsigned Release archive passed. Evidence: `/private/tmp/yata-ios-archive.log`. These initial unsigned archives were compile-validation artifacts; subsequent distribution exports and uploads succeeded.
- Catalog Swift tests passed: current snapshot decoding, modified-byte rejection, foreign manifest path rejection, provider and playback URL allowlists. Test source: `tvos/Tests/CatalogTests.swift`.
- Existing JavaScript suite passed all 275 tests. Evidence: `/private/tmp/yata-apple-tests.log`.
- iOS signed archive and both distribution exports/uploads passed. Evidence: `/private/tmp/yata-ios-team-signing.log`, `/private/tmp/yata-ios-upload.log`, `/private/tmp/yata-tvos-upload.log`.
- App Store Connect processing completed; both builds were verified Ready to Test in the internal group.
- Physical iPhone/Apple TV playback, remote interaction, iOS companion verification and TestFlight installation remain unverified.

TestFlight availability is verified; public App Store approval and device installation are not. Temporary logs and archives are outside version control.
