package com.anyline.ttr.reactnative

/**
 * Wire names of the sidewall scan events, shared with `SidewallEventWire` and
 * `TswScanEventType` in `src/tire_sidewall_events.ts` and with
 * `SidewallEventConstants` on iOS.
 */
internal object SidewallEventConstants {
  /** The one native event that carries every sidewall scan event. */
  const val EVENT_NAME = "AnylineTswScanEvent"
  /** Scan option set only when the JS caller passed onEvent; echoed on every event. */
  const val OPTION_SCAN_ID = "scanId"
  const val KEY_SCAN_ID = "scanId"
  const val KEY_TYPE = "type"
  const val TYPE_CAMERA_STARTED = "cameraStarted"
  const val TYPE_SCANNER_CLOSED = "scannerClosed"
}
