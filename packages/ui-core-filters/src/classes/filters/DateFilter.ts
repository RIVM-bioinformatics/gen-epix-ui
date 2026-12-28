import {
  format,
  isAfter,
  isBefore,
  isDate,
  isEqual,
  isValid,
} from 'date-fns';
import { DATE_FORMAT } from '@gen-epix/ui-core/constants/date.constants';

import type { FilterAbstractKwArgs } from '../abstracts/FilterAbstract';
import { FilterAbstract } from '../abstracts/FilterAbstract';
import type { Filter } from '../../models/filter.models';

export interface DateFilterKwArgs<TBackendFilter = unknown> extends FilterAbstractKwArgs<[Date | null, Date | null], TBackendFilter, DateFilter<TBackendFilter>> {
  backendFilterType?: 'DATE_RANGE' | 'PARTIAL_DATE_RANGE';
  dateFormat?: typeof DATE_FORMAT[keyof typeof DATE_FORMAT];
  dateParser: (date: string) => Date;
  maxDate: Date;
  minDate: Date;
}

export class DateFilter<TBackendFilter = unknown> extends FilterAbstract<[Date | null, Date | null], TBackendFilter> implements Filter<[Date | null, Date | null], string, TBackendFilter> {
  public backendFilterType: 'DATE_RANGE' | 'PARTIAL_DATE_RANGE';
  public dateFormat: typeof DATE_FORMAT[keyof typeof DATE_FORMAT];
  public dateParser: (date: string) => Date;
  public filterValue: [Date | null, Date | null] = [null, null];
  public initialFilterValue: [Date | null, Date | null] = [null, null];
  public maxDate: Date;
  public minDate: Date;
  public override supportsMissingValuesFilter = true;

  public constructor(kwArgs: DateFilterKwArgs<TBackendFilter>) {
    super(kwArgs);
    this.minDate = kwArgs.minDate;
    this.maxDate = kwArgs.maxDate;
    this.dateParser = kwArgs.dateParser;
    this.dateFormat = kwArgs.dateFormat ?? DATE_FORMAT.DATE;
    this.backendFilterType = kwArgs.backendFilterType ?? 'DATE_RANGE';
  }

  public fromURLSearchParameterValue(searchParameterValue: string): [Date | null, Date | null] {
    try {
      const parsedValue = this.parseFilterValueFromURLSearchParameterValue(searchParameterValue);
      if (!Array.isArray(parsedValue)) {
        throw new TypeError('Date filter URL value must be an array.');
      }

      const sanitizedValue = parsedValue.map(value => {
        if (typeof value !== 'string' || !value) {
          return null;
        }
        const date = this.dateParser(value);
        return isDate(date) && isValid(date) ? date : null;
      });
      if (sanitizedValue.length !== 2) {
        return [null, null];
      }
      return sanitizedValue as [Date | null, Date | null];
    } catch (error) {
      console.error(`Error parsing search parameter value for label ${this.label} and value ${searchParameterValue}`, error);
      return [null, null];
    }
  }

  public getPresentationValue(value?: unknown): string {
    const usedValue = value as [Date, Date] ?? this.filterValue;

    let left: string;
    let right: string;
    try {
      left = usedValue[0] ? format(usedValue[0], this.dateFormat) : '...';
    } catch (_e: unknown) {
      left = '...';
    }
    try {
      right = usedValue[1] ? format(usedValue[1], this.dateFormat) : '...';
    } catch (_e: unknown) {
      right = '...';
    }

    return `${left} - ${right}`;
  }

  public matchRowValue(rowValue: string): boolean {
    if (!this.filterValue) {
      return true;
    }
    const left = this.filterValue[0];
    const right = this.filterValue[1];

    if (!isDate(left) && !isDate(right)) {
      return true;
    }
    if (!rowValue) { // empty string
      return false;
    }
    const rowDateValue = this.dateParser(rowValue);

    if (isDate(left) && isDate(right)) {
      return (isAfter(rowDateValue, left) || isEqual(rowDateValue, left)) && (isBefore(rowDateValue, right) || isEqual(rowDateValue, right));
    }
    if (isDate(left)) {
      return isAfter(rowDateValue, left) || isEqual(rowDateValue, left);
    }
    if (!isDate(right)) {
      return true;
    }
    return isBefore(rowDateValue, right) || isEqual(rowDateValue, right);
  }

}
