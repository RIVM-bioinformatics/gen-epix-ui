import type { ReactElement } from 'react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Box,
  FormControl,
  FormHelperText,
  IconButton,
  InputAdornment,
  TextField as MuiTextField,
  Slider,
} from '@mui/material';
import ClearIcon from '@mui/icons-material/Clear';
import type {
  FieldValues,
  Path,
} from 'react-hook-form';
import { useFormContext } from 'react-hook-form';
import classnames from 'classnames';
import { useTranslation } from 'react-i18next';
import { TestIdUtil } from '@gen-epix/ui-core/utils/TestIdUtil';
import { NumberUtil } from '@gen-epix/ui-core/utils/NumberUtil';

import { FormUtil } from '../../../utils/FormUtil';
import { FormFieldHelperText } from '../../helpers/FormFieldHelperText';
import { FormFieldLoadingIndicator } from '../../helpers/FormFieldLoadingIndicator';

export type NumberFieldProps<TFieldValues extends FieldValues, TName extends Path<TFieldValues> = Path<TFieldValues>> = {
  readonly autocomplete?: string;
  readonly disabled?: boolean;
  readonly infoMessage?: string;
  readonly label: string;
  readonly loading?: boolean;
  readonly max?: number;
  readonly min?: number;
  readonly name: TName;
  readonly onChange?: (value: null | number) => void;
  readonly onSliderChange?: (value: number) => void;
  readonly placeholder?: string;
  readonly required?: boolean;
  readonly showSlider?: boolean;
  readonly step?: number;
  readonly warningMessage?: string;
};

const MAX_NUMBER_OF_SLIDER_STEPS = 250;

export const NumberField = <TFieldValues extends FieldValues, TName extends Path<TFieldValues> = Path<TFieldValues>>({
  autocomplete,
  disabled = false,
  label,
  loading = false,
  max,
  min,
  name,
  onChange: onChangeProp,
  onSliderChange: onSliderChangeProp,
  placeholder,
  required = false,
  showSlider = false,
  step,
  warningMessage,
}: NumberFieldProps<TFieldValues, TName>): ReactElement => {
  const { t } = useTranslation();
  const { formState: { errors }, getValues, register, subscribe } = useFormContext<TFieldValues>();
  const errorMessage = FormUtil.getFieldErrorMessage(errors, name);
  const hasError = !!errorMessage;
  const hasWarning = !!warningMessage && !hasError;
  const inputRef = useRef<HTMLInputElement>(null);
  const initialValue = getValues(name) ?? null;
  const [internalValue, setInternalValue] = useState<null | number>(initialValue);
  const [externalValue, setExternalValue] = useState<null | number>(initialValue);
  const formControlRef = useRef<HTMLDivElement>(null);
  const [hasInputValue, setHasInputValue] = useState(initialValue !== null);

  const updateInputValue = useCallback((value: null | number) => {
    const inputValue = (value ?? '').toString().replace('.', ',');
    if (inputRef.current) {
      inputRef.current.value = inputValue;
    }
    setHasInputValue(!!inputValue);
  }, []);

  useEffect(() => {
    const unsubscribe = subscribe({
      callback: ({ name: changedName, values }) => {
        if (changedName && changedName !== name) {
          return;
        }
        setInternalValue(values[name]);
        setExternalValue(values[name]);
        updateInputValue(values[name]);
      },
      formState: {
        values: true,
      },
    });
    return () => {
      unsubscribe();
    };
  }, [name, subscribe, updateInputValue]);

  const registration = useMemo(() => register(name), [name, register]);

  const shouldShowSlider = useMemo(() => {
    if (!showSlider) {
      return false;
    }
    if (min === undefined || max === undefined || step === undefined || !Number.isFinite(min) || !Number.isFinite(max) || !Number.isFinite(step) || min >= max) {
      return false;
    }
    if ((max - min) / step > MAX_NUMBER_OF_SLIDER_STEPS) {
      return false;
    }
    return true;
  }, [showSlider, min, max, step]);

  const emitValue = useCallback(async (parsedValue: null | number) => {
    let newValue: null | number;

    if (parsedValue !== null && Number.isNaN(parsedValue)) {
      newValue = null;
    } else {
      newValue = parsedValue;
    }

    updateInputValue(newValue);

    if (newValue !== externalValue) {
      await registration.onChange({
        target: {
          name,
          value: newValue,
        },
      });
      if (onChangeProp) {
        onChangeProp(newValue);
      }
    }
  }, [externalValue, name, onChangeProp, registration, updateInputValue]);

  const onResetButtonClick = useCallback(async () => {
    await emitValue(null);
  }, [emitValue]);


  const onMuiTextFieldBlur = useCallback(async () => {
    const input = inputRef.current;
    if (!input) {
      return;
    }
    const parsedValue = NumberUtil.parse(input.value);

    await emitValue(parsedValue);
    await registration.onBlur({
      target: {
        name,
        value: parsedValue,
      },
      type: 'blur',
    });
  }, [emitValue, name, registration]);

  const onMuiSliderBlur = useCallback(async () => {
    const input = inputRef.current;
    if (!input) {
      return;
    }
    const parsedValue = NumberUtil.parse(input.value);

    await emitValue(parsedValue);
    await registration.onBlur({
      target: {
        name,
        value: parsedValue,
      },
      type: 'blur',
    });
  }, [emitValue, name, registration]);

  const onMuiRangeSliderChange = useCallback((_event: unknown, sliderValue: number | number[]) => {
    const [value] = [sliderValue].flat();
    updateInputValue(value);
    setInternalValue(value);
    onSliderChangeProp?.(value);
  }, [onSliderChangeProp, updateInputValue]);

  let sliderValue: null | number = NumberUtil.parse(internalValue);
  if (sliderValue === null || Number.isNaN(sliderValue)) {
    sliderValue = null;
  } else if (min !== undefined && sliderValue < min) {
    sliderValue = min;
  } else if (max !== undefined && sliderValue > max) {
    sliderValue = max;
  }

  const textField = useMemo(() => (
    <MuiTextField
      defaultValue={(internalValue ?? '').toString().replace('.', ',')}
      disabled={disabled || loading}
      error={hasError}
      inputRef={inputRef}
      label={label}
      name={name}
      onBlur={onMuiTextFieldBlur}
      placeholder={placeholder}
      slotProps={{
        formHelperText: {
          className: classnames({ 'Mui-warning': hasWarning }),
        },
        input: {
          className: classnames({ 'Mui-warning': hasWarning }),
          endAdornment: disabled || loading ? undefined : (
            <InputAdornment position={'end'}>
              <IconButton
                {...TestIdUtil.createAttributes('TextField-reset')}
                aria-label={t`Clear text field`}
                onClick={onResetButtonClick}
                sx={{
                  '& svg': {
                    fontSize: '16px',
                  },
                }}
                tabIndex={-1}
              >
                <ClearIcon />
              </IconButton>
            </InputAdornment>
          ),
          inputProps: {
            autoComplete: autocomplete ?? name,
          },
        },
        inputLabel: {
          className: classnames({ 'Mui-warning': hasWarning }),
          required: required && !disabled,
          shrink: hasInputValue,
        },
      }}
      variant={'outlined'}
    />
  ), [autocomplete, disabled, hasError, hasInputValue, hasWarning, internalValue, label, loading, name, onMuiTextFieldBlur, onResetButtonClick, placeholder, required, t]);

  return (
    <FormControl
      {...TestIdUtil.createAttributes('NumberField', { label, name })}
      fullWidth
      ref={formControlRef}
      sx={{
        '&:hover button, &:focus-within button': {
          display: 'initial',
        },
        button: {
          display: 'none',
        },
      }}
    >
      {!shouldShowSlider && textField}
      {shouldShowSlider && (
        <Box
          sx={{
            alignItems: 'center',
            display: 'grid',
            gap: 2,
            gridTemplateColumns: theme => `${theme.spacing(24)} auto`,
          }}
        >
          {textField}
          <Slider
            color={'primary'}
            disabled={disabled || loading}
            marks
            max={max}
            min={min}
            onBlur={onMuiSliderBlur}
            onChange={onMuiRangeSliderChange}
            slotProps={{
              input: {
                'aria-label': t`Value`,
              },
            }}
            step={step}
            value={sliderValue ?? min ?? 0}
            valueLabelDisplay={'auto'}
          />
        </Box>
      )}
      { !!loading && <FormFieldLoadingIndicator />}
      <FormHelperText>
        <FormFieldHelperText
          errorMessage={errorMessage}
          warningMessage={warningMessage}
        />
      </FormHelperText>
    </FormControl>
  );
};
