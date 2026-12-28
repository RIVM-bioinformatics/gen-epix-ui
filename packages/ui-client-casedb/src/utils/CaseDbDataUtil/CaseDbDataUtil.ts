import { format } from 'date-fns';
import type {
  CaseDbCaseSet,
  CaseDbCol,
  CaseDbConcept,
  CaseDbDim,
  CaseDbRefCol,
  CaseDbRefColValidationRulesResponseBody,
  CaseDbRefDim,
} from '@gen-epix/api-casedb';
import { CaseDbColType } from '@gen-epix/api-casedb';
import { DATE_FORMAT } from '@gen-epix/ui-core/constants/date.constants';
import type { AutoCompleteOption } from '@gen-epix/ui-core-form/models/form.models';

export class CaseDbDataUtil {
  public static conceptComparator(a: CaseDbConcept, b: CaseDbConcept): number {
    const aHasRank = a.rank !== undefined && a.rank !== null;
    const bHasRank = b.rank !== undefined && b.rank !== null;

    if (!aHasRank && !bHasRank) {
      return a.code.localeCompare(b.code);
    }
    if (aHasRank && bHasRank) {
      return a.rank - b.rank;
    }
    return aHasRank ? -1 : 1;
  }

  public static getCaseSetName(caseSet: CaseDbCaseSet): string {
    return `${caseSet.name} (${format(caseSet.case_set_date, DATE_FORMAT.DATE)})`;
  }

  public static getColTypeOptionsForRefDimId(kwArgs: { colsValidationRules: CaseDbRefColValidationRulesResponseBody['valid_col_types_by_dim_type']; colTypeOptions: AutoCompleteOption<string>[]; refDimId: string; refDimMap: Map<string, CaseDbRefDim> }): AutoCompleteOption<string>[] {
    const refDim = kwArgs.refDimMap.get(kwArgs.refDimId);
    if (!refDim) {
      return [];
    }
    const validColTypes = kwArgs.colsValidationRules?.[refDim.dim_type];
    if (!validColTypes) {
      return [];
    }
    return kwArgs.colTypeOptions.filter((option) => {
      const colType = option.value as CaseDbColType;
      return validColTypes.includes(colType);
    });
  }

  public static getDimOptionsForCaseTypeId(kwArgs: { caseTypeId: string; dimMap: Map<string, CaseDbDim>; dimOptions: AutoCompleteOption<string>[] }): AutoCompleteOption<string>[] {
    if (!kwArgs.caseTypeId) {
      return [];
    }

    return kwArgs.dimOptions.filter((option) => {
      const dim = kwArgs.dimMap.get(option.value);
      return dim?.case_type_id === kwArgs.caseTypeId;
    });
  }

  public static getGeneticSequenceColOptionsForCaseTypeId(kwArgs: { caseTypeId: string; colMap: Map<string, CaseDbCol>; colOptions: AutoCompleteOption<string>[]; refColMap: Map<string, CaseDbRefCol> }): AutoCompleteOption<string>[] {
    if (!kwArgs.caseTypeId) {
      return [];
    }
    return kwArgs.colOptions.filter((option) => {
      const col = kwArgs.colMap.get(option.value);
      if (col?.case_type_id !== kwArgs.caseTypeId) {
        return false;
      }
      const refCol = kwArgs.refColMap.get(col.ref_col_id);
      return refCol?.col_type === CaseDbColType.GENETIC_SEQUENCE;
    });
  }


  public static getRefColOptionsForDimId(kwArgs: { colsValidationRules: CaseDbRefColValidationRulesResponseBody['valid_col_types_by_dim_type']; dimId: string; dimMap: Map<string, CaseDbDim>; refColMap: Map<string, CaseDbRefCol>; refColOptions: AutoCompleteOption<string>[]; refDimMap: Map<string, CaseDbRefDim> }): AutoCompleteOption<string>[] {
    const dim = kwArgs.dimMap.get(kwArgs.dimId);
    if (!dim) {
      return [];
    }
    const refDim = kwArgs.refDimMap.get(dim.ref_dim_id);
    if (!refDim) {
      return [];
    }
    const validColTypes = kwArgs.colsValidationRules?.[refDim.dim_type];
    if (!validColTypes) {
      return [];
    }
    return kwArgs.refColOptions.filter((option) => {
      const refCol = kwArgs.refColMap.get(option.value);
      if (refCol?.ref_dim_id !== dim.ref_dim_id) {
        return false;
      }
      const colType = refCol.col_type;
      return validColTypes.includes(colType);
    });
  }


}
