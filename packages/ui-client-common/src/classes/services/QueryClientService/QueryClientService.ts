import {
  MutationCache,
  QueryCache,
  QueryClient,
} from '@tanstack/react-query';
import uniqBy from 'lodash/uniqBy';
import { singleton } from 'tsyringe';

import type { GenericData } from '../../../models/data.models';
import type { ConfigBase } from '../../../models/config.models';

@singleton()
export class QueryClientService<TQueryKey extends string = string> {
  public mutationCache: MutationCache;
  public queryCache: QueryCache;
  public queryClient: QueryClient;

  public queryKeyDependencies: Record<TQueryKey, TQueryKey[]>;

  public constructor(kwArgs: { config: Pick<ConfigBase, 'queryClient'>; queryKeyDependencies: Array<Partial<Record<TQueryKey, TQueryKey[]>>> }) {
    this.queryKeyDependencies = QueryClientService.mergeQueryKeyDependencies<TQueryKey>(kwArgs.queryKeyDependencies);
    const queryCache = new QueryCache({});
    const mutationCache = new MutationCache({});
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          gcTime: Infinity,
          retry: kwArgs.config.queryClient.retry,
          retryDelay: kwArgs.config.queryClient.retryDelay,
          staleTime: Infinity,
        },
      },
      mutationCache,
      queryCache,
    });

    this.queryCache = queryCache;
    this.mutationCache = mutationCache;
    this.queryClient = queryClient;
  }

  private static mergeQueryKeyDependencies<TQueryKey extends string>(dependencies: Array<Partial<Record<TQueryKey, TQueryKey[]>>>): Record<TQueryKey, TQueryKey[]> {
    const merged: Record<TQueryKey, TQueryKey[]> = {} as Record<TQueryKey, TQueryKey[]>;
    dependencies.forEach(dependency => {
      Object.entries<TQueryKey[] | undefined>(dependency).forEach(([key, value]) => {
        if (!value) {
          throw new Error(`Missing query-key dependencies for '${key}'.`);
        }
        if (!merged[key as TQueryKey]) {
          merged[key as TQueryKey] = [];
        }
        merged[key as TQueryKey].push(...value);
      });
    });
    Object.keys(merged).forEach(key => {
      merged[key as TQueryKey] = [...new Set(merged[key as TQueryKey])];
    });
    return merged;
  }

  public async cancelQueries(queryKeys: string[][]) {
    const queryClient = this.queryClient;
    await Promise.all(this.getUniqueQueryKeys(queryKeys ?? []).map(async queryKey => await queryClient.cancelQueries({ queryKey })));
  }

  public getGenericKey(key: TQueryKey, arg?: unknown) {
    const keyArray: string[] = [key];
    if (arg !== undefined) {
      const serializedArg = typeof arg === 'string' ? arg : JSON.stringify(arg);
      if (serializedArg === undefined) {
        throw new TypeError('Query key argument cannot be serialized.');
      }
      keyArray.push(serializedArg);
    }
    return keyArray;
  }

  public getItemFromCache<T extends GenericData>(queryKey: TQueryKey, itemId: string): T {
    const items = this.getValidQueryData<T[]>([queryKey]);
    return items?.find(item => item.id === itemId);
  }

  public getQueryKeyDependencies(queryKeys: TQueryKey[], includeSelf = false): string[][] {
    const keys: TQueryKey[][] = [];

    queryKeys.forEach(key => {
      keys.push(...this.getQueryKeyDependenciesInternal(key).map(k => [k]));
      if (includeSelf) {
        keys.unshift([key]);
      }
    });
    return this.getUniqueQueryKeys(keys);
  }

  public getUniqueQueryKeys<T>(queryKeys: T[][]): T[][] {
    return uniqBy(queryKeys, queryKey => JSON.stringify(queryKey));
  }

  public getValidQueryData<T>(queryKey: string[]): T {
    if (this.queryClient.getQueryState(queryKey)?.isInvalidated) {
      return undefined;
    }
    return this.queryClient.getQueryData<T>(queryKey);
  }

  public async invalidateQueryKeys(queryKeys: string[][]) {
    await Promise.all(this.getUniqueQueryKeys(queryKeys ?? []).map(async (queryKey) => {
      await this.queryClient.cancelQueries({ queryKey });
      await this.queryClient.invalidateQueries({ queryKey });
    }));
  }

  public removeQueries(queryKeys: string[][]) {
    for (const queryKey of this.getUniqueQueryKeys(queryKeys ?? [])) {
      this.queryClient.removeQueries({ queryKey });
    }
  }

  private getDirectQueryKeyDependents(key: TQueryKey): TQueryKey[] {
    return Object.entries<TQueryKey[]>(this.queryKeyDependencies)
      .filter(([, dependencyKeys]) => dependencyKeys.includes(key))
      .map(([dependentKey]) => dependentKey as TQueryKey);
  }

  private getQueryKeyDependenciesInternal(key: TQueryKey, currentKeys: TQueryKey[] = [], originalKey?: TQueryKey): TQueryKey[] {
    const keys: TQueryKey[] = [...currentKeys];
    this.getDirectQueryKeyDependents(key).forEach(dependentKey => {
      if (!keys.includes(dependentKey)) {
        const dependentKeys = this.getQueryKeyDependenciesInternal(dependentKey, [...keys, dependentKey], originalKey ?? key);
        keys.push(dependentKey, ...dependentKeys);
      }
    });
    return [...new Set(keys)].filter(dependentKey => dependentKey !== originalKey);
  }
}
