import type {
  CaseDbCol,
  CaseDbColType,
} from '@gen-epix/api-casedb';

import type { CaseTypeRowValue } from './case-db.models';

export enum STRATIFICATION_MODE {
  FIELD = 'FIELD',
  SELECTION = 'SELECTION',
  SIMILAR_CASES = 'SIMILAR_CASES',
  TREE_CUTOFF = 'TREE_CUTOFF',
}

export enum STRATIFICATION_SELECTED {
  SELECTED = 'SELECTED',
  UNSELECTED = 'UNSELECTED',
}

export enum STRATIFICATION_SIMILAR_CASE {
  NO = 'NO',
  YES = 'YES',
}

export interface StratifiableColumn {
  col: CaseDbCol;
  enabled: boolean;
}

export type Stratification = {
  caseIdColors: { [key: string]: string };
  col?: CaseDbCol;
  colorForIsMissing: string;
  legendaItems?: StratificationLegendaItem[];
  legendaItemsByColor?: { [key: string]: StratificationLegendaItem };
  legendaItemsByValue?: { [key: string]: StratificationLegendaItem };
  mode: STRATIFICATION_MODE;
  treeCutoffDistance?: number;
};

export type StratificationLegendaItem = {
  caseIds: string[];
  color: string;
  columnType?: CaseDbColType;
  rowValue: CaseTypeRowValue;
};
