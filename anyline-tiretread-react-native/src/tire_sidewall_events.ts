import type { TswScanOutcome } from './generated/tire_sidewall';

/**
 * Wire names shared with the native modules. Kept in one place per language:
 * `SidewallEventConstants` in Kotlin and in Swift.
 */
export const SidewallEventWire = {
  /** The one native event that carries every sidewall scan event. */
  EVENT_NAME: 'AnylineTswScanEvent',
  KEY_SCAN_ID: 'scanId',
  KEY_TYPE: 'type',
  /** Outcome key: `true` when the plugin refused the scan before a scanner opened. */
  OUTCOME_REFUSED: 'refused',
} as const;

/**
 * Types of {@link TswScanEvent}. Compare `event.type` against these values,
 * not against string literals.
 *
 * New types may be added in later versions, so keep a `default` branch when
 * you switch over `event.type`.
 */
export const TswScanEventType = {
  /**
   * The scanner's camera delivered its first frame. Sent at most once per
   * scan, always before `ScannerClosed`, and not sent when the camera never
   * starts (for example, when the user closes the scanner first).
   */
  CameraStarted: 'cameraStarted',
  /**
   * The scanner is completely finished with the screen and the camera: its
   * screen is gone and the camera is released. Sent exactly once for every
   * scan that presented a scanner, also when the scan was aborted or failed.
   * From here on it is safe to navigate or to open the camera again, for
   * example for another scan. Says nothing about the reading: that is the
   * outcome `TireSidewall.scan` resolves with, which can arrive before or
   * after this event.
   */
  ScannerClosed: 'scannerClosed',
} as const;

/** One of the {@link TswScanEventType} values known to this version. */
export type KnownTswScanEventType =
  (typeof TswScanEventType)[keyof typeof TswScanEventType];

/**
 * An event from a running sidewall scan, delivered to the `onEvent` callback
 * of `TireSidewall.scan`. `type` is one of {@link TswScanEventType}; the type
 * stays open to values added in later versions.
 */
export interface TswScanEvent {
  type: KnownTswScanEventType | (string & {});
}

type EventCallback = (event: TswScanEvent) => void;

type NativeEventPayload = { [key: string]: unknown };

const knownTypes: ReadonlySet<string> = new Set(
  Object.values(TswScanEventType)
);

/**
 * Routes native sidewall events to the `onEvent` of the scan they belong to.
 *
 * The native subscription is created on first use and never removed, so a
 * scan started from `ScannerClosed` cannot take it away from the scan that is
 * still delivering events. A scan's callback is dropped on its
 * `ScannerClosed`, or with its outcome when the scan was refused before a
 * scanner opened.
 */
export class TswScanEventRouter {
  private readonly callbacks = new Map<number, EventCallback>();
  private lastScanId = 0;
  private subscribed = false;

  constructor(
    private readonly subscribe: (
      listener: (payload: NativeEventPayload) => void
    ) => void
  ) {}

  /** Registers `onEvent` for a new scan and returns the scan id to send. */
  register(onEvent: EventCallback): number {
    if (!this.subscribed) {
      this.subscribed = true;
      this.subscribe((payload) => this.dispatch(payload));
    }
    const scanId = ++this.lastScanId;
    this.callbacks.set(scanId, onEvent);
    return scanId;
  }

  /** Drops the callback if the outcome says no scanner was presented. */
  settle(scanId: number, outcome: TswScanOutcome | null | undefined): void {
    if (outcome == null || wasRefused(outcome)) {
      this.callbacks.delete(scanId);
    }
  }

  /** Drops the callback of a scan whose native call failed. */
  drop(scanId: number): void {
    this.callbacks.delete(scanId);
  }

  private dispatch(payload: NativeEventPayload): void {
    const scanId = payload[SidewallEventWire.KEY_SCAN_ID];
    const type = payload[SidewallEventWire.KEY_TYPE];
    if (typeof scanId !== 'number' || typeof type !== 'string') return;
    const callback = this.callbacks.get(scanId);
    if (!callback) return;
    // ScannerClosed is the last event of a scan.
    if (type === TswScanEventType.ScannerClosed) {
      this.callbacks.delete(scanId);
    }
    // An event type this version does not know is ignored.
    if (!knownTypes.has(type)) return;
    callback({ type });
  }
}

/**
 * Whether the scan ended before a scanner was presented, so no event follows:
 * the plugin refused it, or the SDK did (one already running, or an invalid
 * correlation ID, both checked before the scanner opens).
 */
function wasRefused(outcome: TswScanOutcome): boolean {
  if (
    (outcome as unknown as Record<string, unknown>)[
      SidewallEventWire.OUTCOME_REFUSED
    ] === true
  ) {
    return true;
  }
  if (outcome.kind !== 'failed') return false;
  const code = outcome.error?.code;
  return code === 'ALREADY_RUNNING' || code === 'INVALID_UUID';
}
