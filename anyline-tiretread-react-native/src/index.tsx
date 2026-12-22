import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import type { Spec } from './types/NativeAnylineTtrModule';
import {
  SidewallEventWire,
  TswScanEventRouter,
  type TswScanEvent,
} from './tire_sidewall_events';

const NativeAnylineTtrModule =
  NativeModules.AnylineTtrMobileWrapperReactNative as Spec | undefined;

if (!NativeAnylineTtrModule) {
  throw new Error(
    'The native module AnylineTtrMobileWrapperReactNative is not available. ' +
      'This could be because:\n' +
      '- You have not run "pod install" after installing the package\n' +
      '- You need to rebuild the native project (npx react-native run-android / run-ios)\n' +
      '- The native project has not picked up React Native autolinking yet; try reinstalling dependencies and rebuilding the app\n' +
      Platform.select({
        ios: '- You are running in Expo Go which does not support native modules (use a dev client instead)\n',
        default: '',
      })
  );
}

import type { Heatmap } from './generated/heatmap_payload';
import type { InitOptions } from './generated/init_options';
import type {
  TreadDepthResult,
  ShoulderWear,
  TreadDepthFeedbackRegion,
  MeasurementInfo,
  MeasurementMetadata,
  MovementDirection,
  MeasurementStatus,
} from './generated/result_payload';
import type {
  ScanOutcome,
  CompletedOutcome,
  AbortedOutcome,
  FailedOutcome,
  SdkError,
  ErrorCode,
  ErrorType,
} from './generated/scan_outcome';
import type { ScanOptions } from './generated/scan_options';
import type { SdkResult } from './generated/sdk_result';
import type {
  TireTreadConfig,
  UIConfig,
  AdditionalContext,
  TirePosition,
  TireSide,
  MeasurementSystem,
  Appearance,
  ScanSpeed,
  DistanceIndicatorConfig,
  FocusPointTooltipConfig,
  TapToStartScanningTooltipConfig,
  UploadViewConfig,
  OrientationWarningConfig,
  TireWidthInputConfig,
  TireWidthRange,
  MissingPermissionConfig,
  ScanConfig,
  HeatmapStyle,
} from './generated/tire_tread_config';
import type {
  TireSidewallConfig,
  TireSidewallSupport,
  TswScanOutcome,
} from './generated/tire_sidewall';

export type { Heatmap };

export type { InitOptions };

export { TreadResultRegion } from './tread_result_region';

export type {
  TreadDepthResult,
  ShoulderWear,
  TreadDepthFeedbackRegion,
  MeasurementInfo,
  MeasurementMetadata,
  MeasurementStatus,
  MovementDirection,
};

export type {
  ScanOutcome,
  CompletedOutcome,
  AbortedOutcome,
  FailedOutcome,
  SdkError,
  ErrorCode,
  ErrorType,
};

export type { SdkResult };

export type { ScanOptions };

export type {
  TireTreadConfig,
  UIConfig,
  AdditionalContext,
  TirePosition,
  TireSide,
  MeasurementSystem,
  Appearance,
  ScanSpeed,
  DistanceIndicatorConfig,
  FocusPointTooltipConfig,
  TapToStartScanningTooltipConfig,
  UploadViewConfig,
  OrientationWarningConfig,
  TireWidthInputConfig,
  TireWidthRange,
  MissingPermissionConfig,
  ScanConfig,
  HeatmapStyle,
};

export type {
  EnvironmentLighting,
  TireSidewallTexts,
  TireSidewallConfig,
  TireSidewallSupport,
  TswScanOutcome,
  TswScanCompleted,
  TswScanAborted,
  TswScanFailed,
} from './generated/tire_sidewall';
export { TswScanEventType } from './tire_sidewall_events';
export type {
  TswScanEvent,
  KnownTswScanEventType,
} from './tire_sidewall_events';

const AnylineTtrMobileWrapperReactNative = NativeAnylineTtrModule;

// One subscription to the native sidewall event, created on the first scan
// that passes onEvent and never removed (see TswScanEventRouter).
const sidewallEvents = new TswScanEventRouter((listener) => {
  new NativeEventEmitter(
    NativeModules.AnylineTtrMobileWrapperReactNative
  ).addListener(SidewallEventWire.EVENT_NAME, listener);
});

export function isDeviceSupported(): Promise<SdkResult<boolean>> {
  return AnylineTtrMobileWrapperReactNative.isDeviceSupported();
}

export function initialize(
  licenseKey: string,
  options?: InitOptions | null
): Promise<SdkResult<null>> {
  return AnylineTtrMobileWrapperReactNative.initialize({
    licenseKey,
    customTag: options?.customTag ?? null,
    uploadTimeoutMillis: options?.uploadTimeoutMillis ?? null,
    shoulderWearEnabled: options?.shoulderWearEnabled ?? null,
  });
}

export function scan(
  config?: TireTreadConfig | null,
  options?: ScanOptions | null
): Promise<ScanOutcome> {
  return AnylineTtrMobileWrapperReactNative.scan({
    configJson: config == null ? null : JSON.stringify(config),
    optionsJson: options ? JSON.stringify(options) : null,
  });
}

export function getResult(
  measurementUUID: string,
  timeoutSeconds?: number
): Promise<SdkResult<TreadDepthResult>> {
  return AnylineTtrMobileWrapperReactNative.getResult({
    measurementUUID,
    timeoutSeconds: timeoutSeconds ?? null,
  });
}

export function getHeatmap(
  measurementUUID: string,
  timeoutSeconds?: number
): Promise<SdkResult<Heatmap>> {
  return AnylineTtrMobileWrapperReactNative.getHeatmap({
    measurementUUID,
    timeoutSeconds: timeoutSeconds ?? null,
  });
}

export function setTestingConfig(
  config: Record<string, unknown>
): Promise<void> {
  return AnylineTtrMobileWrapperReactNative.setTestingConfig(config);
}

export function clearTestingConfig(): Promise<void> {
  return AnylineTtrMobileWrapperReactNative.clearTestingConfig();
}

export function sendCommentFeedback(
  measurementUUID: string,
  comment: string
): Promise<SdkResult<MeasurementInfo>> {
  return AnylineTtrMobileWrapperReactNative.sendCommentFeedback({
    measurementUUID,
    comment,
  });
}

/**
 * Sends the user corrected tread depth of each region, ordered from left to
 * right. Only `available` and `value_mm` are sent: build the regions with
 * `TreadResultRegion.initMm`, `initInch` or `initInch32nds`, which set
 * `value_mm` from the unit the user entered.
 */
export function sendTreadDepthResultFeedback(
  measurementUUID: string,
  treadResultRegions: TreadDepthFeedbackRegion[]
): Promise<SdkResult<MeasurementInfo>> {
  return AnylineTtrMobileWrapperReactNative.sendTreadDepthResultFeedback({
    measurementUUID,
    treadResultRegions,
  });
}

/**
 * BETA: Sends the user corrected shoulder wear results for a measurement.
 *
 * Send the state the user sees: for a side the user did not change, pass the
 * `shoulder_wear` estimate from the result (the first region for `left`, the
 * last region for `right`). Leave a side out (or pass `null`) only when there
 * is neither an estimate nor a correction for it. At least one side is
 * required; with no side the result is an error with code `INVALID_ARGUMENT`.
 *
 * Each call replaces the shoulder wear feedback sent before for the same
 * measurement, so a side left out clears an earlier correction for that side.
 * Works whether or not `shoulderWearEnabled` was set on `initialize`.
 */
export function sendShoulderWearFeedback(
  measurementUUID: string,
  shoulderWear: {
    left?: ShoulderWear | null;
    right?: ShoulderWear | null;
  }
): Promise<SdkResult<MeasurementInfo>> {
  return AnylineTtrMobileWrapperReactNative.sendShoulderWearFeedback({
    measurementUUID,
    leftWorn: shoulderWear.left?.worn ?? null,
    rightWorn: shoulderWear.right?.worn ?? null,
  });
}

export function sendTireIdFeedback(
  measurementUUID: string,
  tireId: string
): Promise<SdkResult<MeasurementInfo>> {
  return AnylineTtrMobileWrapperReactNative.sendTireIdFeedback({
    measurementUUID,
    tireId,
  });
}

export function getSdkVersion(): Promise<string> {
  return AnylineTtrMobileWrapperReactNative.getSdkVersion();
}

export function getWrapperVersion(): Promise<string> {
  return AnylineTtrMobileWrapperReactNative.getWrapperVersion();
}

/**
 * Tire Sidewall (TSW) scanner — a standalone, on-device scanner that captures a
 * single tire sidewall image, uploads it to the Anyline cloud, and returns the
 * result synchronously.
 *
 * It is independent of tread-depth scanning: it does not require
 * {@link initialize} and is authed by a separate cloud API `clientId` rather
 * than the TTR license key.
 */
export const TireSidewall = {
  /**
   * Launches the sidewall scanner and resolves with the {@link TswScanOutcome}
   * once the user completes, aborts, or the scan fails. `clientId` is the
   * Anyline-provided cloud API client ID for the sidewall service.
   *
   * `onEvent` is optional and receives the scan's {@link TswScanEvent}s:
   * `TswScanEventType.CameraStarted` when the camera shows its first frame,
   * and `TswScanEventType.ScannerClosed` once the scanner is gone and the
   * camera is released. Starting another scan from `ScannerClosed` is
   * supported. The promise can resolve before or after `ScannerClosed`. A
   * refused scan (for example, one already running) sends no events. New
   * event types may be added, so keep a `default` branch when you switch over
   * `event.type`.
   */
  async scan(args: {
    clientId: string;
    config?: TireSidewallConfig | null;
    onEvent?: (event: TswScanEvent) => void;
  }): Promise<TswScanOutcome> {
    const scanId = args.onEvent ? sidewallEvents.register(args.onEvent) : null;
    const options = {
      clientId: args.clientId,
      configJson: args.config ? JSON.stringify(args.config) : null,
      ...(scanId != null ? { scanId } : {}),
    };
    if (scanId == null) {
      return AnylineTtrMobileWrapperReactNative.tireSidewallScan(options);
    }
    let outcome: TswScanOutcome;
    try {
      outcome =
        await AnylineTtrMobileWrapperReactNative.tireSidewallScan(options);
    } catch (error) {
      sidewallEvents.drop(scanId);
      throw error;
    }
    sidewallEvents.settle(scanId, outcome);
    return outcome;
  },

  /**
   * Reports whether the device can run the sidewall scanner. On Android this
   * checks Google Play Services and the on-device runtime; on iOS it is always
   * supported. Does not require SDK initialization.
   */
  isSupported(): Promise<TireSidewallSupport> {
    return AnylineTtrMobileWrapperReactNative.tireSidewallIsSupported();
  },

  /**
   * Shows the Google Play Services resolution dialog after a user-resolvable
   * {@link isSupported} failure (Android only; a no-op on iOS).
   */
  resolvePlayServices(): Promise<void> {
    return AnylineTtrMobileWrapperReactNative.tireSidewallResolvePlayServices();
  },
};
