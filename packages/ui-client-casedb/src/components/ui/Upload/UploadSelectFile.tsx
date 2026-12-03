import { container } from 'tsyringe';
import {
  use,
  useCallback,
  useEffect,
  useId,
  useMemo,
} from 'react';
import { useTranslation } from 'react-i18next';
import { yupResolver } from '@hookform/resolvers/yup';
import type { Resolver } from 'react-hook-form';
import { useForm } from 'react-hook-form';
import {
  mixed,
  object,
  string,
} from 'yup';
import {
  Alert,
  AlertTitle,
  Container,
  Typography,
} from '@mui/material';
import { useStore } from 'zustand';
import { CaseDbCaseApi } from '@gen-epix/api-casedb';
import { NotificationService } from '@gen-epix/ui-client-common/classes/services/NotificationService';
import { ResponseHandler } from '@gen-epix/ui-client-common/components/ui/ResponseHandler';
import { useItemQuery } from '@gen-epix/ui-client-common/hooks/useItemQuery';
import { useArray } from '@gen-epix/ui-core/hooks/useArray';
import { GenericForm } from '@gen-epix/ui-core-form/components/helpers/GenericForm';
import type { FormFieldDefinition } from '@gen-epix/ui-core-form/models/form.models';
import { FORM_FIELD_DEFINITION_TYPE } from '@gen-epix/ui-core-form/models/form.models';
import { useDataCollectionOptionsQuery } from '@gen-epix/ui-client-common/dataHooks/useDataCollectionsQuery';

import {
  useCaseTypeOptionsQuery,
  useCaseTypesQuery,
} from '../../../dataHooks/useCaseTypesQuery';
import { useColsQuery } from '../../../dataHooks/useColsQuery';
import { UploadUtil } from '../../../utils/UploadUtil';
import { UploadStoreContext } from '../../../stores/uploadStore';
import { CASEDB_QUERY_KEY } from '../../../constants/query.constants';

import { UploadNavigation } from './UploadNavigation';

type FormFields = {
  caseTypeId: string;
  createdInDataCollectionId: string;
  fileList: unknown;
  sheet: string;
};

export const UploadSelectFile = () => {
  const { t } = useTranslation();
  const caseTypesQuery = useCaseTypesQuery();
  const caseTypeOptionsQuery = useCaseTypeOptionsQuery();
  const dataCollectionOptionsQuery = useDataCollectionOptionsQuery();
  const colsQuery = useColsQuery();
  const formId = useId();

  const store = use(UploadStoreContext);

  const caseTypeId = useStore(store, (state) => state.caseTypeId);
  const fileList = useStore(store, (state) => state.fileList);
  const fileName = useStore(store, (state) => state.fileName);
  const fileParsingError = useStore(store, (state) => state.fileParsingError);
  const goToNextStep = useStore(store, (state) => state.goToNextStep);
  const createdInDataCollectionOptions = useStore(store, (state) => state.createdInDataCollectionOptions);
  const rawData = useStore(store, (state) => state.rawData);
  const setCols = useStore(store, (state) => state.setCols);
  const setCaseTypeId = useStore(store, (state) => state.setCaseTypeId);
  const setCompleteCaseType = useStore(store, (state) => state.setCompleteCaseType);
  const setCreatedInDataCollectionId = useStore(store, (state) => state.setCreatedInDataCollectionId);
  const setFileList = useStore(store, (state) => state.setFileList);
  const setSheet = useStore(store, (state) => state.setSheet);
  const setDataCollectionOptions = useStore(store, (state) => state.setDataCollectionOptions);
  const sheet = useStore(store, (state) => state.sheet);
  const sheetOptions = useStore(store, (state) => state.sheetOptions);

  const schema = useMemo(() => object<FormFields>().shape({
    caseTypeId: string().uuid4().required(),
    createdInDataCollectionId: string().uuid4().required(),
    fileList: mixed().required(t`File is required`),
    sheet: string().when('fileList', {
      is: () => UploadUtil.isXlsxFile(fileName),
      otherwise: (sheetSchema) => sheetSchema.notRequired(),
      then: (sheetSchema) => sheetSchema.required(t`Sheet is required`),
    }),
  }), [fileName, t]);

  const formMethods = useForm<FormFields>({
    defaultValues: {
      caseTypeId: null,
      createdInDataCollectionId: null,
      fileList: null,
      sheet: null,
    },
    resolver: yupResolver(schema) as unknown as Resolver<FormFields>,
    values: {
      caseTypeId: store.getState().caseTypeId ?? null,
      createdInDataCollectionId: store.getState().createdInDataCollectionId ?? null,
      fileList: store.getState().fileList ?? null,
      sheet: store.getState().sheet ?? null,
    },
  });
  const { handleSubmit, setError, setValue } = formMethods;

  useEffect(() => {
    if (Array.isArray(colsQuery?.data)) {
      setCols(colsQuery.data);
    }
  }, [colsQuery.data, setCols]);

  useEffect(() => {
    if (dataCollectionOptionsQuery?.options?.length) {
      setDataCollectionOptions(dataCollectionOptionsQuery.options);
    }
  }, [dataCollectionOptionsQuery?.options, setDataCollectionOptions]);

  const { data: completeCaseType, error: completeCaseTypeError, isLoading: isCompleteCaseTypeLoading } = useItemQuery({
    baseQueryKey: CASEDB_QUERY_KEY.COMPLETE_CASE_TYPES,
    itemId: caseTypeId,
    useQueryOptions: {
      enabled: !!caseTypeId,
      queryFn: async ({ signal }) => {
        return (await container.resolve(CaseDbCaseApi).completeCaseTypesGetOne(caseTypeId, { signal })).data;
      },
    },
  });

  useEffect(() => {
    if (completeCaseType) {
      void setCompleteCaseType(completeCaseType).catch((error: unknown) => {
        container.resolve(NotificationService).showNotification({
          message: error instanceof Error ? error.message : t`Sorry, an unexpected error has occurred.`,
          severity: 'error',
        });
      });
    }
  }, [completeCaseType, setCompleteCaseType, t]);

  const onFileListChange = useCallback(async (value: FileList) => {
    await setFileList(value);
  }, [setFileList]);

  const onSheetChange = useCallback(async (value: unknown) => {
    await setSheet(value as string);
  }, [setSheet]);

  const onCaseTypeIdChange = useCallback((value: unknown) => {
    setCaseTypeId(value as string);
  }, [setCaseTypeId]);

  const onCreatedInDataCollectionIdChange = useCallback((value: unknown) => {
    setCreatedInDataCollectionId(value as string);
  }, [setCreatedInDataCollectionId]);

  const formFieldDefinitions = useMemo<FormFieldDefinition<FormFields>[]>(() => {
    const fields: FormFieldDefinition<FormFields>[] = [
      {
        accept: '.csv,.tsv,.txt,.xlsx',
        definition: FORM_FIELD_DEFINITION_TYPE.FILE,
        label: t`File`,
        name: 'fileList',
        onChange: onFileListChange,
      } as const satisfies FormFieldDefinition<FormFields>,
    ];

    if (UploadUtil.isXlsxFile(fileName)) {
      fields.push({
        definition: FORM_FIELD_DEFINITION_TYPE.SELECT,
        label: t`Sheet`,
        name: 'sheet',
        onChange: onSheetChange,
        options: sheetOptions,
      } as const satisfies FormFieldDefinition<FormFields>);
    }

    fields.push(...[
      {
        definition: FORM_FIELD_DEFINITION_TYPE.AUTOCOMPLETE,
        disabled: !fileList,
        label: t`Case type`,
        loading: caseTypeOptionsQuery.isLoading,
        name: 'caseTypeId',
        onChange: onCaseTypeIdChange,
        options: caseTypeOptionsQuery.options,
      } as const satisfies FormFieldDefinition<FormFields>,
      {
        definition: FORM_FIELD_DEFINITION_TYPE.SELECT,
        disabled: !fileList || !caseTypeId,
        label: t`Create in data collection`,
        loading: dataCollectionOptionsQuery.isLoading || isCompleteCaseTypeLoading,
        name: 'createdInDataCollectionId',
        onChange: onCreatedInDataCollectionIdChange,
        options: createdInDataCollectionOptions,
      } as const satisfies FormFieldDefinition<FormFields>,
    ] as const);

    return fields;
  }, [t, onFileListChange, fileName, caseTypeOptionsQuery.options, caseTypeOptionsQuery.isLoading, fileList, onCaseTypeIdChange, createdInDataCollectionOptions, dataCollectionOptionsQuery.isLoading, isCompleteCaseTypeLoading, caseTypeId, onCreatedInDataCollectionIdChange, sheetOptions, onSheetChange]);

  useEffect(() => {
    if (fileParsingError) {
      setError('fileList', { message: fileParsingError, type: 'manual' });
    } else {
      setError('fileList', undefined);
    }
  }, [fileParsingError, setError, setValue]);

  const onFormSubmit = useCallback(async () => {
    await goToNextStep();
  }, [goToNextStep]);

  const loadables = useArray([
    caseTypesQuery,
    caseTypeOptionsQuery,
    dataCollectionOptionsQuery,
    colsQuery,
  ]);

  const onProceedButtonClick = useCallback(async () => {
    await handleSubmit(onFormSubmit)();
  }, [handleSubmit, onFormSubmit]);

  const canUpload = useMemo(() => {
    if (colsQuery.isLoading === false && colsQuery.data?.length === 0) {
      return false;
    }
    if (caseTypeOptionsQuery.isLoading === false && caseTypeOptionsQuery.options?.length === 0) {
      return false;
    }
    if (dataCollectionOptionsQuery.isLoading === false && dataCollectionOptionsQuery.options?.length === 0) {
      return false;
    }
    return true;
  }, [colsQuery.data?.length, colsQuery.isLoading, caseTypeOptionsQuery.isLoading, caseTypeOptionsQuery.options?.length, dataCollectionOptionsQuery.isLoading, dataCollectionOptionsQuery.options?.length]);

  return (

    <ResponseHandler
      error={completeCaseTypeError}
      inlineSpinner
      loadables={loadables}
    >
      <Container maxWidth={'lg'}>
        {!canUpload && (
          <Alert
            severity={'warning'}
            sx={{ mb: 2 }}
          >
            {t('Upload is disabled because you have insufficient data access to proceed. Contact your organization administrator for assistance.')}
          </Alert>
        )}
        {canUpload && (
          <>
            {rawData && rawData.length > 0 && (
              <Alert
                severity={'info'}
                sx={{ mb: 2 }}
              >
                <AlertTitle>
                  {t('{{fileName}} loaded successfully', { fileName })}
                </AlertTitle>
                {sheet && (
                  <Typography>
                    {t('Sheet name: {{sheet}}', { sheet })}
                  </Typography>
                )}
                <Typography>
                  {t('Number of columns: {{columnCount}}', { columnCount: rawData[0].length })}
                </Typography>
                <Typography>
                  {t('Number of data rows: {{rowCount}}', { rowCount: rawData.length - 1 })}
                </Typography>
              </Alert>
            )}
            <GenericForm<FormFields>
              formFieldDefinitions={formFieldDefinitions}
              formId={formId}
              formMethods={formMethods}
              onSubmit={handleSubmit(onFormSubmit)}
              schema={schema}
            />
            <UploadNavigation
              onProceedButtonClick={onProceedButtonClick}
            />
          </>
        )}

      </Container>
    </ResponseHandler>
  );
};
