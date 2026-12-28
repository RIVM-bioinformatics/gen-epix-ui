import type {
  ReactElement,
  ReactNode,
  SyntheticEvent,
} from 'react';
import {
  useCallback,
  useRef,
} from 'react';
import {
  Box,
  FormControl,
  FormControlLabel,
  FormHelperText,
  Switch as MuiSwitch,
} from '@mui/material';
import type {
  ControllerRenderProps,
  FieldValues,
  Path,
  PathValue,
  UseControllerReturn,
} from 'react-hook-form';
import {
  Controller,
  useFormContext,
} from 'react-hook-form';
import classnames from 'classnames';
import { TestIdUtil } from '@gen-epix/ui-core/utils/TestIdUtil';

import { FormUtil } from '../../../utils/FormUtil';
import { FormFieldHelperText } from '../../helpers/FormFieldHelperText';
import { FormFieldLoadingIndicator } from '../../helpers/FormFieldLoadingIndicator';

export type SwitchProps<TFieldValues extends FieldValues, TName extends Path<TFieldValues>> = {
  readonly disabled?: boolean;
  readonly icon?: ReactNode;
  readonly infoMessage?: string;
  readonly label: string;
  readonly loading?: boolean;
  readonly name: TName;
  readonly onChange?: (value: boolean) => void;
  readonly required?: boolean;
  readonly warningMessage?: string;
};

export const Switch = <TFieldValues extends FieldValues, TName extends Path<TFieldValues> = Path<TFieldValues>>({
  disabled = false,
  icon,
  infoMessage,
  label,
  loading = false,
  name,
  onChange: onChangeProp,
  required,
  warningMessage,
}: SwitchProps<TFieldValues, TName>): ReactElement => {
  const { control, formState: { errors } } = useFormContext<TFieldValues>();
  const errorMessage = FormUtil.getFieldErrorMessage(errors, name);
  const inputRef = useRef<HTMLInputElement>(null);

  const hasError = !!errorMessage;
  const hasWarning = !!warningMessage && !hasError;

  const onMuiSwitchChange = useCallback((onChange: ControllerRenderProps<TFieldValues, TName>['onChange']) =>
    (_event: SyntheticEvent, checked: boolean) => {
      if (onChangeProp) {
        onChangeProp(checked);
      }
      onChange(checked);
    }
  , [onChangeProp]);

  const renderController = useCallback(({ field: { onBlur, onChange, ref, value } }: UseControllerReturn<TFieldValues, TName>) => {
    ref({
      focus: () => {
        inputRef?.current?.focus();
      },
    });
    return (
      <FormControl
        {...TestIdUtil.createAttributes('Switch', { label, name })}
        fullWidth
      >
        <FormControlLabel
          control={(
            <MuiSwitch
              checked={!!value}
              color={'primary'}
              size={'small'}
              slotProps={{
                input: {
                  ref: inputRef,
                },
              }}
            />
          )}
          disabled={disabled || loading}
          label={icon ? (
            <Box
              component={'span'}
              sx={{ alignItems: 'center', display: 'flex', gap: 0.5 }}
            >
              {icon}
              {label}
            </Box>
          ) : label}
          onBlur={onBlur}
          onChange={onMuiSwitchChange(onChange)}
          required={required}
        />
        <FormHelperText
          className={classnames({ 'Mui-warning': hasWarning })}
          sx={{ ml: 0 }}
        >
          <FormFieldHelperText
            errorMessage={errorMessage}
            infoMessage={infoMessage}
            noIndent
            warningMessage={warningMessage}
          />
        </FormHelperText>
        { !!loading && <FormFieldLoadingIndicator />}
      </FormControl>

    );
  }, [disabled, infoMessage, errorMessage, hasWarning, icon, label, loading, name, onMuiSwitchChange, required, warningMessage]);

  return (

    <Controller
      control={control}
      defaultValue={null as PathValue<TFieldValues, TName>}
      name={name}
      render={renderController}
    />

  );
};
