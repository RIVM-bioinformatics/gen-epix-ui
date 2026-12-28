import type {
  MouseEvent,
  ReactElement,
} from 'react';
import {
  useCallback,
  useRef,
} from 'react';
import {
  FormControl,
  FormHelperText,
  ToggleButtonGroup as MuiToggleButtonGroup,
  ToggleButton,
} from '@mui/material';
import {
  Controller,
  useFormContext,
} from 'react-hook-form';
import type {
  ControllerRenderProps,
  FieldValues,
  Path,
  PathValue,
  UseControllerReturn,
} from 'react-hook-form';
import { TestIdUtil } from '@gen-epix/ui-core/utils/TestIdUtil';

import type { ToggleButtonOption } from '../../../models/form.models';
import { FormUtil } from '../../../utils/FormUtil';
import { FormFieldHelperText } from '../../helpers/FormFieldHelperText';

export type ToggleButtonProps<TFieldValues extends FieldValues, TName extends Path<TFieldValues> = Path<TFieldValues>> = {
  readonly disabled?: boolean;
  readonly infoMessage?: string;
  readonly name: TName;
  readonly onChange?: ((value: boolean | null | number | string) => void) | ((value: string) => void);
  readonly options: ToggleButtonOption[];
  readonly required?: boolean;
  readonly row?: boolean;
  readonly warningMessage?: string;
};

export const ToggleButtonGroup = <TFieldValues extends FieldValues, TName extends Path<TFieldValues> = Path<TFieldValues>>({
  disabled,
  infoMessage,
  name,
  onChange: onChangeProp,
  options,
  required,
  row = true,
  warningMessage,
}: ToggleButtonProps<TFieldValues, TName>): ReactElement => {
  const { control, formState: { errors } } = useFormContext<TFieldValues>();
  const errorMessage = FormUtil.getFieldErrorMessage(errors, name);

  const inputRef = useRef<HTMLButtonElement>(null);
  const hasError = !!errorMessage;

  const onMuiToggleButtonChange = useCallback((onChange: ControllerRenderProps<TFieldValues, TName>['onChange']) =>
    (_event: MouseEvent<HTMLElement>, value: boolean | null | number | string) => {
      if (required && value === null) {
        return;
      }
      if (onChangeProp) {
        (onChangeProp as (value: boolean | null | number | string) => void)(value);
      }
      onChange(value);
    }
  , [onChangeProp, required]);

  const renderController = useCallback(({ field: { onBlur, onChange, ref, value } }: UseControllerReturn<TFieldValues, TName>) => {
    ref({
      focus: () => {
        inputRef?.current?.focus();
      },
    });
    return (
      <MuiToggleButtonGroup
        color={'primary'}
        exclusive
        onBlur={onBlur}
        onChange={onMuiToggleButtonChange(onChange)}
        orientation={row ? 'horizontal' : 'vertical'}
        value={value}
      >
        { options.map((option, index) => {
          return (
            <ToggleButton
              key={`${typeof option.value}:${option.value}`}
              {...TestIdUtil.createAttributes('ToggleButton-option', { code: option.value.toString(), description: option.label ?? '' })}
              disabled={disabled}
              ref={index === 0 ? inputRef : undefined}
              value={option.value}
            >
              {option.label}
            </ToggleButton>
          );
        })}
      </MuiToggleButtonGroup>
    );
  }, [onMuiToggleButtonChange, options, disabled, row]);

  return (
    <FormControl
      error={hasError}
      {...TestIdUtil.createAttributes('ToggleButtonGroup', { name })}
      fullWidth
    >
      <Controller
        control={control}
        defaultValue={null as PathValue<TFieldValues, TName>}
        name={name}
        render={renderController}
      />
      <FormHelperText sx={{ ml: 0 }}>
        <FormFieldHelperText
          errorMessage={errorMessage}
          infoMessage={infoMessage}
          noIndent
          warningMessage={warningMessage}
        />
      </FormHelperText>
    </FormControl>
  );
};
