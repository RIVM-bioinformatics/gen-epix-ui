import { container } from 'tsyringe';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type {
  QueryCacheNotifyEvent,
  UseQueryOptions,
} from '@tanstack/react-query';

import type { GenericData } from '../../models/data.models';
import { useQueryMemo } from '../useQueryMemo';
import { QueryClientService } from '../../classes/services/QueryClientService';

export type UseItemQueryProps<T extends GenericData, TQueryKey extends string = string> = {
  readonly baseQueryKey: TQueryKey;
  readonly itemId: string;
  readonly useQueryOptions: Omit<UseQueryOptions<T>, 'queryKey'>;
};

const eventTypes = new Set<QueryCacheNotifyEvent['type']>(['added', 'removed', 'updated']);

export const useItemQuery = <T extends GenericData>({
  baseQueryKey,
  itemId,
  useQueryOptions,
}: UseItemQueryProps<T>) => {
  const { queryCache } = container.resolve(QueryClientService);
  const [itemFromCache, setItemFromCache] = useState<T | undefined>(container.resolve(QueryClientService).getItemFromCache<T>(baseQueryKey, itemId));

  const useQueryResult = useQueryMemo({
    ...useQueryOptions,
    enabled: !itemFromCache && useQueryOptions.enabled,
    queryKey: container.resolve(QueryClientService).getGenericKey(baseQueryKey, itemId),
  });

  const updateItemFromListEvent = useCallback((event: QueryCacheNotifyEvent) => {
    if (event.type === 'removed') {
      setItemFromCache(undefined);
      return;
    }

    const list = event.query.state.data as T[] | undefined;
    if (!list) {
      return;
    }

    const newValue = list.find(item => item.id === itemId);
    setItemFromCache(previousValue => JSON.stringify(previousValue) === JSON.stringify(newValue) ? previousValue : newValue);
  }, [itemId]);

  const updateItemFromItemEvent = useCallback((event: QueryCacheNotifyEvent) => {
    const newValue = event.query.state.data as T | undefined;
    if (newValue?.id !== itemId) {
      return;
    }
    setItemFromCache(previousValue => JSON.stringify(previousValue) === JSON.stringify(newValue) ? previousValue : newValue);
  }, [itemId]);

  useEffect(() => {
    const handleQueryCacheEvent = (event: QueryCacheNotifyEvent) => {
      if (!Array.isArray(event.query.queryKey) || event.query.queryKey[0] !== baseQueryKey || !eventTypes.has(event.type)) {
        return;
      }

      if (event.query.queryKey.length === 1) {
        updateItemFromListEvent(event);
        return;
      }

      if (event.query.queryKey.length === 2) {
        updateItemFromItemEvent(event);
      }
    };

    const removeListener = queryCache.subscribe(handleQueryCacheEvent);
    return () => {
      removeListener();
    };
  }, [baseQueryKey, queryCache, updateItemFromItemEvent, updateItemFromListEvent]);


  const result = useMemo(() => {
    return {
      data: itemFromCache || useQueryResult.data,
      error: itemFromCache ? false : useQueryResult.error,
      isEnabled: itemFromCache ? true : useQueryResult.isEnabled,
      isFetching: itemFromCache ? false : useQueryResult.isFetching,
      isLoading: itemFromCache ? false : useQueryResult.isLoading,
      isPending: itemFromCache ? false : useQueryResult.isPending,
    };
  }, [itemFromCache, useQueryResult.data, useQueryResult.isLoading, useQueryResult.isPending, useQueryResult.isFetching, useQueryResult.isEnabled, useQueryResult.error]);

  return result;
};
