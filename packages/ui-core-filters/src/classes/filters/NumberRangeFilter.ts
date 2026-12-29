import type { Filter } from '../../models/filter.models';
import type { FilterAbstractKwArgs } from '../abstracts/FilterAbstract';
import { FilterAbstract } from '../abstracts/FilterAbstract';

export interface NumberRangeFilterKwArgs<TBackendFilter = unknown> extends FilterAbstractKwArgs<[null | number, null | number], TBackendFilter, NumberRangeFilter<TBackendFilter>> {
  max: number;
  min: number;
}

export class NumberRangeFilter<TBackendFilter = unknown> extends FilterAbstract<[null | number, null | number], TBackendFilter> implements Filter<[null | number, null | number], number, TBackendFilter> {
  public filterValue: [null | number, null | number] = [null, null];
  public initialFilterValue: [null | number, null | number] = [null, null];
  public max: number;
  public min: number;
  public override supportsMissingValuesFilter = true;

  public constructor(kwArgs: NumberRangeFilterKwArgs<TBackendFilter>) {
    super(kwArgs);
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

}
