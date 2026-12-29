import {
  Checkbox,
  FormControlLabel,
  Tooltip,
} from '@mui/material';
import type { UnwrapArray } from '@gen-epix/ui-core/models/generic.models';
import {
  useController,
  useWatch,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useStore } from 'zustand';
import {
  BooleanFilter,
  DateFilter,
  GeoFilter,
  MultiSelectFilter,
  NumberRangeFilter,
  TextFilter,
} from '@gen-epix/ui-core-filters/classes/filters';
import type {
  Filters,
  FilterValues,
} from '@gen-epix/ui-core-filters/models/filter.models';
import { BooleanFilterField } from '@gen-epix/ui-core-filters/components/filters/BooleanFilterField';
import { DateFilterField } from '@gen-epix/ui-core-filters/components/filters/DateFilterField';
import { GeoFilterField } from '@gen-epix/ui-core-filters/components/filters/GeoFilterField';
import { MultiSelectFilterField } from '@gen-epix/ui-core-filters/components/filters/MultiSelectFilterField';
import { NumberRangeFilterField } from '@gen-epix/ui-core-filters/components/filters/NumberRangeFilterField';
import { TextFilterField } from '@gen-epix/ui-core-filters/components/filters/TextFilterField';

import { useTableStoreContext } from '../../../stores/tableStore';

export type TableFilterProps = {
  readonly filter: UnwrapArray<Filters>;
};

export const TableFilter = ({ filter }: TableFilterProps) => {
  const { field } = useController({
    defaultValue: filter.includeMissingValues,
    name: filter.includeMissingValuesFormFieldName,
  });
  const { t } = useTranslation();
  const tableStore = useTableStoreContext();
  const showMissingValuesFilter = useStore(tableStore, (state) => state.showMissingValuesFilter);

  const currentFilterValue = useWatch<FilterValues>({ name: filter.id });
  const isInitialFilterValue = filter.isInitialFilterValue(currentFilterValue);
  const label = isInitialFilterValue ? t`Select missing values` : t`Include missing values`;
  const tooltipTitle = isInitialFilterValue
    ? t`When enabled, select only items with missing values.`
    : t`When enabled, include items with missing values alongside items matching the selected values.`;

  return (
    <>
      {filter instanceof TextFilter && <TextFilterField filter={filter} />}
      {filter instanceof BooleanFilter && <BooleanFilterField filter={filter} />}
      {filter instanceof NumberRangeFilter && <NumberRangeFilterField filter={filter} />}
      {filter instanceof MultiSelectFilter && <MultiSelectFilterField filter={filter} />}
      {filter instanceof GeoFilter && <GeoFilterField filter={filter} />}
      {filter instanceof DateFilter && <DateFilterField filter={filter} />}
      {showMissingValuesFilter && filter.supportsMissingValuesFilter && (
        <Tooltip
          arrow
          placement={'top'}
          title={tooltipTitle}
        >
          <FormControlLabel
            control={(
              <Checkbox
                checked={field.value === true}
                name={field.name}
                onBlur={field.onBlur}
                onChange={field.onChange}
              />
            )}
            label={label}
          />
        </Tooltip>
      )}
    </>
  );
};
