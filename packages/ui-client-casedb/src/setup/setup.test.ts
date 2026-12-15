import { COMMON_QUERY_DEPENDENCIES } from '@gen-epix/ui-client-common/constants/query.constants';
import { QueryClientService } from '@gen-epix/ui-client-common/classes/services/QueryClientService';
import { RouterService } from '@gen-epix/ui-client-common/classes/services/RouterService';
import {
  CaseDbAbacApi,
  CaseDbAuthApi,
  CaseDbBaseAPI,
  CaseDbOrganizationApi,
  CaseDbSystemApi,
} from '@gen-epix/api-casedb';
import {
  API_ABAC_TOKEN,
  API_AUTH_TOKEN,
  API_BASE_TOKEN,
  API_ORGANIZATION_TOKEN,
  API_SYSTEM_TOKEN,
} from '@gen-epix/ui-client-common/constants/api.constants';
import { FeatureFlagsService } from '@gen-epix/ui-client-common/classes/services/FeatureFlagsService';
import { DependencyContainerUtil } from '@gen-epix/ui-client-common/utils/DependencyContainerUtil';
import { container } from 'tsyringe';

import { CASEDB_QUERY_DEPENDENCIES } from '../constants/query.constants';
import { HomePage } from '../pages/HomePage';
import { createCaseDbDemoTheme } from '../theme/demoTheme';
import { CaseDbStandardConfigUtil } from '../utils/CaseDbStandardConfigUtil';

import { setupCaseDb } from './setup';

describe('setupCaseDb', () => {
  beforeEach(() => {
    container.reset();
    DependencyContainerUtil.registerConfig({
      ...CaseDbStandardConfigUtil.createConfig(),
      theme: createCaseDbDemoTheme('light'),
    });
    const featureFlagsService = new FeatureFlagsService();
    featureFlagsService.featureFlags = {};
    container.registerInstance(FeatureFlagsService, featureFlagsService);
  });

  it('registers a RouterService with the home page and lazily created routes', () => {
    setupCaseDb();

    const routerService = container.resolve(RouterService);

    expect(routerService).toBeInstanceOf(RouterService);
    expect(routerService.homePageComponent).toBe(HomePage);
    expect(routerService.adminRoutes.length).toBeGreaterThan(0);
    expect(routerService.routes.length).toBeGreaterThan(0);
  });

  it('registers a QueryClientService with the common and casedb query key dependencies', () => {
    setupCaseDb();

    const queryClientService = container.resolve(QueryClientService);

    expect(queryClientService).toBeInstanceOf(QueryClientService);
    const mergedDependencies: Record<string, string[]> = queryClientService.queryKeyDependencies;
    for (const dependencies of [COMMON_QUERY_DEPENDENCIES, CASEDB_QUERY_DEPENDENCIES]) {
      for (const [queryKey, dependencyKeys] of Object.entries<string[]>(dependencies)) {
        expect(mergedDependencies[queryKey]).toEqual(expect.arrayContaining(dependencyKeys));
      }
    }
  });

  it('registers the API base token as the CaseDb base API class', () => {
    setupCaseDb();

    expect(container.resolve(API_BASE_TOKEN)).toBe(CaseDbBaseAPI);
  });

  it('registers the CaseDb API client instances under their tokens', () => {
    setupCaseDb();

    expect(container.resolve(API_ABAC_TOKEN)).toBeInstanceOf(CaseDbAbacApi);
    expect(container.resolve(API_AUTH_TOKEN)).toBeInstanceOf(CaseDbAuthApi);
    expect(container.resolve(API_ORGANIZATION_TOKEN)).toBeInstanceOf(CaseDbOrganizationApi);
    expect(container.resolve(API_SYSTEM_TOKEN)).toBeInstanceOf(CaseDbSystemApi);
  });
});
