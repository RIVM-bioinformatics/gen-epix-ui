import type { FilterFactory } from '../../models/filter.models';

import { BooleanFilter } from './BooleanFilter';
import type { BooleanFilterKwArgs } from './BooleanFilter';
import { DateFilter } from './DateFilter';
import type { DateFilterKwArgs } from './DateFilter';
import { GeoFilter } from './GeoFilter';
import type { GeoFilterKwArgs } from './GeoFilter';
import { MultiSelectFilter } from './MultiSelectFilter';
import type { MultiSelectFilterKwArgs } from './MultiSelectFilter';
import { NumberRangeFilter } from './NumberRangeFilter';
import type { NumberRangeFilterKwArgs } from './NumberRangeFilter';
import { TextFilter } from './TextFilter';
import type { TextFilterKwArgs } from './TextFilter';

/**
 * Creates builtin filters without backend mappers, for frontend-only
 * filtering. Applications that send filters to a backend inject their own
 * FilterFactory implementation instead.
 */
export class DefaultFilterFactory implements FilterFactory {
  public createBooleanFilter(kwArgs: BooleanFilterKwArgs): BooleanFilter {
    return new BooleanFilter(kwArgs);
  }

  public createDateFilter(kwArgs: DateFilterKwArgs): DateFilter {
    return new DateFilter(kwArgs);
  }

  public createGeoFilter(kwArgs: GeoFilterKwArgs): GeoFilter {
    return new GeoFilter(kwArgs);
  }

  public createMultiSelectFilter(kwArgs: MultiSelectFilterKwArgs): MultiSelectFilter {
    return new MultiSelectFilter(kwArgs);
  }

  public createNumberRangeFilter(kwArgs: NumberRangeFilterKwArgs): NumberRangeFilter {
    return new NumberRangeFilter(kwArgs);
  }

  public createTextFilter(kwArgs: TextFilterKwArgs): TextFilter {
    return new TextFilter(kwArgs);
  }
}
