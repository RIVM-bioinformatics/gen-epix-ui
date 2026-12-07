import type {
  ReactElement,
  SubmitEventHandler,
} from 'react';
import {
  Fragment,
  useCallback,
  useMemo,
} from 'react';
import { useTranslation } from 'react-i18next';
import type {
  FieldValues,
  Path,
  UseFormReturn,
} from 'react-hook-form';
import { FormProvider } from 'react-hook-form';
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Typography,
} from '@mui/material';
import type { ObjectSchema } from 'yup';

import type {
  FormFieldDefinition,
  FormGroupDefinition,
} from '../../../models/form.models';
import { FORM_FIELD_DEFINITION_TYPE } from '../../../models/form.models';
import { FormUtil } from '../../../utils/FormUtil';
import { RichTextEditor } from '../../fields/RichTextEditor';
import { TransferList } from '../../fields/TransferList';
import type { AutocompleteProps } from '../../fields/Autocomplete';
import { Autocomplete } from '../../fields/Autocomplete';
import type { SelectProps } from '../../fields/Select';
import { Select } from '../../fields/Select';
import { TextField } from '../../fields/TextField';
import { NumberField } from '../../fields/NumberField';
import { DatePicker } from '../../fields/DatePicker';
import { FileUpload } from '../../fields/FileUpload/FileUpload';
import { RadioGroup } from '../../fields/RadioGroup';
import { Switch } from '../../fields/Switch';
import { useIsFormFieldRequiredFromSchema } from '../../../hooks/useIsFormFieldRequiredFromSchema';

const sortByOrder = <T extends { readonly order?: number }>(definitions: readonly T[]) => [...definitions].sort((first, second) => (first.order ?? Infinity) - (second.order ?? Infinity));

export type GenericFormProps<TFormFields extends FieldValues> = {
  readonly defaultFormValues?: Partial<TFormFields>;
  readonly disableAll?: boolean;
  readonly formFieldDefinitions: FormFieldDefinition<TFormFields>[];
  readonly formGroupDefinitions?: FormGroupDefinition[];
  readonly formId?: string;
  readonly formMethods: UseFormReturn<TFormFields>;
  readonly onSubmit?: SubmitEventHandler<HTMLFormElement>;
  readonly renderField?: (definition: FormFieldDefinition<TFormFields>, element: ReactElement) => ReactElement;
  readonly renderGroup?: (definition: FormGroupDefinition, children: ReactElement) => ReactElement;
  readonly schema?: ObjectSchema<TFormFields, TFormFields>;
  readonly wrapForm?: (children: ReactElement) => ReactElement;
};

export const GenericForm = <TFormFields extends FieldValues>({
  disableAll,
  formFieldDefinitions,
  formGroupDefinitions,
  formId,
  formMethods,
  onSubmit,
  renderField,
  renderGroup,
  schema,
  wrapForm,
}: GenericFormProps<TFormFields>) => {
  const { t } = useTranslation();

  const booleanOptions = useMemo(() => FormUtil.createBooleanOptions(t), [t]);

  const isFormFieldRequired = useIsFormFieldRequiredFromSchema(schema, formMethods.getValues);

  const renderFormFieldDefinition = useCallback((formFieldDefinition: FormFieldDefinition<TFormFields>) => {
    switch (formFieldDefinition.definition) {
      case FORM_FIELD_DEFINITION_TYPE.AUTOCOMPLETE:
        return (
          <Autocomplete
            {...formFieldDefinition as AutocompleteProps<TFormFields, Path<TFormFields>, false>}
            disabled={formFieldDefinition.disabled || disableAll}
            required={isFormFieldRequired(formFieldDefinition.name)}
          />
        );
      case FORM_FIELD_DEFINITION_TYPE.BOOLEAN:
        return (
          <Select
            {...formFieldDefinition}
            disabled={formFieldDefinition.disabled || disableAll}
            options={booleanOptions}
            required={isFormFieldRequired(formFieldDefinition.name)}
          />
        );
      case FORM_FIELD_DEFINITION_TYPE.BOOLEAN_SWITCH:
        return (
          <Switch
            {...formFieldDefinition}
            disabled={formFieldDefinition.disabled || disableAll}
            required={isFormFieldRequired(formFieldDefinition.name)}
          />
        );
      case FORM_FIELD_DEFINITION_TYPE.DATE:
        return (
          <DatePicker
            {...formFieldDefinition}
            disabled={formFieldDefinition.disabled || disableAll}
            required={isFormFieldRequired(formFieldDefinition.name)}
          />
        );
      case FORM_FIELD_DEFINITION_TYPE.FILE:
        return (
          <FileUpload
            {...formFieldDefinition}
            disabled={formFieldDefinition.disabled || disableAll}
            required={isFormFieldRequired(formFieldDefinition.name)}
          />
        );
      case FORM_FIELD_DEFINITION_TYPE.HIDDEN:
        return null;
      case FORM_FIELD_DEFINITION_TYPE.NUMBER:
        return (
          <NumberField
            {...formFieldDefinition}
            disabled={formFieldDefinition.disabled || disableAll}
            required={isFormFieldRequired(formFieldDefinition.name)}
          />
        );
      case FORM_FIELD_DEFINITION_TYPE.RADIO_GROUP:
        return (
          <RadioGroup
            {...formFieldDefinition}
            disabled={formFieldDefinition.disabled || disableAll}
            required={isFormFieldRequired(formFieldDefinition.name)}
          />
        );
      case FORM_FIELD_DEFINITION_TYPE.RICH_TEXT:
        return (
          <RichTextEditor
            {...formFieldDefinition}
            disabled={formFieldDefinition.disabled || disableAll}
            required={isFormFieldRequired(formFieldDefinition.name)}
          />
        );
      case FORM_FIELD_DEFINITION_TYPE.SELECT:
        return (
          <Select
            {...formFieldDefinition as SelectProps<TFormFields, Path<TFormFields>, false>}
            disabled={formFieldDefinition.disabled || disableAll}
            required={isFormFieldRequired(formFieldDefinition.name)}
          />
        );
      case FORM_FIELD_DEFINITION_TYPE.SWITCH:
        return (
          <Switch
            {...formFieldDefinition}
            disabled={formFieldDefinition.disabled || disableAll}
            required={isFormFieldRequired(formFieldDefinition.name)}
          />
        );
      case FORM_FIELD_DEFINITION_TYPE.TEXTFIELD:
        return (
          <TextField
            {...formFieldDefinition}
            disabled={formFieldDefinition.disabled || disableAll}
            required={isFormFieldRequired(formFieldDefinition.name)}
          />
        );
      case FORM_FIELD_DEFINITION_TYPE.TRANSFER_LIST:
        return (
          <TransferList
            {...formFieldDefinition}
            disabled={formFieldDefinition.disabled || disableAll}
            required={isFormFieldRequired(formFieldDefinition.name)}
          />
        );
      default:
        throw new Error('Unsupported form field definition');
    }
  }, [booleanOptions, disableAll, isFormFieldRequired]);


  const renderSingleField = useCallback((formFieldDefinition: FormFieldDefinition<TFormFields>) => {
    if (renderField) {
      return (
        <Fragment key={formFieldDefinition.name}>
          {formFieldDefinition.contentBefore}
          {renderField(formFieldDefinition, renderFormFieldDefinition(formFieldDefinition))}
          {formFieldDefinition.contentAfter}
        </Fragment>
      );
    }
    return (
      <Box
        key={formFieldDefinition.name}
        sx={{
          marginY: 1,
        }}
      >
        {formFieldDefinition.contentBefore}
        {renderFormFieldDefinition(formFieldDefinition)}
        {formFieldDefinition.contentAfter}
      </Box>
    );
  }, [renderField, renderFormFieldDefinition]);

  const formFieldsContent = useMemo(() => {
    const orderedFormFieldDefinitions = sortByOrder(formFieldDefinitions);
    const orderedFormGroupDefinitions = sortByOrder(formGroupDefinitions ?? []);

    if (!orderedFormGroupDefinitions.length) {
      return (
        <>
          {orderedFormFieldDefinitions.map(formFieldDefinition => renderSingleField(formFieldDefinition))}
        </>
      );
    }

    const groupFieldsMap = new Map<string, FormFieldDefinition<TFormFields>[]>();
    for (const group of orderedFormGroupDefinitions) {
      groupFieldsMap.set(group.groupKey, []);
    }

    const ungroupedFields: FormFieldDefinition<TFormFields>[] = [];
    for (const field of orderedFormFieldDefinitions) {
      if (field.groupKey && groupFieldsMap.has(field.groupKey)) {
        groupFieldsMap.get(field.groupKey)?.push(field);
      } else {
        ungroupedFields.push(field);
      }
    }

    return (
      <>
        {orderedFormGroupDefinitions.map(group => {
          const groupFields = groupFieldsMap.get(group.groupKey);
          if (!groupFields.length) {
            return null;
          }
          const groupContent = (
            <>
              {groupFields.map(formFieldDefinition => renderSingleField(formFieldDefinition))}
            </>
          );
          if (renderGroup) {
            return (
              <Fragment key={group.groupKey}>
                {renderGroup(group, groupContent)}
              </Fragment>
            );
          }
          return (
            <Box
              key={group.groupKey}
              sx={{ marginY: 2 }}
            >
              {group.contentBefore}
              <Typography variant={'subtitle1'}>
                {group.label}
              </Typography>
              {group.description && (
                <Typography
                  color={'text.secondary'}
                  variant={'body2'}
                >
                  {group.description}
                </Typography>
              )}
              {group.messages?.map((msg) => (
                <Alert
                  key={msg.message}
                  severity={msg.severity}
                  sx={{ '& .MuiAlert-message': { width: '100%' } }}
                >
                  <AlertTitle>
                    {msg.message}
                  </AlertTitle>
                  {msg.buttonLabel && msg.onButtonClick && (
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <Button
                        color={'inherit'}
                        onClick={msg.onButtonClick}
                        size={'small'}
                        variant={'text'}
                      >
                        {msg.buttonLabel}
                      </Button>
                    </Box>
                  )}
                </Alert>
              ))}
              {groupContent}
              {group.contentAfter}
            </Box>
          );
        })}
        {ungroupedFields.map(formFieldDefinition => renderSingleField(formFieldDefinition))}
      </>
    );
  }, [formFieldDefinitions, formGroupDefinitions, renderGroup, renderSingleField]);

  return (
    <FormProvider {...formMethods}>
      <Box
        autoComplete={'off'}
        component={'form'}
        id={formId}
        onSubmit={onSubmit}
      >
        {wrapForm ? wrapForm(formFieldsContent) : formFieldsContent}
      </Box>
    </FormProvider>
  );
};
