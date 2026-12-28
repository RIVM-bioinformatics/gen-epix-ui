import { createContext } from 'react';
import type {
  CaseDbCaseDataCollectionLink,
  CaseDbCaseRights,
  CaseDbCaseSetDataCollectionLink,
  CaseDbCaseSetRights,
  CaseDbDataCollection,
} from '@gen-epix/api-casedb';
import type { AutoCompleteOption } from '@gen-epix/ui-core-form/models/form.models';

export type CaseAbacContext = {
  createdInDataCollection?: CaseDbDataCollection;
  itemDataCollectionLinks: Array<Array<CaseDbCaseDataCollectionLink | CaseDbCaseSetDataCollectionLink>>;
  itemDataCollectionOptions?: Array<AutoCompleteOption<string>[]>;
  itemDataCollections?: Array<CaseDbDataCollection[]>;
  itemSharedInDataCollections?: Array<CaseDbDataCollection[]>;
  rights: Array<CaseDbCaseRights | CaseDbCaseSetRights>;
  userDataCollectionOptions: AutoCompleteOption<string>[];
  userDataCollections: CaseDbDataCollection[];
  userDataCollectionsMap: Map<string, CaseDbDataCollection>;
};

// eslint-disable-next-line no-redeclare
export const CaseAbacContext = createContext<CaseAbacContext>(null);
