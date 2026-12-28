import type { TFunction } from 'i18next';

import type { FilterAbstract } from '../classes/abstracts/FilterAbstract/FilterAbstract';
import type {
  BooleanFilter,
  BooleanFilterKwArgs,
  DateFilter,
  DateFilterKwArgs,
  GeoFilter,
  GeoFilterKwArgs,
  MultiSelectFilter,
  MultiSelectFilterKwArgs,
  NumberRangeFilter,
  NumberRangeFilterKwArgs,
  TextFilter,
  TextFilterKwArgs,
} from '../classes/filters';

export type BuiltinFilter<TBackendFilter = unknown> =
  | BooleanFilter<TBackendFilter>
  | DateFilter<TBackendFilter>
  | GeoFilter<TBackendFilter>
  | MultiSelectFilter<TBackendFilter>
  | NumberRangeFilter<TBackendFilter>
  | TextFilter<TBackendFilter>;

export interface Filter<TFilterValue, TRowValue, TBackendFilter = unknown> {
  filterValue: TFilterValue;
  getPresentationValue: (value?: unknown, t?: TFunction<'translation', undefined>) => string;
  initialFilterValue: TFilterValue;
  isInitialFilterValue: (value?: unknown) => boolean;
  label: string;
  matchRowValue: (rowValue: TRowValue) => boolean;
  setFilterValue: (value: unknown) => void;
  toBackendFilter: () => TBackendFilter | undefined;
}

export type FilterDimension = {
  allowMultipleVisibleFilters: boolean;
  allowOnlyPreferredFilter: boolean;
  description: string;
  filterIds: string[];
  id: string;
  label: string;
  preferredFilterId: string;
};

/**
 * Creates builtin filters pre-wired with the backend filter mappers of the
 * consuming application. `DefaultFilterFactory` creates frontend-only
 * filters; applications with a backend provide their own implementation
 * (for example `CommonDbFilterFactory` in ui-client-common).
 */
export interface FilterFactory<TBackendFilter = unknown> {
  createBooleanFilter: (kwArgs: BooleanFilterKwArgs<TBackendFilter>) => BooleanFilter<TBackendFilter>;
  createDateFilter: (kwArgs: DateFilterKwArgs<TBackendFilter>) => DateFilter<TBackendFilter>;
  createGeoFilter: (kwArgs: GeoFilterKwArgs<TBackendFilter>) => GeoFilter<TBackendFilter>;
  createMultiSelectFilter: (kwArgs: MultiSelectFilterKwArgs<TBackendFilter>) => MultiSelectFilter<TBackendFilter>;
  createNumberRangeFilter: (kwArgs: NumberRangeFilterKwArgs<TBackendFilter>) => NumberRangeFilter<TBackendFilter>;
  createTextFilter: (kwArgs: TextFilterKwArgs<TBackendFilter>) => TextFilter<TBackendFilter>;
}

export type FilterInstance<TBackendFilter = unknown> = FilterAbstract<unknown, TBackendFilter>
  & Pick<Filter<never, never, TBackendFilter>, 'matchRowValue'>
  & Pick<Filter<unknown, never, TBackendFilter>, 'getPresentationValue' | 'toBackendFilter'>;

export type Filters<TExtraFilters = FilterInstance, TBackendFilter = unknown> = Array<BuiltinFilter<TBackendFilter> | TExtraFilters>;

export type FilterValues = { [key: string]: unknown };
