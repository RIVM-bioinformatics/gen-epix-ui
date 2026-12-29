import {
  describe,
  expect,
  it,
} from 'vitest';
import { FILTER_MODE } from '@gen-epix/ui-core-filters/classes/abstracts/FilterAbstract';

import { CommonDbFilterFactory } from './CommonDbFilterFactory';

const factory = new CommonDbFilterFactory();

const baseKwArgs = {
  filterMode: FILTER_MODE.BACKEND,
  filterPriority: 'priority',
};

describe('CommonDbFilterFactory', () => {
  it('throws for boolean backend filters, as before', () => {
    const filter = factory.createBooleanFilter({
      ...baseKwArgs,
      id: 'boolean-filter',
      label: 'Boolean filter',
    });

    expect(() => filter.toBackendFilter()).toThrowError(new Error('Not implemented'));
  });

  it('serializes text filters as regex filters and omits unchanged values', () => {
    const filter = factory.createTextFilter({
      ...baseKwArgs,
      id: 'text-filter',
      label: 'Text filter',
    });

    expect(filter.toBackendFilter()).toBeUndefined();

    filter.filterValue = 'a.b';
    expect(filter.toBackendFilter()).toEqual({
      key: 'text-filter',
      pattern: '.*a.b.*',
      type: 'REGEX',
    });
  });

  it('serializes geo and multi-select filters as set filters', () => {
    const geoFilter = factory.createGeoFilter({
      ...baseKwArgs,
      id: 'geo-filter',
      label: 'Geo filter',
      options: [],
    });
    expect(geoFilter.toBackendFilter()).toBeUndefined();
    geoFilter.filterValue = ['beta', 'alpha'];
    expect(geoFilter.toBackendFilter()).toEqual({
      key: 'geo-filter',
      members: ['beta', 'alpha'],
      type: 'STRING_SET',
    });

    const multiSelectFilter = factory.createMultiSelectFilter({
      ...baseKwArgs,
      id: 'multi-select-filter',
      label: 'Multi select filter',
      options: [],
    });
    expect(multiSelectFilter.toBackendFilter()).toBeUndefined();
    multiSelectFilter.filterValue = [2];
    expect(multiSelectFilter.toBackendFilter()).toEqual({
      key: 'multi-select-filter',
      members: [2],
      type: 'NUMBER_SET',
    });
    multiSelectFilter.filterValue = ['beta', 'alpha'];
    expect(multiSelectFilter.toBackendFilter()).toEqual({
      key: 'multi-select-filter',
      members: ['beta', 'alpha'],
      type: 'STRING_SET',
    });
    multiSelectFilter.filterValue = ['alpha', 2];
    expect(() => multiSelectFilter.toBackendFilter()).toThrow('A multi-select filter cannot mix string and number values.');
  });

  it('serializes number ranges with censor operators', () => {
    const filter = factory.createNumberRangeFilter({
      ...baseKwArgs,
      id: 'number-range-filter',
      label: 'Number range filter',
      max: 100,
      min: -100,
    });

    expect(filter.toBackendFilter()).toBeUndefined();

    filter.filterValue = [2, null];
    expect(filter.toBackendFilter()).toEqual({
      key: 'number-range-filter',
      lower_bound: 2,
      lower_bound_censor: '>=',
      type: 'NUMBER_RANGE',
      upper_bound: undefined,
      upper_bound_censor: undefined,
    });

    filter.filterValue = [null, 10];
    expect(filter.toBackendFilter()).toEqual({
      key: 'number-range-filter',
      lower_bound: undefined,
      lower_bound_censor: undefined,
      type: 'NUMBER_RANGE',
      upper_bound: 10,
      upper_bound_censor: '<',
    });

    filter.filterValue = [2, 10];
    expect(filter.toBackendFilter()).toEqual({
      key: 'number-range-filter',
      lower_bound: 2,
      lower_bound_censor: '>=',
      type: 'NUMBER_RANGE',
      upper_bound: 10,
      upper_bound_censor: '<',
    });

    filter.filterValue = [0, 0];
    expect(filter.toBackendFilter()).toEqual({
      key: 'number-range-filter',
      lower_bound: 0,
      lower_bound_censor: '>=',
      type: 'NUMBER_RANGE',
      upper_bound: 0,
      upper_bound_censor: '<=',
    });
  });

  it('serializes date ranges and omits invalid or unchanged bounds', () => {
    const createDate = (value: string): Date => new Date(`${value}T12:00:00.000Z`);
    const filter = factory.createDateFilter({
      ...baseKwArgs,
      backendFilterType: 'PARTIAL_DATE_RANGE',
      dateParser: (value: string) => createDate(value),
      id: 'date-filter',
      label: 'Date filter',
      maxDate: createDate('2025-12-31'),
      minDate: createDate('2020-01-01'),
    });

    expect(filter.toBackendFilter()).toBeUndefined();

    filter.filterValue = [createDate('2024-01-02'), createDate('2024-01-04')];
    expect(filter.toBackendFilter()).toEqual({
      key: 'date-filter',
      lower_bound: '2024-01-02',
      lower_bound_censor: '>=',
      type: 'PARTIAL_DATE_RANGE',
      upper_bound: '2024-01-04',
      upper_bound_censor: '<=',
    });

    filter.filterValue = [createDate('2024-01-02'), null];
    expect(filter.toBackendFilter()).toEqual({
      key: 'date-filter',
      lower_bound: '2024-01-02',
      lower_bound_censor: '>=',
      type: 'PARTIAL_DATE_RANGE',
      upper_bound: undefined,
      upper_bound_censor: undefined,
    });

    filter.filterValue = [new Date(Number.NaN), createDate('2024-01-04')];
    expect(filter.toBackendFilter()).toEqual({
      key: 'date-filter',
      lower_bound: undefined,
      lower_bound_censor: undefined,
      type: 'PARTIAL_DATE_RANGE',
      upper_bound: '2024-01-04',
      upper_bound_censor: '<=',
    });
  });

  it('builds Exists and nested OR backend filters for missing values', () => {
    const filter = factory.createTextFilter({
      ...baseKwArgs,
      id: 'text-filter',
      label: 'Text filter',
    });
    filter.filterValue = 'value';
    const valueFilter = filter.toBackendFilter();

    expect(filter.toBackendFilterWithMissingValues(valueFilter)).toBe(valueFilter);

    filter.setIncludeMissingValues(true);
    expect(filter.toBackendFilterWithMissingValues()).toEqual({
      invert: true,
      key: 'text-filter',
      type: 'EXISTS',
    });
    expect(filter.toBackendFilterWithMissingValues(valueFilter)).toEqual({
      filters: [
        valueFilter,
        {
          invert: true,
          key: 'text-filter',
          type: 'EXISTS',
        },
      ],
      operator: 'OR',
      type: 'COMPOSITE',
    });
  });
});
