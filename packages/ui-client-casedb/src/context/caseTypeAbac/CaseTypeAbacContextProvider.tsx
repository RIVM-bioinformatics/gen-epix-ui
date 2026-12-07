import { useMemo } from 'react';
import type { PropsWithChildren } from 'react';

import { AbacUtil } from '../../utils/AbacUtil';

import { CaseTypeAbacContext } from './CaseTypeAbacContext';

export type CaseTypeAbacContextProviderProps = PropsWithChildren<{
  readonly caseTypeAbac: CaseTypeAbacContext;
}>;

export const CaseTypeAbacContextProvider = (
  props: CaseTypeAbacContextProviderProps,
) => {
  const { caseTypeAbac, children } = props;

  const sanitizedCaseAbac = useMemo<CaseTypeAbacContext>(() => {
    const caseTypeAccessAbacs = Object.values(caseTypeAbac.caseTypeAccessAbacDict).flatMap((access) => {
      const dataCollection = caseTypeAbac.userDataCollectionsMap.get(access.data_collection_id);
      return dataCollection ? [{ access, dataCollectionName: dataCollection.name }] : [];
    }).sort((a, b) => a.dataCollectionName.localeCompare(b.dataCollectionName)).map(({ access }) => access);

    return {
      ...caseTypeAbac,
      caseTypeAccessAbacs,
      effectiveColumnAccessRights: AbacUtil.createEffectieveColumnAccessRights(caseTypeAccessAbacs),
    } satisfies CaseTypeAbacContext;
  }, [caseTypeAbac]);

  return (
    <CaseTypeAbacContext value={sanitizedCaseAbac}>
      {children}
    </CaseTypeAbacContext>
  );
};
