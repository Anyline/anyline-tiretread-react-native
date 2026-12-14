package com.anyline.ttr.reactnative

import android.content.Context
import android.util.Base64
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.JavaOnlyArray
import com.facebook.react.bridge.JavaOnlyMap
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.WritableMap
import io.anyline.tiretread.sdk.api.AbortedOutcome
import io.anyline.tiretread.sdk.api.ErrorCode
import io.anyline.tiretread.sdk.api.InitOptions
import io.anyline.tiretread.sdk.api.ScanOutcome
import io.anyline.tiretread.sdk.api.SdkError
import io.anyline.tiretread.sdk.api.SdkResult
import io.anyline.tiretread.sdk.api.EnvironmentLighting
import io.anyline.tiretread.sdk.api.TswScanEvent
import io.anyline.tiretread.sdk.api.TswScanMetadata
import io.anyline.tiretread.sdk.api.TswScanResult
import io.anyline.tiretread.sdk.api.TswSupportStatus
import io.anyline.tiretread.sdk.types.Heatmap
import io.anyline.tiretread.sdk.types.MeasurementInfo
import io.anyline.tiretread.sdk.types.ShoulderWear
import io.anyline.tiretread.sdk.types.TreadDepthResult
import io.anyline.tiretread.sdk.types.TreadResultRegion
import io.anyline.tiretread.sdk.types.WrapperInfo
import io.mockk.every
import io.mockk.mockk
import io.mockk.mockkStatic
import io.mockk.unmockkAll
import org.junit.After
import org.junit.Before
import org.junit.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

private class FakeRuntime : TTRRuntimeProtocol {
  override val sdkVersion: String = "15.0.1"

  var nextInit: SdkResult<Unit> = SdkResult.Ok(Unit)
  var nextResult: SdkResult<TreadDepthResult> = SdkResult.Err(
    SdkError(code = ErrorCode.INTERNAL_ERROR, message = "not configured")
  )
  var nextHeatmap: SdkResult<Heatmap> = SdkResult.Err(
    SdkError(code = ErrorCode.INTERNAL_ERROR, message = "not configured")
  )
  var nextCommentFeedback: SdkResult<MeasurementInfo> = SdkResult.Err(
    SdkError(code = ErrorCode.INTERNAL_ERROR, message = "not configured")
  )
  var nextTreadDepthFeedback: SdkResult<MeasurementInfo> = SdkResult.Err(
    SdkError(code = ErrorCode.INTERNAL_ERROR, message = "not configured")
  )
  var nextTireIdFeedback: SdkResult<MeasurementInfo> = SdkResult.Err(
    SdkError(code = ErrorCode.INTERNAL_ERROR, message = "not configured")
  )
  var nextShoulderWearFeedback: SdkResult<MeasurementInfo> = SdkResult.Err(
    SdkError(code = ErrorCode.INTERNAL_ERROR, message = "not configured")
  )

  var lastInitLicenseKey: String? = null
  var lastInitCustomTag: String? = null
  var lastInitWrapperVersion: String? = null
  var lastInitShoulderWearEnabled: Boolean? = null
  var lastGetResultUuid: String? = null
  var lastGetResultTimeout: Int? = null
  var lastGetHeatmapUuid: String? = null
  var lastGetHeatmapTimeout: Int? = null
  var lastCommentUuid: String? = null
  var lastCommentText: String? = null
  var lastTireIdUuid: String? = null
  var lastTireIdText: String? = null
  var lastTreadDepthResultUuid: String? = null
  var lastTreadDepthRegions: List<TreadResultRegion>? = null
  var lastShoulderWearUuid: String? = null
  var lastShoulderWearLeft: ShoulderWear? = null
  var lastShoulderWearRight: ShoulderWear? = null

  override fun initialize(
    licenseKey: String,
    options: InitOptions,
    onComplete: (SdkResult<Unit>) -> Unit,
  ) {
    lastInitLicenseKey = licenseKey
    lastInitCustomTag = options.customTag
    lastInitWrapperVersion = (options.wrapperInfo as? WrapperInfo.ReactNative)?.version
    lastInitShoulderWearEnabled = options.shoulderWearEnabled
    onComplete(nextInit)
  }

  override fun getResult(
    measurementUUID: String,
    timeoutSeconds: Int?,
    onComplete: (SdkResult<TreadDepthResult>) -> Unit,
  ) {
    lastGetResultUuid = measurementUUID
    lastGetResultTimeout = timeoutSeconds
    onComplete(nextResult)
  }

  override fun getHeatmap(
    measurementUUID: String,
    timeoutSeconds: Int?,
    onComplete: (SdkResult<Heatmap>) -> Unit,
  ) {
    lastGetHeatmapUuid = measurementUUID
    lastGetHeatmapTimeout = timeoutSeconds
    onComplete(nextHeatmap)
  }

  override fun sendCommentFeedback(
    measurementUUID: String,
    comment: String,
    onComplete: (SdkResult<MeasurementInfo>) -> Unit,
  ) {
    lastCommentUuid = measurementUUID
    lastCommentText = comment
    onComplete(nextCommentFeedback)
  }

  override fun sendTreadDepthResultFeedback(
    measurementUUID: String,
    treadResultRegions: List<TreadResultRegion>,
    onComplete: (SdkResult<MeasurementInfo>) -> Unit,
  ) {
    lastTreadDepthResultUuid = measurementUUID
    lastTreadDepthRegions = treadResultRegions
    onComplete(nextTreadDepthFeedback)
  }

  override fun sendShoulderWearFeedback(
    measurementUUID: String,
    left: ShoulderWear?,
    right: ShoulderWear?,
    onComplete: (SdkResult<MeasurementInfo>) -> Unit,
  ) {
    lastShoulderWearUuid = measurementUUID
    lastShoulderWearLeft = left
    lastShoulderWearRight = right
    onComplete(nextShoulderWearFeedback)
  }

  override fun sendTireIdFeedback(
    measurementUUID: String,
    tireId: String,
    onComplete: (SdkResult<MeasurementInfo>) -> Unit,
  ) {
    lastTireIdUuid = measurementUUID
    lastTireIdText = tireId
    onComplete(nextTireIdFeedback)
  }
}

private class FakeScanner {
  var lastScanFrom: Context? = null
  var lastScanConfigJson: String? = null
  var scanCallCount: Int = 0
  var pendingScanCompletion: ((ScanOutcome) -> Unit)? = null

  fun scan(
    from: Context,
    configJson: String?,
    optionsJson: String?,
    completion: (ScanOutcome) -> Unit,
  ) {
    lastScanFrom = from
    lastScanConfigJson = configJson
    scanCallCount++
    pendingScanCompletion = completion
  }
}

private class FakeTestingBridge : TTRTestingBridgeProtocol {
  var lastSetJson: String? = null
  var clearCount: Int = 0

  override fun setTestingConfig(json: String) {
    lastSetJson = json
  }

  override fun clearTestingConfig() {
    clearCount += 1
  }
}

private class CapturingPromise : Promise {
  var resolvedValue: Any? = null
  var resolveCount: Int = 0
  var rejectedCode: String? = null
  var rejectedMessage: String? = null

  override fun resolve(value: Any?) {
    resolveCount += 1
    resolvedValue = value
  }

  override fun reject(code: String, message: String?) { rejectedCode = code; rejectedMessage = message }
  override fun reject(code: String, throwable: Throwable?) { rejectedCode = code }
  override fun reject(code: String, message: String?, throwable: Throwable?) { rejectedCode = code; rejectedMessage = message }
  override fun reject(throwable: Throwable) { rejectedCode = "ERROR" }
  override fun reject(throwable: Throwable, userInfo: WritableMap) { rejectedCode = "ERROR" }
  override fun reject(code: String, userInfo: WritableMap) { rejectedCode = code }
  override fun reject(code: String, throwable: Throwable?, userInfo: WritableMap) { rejectedCode = code }
  override fun reject(code: String, message: String?, userInfo: WritableMap) { rejectedCode = code; rejectedMessage = message }
  override fun reject(code: String?, message: String?, throwable: Throwable?, userInfo: WritableMap?) { rejectedCode = code; rejectedMessage = message }

  @Deprecated("Use reject(code, message)", ReplaceWith("reject(code, message)"))
  override fun reject(message: String) { rejectedMessage = message }
}

class TTRReactNativeModuleImplTest {

  private lateinit var impl: TTRReactNativeModuleImpl
  private lateinit var fakeRuntime: FakeRuntime
  private lateinit var fakeScanner: FakeScanner
  private lateinit var fakeTestingBridge: FakeTestingBridge

  @Before
  fun setUp() {
    mockkStatic(Arguments::class)
    every { Arguments.createMap() } answers { JavaOnlyMap() }
    every { Arguments.createArray() } answers { JavaOnlyArray() }

    val mockContext = mockk<ReactApplicationContext>(relaxed = true)
    every { mockContext.currentActivity } returns null
    every { mockContext.hasActiveCatalystInstance() } returns true
    every { mockContext.runOnJSQueueThread(any()) } answers {
      firstArg<Runnable>().run()
      true
    }

    fakeRuntime = FakeRuntime()
    fakeScanner = FakeScanner()
    fakeTestingBridge = FakeTestingBridge()
    impl = TTRReactNativeModuleImpl(mockContext, fakeTestingBridge)
    impl.runtime = fakeRuntime
    impl.runScan = fakeScanner::scan
  }

  @After
  fun tearDown() {
    impl.invalidate()
    unmockkAll()
  }

  @Test
  fun `scanner is non-null by default`() {
    val mockContext = mockk<ReactApplicationContext>(relaxed = true)
    every { mockContext.hasActiveCatalystInstance() } returns true
    every { mockContext.runOnJSQueueThread(any()) } answers {
      firstArg<Runnable>().run()
      true
    }

    val fresh = TTRReactNativeModuleImpl(mockContext)
    assertNotNull(fresh.runScan)
  }

  @Test
  fun `initialize forwards license customTag and wrapper version`() {
    val promise = CapturingPromise()
    val options = JavaOnlyMap().apply {
      putString("licenseKey", " license ")
      putString("customTag", " wrapper-tag ")
    }

    impl.initialize(options, promise)

    assertEquals("license", fakeRuntime.lastInitLicenseKey)
    assertEquals("wrapper-tag", fakeRuntime.lastInitCustomTag)
    assertEquals(BuildConfig.WRAPPER_VERSION, fakeRuntime.lastInitWrapperVersion)
    assertEquals(false, fakeRuntime.lastInitShoulderWearEnabled)
  }

  @Test
  fun `initialize forwards shoulderWearEnabled`() {
    val promise = CapturingPromise()
    val options = JavaOnlyMap().apply {
      putString("licenseKey", "license")
      putBoolean("shoulderWearEnabled", true)
    }

    impl.initialize(options, promise)

    assertEquals(true, fakeRuntime.lastInitShoulderWearEnabled)
  }

  @Test
  fun `getResult forwards uuid and explicit timeout`() {
    val promise = CapturingPromise()
    val options = JavaOnlyMap().apply {
      putString("measurementUUID", "abc-123")
      putInt("timeoutSeconds", 30)
    }

    impl.getResult(options, promise)

    assertEquals("abc-123", fakeRuntime.lastGetResultUuid)
    assertEquals(30, fakeRuntime.lastGetResultTimeout)
  }

  @Test
  fun `getResult delegates default timeout to sdk when omitted`() {
    val promise = CapturingPromise()
    val options = JavaOnlyMap().apply {
      putString("measurementUUID", "abc-123")
    }

    impl.getResult(options, promise)

    assertEquals("abc-123", fakeRuntime.lastGetResultUuid)
    assertNull(fakeRuntime.lastGetResultTimeout)
  }

  @Test
  fun `getHeatmap delegates default timeout to sdk when omitted`() {
    val promise = CapturingPromise()
    val options = JavaOnlyMap().apply {
      putString("measurementUUID", "hm-uuid")
    }

    impl.getHeatmap(options, promise)

    assertEquals("hm-uuid", fakeRuntime.lastGetHeatmapUuid)
    assertNull(fakeRuntime.lastGetHeatmapTimeout)
  }

  @Test
  fun `getHeatmap forwards explicit timeout`() {
    val promise = CapturingPromise()
    val options = JavaOnlyMap().apply {
      putString("measurementUUID", "hm-uuid")
      putInt("timeoutSeconds", 12)
    }

    impl.getHeatmap(options, promise)

    assertEquals("hm-uuid", fakeRuntime.lastGetHeatmapUuid)
    assertEquals(12, fakeRuntime.lastGetHeatmapTimeout)
  }

  @Test
  fun `sendCommentFeedback forwards uuid and comment`() {
    val promise = CapturingPromise()
    val options = JavaOnlyMap().apply {
      putString("measurementUUID", "feedback-uuid")
      putString("comment", "Great scan!")
    }

    impl.sendCommentFeedback(options, promise)

    waitFor { fakeRuntime.lastCommentUuid != null }
    assertEquals("feedback-uuid", fakeRuntime.lastCommentUuid)
    assertEquals("Great scan!", fakeRuntime.lastCommentText)
  }

  @Test
  fun `sendTireIdFeedback forwards uuid and tireId`() {
    val promise = CapturingPromise()
    val options = JavaOnlyMap().apply {
      putString("measurementUUID", "tire-uuid")
      putString("tireId", "TIRE-123")
    }

    impl.sendTireIdFeedback(options, promise)

    waitFor { fakeRuntime.lastTireIdUuid != null }
    assertEquals("tire-uuid", fakeRuntime.lastTireIdUuid)
    assertEquals("TIRE-123", fakeRuntime.lastTireIdText)
  }

  @Test
  fun `sendTreadDepthResultFeedback forwards resultUuid and regions`() {
    val promise = CapturingPromise()
    val regions = JavaOnlyArray().apply {
      pushMap(JavaOnlyMap().apply {
        putBoolean("available", true)
        putDouble("value_mm", 5.5)
      })
      pushMap(JavaOnlyMap().apply {
        putBoolean("available", false)
        putDouble("value_mm", 0.0)
      })
    }
    val options = JavaOnlyMap().apply {
      putString("measurementUUID", "result-uuid-456")
      putArray("treadResultRegions", regions)
    }

    impl.sendTreadDepthResultFeedback(options, promise)

    waitFor { fakeRuntime.lastTreadDepthResultUuid != null }
    assertEquals("result-uuid-456", fakeRuntime.lastTreadDepthResultUuid)
    assertNotNull(fakeRuntime.lastTreadDepthRegions)
    assertEquals(2, fakeRuntime.lastTreadDepthRegions!!.size)
    assertTrue(fakeRuntime.lastTreadDepthRegions!![0].isAvailable)
    assertEquals(5.5, fakeRuntime.lastTreadDepthRegions!![0].valueMm, 0.001)
  }

  @Test
  fun `sendShoulderWearFeedback forwards both sides`() {
    val promise = CapturingPromise()
    val options = JavaOnlyMap().apply {
      putString("measurementUUID", "shoulder-uuid")
      putBoolean("leftWorn", true)
      putBoolean("rightWorn", false)
    }

    impl.sendShoulderWearFeedback(options, promise)

    waitFor { fakeRuntime.lastShoulderWearUuid != null }
    assertEquals("shoulder-uuid", fakeRuntime.lastShoulderWearUuid)
    assertEquals(true, fakeRuntime.lastShoulderWearLeft?.isWorn)
    assertEquals(false, fakeRuntime.lastShoulderWearRight?.isWorn)
  }

  @Test
  fun `sendShoulderWearFeedback maps a null side to null`() {
    val promise = CapturingPromise()
    val options = JavaOnlyMap().apply {
      putString("measurementUUID", "shoulder-uuid")
      putNull("leftWorn")
      putBoolean("rightWorn", true)
    }

    impl.sendShoulderWearFeedback(options, promise)

    waitFor { fakeRuntime.lastShoulderWearUuid != null }
    assertNull(fakeRuntime.lastShoulderWearLeft)
    assertEquals(true, fakeRuntime.lastShoulderWearRight?.isWorn)
  }

  @Test
  fun `getResult err resolves with ok false`() {
    fakeRuntime.nextResult = SdkResult.Err(
      SdkError(code = ErrorCode.RESULT_ERROR, message = "Processing failed")
    )

    val promise = CapturingPromise()
    val options = JavaOnlyMap().apply {
      putString("measurementUUID", "err-uuid")
    }

    impl.getResult(options, promise)

    val map = promise.resolvedValue as WritableMap
    assertEquals(false, map.getBoolean("ok"))
    assertEquals("RESULT_ERROR", map.getMap("error")!!.getString("code"))
  }

  @Test
  fun `scan without activity delegates to sdk with context fallback`() {
    val promise = CapturingPromise()
    val options = JavaOnlyMap().apply {
      putString("configJson", "{}")
    }

    impl.scan(options, promise)

    assertEquals(1, fakeScanner.scanCallCount)
    assertEquals("{}", fakeScanner.lastScanConfigJson)
  }

  @Test
  fun `scan without configJson passes null to sdk`() {
    val promise = CapturingPromise()

    impl.scan(JavaOnlyMap(), promise)

    assertEquals(1, fakeScanner.scanCallCount)
    assertNull(fakeScanner.lastScanConfigJson)
  }

  @Test
  fun `scan already running returns already running error`() {
    impl.scan(JavaOnlyMap(), CapturingPromise())

    val secondPromise = CapturingPromise()
    impl.scan(JavaOnlyMap(), secondPromise)

    val map = secondPromise.resolvedValue as WritableMap
    assertEquals("ALREADY_RUNNING", map.getMap("error")!!.getString("code"))
    assertTrue(mapKeys(map).all { it in setOf("kind", "measurementUUID", "error") })
  }

  @Test
  fun `scan completion resolves only once even if sdk callback repeats`() {
    val promise = CapturingPromise()

    impl.scan(JavaOnlyMap(), promise)

    val completion = fakeScanner.pendingScanCompletion
    assertNotNull(completion)

    completion.invoke(
      AbortedOutcome(measurementUUID = "measurement-1")
    )
    completion.invoke(
      AbortedOutcome(measurementUUID = "measurement-2")
    )

    assertEquals(1, promise.resolveCount)
    val map = promise.resolvedValue as WritableMap
    assertEquals("measurement-1", map.getString("measurementUUID"))
    assertTrue(mapKeys(map).all { it in setOf("kind", "measurementUUID", "error") })
  }

  @Test
  fun `getSdkVersion resolves scanner sdk version`() {
    val promise = CapturingPromise()

    impl.getSdkVersion(promise)

    assertEquals("15.0.1", promise.resolvedValue)
  }

  @Test
  fun `setTestingConfig serializes payload and resolves`() {
    val promise = CapturingPromise()
    val options = JavaOnlyMap().apply {
      putBoolean("autostart", true)
      putDouble("distance", 123.4)
    }

    impl.setTestingConfig(options, promise)

    assertEquals(1, promise.resolveCount)
    assertNull(promise.resolvedValue)
    assertNotNull(fakeTestingBridge.lastSetJson)
    assertTrue(fakeTestingBridge.lastSetJson!!.contains("\"autostart\":true"))
    assertTrue(fakeTestingBridge.lastSetJson!!.contains("\"distance\":123.4"))
  }

  @Test
  fun `clearTestingConfig delegates and resolves`() {
    val promise = CapturingPromise()

    impl.clearTestingConfig(promise)

    assertEquals(1, promise.resolveCount)
    assertNull(promise.resolvedValue)
    assertEquals(1, fakeTestingBridge.clearCount)
  }

  @Test
  fun `getWrapperVersion resolves package version`() {
    val promise = CapturingPromise()

    impl.getWrapperVersion(promise)

    assertEquals(BuildConfig.WRAPPER_VERSION, promise.resolvedValue)
  }

  // --- Tire Sidewall (TSW) scan events ---

  private class SidewallScanCall(
    val onEvent: ((TswScanEvent) -> Unit)?,
    val onResult: (TswScanResult) -> Unit,
  )

  private fun captureSidewallScans(): MutableList<SidewallScanCall> {
    val calls = mutableListOf<SidewallScanCall>()
    impl.runSidewallScan = { _, _, _, onEvent, onResult -> calls += SidewallScanCall(onEvent, onResult) }
    return calls
  }

  private fun captureSidewallEvents(): MutableList<Map<String, Any?>> {
    val events = mutableListOf<Map<String, Any?>>()
    impl.emitSidewallEvent = { events += it }
    return events
  }

  @Test
  fun `tireSidewallScan without scanId passes no onEvent to the SDK`() {
    val calls = captureSidewallScans()

    impl.tireSidewallScan(JavaOnlyMap().apply { putString("clientId", "c") }, CapturingPromise())

    assertNull(calls.single().onEvent)
  }

  @Test
  fun `tireSidewallScan forwards known events with the scan id in order`() {
    val calls = captureSidewallScans()
    val events = captureSidewallEvents()

    impl.tireSidewallScan(
      JavaOnlyMap().apply {
        putString("clientId", "c")
        putInt(SidewallEventConstants.OPTION_SCAN_ID, 7)
      },
      CapturingPromise(),
    )
    val onEvent = assertNotNull(calls.single().onEvent)
    onEvent(mockk<TswScanEvent.CameraStarted>())
    onEvent(mockk<TswScanEvent.ScannerClosed>())

    assertEquals(
      listOf(
        mapOf<String, Any?>(
          SidewallEventConstants.KEY_SCAN_ID to 7,
          SidewallEventConstants.KEY_TYPE to SidewallEventConstants.TYPE_CAMERA_STARTED,
        ),
        mapOf<String, Any?>(
          SidewallEventConstants.KEY_SCAN_ID to 7,
          SidewallEventConstants.KEY_TYPE to SidewallEventConstants.TYPE_SCANNER_CLOSED,
        ),
      ),
      events,
    )
  }

  @Test
  fun `an unknown SDK event is not forwarded`() {
    val events = captureSidewallEvents()

    impl.forwardSidewallEvent(1, mockk<TswScanEvent>())

    assertTrue(events.isEmpty())
  }

  @Test
  fun `a second sidewall scan is accepted while the first is pending, and each resolves its own promise`() {
    val calls = captureSidewallScans()
    val first = CapturingPromise()
    val second = CapturingPromise()

    impl.tireSidewallScan(JavaOnlyMap().apply { putString("clientId", "c") }, first)
    impl.tireSidewallScan(JavaOnlyMap().apply { putString("clientId", "c") }, second)
    assertEquals(2, calls.size)
    calls[1].onResult(TswScanResult.Aborted)
    calls[0].onResult(TswScanResult.Aborted)

    assertEquals("aborted", (first.resolvedValue as WritableMap).getString("kind"))
    assertEquals("aborted", (second.resolvedValue as WritableMap).getString("kind"))
  }

  // --- Tire Sidewall (TSW) serialization and config mapping ---

  @Test
  fun `serializeSidewall Completed maps json image base64 and lighting`() {
    mockkStatic(Base64::class)
    every { Base64.encodeToString(any<ByteArray>(), any<Int>()) } returns "QkFTRTY0"
    val metadata = mockk<TswScanMetadata> {
      every { environmentLighting } returns EnvironmentLighting.Good
    }
    val completed = mockk<TswScanResult.Completed> {
      every { resultJson } returns """{"size":"205/55R16"}"""
      every { imageBytes } returns byteArrayOf(1, 2, 3)
      every { scanMetadata } returns metadata
    }

    val map = impl.serializeSidewall(completed)

    assertEquals("completed", map["kind"])
    assertEquals("""{"size":"205/55R16"}""", map["resultJson"])
    assertEquals("QkFTRTY0", map["imageBase64"])
    assertEquals("Good", map["lighting"])
  }

  @Test
  fun `serializeSidewall Completed maps null lighting when unavailable`() {
    mockkStatic(Base64::class)
    every { Base64.encodeToString(any<ByteArray>(), any<Int>()) } returns "QkFTRTY0"
    val metadata = mockk<TswScanMetadata> {
      every { environmentLighting } returns null
    }
    val completed = mockk<TswScanResult.Completed> {
      every { resultJson } returns "{}"
      every { imageBytes } returns byteArrayOf()
      every { scanMetadata } returns metadata
    }

    val map = impl.serializeSidewall(completed)

    assertEquals("completed", map["kind"])
    assertNull(map["lighting"])
  }

  @Test
  fun `serializeSidewall Failed maps kind and error code`() {
    val result = TswScanResult.Failed(
      SdkError(code = ErrorCode.INVALID_UUID, message = "bad uuid")
    )

    val map = impl.serializeSidewall(result)

    assertEquals("failed", map["kind"])
    assertEquals("INVALID_UUID", (map["error"] as Map<*, *>)["code"])
  }

  @Test
  fun `serializeSidewall Aborted maps only kind`() {
    val map = impl.serializeSidewall(TswScanResult.Aborted)

    assertEquals("aborted", map["kind"])
    assertEquals(setOf("kind"), map.keys)
  }

  @Test
  fun `serializeSidewall Supported maps supported true`() {
    val map = impl.serializeSidewall(TswSupportStatus.Supported)

    assertEquals(true, map["supported"])
    assertEquals(false, map["userResolvable"])
  }

  @Test
  fun `serializeSidewall Unavailable maps flags and error code`() {
    val status = TswSupportStatus.Unavailable(
      error = SdkError(code = ErrorCode.PLAY_SERVICES_UNAVAILABLE, message = "no play services"),
      userResolvable = true,
    )

    val map = impl.serializeSidewall(status)

    assertEquals(false, map["supported"])
    assertEquals(true, map["userResolvable"])
    assertEquals("PLAY_SERVICES_UNAVAILABLE", (map["error"] as Map<*, *>)["code"])
  }

  @Test
  fun `buildSidewallConfig returns defaults for null json`() {
    val config = impl.buildSidewallConfig(null)

    assertNull(config.correlationId)
    assertEquals("Align the tire within the overlay", config.texts.textAlignTire)
  }

  @Test
  fun `buildSidewallConfig returns defaults for blank json`() {
    val config = impl.buildSidewallConfig("   ")

    assertNull(config.correlationId)
  }

  @Test
  fun `buildSidewallConfig returns defaults for invalid json`() {
    val config = impl.buildSidewallConfig("{ not valid json")

    assertNull(config.correlationId)
    assertEquals("Align the tire within the overlay", config.texts.textAlignTire)
  }

  @Test
  fun `buildSidewallConfig maps correlationId`() {
    val config = impl.buildSidewallConfig("""{"correlationId":"c0ffee00-c0ff-4ee0-b0ba-c0ffee0000ff"}""")

    assertEquals("c0ffee00-c0ff-4ee0-b0ba-c0ffee0000ff", config.correlationId)
  }

  @Test
  fun `buildSidewallConfig maps all overlay text fields and leaves the rest at defaults`() {
    val json = """
      {
        "texts": {
          "initializing": "Init",
          "alignTire": "Align",
          "moveCloser": "Closer",
          "moveAway": "Away",
          "faceTire": "Face",
          "ready": "Ready",
          "holdSteady": "Steady",
          "focusing": "Focusing",
          "calibratingWhiteBalance": "WB",
          "calibratingExposure": "Exposure",
          "tooDark": "Dark"
        }
      }
    """.trimIndent()

    val config = impl.buildSidewallConfig(json)

    val texts = config.texts
    assertEquals("Init", texts.textInitializing)
    assertEquals("Align", texts.textAlignTire)
    assertEquals("Closer", texts.textMoveCloser)
    assertEquals("Away", texts.textMoveAway)
    assertEquals("Face", texts.textFaceTire)
    assertEquals("Ready", texts.textReady)
    assertEquals("Steady", texts.textHoldSteady)
    assertEquals("Focusing", texts.textFocusing)
    assertEquals("WB", texts.textCalibratingWhiteBalance)
    assertEquals("Exposure", texts.textCalibratingExposure)
    assertEquals("Dark", texts.textTooDark)
  }

  @Test
  fun `buildSidewallConfig leaves unspecified texts at their defaults`() {
    val config = impl.buildSidewallConfig("""{"texts":{"alignTire":"Only this"}}""")

    assertEquals("Only this", config.texts.textAlignTire)
    assertEquals("Move closer", config.texts.textMoveCloser)
  }

  private fun waitFor(timeoutMs: Long = 1_000, condition: () -> Boolean) {
    val deadline = System.currentTimeMillis() + timeoutMs
    while (!condition()) {
      if (System.currentTimeMillis() >= deadline) {
        throw AssertionError("Condition was not met within ${timeoutMs}ms")
      }
      Thread.sleep(10)
    }
  }

  private fun mapKeys(map: WritableMap): Set<String> {
    val iterator = map.keySetIterator()
    val keys = mutableSetOf<String>()
    while (iterator.hasNextKey()) {
      keys += iterator.nextKey()
    }
    return keys
  }
}
