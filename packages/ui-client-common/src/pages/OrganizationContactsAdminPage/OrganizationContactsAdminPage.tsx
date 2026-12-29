import { container } from 'tsyringe';
import {
  useCallback,
  useMemo,
} from 'react';
import { useTranslation } from 'react-i18next';
import {
  object,
  string,
} from 'yup';
import { useParams } from 'react-router-dom';
import type { CommonDbContact } from '@gen-epix/api-commondb';
import { CommonDbCommandName } from '@gen-epix/api-commondb';
import { TestIdUtil } from '@gen-epix/ui-core/utils/TestIdUtil';
import type { FormFieldDefinition } from '@gen-epix/ui-core-form/models/form.models';
import { FORM_FIELD_DEFINITION_TYPE } from '@gen-epix/ui-core-form/models/form.models';
import { SchemaUtil } from '@gen-epix/ui-core-form/utils/SchemaUtil';
import type { TableColumn } from '@gen-epix/ui-core-table/models/table.models';
import { TableUtil } from '@gen-epix/ui-core-table/utils/TableUtil';

import { API_ORGANIZATION_TOKEN } from '../../constants/api.constants';
import { CrudPage } from '../CrudPage';
import type { OmitWithMetaData } from '../../models/data.models';
import { COMMON_QUERY_KEY } from '../../constants/query.constants';

// Note: site_id is given in the route params
type FormFields = OmitWithMetaData<CommonDbContact, 'site_id' | 'site'>;

export const OrganizationContactsAdminPage = () => {
  const { siteId } = useParams();
  const { t } = useTranslation();

  const fetchAll = useCallback(async (signal: AbortSignal) => {
    return (await container.resolve(API_ORGANIZATION_TOKEN).contactsGetAll(null, null, { signal })).data;
  }, []);

  const fetchAllSelect = useCallback((contacts: CommonDbContact[]) => {
    return contacts.filter((contact) => contact.site_id === siteId);
  }, [siteId]);

  const updateOne = useCallback(async (variables: FormFields, item: CommonDbContact) => {
    return (await container.resolve(API_ORGANIZATION_TOKEN).contactsPutOne(item.id, {
      id: item.id,
      site_id: siteId,
      ...variables,
    })).data;
  }, [siteId]);

  const createOne = useCallback(async (variables: FormFields) => {
    return (await container.resolve(API_ORGANIZATION_TOKEN).contactsPostOne({
      site_id: siteId,
      ...variables,
    })).data;
  }, [siteId]);

  const deleteOne = useCallback(async (item: CommonDbContact) => {
    return await container.resolve(API_ORGANIZATION_TOKEN).contactsDeleteOne(item.id);
  }, []);

  const getName = useCallback((item: FormFields) => {
    return item.name;
  }, []);

  const schema = useMemo(() => {
    return object<FormFields>().shape({
      email: string().email().max(256),
      name: SchemaUtil.name,
      phone: string().extendedAlphaNumeric().max(100),
    });
  }, []);

  const getOptimisticUpdateIntermediateItem = useCallback((variables: FormFields, previousItem: CommonDbContact): CommonDbContact => {
    return {
      id: previousItem.id,
      site_id: previousItem.site_id,
      ...variables,
    };
  }, []);

  const formFieldDefinitions = useMemo<FormFieldDefinition<FormFields>[]>(() => {
    return [
      {
        definition: FORM_FIELD_DEFINITION_TYPE.TEXTFIELD,
        label: t`Name`,
        name: 'name',
      } as const satisfies FormFieldDefinition<FormFields>,
      {
        definition: FORM_FIELD_DEFINITION_TYPE.TEXTFIELD,
        label: t`Email`,
        name: 'email',
      } as const satisfies FormFieldDefinition<FormFields>,
      {
        definition: FORM_FIELD_DEFINITION_TYPE.TEXTFIELD,
        label: t`Phone`,
        name: 'phone',
      } as const satisfies FormFieldDefinition<FormFields>,
    ] as const;
  }, [t]);

  const tableColumns = useMemo((): TableColumn<CommonDbContact>[] => {
    return [
      TableUtil.createTextColumn<CommonDbContact>({ advancedSort: true, id: 'name', name: t`Name` }),
      TableUtil.createTextColumn<CommonDbContact>({ id: 'email', name: t`Email` }),
      TableUtil.createTextColumn<CommonDbContact>({ id: 'phone', name: t`Phone` }),
    ];
  }, [t]);

  return (
    <CrudPage<FormFields, CommonDbContact>
      createItemDialogTitle={t`Create new contact`}
      createOne={createOne}
      crudCommandType={CommonDbCommandName.ContactCrudCommand}
      defaultSortByField={'name'}
      defaultSortDirection={'asc'}
      deleteOne={deleteOne}
      fetchAll={fetchAll}
      fetchAllSelect={fetchAllSelect}
      formFieldDefinitions={formFieldDefinitions}
      getName={getName}
      getOptimisticUpdateIntermediateItem={getOptimisticUpdateIntermediateItem}
      itemName={t`Site contact`}
      resourceQueryKeyBase={COMMON_QUERY_KEY.CONTACTS}
      schema={schema}
      tableColumns={tableColumns}
      testIdAttributes={TestIdUtil.createAttributes('OrganizationContactsAdminPage')}
      title={t`Site Contacts`}
      updateOne={updateOne}
    />
  );
};
