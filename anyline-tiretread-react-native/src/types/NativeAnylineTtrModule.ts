import type { Heatmap } from '../generated/heatmap_payload';
import type {
  MeasurementInfo,
  TreadDepthResult,
  TreadDepthFeedbackRegion,
} from '../generated/result_payload';
import type { ScanOutcome } from '../generated/scan_outcome';
import type { SdkResult } from '../generated/sdk_result';
import type {
  TswScanOutcome,
  TireSidewallSupport,
} from '../generated/tire_sidewall';

type InitializeArgs = {
  licenseKey: string;
  customTag: string | null;
  uploadTimeoutMillis: number | null;
  shoulderWearEnabled: boolean | null;
};

type ScanArgs = {
  configJson: string | null;
  optionsJson: string | null;
};

type ResultArgs = {
  measurementUUID: string;
  timeoutSeconds: number | null;
};

type CommentFeedbackArgs = {
  measurementUUID: string;
  comment: string;
};

type TreadDepthFeedbackArgs = {
  measurementUUID: string;
  treadResultRegions: TreadDepthFeedbackRegion[];
};

type ShoulderWearFeedbackArgs = {
  measurementUUID: string;
  leftWorn: boolean | null;
  rightWorn: boolean | null;
};

type TireIdFeedbackArgs = {
  measurementUUID: string;
  tireId: string;
};

type TireSidewallScanArgs = {
  clientId: string;
  configJson: string | null;
  /** Set only when the caller passed onEvent; native echoes it on every event. */
  scanId?: number;
};

export interface Spec {
  initialize(options: InitializeArgs): Promise<SdkResult<null>>;
  isDeviceSupported(): Promise<SdkResult<boolean>>;
  scan(options: ScanArgs): Promise<ScanOutcome>;
  getResult(options: ResultArgs): Promise<SdkResult<TreadDepthResult>>;
  getHeatmap(options: ResultArgs): Promise<SdkResult<Heatmap>>;
  setTestingConfig(options: Object): Promise<void>;
  clearTestingConfig(): Promise<void>;
  sendCommentFeedback(
    options: CommentFeedbackArgs
  ): Promise<SdkResult<MeasurementInfo>>;
  sendTreadDepthResultFeedback(
    options: TreadDepthFeedbackArgs
  ): Promise<SdkResult<MeasurementInfo>>;
  sendShoulderWearFeedback(
    options: ShoulderWearFeedbackArgs
  ): Promise<SdkResult<MeasurementInfo>>;
  sendTireIdFeedback(
    options: TireIdFeedbackArgs
  ): Promise<SdkResult<MeasurementInfo>>;
  getSdkVersion(): Promise<string>;
  getWrapperVersion(): Promise<string>;
  tireSidewallScan(options: TireSidewallScanArgs): Promise<TswScanOutcome>;
  tireSidewallIsSupported(): Promise<TireSidewallSupport>;
  tireSidewallResolvePlayServices(): Promise<void>;
  // Required by NativeEventEmitter for the sidewall scan events.
  addListener(eventName: string): void;
  removeListeners(count: number): void;
}
