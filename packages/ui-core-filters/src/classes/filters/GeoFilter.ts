import type { AutoCompleteOption } from '@gen-epix/ui-core-form/models/form.models';

import type { Filter } from '../../models/filter.models';
import type { FilterAbstractKwArgs } from '../abstracts/FilterAbstract';
import { FilterAbstract } from '../abstracts/FilterAbstract';

export interface GeoFilterKwArgs<TBackendFilter = unknown> extends FilterAbstractKwArgs<string[], TBackendFilter, GeoFilter<TBackendFilter>> {
  options: AutoCompleteOption[];
}

export class GeoFilter<TBackendFilter = unknown> extends FilterAbstract<string[], TBackendFilter> implements Filter<string[], string, TBackendFilter> {
  public filterValue: string[] = [];
  public initialFilterValue: string[] = [];
  public options: AutoCompleteOption[];
  public override supportsMissingValuesFilter = true;
  private readonly optionsMap: Map<string, string> = new Map<string, string>();

  public constructor(kwArgs: GeoFilterKwArgs<TBackendFilter>) {
    super(kwArgs);
    this.options = kwArgs.options;
    kwArgs.options.forEach(option => {
      if (typeof option.value === 'string') {
        this.optionsMap.set(option.value, option.label ?? '');
      }
    });
  }

  public getPresentationValue(value?: unknown): string {
    const usedValues = value as string[] ?? this.filterValue;
    return usedValues.map(v => this.optionsMap.get(v)).join(', ');
  }

  public matchRowValue(rowValue: string): boolean {
    if (!this.filterValue) {
      return true;
    }

    if (!this.filterValue || !Array.isArray(this.filterValue) || this.filterValue.length === 0) {
      return true;
    }
    return (this.filterValue).includes(rowValue);
  }

}
