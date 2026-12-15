import { container } from 'tsyringe';
import {
  useCallback,
  useMemo,
} from 'react';
import { useTranslation } from 'react-i18next';
import { object } from 'yup';
import type { CaseDbApiPermission } from '@gen-epix/api-casedb';
import { CaseDbCommandName } from '@gen-epix/api-casedb';
import type { CommonDbDataCollection } from '@gen-epix/api-commondb';
import type { OmitWithMetaData } from '@gen-epix/ui-client-common/models/data.models';
import type { TableColumn } from '@gen-epix/ui-client-common/models/table.models';
import { API_ORGANIZATION_TOKEN } from '@gen-epix/ui-client-common/constants/api.constants';
import { COMMON_QUERY_KEY } from '@gen-epix/ui-client-common/constants/query.constants';
import { CrudPage } from '@gen-epix/ui-client-common/pages/CrudPage';
import { TableUtil } from '@gen-epix/ui-client-common/utils/TableUtil';
import { TestIdUtil } from '@gen-epix/ui-core/utils/TestIdUtil';
import type { FormFieldDefinition } from '@gen-epix/ui-core-form/models/form.models';
import { FORM_FIELD_DEFINITION_TYPE } from '@gen-epix/ui-core-form/models/form.models';
import { SchemaUtil } from '@gen-epix/ui-core-form/utils/SchemaUtil';

type FormFields = OmitWithMetaData<CommonDbDataCollection>;

export const DataCollectionsAdminPage = () => {
  const { t } = useTranslation();

  const fetchAll = useCallback(async (signal: AbortSignal) => {
    return (await container.resolve(API_ORGANIZATION_TOKEN).dataCollectionsGetAll(null, null, { signal })).data;
  }, []);

  const deleteOne = useCallback(async (item: CommonDbDataCollection) => {
    return await container.resolve(API_ORGANIZATION_TOKEN).dataCollectionsDeleteOne(item.id);
  }, []);

  const updateOne = useCallback(async (variables: FormFields, item: CommonDbDataCollection) => {
    return (await container.resolve(API_ORGANIZATION_TOKEN).dataCollectionsPutOne(item.id, { id: item.id, ...variables })).data;
  }, []);

  const createOne = useCallback(async (variables: FormFields) => {
    return (await container.resolve(API_ORGANIZATION_TOKEN).dataCollectionsPostOne(variables)).data;
  }, []);

  const getName = useCallback((item: FormFields) => {
    return item.name;
  }, []);

  const schema = useMemo(() => {
    return object<FormFields>().shape({
      description: SchemaUtil.description,
      name: SchemaUtil.name,
    });
  }, []);

  const formFieldDefinitions = useMemo<FormFieldDefinition<FormFields>[]>(() => {
    return [
      {
        definition: FORM_FIELD_DEFINITION_TYPE.TEXTFIELD,
        label: t`Name`,
        name: 'name',
      } as const satisfies FormFieldDefinition<FormFields>,
      {
        definition: FORM_FIELD_DEFINITION_TYPE.RICH_TEXT,
        label: t`Description`,
        name: 'description',
      } as const satisfies FormFieldDefinition<FormFields>,
    ] as const;
  }, [t]);

  const tableColumns = useMemo((): TableColumn<CommonDbDataCollection>[] => {
    return [
      TableUtil.createTextColumn<CommonDbDataCollection>({ id: 'name', name: t`Name` }),
    ];
  }, [t]);

  return (
    <CrudPage<FormFields, CommonDbDataCollection, CommonDbDataCollection, COMMON_QUERY_KEY, CaseDbApiPermission>
      createItemDialogTitle={t`Create new data collection`}
      createOne={createOne}
      crudCommandType={CaseDbCommandName.DataCollectionCrudCommand}
      defaultSortByField={'name'}
      defaultSortDirection={'asc'}
      deleteOne={deleteOne}
      fetchAll={fetchAll}
      formFieldDefinitions={formFieldDefinitions}
      getName={getName}
      itemName={t`Data collection`}
      resourceQueryKeyBase={COMMON_QUERY_KEY.DATA_COLLECTIONS}
      schema={schema}
      tableColumns={tableColumns}
      testIdAttributes={TestIdUtil.createAttributes('DataCollectionsAdminPage')}
      title={t`Data collections`}
      updateOne={updateOne}
    />
  );
};
