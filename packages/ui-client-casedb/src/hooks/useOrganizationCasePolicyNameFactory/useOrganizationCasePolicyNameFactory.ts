import { useMemo } from 'react';
import type {
  CaseDbOrganizationAccessCasePolicy,
  CaseDbOrganizationShareCasePolicy,
} from '@gen-epix/api-casedb';
import type { UseNameFactory } from '@gen-epix/ui-client-common/models/data-hooks.models';
import { DataHookUtil } from '@gen-epix/ui-client-common/utils/DataHookUtil';
import { useOrganizationMapQuery } from '@gen-epix/ui-client-common/dataHooks/useOrganizationsQuery';
import { useDataCollectionsMapQuery } from '@gen-epix/ui-client-common/dataHooks/useDataCollectionsQuery';

import { useCaseTypeSetsMapQuery } from '../../dataHooks/useCaseTypeSetsQuery';

export const useOrganizationCasePolicyNameFactory = (): UseNameFactory<CaseDbOrganizationAccessCasePolicy | CaseDbOrganizationShareCasePolicy> => {
  const organizationMapQuery = useOrganizationMapQuery();
  const dataCollectionsMapQuery = useDataCollectionsMapQuery();
  const caseTypeSetsMapQuery = useCaseTypeSetsMapQuery();

  return useMemo(() => {
    const getName = (item: CaseDbOrganizationAccessCasePolicy | CaseDbOrganizationShareCasePolicy) => {

      const organization = organizationMapQuery.map.get(item.organization_id)?.name ?? item.organization_id;
      const dataCollection = dataCollectionsMapQuery.map.get(item.data_collection_id)?.name ?? item.data_collection_id;
      const caseTypeSet = caseTypeSetsMapQuery.map.get(item.case_type_set_id)?.name ?? item.case_type_set_id;

      return `${organization} -> ${dataCollection} -> ${caseTypeSet}`;
    };

    return DataHookUtil.createUseNameFactoryHook(getName, [caseTypeSetsMapQuery, organizationMapQuery, dataCollectionsMapQuery]);

  }, [caseTypeSetsMapQuery, organizationMapQuery, dataCollectionsMapQuery]);
};
