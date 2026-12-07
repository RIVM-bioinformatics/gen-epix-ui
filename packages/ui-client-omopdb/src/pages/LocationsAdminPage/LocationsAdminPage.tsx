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
import type {
  OmopDbApiPermission,
  OmopDbLocation,
} from '@gen-epix/api-omopdb';
import {
  OmopDbCommandName,
  OmopDbOmopApi,
} from '@gen-epix/api-omopdb';
import type { OmitWithMetaData } from '@gen-epix/ui-client-common/models/data.models';
import type { TableColumn } from '@gen-epix/ui-client-common/models/table.models';
import { CrudPage } from '@gen-epix/ui-client-common/pages/CrudPage';
import { TableUtil } from '@gen-epix/ui-client-common/utils/TableUtil';
import { useArray } from '@gen-epix/ui-core/hooks/useArray';
import { TestIdUtil } from '@gen-epix/ui-core/utils/TestIdUtil';
import type { FormFieldDefinition } from '@gen-epix/ui-core-form/models/form.models';
import { FORM_FIELD_DEFINITION_TYPE } from '@gen-epix/ui-core-form/models/form.models';
import { SchemaUtil } from '@gen-epix/ui-core-form/utils/SchemaUtil';

import { OMOPDB_QUERY_KEY } from '../../constants/query.constants';
import { getAdminPageItemName } from '../adminPageName';
import { OmopDbAdminUtil } from '../../utils/OmopDbAdminUtil';
import { useConceptOptionsQuery } from '../../dataHooks/useConceptQuery';

type FormFields = OmitWithMetaData<OmopDbLocation, 'location_id'>;
type Row = { id: string } & OmopDbLocation;
const toTableRow = (item: OmopDbLocation): Row => {
  return OmopDbAdminUtil.withId(item, 'location_id', 'Location');
};
export const LocationsAdminPage = () => {
  const { t } = useTranslation();
  const conceptOptionsQuery = useConceptOptionsQuery();
  const loadables = useArray([conceptOptionsQuery]);
  const fetchAll = useCallback(async (signal: AbortSignal) => {
    const response = await container.resolve(OmopDbOmopApi).locationsGetAll(null, null, { signal });
    return response.data.map(toTableRow);
  }, []);
  const deleteOne = useCallback(async (item: Row) => {
    return await container.resolve(OmopDbOmopApi).locationsDeleteOne(OmopDbAdminUtil.getPrimaryKey(item, 'location_id', 'Location'));
  }, []);
  const updateOne = useCallback(async (variables: FormFields, item: Row) => {
    const id = OmopDbAdminUtil.getPrimaryKey(item, 'location_id', 'Location');
    const response = await container.resolve(OmopDbOmopApi).locationsPutOne(id, { ...variables, location_id: id });
    return toTableRow(response.data);
  }, []);
  const createOne = useCallback(async (variables: FormFields) => {
    const response = await container.resolve(OmopDbOmopApi).locationsPostOne(variables);
    return toTableRow(response.data);
  }, []);
  const getName = useCallback((item: FormFields | Row) => getAdminPageItemName(item, [
    { allowNumber: true, field: 'location_source_value', kind: 'value', trim: true },
    { allowNumber: true, field: 'country_source_value', kind: 'value', trim: true },
    { field: 'country_concept_id', kind: 'option', options: conceptOptionsQuery.options },
    { allowNumber: true, field: 'address_1', kind: 'value', trim: true },
  ], () => t`New location`), [conceptOptionsQuery.options, t]);
  const schema = useMemo(() => {
    return object<FormFields>().shape({
      address_1: string().nullable().notRequired(),
      address_2: string().nullable().notRequired(),
      city: string().nullable().notRequired(),
      country_concept_id: string().nullable().notRequired(),
      country_source_value: string().nullable().notRequired(),
      county: string().nullable().notRequired(),
      latitude: SchemaUtil.number.notRequired().transform((value: number, orig: number | string) => orig === '' ? undefined : value),
      location_source_value: string().nullable().notRequired(),
      longitude: SchemaUtil.number.notRequired().transform((value: number, orig: number | string) => orig === '' ? undefined : value),
      state: string().nullable().notRequired(),
      zip: string().nullable().notRequired(),
    });
  }, []);
  const formFieldDefinitions = useMemo<FormFieldDefinition<FormFields>[]>(() => {
    return [
      { definition: FORM_FIELD_DEFINITION_TYPE.TEXTFIELD, label: t`Address 1`, name: 'address_1' } as const satisfies FormFieldDefinition<FormFields>,
      { definition: FORM_FIELD_DEFINITION_TYPE.TEXTFIELD, label: t`Address 2`, name: 'address_2' } as const satisfies FormFieldDefinition<FormFields>,
      { definition: FORM_FIELD_DEFINITION_TYPE.TEXTFIELD, label: t`City`, name: 'city' } as const satisfies FormFieldDefinition<FormFields>,
      { definition: FORM_FIELD_DEFINITION_TYPE.TEXTFIELD, label: t`State`, name: 'state' } as const satisfies FormFieldDefinition<FormFields>,
      { definition: FORM_FIELD_DEFINITION_TYPE.TEXTFIELD, label: t`Zip`, name: 'zip' } as const satisfies FormFieldDefinition<FormFields>,
      { definition: FORM_FIELD_DEFINITION_TYPE.TEXTFIELD, label: t`County`, name: 'county' } as const satisfies FormFieldDefinition<FormFields>,
      { definition: FORM_FIELD_DEFINITION_TYPE.TEXTFIELD, label: t`Location Source Value`, name: 'location_source_value' } as const satisfies FormFieldDefinition<FormFields>,
      { definition: FORM_FIELD_DEFINITION_TYPE.AUTOCOMPLETE, label: t`Country Concept ID`, loading: conceptOptionsQuery.isLoading, name: 'country_concept_id', options: conceptOptionsQuery.options } as const satisfies FormFieldDefinition<FormFields>,
      { definition: FORM_FIELD_DEFINITION_TYPE.TEXTFIELD, label: t`Country Source Value`, name: 'country_source_value' } as const satisfies FormFieldDefinition<FormFields>,
      { definition: FORM_FIELD_DEFINITION_TYPE.TEXTFIELD, label: t`Latitude`, name: 'latitude', type: 'number' } as const satisfies FormFieldDefinition<FormFields>,
      { definition: FORM_FIELD_DEFINITION_TYPE.TEXTFIELD, label: t`Longitude`, name: 'longitude', type: 'number' } as const satisfies FormFieldDefinition<FormFields>,
    ] as const;
  }, [conceptOptionsQuery.isLoading, conceptOptionsQuery.options, t]);
  const tableColumns = useMemo((): TableColumn<Row>[] => {
    return [
      TableUtil.createTextColumn<Row>({ id: 'address_1', name: t`Address 1` }),
      TableUtil.createTextColumn<Row>({ id: 'address_2', name: t`Address 2` }),
      TableUtil.createTextColumn<Row>({ id: 'city', name: t`City` }),
      TableUtil.createTextColumn<Row>({ id: 'state', name: t`State` }),
      TableUtil.createTextColumn<Row>({ id: 'zip', name: t`Zip` }),
      TableUtil.createTextColumn<Row>({ id: 'county', name: t`County` }),
      TableUtil.createTextColumn<Row>({ advancedSort: true, id: 'location_source_value', name: t`Location Source Value` }),
      TableUtil.createOptionsColumn<Row>({ id: 'country_concept_id', name: t`Country Concept ID`, options: conceptOptionsQuery.options }),
      TableUtil.createTextColumn<Row>({ id: 'country_source_value', name: t`Country Source Value` }),
      TableUtil.createNumberColumn<Row>({ id: 'latitude', name: t`Latitude` }),
      TableUtil.createNumberColumn<Row>({ id: 'longitude', name: t`Longitude` }),
    ];
  }, [conceptOptionsQuery.options, t]);
  return (
    <CrudPage<FormFields, Row, Row, OMOPDB_QUERY_KEY, OmopDbApiPermission>
      createItemDialogTitle={t`Create new location`}
      createOne={createOne}
      crudCommandType={OmopDbCommandName.LocationCrudCommand}
      defaultSortByField={'location_source_value'}
      defaultSortDirection={'asc'}
      deleteOne={deleteOne}
      fetchAll={fetchAll}
      formFieldDefinitions={formFieldDefinitions}
      getName={getName}
      itemName={t`Location`}
      loadables={loadables}
      resourceQueryKeyBase={OMOPDB_QUERY_KEY.LOCATIONS}
      schema={schema}
      tableColumns={tableColumns}
      testIdAttributes={TestIdUtil.createAttributes('LocationsAdminPage')}
      title={t`Locations`}
      updateOne={updateOne}
    />
  );
};
