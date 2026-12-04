import round from 'lodash/round';

export class DistanceLabelUtil {
  /**
   * Returns the number of decimals used for distance labels, or `null` when the tree has no positive max branch length.
   * The precision shrinks as the max branch length grows so labels keep about four significant digits.
   */
  public static getLabelPrecision(maxBranchLength: null | number | undefined): null | number {
    if (!maxBranchLength) {
      return null;
    }
    return Math.max(1, 4 - String(Math.round(maxBranchLength)).length);
  }

  /**
   * Rounds a distance to the same number of decimals as the labels of the tree.
   * Returns the distance unchanged when no label precision can be derived.
   */
  public static roundDistance(distance: number, maxBranchLength: null | number | undefined): number {
    const precision = DistanceLabelUtil.getLabelPrecision(maxBranchLength);
    if (precision === null) {
      return distance;
    }
    return round(distance, precision);
  }
}
