// The native-module factory must be self-contained: ESM imports are hoisted
// above any module-scope `const`, so the factory cannot reference an outer
// variable. We read the jest.fn handles back off NativeModules after import.
jest.mock('react-native', () => ({
  NativeModules: {
    AnylineTtrMobileWrapperReactNative: {
      sendTreadDepthResultFeedback: jest.fn(),
    },
  },
  Platform: {
    OS: 'ios',
    select: (obj: { ios?: unknown; default?: unknown }) =>
      obj.ios ?? obj.default,
  },
}));

import { NativeModules } from 'react-native';
import { sendTreadDepthResultFeedback, TreadResultRegion } from '../index';

const mockNative = (
  NativeModules as unknown as {
    AnylineTtrMobileWrapperReactNative: {
      sendTreadDepthResultFeedback: jest.Mock;
    };
  }
).AnylineTtrMobileWrapperReactNative;

// The native SDK keeps the value in millimeters and derives the inch values
// from it. Only `value_mm` reaches the backend.
describe('TreadResultRegion factories', () => {
  it('initMm keeps the value and derives the inch values', () => {
    const region = TreadResultRegion.initMm(true, 7.9375);
    expect(region.available).toBe(true);
    expect(region.value_mm).toBe(7.9375);
    expect(region.value_inch).toBeCloseTo(0.3125, 9);
    expect(region.value_inch_32nds).toBe(10);
  });

  it('initInch derives the millimeters', () => {
    const region = TreadResultRegion.initInch(true, 0.25);
    expect(region.value_mm).toBeCloseTo(6.35, 9);
    expect(region.value_inch_32nds).toBe(8);
  });

  it('initInch32nds derives the millimeters and round-trips the 32nds', () => {
    const region = TreadResultRegion.initInch32nds(true, 10);
    expect(region.value_mm).toBeCloseTo(7.9375, 9);
    expect(region.value_inch).toBeCloseTo(0.3125, 9);
    expect(region.value_inch_32nds).toBe(10);
  });

  it('keeps available as given', () => {
    expect(TreadResultRegion.initMm(false, 0)).toEqual({
      available: false,
      value_mm: 0,
      value_inch: 0,
      value_inch_32nds: 0,
    });
  });

  it('rounds 32nds half to even, like Kotlin round() in the native SDK', () => {
    // Both values give exactly x.5 32nds; Math.round() would give 1 and 7.
    expect(TreadResultRegion.initMm(true, 0.396875).value_inch_32nds).toBe(0);
    expect(TreadResultRegion.initMm(true, 5.159375).value_inch_32nds).toBe(6);
  });
});

describe('sendTreadDepthResultFeedback', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockNative.sendTreadDepthResultFeedback.mockResolvedValue({
      ok: true,
      value: { measurementUUID: 'uuid', status: 'Completed' },
    });
  });

  it('sends a 32nds correction as the matching millimeters', async () => {
    await sendTreadDepthResultFeedback('uuid', [
      TreadResultRegion.initInch32nds(true, 10),
    ]);

    const call = mockNative.sendTreadDepthResultFeedback.mock.calls[0][0];
    expect(call.measurementUUID).toBe('uuid');
    expect(call.treadResultRegions[0].available).toBe(true);
    expect(call.treadResultRegions[0].value_mm).toBeCloseTo(7.9375, 9);
  });
});
