import {
  Box,
  Divider,
  Typography,
} from '@mui/material';
import {
  useCallback,
  useMemo,
} from 'react';
import { useFormContext } from 'react-hook-form';
import { useStoreWithEqualityFn } from 'zustand/traditional';
import { NestedDropdown } from '@gen-epix/ui-core-components/components/NestedMenu';
import type { MenuItemData } from '@gen-epix/ui-core-components/models/nested-menu.models';
import type {
  FilterDimension,
  Filters,
  FilterValues,
} from '@gen-epix/ui-core-filters/models/filter.models';

import { useTableStoreContext } from '../../../stores/tableStore';

import { TableFilter } from './TableFilter';

type TableFiltersSidebarItemContentFilterDimensionProps = {
  readonly filterDimension: FilterDimension;
  readonly onFilterVisibilityChange: (filterDimensionId: string, filterId: string) => void;
  readonly showMissingValuesFilter: boolean;
  readonly visibleFilterWithinDimension: string;
};

export const TableFiltersSidebarItemContentFilterDimension = <TRowData, TDataContext = null>({
  filterDimension,
  onFilterVisibilityChange,
  showMissingValuesFilter,
  visibleFilterWithinDimension,
}: TableFiltersSidebarItemContentFilterDimensionProps) => {
  const tableStore = useTableStoreContext<TRowData, TDataContext>();
  const filters = useStoreWithEqualityFn(tableStore, (state) => state.filters, (a, b) => JSON.stringify(a.map(filter => [filter.filterValue, filter.includeMissingValues])) === JSON.stringify(b.map(filter => [filter.filterValue, filter.includeMissingValues])));
  const dimensionFilters = filterDimension.filterIds.map(filterId => filters.find(filter => filter.id === filterId));
  const { setValue } = useFormContext<FilterValues>();

  const filteredDimensionFilters = useMemo<Filters>(() => {
    if (filterDimension.allowOnlyPreferredFilter || filterDimension.filterIds.length === 1) {
      return [dimensionFilters.find(filter => filter?.id && filter.id === filterDimension.preferredFilterId)].filter(filter => !!filter);
    }
    if (!filterDimension.allowMultipleVisibleFilters) {
      const visibleFilterId = visibleFilterWithinDimension ?? filterDimension.preferredFilterId;
      const visibleFilter = dimensionFilters.find(filter => filter?.id && filter.id === visibleFilterId);
      return [visibleFilter].filter(filter => !!filter);
    }
    return dimensionFilters;
  }, [dimensionFilters, filterDimension.allowMultipleVisibleFilters, filterDimension.allowOnlyPreferredFilter, filterDimension.filterIds.length, filterDimension.preferredFilterId, visibleFilterWithinDimension]);

  const shouldShowDropDown = useMemo(() => {
    return dimensionFilters.length > 1 && !filterDimension.allowOnlyPreferredFilter && !filterDimension.allowMultipleVisibleFilters;
  }, [dimensionFilters.length, filterDimension.allowMultipleVisibleFilters, filterDimension.allowOnlyPreferredFilter]);

  const shouldShowDimensionTitle = useMemo(() => {
    if (dimensionFilters.length === 1 || filterDimension.allowOnlyPreferredFilter) {
      return false;
    }
    return true;
  }, [dimensionFilters.length, filterDimension.allowOnlyPreferredFilter]);

  const handleFilterSelect = useCallback((filter: Filters[number]) => {
    onFilterVisibilityChange(filterDimension.id, filter.id);
    for (const filterId of filterDimension.filterIds) {
      if (filterId === filter.id) {
        continue;
      }
      const otherFilter = filters.find(candidate => candidate.id === filterId);
      setValue(filterId, otherFilter.initialFilterValue, {
        shouldDirty: true,
      });
      if (showMissingValuesFilter) {
        setValue(otherFilter.includeMissingValuesFormFieldName, false, {
          shouldDirty: true,
        });
      }
    }
  }, [filterDimension.filterIds, filterDimension.id, filters, onFilterVisibilityChange, setValue, showMissingValuesFilter]);

  const menuItems = useMemo<MenuItemData>(() => {
    if (!shouldShowDropDown || !filteredDimensionFilters.length) {
      return null;
    }

    return {
      items: dimensionFilters.map(filter => ({
        active: filter === filteredDimensionFilters[0],
        callback: () => handleFilterSelect(filter),
        label: filter.label,
      })),
      label: filteredDimensionFilters[0].label,
    };
  }, [dimensionFilters, filteredDimensionFilters, handleFilterSelect, shouldShowDropDown]);

  if (!filteredDimensionFilters.length) {
    return null;
  }

  return (
    <Box
      key={filterDimension.id}
      sx={{ mb: 2 }}
    >
      {shouldShowDimensionTitle && (
        <Box
          sx={{
            alignItems: 'center',
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          <Box>
            <Typography
              sx={{
                margin: 0,
                padding: 0,
              }}
              variant={'h6'}
            >
              {filterDimension.label}
            </Typography>
          </Box>
          {shouldShowDropDown && (
            <Box>
              <NestedDropdown
                ButtonProps={{
                  color: 'inherit',
                  size: 'small',
                  sx: {
                    '& span': {
                      margin: 0,
                    },
                    background: 'none !important',
                    margin: 0,
                    padding: 0,
                    textTransform: 'none',
                  },
                  variant: 'text',
                }}
                menuItemsData={menuItems}
              />
            </Box>
          )}
        </Box>
      )}
      {filteredDimensionFilters.map(filter => (
        <Box
          key={filter.id}
          sx={{ my: 1 }}
        >
          <TableFilter filter={filter} />
        </Box>
      ))}
      <Divider />
    </Box>
  );
};
