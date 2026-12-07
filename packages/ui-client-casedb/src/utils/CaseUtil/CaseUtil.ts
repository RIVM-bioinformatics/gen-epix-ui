import { container } from 'tsyringe';
import { t } from 'i18next';
import difference from 'lodash/difference';
import intersection from 'lodash/intersection';
import type {
  CaseDbCaseDataCollectionLink,
  CaseDbCol,
  CaseDbCompleteCaseType,
  CaseDbRefCol,
} from '@gen-epix/api-casedb';
import {
  CaseDbCaseApi,
  CaseDbColType,
  CaseDbLogLevel,
} from '@gen-epix/api-casedb';
import { DependencyContainerUtil } from '@gen-epix/ui-client-common/utils/DependencyContainerUtil';
import { LogService } from '@gen-epix/ui-client-common/classes/services/LogService';
import { NotificationService } from '@gen-epix/ui-client-common/classes/services/NotificationService';
import { QueryClientService } from '@gen-epix/ui-client-common/classes/services/QueryClientService';

import { DataService } from '../../classes/services/DataService';
import type { CaseTypeRowValue } from '../../models/case-db.models';
import { CASEDB_QUERY_KEY } from '../../constants/query.constants';
import type { CaseDbConfig } from '../../models/config.models';

export class CaseUtil {
  public static async applyDataCollectionLinks(kwArgs: { caseIds?: string[]; caseSetDataCollectionIds?: string[]; caseSetId?: string; caseTypeId: string }): Promise<void> {
    const { caseIds, caseSetDataCollectionIds, caseSetId, caseTypeId } = kwArgs;

    if (!caseSetId && !caseIds) {
      throw new Error('Either caseSetId or caseIds must be provided');
    }

    const notificationKey = container.resolve(NotificationService).showNotification({
      isLoading: true,
      message: t('Applying sharing to the cases'),
      severity: 'info',
    });

    try {
      if (!caseSetDataCollectionIds?.length) {
        container.resolve(NotificationService).fulfillNotification(notificationKey, t('Sharing has not been applied to the cases because the event is not shared.'), 'info');
        return;
      }

      let normalizedCaseIds: string[] = [];
      if (caseIds) {
        normalizedCaseIds = caseIds;
      } else {
        normalizedCaseIds = (await container.resolve(CaseDbCaseApi).caseSetMembersPostQuery({
          invert: false,
          key: 'case_set_id',
          members: [caseSetId],
          type: 'UUID_SET',
        }, null, null)).data.map(x => x.case_id);
      }

      if (!normalizedCaseIds.length) {
        container.resolve(NotificationService).fulfillNotification(notificationKey, t('Sharing has not been applied to the cases because there are no cases in the event.'), 'info');
        return;
      }

      const dataLinksToAdd: CaseDbCaseDataCollectionLink[] = [];
      const caseRights = (await container.resolve(CaseDbCaseApi).retrieveCaseRights({
        case_ids: normalizedCaseIds,
        case_type_id: caseTypeId,
      })).data;

      caseRights.forEach((caseRight) => {
        const caseId = caseRight.case_id;
        const caseMissingDataCollectionIds = difference(caseSetDataCollectionIds, caseRight.shared_in_data_collection_ids);
        if (!caseMissingDataCollectionIds.length) {
          return;
        }

        (caseRight.is_full_access ? caseMissingDataCollectionIds : intersection(caseRight.add_data_collection_ids, caseSetDataCollectionIds)).forEach((dataCollectionId) => {
          const dataLink: CaseDbCaseDataCollectionLink = {
            case_id: caseId,
            data_collection_id: dataCollectionId,
          };
          dataLinksToAdd.push(dataLink);
        });
      });

      if (!dataLinksToAdd.length) {
        container.resolve(NotificationService).fulfillNotification(notificationKey, t('Sharing has not been applied to the cases because sharing has already been applied.'), 'info');
        return;
      }

      // Batch add the data collection links
      await container.resolve(CaseDbCaseApi).caseDataCollectionLinksPostSome(dataLinksToAdd);
      await container.resolve(QueryClientService).invalidateQueryKeys(container.resolve(QueryClientService).getQueryKeyDependencies([CASEDB_QUERY_KEY.CASE_DATA_COLLECTION_LINKS], true));
      container.resolve(NotificationService).fulfillNotification(notificationKey, t('Sharing has been applied to the cases'), 'success');

    } catch (error: unknown) {
      // Keep the notification generic so server details cannot expose case identifiers.
      container.resolve(LogService).log([{
        detail: { errorType: error instanceof Error ? error.name : typeof error },
        level: CaseDbLogLevel.ERROR,
        topic: 'CASE_DATA_COLLECTIONS_APPLY_ERROR',
      }]);
      container.resolve(NotificationService).fulfillNotification(notificationKey, t('Sharing could not be applied to selected cases due to an error.'), 'error');
    }
  }

  public static getMappedValue(raw: string, col: CaseDbCol, completeCaseType: CaseDbCompleteCaseType, machineReadable = false): CaseTypeRowValue {
    if (!raw) {
      return CaseUtil.getMissingRowValue(raw, machineReadable);
    }

    const refCol = completeCaseType.ref_cols[col.ref_col_id];

    if (refCol.col_type === CaseDbColType.ORGANIZATION) {
      return CaseUtil.getOrganizationMappedValue(raw, machineReadable);
    } else if (refCol.region_set_id) {
      return CaseUtil.getRegionMappedValue(refCol, raw, machineReadable);
    } else if (refCol.concept_set_id) {
      return CaseUtil.getConceptMappedValue(raw, machineReadable);
    }
    return CaseUtil.getMissingRowValue(raw, machineReadable);
  }

  public static getMissingRowValue(raw: string, machineReadable = true): CaseTypeRowValue {
    const { DATA_MISSING_CHARACTER } = DependencyContainerUtil.resolveConfig<CaseDbConfig>().epi;
    const dataMissingCharacter = machineReadable ? '' : DATA_MISSING_CHARACTER;

    return {
      full: t('{{dataMissingCharacter}} (missing)', { dataMissingCharacter }),
      isMissing: true,
      long: dataMissingCharacter,
      raw,
      short: dataMissingCharacter,
    };
  }

  public static getRowValue(content: { [key: string]: string }, col: CaseDbCol, completeCaseType: CaseDbCompleteCaseType, machineReadable = false): CaseTypeRowValue {
    const refCol = completeCaseType.ref_cols[col.ref_col_id];
    const hasMappedValue = refCol.col_type === CaseDbColType.ORGANIZATION || refCol.region_set_id || refCol.concept_set_id;
    if (hasMappedValue) {
      return CaseUtil.getMappedValue(content[col.id], col, completeCaseType, machineReadable);
    }

    const rawValue = content[col.id];
    if (!rawValue) {
      return CaseUtil.getMissingRowValue(rawValue, machineReadable);
    }

    const rowValue: CaseTypeRowValue = {
      full: rawValue,
      isMissing: false,
      long: rawValue,
      raw: rawValue,
      short: rawValue,
    };
    return rowValue;
  }

  private static getConceptMappedValue(raw: string, machineReadable: boolean): CaseTypeRowValue {
    const concept = container.resolve(DataService).data.conceptsById?.[raw];
    if (!concept) {
      return CaseUtil.getMissingRowValue(raw, machineReadable);
    }
    return {
      full: `${concept.code} (${concept.name})`,
      isMissing: false,
      long: concept.name,
      raw,
      short: concept.code,
    };
  }

  private static getOrganizationMappedValue(raw: string, machineReadable: boolean): CaseTypeRowValue {
    const organization = container.resolve(DataService).data?.organizationsById?.[raw];
    if (!organization) {
      return CaseUtil.getMissingRowValue(raw, machineReadable);
    }
    return {
      full: organization.name,
      isMissing: false,
      long: organization.name,
      raw,
      short: organization.name,
    };
  }

  private static getRegionMappedValue(refCol: CaseDbRefCol, raw: string, machineReadable: boolean): CaseTypeRowValue {
    const regionSet = container.resolve(DataService).data.regionSets[refCol.region_set_id];
    const region = container.resolve(DataService).data.regionsById?.[raw];
    if (!region) {
      return CaseUtil.getMissingRowValue(raw, machineReadable);
    }
    return {
      full: regionSet.region_code_as_label ? region.code : region.name,
      isMissing: false,
      long: regionSet.region_code_as_label ? region.code : region.name,
      raw,
      short: regionSet.region_code_as_label ? region.code : region.name,
    };
  }
}
