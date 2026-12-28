import { container } from 'tsyringe';
import {
  useCallback,
  useMemo,
} from 'react';
import { useTranslation } from 'react-i18next';
import {
  mixed,
  object,
  string,
} from 'yup';
import type {
  CaseDbApiPermission,
  CaseDbGeneticDistanceProtocol,
} from '@gen-epix/api-casedb';
import {
  CaseDbCaseApi,
  CaseDbCommandName,
  CaseDbSeqDistanceType,
} from '@gen-epix/api-casedb';
import type { OmitWithMetaData } from '@gen-epix/ui-client-common/models/data.models';
import type { TableColumn } from '@gen-epix/ui-client-common/models/table.models';
import { CrudPage } from '@gen-epix/ui-client-common/pages/CrudPage';
import { TableUtil } from '@gen-epix/ui-client-common/utils/TableUtil';
import { useArray } from '@gen-epix/ui-core/hooks/useArray';
import { TestIdUtil } from '@gen-epix/ui-core/utils/TestIdUtil';
import type { FormFieldDefinition } from '@gen-epix/ui-core-form/models/form.models';
import { FORM_FIELD_DEFINITION_TYPE } from '@gen-epix/ui-core-form/models/form.models';
import { SchemaUtil } from '@gen-epix/ui-core-form/utils/SchemaUtil';

import { CASEDB_QUERY_KEY } from '../../constants/query.constants';
import { useSeqDistanceTypeOptionsQuery } from '../../dataHooks/useSeqDistanceTypeQuery';


type FormFields = OmitWithMetaData<CaseDbGeneticDistanceProtocol>;

export const GeneticDistanceProtocolsAdminPage = () => {
  const { t } = useTranslation();
  const seqDistanceTypeOptionsQuery = useSeqDistanceTypeOptionsQuery();
  const loadables = useArray([seqDistanceTypeOptionsQuery]);
  const defaultNewItem = useMemo<Partial<FormFields>>(() => ({ seqdb_is_integer_distance: false }), []);

  const fetchAll = useCallback(async (signal: AbortSignal) => {
    const response = await container.resolve(CaseDbCaseApi).geneticDistanceProtocolsGetAll(null, null, { signal });
    return response.data.filter(item => !!item.id);
  }, []);

  const deleteOne = useCallback(async (item: CaseDbGeneticDistanceProtocol) => {
    return await container.resolve(CaseDbCaseApi).geneticDistanceProtocolsDeleteOne(item.id);
  }, []);

  const updateOne = useCallback(async (variables: FormFields, item: CaseDbGeneticDistanceProtocol) => {
    return (await container.resolve(CaseDbCaseApi).geneticDistanceProtocolsPutOne(item.id, { ...variables, id: item.id })).data;
  }, []);

  const createOne = useCallback(async (variables: FormFields) => {
    const { data } = await container.resolve(CaseDbCaseApi).geneticDistanceProtocolsPostOne(variables);
    if (!data.id) {
      throw new Error('The created genetic distance protocol has no ID.');
    }
    return data;
  }, []);

  const getName = useCallback((item: CaseDbGeneticDistanceProtocol) => {
    return item.name;
  }, []);

  const schema = useMemo(() => {
    return object<FormFields>().shape({
      description: SchemaUtil.description.nullable().notRequired(),
      min_scale_unit: SchemaUtil.number.required(),
      name: SchemaUtil.name.max(255),
      seqdb_is_integer_distance: SchemaUtil.boolean.required(),
      seqdb_max_stored_distance: SchemaUtil.number.notRequired().transform((value: number, orig: number | string) => orig === '' ? undefined : value),
      seqdb_seq_distance_protocol_id: string().uuid4().required(),
      seqdb_seq_distance_type: mixed<CaseDbSeqDistanceType>().oneOf(Object.values(CaseDbSeqDistanceType)).required(),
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
        definition: FORM_FIELD_DEFINITION_TYPE.TEXTFIELD,
        label: t`SeqDB sequence distance protocol ID`,
        name: 'seqdb_seq_distance_protocol_id',
      } as const satisfies FormFieldDefinition<FormFields>,
      {
        definition: FORM_FIELD_DEFINITION_TYPE.AUTOCOMPLETE,
        label: t`Sequence distance type`,
        name: 'seqdb_seq_distance_type',
        options: seqDistanceTypeOptionsQuery.options,
      } as const satisfies FormFieldDefinition<FormFields>,
      {
        definition: FORM_FIELD_DEFINITION_TYPE.TEXTFIELD,
        label: t`Maximum stored distance`,
        name: 'seqdb_max_stored_distance',
        type: 'number',
      } as const satisfies FormFieldDefinition<FormFields>,
      {
        definition: FORM_FIELD_DEFINITION_TYPE.BOOLEAN,
        label: t`Integer distance`,
        name: 'seqdb_is_integer_distance',
      } as const satisfies FormFieldDefinition<FormFields>,
      {
        definition: FORM_FIELD_DEFINITION_TYPE.TEXTFIELD,
        label: t`Minimum scale unit`,
        name: 'min_scale_unit',
        type: 'number',
      } as const satisfies FormFieldDefinition<FormFields>,
    ] as const;
  }, [seqDistanceTypeOptionsQuery.options, t]);

  const tableColumns = useMemo((): TableColumn<CaseDbGeneticDistanceProtocol>[] => {
    return [
      TableUtil.createTextColumn<CaseDbGeneticDistanceProtocol>({ id: 'name', name: t`Name` }),
      TableUtil.createOptionsColumn<CaseDbGeneticDistanceProtocol>({ id: 'seqdb_seq_distance_type', name: t`Sequence distance type`, options: seqDistanceTypeOptionsQuery.options }),
      TableUtil.createTextColumn<CaseDbGeneticDistanceProtocol>({ id: 'seqdb_seq_distance_protocol_id', name: t`SeqDB sequence distance protocol ID` }),
      TableUtil.createNumberColumn<CaseDbGeneticDistanceProtocol>({ id: 'seqdb_max_stored_distance', name: t`Maximum stored distance` }),
      TableUtil.createBooleanColumn<CaseDbGeneticDistanceProtocol>({ id: 'seqdb_is_integer_distance', name: t`Integer distance` }),
      TableUtil.createNumberColumn<CaseDbGeneticDistanceProtocol>({ id: 'min_scale_unit', name: t`Minimum scale unit` }),
    ];
  }, [seqDistanceTypeOptionsQuery.options, t]);

  return (
    <CrudPage<FormFields, CaseDbGeneticDistanceProtocol, CaseDbGeneticDistanceProtocol, CASEDB_QUERY_KEY, CaseDbApiPermission>
      createItemDialogTitle={t`Create new genetic distance protocol`}
      createOne={createOne}
      crudCommandType={CaseDbCommandName.GeneticDistanceProtocolCrudCommand}
      defaultNewItem={defaultNewItem}
      defaultSortByField={'name'}
      defaultSortDirection={'asc'}
      deleteOne={deleteOne}
      fetchAll={fetchAll}
      formFieldDefinitions={formFieldDefinitions}
      getName={getName}
      itemName={t`Genetic distance protocol`}
      loadables={loadables}
      resourceQueryKeyBase={CASEDB_QUERY_KEY.GENETIC_DISTANCE_PROTOCOLS}
      schema={schema}
      tableColumns={tableColumns}
      testIdAttributes={TestIdUtil.createAttributes('GeneticDistanceProtocolsAdminPage')}
      title={t`Genetic distance protocols`}
      updateOne={updateOne}
    />
  );
};
