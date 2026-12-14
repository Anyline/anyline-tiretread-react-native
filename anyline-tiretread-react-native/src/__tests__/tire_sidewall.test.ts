// The native-module factory must be self-contained: ESM imports are hoisted
// above any module-scope `const`, so the factory cannot reference an outer
// variable. We read the jest.fn handles back off NativeModules after import.
jest.mock('react-native', () => ({
  NativeModules: {
    AnylineTtrMobileWrapperReactNative: {
      tireSidewallScan: jest.fn(),
      tireSidewallIsSupported: jest.fn(),
      tireSidewallResolvePlayServices: jest.fn(),
      addListener: jest.fn(),
      removeListeners: jest.fn(),
    },
  },
  // Records every listener so a test can play the native side.
  NativeEventEmitter: jest.fn().mockImplementation(() => ({
    addListener: (
      eventName: string,
      listener: (payload: Record<string, unknown>) => void
    ) => {
      const g = globalThis as unknown as {
        __tswListeners?: Array<{
          eventName: string;
          listener: (payload: Record<string, unknown>) => void;
        }>;
      };
      (g.__tswListeners ??= []).push({ eventName, listener });
      return { remove: jest.fn() };
    },
  })),
  Platform: {
    OS: 'ios',
    select: (obj: { ios?: unknown; default?: unknown }) =>
      obj.ios ?? obj.default,
  },
}));

import { NativeModules } from 'react-native';
import { TireSidewall, TswScanEventType } from '../index';
import type { TswScanEvent } from '../index';
import type { TireSidewallConfig } from '../generated/tire_sidewall';

const mockNative = (
  NativeModules as unknown as {
    AnylineTtrMobileWrapperReactNative: {
      tireSidewallScan: jest.Mock;
      tireSidewallIsSupported: jest.Mock;
      tireSidewallResolvePlayServices: jest.Mock;
    };
  }
).AnylineTtrMobileWrapperReactNative;

describe('TireSidewall', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('scan() stringifies the config and forwards the clientId', async () => {
    mockNative.tireSidewallScan.mockResolvedValue({ kind: 'aborted' });
    const config: TireSidewallConfig = {
      correlationId: 'c0ffee00-c0ff-4ee0-b0ba-c0ffee0000ff',
      texts: { alignTire: 'Align the tire' },
    };

    const outcome = await TireSidewall.scan({ clientId: 'client-123', config });

    expect(mockNative.tireSidewallScan).toHaveBeenCalledWith({
      clientId: 'client-123',
      configJson: JSON.stringify(config),
    });
    expect(outcome).toEqual({ kind: 'aborted' });
  });

  it('scan() passes configJson: null when no config is provided', async () => {
    mockNative.tireSidewallScan.mockResolvedValue({ kind: 'aborted' });

    await TireSidewall.scan({ clientId: 'client-123' });

    expect(mockNative.tireSidewallScan).toHaveBeenCalledWith({
      clientId: 'client-123',
      configJson: null,
    });
  });

  it('isSupported() delegates to the native module', async () => {
    const support = { supported: false, userResolvable: true };
    mockNative.tireSidewallIsSupported.mockResolvedValue(support);

    await expect(TireSidewall.isSupported()).resolves.toEqual(support);
    expect(mockNative.tireSidewallIsSupported).toHaveBeenCalledTimes(1);
  });

  it('resolvePlayServices() delegates to the native module', async () => {
    mockNative.tireSidewallResolvePlayServices.mockResolvedValue(undefined);

    await TireSidewall.resolvePlayServices();

    expect(mockNative.tireSidewallResolvePlayServices).toHaveBeenCalledTimes(1);
  });
});

describe('TireSidewall scan events', () => {
  // Plays the native side: emits the sidewall event the way the modules do.
  const emit = (scanId: unknown, type: unknown) => {
    const listeners =
      (
        globalThis as unknown as {
          __tswListeners?: Array<{
            eventName: string;
            listener: (payload: Record<string, unknown>) => void;
          }>;
        }
      ).__tswListeners ?? [];
    for (const { eventName, listener } of listeners) {
      if (eventName === 'AnylineTswScanEvent') listener({ scanId, type });
    }
  };
  const scanIdOf = (call: number) =>
    (mockNative.tireSidewallScan.mock.calls[call][0] as { scanId: number })
      .scanId;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('delivers CameraStarted and ScannerClosed in the order native sends them', async () => {
    const log: string[] = [];
    mockNative.tireSidewallScan.mockImplementation(
      async (options: { scanId: number }) => {
        emit(options.scanId, TswScanEventType.CameraStarted);
        emit(options.scanId, TswScanEventType.ScannerClosed);
        return { kind: 'aborted' };
      }
    );

    await TireSidewall.scan({
      clientId: 'c',
      onEvent: (event) => log.push(event.type),
    });

    expect(log).toEqual(['cameraStarted', 'scannerClosed']);
  });

  it('delivers ScannerClosed only once', async () => {
    const events: TswScanEvent[] = [];
    mockNative.tireSidewallScan.mockImplementation(
      async (options: { scanId: number }) => {
        emit(options.scanId, TswScanEventType.ScannerClosed);
        emit(options.scanId, TswScanEventType.ScannerClosed);
        return { kind: 'aborted' };
      }
    );

    await TireSidewall.scan({ clientId: 'c', onEvent: (e) => events.push(e) });

    expect(events).toEqual([{ type: 'scannerClosed' }]);
  });

  it('ignores an unknown event type and an unknown scan', async () => {
    const events: TswScanEvent[] = [];
    mockNative.tireSidewallScan.mockImplementation(
      async (options: { scanId: number }) => {
        emit(options.scanId, 'someFutureEvent');
        emit(options.scanId + 100, TswScanEventType.CameraStarted);
        emit(options.scanId, TswScanEventType.ScannerClosed);
        return { kind: 'aborted' };
      }
    );

    await TireSidewall.scan({ clientId: 'c', onEvent: (e) => events.push(e) });

    expect(events).toEqual([{ type: 'scannerClosed' }]);
  });

  it('accepts a second scan from ScannerClosed and keeps both outcomes apart', async () => {
    const first: TswScanEvent[] = [];
    const second: TswScanEvent[] = [];
    let secondScan: Promise<unknown> | undefined;
    let calls = 0;
    mockNative.tireSidewallScan.mockImplementation(
      async (options: { scanId: number }) => {
        const call = ++calls;
        emit(options.scanId, TswScanEventType.CameraStarted);
        emit(options.scanId, TswScanEventType.ScannerClosed);
        return call === 1
          ? {
              kind: 'completed',
              resultJson: '{"first":true}',
              imageBase64: '',
              lighting: null,
            }
          : { kind: 'aborted' };
      }
    );

    const outcome = await TireSidewall.scan({
      clientId: 'c',
      onEvent: (event) => {
        first.push(event);
        if (event.type === TswScanEventType.ScannerClosed) {
          secondScan = TireSidewall.scan({
            clientId: 'c',
            onEvent: (e) => second.push(e),
          });
        }
      },
    });

    expect(outcome).toMatchObject({
      kind: 'completed',
      resultJson: '{"first":true}',
    });
    await expect(secondScan).resolves.toEqual({ kind: 'aborted' });
    expect(first.map((e) => e.type)).toEqual([
      'cameraStarted',
      'scannerClosed',
    ]);
    expect(second.map((e) => e.type)).toEqual([
      'cameraStarted',
      'scannerClosed',
    ]);
  });

  it.each([
    [
      'by the plugin',
      {
        kind: 'failed',
        error: {
          code: 'INVALID_ARGUMENT',
          type: 'SCAN_ERROR',
          message: 'no host',
        },
        refused: true,
      },
    ],
    [
      'by the SDK, already running',
      {
        kind: 'failed',
        error: { code: 'ALREADY_RUNNING', type: 'SCAN_ERROR', message: 'busy' },
      },
    ],
    [
      'by the SDK, invalid correlation ID',
      {
        kind: 'failed',
        error: { code: 'INVALID_UUID', type: 'SCAN_ERROR', message: 'bad id' },
      },
    ],
  ])('a scan refused %s gets no later event', async (_, refusal) => {
    const events: TswScanEvent[] = [];
    mockNative.tireSidewallScan.mockResolvedValue(refusal);

    await TireSidewall.scan({ clientId: 'c', onEvent: (e) => events.push(e) });
    emit(scanIdOf(0), TswScanEventType.ScannerClosed);

    expect(events).toEqual([]);
  });

  it('a failed scan that presented a scanner still gets ScannerClosed', async () => {
    const events: TswScanEvent[] = [];
    mockNative.tireSidewallScan.mockResolvedValue({
      kind: 'failed',
      error: {
        code: 'UPLOAD_FAILED',
        type: 'NETWORK_ERROR',
        message: 'offline',
      },
    });

    await TireSidewall.scan({ clientId: 'c', onEvent: (e) => events.push(e) });
    emit(scanIdOf(0), TswScanEventType.ScannerClosed);

    expect(events).toEqual([{ type: 'scannerClosed' }]);
  });

  it('a scan without onEvent sends no scan id', async () => {
    mockNative.tireSidewallScan.mockResolvedValue({ kind: 'aborted' });

    await TireSidewall.scan({ clientId: 'c' });

    expect(mockNative.tireSidewallScan).toHaveBeenCalledWith({
      clientId: 'c',
      configJson: null,
    });
  });
});
