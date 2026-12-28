import type { CommonDbNumberRangeFilter } from '@gen-epix/api-commondb';
import { CommonDbComparisonOperator } from '@gen-epix/api-commondb';

import type { Filter } from '../../models/filter.models';
import type { FilterAbstractKwArgs } from '../abstracts/FilterAbstract';
import { FilterAbstract } from '../abstracts/FilterAbstract';

export interface NumberRangeFilterKwArgs extends FilterAbstractKwArgs {
  max: number;
  min: number;
}

export class NumberRangeFilter extends FilterAbstract<[null | number, null | number]> implements Filter<[null | number, null | number], number> {
  public filterValue: [null | number, null | number] = [null, null];
  public initialFilterValue: [null | number, null | number] = [null, null];
  public max: number;
  public min: number;
  public override supportsMissingValuesFilter = true;

  public constructor(kwArgs: NumberRangeFilterKwArgs) {
    super({
      filterDimensionId: kwArgs.filterDimensionId,
      filterMode: kwArgs.filterMode,
      filterPriority: kwArgs.filterPriority,
      id: kwArgs.id,
      label: kwArgs.label,
    });
    this.min = kwArgs.min;
    this.max = kwArgs.max;
  }

  public getPresentationValue(value?: unknown): string {
    const usedValue = value as [number, number] ?? this.filterValue;
    const left = Number.isFinite(usedValue[0]) ? `[${usedValue[0]}` : '';
    const middle = usedValue.every(Number.isFinite) ? ',' : '';
    let right = '';
    if (Number.isFinite(usedValue[1])) {
      const closingBracket = usedValue[0] === usedValue[1] ? ']' : '[';
      right = `${usedValue[1]}${closingBracket}`;
    }

    return `${left}${middle}${right}`;
  }

  public matchRowValue(rowValue: number): boolean {
    if (!this.filterValue) {
      return true;
    }

    if (!Number.isFinite(rowValue)) {
      return false;
    }

    const left = this.filterValue[0];
    const right = this.filterValue[1];

    if (left !== null && Number.isFinite(left) && +rowValue < left) {
      return false;
    }
    const isSingleValueRange = left === right;
    if (right !== null && Number.isFinite(right) && (isSingleValueRange ? +rowValue > right : +rowValue >= right)) {
      return false;
    }
    return true;
  }

  public toBackendFilter(): CommonDbNumberRangeFilter | undefined {
    if (this.isInitialFilterValue()) {
      return;
    }
    let upper_bound_censor: CommonDbComparisonOperator | undefined;
    if (this.filterValue[0] === this.filterValue[1]) {
      upper_bound_censor = CommonDbComparisonOperator.Less_Than_Or_Equal_To;
    } else if (this.filterValue[1] !== null && Number.isFinite(this.filterValue[1])) {
      upper_bound_censor = CommonDbComparisonOperator.Less_Than;
    }

    return {
      key: this.id,
      lower_bound: this.filterValue[0] ?? undefined,
      lower_bound_censor: Number.isFinite(this.filterValue[0]) ? CommonDbComparisonOperator.Greater_Than_Or_Equal_To : undefined,
      type: 'NUMBER_RANGE',
      upper_bound: this.filterValue[1] ?? undefined,
      upper_bound_censor,
    };
  }
}
