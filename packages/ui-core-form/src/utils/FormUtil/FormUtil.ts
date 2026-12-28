import type {
  DeepRequired,
  FieldErrorsImpl,
  FieldValues,
} from 'react-hook-form';
import {
  format,
  isValid,
  parseISO,
} from 'date-fns';
import type { TFunction } from 'i18next';
import type { ObjectSchema } from 'yup';
import {
  array,
  number,
  object,
  string,
} from 'yup';
import { ObjectUtil } from '@gen-epix/ui-core/utils/ObjectUtil';
import { DATE_FORMAT } from '@gen-epix/ui-core/constants/date.constants';

import type { FormFieldDefinition } from '../../models/form.models';
import { FORM_FIELD_DEFINITION_TYPE } from '../../models/form.models';
import { SchemaUtil } from '../SchemaUtil';

const getValidDate = (value: unknown): Date | null => {
  if (typeof value !== 'string') {
    return null;
  }

  const dateValue = parseISO(value);
  return isValid(dateValue) ? dateValue : null;
};

const createNullableStringSchema = () => string().nullable().transform((_val: unknown, orig: string) => orig || null);

export class FormUtil {
  public static areFormValuesValid<TFormFields extends FieldValues>(formFieldDefinitions: FormFieldDefinition<TFormFields>[], values: unknown): boolean {
    if (typeof values !== 'object' || values === null) {
      return false;
    }
    const record = values as Record<string, unknown>;
    return formFieldDefinitions.every((fieldDef) => {
      const value = record[fieldDef.name];
      switch (fieldDef.definition) {
        case FORM_FIELD_DEFINITION_TYPE.BOOLEAN:
        case FORM_FIELD_DEFINITION_TYPE.BOOLEAN_SWITCH:
        case FORM_FIELD_DEFINITION_TYPE.SWITCH:
          return typeof value === 'boolean';
        case FORM_FIELD_DEFINITION_TYPE.DATE:
        case FORM_FIELD_DEFINITION_TYPE.HIDDEN:
        case FORM_FIELD_DEFINITION_TYPE.RICH_TEXT:
        case FORM_FIELD_DEFINITION_TYPE.TEXTFIELD:
          return typeof value === 'string' || value === null;
        case FORM_FIELD_DEFINITION_TYPE.NUMBER:
          return typeof value === 'number' || value === null;
        default:
          return value !== undefined;
      }
    });
  }

  public static createBooleanOptions(t: TFunction<'translation', undefined>): { label: string; value: boolean }[] {
    return [
      { label: t`Yes`, value: true }, // t`Yes`
      { label: t`No`, value: false }, // t`No`
    ];
  }

  public static createFormValues<TFormFields extends FieldValues, TData = TFormFields>(formFieldDefinitions: FormFieldDefinition<TFormFields>[], item: TData): TFormFields {
    const itemValues: { [key: string]: unknown } = {};
    formFieldDefinitions.forEach(formFieldDefinition => {
      switch (formFieldDefinition.definition) {
        case FORM_FIELD_DEFINITION_TYPE.AUTOCOMPLETE:
        case FORM_FIELD_DEFINITION_TYPE.SELECT:
          if (formFieldDefinition.multiple) {
            itemValues[formFieldDefinition.name] = item?.[formFieldDefinition.name as unknown as keyof typeof item] ?? [] as TFormFields[keyof TFormFields];
          } else {
            itemValues[formFieldDefinition.name] = item?.[formFieldDefinition.name as unknown as keyof typeof item] ?? null;
          }
          break;
        case FORM_FIELD_DEFINITION_TYPE.BOOLEAN:
        case FORM_FIELD_DEFINITION_TYPE.BOOLEAN_SWITCH:
        case FORM_FIELD_DEFINITION_TYPE.RICH_TEXT:
        case FORM_FIELD_DEFINITION_TYPE.SWITCH:
        case FORM_FIELD_DEFINITION_TYPE.TEXTFIELD:
          itemValues[formFieldDefinition.name] = item?.[formFieldDefinition.name as unknown as keyof typeof item] ?? '';
          break;
        case FORM_FIELD_DEFINITION_TYPE.DATE:
          itemValues[formFieldDefinition.name] = getValidDate(item?.[formFieldDefinition.name as unknown as keyof typeof item]);
          break;
        case FORM_FIELD_DEFINITION_TYPE.NUMBER:
          itemValues[formFieldDefinition.name] = item?.[formFieldDefinition.name as unknown as keyof typeof item] ?? null;
          break;
        case FORM_FIELD_DEFINITION_TYPE.TRANSFER_LIST:
          itemValues[formFieldDefinition.name] = item?.[formFieldDefinition.name as unknown as keyof typeof item] ?? [] as TFormFields[keyof TFormFields];
          break;
        default:
          break;
      }
    });
    return itemValues as unknown as TFormFields;
  }

  public static createStringValuesFromFormValues<TFormFields extends FieldValues>(formFieldDefinitions: FormFieldDefinition<TFormFields>[], formValues: TFormFields): { [key: string]: null | string | undefined } {
    const content: { [key: string]: null | string | undefined } = {};
    formFieldDefinitions.forEach(formFieldDefinition => {
      const value = formValues[formFieldDefinition.name];
      switch (formFieldDefinition.definition) {
        case FORM_FIELD_DEFINITION_TYPE.AUTOCOMPLETE:
        case FORM_FIELD_DEFINITION_TYPE.BOOLEAN:
        case FORM_FIELD_DEFINITION_TYPE.NUMBER:
          content[formFieldDefinition.name] = value === null || value === undefined ? value : String(value);
          break;
        case FORM_FIELD_DEFINITION_TYPE.DATE: {
          const dateValue = getValidDate(value);
          content[formFieldDefinition.name] = dateValue ? format(dateValue, formFieldDefinition.dateFormat ?? DATE_FORMAT.DATE) : null;
          break;
        }
        case FORM_FIELD_DEFINITION_TYPE.RICH_TEXT:
        case FORM_FIELD_DEFINITION_TYPE.SELECT:
        case FORM_FIELD_DEFINITION_TYPE.TEXTFIELD:
        case FORM_FIELD_DEFINITION_TYPE.TRANSFER_LIST:
          content[formFieldDefinition.name] = value;
          break;
        default:
          break;
      }
    });
    return ObjectUtil.deepNullifyEmptyStrings(content);
  }

  public static createYupSchemaFromFormFieldDefinitions<TFormFields extends FieldValues>(formFieldDefinitions: FormFieldDefinition<TFormFields>[]): ObjectSchema<Record<string, unknown>> {
    return formFieldDefinitions.reduce((s, fieldDefinition) => {
      switch (fieldDefinition.definition) {
        case FORM_FIELD_DEFINITION_TYPE.AUTOCOMPLETE:
        case FORM_FIELD_DEFINITION_TYPE.SELECT:
          if (fieldDefinition.multiple) {
            return s.concat(object().shape({
              [fieldDefinition.name]: array().of(string().nullable()).nullable().transform((_val: unknown, orig: unknown[]) => orig?.length ? orig : null),
            }));
          }
          return s.concat(object().shape({
            [fieldDefinition.name]: createNullableStringSchema(),
          }));
        case FORM_FIELD_DEFINITION_TYPE.BOOLEAN:
          return s.concat(object().shape({
            [fieldDefinition.name]: SchemaUtil.boolean.nullable(),
          }));
        case FORM_FIELD_DEFINITION_TYPE.DATE:
          return s.concat(object().shape({
            [fieldDefinition.name]: string().nullable().transform((_val: unknown, orig: Date) => isValid(orig) ? orig.toISOString() : null),
          }));
        case FORM_FIELD_DEFINITION_TYPE.FILE:
          return s;
        case FORM_FIELD_DEFINITION_TYPE.HIDDEN:
        case FORM_FIELD_DEFINITION_TYPE.RADIO_GROUP:
        case FORM_FIELD_DEFINITION_TYPE.RICH_TEXT:
        case FORM_FIELD_DEFINITION_TYPE.TEXTFIELD:
          return s.concat(object().shape({
            [fieldDefinition.name]: createNullableStringSchema(),
          }));
        case FORM_FIELD_DEFINITION_TYPE.NUMBER:
          return s.concat(object().shape({
            [fieldDefinition.name]: number().nullable().transform((_val: unknown, orig: unknown) => orig ?? null),
          }));
        case FORM_FIELD_DEFINITION_TYPE.TRANSFER_LIST:
          return s.concat(object().shape({
            [fieldDefinition.name]: array().of(string().nullable()).nullable().transform((_val: unknown, orig: unknown[]) => orig?.length ? orig : null),
          }));
        default:
          return s;
      }
    }, object({}));
  }

  public static getFieldErrorMessage<TFormFields extends FieldValues>(fieldErrors: Partial<FieldErrorsImpl<DeepRequired<TFormFields>>> | undefined, fieldName: string): null | string {
    const fieldError = fieldErrors?.[fieldName];
    return fieldError?.message as string || null;
  }
}
