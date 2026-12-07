import { COMMON_QUERY_DEPENDENCIES } from '@gen-epix/ui-client-common/constants/query.constants';
import { QueryClientService } from '@gen-epix/ui-client-common/classes/services/QueryClientService';
import { RouterService } from '@gen-epix/ui-client-common/classes/services/RouterService';
import {
  SeqDbAbacApi,
  SeqDbAuthApi,
  SeqDbBaseAPI,
  SeqDbOrganizationApi,
  SeqDbSystemApi,
} from '@gen-epix/api-seqdb';
import {
  API_ABAC_TOKEN,
  API_AUTH_TOKEN,
  API_BASE_TOKEN,
  API_ORGANIZATION_TOKEN,
  API_SYSTEM_TOKEN,
} from '@gen-epix/ui-client-common/constants/api.constants';
import { DependencyContainerUtil } from '@gen-epix/ui-client-common/utils/DependencyContainerUtil';
import { container } from 'tsyringe';

import { SEQDB_QUERY_DEPENDENCIES } from '../constants/query.constants';
import { HomePage } from '../pages/HomePage';
import { createSeqDbDemoTheme } from '../theme/demoTheme';
import { SeqDbStandardConfigUtil } from '../utils/SeqDbStandardConfigUtil';

import { setupSeqDb } from './setup';

describe('setupSeqDb', () => {
  beforeEach(() => {
    container.reset();
    DependencyContainerUtil.registerConfig({
      ...SeqDbStandardConfigUtil.createConfig(),
      theme: createSeqDbDemoTheme('light'),
    });
  });

  it('registers a RouterService with the home page and eagerly created routes', () => {
    setupSeqDb();

    const routerService = container.resolve(RouterService);

    expect(routerService).toBeInstanceOf(RouterService);
    expect(routerService.homePageComponent).toBe(HomePage);
    expect(routerService.adminRoutes.length).toBeGreaterThan(0);
    expect(routerService.routes.length).toBeGreaterThan(0);
  });

  it('registers a QueryClientService with the common and seqdb query key dependencies', () => {
    setupSeqDb();

    const queryClientService = container.resolve(QueryClientService);

    expect(queryClientService).toBeInstanceOf(QueryClientService);
    const mergedDependencies: Record<string, string[]> = queryClientService.queryKeyDependencies;
    for (const dependencies of [COMMON_QUERY_DEPENDENCIES, SEQDB_QUERY_DEPENDENCIES]) {
      for (const [queryKey, dependencyKeys] of Object.entries<string[]>(dependencies)) {
        expect(mergedDependencies[queryKey]).toEqual(expect.arrayContaining(dependencyKeys));
      }
    }
  });

  it('registers the API base token as the SeqDb base API class', () => {
    setupSeqDb();

    expect(container.resolve(API_BASE_TOKEN)).toBe(SeqDbBaseAPI);
  });

  it('registers the SeqDb API client instances under their tokens', () => {
    setupSeqDb();

    expect(container.resolve(API_ABAC_TOKEN)).toBeInstanceOf(SeqDbAbacApi);
    expect(container.resolve(API_AUTH_TOKEN)).toBeInstanceOf(SeqDbAuthApi);
    expect(container.resolve(API_ORGANIZATION_TOKEN)).toBeInstanceOf(SeqDbOrganizationApi);
    expect(container.resolve(API_SYSTEM_TOKEN)).toBeInstanceOf(SeqDbSystemApi);
  });
});
