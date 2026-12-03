import {
  act,
  renderHook,
  waitFor,
} from '@testing-library/react';
import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { createElement } from 'react';
import type { PropsWithChildren } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import type {
  CommonDbDataCollectionSetMember,
  CommonDbOrganizationApi,
} from '@gen-epix/api-commondb';
import { container } from 'tsyringe';

import { QueryClientService } from '../../classes/services/QueryClientService';
import { API_ORGANIZATION_TOKEN } from '../../constants/api.constants';

import { useDataCollectionSetMembersQuery } from './useDataCollectionSetMembersQuery';

const createMember = (setId: string, dataCollectionId: string): CommonDbDataCollectionSetMember => ({
  data_collection_id: dataCollectionId,
  data_collection_set_id: setId,
});

const createHookContext = (members: CommonDbDataCollectionSetMember[], error?: Error) => {
  const dataCollectionSetMembersGetAll = vi.fn(async (_limit: null | number, _offset: null | number, { signal }: { signal: AbortSignal }) => {
    if (error) {
      return Promise.reject(error);
    }
    return Promise.resolve({ data: members, signal });
  });
  const api = { dataCollectionSetMembersGetAll };
  const queryClientService = new QueryClientService({
    config: {
      queryClient: {
        retry: () => false,
        retryDelay: () => 0,
      },
    },
    queryKeyDependencies: [],
  });
  container.registerInstance(API_ORGANIZATION_TOKEN, api as unknown as CommonDbOrganizationApi);
  container.registerInstance(QueryClientService, queryClientService);

  const wrapper = ({ children }: PropsWithChildren) => createElement(
    QueryClientProvider,
    { client: queryClientService.queryClient },
    children,
  );

  return {
    api: { dataCollectionSetMembersGetAll },
    dispose: () => queryClientService.queryClient.clear(),
    wrapper,
  };
};

afterEach(() => {
  container.clearInstances();
});

describe('useDataCollectionSetMembersQuery', () => {
  it('loads members and passes the abort signal to the shared API', async () => {
    const members = [createMember('set-1', 'data-collection-1')];
    const { api, dispose, wrapper } = createHookContext(members);
    const { result, unmount } = renderHook(() => useDataCollectionSetMembersQuery(), { wrapper });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toEqual(members);
    expect(api.dataCollectionSetMembersGetAll).toHaveBeenCalledExactlyOnceWith(null, null, expect.anything());
    expect(api.dataCollectionSetMembersGetAll.mock.calls[0]?.[2].signal).toBeInstanceOf(AbortSignal);

    act(() => unmount());
    dispose();
  });

  it('exposes API failures', async () => {
    const error = new Error('Data-collection set members unavailable');
    const { dispose, wrapper } = createHookContext([], error);
    const { result, unmount } = renderHook(() => useDataCollectionSetMembersQuery(), { wrapper });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(result.current.error).toBe(error);

    act(() => unmount());
    dispose();
  });
});
