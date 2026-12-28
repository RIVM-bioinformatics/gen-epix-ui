import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import {
  Box,
  Button,
  Divider,
  IconButton,
} from '@mui/material';
import {
  useCallback,
  useMemo,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import {
  FormProvider,
  useForm,
  useWatch,
} from 'react-hook-form';
import { useStore } from 'zustand';
import { useStoreWithEqualityFn } from 'zustand/traditional';
import { TestIdUtil } from '@gen-epix/ui-core/utils/TestIdUtil';
import type { SidebarItemSharedProps } from '@gen-epix/ui-core-components/components/Sidebar';
import type { FilterValues } from '@gen-epix/ui-core-filters/models/filter.models';

import { useTableStoreContext } from '../../../stores/tableStore';

import { TableFilter } from './TableFilter';
import { TableFiltersSidebarItemContentFilterDimension } from './TableFiltersSidebarItemContentFilterDimension';

type TableFiltersSidebarItemContentProps = Pick<SidebarItemSharedProps, 'onClose'>;

export const TableFiltersSidebarItemContent = <TRowData, TDataContext = null>({ onClose }: TableFiltersSidebarItemContentProps) => {
  const { t } = useTranslation();

  const tableStore = useTableStoreContext<TRowData, TDataContext>();
  const setFilterValues = useStore(tableStore, (state) => state.setFilterValues);
  const filterDimensions = useStore(tableStore, (state) => state.filterDimensions);
  const filters = useStoreWithEqualityFn(tableStore, (state) => state.filters, (a, b) => JSON.stringify(a.map(filter => [filter.filterValue, filter.includeMissingValues])) === JSON.stringify(b.map(filter => [filter.filterValue, filter.includeMissingValues])));
  const hasActiveFilter = useStore(tableStore, (state) => state.filters.some(filter => filter.isFilterActive()));
  const showMissingValuesFilter = useStore(tableStore, (state) => state.showMissingValuesFilter);
  const resetFilters = useStore(tableStore, (state) => state.resetFilters);
  const visibleFilterWithinDimensions = useStore(tableStore, (state) => state.visibleFilterWithinDimensions);
  const setVisibleFilterWithinDimensions = useStore(tableStore, (state) => state.setVisibleFilterWithinDimensions);
  const [internalVisibleFilterWithinDimensions, setInternalVisibleFilterWithinDimensions] = useState(visibleFilterWithinDimensions);

  const initialDefaultValues = useMemo<FilterValues>(() => {
    const values: FilterValues = Object.fromEntries(filters.map(filter => [filter.id, filter.initialFilterValue]));
    if (showMissingValuesFilter) {
      filters.forEach(filter => {
        values[filter.includeMissingValuesFormFieldName] = false;
      });
    }
    return values;
  }, [filters, showMissingValuesFilter]);

  const initialValues = useMemo<FilterValues>(() => {
    const values: FilterValues = Object.fromEntries(filters.map(filter => [filter.id, filter.filterValue ?? filter.initialFilterValue]));
    if (showMissingValuesFilter) {
      filters.forEach(filter => {
        values[filter.includeMissingValuesFormFieldName] = filter.includeMissingValues;
      });
    }
    return values;
  }, [filters, showMissingValuesFilter]);

  const formMethods = useForm<FilterValues>({
    defaultValues: initialDefaultValues,
    values: initialValues,
  });

  const onFilterVisibilityChange = useCallback((filterDimensionId: string, filterId: string) => {
    setInternalVisibleFilterWithinDimensions(previous => ({
      ...previous,
      [filterDimensionId]: filterId,
    }));
  }, []);

  const { control, formState: { isDirty }, handleSubmit, reset, setValue } = formMethods;
  const formValues = useWatch({ control, defaultValue: initialValues });

  const hasActiveFormFilters = useMemo(() => {
    return filters.some(filter => filter.isFilterActive(
      formValues[filter.id],
      showMissingValuesFilter && formValues[filter.includeMissingValuesFormFieldName] === true,
    ));
  }, [filters, formValues, showMissingValuesFilter]);

  const onFormSubmit = useCallback(async (formFields: FilterValues): Promise<void> => {
    await setFilterValues(formFields);
    reset(formFields);
    setVisibleFilterWithinDimensions(internalVisibleFilterWithinDimensions);
    onClose();
  }, [internalVisibleFilterWithinDimensions, onClose, reset, setFilterValues, setVisibleFilterWithinDimensions]);

  const onResetButtonClick = useCallback(async () => {
    reset(initialDefaultValues);
    await resetFilters();
    setVisibleFilterWithinDimensions(internalVisibleFilterWithinDimensions);
    onClose();
  }, [initialDefaultValues, internalVisibleFilterWithinDimensions, onClose, reset, resetFilters, setVisibleFilterWithinDimensions]);

  const removeFilter = useCallback((id: string) => {
    const filter = filters.find(candidate => candidate.id === id);

    setValue(id, filter.initialFilterValue, {
      shouldDirty: true,
    });
    if (showMissingValuesFilter) {
      setValue(filter.includeMissingValuesFormFieldName, false, {
        shouldDirty: true,
      });
    }
  }, [filters, setValue, showMissingValuesFilter]);

  const removeFilterCallbacks = useMemo(() => new Map<string, () => void>(
    filters.map(filter => [filter.id, () => removeFilter(filter.id)]),
  ), [filters, removeFilter]);

  const filteredFilters = useMemo(() => filters.filter(filter => filter.showInSidebar), [filters]);

  return (
    <>
      {!!filters && !!initialValues && !!initialDefaultValues && (
        <FormProvider {...formMethods}>
          <Box
            autoComplete={'off'}
            component={'form'}
            id={'Filters'}
            onSubmit={handleSubmit(onFormSubmit)}
            sx={{
              display: 'grid',
              gridTemplateRows: 'max-content auto',
              height: '100%',
            }}
          >
            <Box>
              {isDirty && hasActiveFilter && !hasActiveFormFilters && (
                <Box sx={{ my: 1 }}>
                  {t`All filters have been removed, but have not yet been applied.`}
                </Box>
              )}
              <Box>
                {filters.map(filter => {
                  const value = formValues[filter.id];
                  const includeMissingValues = showMissingValuesFilter
                    && formValues[filter.includeMissingValuesFormFieldName] === true;
                  if (filter.isFilterActive(value, includeMissingValues)) {
                    const selectedValues = filter.isInitialFilterValue(value) ? '' : filter.getPresentationValue(value, t);
                    const presentationValue = [selectedValues, includeMissingValues ? t`Missing` : '']
                      .filter(Boolean)
                      .join(', ');
                    return (
                      <Box
                        key={filter.id}
                        sx={{
                          alignItems: 'center',
                          display: 'grid',
                          gap: 1,
                          gridTemplateColumns: 'auto max-content',
                        }}
                      >
                        <Box>
                          <Box component={'span'}>
                            {filter.label}
                          </Box>
                          <Box component={'span'}>
                            {': '}
                          </Box>
                          <Box component={'strong'}>
                            {presentationValue}
                          </Box>
                        </Box>
                        <IconButton
                          aria-label={t('Remove filter with label {{filterLabel}} and value {{filterValue}}', { filterLabel: filter.label, filterValue: presentationValue })}
                          onClick={removeFilterCallbacks.get(filter.id)}
                          size={'small'}
                        >
                          <CloseIcon />
                        </IconButton>
                      </Box>
                    );
                  }
                  return null;
                })}
              </Box>
              {(hasActiveFilter || isDirty) && (
                <Box
                  sx={{
                    display: 'flex',
                    gap: 1,
                    justifyContent: 'flex-end',
                    marginRight: 1,
                    my: 1,
                  }}
                >
                  <Button
                    {...TestIdUtil.createAttributes('TableFiltersSidebarItem-reset')}
                    color={'primary'}
                    onClick={onResetButtonClick}
                    startIcon={<RestartAltIcon />}
                    variant={'outlined'}
                  >
                    {t`Reset`}
                  </Button>
                  <Button
                    {...TestIdUtil.createAttributes('TableFiltersSidebarItem-apply')}
                    color={'secondary'}
                    startIcon={<CheckIcon />}
                    type={'submit'}
                  >
                    {t`Apply`}
                  </Button>
                </Box>
              )}
            </Box>
            <Box
              sx={{
                overflowY: 'auto',
                paddingRight: 1,
              }}
            >
              {filterDimensions.length > 0 && (
                <>
                  {filterDimensions.filter(dimension => dimension.filterIds.length).map(filterDimension => (
                    <TableFiltersSidebarItemContentFilterDimension
                      filterDimension={filterDimension}
                      key={filterDimension.id}
                      onFilterVisibilityChange={onFilterVisibilityChange}
                      showMissingValuesFilter={showMissingValuesFilter}
                      visibleFilterWithinDimension={internalVisibleFilterWithinDimensions[filterDimension.id]}
                    />
                  ))}
                </>
              )}
              {filterDimensions.length === 0 && (
                <>
                  {filteredFilters.map(filter => (
                    <Box
                      key={filter.id}
                      sx={{ my: 2 }}
                    >
                      <Box sx={{ my: 1 }}>
                        <TableFilter filter={filter} />
                      </Box>
                      <Divider />
                    </Box>
                  ))}
                </>
              )}
            </Box>
          </Box>
        </FormProvider>
      )}
    </>
  );
};
