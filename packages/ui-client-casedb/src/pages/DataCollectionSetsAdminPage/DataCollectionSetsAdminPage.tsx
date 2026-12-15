import { container } from 'tsyringe';
import {
  useCallback,
  useMemo,
} from 'react';
import { useTranslation } from 'react-i18next';
import {
  array,
  object,
  string,
} from 'yup';
import type { CaseDbApiPermission } from '@gen-epix/api-casedb';
import { CaseDbCommandName } from '@gen-epix/api-casedb';
import type {
  CommonDbDataCollectionSet,
  CommonDbDataCollectionSetMember,
} from '@gen-epix/api-commondb';
import type { OmitWithMetaData } from '@gen-epix/ui-client-common/models/data.models';
import type { TableColumn } from '@gen-epix/ui-client-common/models/table.models';
import { API_ORGANIZATION_TOKEN } from '@gen-epix/ui-client-common/constants/api.constants';
import { COMMON_QUERY_KEY } from '@gen-epix/ui-client-common/constants/query.constants';
import { QueryClientService } from '@gen-epix/ui-client-common/classes/services/QueryClientService';
import { CrudPage } from '@gen-epix/ui-client-common/pages/CrudPage';
import { TableUtil } from '@gen-epix/ui-client-common/utils/TableUtil';
import { TestIdUtil } from '@gen-epix/ui-core/utils/TestIdUtil';
import { useArray } from '@gen-epix/ui-core/hooks/useArray';
import type { FormFieldDefinition } from '@gen-epix/ui-core-form/models/form.models';
import { FORM_FIELD_DEFINITION_TYPE } from '@gen-epix/ui-core-form/models/form.models';
import { SchemaUtil } from '@gen-epix/ui-core-form/utils/SchemaUtil';
import { useDataCollectionSetMembersQuery } from '@gen-epix/ui-client-common/dataHooks/useDataCollectionSetMembersQuery';
import { useDataCollectionOptionsQuery } from '@gen-epix/ui-client-common/dataHooks/useDataCollectionsQuery';


type FormFields = OmitWithMetaData<TableData>;

type TableData = { dataCollectionIds: string[] } & CommonDbDataCollectionSet;

export const DataCollectionSetsAdminPage = () => {
  const { t } = useTranslation();

  const dataCollectionSetMembersQuery = useDataCollectionSetMembersQuery();
  const dataCollectionOptionsQuery = useDataCollectionOptionsQuery();

  const loadables = useArray([dataCollectionSetMembersQuery, dataCollectionOptionsQuery]);
  const associationQueryKeys = useMemo(() => [
    container.resolve(QueryClientService).getGenericKey(COMMON_QUERY_KEY.DATA_COLLECTION_SET_MEMBERS),
  ], []);

  const fetchAll = useCallback(async (signal: AbortSignal) => {
    return (await container.resolve(API_ORGANIZATION_TOKEN).dataCollectionSetsGetAll(null, null, { signal })).data;
  }, []);

  const deleteOne = useCallback(async (item: CommonDbDataCollectionSet) => {
    return await container.resolve(API_ORGANIZATION_TOKEN).dataCollectionSetsDeleteOne(item.id);
  }, []);

  const updateOne = useCallback(async (variables: FormFields, item: CommonDbDataCollectionSet) => {
    await container.resolve(API_ORGANIZATION_TOKEN).dataCollectionSetsPutDataCollections(item.id, {
      data_collection_set_members: variables.dataCollectionIds.map<CommonDbDataCollectionSetMember>(data_collection_id => ({
        data_collection_id,
        data_collection_set_id: item.id,
      })),
    });
    return (await container.resolve(API_ORGANIZATION_TOKEN).dataCollectionSetsPutOne(item.id, { id: item.id, ...variables })).data;
  }, []);

  const createOne = useCallback(async (variables: FormFields) => {
    const resultItem = (await container.resolve(API_ORGANIZATION_TOKEN).dataCollectionSetsPostOne(variables)).data;
    await container.resolve(API_ORGANIZATION_TOKEN).dataCollectionSetsPutDataCollections(resultItem.id, {
      data_collection_set_members: variables.dataCollectionIds.map<CommonDbDataCollectionSetMember>(data_collection_id => ({
        data_collection_id,
        data_collection_set_id: resultItem.id,
      })),
    });
    return resultItem;
  }, []);

  const getName = useCallback((item: CommonDbDataCollectionSet) => {
    return item.name;
  }, []);

  const schema = useMemo(() => {
    return object<FormFields>().shape({
      dataCollectionIds: array().of(string().uuid4()).min(1).required(),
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
      {
        definition: FORM_FIELD_DEFINITION_TYPE.TRANSFER_LIST,
        label: t`Columns`,
        loading: dataCollectionOptionsQuery.isLoading,
        name: 'dataCollectionIds',
        options: dataCollectionOptionsQuery.options,
      } as const satisfies FormFieldDefinition<FormFields>,
    ] as const;
  }, [dataCollectionOptionsQuery.isLoading, dataCollectionOptionsQuery.options, t]);

  const tableColumns = useMemo((): TableColumn<TableData>[] => {
    return [
      TableUtil.createTextColumn<TableData>({ advancedSort: true, id: 'name', name: t`Name` }),
      {
        displayValueGetter: (item) => `${item.row.dataCollectionIds.length} / ${dataCollectionOptionsQuery.options.length}`,
        headerName: t`Data collections`,
        id: 'numDataCollections',
        isInitiallyVisible: true,
        textAlign: 'right',
        type: 'number',
        valueGetter: (item) => item.row.dataCollectionIds.length,
        widthFlex: 0.5,
      },
    ];
  }, [dataCollectionOptionsQuery.options.length, t]);

  const convertToTableData = useCallback((items: CommonDbDataCollectionSet[]) => {
    if (!items || !dataCollectionSetMembersQuery.data) {
      return [];
    }
    return items.map<TableData>((item) => {
      const dataCollectionIds = dataCollectionSetMembersQuery.data.filter(member => member.data_collection_set_id === item.id).map(member => member.data_collection_id);
      return {
        ...item,
        dataCollectionIds,
      } satisfies TableData;
    });
  }, [dataCollectionSetMembersQuery.data]);

  return (
    <CrudPage<FormFields, CommonDbDataCollectionSet, TableData, COMMON_QUERY_KEY, CaseDbApiPermission>
      associationQueryKeys={associationQueryKeys}
      convertToTableData={convertToTableData}
      createItemDialogTitle={t`Create new data collection set`}
      createOne={createOne}
      crudCommandType={CaseDbCommandName.DataCollectionSetCrudCommand}
      defaultSortByField={'name'}
      defaultSortDirection={'asc'}
      deleteOne={deleteOne}
      fetchAll={fetchAll}
      formFieldDefinitions={formFieldDefinitions}
      getName={getName}
      itemName={t`Data collection set`}
      loadables={loadables}
      resourceQueryKeyBase={COMMON_QUERY_KEY.DATA_COLLECTION_SETS}
      schema={schema}
      tableColumns={tableColumns}
      testIdAttributes={TestIdUtil.createAttributes('DataCollectionSetsAdminPage')}
      title={t`Data collection sets`}
      updateOne={updateOne}
    />
  );
};
