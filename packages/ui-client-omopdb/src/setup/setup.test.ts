import { COMMON_QUERY_DEPENDENCIES } from '@gen-epix/ui-client-common/constants/query.constants';
import { QueryClientService } from '@gen-epix/ui-client-common/classes/services/QueryClientService';
import { RouterService } from '@gen-epix/ui-client-common/classes/services/RouterService';
import {
  OmopDbAbacApi,
  OmopDbAuthApi,
  OmopDbBaseAPI,
  OmopDbOrganizationApi,
  OmopDbSystemApi,
} from '@gen-epix/api-omopdb';
import {
  API_ABAC_TOKEN,
  API_AUTH_TOKEN,
  API_BASE_TOKEN,
  API_ORGANIZATION_TOKEN,
  API_SYSTEM_TOKEN,
} from '@gen-epix/ui-client-common/constants/api.constants';
import { DependencyContainerUtil } from '@gen-epix/ui-client-common/utils/DependencyContainerUtil';
import { container } from 'tsyringe';

import { OMOPDB_QUERY_DEPENDENCIES } from '../constants/query.constants';
import { HomePage } from '../pages/HomePage';
import { createOmopDbDemoTheme } from '../theme/demoTheme';
import { OmopDbStandardConfigUtil } from '../utils/OmopDbStandardConfigUtil';

import { setupOmopDb } from './setup';

describe('setupOmopDb', () => {
  beforeEach(() => {
    container.reset();
    DependencyContainerUtil.registerConfig({
      ...OmopDbStandardConfigUtil.createConfig(),
      theme: createOmopDbDemoTheme('light'),
    });
  });

  it('registers a RouterService with the home page and eagerly created routes', () => {
    setupOmopDb();

    const routerService = container.resolve(RouterService);

    expect(routerService).toBeInstanceOf(RouterService);
    expect(routerService.homePageComponent).toBe(HomePage);
    expect(routerService.adminRoutes.length).toBeGreaterThan(0);
    expect(routerService.routes.length).toBeGreaterThan(0);
  });

  it('registers a QueryClientService with the common and omopdb query key dependencies', () => {
    setupOmopDb();

    const queryClientService = container.resolve(QueryClientService);

    expect(queryClientService).toBeInstanceOf(QueryClientService);
    const mergedDependencies: Record<string, string[]> = queryClientService.queryKeyDependencies;
    for (const dependencies of [COMMON_QUERY_DEPENDENCIES, OMOPDB_QUERY_DEPENDENCIES]) {
      for (const [queryKey, dependencyKeys] of Object.entries<string[]>(dependencies)) {
        expect(mergedDependencies[queryKey]).toEqual(expect.arrayContaining(dependencyKeys));
      }
    }
  });

  it('registers the API base token as the OmopDb base API class', () => {
    setupOmopDb();

    expect(container.resolve(API_BASE_TOKEN)).toBe(OmopDbBaseAPI);
  });

  it('registers the OmopDb API client instances under their tokens', () => {
    setupOmopDb();

    expect(container.resolve(API_ABAC_TOKEN)).toBeInstanceOf(OmopDbAbacApi);
    expect(container.resolve(API_AUTH_TOKEN)).toBeInstanceOf(OmopDbAuthApi);
    expect(container.resolve(API_ORGANIZATION_TOKEN)).toBeInstanceOf(OmopDbOrganizationApi);
    expect(container.resolve(API_SYSTEM_TOKEN)).toBeInstanceOf(OmopDbSystemApi);
  });
});
