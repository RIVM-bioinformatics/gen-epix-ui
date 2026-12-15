import {
  describe,
  expect,
  it,
} from 'vitest';

import { DistanceLabelUtil } from './DistanceLabelUtil';

describe('DistanceLabelUtil', () => {
  describe('getLabelPrecision', () => {
    it('should return null when there is no max branch length', () => {
      expect(DistanceLabelUtil.getLabelPrecision(null)).toBeNull();
      expect(DistanceLabelUtil.getLabelPrecision(undefined)).toBeNull();
      expect(DistanceLabelUtil.getLabelPrecision(0)).toBeNull();
    });

    it('should return more decimals for smaller max branch lengths', () => {
      expect(DistanceLabelUtil.getLabelPrecision(0.4)).toBe(3);
      expect(DistanceLabelUtil.getLabelPrecision(10)).toBe(2);
      expect(DistanceLabelUtil.getLabelPrecision(250)).toBe(1);
    });

    it('should never return less than one decimal', () => {
      expect(DistanceLabelUtil.getLabelPrecision(1000)).toBe(1);
      expect(DistanceLabelUtil.getLabelPrecision(12345)).toBe(1);
    });
  });

  describe('roundDistance', () => {
    it('should return the distance unchanged when there is no label precision', () => {
      expect(DistanceLabelUtil.roundDistance(0.123456, null)).toBe(0.123456);
    });

    it('should round the distance to the label precision', () => {
      expect(DistanceLabelUtil.roundDistance(0.123456, 0.4)).toBe(0.123);
      expect(DistanceLabelUtil.roundDistance(1234.5678, 12345)).toBe(1234.6);
    });

    it('should round tiny distances to zero', () => {
      expect(DistanceLabelUtil.roundDistance(0.00001, 0.4)).toBe(0);
    });
  });
});
