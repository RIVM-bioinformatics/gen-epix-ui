import type { QueryClientService } from '@gen-epix/ui-client-common/classes/services/QueryClientService';

import type { CASEDB_QUERY_KEY } from '../../../../constants/query.constants';


type CaseIdCache = { [caseId: string]: boolean };

type QueueItem = { caseId: string; isFetching: boolean; promise: Promise<boolean>; reject: (reason?: unknown) => void; resolve: (result: boolean) => void };

export abstract class LineListServiceAbstract {
  protected readonly queryClientService: QueryClientService;
  protected abstract readonly queryKey: CASEDB_QUERY_KEY;
  private readonly queuedCases: { [caseId: string]: QueueItem } = {};

  protected constructor(queryClientService: QueryClientService) {
    this.queryClientService = queryClientService;
  }

  public cleanStaleQueue(): void {
    Object.values(this.queuedCases).forEach((item) => {
      if (!item.isFetching) {
        item.reject();
        delete this.queuedCases[item.caseId];
      }
    });
  }

  public async loadRange(caseIds: string[], caseTypeId?: string): Promise<void> {
    const cache = this.queryClientService.getValidQueryData<CaseIdCache>([this.queryKey]) ?? {};
    const caseIdsToFetch: string[] = [];
    caseIds.forEach((caseId) => {
      if (caseIdsToFetch.includes(caseId)) {
        return;
      }
      if (cache[caseId] !== undefined) {
        return;
      }
      if (this.queuedCases[caseId]?.isFetching) {
        return;
      }
      if (!this.queuedCases[caseId]) {
        this.queuedCases[caseId] = this.createQueueItem(caseId);
      }
      caseIdsToFetch.push(caseId);
    });
    if (caseIdsToFetch.length === 0) {
      return;
    }

    caseIdsToFetch.forEach(caseId => {
      this.queuedCases[caseId].isFetching = true;
    });

    try {
      const queryClient = this.queryClientService.queryClient;
      const matchingCaseIds = await this.fetchMatchingCaseIds(caseIdsToFetch, caseTypeId);
      const latestCache = this.queryClientService.getValidQueryData<CaseIdCache>([this.queryKey]) ?? {};
      const newCache = { ...latestCache };

      matchingCaseIds.forEach((caseId) => {
        newCache[caseId] = true;
      });
      caseIdsToFetch.forEach(caseId => {
        if (newCache[caseId] === undefined) {
          newCache[caseId] = false;
        }
        this.queuedCases[caseId]?.resolve(newCache[caseId]);
        delete this.queuedCases[caseId];
      });
      queryClient.setQueryData<CaseIdCache>(this.queryClientService.getGenericKey(this.queryKey), {
        ...newCache,
      });
    } catch (error: unknown) {
      caseIdsToFetch.forEach(caseId => {
        this.queuedCases[caseId]?.reject(error);
        delete this.queuedCases[caseId];
      });
    }
  }

  public async query(caseId: string): Promise<boolean> {
    const cacheResult = this.getItemFromCache(caseId);
    if (cacheResult !== undefined) {
      return cacheResult;
    }
    if (this.queuedCases[caseId]) {
      return this.queuedCases[caseId].promise;
    }
    this.queuedCases[caseId] = this.createQueueItem(caseId);
    return this.queuedCases[caseId].promise;
  }

  protected abstract fetchMatchingCaseIds(caseIds: string[], caseTypeId?: string): Promise<string[]>;

  private createQueueItem(caseId: string): QueueItem {
    let resolve!: (result: boolean) => void;
    let reject!: (reason?: unknown) => void;
    const promise = new Promise<boolean>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    // Range loads reject items that no query() caller may be awaiting; handle them here so they do not surface as unhandled rejections. Callers of query() still receive the rejection.
    promise.catch((): void => undefined);
    return {
      caseId,
      isFetching: false,
      promise,
      reject,
      resolve,
    };
  }

  private getItemFromCache(caseId: string): boolean | undefined {
    return this.queryClientService.getValidQueryData<CaseIdCache>([this.queryKey])?.[caseId];
  }

}
