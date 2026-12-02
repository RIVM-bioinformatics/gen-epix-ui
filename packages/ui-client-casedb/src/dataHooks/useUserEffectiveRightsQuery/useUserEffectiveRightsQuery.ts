import { useMemo } from 'react';
import type {
  CaseDbCaseTypeSetMember,
  CaseDbColSet,
  CaseDbColSetMember,
  CaseDbOrganizationAccessCasePolicy,
  CaseDbOrganizationShareCasePolicy,
  CaseDbUserAccessCasePolicy,
  CaseDbUserShareCasePolicy,
} from '@gen-epix/api-casedb';
import type { CommonDbUser } from '@gen-epix/api-commondb';
import type { UseMap } from '@gen-epix/ui-client-common/models/data-hooks.models';
import {
  useDataCollectionOptionsQuery,
  useDataCollectionsMapQuery,
} from '@gen-epix/ui-client-common/dataHooks/useDataCollectionsQuery';
import { useUserQuery } from '@gen-epix/ui-client-common/dataHooks/useUsersQuery';
import { LoadableUtil } from '@gen-epix/ui-client-common/utils/LoadableUtil';
import { useArray } from '@gen-epix/ui-core/hooks/useArray';

import type { UserEffectiveRight } from '../../models/case-access.models';
import { EffectiveRightsUtil } from '../../utils/EffectiveRightsUtil';
import { useColSetMembersQuery } from '../useColSetMembersQuery';
import { useColSetMapQuery } from '../useColSetsQuery';
import { useCaseTypeSetMembersQuery } from '../useCaseTypeSetMembersQuery';
import {
  useCaseTypeSetNameFactory,
  useCaseTypeSetsMapQuery,
} from '../useCaseTypeSetsQuery';
import { useOrganizationAccessCasePoliciesQuery } from '../useOrganizationAccessCasePoliciesQuery';
import { useOrganizationShareCasePoliciesQuery } from '../useOrganizationShareCasePoliciesQuery';
import { useUserAccessCasePoliciesQuery } from '../useUserAccessCasePoliciesQuery';
import { useUserShareCasePoliciesQuery } from '../useUserShareCasePoliciesQuery';

export type UserEffectiveRightsQueryResult = {
  caseTypeSetMembers: CaseDbCaseTypeSetMember[];
  colSetMembers: CaseDbColSetMember[];
  colSetsMap: UseMap<CaseDbColSet>['map'];
  effectiveRights: UserEffectiveRight[];
  organizationAccessCasePolicies: CaseDbOrganizationAccessCasePolicy[];
  organizationShareCasePolicies: CaseDbOrganizationShareCasePolicy[];
  user: CommonDbUser;
  userAccessCasePolicies: CaseDbUserAccessCasePolicy[];
  userShareCasePolicies: CaseDbUserShareCasePolicy[];
};

export type UserEffectiveRightsQueryState = {
  data: {
    [TKey in keyof UserEffectiveRightsQueryResult]: undefined | UserEffectiveRightsQueryResult[TKey];
  };
  error: unknown;
  loading: boolean;
};

export const useUserEffectiveRightsQuery = (userId: string): UserEffectiveRightsQueryState => {
  const userQuery = useUserQuery(userId);

  const { data: user } = userQuery;

  const colSetMembersQuery = useColSetMembersQuery();
  const caseTypeSetsMapQuery = useCaseTypeSetsMapQuery();
  const colSetMapQuery = useColSetMapQuery();
  const caseTypeSetMembersQuery = useCaseTypeSetMembersQuery();
  const caseTypeSetNameFactory = useCaseTypeSetNameFactory();
  const dataCollectionMapQuery = useDataCollectionsMapQuery();
  const dataCollectionOptionsQuery = useDataCollectionOptionsQuery();
  const organizationAccessCasePoliciesQuery = useOrganizationAccessCasePoliciesQuery(policies => policies.filter(policy => policy.is_active && policy.organization_id === user?.organization_id));
  const organizationShareCasePoliciesQuery = useOrganizationShareCasePoliciesQuery(policies => policies.filter(policy => policy.is_active && policy.organization_id === user?.organization_id));
  const userAccessCasePoliciesQuery = useUserAccessCasePoliciesQuery(policies => policies.filter(policy => policy.is_active && policy.user_id === user?.id));
  const userShareCasePoliciesQuery = useUserShareCasePoliciesQuery(policies => policies.filter(policy => policy.is_active && policy.user_id === user?.id));

  const loadables = useArray([
    userQuery,
    organizationAccessCasePoliciesQuery,
    organizationShareCasePoliciesQuery,
    userAccessCasePoliciesQuery,
    userShareCasePoliciesQuery,
    caseTypeSetMembersQuery,
    colSetMembersQuery,
    dataCollectionMapQuery,
    dataCollectionOptionsQuery,
    colSetMapQuery,
    caseTypeSetNameFactory,
    caseTypeSetsMapQuery,
  ]);


  const effectiveRights = useMemo<UserEffectiveRight[]>(() => {

    return EffectiveRightsUtil.assembleUserEffectiveRights({
      caseTypeSetMembers: caseTypeSetMembersQuery.data || [],
      colSetMembers: colSetMembersQuery.data || [],
      organizationAccessCasePolicies: organizationAccessCasePoliciesQuery.data || [],
      organizationShareCasePolicies: organizationShareCasePoliciesQuery.data || [],
      user,
      userAccessCasePolicies: userAccessCasePoliciesQuery.data || [],
      userShareCasePolicies: userShareCasePoliciesQuery.data || [],
    });

  }, [colSetMembersQuery, caseTypeSetMembersQuery, organizationAccessCasePoliciesQuery, organizationShareCasePoliciesQuery, user, userAccessCasePoliciesQuery, userShareCasePoliciesQuery]);

  const result = useMemo(() => {
    return {
      data: {
        caseTypeSetMembers: caseTypeSetMembersQuery.data,
        colSetMembers: colSetMembersQuery.data,
        colSetsMap: colSetMapQuery.map,
        effectiveRights,
        organizationAccessCasePolicies: organizationAccessCasePoliciesQuery.data,
        organizationShareCasePolicies: organizationShareCasePoliciesQuery.data,
        user,
        userAccessCasePolicies: userAccessCasePoliciesQuery.data,
        userShareCasePolicies: userShareCasePoliciesQuery.data,
      },
      error: loadables.find(x => x.error)?.error ?? null,
      loading: LoadableUtil.isSomeLoading(loadables),
    };
  }, [colSetMembersQuery.data, colSetMapQuery.map, caseTypeSetMembersQuery.data, effectiveRights, loadables, organizationAccessCasePoliciesQuery.data, organizationShareCasePoliciesQuery.data, user, userAccessCasePoliciesQuery.data, userShareCasePoliciesQuery.data]);

  return result;
};
