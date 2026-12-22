# Anyline Tire Tread React Native SDK

[![npm version](https://img.shields.io/npm/v/@anyline%2Ftire-tread-react-native-module.svg)](https://www.npmjs.com/package/@anyline/tire-tread-react-native-module)
[![platform](https://img.shields.io/badge/platform-iOS%20%7C%20Android-lightgrey.svg)]()
[![license](https://img.shields.io/npm/l/@anyline%2Ftire-tread-react-native-module.svg)](./LICENSE.md)

Measure tire tread depth from a smartphone camera. The SDK captures frames on-device, uploads them to Anyline's servers, and returns per-region tread depth measurements.

## Requirements

- React Native 0.79+ (Expo SDK 53+)
- Node 18+
- Camera with autofocus and 1080p capability
- Stable internet connection
- **Android** 6.0+ (API 23), with Kotlin 2.2 or later (see [Android](#android) and [Expo](#expo))
- **iOS** 15.0+

### Building for iOS with Xcode 26.6 or Later

Some React Native versions do not compile on Xcode 26.6 or later, with or without this module. Use a React Native version that bundles `fmt` 12.1.0:

- React Native 0.83.5 or a later 0.83 patch (Expo SDK 55.0.31 and later ship 0.83.10)
- React Native 0.85 or later (Expo SDK 56 and later)

React Native 0.76 through 0.82, and 0.84, bundle `fmt` 11.0.2, which fails with `call to consteval function ... is not a constant expression`. On Xcode 27, React Native 0.75 fails as well: its pods stay at iOS 13.4, and Xcode 27 rejects deployment targets below 15.0.

## Installation

```sh
yarn add @anyline/tire-tread-react-native-module
# or
npm install @anyline/tire-tread-react-native-module
```

### Android

Add the Anyline Maven repository to your project-level `build.gradle` (or `settings.gradle` for newer projects):

```gradle
allprojects {
  repositories {
    maven { url "https://europe-maven.pkg.dev/anyline-ttr-sdk/maven" }
  }
}
```

#### Kotlin 2.2

The module needs Kotlin 2.2 or later on Android. In `android/build.gradle`, set `kotlinVersion` and give the Kotlin Gradle plugin that version. The React Native template declares the Kotlin Gradle plugin without a version, and then `kotlinVersion` alone does not change the Kotlin compiler:

```gradle
buildscript {
  ext {
    kotlinVersion = "2.2.21"
  }
  dependencies {
    classpath("org.jetbrains.kotlin:kotlin-gradle-plugin:$kotlinVersion")
  }
}
```

With an older Kotlin, the build stops with `@anyline/tire-tread-react-native-module needs Kotlin 2.2 or later on Android`. For Expo apps, see [Expo](#expo).

### iOS

```sh
cd ios && pod install
```

The module ships the Anyline Tire Tread SDK: `pod install` downloads a prebuilt `AnylineTireTreadSdk.xcframework` from the Anyline CDN and checks it against a SHA-256 set in the module's podspec.

If your `Podfile` declares `pod 'AnylineTireTreadSdk'`, remove that line, since the module itself would supply the SDK.

#### iOS installation troubleshooting

Two things can go wrong because the SDK arrives during `pod install`.

**The framework is missing and `pod install` will not fetch it again.**

The plugin downloads the SDK from its podspec's `prepare_command`, and CocoaPods
runs that step only when it *installs* the plugin. Usually it doesn't: when
`Podfile.lock` and `ios/Pods/Manifest.lock` agree, CocoaPods reuses what it
already has. The xcframework also sits next to the plugin in `node_modules`,
outside `ios/Pods`, so CocoaPods never checks whether it is still there.

Delete the framework, or let a cleaning script remove it, and the next
`pod install` reports success while the build fails for a missing SDK.

Look for the plugin's line in the `pod install` output:

```
Using anyline-ttr-react-native (15.3.3)       skipped, nothing was fetched
Installing anyline-ttr-react-native (15.3.3)  ran, the framework is present
```

CocoaPods hides the download step's own output, so that line is the only
confirmation you get.

To force the reinstall, delete the manifest and run again:

```sh
rm -f ios/Pods/Manifest.lock
cd ios && pod install
```

Changing the plugin's version does the same thing, for the same reason: it makes
CocoaPods install the plugin instead of reusing it.

**`pod install` fails with a checksum mismatch.**

```
error: checksum mismatch for AnylineTireTreadSdk.xcframework <version>
```

A corrupted or truncated download is the usual cause, so first do a retry. A proxy that rewrites HTTPS responses may also trigger this. If the same issue re-occurs on a clean network, [contact Anyline support](https://anyline.com/support) with the version and both checksums from the error. Do not edit the pinned checksum to get around it: that is the check guaranteeing that you are building against the exact binary we published.

### Camera Permissions

The scan UI requires camera access. Configure permissions before calling `scan`.

**Android** — add to `AndroidManifest.xml`:
```xml
<uses-permission android:name="android.permission.CAMERA" />
```

**iOS** — add to `Info.plist`:
```xml
<key>NSCameraUsageDescription</key>
<string>Camera access is needed to scan tire tread depth.</string>
```

## Usage

> See the [`example/`](./example) app for a complete working integration.

Every API call returns a result object — promises never reject. Check `ok` to distinguish success from failure.

```typescript
import {
  initialize,
  scan,
  getResult,
  sendCommentFeedback,
  sendTreadDepthResultFeedback,
  sendTireIdFeedback,
  TreadResultRegion,
  type TireTreadConfig,
  type ScanOutcome,
  type TreadDepthResult,
} from '@anyline/tire-tread-react-native-module';
```

### 1. Initialize

Call once at app startup. Requires a valid Anyline license key.

```typescript
const init = await initialize('YOUR_LICENSE_KEY');
if (!init.ok) {
  // init.error.type is the category (LICENSE_ERROR, CONFIG_ERROR, NETWORK_ERROR, ...)
  // init.error.code is the specific detail (INVALID_LICENSE, NO_CONNECTION, ...)
  console.error(init.error.type, init.error.code, init.error.message);
  return;
}
```

You can pass an optional `InitOptions` object as the second argument:

```typescript
const init = await initialize('YOUR_LICENSE_KEY', {
  customTag: 'warehouse-scanner-3',   // optional tag to tell apart different devices (max 50 chars)
});
```

To receive the shoulder wear estimate (BETA) in your results, set `shoulderWearEnabled` (see [Shoulder Wear (BETA)](#shoulder-wear-beta)):

```typescript
const init = await initialize('YOUR_LICENSE_KEY', { shoulderWearEnabled: true });
```

### 2. Scan

Opens a full-screen camera UI. The user positions the phone near the tire and the SDK captures frames automatically.

```typescript
const config: TireTreadConfig = {
  uiConfig: {
    measurementSystem: 'Metric',
  },
};

const outcome: ScanOutcome = await scan(config);

switch (outcome.kind) {
  case 'ScanCompleted':
    console.log('Measurement UUID:', outcome.measurementUUID);
    break;
  case 'ScanAborted':
    // User closed the scanner
    return;
  case 'ScanFailed':
    console.error(outcome.error?.type, outcome.error?.code, outcome.error?.message);
    return;
}
```

#### Scan Outcomes

| `kind` | Meaning | Fields |
|--------|---------|--------|
| `ScanCompleted` | Frames captured and uploaded | `measurementUUID` |
| `ScanAborted` | User closed the scanner | `measurementUUID?` (present if session was created) |
| `ScanFailed` | Scan could not complete | `error`, `measurementUUID?` |

### 3. Get Results

Poll the backend for tread depth measurements. You can pass an optional timeout override in seconds if needed.

```typescript
const result = await getResult(outcome.measurementUUID!);
if (!result.ok) {
  console.error(result.error.type, result.error.code, result.error.message);
  return;
}

const { global, regions } = result.value;
console.log(`Global depth: ${global.value_mm} mm`);
for (const region of regions) {
  if (region.available) {
    console.log(`  Region: ${region.value_mm} mm (${region.value_inch_32nds}/32")`);
  }
}
```

### 4. Send Feedback

After reviewing results, you can submit corrections to improve future measurements.

```typescript
// Attach a comment
await sendCommentFeedback(measurementUUID, 'Tire was wet during scan');

// Submit corrected tread depth values, one region per scanned region, left to right.
// Build each region from the unit the user entered: only value_mm is sent.
await sendTreadDepthResultFeedback(measurementUUID, [
  TreadResultRegion.initMm(true, 5.2),
  TreadResultRegion.initInch(true, 0.19),
  TreadResultRegion.initInch32nds(true, 6),
]);

// Submit a tire identifier
await sendTireIdFeedback(measurementUUID, 'FL-001');

// BETA: submit corrected shoulder wear results (see "User Corrected Shoulder Wear")
await sendShoulderWearFeedback(measurementUUID, {
  left: { worn: true },
  right: { worn: false },
});
```

All feedback functions return `SdkResult<MeasurementInfo>`.

## API Reference

All functions are fully typed. Return types and error shapes are available via TypeScript autocompletion.

### Scan

- `initialize(licenseKey, options?)` — Initialize the SDK
- `scan(config?, options?)` — Open scanner, returns `ScanOutcome`
- `getResult(measurementUUID, timeout?)` — Fetch tread depth results

### Feedback

- `sendCommentFeedback(measurementUUID, comment)` — Attach a text comment to a measurement
- `sendTreadDepthResultFeedback(measurementUUID, treadResultRegions)` — Submit corrected tread depth values
- `TreadResultRegion.initMm(available, valueMm)`, `initInch(available, valueInch)`, `initInch32nds(available, valueInch32nds)`: build a region for `sendTreadDepthResultFeedback`. Only `value_mm` is sent, so a correction made by changing `value_inch` or `value_inch_32nds` on a result is lost; use these instead
- `sendTireIdFeedback(measurementUUID, tireId)` — Submit a corrected tire identifier
- `sendShoulderWearFeedback(measurementUUID, { left?, right? })`: BETA, submit corrected shoulder wear results

### Tire Sidewall (TSW)

- `TireSidewall.scan({ clientId, config?, onEvent? })` — Open the sidewall scanner, returns `TswScanOutcome`; `onEvent` receives the scan events
- `TireSidewall.isSupported()` — Check whether the device can run the sidewall scanner
- `TireSidewall.resolvePlayServices()` — Show the Play Services resolution dialog (Android only)

See [Tire Sidewall (TSW) Scanner](#tire-sidewall-tsw-scanner) for details.

### Utility

- `getSdkVersion()` — Native SDK version
- `getWrapperVersion()` — Module version

## Scan Configuration

Pass a `TireTreadConfig` object to `scan`. All fields are optional.

```typescript
const config: TireTreadConfig = {
  scanConfig: {
    // Only set tireWidth if you know the exact width in mm beforehand.
    // If omitted, the SDK will prompt the user to enter it before scanning.
    // Passing an incorrect value will reduce measurement accuracy.
    tireWidth: 225,
  },
  uiConfig: {
    measurementSystem: 'Metric',       // 'Metric' | 'Imperial'
  },
  additionalContext: {
    correlationId: 'fleet-inspection-42',
    tirePosition: { axle: 1, positionOnAxle: 1, side: 'Left' },
  },
};
```

Full configuration reference: [Scan Configuration](https://documentation.anyline.com/tiretreadsdk-component/latest/scan-configuration.html) | [Default UI](https://documentation.anyline.com/tiretreadsdk-component/latest/default-ui/overview.html)

## Error Handling

All errors follow a structured format with a `type` category and a specific `code`:

```typescript
interface SdkError {
  type: ErrorType;
  code: ErrorCode;
  message: string;
  debug?: Record<string, string>;
}
```

### Error Types and Codes

<details>
<summary><code>LICENSE_ERROR</code> — license validation failures</summary>

| Code | When |
|------|------|
| `INVALID_LICENSE` | License key is malformed or expired |
| `LICENSE_KEY_FORBIDDEN` | License not authorized for this app/bundle ID |
| `SDK_NOT_VERIFIED` | License verification failed (network or server issue) |

</details>

<details>
<summary><code>CONFIG_ERROR</code> — invalid configuration</summary>

| Code | When |
|------|------|
| `INVALID_ARGUMENT` | Invalid config value passed to an API call |
| `CAMERA_PERMISSION_DENIED` | Camera permission was denied at runtime |

</details>

<details>
<summary><code>NETWORK_ERROR</code> — connectivity issues</summary>

| Code | When |
|------|------|
| `NO_CONNECTION` | Device is offline or cannot reach Anyline servers |
| `UPLOAD_FAILED` | Frame upload to backend failed |
| `TIMEOUT` | Server did not respond within the timeout period |

</details>

<details>
<summary><code>SCAN_ERROR</code> — scan lifecycle failures</summary>

| Code | When |
|------|------|
| `SDK_NOT_INITIALIZED` | API called before `initialize` completed |
| `INITIALIZATION_FAILED` | SDK startup failed (missing permissions, resources) |
| `SESSION_CREATION_FAILED` | Backend rejected the scan session |
| `MEASUREMENT_ERROR` | Backend could not process the scan |
| `ALREADY_RUNNING` | A scan is already in progress |
| `PLAY_SERVICES_UNAVAILABLE` | Android: Google Play Services / on-device runtime unavailable (sidewall support check) |
| `INTERNAL_ERROR` | Unexpected native SDK error |
| `UNKNOWN_ERROR` | Unclassified error |

</details>

<details>
<summary><code>RESULT_ERROR</code> — result retrieval failures</summary>

| Code | When |
|------|------|
| `INVALID_UUID` | Measurement UUID not found |
| `RESULT_ERROR` | Failed to retrieve tread depth results |

</details>

## Result Structure

A successful `getResult` call returns a `TreadDepthResult`. Here's what you get back:

```typescript
// result.value: TreadDepthResult
{
  global: TreadResultRegion,        // overall tire depth
  regions: TreadResultRegion[],     // per-region measurements (typically 3)
  measurementInfo: {
    measurementUUID: string,
    status: MeasurementStatus,      // see below
    additionalContext?: {           // echoes back what you passed to scan()
      correlationId?: string,
      tirePosition?: { axle, positionOnAxle, side },
    },
  },
  measurementMetadata?: {
    movementDirection?: 'LeftToRight' | 'RightToLeft' | 'Unknown',
  },
}

// Each TreadResultRegion:
{
  available: boolean,               // false if this region couldn't be measured
  value_mm: number,                 // depth in millimeters
  value_inch: number,               // depth in inches, derived from value_mm
  value_inch_32nds: number,         // depth in 32nds of an inch, derived from value_mm
  shoulder_wear?: {                 // BETA, first and last region only; see below
    worn: boolean,
  },
}

// MeasurementStatus:
'Unknown' | 'WaitingForImages' | 'Processing'
  | 'ResultReady' | 'ResultAndReportReady'
  | 'Completed' | 'Aborted' | 'Failed'
```

## Shoulder Wear (BETA)

> Shoulder wear is a BETA feature. Its shape may change in a future release. The value is an automated estimate from the scan images, not a guaranteed assessment of the tire's condition.

To receive it, pass `shoulderWearEnabled: true` to `initialize`. It is off by default and applies to every result fetched after that initialization; to change it, call `initialize` again.

The first and the last `TreadResultRegion` in `regions` then carry a `shoulder_wear`, an estimate of whether the tire shoulder next to that region is worn:

- `shoulder_wear.worn`: `true` if the shoulder is probably worn, `false` if it is probably not.
- `shoulder_wear` is absent on the middle regions and on `global`.
- `shoulder_wear` is also absent when `shoulderWearEnabled` is not set, or when there is no estimate for the measurement.

```typescript
const { regions } = result.value;
const leftShoulderWorn = regions[0]?.shoulder_wear?.worn;
const rightShoulderWorn = regions[regions.length - 1]?.shoulder_wear?.worn;
```

### User Corrected Shoulder Wear

To send user corrected shoulder wear results, use `sendShoulderWearFeedback`. It takes the measurement UUID and an object with `left` and `right`. It works whether or not `shoulderWearEnabled` is set.

Send the state the user sees, the same way as for the tread depth values:

- For a side the user corrected, pass `{ worn: ... }` with the user's correction.
- For a side the user did not change, pass the `shoulder_wear` from the result: the first region for `left`, the last region for `right`.
- Leave a side out (or pass `null`) only when there is neither an estimate nor a correction for it.

> **Important:** At least one side is required. With no side, the result is an error with the code `INVALID_ARGUMENT`. Each call replaces the shoulder wear feedback sent before for the same measurement, so a side left out clears an earlier correction for that side.

```typescript
const res = await sendShoulderWearFeedback(measurementUUID, {
  left: { worn: true },
  right: regions[regions.length - 1]?.shoulder_wear,
});
if (!res.ok) {
  console.warn(res.error.code, res.error.message);
}
```

## Tire Sidewall (TSW) Scanner

The Tire Sidewall scanner is a **standalone** scanner that captures a single tire
sidewall image on-device, uploads it to the Anyline cloud, and returns the result
synchronously. It is independent of tread-depth scanning:

- It does **not** require `initialize()`.
- It is authed by a separate cloud **`clientId`** (provided by Anyline), not the
  TTR license key.

```typescript
import { TireSidewall } from '@anyline/tire-tread-react-native-module';

// 1. (Optional) Check device support — does not require initialization.
const support = await TireSidewall.isSupported();
if (!support.supported) {
  if (support.userResolvable) {
    await TireSidewall.resolvePlayServices(); // Android only; no-op on iOS
  }
  return;
}

// 2. Scan.
const outcome = await TireSidewall.scan({
  clientId: 'YOUR_SIDEWALL_CLIENT_ID',
  config: {
    correlationId: 'c0ffee00-c0ff-4ee0-b0ba-c0ffee0000ff', // optional, v4 UUID
    texts: { alignTire: 'Align the tire' },                 // optional UI overrides
  },
});

// 3. Handle the outcome.
switch (outcome.kind) {
  case 'completed':
    // outcome.resultJson  — raw cloud JSON (parse in your app)
    // outcome.imageBase64 — captured JPEG, base64 (no data-URI prefix)
    // outcome.lighting    — 'Dark' | 'Bright' | 'Good' | null
    break;
  case 'aborted':
    // user dismissed the scanner before capture
    break;
  case 'failed':
    // outcome.error: SdkError
    break;
}
```

Render the captured image directly from the base64 payload:

```tsx
<Image source={{ uri: `data:image/jpeg;base64,${outcome.imageBase64}` }} />
```

### Scan events (optional)

Pass `onEvent` to follow the scan while it runs. Each event has a `type`; compare it against `TswScanEventType`:

- `TswScanEventType.CameraStarted`: the camera shows its first frame. Sent at most once, and not sent when the scanner closes before the camera starts.
- `TswScanEventType.ScannerClosed`: the scanner is gone and the camera is released. Sent exactly once for every scan that opened the scanner, also when the scan was aborted or failed. From here on you can navigate or open the camera again, for example to start another scan.

`ScannerClosed` says nothing about the reading: that is still the outcome `TireSidewall.scan` resolves with, which can arrive before or after `ScannerClosed`. A scan that is refused before the scanner opens (for example with `ALREADY_RUNNING`) sends no events.

New event types may be added in later versions, so keep a `default` branch:

```typescript
import { TireSidewall, TswScanEventType } from '@anyline/tire-tread-react-native-module';

const outcome = await TireSidewall.scan({
  clientId: 'YOUR_SIDEWALL_CLIENT_ID',
  onEvent: (event) => {
    switch (event.type) {
      case TswScanEventType.CameraStarted:
        hideLoading();
        break;
      case TswScanEventType.ScannerClosed:
        // The camera is free: start the next scan, also one that uses the camera.
        startNextScan();
        break;
      default:
        // Newer versions may add events.
        break;
    }
  },
});
```

Without `onEvent`, `TireSidewall.scan` behaves as before: a second scan is accepted only once the first one's outcome has arrived.

### Configuration (`TireSidewallConfig`)

| Field | Type | Notes |
|-------|------|-------|
| `correlationId` | `string?` | Correlates scans across Anyline products. Must be a **v4 UUID** when set; an invalid value fails the scan with `INVALID_UUID`. |
| `texts` | `TireSidewallTexts?` | Optional overrides for the scanner overlay strings. Omit a field to keep the SDK default. |

### Outcome (`TswScanOutcome`)

| `kind` | Fields |
|--------|--------|
| `'completed'` | `resultJson: string`, `imageBase64: string`, `lighting: 'Dark' \| 'Bright' \| 'Good' \| null` |
| `'aborted'` | — |
| `'failed'` | `error?: SdkError` |

### Sidewall-specific error codes

In addition to the shared codes (see [Error Handling](#error-handling)), a sidewall
scan can return:

| Code | When |
|------|------|
| `INVALID_UUID` | `correlationId` is not a valid v4 UUID |
| `PLAY_SERVICES_UNAVAILABLE` | Android: Google Play Services / on-device runtime is missing (may be user-resolvable) |
| `CAMERA_PERMISSION_DENIED` | Camera permission was denied at runtime |

## Troubleshooting

<details>
<summary>Camera permission denied at runtime</summary>

Request camera permission before calling `scan`. On iOS, the first call triggers the system prompt. On Android, use `PermissionsAndroid.request()` or a library like `react-native-permissions`.
</details>

<details>
<summary>Scan fails immediately with <code>INITIALIZATION_FAILED</code></summary>

Ensure `initialize` completed with `ok: true` before scanning. Check that the device has autofocus — tablets and some low-end devices without autofocus are not supported.
</details>

<details>
<summary><code>NO_CONNECTION</code> or <code>TIMEOUT</code> during result retrieval</summary>

The SDK uploads frames and retrieves results over HTTPS. Verify the device has a stable internet connection and can reach `anyline.com` endpoints. Increase the timeout if processing takes longer than expected.
</details>

<details>
<summary><code>LICENSE_KEY_FORBIDDEN</code> on one platform but not the other</summary>

License keys are bound to app identifiers. Verify the bundle ID (iOS) and application ID (Android) match what was configured in your Anyline account.
</details>

<details>
<summary>Android build fails: "Could not resolve io.anyline.tiretread.sdk"</summary>

The Anyline Maven repository is not in your Gradle config. Add `maven { url "https://europe-maven.pkg.dev/anyline-ttr-sdk/maven" }` to your repositories block.
</details>

<details>
<summary>iOS build fails: pod not found</summary>

Run `pod repo update` then `pod install` again. Ensure your Podfile's platform is set to iOS 15.0 or higher.
</details>

## Expo

This module includes an Expo config plugin that automatically:

- adds `NSCameraUsageDescription` to your iOS `Info.plist`
- adds `CAMERA` permission to your Android `AndroidManifest.xml`
- adds the Anyline Android Maven repository to the project repositories
- makes the Kotlin Gradle plugin follow `android.kotlinVersion`, and stops the build with a clear message when the Kotlin version is older than 2.2

```json
{
  "plugins": [
    "@anyline/tire-tread-react-native-module"
  ]
}
```

The module needs Kotlin 2.2 or later on Android. Set it with [`expo-build-properties`](https://docs.expo.dev/versions/latest/sdk/build-properties/):

```json
{
  "plugins": [
    "@anyline/tire-tread-react-native-module",
    ["expo-build-properties", { "android": { "kotlinVersion": "2.2.20" } }]
  ]
}
```

Use a Kotlin version of 2.2 or later that your Expo SDK supports:

- **Expo SDK 53**: 2.2.0, 2.2.10, 2.2.20 or 2.2.21. The config plugin sets the matching KSP version, which Expo SDK 53 does not know for Kotlin 2.2.
- **Expo SDK 54**: 2.2.0, 2.2.10 or 2.2.20.
- **Expo SDK 55**: 2.2.0, 2.2.10, 2.2.20, 2.2.21, 2.3.0 or 2.3.1. Also update `react-native-gesture-handler` to 2.33.1 or later; the version Expo SDK 55 installs does not compile with Kotlin 2.2.

> **Note:** This module uses native code and is not compatible with Expo Go. You must use a [development build](https://docs.expo.dev/develop/development-builds/introduction/) (`npx expo run:android` / `npx expo run:ios`).

## Support

For issues or questions, open a support request at the [Anyline Helpdesk](https://support.anyline.com).

## License

See [LICENSE.md](./LICENSE.md) for licensing information.
