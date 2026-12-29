import {
  format,
  isDate,
  isValid,
} from 'date-fns';
import { singleton } from 'tsyringe';
import type {
  CommonDbCompositeFilter,
  CommonDbExistsFilter,
  CommonDbFiltersInner,
} from '@gen-epix/api-commondb';
import { CommonDbComparisonOperator } from '@gen-epix/api-commondb';
import { DATE_FORMAT } from '@gen-epix/ui-core/constants/date.constants';
import type { FilterFactory } from '@gen-epix/ui-core-filters/models/filter.models';
import {
  BooleanFilter,
  DateFilter,
  GeoFilter,
  MultiSelectFilter,
  NumberRangeFilter,
  TextFilter,
} from '@gen-epix/ui-core-filters/classes/filters';
import type {
  BooleanFilterKwArgs,
  DateFilterKwArgs,
  GeoFilterKwArgs,
  MultiSelectFilterKwArgs,
  NumberRangeFilterKwArgs,
  TextFilterKwArgs,
} from '@gen-epix/ui-core-filters/classes/filters';
import type { FilterAbstract } from '@gen-epix/ui-core-filters/classes/abstracts/FilterAbstract';

/**
 * Creates builtin ui-core-filters filters pre-wired with mappers that
 * serialize them to CommonDb backend filters. This is where the generated
 * api-commondb filter shapes are consumed; ui-core-filters itself stays
 * API-agnostic.
 */
@singleton()
export class CommonDbFilterFactory implements FilterFactory<CommonDbFiltersInner> {
  private static toBackendFilterWithMissingValues(
    filter: FilterAbstract<unknown, CommonDbFiltersInner>,
    valueFilter?: CommonDbFiltersInner,
  ): CommonDbFiltersInner | undefined {
    if (!filter.includeMissingValues) {
      return valueFilter;
    }

    const missingValuesFilter: CommonDbExistsFilter = {
      invert: true,
      key: filter.id,
      type: 'EXISTS',
    };

    if (!valueFilter) {
      return missingValuesFilter;
    }

    const compositeFilter: CommonDbCompositeFilter = {
      filters: [valueFilter, missingValuesFilter],
      operator: 'OR',
      type: 'COMPOSITE',
    };

    return compositeFilter;
  }

  public createBooleanFilter(kwArgs: BooleanFilterKwArgs<CommonDbFiltersInner>): BooleanFilter<CommonDbFiltersInner> {
    return new BooleanFilter({
      ...kwArgs,
      toBackendFilter: () => {
        throw new Error('Not implemented');
      },
      toBackendFilterWithMissingValues: CommonDbFilterFactory.toBackendFilterWithMissingValues,
    });
  }

  public createDateFilter(kwArgs: DateFilterKwArgs<CommonDbFiltersInner>): DateFilter<CommonDbFiltersInner> {
    return new DateFilter({
      ...kwArgs,
      toBackendFilter: (filter) => {
        if (filter.isInitialFilterValue()) {
          return undefined;
        }

        const lowerBound = filter.filterValue[0];
        const upperBound = filter.filterValue[1];
        const lowerBoundDate = isDate(lowerBound) && isValid(lowerBound) ? lowerBound : undefined;
        const upperBoundDate = isDate(upperBound) && isValid(upperBound) ? upperBound : undefined;

        return {
          key: filter.id,
          lower_bound: lowerBoundDate ? format(lowerBoundDate, DATE_FORMAT.DATE) : undefined,
          lower_bound_censor: lowerBoundDate ? '>=' : undefined,
          type: filter.backendFilterType,
          upper_bound: upperBoundDate ? format(upperBoundDate, DATE_FORMAT.DATE) : undefined,
          upper_bound_censor: upperBoundDate ? '<=' : undefined,
        };
      },
      toBackendFilterWithMissingValues: CommonDbFilterFactory.toBackendFilterWithMissingValues,
    });
  }

  public createGeoFilter(kwArgs: GeoFilterKwArgs<CommonDbFiltersInner>): GeoFilter<CommonDbFiltersInner> {
    return new GeoFilter({
      ...kwArgs,
      toBackendFilter: (filter) => {
        if (filter.isInitialFilterValue()) {
          return undefined;
        }

        return {
          key: filter.id,
          members: filter.filterValue,
          type: 'STRING_SET',
        };
      },
      toBackendFilterWithMissingValues: CommonDbFilterFactory.toBackendFilterWithMissingValues,
    });
  }

  public createMultiSelectFilter(kwArgs: MultiSelectFilterKwArgs<CommonDbFiltersInner>): MultiSelectFilter<CommonDbFiltersInner> {
    return new MultiSelectFilter({
      ...kwArgs,
      toBackendFilter: (filter) => {
        if (filter.isInitialFilterValue()) {
          return undefined;
        }

        const numberValues = filter.filterValue.filter((value): value is number => typeof value === 'number');
        if (numberValues.length === filter.filterValue.length) {
          return {
            key: filter.id,
            members: numberValues,
            type: 'NUMBER_SET',
          };
        }

        const stringValues = filter.filterValue.filter((value): value is string => typeof value === 'string');
        if (stringValues.length === filter.filterValue.length) {
          return {
            key: filter.id,
            members: stringValues,
            type: 'STRING_SET',
          };
        }

        throw new TypeError('A multi-select filter cannot mix string and number values.');
      },
      toBackendFilterWithMissingValues: CommonDbFilterFactory.toBackendFilterWithMissingValues,
    });
  }

  public createNumberRangeFilter(kwArgs: NumberRangeFilterKwArgs<CommonDbFiltersInner>): NumberRangeFilter<CommonDbFiltersInner> {
    return new NumberRangeFilter({
      ...kwArgs,
      toBackendFilter: (filter) => {
        if (filter.isInitialFilterValue()) {
          return undefined;
        }
        let upper_bound_censor: CommonDbComparisonOperator | undefined;
        if (filter.filterValue[0] === filter.filterValue[1]) {
          upper_bound_censor = CommonDbComparisonOperator.Less_Than_Or_Equal_To;
        } else if (filter.filterValue[1] !== null && Number.isFinite(filter.filterValue[1])) {
          upper_bound_censor = CommonDbComparisonOperator.Less_Than;
        }

        return {
          key: filter.id,
          lower_bound: filter.filterValue[0] ?? undefined,
          lower_bound_censor: Number.isFinite(filter.filterValue[0]) ? CommonDbComparisonOperator.Greater_Than_Or_Equal_To : undefined,
          type: 'NUMBER_RANGE',
          upper_bound: filter.filterValue[1] ?? undefined,
          upper_bound_censor,
        };
      },
      toBackendFilterWithMissingValues: CommonDbFilterFactory.toBackendFilterWithMissingValues,
    });
  }

  public createTextFilter(kwArgs: TextFilterKwArgs<CommonDbFiltersInner>): TextFilter<CommonDbFiltersInner> {
    return new TextFilter({
      ...kwArgs,
      toBackendFilter: (filter) => {
        if (filter.isInitialFilterValue()) {
          return undefined;
        }

        return {
          key: filter.id,
          pattern: `.*${filter.filterValue}.*`,
          type: 'REGEX',
        };
      },
      toBackendFilterWithMissingValues: CommonDbFilterFactory.toBackendFilterWithMissingValues,
    });
  }
}
