import type { Filter } from '../../models/filter.models';
import type { FilterAbstractKwArgs } from '../abstracts/FilterAbstract';
import { FilterAbstract } from '../abstracts/FilterAbstract';

export type TextFilterKwArgs<TBackendFilter = unknown> = FilterAbstractKwArgs<string, TBackendFilter, TextFilter<TBackendFilter>>;

export class TextFilter<TBackendFilter = unknown> extends FilterAbstract<string, TBackendFilter> implements Filter<string, string, TBackendFilter> {
  public filterValue: string = '';
  public initialFilterValue: string = '';
  public override supportsMissingValuesFilter = true;

  public constructor(kwArgs: TextFilterKwArgs<TBackendFilter>) {
    super(kwArgs);
  }

  public getPresentationValue(value?: unknown): string {
    const usedValue = value as string ?? this.filterValue;
    return usedValue ?? '';
  }

  public matchRowValue(rowValue: string): boolean {
    if (!this.filterValue) {
      return true;
    }

    if (!rowValue) {
      return false;
    }
    return String(rowValue).toLocaleLowerCase().includes(String(this.filterValue).toLocaleLowerCase());
  }

}
