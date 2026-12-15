import { container } from 'tsyringe';
import {
  useCallback,
  useMemo,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import {
  array,
  object,
  string,
} from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import type { Resolver } from 'react-hook-form';
import { useForm } from 'react-hook-form';
import difference from 'lodash/difference';
import {
  Box,
  Typography,
} from '@mui/material';
import type { BoxProps } from '@mui/material';
import type { CaseDbCase } from '@gen-epix/api-casedb';
import {
  CaseDbCaseApi,
  CaseDbLogLevel,
} from '@gen-epix/api-casedb';
import { LogService } from '@gen-epix/ui-client-common/classes/services/LogService';
import { NotificationService } from '@gen-epix/ui-client-common/classes/services/NotificationService';
import { QueryClientService } from '@gen-epix/ui-client-common/classes/services/QueryClientService';
import { Spinner } from '@gen-epix/ui-core-components/components/Spinner';
import { GenericForm } from '@gen-epix/ui-core-form/components/helpers/GenericForm';
import type { FormFieldDefinition } from '@gen-epix/ui-core-form/models/form.models';
import { FORM_FIELD_DEFINITION_TYPE } from '@gen-epix/ui-core-form/models/form.models';
import { FormUtil } from '@gen-epix/ui-core-form/utils/FormUtil';

import { useCaseAbacContext } from '../../../context/caseAbac';
import { CASEDB_QUERY_KEY } from '../../../constants/query.constants';

export type CaseSharingFormProps = {
  readonly caseDbCase: CaseDbCase;
  readonly formId: string;
  readonly onFinish: () => void;
  readonly onIsSavingChange: (isSaving: boolean) => void;
} & BoxProps;

type FormFields = {
  dataCollectionIds?: string[];
};

export const CaseSharingForm = ({ caseDbCase, formId, onFinish, onIsSavingChange, ...boxProps }: CaseSharingFormProps) => {
  const { t } = useTranslation();
  const [isSaving, setIsSaving] = useState(false);
  const caseAbacContext = useCaseAbacContext();

  const schema = useMemo(() => object<FormFields>().shape({
    dataCollectionIds: array().of(string().uuid4()).required(),
  }), []);

  const formFieldDefinitions = useMemo<FormFieldDefinition<FormFields>[]>(() => [
    {
      definition: FORM_FIELD_DEFINITION_TYPE.AUTOCOMPLETE,
      label: t`Data collections`,
      multiple: true,
      name: 'dataCollectionIds',
      options: caseAbacContext?.itemDataCollectionOptions?.[0] ?? [],
    } as const satisfies FormFieldDefinition<FormFields>,
  ] as const, [t, caseAbacContext]);

  const item = useMemo<FormFields>(() => {
    return {
      dataCollectionIds: caseAbacContext?.rights?.[0]?.shared_in_data_collection_ids ?? [],
    };
  }, [caseAbacContext]);

  const values = useMemo<FormFields>(() => FormUtil.createFormValues(formFieldDefinitions, item), [formFieldDefinitions, item]);

  const formMethods = useForm<FormFields>({
    resolver: yupResolver(schema) as Resolver<FormFields>,
    values,
  });
  const { handleSubmit } = formMethods;

  const onFormSubmit = useCallback(({ dataCollectionIds }: FormFields) => {
    const perform = async () => {
      setIsSaving(true);
      onIsSavingChange(true);
      const queryKeys = container.resolve(QueryClientService).getQueryKeyDependencies([CASEDB_QUERY_KEY.CASE_DATA_COLLECTION_LINKS], true);
      const notificationKey = container.resolve(NotificationService).showNotification({
        isLoading: true,
        message: t('Saving case data collections'),
        severity: 'info',
      });
      try {
        await container.resolve(QueryClientService).cancelQueries(queryKeys);
        const rights = caseAbacContext?.rights?.[0];
        const dataCollectionIdsToAdd = difference(dataCollectionIds, rights.shared_in_data_collection_ids);
        const dataCollectionIdsToRemove = difference(rights.shared_in_data_collection_ids, dataCollectionIds);

        if (dataCollectionIdsToAdd.length > 0) {
          await container.resolve(CaseDbCaseApi).caseDataCollectionLinksPostSome(dataCollectionIdsToAdd.map(data_collection_id => ({
            case_id: caseDbCase.id,
            data_collection_id,
          })));
        }
        if (dataCollectionIdsToRemove.length > 0) {
          await container.resolve(CaseDbCaseApi).caseDataCollectionLinksDeleteSome(caseAbacContext.itemDataCollectionLinks[0]?.filter(x => dataCollectionIdsToRemove.includes(x.data_collection_id)).map(x => x.id).join(','));
        }
        container.resolve(NotificationService).fulfillNotification(notificationKey, t('Successfully saved case data collections.'), 'success');
      } catch (error: unknown) {
        // Keep the notification generic so server details cannot expose sharing data.
        container.resolve(LogService).log([{
          detail: { errorType: error instanceof Error ? error.name : typeof error },
          level: CaseDbLogLevel.ERROR,
          topic: 'CASE_DATA_COLLECTIONS_SAVE_ERROR',
        }]);
        container.resolve(NotificationService).fulfillNotification(notificationKey, t('Could not save case data collections.'), 'error');
      } finally {
        await container.resolve(QueryClientService).invalidateQueryKeys(queryKeys);
        setIsSaving(false);
        onIsSavingChange(false);
        onFinish();
      }
    };
    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    perform();
  }, [caseAbacContext, caseDbCase.id, onFinish, onIsSavingChange, t]);

  if (isSaving) {
    return (
      <Spinner
        inline
        label={t`Saving case data collections`}
      />
    );
  }

  return (
    <Box {...boxProps}>
      <Typography variant={'h6'}>
        {t`Data collections`}
      </Typography>
      <GenericForm<FormFields>
        formFieldDefinitions={formFieldDefinitions}
        formId={formId}
        formMethods={formMethods}
        onSubmit={handleSubmit(onFormSubmit)}
        schema={schema}
      />
    </Box>
  );
};
