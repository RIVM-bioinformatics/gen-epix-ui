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
import type { BoxProps } from '@mui/material';
import { Box } from '@mui/material';
import type { CaseDbCaseSet } from '@gen-epix/api-casedb';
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
import { SchemaUtil } from '@gen-epix/ui-core-form/utils/SchemaUtil';

import { useCaseAbacContext } from '../../../context/caseAbac';
import { CaseUtil } from '../../../utils/CaseUtil';
import { CASEDB_QUERY_KEY } from '../../../constants/query.constants';


export type CaseSetSharingFormProps = {
  readonly caseSet: CaseDbCaseSet;
  readonly caseTypeId: string;
  readonly formId: string;
  readonly onFinish: () => void;
  readonly onIsSavingChange: (isSaving: boolean) => void;
} & BoxProps;

type FormFields = {
  dataCollectionIds?: string[];
  shouldApplySharingToCases?: boolean;
};

export const CaseSetSharingForm = ({ caseSet, caseTypeId, formId, onFinish, onIsSavingChange, ...boxProps }: CaseSetSharingFormProps) => {
  const { t } = useTranslation();
  const [isSaving, setIsSaving] = useState(false);

  const schema = useMemo(() => object<FormFields>().shape({
    dataCollectionIds: array().of(string().uuid4()).required(),
    shouldApplySharingToCases: SchemaUtil.boolean.required(),
  }), []);

  const caseAbacContext = useCaseAbacContext();

  const onFormSubmit = useCallback(({ dataCollectionIds, shouldApplySharingToCases }: FormFields) => {
    const perform = async () => {
      setIsSaving(true);
      onIsSavingChange(true);
      const queryKeys = container.resolve(QueryClientService).getQueryKeyDependencies([CASEDB_QUERY_KEY.CASE_SET_DATA_COLLECTION_LINKS], true);
      const notificationKey = container.resolve(NotificationService).showNotification({
        isLoading: true,
        message: t('Saving case set data collections'),
        severity: 'info',
      });
      try {
        await container.resolve(QueryClientService).cancelQueries(queryKeys);
        const rights = caseAbacContext?.rights?.[0];
        const dataCollectionIdsToAdd = difference(dataCollectionIds, rights.shared_in_data_collection_ids);
        const dataCollectionIdsToRemove = difference(rights.shared_in_data_collection_ids, dataCollectionIds);

        if (dataCollectionIdsToAdd.length > 0) {
          await container.resolve(CaseDbCaseApi).caseSetDataCollectionLinksPostSome(dataCollectionIdsToAdd.map(data_collection_id => ({
            case_set_id: caseSet.id,
            data_collection_id,
          })));
        }
        if (dataCollectionIdsToRemove.length > 0) {
          await container.resolve(CaseDbCaseApi).caseSetDataCollectionLinksDeleteSome(caseAbacContext.itemDataCollectionLinks[0]?.filter(x => dataCollectionIdsToRemove.includes(x.data_collection_id)).map(x => x.id).join(','));
        }
        container.resolve(NotificationService).fulfillNotification(notificationKey, t('Successfully saved case set data collections.'), 'success');
      } catch (error: unknown) {
        // Keep the notification generic so server details cannot expose sharing data.
        container.resolve(LogService).log([{
          detail: { errorType: error instanceof Error ? error.name : typeof error },
          level: CaseDbLogLevel.ERROR,
          topic: 'CASE_SET_DATA_COLLECTIONS_SAVE_ERROR',
        }]);
        container.resolve(NotificationService).fulfillNotification(notificationKey, t('Could not save case set data collections.'), 'error');
      } finally {
        await container.resolve(QueryClientService).invalidateQueryKeys(queryKeys);
        if (shouldApplySharingToCases) {
          await CaseUtil.applyDataCollectionLinks({
            caseSetDataCollectionIds: dataCollectionIds,
            caseSetId: caseSet.id,
            caseTypeId,
          });
        }

        setIsSaving(false);
        onIsSavingChange(false);
        onFinish();
      }
    };
    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    perform();
  }, [onIsSavingChange, t, caseAbacContext?.rights, caseAbacContext.itemDataCollectionLinks, caseSet.id, onFinish, caseTypeId]);

  const formFieldDefinitions = useMemo<FormFieldDefinition<FormFields>[]>(() => [
    {
      definition: FORM_FIELD_DEFINITION_TYPE.AUTOCOMPLETE,
      label: t`Data collections`,
      multiple: true,
      name: 'dataCollectionIds',
      options: caseAbacContext?.itemDataCollectionOptions?.[0] ?? [],
    } as const satisfies FormFieldDefinition<FormFields>,
    {
      definition: FORM_FIELD_DEFINITION_TYPE.BOOLEAN,
      label: t`Should the same sharing be applied to the cases in the event?`,
      name: 'shouldApplySharingToCases',
    } as const satisfies FormFieldDefinition<FormFields>,
  ] as const, [caseAbacContext, t]);

  const item = useMemo<FormFields>(() => {
    return {
      dataCollectionIds: caseAbacContext?.rights?.[0]?.shared_in_data_collection_ids ?? [],
      shouldApplySharingToCases: true,
    };
  }, [caseAbacContext]);

  const values = useMemo<FormFields>(() => FormUtil.createFormValues(formFieldDefinitions, item), [formFieldDefinitions, item]);

  const formMethods = useForm<FormFields>({
    resolver: yupResolver(schema) as Resolver<FormFields>,
    values,
  });
  const { handleSubmit } = formMethods;


  if (isSaving) {
    return (
      <Spinner
        inline
        label={t`Saving case set data collections`}
      />
    );
  }

  return (
    <Box {...boxProps}>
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
