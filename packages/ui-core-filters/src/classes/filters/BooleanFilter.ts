import type { TFunction } from 'i18next';

import type { FilterAbstractKwArgs } from '../abstracts/FilterAbstract';
import { FilterAbstract } from '../abstracts/FilterAbstract';
import type { Filter } from '../../models/filter.models';

export type BooleanFilterKwArgs<TBackendFilter = unknown> = FilterAbstractKwArgs<boolean | null, TBackendFilter, BooleanFilter<TBackendFilter>>;

export class BooleanFilter<TBackendFilter = unknown> extends FilterAbstract<boolean | null, TBackendFilter> implements Filter<boolean | null, boolean | null | undefined, TBackendFilter> {
  public filterValue: boolean | null = null;
  public initialFilterValue: boolean | null = null;
  public override supportsMissingValuesFilter = true;

  public constructor(kwArgs: BooleanFilterKwArgs<TBackendFilter>) {
    super(kwArgs);
  }

  public getPresentationValue(value?: unknown, t?: TFunction<'translation', undefined>): string {
    const usedValue = value as string ?? this.filterValue;
    if (usedValue) {
      return t ? t('Yes') : 'Yes';
    }
    return t ? t('No') : 'No';
  }

  public matchRowValue(rowValue: boolean | null | undefined): boolean {
    if (this.filterValue === null || this.filterValue === undefined) {
      return true;
    }

    if (rowValue === null || rowValue === undefined) {
      return false;
    }

    return rowValue === this.filterValue;
  }

}
