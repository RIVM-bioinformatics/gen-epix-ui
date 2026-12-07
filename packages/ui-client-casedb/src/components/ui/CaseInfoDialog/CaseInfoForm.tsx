import { container } from 'tsyringe';
import {
  use,
  useCallback,
  useMemo,
  useState,
} from 'react';
import { useStore } from 'zustand';
import { t } from 'i18next';
import { useShallow } from 'zustand/shallow';
import {
  Box,
  Typography,
} from '@mui/material';
import type { BoxProps } from '@mui/material';
import type {
  CaseDbCase,
  CaseDbCaseRights,
} from '@gen-epix/api-casedb';
import {
  CaseDbCaseApi,
  CaseDbEtlStatus,
  CaseDbLogLevel,
  CaseDbUploadAction,
} from '@gen-epix/api-casedb';
import { LogService } from '@gen-epix/ui-client-common/classes/services/LogService';
import { NotificationService } from '@gen-epix/ui-client-common/classes/services/NotificationService';
import { QueryClientService } from '@gen-epix/ui-client-common/classes/services/QueryClientService';
import { Spinner } from '@gen-epix/ui-core-components/components/Spinner';

import { DashboardStoreContext } from '../../../stores/dashboardStore';
import { CASEDB_QUERY_KEY } from '../../../constants/query.constants';
import { CaseContentForm } from '../CaseContentForm';

export type CaseInfoFormProps = {
  readonly caseDbCase: CaseDbCase;
  readonly caseRights: CaseDbCaseRights;
  readonly formId: string;
  readonly onFinish: () => void;
  readonly onIsSavingChange: (isSaving: boolean) => void;
} & BoxProps;

export const CaseInfoForm = ({ caseDbCase, caseRights, formId, onFinish, onIsSavingChange, ...boxProps }: CaseInfoFormProps) => {
  const dashboardStore = use(DashboardStoreContext);
  const completeCaseType = useStore(dashboardStore, (state) => state.completeCaseType);

  const mutateCachedCase = useStore(dashboardStore, useShallow((state) => state.mutateCachedCase));
  const [isSaving, setIsSaving] = useState(false);

  const enabledColIds = useMemo(() => {
    const colIds: string[] = [];

    caseRights.read_col_ids.forEach(colId => {
      if (caseRights.write_col_ids.includes(colId)) {
        colIds.push(colId);
      }
    });
    return colIds;
  }, [caseRights]);

  const onFormSubmit = useCallback((caseId: string, content: CaseDbCase['content']) => {
    setIsSaving(true);
    onIsSavingChange(true);
    const perform = async () => {
      const queryKeys = container.resolve(QueryClientService).getQueryKeyDependencies([CASEDB_QUERY_KEY.CASES], true);
      const notificationKey = container.resolve(NotificationService).showNotification({
        isLoading: true,
        message: t('Saving case data'),
        severity: 'info',
      });
      try {
        await container.resolve(QueryClientService).cancelQueries(queryKeys);
        const uploadResult = (await container.resolve(CaseDbCaseApi).uploadCases({
          case_batch: {
            cases: [
              {
                case: {
                  case_type_id: completeCaseType.id,
                  content,
                  created_in_data_collection_id: caseDbCase.created_in_data_collection_id,
                  id: caseId,
                },
              },
            ],
          },
          case_type_id: completeCaseType.id,
          on_exists: CaseDbUploadAction.UPDATE,
        })).data;
        if (uploadResult.status !== CaseDbEtlStatus.SKIPPED && uploadResult.status !== CaseDbEtlStatus.SUCCESS && uploadResult.status !== CaseDbEtlStatus.UPDATED) {
          throw new Error('Case upload failed');
        }
        // await container.resolve(CaseDbCaseApi).casesPutOne(item.id, item);
        mutateCachedCase(caseDbCase.id, caseDbCase);
        container.resolve(NotificationService).fulfillNotification(notificationKey, t('Successfully saved case data.'), 'success');
      } catch (error: unknown) {
        // Keep the notification generic so server details cannot expose case data.
        container.resolve(LogService).log([{
          detail: { errorType: error instanceof Error ? error.name : typeof error },
          level: CaseDbLogLevel.ERROR,
          topic: 'CASE_DATA_SAVE_ERROR',
        }]);
        container.resolve(NotificationService).fulfillNotification(notificationKey, t('Could not save case data.'), 'error');
      } finally {
        await container.resolve(QueryClientService).invalidateQueryKeys(queryKeys);
        setIsSaving(false);
        onIsSavingChange(false);
        onFinish();
      }
    };
    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    perform();
  }, [completeCaseType.id, caseDbCase, mutateCachedCase, onFinish, onIsSavingChange]);

  return (
    <Box {...boxProps}>
      <Typography variant={'h6'}>
        {t`Content`}
      </Typography>
      <Box>
        {isSaving && (
          <Spinner
            inline
            label={t`Saving case data`}
          />
        )}
        {!isSaving && (
          <CaseContentForm
            caseContent={caseDbCase.content}
            caseId={caseDbCase.id}
            completeCaseType={completeCaseType}
            enabledColIds={enabledColIds}
            formId={formId}
            onSubmit={onFormSubmit}
          />
        )}
      </Box>
    </Box>
  );
};
