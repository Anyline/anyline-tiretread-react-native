import XCTest
import AnylineTireTreadSdk
import UIKit
@testable import TTRModuleImpl

private func makeErrorSdkResult<T: AnyObject>() -> SdkResult<T> {
  ScanOptions.Companion.shared.fromJson(json: "{") as! SdkResult<T>
}

final class FakeRuntime: TTRRuntimeProtocol {
  var sdkVersion: String = "15.0.1"

  var nextInit: SdkResult<KotlinUnit> = makeErrorSdkResult()
  var nextResult: SdkResult<TreadDepthResult> = makeErrorSdkResult()
  var nextHeatmap: SdkResult<Heatmap> = makeErrorSdkResult()
  var nextCommentFeedback: SdkResult<MeasurementInfo> = makeErrorSdkResult()
  var nextTreadDepthFeedback: SdkResult<MeasurementInfo> = makeErrorSdkResult()
  var nextTireIdFeedback: SdkResult<MeasurementInfo> = makeErrorSdkResult()
  var nextShoulderWearFeedback: SdkResult<MeasurementInfo> = makeErrorSdkResult()

  var lastInitLicenseKey: String?
  var lastInitCustomTag: String?
  var lastInitWrapperVersion: String?
  var lastGetResultUuid: String?
  var lastGetResultTimeout: Int32?
  var lastGetHeatmapUuid: String?
  var lastGetHeatmapTimeout: Int32?
  var lastCommentUuid: String?
  var lastCommentText: String?
  var lastTireIdUuid: String?
  var lastTireIdText: String?
  var lastTreadDepthResultUuid: String?
  var lastTreadDepthRegions: [TreadResultRegion]?
  var lastShoulderWearUuid: String?
  var lastShoulderWearLeft: ShoulderWear?
  var lastShoulderWearRight: ShoulderWear?

  var lastInitUploadTimeoutMillis: Int64?
  var lastInitShoulderWearEnabled: Bool?

  func initialize(
    licenseKey: String,
    options: InitOptions,
    onComplete: @escaping (SdkResult<KotlinUnit>) -> Void
  ) {
    lastInitLicenseKey = licenseKey
    lastInitCustomTag = options.customTag
    lastInitWrapperVersion = options.wrapperInfo?.version
    lastInitUploadTimeoutMillis = options.uploadTimeoutMillis
    lastInitShoulderWearEnabled = options.shoulderWearEnabled
    onComplete(nextInit)
  }

  func getResult(
    measurementUUID: String,
    timeoutSeconds: Int32?,
    onComplete: @escaping (SdkResult<TreadDepthResult>) -> Void
  ) {
    lastGetResultUuid = measurementUUID
    lastGetResultTimeout = timeoutSeconds
    onComplete(nextResult)
  }

  func getHeatmap(
    measurementUUID: String,
    timeoutSeconds: Int32?,
    onComplete: @escaping (SdkResult<Heatmap>) -> Void
  ) {
    lastGetHeatmapUuid = measurementUUID
    lastGetHeatmapTimeout = timeoutSeconds
    onComplete(nextHeatmap)
  }

  func sendCommentFeedback(
    measurementUUID: String,
    comment: String,
    onComplete: @escaping (SdkResult<MeasurementInfo>) -> Void
  ) {
    lastCommentUuid = measurementUUID
    lastCommentText = comment
    onComplete(nextCommentFeedback)
  }

  func sendTreadDepthResultFeedback(
    measurementUUID: String,
    treadResultRegions: [TreadResultRegion],
    onComplete: @escaping (SdkResult<MeasurementInfo>) -> Void
  ) {
    lastTreadDepthResultUuid = measurementUUID
    lastTreadDepthRegions = treadResultRegions
    onComplete(nextTreadDepthFeedback)
  }

  func sendShoulderWearFeedback(
    measurementUUID: String,
    left: ShoulderWear?,
    right: ShoulderWear?,
    onComplete: @escaping (SdkResult<MeasurementInfo>) -> Void
  ) {
    lastShoulderWearUuid = measurementUUID
    lastShoulderWearLeft = left
    lastShoulderWearRight = right
    onComplete(nextShoulderWearFeedback)
  }

  func sendTireIdFeedback(
    measurementUUID: String,
    tireId: String,
    onComplete: @escaping (SdkResult<MeasurementInfo>) -> Void
  ) {
    lastTireIdUuid = measurementUUID
    lastTireIdText = tireId
    onComplete(nextTireIdFeedback)
  }
}

final class FakeScanner: TTRScannerProtocol {
  var scanCallCount = 0
  var lastScanConfigJson: String?
  var pendingScanCompletion: ((ScanOutcome) -> Void)?

  func scan(
    from: UIViewController,
    configJson: String?,
    optionsJson: String?,
    completion: @escaping @Sendable (ScanOutcome) -> Void
  ) {
    scanCallCount += 1
    lastScanConfigJson = configJson
    pendingScanCompletion = completion
  }
}

final class FakeWrapperVersionProvider: TTRWrapperVersionProviding {
  let version: String

  init(version: String) {
    self.version = version
  }

  func currentVersion() -> String {
    version
  }
}

final class FakeTestingBridge: TTRTestingBridgeProtocol {
  var lastSetJson: String?
  var clearCount = 0

  func setTestingConfig(json: String) {
    lastSetJson = json
  }

  func clearTestingConfig() {
    clearCount += 1
  }
}

final class TTRModuleImplTests: XCTestCase {

  private var impl: TTRModuleImpl!
  private var fakeRuntime: FakeRuntime!
  private var fakeScanner: FakeScanner!
  private var fakeTestingBridge: FakeTestingBridge!
  private var fakeWrapperVersionProvider: FakeWrapperVersionProvider!

  override func setUp() {
    super.setUp()
    fakeRuntime = FakeRuntime()
    fakeScanner = FakeScanner()
    fakeTestingBridge = FakeTestingBridge()
    fakeWrapperVersionProvider = FakeWrapperVersionProvider(version: "1.0.0-test")
    impl = TTRModuleImpl(
      runtime: fakeRuntime,
      scanner: fakeScanner,
      testingBridge: fakeTestingBridge,
      wrapperVersionProvider: fakeWrapperVersionProvider
    )
  }

  override func tearDown() {
    impl = nil
    fakeRuntime = nil
    fakeScanner = nil
    fakeTestingBridge = nil
    fakeWrapperVersionProvider = nil
    super.tearDown()
  }

  func testScannerIsNonNilByDefault() {
    let fresh = TTRModuleImpl()
    XCTAssertNotNil(fresh.scanner)
  }

  func testInitializeForwardsLicenseCustomTagAndWrapperVersion() {
    let expectation = expectation(description: "initialize completes")
    let options: NSDictionary = [
      "licenseKey": " abc-license ",
      "customTag": " rn-wrapper ",
    ]

    impl.initialize(options: options) { _ in
      expectation.fulfill()
    }

    waitForExpectations(timeout: 2)
    XCTAssertEqual(fakeRuntime.lastInitLicenseKey, "abc-license")
    XCTAssertEqual(fakeRuntime.lastInitCustomTag, "rn-wrapper")
    XCTAssertEqual(fakeRuntime.lastInitWrapperVersion, "1.0.0-test")
    XCTAssertEqual(
      fakeRuntime.lastInitUploadTimeoutMillis,
      InitOptions.companion.DEFAULT_UPLOAD_TIMEOUT_MILLIS
    )
    XCTAssertEqual(fakeRuntime.lastInitShoulderWearEnabled, false)
  }

  func testInitializeForwardsExplicitUploadTimeoutMillis() {
    let expectation = expectation(description: "initialize completes")
    let options: NSDictionary = [
      "licenseKey": "abc-license",
      "uploadTimeoutMillis": NSNumber(value: 30000),
    ]

    impl.initialize(options: options) { _ in
      expectation.fulfill()
    }

    waitForExpectations(timeout: 2)
    XCTAssertEqual(fakeRuntime.lastInitUploadTimeoutMillis, 30000)
  }

  func testInitializeForwardsShoulderWearEnabled() {
    let expectation = expectation(description: "initialize completes")
    let options: NSDictionary = [
      "licenseKey": "abc-license",
      "shoulderWearEnabled": true,
    ]

    impl.initialize(options: options) { _ in
      expectation.fulfill()
    }

    waitForExpectations(timeout: 2)
    XCTAssertEqual(fakeRuntime.lastInitShoulderWearEnabled, true)
  }

  func testResultForwardsUuidAndExplicitTimeout() {
    let options: NSDictionary = [
      "measurementUUID": "abc-123",
      "timeoutSeconds": NSNumber(value: 30),
    ]

    impl.getResult(options: options) { _ in }
    XCTAssertEqual(fakeRuntime.lastGetResultUuid, "abc-123")
    XCTAssertEqual(fakeRuntime.lastGetResultTimeout, 30)
  }

  func testResultDelegatesSdkDefaultTimeoutWhenOmitted() {
    let options: NSDictionary = [
      "measurementUUID": "abc-123",
    ]

    impl.getResult(options: options) { _ in }
    XCTAssertEqual(fakeRuntime.lastGetResultUuid, "abc-123")
    XCTAssertNil(fakeRuntime.lastGetResultTimeout)
  }

  func testHeatmapDelegatesSdkDefaultTimeoutWhenOmitted() {
    let options: NSDictionary = [
      "measurementUUID": "hm-uuid",
    ]

    impl.getHeatmap(options: options) { _ in }
    XCTAssertEqual(fakeRuntime.lastGetHeatmapUuid, "hm-uuid")
    XCTAssertNil(fakeRuntime.lastGetHeatmapTimeout)
  }

  func testHeatmapForwardsExplicitTimeout() {
    let options: NSDictionary = [
      "measurementUUID": "hm-uuid",
      "timeoutSeconds": NSNumber(value: 12),
    ]

    impl.getHeatmap(options: options) { _ in }
    XCTAssertEqual(fakeRuntime.lastGetHeatmapUuid, "hm-uuid")
    XCTAssertEqual(fakeRuntime.lastGetHeatmapTimeout, 12)
  }

  func testSendCommentFeedbackForwardsUuidAndComment() {
    let expectation = expectation(description: "sendCommentFeedback completes")
    let options: NSDictionary = [
      "measurementUUID": "feedback-uuid",
      "comment": "Great scan!",
    ]

    impl.sendCommentFeedback(options: options) { _ in
      expectation.fulfill()
    }

    waitForExpectations(timeout: 2)
    XCTAssertEqual(fakeRuntime.lastCommentUuid, "feedback-uuid")
    XCTAssertEqual(fakeRuntime.lastCommentText, "Great scan!")
  }

  func testSendTireIdFeedbackForwardsUuidAndTireId() {
    let expectation = expectation(description: "sendTireIdFeedback completes")
    let options: NSDictionary = [
      "measurementUUID": "tire-uuid",
      "tireId": "TIRE-123",
    ]

    impl.sendTireIdFeedback(options: options) { _ in
      expectation.fulfill()
    }

    waitForExpectations(timeout: 2)
    XCTAssertEqual(fakeRuntime.lastTireIdUuid, "tire-uuid")
    XCTAssertEqual(fakeRuntime.lastTireIdText, "TIRE-123")
  }

  func testSendTreadDepthResultFeedbackForwardsRegions() {
    let expectation = expectation(description: "sendTreadDepthResultFeedback completes")
    let region1: NSDictionary = ["available": true, "value_mm": NSNumber(value: 5.5)]
    let region2: NSDictionary = ["available": false, "value_mm": NSNumber(value: 0.0)]
    let options: NSDictionary = [
      "measurementUUID": "result-uuid-456",
      "treadResultRegions": [region1, region2],
    ]

    impl.sendTreadDepthResultFeedback(options: options) { _ in
      expectation.fulfill()
    }

    waitForExpectations(timeout: 2)
    XCTAssertEqual(fakeRuntime.lastTreadDepthResultUuid, "result-uuid-456")
    XCTAssertEqual(fakeRuntime.lastTreadDepthRegions?.count, 2)
    XCTAssertEqual(fakeRuntime.lastTreadDepthRegions?[0].isAvailable, true)
    XCTAssertEqual(fakeRuntime.lastTreadDepthRegions?[0].valueMm ?? 0.0, 5.5, accuracy: 0.001)
  }

  func testSendShoulderWearFeedbackForwardsBothSides() {
    let expectation = expectation(description: "sendShoulderWearFeedback completes")
    let options: NSDictionary = [
      "measurementUUID": "shoulder-uuid",
      "leftWorn": true,
      "rightWorn": false,
    ]

    impl.sendShoulderWearFeedback(options: options) { _ in
      expectation.fulfill()
    }

    waitForExpectations(timeout: 2)
    XCTAssertEqual(fakeRuntime.lastShoulderWearUuid, "shoulder-uuid")
    XCTAssertEqual(fakeRuntime.lastShoulderWearLeft?.isWorn, true)
    XCTAssertEqual(fakeRuntime.lastShoulderWearRight?.isWorn, false)
  }

  func testSendShoulderWearFeedbackMapsNullSideToNil() {
    let expectation = expectation(description: "sendShoulderWearFeedback completes")
    let options: NSDictionary = [
      "measurementUUID": "shoulder-uuid",
      "leftWorn": NSNull(),
      "rightWorn": true,
    ]

    impl.sendShoulderWearFeedback(options: options) { _ in
      expectation.fulfill()
    }

    waitForExpectations(timeout: 2)
    XCTAssertNil(fakeRuntime.lastShoulderWearLeft)
    XCTAssertEqual(fakeRuntime.lastShoulderWearRight?.isWorn, true)
  }

  func testResultErrResolvesWithOkFalse() {
    fakeRuntime.nextResult = makeErrorSdkResult()

    var resolved: Any?
    let options: NSDictionary = ["measurementUUID": "err-uuid"]

    impl.getResult(options: options) { result in
      resolved = result
    }
    let map = resolved as? NSDictionary
    XCTAssertEqual(map?["ok"] as? Bool, false)
    XCTAssertNotNil((map?["error"] as? NSDictionary)?["code"] as? String)
  }

  func testScanAlreadyRunningReturnsError() {
    let fakePresenter = FakePresenter()
    impl.presenter = fakePresenter

    impl.scan(options: ["configJson": "{}"]) { _ in }

    var resolved: Any?
    impl.scan(options: ["configJson": "{}"]) { result in
      resolved = result
    }

    let map = resolved as? NSDictionary
    XCTAssertEqual((map?["error"] as? NSDictionary)?["code"] as? String, "ALREADY_RUNNING")
    XCTAssertTrue(outcomeKeys(in: map).isSubset(of: ["kind", "measurementUUID", "error"]))
  }

  func testScanCompletionResolvesOnlyOnceIfSdkCallbackRepeats() {
    let fakePresenter = FakePresenter()
    impl.presenter = fakePresenter

    var results: [NSDictionary] = []
    impl.scan(options: ["configJson": "{}"]) { result in
      if let map = result as? NSDictionary {
        results.append(map)
      }
    }

    let completion = fakeScanner.pendingScanCompletion
    XCTAssertNotNil(completion)

    completion?(AbortedOutcome(measurementUUID: "measurement-1"))
    completion?(AbortedOutcome(measurementUUID: "measurement-2"))

    XCTAssertEqual(results.count, 1)
    XCTAssertEqual(results.first?["measurementUUID"] as? String, "measurement-1")
    XCTAssertTrue(outcomeKeys(in: results.first).isSubset(of: ["kind", "measurementUUID", "error"]))
  }

  func testScanWithoutConfigJsonPassesNil() {
    let fakePresenter = FakePresenter()
    impl.presenter = fakePresenter

    impl.scan(options: [:]) { _ in }

    XCTAssertEqual(fakeScanner.scanCallCount, 1)
    XCTAssertNil(fakeScanner.lastScanConfigJson)
  }

  func testGetSdkVersionReturnsScannerVersion() {
    XCTAssertEqual(impl.getSdkVersion(), "15.0.1")
  }

  func testSetTestingConfigSerializesPayloadAndResolves() {
    var resolved: Any?
    let options: NSDictionary = [
      "autostart": true,
      "distance": NSNumber(value: 123.4),
    ]

    impl.setTestingConfig(options: options) { result in
      resolved = result
    }

    XCTAssertNotNil(resolved)
    XCTAssertTrue(resolved is NSNull)
    XCTAssertEqual(fakeTestingBridge.lastSetJson?.contains("\"autostart\":true"), true)
    XCTAssertEqual(fakeTestingBridge.lastSetJson?.contains("\"distance\":123.4"), true)
  }

  func testClearTestingConfigDelegatesAndResolves() {
    var resolved: Any?

    impl.clearTestingConfig { result in
      resolved = result
    }

    XCTAssertNotNil(resolved)
    XCTAssertTrue(resolved is NSNull)
    XCTAssertEqual(fakeTestingBridge.clearCount, 1)
  }

  func testGetWrapperVersionReturnsInjectedVersion() {
    XCTAssertEqual(impl.getWrapperVersion(), "1.0.0-test")
  }

  // --- Tire Sidewall (TSW) ---
  // Exercised through the public `tireSidewallScan`, capturing what the impl
  // hands to the SDK scanner via the injectable `runSidewallScan` seam. This
  // covers clientId trimming and config mapping without touching the real SDK.

  func testTireSidewallScanForwardsTrimmedClientIdAndConfig() {
    let presenter = FakePresenter()
    impl.presenter = presenter // held strongly; `presenter` is a weak property
    var capturedClientId: String?
    var capturedConfig: TswScannerConfig?
    impl.runSidewallScan = { _, clientId, config, _, _ in
      capturedClientId = clientId
      capturedConfig = config
    }

    let options: NSDictionary = [
      "clientId": "  client-123  ",
      "configJson": #"{"correlationId":"c0ffee00-c0ff-4ee0-b0ba-c0ffee0000ff","texts":{"alignTire":"Align"}}"#,
    ]
    impl.tireSidewallScan(options: options) { _ in }

    XCTAssertEqual(capturedClientId, "client-123")
    XCTAssertEqual(capturedConfig?.correlationId, "c0ffee00-c0ff-4ee0-b0ba-c0ffee0000ff")
    XCTAssertEqual(capturedConfig?.texts.textAlignTire, "Align")
  }

  func testTireSidewallScanBuildsDefaultConfigForInvalidJson() {
    let presenter = FakePresenter()
    impl.presenter = presenter // held strongly; `presenter` is a weak property
    var capturedConfig: TswScannerConfig?
    impl.runSidewallScan = { _, _, config, _, _ in capturedConfig = config }

    impl.tireSidewallScan(options: ["clientId": "c", "configJson": "{ not valid"]) { _ in }

    XCTAssertNil(capturedConfig?.correlationId)
    XCTAssertEqual(capturedConfig?.texts.textAlignTire, "Align the tire within the overlay")
  }

  func testTireSidewallScanAcceptsASecondScanAndResolvesEachOnItsOwn() {
    let presenter = FakePresenter()
    impl.presenter = presenter // held strongly; `presenter` is a weak property
    // The single-flight guard is the SDK's; the impl forwards every scan.
    var onResults: [(TswScanResult) -> Void] = []
    impl.runSidewallScan = { _, _, _, _, onResult in onResults.append(onResult) }

    var first: Any?
    var second: Any?
    impl.tireSidewallScan(options: ["clientId": "c"]) { result in first = result }
    impl.tireSidewallScan(options: ["clientId": "c"]) { result in second = result }
    XCTAssertEqual(onResults.count, 2)
    onResults[1](TswScanResult.Aborted.shared)
    onResults[0](TswScanResult.Aborted.shared)

    XCTAssertEqual((first as? NSDictionary)?["kind"] as? String, "aborted")
    XCTAssertEqual((second as? NSDictionary)?["kind"] as? String, "aborted")
  }

  func testTireSidewallScanWithoutScanIdPassesNoOnEvent() {
    let presenter = FakePresenter()
    impl.presenter = presenter // held strongly; `presenter` is a weak property
    var hadOnEvent: Bool?
    impl.runSidewallScan = { _, _, _, onEvent, _ in hadOnEvent = onEvent != nil }

    impl.tireSidewallScan(options: ["clientId": "c"]) { _ in }

    XCTAssertEqual(hadOnEvent, false)
  }

  func testTireSidewallScanWithScanIdPassesOnEvent() {
    let presenter = FakePresenter()
    impl.presenter = presenter // held strongly; `presenter` is a weak property
    var hadOnEvent: Bool?
    impl.runSidewallScan = { _, _, _, onEvent, _ in hadOnEvent = onEvent != nil }

    impl.tireSidewallScan(options: ["clientId": "c", SidewallEventConstants.optionScanId: 3]) { _ in }

    XCTAssertEqual(hadOnEvent, true)
  }

  func testTireSidewallScanRefusedForMissingViewControllerIsMarkedAndSendsNoEvent() {
    var emitted: [(Int, String)] = []
    impl.emitSidewallEvent = { scanId, type in emitted.append((scanId, type)) }
    var resolved: Any?
    impl.tireSidewallScan(options: ["clientId": "c", SidewallEventConstants.optionScanId: 3]) { result in
      resolved = result
    }

    XCTAssertEqual((resolved as? NSDictionary)?[SidewallEventConstants.outcomeRefused] as? Bool, true)
    XCTAssertTrue(emitted.isEmpty)
  }

  func testTireSidewallScanWithoutViewControllerReturnsInvalidArgument() {
    // No presenter set → no active view controller.
    var resolved: Any?
    impl.tireSidewallScan(options: ["clientId": "c"]) { result in resolved = result }

    let map = resolved as? NSDictionary
    XCTAssertEqual(map?["kind"] as? String, "failed")
    XCTAssertEqual((map?["error"] as? NSDictionary)?["code"] as? String, "INVALID_ARGUMENT")
  }
}

private final class FakePresenter: TTRPresenter {
  func presentedViewController() -> UIViewController? {
    UIViewController()
  }
}

private func outcomeKeys(in map: NSDictionary?) -> Set<String> {
  Set((map?.allKeys as? [String]) ?? [])
}
