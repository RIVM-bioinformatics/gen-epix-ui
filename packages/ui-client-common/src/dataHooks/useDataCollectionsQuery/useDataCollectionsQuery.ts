import { container } from 'tsyringe';
import type { UseQueryResult } from '@tanstack/react-query';
import { useMemo } from 'react';
import type { CommonDbDataCollection } from '@gen-epix/api-commondb';

import { API_ORGANIZATION_TOKEN } from '../../constants/api.constants';
import type {
  UseMap,
  UseOptions,
} from '../../models/data-hooks.models';
import { COMMON_QUERY_KEY } from '../../constants/query.constants';
import { QueryClientService } from '../../classes/services/QueryClientService';
import { useQueryMemo } from '../../hooks/useQueryMemo';
import { DataHookUtil } from '../../utils/DataHookUtil';

type CommonDbDataCollectionWithId = { id: string } & CommonDbDataCollection;

const isDataCollectionWithId = (item: CommonDbDataCollection): item is CommonDbDataCollectionWithId => {
  return typeof item.id === 'string';
};

export const useDataCollectionsQuery = (dataCollectionIds?: string[]): UseQueryResult<CommonDbDataCollectionWithId[]> => {
  return useQueryMemo({
    queryFn: async ({ signal }) => {
      const response = await container.resolve(API_ORGANIZATION_TOKEN).dataCollectionsGetAll(null, null, { signal });
      if (!response.data.every(isDataCollectionWithId)) {
        throw new Error('CommonDB returned a data collection without an ID.');
      }

      return response.data;
    },
    queryKey: container.resolve(QueryClientService).getGenericKey(COMMON_QUERY_KEY.DATA_COLLECTIONS),
    select: (items) => {
      if (dataCollectionIds) {
        return items.filter(item => dataCollectionIds.includes(item.id));
      }
      return items;
    },
  });
};

export const useDataCollectionsMapQuery = (dataCollectionIds?: string[]): UseMap<CommonDbDataCollectionWithId> => {
  const dataCollectionsQuery = useDataCollectionsQuery(dataCollectionIds);

  return useMemo(() => {
    return DataHookUtil.createUseMapDataHook<CommonDbDataCollectionWithId>(dataCollectionsQuery, item => item.id);
  }, [dataCollectionsQuery]);
};

export const useDataCollectionOptionsQuery = (dataCollectionIds?: string[]): UseOptions<string> => {
  const dataCollectionsQuery = useDataCollectionsQuery(dataCollectionIds);

  return useMemo(() => {
    return DataHookUtil.createUseOptionsDataHook<CommonDbDataCollectionWithId>(
      dataCollectionsQuery,
      item => item.id,
      item => item.name,
    );
  }, [dataCollectionsQuery]);
};
