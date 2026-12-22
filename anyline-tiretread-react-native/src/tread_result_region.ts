import type { TreadResultRegion as TreadResultRegionData } from './generated/result_payload';

/**
 * A tread depth value for one region of the tire, or for the whole tire.
 *
 * `value_mm` is the source of truth, like in the native SDK: `value_inch` and
 * `value_inch_32nds` are derived from it, and only `value_mm` is sent with
 * `sendTreadDepthResultFeedback`.
 */
export type TreadResultRegion = TreadResultRegionData;

/**
 * Builds a `TreadResultRegion` from millimeters, inches or 32nds of an inch,
 * like the factories of the same name in the native SDK. Use them to build the
 * regions for `sendTreadDepthResultFeedback`: a region from a scan result that
 * is edited through `value_inch` or `value_inch_32nds` keeps its old
 * `value_mm`, and only `value_mm` is sent.
 */
export const TreadResultRegion = {
  /** Builds a region from a value in millimeters. */
  initMm(available: boolean, valueMm: number): TreadResultRegion {
    return fromMillimeter(available, valueMm);
  },

  /** Builds a region from a value in inches. */
  initInch(available: boolean, valueInch: number): TreadResultRegion {
    return fromMillimeter(available, inchToMillimeter(valueInch));
  },

  /** Builds a region from a value in 32nds of an inch. */
  initInch32nds(available: boolean, valueInch32nds: number): TreadResultRegion {
    return fromMillimeter(available, inch32ndsToMillimeter(valueInch32nds));
  },
};

function fromMillimeter(
  available: boolean,
  valueMm: number
): TreadResultRegion {
  return {
    available,
    value_mm: valueMm,
    value_inch: millimeterToInch(valueMm),
    value_inch_32nds: millimeterToInch32nds(valueMm),
  };
}

// Unit conversions as in the native SDK (DistanceUnitConvert.kt), in the same
// order of operations, so both give the same values.
function inchToMillimeter(inch: number): number {
  return inch * 25.4;
}

function millimeterToInch(millimeter: number): number {
  return millimeter / 25.4;
}

function inch32ndsToMillimeter(inch32nds: number): number {
  return inchToMillimeter(inch32nds / 32.0);
}

function millimeterToInch32nds(millimeter: number): number {
  return roundHalfEven(millimeterToInch(millimeter) * 32);
}

// Kotlin's round() rounds ties to the even integer; Math.round() rounds them up.
function roundHalfEven(value: number): number {
  const floor = Math.floor(value);
  const fraction = value - floor;
  if (fraction > 0.5) return floor + 1;
  if (fraction < 0.5) return floor;
  return floor % 2 === 0 ? floor : floor + 1;
}
