# Release Notes (Changelog)

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [17.1.0] - 2026-12-22

### Added

- `TreadResultRegion.initMm`, `TreadResultRegion.initInch` and `TreadResultRegion.initInch32nds` create a tread depth region from a value in millimeters, inches or 32nds of an inch. Use them to build the regions you send with `sendTreadDepthResultFeedback`.

### Fixed

- Tread depth corrections entered in inches or 32nds of an inch could be lost. `sendTreadDepthResultFeedback` sends only `value_mm`, so changing `value_inch` or `value_inch_32nds` on a region from the result had no effect. Create the regions with the new functions instead: they set `value_mm` from the unit you pass. The README now says that only `value_mm` is sent.

### Dependencies

Tire Tread SDK 17.0.0 (unchanged): [Release Notes](https://documentation.anyline.com/tiretreadsdk-component/latest/release-notes.html#17-0-0-2026-12-14).

## [17.0.0] - 2026-12-14

### Breaking Changes

- **Minimum React Native version raised to 0.79** (was 0.75), and **minimum Expo SDK to 53** (was 52). The bundled Anyline Tire Tread SDK 17.0.0 needs Kotlin 2.2 on Android, and the Gradle plugin of React Native 0.75 to 0.78 does not work with Kotlin 2.2.
- **[Android] Kotlin 2.2 or later is required** (was 2.0.21). With an older Kotlin, the Android build stops with `@anyline/tire-tread-react-native-module needs Kotlin 2.2 or later on Android`.
  - **Bare React Native:** in `android/build.gradle`, set `kotlinVersion = "2.2.21"` and give the Kotlin Gradle plugin that version: `classpath("org.jetbrains.kotlin:kotlin-gradle-plugin:$kotlinVersion")`. The React Native template declares the Kotlin Gradle plugin without a version, and then `kotlinVersion` alone does not change the Kotlin compiler.
  - **Expo:** set the Kotlin version with `expo-build-properties` and keep this module's plugin in your app config: `["expo-build-properties", { "android": { "kotlinVersion": "2.2.20" } }]`. The plugin applies the matching Kotlin Gradle plugin version for you, and the KSP version on Expo SDK 53. Use a Kotlin version your Expo SDK supports (Expo SDK 54: up to 2.2.20). On Expo SDK 55, also update `react-native-gesture-handler` to 2.33.1 or later.
  - See "Kotlin 2.2" and "Expo" in the README.

### Added

- Tire Sidewall scan events. `TireSidewall.scan` takes an optional `onEvent` callback that receives `TswScanEventType.CameraStarted` when the camera shows its first frame and `TswScanEventType.ScannerClosed` once the scanner is gone and the camera is released. From `ScannerClosed` on, your app can open the camera again, for example to start the next scan. Calls without `onEvent` behave as before. See "Scan events" in the README.

### Changed

- Updated the bundled Anyline Tire Tread SDK to **17.0.0** (Android & iOS). It uses Ktor 3.6.2 and no longer brings OkHttp into your Android app. Its changes are listed in this section.
- [iOS] The bundled Tire Tread SDK now includes an Apple privacy manifest, so App Store Connect no longer reports missing API declarations for it. After updating, review your app's privacy report in Xcode. See [iOS Privacy Manifest](https://documentation.anyline.com/tiretreadsdk-component/latest/advanced/ios-privacy-manifest.html).
- [Android] The Expo config plugin now also makes the Kotlin Gradle plugin follow `android.kotlinVersion`, and stops the build with a clear message when the Kotlin version is older than 2.2.

### Deprecated

- The Classic appearance (`appearance: 'Classic'` in `uiConfig`) is deprecated and will be removed in the next major release. Use `'Neon'`, the default. Classic keeps working until it is removed.

### Fixed

- [Android] Fixed the Tire Sidewall Scanner failing right after the camera opened in release builds made with Android Gradle Plugin 9 and R8 ("Couldn't find TensorFlow Lite runtime's InterpreterFactoryImpl class"). The bundled Tire Tread SDK now ships the R8 rules TensorFlow Lite needs.

### Security

- The bundled Tire Tread SDK 17.0.0 uses Ktor 3.6.2, which fixes CVE-2024-49580, CVE-2025-29904 and the Ktor CVEs published in 2026. Dependency scanners reported the first two for earlier versions.

### Dependencies
Tire Tread SDK 17.0.0: [Release Notes](https://documentation.anyline.com/tiretreadsdk-component/latest/release-notes.html#17-0-0-2026-12-14).

## [16.2.0] - 2026-11-05

### Added

- BETA: Added `sendShoulderWearFeedback(measurementUUID, { left, right })` to send user corrected shoulder wear results for the left and the right shoulder, each as a `ShoulderWear` (`{ worn }`). It works whether or not `shoulderWearEnabled` is set. See "User Corrected Shoulder Wear" in the README.

### Changed

- Updated the bundled Anyline Tire Tread SDK to **16.2.0** (Android & iOS). Its changes are listed in this section.

### Dependencies
Tire Tread SDK 16.2.0: [Release Notes](https://documentation.anyline.com/tiretreadsdk-component/latest/release-notes.html#16-2-0-2026-11-05).

## [16.1.0] - 2026-11-02

### Added

- BETA: Added a shoulder wear estimate to the result, enabled with the new `shoulderWearEnabled` option of `initialize` (off by default). The first and the last `TreadResultRegion` in `TreadDepthResult.regions` carry a `shoulder_wear` with `worn`, an estimate of whether the tire shoulder next to that region is probably worn. It is absent on the middle regions, on `global`, when it is not enabled, and when there is no estimate. See "Shoulder Wear (BETA)" in the README.
- Added `DistanceIndicatorConfig` texts for the distance messages of the Neon UI, so they can be localized: `textKeepDistanceMetric` and `textKeepDistanceImperial` before the scan, `textKeepDistanceSuffixMetric` and `textKeepDistanceSuffixImperial` after `textMoveAway` / `textMoveCloser` during the scan, and `textIncorrectDistance`. When a text is not set, the scan screen shows the same text as before.

### Changed

- Updated the bundled Anyline Tire Tread SDK to **16.1.0** (Android & iOS). Its changes are listed in this section.
- Changed the reported error code for failed frame uploads in tread depth scans. When a frame upload fails because of the network (for example a timeout or no connection), the scan now reports `NETWORK_ERROR` / `UPLOAD_FAILED`. Before, it reported `SCAN_ERROR` / `INTERNAL_ERROR`. If you show a message per error code, check how you handle `UPLOAD_FAILED`. Backend measurement errors still report `MEASUREMENT_ERROR`.

### Fixed

- Fixed tread depth scans failing with `NO_IMAGES_UPLOADED` on slow connections. Since 15.0.0, a scan failed if no frame had finished uploading when the scan countdown ended, even though the uploads were still running. An upload that takes longer than `uploadTimeoutMillis` still fails the scan. A scan that captured no frames still fails with `NO_IMAGES_UPLOADED`.

### Dependencies
Tire Tread SDK 16.1.0: [Release Notes](https://documentation.anyline.com/tiretreadsdk-component/latest/release-notes.html#16-1-0-2026-11-02).

## [16.0.0] - 2026-10-02

### Breaking Changes

- **[iOS] Minimum deployment target raised to 15.0** (was 13.4). Xcode 27 rejects deployment targets below 15.0, and the bundled Anyline Tire Tread SDK now requires iOS 15.0.

  **Migration Required**:
  - Set your app's iOS deployment target to 15.0 or later, in your app target and in your `Podfile` (`platform :ios, '15.0'`). A `Podfile` that uses `min_ios_version_supported` already gets 15.1 on React Native 0.76 and later.
  - If your app must support iOS versions below 15.0, stay on 15.5.0.

### Changed

- Updated the bundled Anyline Tire Tread SDK to **16.0.0** (Android & iOS).
- [iOS] If you build your app with Xcode 27, your own app must adopt the UIKit scene-based life cycle. This is an Apple requirement that neither the SDK nor this module can do for you. See Apple's [Migrating to the UIKit scene-based life cycle](https://developer.apple.com/documentation/technotes/tn3187-migrating-to-the-uikit-scene-based-life-cycle).
- The optional `expo` peer dependency now starts at SDK 52 (was 50). Expo SDK 50 and 51 ship React Native 0.73 and 0.74, which the `react-native >=0.75` peer range already excluded.
- [iOS] The README now lists the React Native versions that compile on Xcode 26.6 and later: 0.83.5 or a later 0.83 patch, and 0.85 or later. Other versions fail inside React Native itself, with or without this module.

### Fixed

- [iOS] Fixed landscape scanning in apps built with Xcode 27 and running on iOS 27. In landscape the rotate-device warning stayed on screen and the scan never started. Apps built with Xcode 26 or earlier are unaffected.
- [iOS] Fixed the scan screen closing when the app lost focus before a scan had started, for example right after the camera permission was granted on iOS 27.
- [iOS] Fixed the torch staying on after closing the scan screen shortly after opening it.

## [15.5.0] - 2026-08-31

### Changed
- Updated the bundled Anyline Tire Tread SDK to **15.5.0** (Android & iOS). No functional SDK changes in this version.
- [iOS] The Anyline Tire Tread SDK is now bundled as a prebuilt `xcframework` that the plugin downloads during `pod install`, instead of being resolved from CocoaPods Trunk. The download is verified against a SHA-256 checksum pinned in the plugin's podspec. Your integration steps are unchanged: install the plugin and run `pod install`.
- [iOS] If your app's `Podfile` declares `pod 'AnylineTireTreadSdk'`, you can remove that line. The plugin now supplies the SDK itself, and the entry is no longer needed.
- [iOS] The README now covers two installation failure modes that come with downloading the SDK at `pod install` time:
  - A deleted `AnylineTireTreadSdk.xcframework` is not restored while `ios/Pods` is up to date, because CocoaPods skips the plugin's download step when it considers the plugin already installed. Remove `ios/Pods/Manifest.lock` and run `pod install` again.
  - A checksum mismatch aborts the install without leaving a partial framework behind. Retry first; a proxy that rewrites HTTPS responses can also cause this.

### Dependencies
Tire Tread SDK 15.5.0: [Release Notes](https://documentation.anyline.com/tiretreadsdk-component/latest/release-notes.html#15-5-0-2026-08-31).

## [15.4.0] - 2026-08-26

### Changed
- Updated the bundled Anyline Tire Tread SDK to **15.4.0** (Android & iOS). Notable SDK changes:
  - Tire Sidewall Scanner: the scan result `details` can now include `runflat`, `threePeakMountainSnowflake` (the 3PMSF marking), and `mudAndSnow` (the M+S marking) when they can be reliably determined for the recognized tire. This is a backend-side change - the fields arrive in `resultJson` on every SDK version; a missing field means unknown, not `false`.
  - `Response.Error` and `Response.Exception` now provide a human-readable `toString()`, surfacing the error code, error message, and wrapped exception.

### Dependencies
Tire Tread SDK 15.4.0: [Release Notes](https://documentation.anyline.com/tiretreadsdk-component/latest/release-notes.html#15-4-0-2026-08-26).

## [15.3.3] - 2026-07-22

### Changed
- Updated the bundled Anyline Tire Tread SDK to **15.3.3** (Android & iOS). Notable SDK changes:
  - Tire Sidewall Scanner: more robust camera-preview orientation handling on iPad, particularly in multi-window and split-view layouts (iOS).

### Fixed
- Bundled SDK — iOS:
  - Tire Sidewall Scanner: fixed the scanner failing to open on a fresh app installation, showing a black screen until the OS terminated the app after about 10 seconds; subsequent attempts would gradually start working.

### Dependencies

Tire Tread SDK 15.3.3: [Release Notes](https://documentation.anyline.com/tiretreadsdk-component/latest/release-notes.html#15-3-3-2026-07-21).

## [15.3.2] - 2026-07-17

### Changed
- Updated the bundled Anyline Tire Tread SDK to **15.3.2** (Android & iOS). Notable SDK changes since 15.3.0:
  - Tire Sidewall Scanner: drastically faster scanner start, especially on older devices (Android & iOS).
  - Tire Sidewall Scanner: more reliable captures when the device moves slightly during the capture (Android & iOS).

### Fixed
- Bundled SDK — Android:
  - Tire Sidewall Scanner: fixed a freeze (ANR) that could occur when closing the scanner during an active scan, and a related rare crash.
  - Tire Sidewall Scanner: fixed the scanner sometimes opening with a black camera preview that never recovered.
- Bundled SDK — iOS:
  - Tire Sidewall Scanner: fixed the camera remaining active after the scanner was closed.
  - Tire Sidewall Scanner: fixed the camera preview keeping a stale orientation when the device is rotated by 180°.
  - `isDeviceSupported()` no longer reports a supported device as unsupported on iOS patch releases such as 18.1.1 (from SDK 15.3.1).

### Dependencies

Tire Tread SDK 15.3.2: [Release Notes](https://documentation.anyline.com/tiretreadsdk-component/latest/release-notes.html#15-3-2-2026-07-16).

## [15.3.0] - 2026-07-09

### Added

- **Tire Sidewall (TSW) scanner** — a new standalone, on-device scanner exposed via the `TireSidewall` namespace:
  - `TireSidewall.scan({ clientId, config? })` resolves with a `TswScanOutcome` — `{ kind: 'completed' }` carrying the raw `resultJson`, the captured image as `imageBase64`, and the detected `lighting`; `{ kind: 'aborted' }`; or `{ kind: 'failed' }` with a structured `SdkError`.
  - `TireSidewall.isSupported()` returns a `TireSidewallSupport` (on Android it checks Google Play Services and the on-device runtime; on iOS it is always supported). Does not require SDK initialization.
  - `TireSidewall.resolvePlayServices()` shows the Google Play Services resolution dialog after a user-resolvable `isSupported()` failure (Android only; a no-op on iOS).
  - New types: `TireSidewallConfig`, `TireSidewallTexts`, `TireSidewallSupport`, `TswScanOutcome`, and the `EnvironmentLighting` type.
- **Configurable upload timeout** — new optional `uploadTimeoutMillis` on `initialize(licenseKey, { uploadTimeoutMillis })` for tuning the per-attempt image-upload timeout (each image is retried once). Default is 20000 ms (20 s).
- `PLAY_SERVICES_UNAVAILABLE` error code (sidewall device-support failures on Android).

### Changed

- Updated underlying Anyline Tire Tread SDK to 15.3.0 (Android `shared-android:15.3.0`, iOS `AnylineTireTreadSdk ~> 15.3.0`).
- Wrapper version aligned with SDK version (15.3.0).

### Dependencies

Tire Tread SDK 15.3.0: [Release Notes](https://documentation.anyline.com/tiretreadsdk-component/latest/release-notes.html)

## [15.1.0] - 2026-06-15

### Added

- `isDeviceSupported()` — checks whether the current device meets the hardware requirements for tire tread scanning. Returns an `SdkResult<boolean>`. Call this before `initialize()` to verify compatibility.
- `CAMERA_PERMISSION_DENIED` error code returned by `isDeviceSupported()` on Android when camera permission is not granted before invoking the check on non-allowlisted devices.

### Changed

- Updated underlying Anyline Tire Tread SDK to 15.1.0 (Android `shared-android:15.1.0`, iOS `AnylineTireTreadSdk ~> 15.1`).
- Wrapper version aligned with SDK version (15.1.0).

### Dependencies

Tire Tread SDK 15.1.0: [Release Notes](https://documentation.anyline.com/tiretreadsdk-component/latest/release-notes.html)

## [1.0.0] - 2026-03-25

This release marks the first stable 1.0 version of the Anyline Tire Tread React Native wrapper.

### Changed

- Improved compatibility across supported React Native platform versions.
- Stabilized the native integration layer for iOS and Android.
- Prepared the package for public 1.0 release.

## [0.7.0] - 2026-03-18

Complete rewrite of the Anyline Tire Tread React Native module with a new promise-based API, full TypeScript support, and Expo compatibility. This release replaces the 0.6.0 API entirely.

### Breaking Changes

- **Complete API rewrite — all 0.6.0 APIs have been removed and replaced**

  The module now uses a promise-based architecture. The previous activity/event-based scanning model has been completely replaced with typed async functions.

  **Migration Required**:
  - Replace event listener patterns with `await scan()`, which returns a `ScanOutcome`
  - Replace error callbacks with `SdkResult<T>` checks (`result.ok === true / false`)
  - Update `initialize()` to accept a license key string and optional `InitOptions`
  - See the [README](./README.md) and [example app](./example) for the complete new API

- **New error handling model**: All functions return typed results instead of throwing. `scan()` returns a `ScanOutcome` discriminated union (`ScanCompleted | ScanAborted | ScanFailed`). All other functions return `SdkResult<T>` — promises never reject.

- **New configuration model**: Scan configuration uses a structured `TireTreadConfig` object with `scanConfig`, `uiConfig`, and `additionalContext` properties.

- **Minimum React Native version raised to 0.75+** (was 0.71+)

- **[iOS] Minimum deployment target raised to 13.4+** (was 13.0+)

### Added

- Full TypeScript type definitions generated from the SDK schema
- Expo config plugin for automatic camera permissions and Maven repository setup
- Feedback API: `sendCommentFeedback()`, `sendTreadDepthResultFeedback()`, `sendTireIdFeedback()`
- `getSdkVersion()` and `getWrapperVersion()` utility functions
- `additionalContext` with `correlationId` and `tirePosition` for fleet integration use cases
- Structured error codes (18 codes across 6 error types) for programmatic error handling

### Dependencies

Tire Tread SDK 15.0.0: [Release Notes](https://documentation.anyline.com/tiretreadsdk-component/latest/release-notes.html#15-0-0-2026-03-17)

## [0.6.0] - 2026-02-27

### Changed

- First release
