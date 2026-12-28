import intersection from 'lodash/intersection';
import isNumber from 'lodash/isNumber';
import type { OptionBase } from '@gen-epix/ui-core-form/models/form.models';

import type { FilterAbstractKwArgs } from '../abstracts/FilterAbstract';
import { FilterAbstract } from '../abstracts/FilterAbstract';
import type { Filter } from '../../models/filter.models';

export interface MultiSelectFilterKwArgs<TBackendFilter = unknown> extends FilterAbstractKwArgs<MultiSelectOptionValue[], TBackendFilter, MultiSelectFilter<TBackendFilter>> {
  maxNumOptionsExpanded?: number;
  options: OptionBase<MultiSelectOptionValue>[];
}

type MultiSelectOptionValue = number | string;


export class MultiSelectFilter<TBackendFilter = unknown> extends FilterAbstract<MultiSelectOptionValue[], TBackendFilter> implements Filter<MultiSelectOptionValue[], MultiSelectOptionValue | MultiSelectOptionValue[], TBackendFilter> {
  public filterValue: MultiSelectOptionValue[] = [];
  public initialFilterValue: MultiSelectOptionValue[] = [];
  public maxNumOptionsExpanded = 5;
  public options: OptionBase<MultiSelectOptionValue>[];
  public override supportsMissingValuesFilter = true;
  private readonly optionsMap: Map<MultiSelectOptionValue, string> = new Map<MultiSelectOptionValue, string>();

  public constructor(kwArgs: MultiSelectFilterKwArgs<TBackendFilter>) {
    super(kwArgs);
    this.options = kwArgs.options;
    if (isNumber(kwArgs.maxNumOptionsExpanded) && !Number.isNaN(kwArgs.maxNumOptionsExpanded)) {
      this.maxNumOptionsExpanded = kwArgs.maxNumOptionsExpanded;
    }
    kwArgs.options.forEach(option => {
      if (option.value !== undefined) {
        this.optionsMap.set(option.value, option.label ?? '');
      }
    });
  }

  public getPresentationValue(value?: unknown): string {
    const usedValues = value as MultiSelectOptionValue[] ?? this.filterValue;
    return usedValues.map(v => this.optionsMap.get(v)).join(', ');
  }

  public matchRowValue(rowValue: MultiSelectOptionValue | MultiSelectOptionValue[]): boolean {
    if (!this.filterValue) {
      return true;
    }

    if (!this.filterValue || !Array.isArray(this.filterValue) || this.filterValue.length === 0) {
      return true;
    }
    if (Array.isArray(rowValue)) {
      return intersection(rowValue, this.filterValue).length > 0;
    }
    return (this.filterValue).includes(rowValue);
  }

}
