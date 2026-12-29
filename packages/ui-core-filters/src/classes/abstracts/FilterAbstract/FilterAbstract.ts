export enum FILTER_MODE {
  BACKEND = 'BACKEND',
  FRONTEND = 'FRONTEND',
}

export const DEFAULT_FILTER_GROUP = 'DEFAULT';

/**
 * Maps a filter instance to the backend filter representation of the
 * consuming application. Core filters stay agnostic of any API shape;
 * applications inject these mappers (see FilterFactory).
 */
export type BackendFilterMapper<TFilter, TBackendFilter> = (filter: TFilter) => TBackendFilter | undefined;

export type BackendFilterWithMissingValuesMapper<TFilter, TBackendFilter> = (
  filter: TFilter,
  valueFilter?: TBackendFilter,
) => TBackendFilter | undefined;

/** Constructor view of the kwArgs: mappers are stored type-erased. */
export type FilterAbstractConstructorKwArgs<TFilterValue = unknown, TBackendFilter = unknown> = {
  toBackendFilter?: BackendFilterMapper<never, TBackendFilter>;
  toBackendFilterWithMissingValues?: BackendFilterWithMissingValuesMapper<never, TBackendFilter>;
} & Omit<
  FilterAbstractKwArgs<TFilterValue, TBackendFilter>,
  'toBackendFilter' | 'toBackendFilterWithMissingValues'
>;

export interface FilterAbstractKwArgs<TFilterValue = unknown, TBackendFilter = unknown, TFilter extends FilterAbstract<TFilterValue, TBackendFilter> = FilterAbstract<TFilterValue, TBackendFilter>> {
  filterDimensionId?: string;
  filterMode: FILTER_MODE;
  filterPriority: string;
  id: string;
  label: string;
  toBackendFilter?: BackendFilterMapper<TFilter, TBackendFilter>;
  toBackendFilterWithMissingValues?: BackendFilterWithMissingValuesMapper<TFilter, TBackendFilter>;
}

interface FilterURLSearchParameterState {
  genEpixFilterState: 1;
  genEpixFilterValue: unknown;
  includeMissingValues: true;
}

export abstract class FilterAbstract<TFilterValue, TBackendFilter = unknown> {
  public filterDimensionId: null | string;
  public filterMode: FILTER_MODE;
  public filterPriority: string;
  public abstract filterValue: TFilterValue;
  public id: string;
  public includeMissingValues: boolean = false;
  public abstract initialFilterValue: TFilterValue;
  public label: string;
  public showInSidebar: boolean = true;
  public supportsMissingValuesFilter: boolean = false;
  public get includeMissingValuesFormFieldName(): string {
    const encodedId = encodeURIComponent(this.id).replaceAll('.', '%2E');
    return `__includeMissingValues_${encodedId}`;
  }
  // Stored type-erased so FilterAbstract stays assignable across backend filter types.
  private readonly backendFilterMapper?: BackendFilterMapper<never, unknown>;

  private readonly backendFilterWithMissingValuesMapper?: BackendFilterWithMissingValuesMapper<never, unknown>;

  public constructor(kwArgs: FilterAbstractConstructorKwArgs<TFilterValue, TBackendFilter>) {
    this.id = kwArgs.id;
    this.label = kwArgs.label;
    this.filterMode = kwArgs.filterMode;
    this.filterPriority = kwArgs.filterPriority;
    this.filterDimensionId = kwArgs.filterDimensionId ?? null;
    this.backendFilterMapper = kwArgs.toBackendFilter;
    this.backendFilterWithMissingValuesMapper = kwArgs.toBackendFilterWithMissingValues as BackendFilterWithMissingValuesMapper<never, unknown> | undefined;
  }

  public static isMissingValue(value: unknown): boolean {
    return value === null
      || value === undefined
      || value === ''
      || (Array.isArray(value) && value.length === 0);
  }

  private static isFilterURLSearchParameterState(value: unknown): value is FilterURLSearchParameterState {
    return typeof value === 'object'
      && value !== null
      && !Array.isArray(value)
      && 'genEpixFilterState' in value
      && value.genEpixFilterState === 1
      && 'genEpixFilterValue' in value
      && 'includeMissingValues' in value
      && value.includeMissingValues === true;
  }

  public fromURLSearchParameterValue(searchParameterValue: string): null | TFilterValue {
    try {
      return this.parseFilterValueFromURLSearchParameterValue(searchParameterValue) as TFilterValue;
    } catch (error) {
      console.error('Error parsing search parameter value:', error);
      return null;
    }
  }

  public isFilterActive(value?: unknown, includeMissingValues: boolean = this.includeMissingValues): boolean {
    return includeMissingValues || !this.isInitialFilterValue(value);
  }

  public isInitialFilterValue(value?: unknown): boolean {
    const usedValue = value !== undefined ? value : this.filterValue;
    return JSON.stringify(usedValue) === JSON.stringify(this.initialFilterValue);
  }

  public matchRowValueIncludingMissingValues(
    rowValue: unknown,
    matchRowValue: (value: unknown) => boolean,
  ): boolean {
    if (!this.includeMissingValues) {
      return matchRowValue(rowValue);
    }

    if (this.isInitialFilterValue()) {
      return FilterAbstract.isMissingValue(rowValue);
    }

    if (FilterAbstract.isMissingValue(rowValue)) {
      return true;
    }

    return matchRowValue(rowValue);
  }

  public setFilterValue(value: unknown): void {
    this.filterValue = value as TFilterValue;
  }

  public setIncludeMissingValues(includeMissingValues: boolean): void {
    this.includeMissingValues = includeMissingValues;
  }

  public toBackendFilter(): TBackendFilter | undefined {
    return this.backendFilterMapper?.(this as never) as TBackendFilter | undefined;
  }

  public toBackendFilterWithMissingValues(valueFilter?: TBackendFilter): TBackendFilter | undefined {
    if (this.backendFilterWithMissingValuesMapper) {
      return this.backendFilterWithMissingValuesMapper(this as never, valueFilter) as TBackendFilter | undefined;
    }
    return valueFilter;
  }

  public toURLSearchParameterValue(): string {
    const serializedFilterValue = JSON.stringify(this.filterValue);
    if (serializedFilterValue === undefined) {
      throw new TypeError('Filter value cannot be serialized as JSON.');
    }
    if (!this.includeMissingValues) {
      return serializedFilterValue;
    }

    const searchParameterValue = JSON.stringify({
      genEpixFilterState: 1,
      genEpixFilterValue: this.filterValue,
      includeMissingValues: true,
    });
    if (searchParameterValue === undefined) {
      throw new TypeError('Filter value cannot be serialized as JSON.');
    }
    return searchParameterValue;
  }

  protected parseFilterValueFromURLSearchParameterValue(searchParameterValue: string): unknown {
    this.includeMissingValues = false;
    const parsedValue: unknown = JSON.parse(searchParameterValue);

    if (!FilterAbstract.isFilterURLSearchParameterState(parsedValue)) {
      return parsedValue;
    }

    this.includeMissingValues = parsedValue.includeMissingValues;
    return parsedValue.genEpixFilterValue;
  }
}
