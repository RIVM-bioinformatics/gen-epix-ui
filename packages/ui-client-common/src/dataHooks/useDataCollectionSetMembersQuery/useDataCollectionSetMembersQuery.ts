import { container } from 'tsyringe';
import type { UseQueryResult } from '@tanstack/react-query';
import type { CommonDbDataCollectionSetMember } from '@gen-epix/api-commondb';

import { API_ORGANIZATION_TOKEN } from '../../constants/api.constants';
import { COMMON_QUERY_KEY } from '../../constants/query.constants';
import { QueryClientService } from '../../classes/services/QueryClientService';
import { useQueryMemo } from '../../hooks/useQueryMemo';

export const useDataCollectionSetMembersQuery = (): UseQueryResult<CommonDbDataCollectionSetMember[]> => {
  return useQueryMemo({
    queryFn: async ({ signal }) => {
      const response = await container.resolve(API_ORGANIZATION_TOKEN).dataCollectionSetMembersGetAll(null, null, { signal });
      return response.data;
    },
    queryKey: container.resolve(QueryClientService).getGenericKey(COMMON_QUERY_KEY.DATA_COLLECTION_SET_MEMBERS),
  });
};
