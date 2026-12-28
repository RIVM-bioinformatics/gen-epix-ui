import type {
  ChangeEvent,
  ReactElement,
} from 'react';
import {
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Box,
  Button,
  Checkbox,
  FormControl,
  FormHelperText,
  FormLabel,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  TextField,
  useTheme,
} from '@mui/material';
import {
  Controller,
  useFormContext,
} from 'react-hook-form';
import type {
  FieldValues,
  Path,
  PathValue,
  UseControllerReturn,
} from 'react-hook-form';
import intersection from 'lodash/intersection';
import { useTranslation } from 'react-i18next';
import { Virtuoso } from 'react-virtuoso';
import { useDebouncedCallback } from 'use-debounce';
import { TestIdUtil } from '@gen-epix/ui-core/utils/TestIdUtil';

import type { TransferListOption } from '../../../models/form.models';
import { FormUtil } from '../../../utils/FormUtil';
import { FormFieldHelperText } from '../../helpers/FormFieldHelperText';
import { FormFieldLoadingIndicator } from '../../helpers/FormFieldLoadingIndicator';

export type TransferListProps<TFieldValues extends FieldValues, TName extends Path<TFieldValues> = Path<TFieldValues>> = {
  readonly disabled?: boolean;
  readonly height?: number;
  readonly infoMessage?: string;
  readonly label: string;
  readonly loading?: boolean;
  readonly name: TName;
  readonly onChange?: ((value: string) => void) | ((value: string[]) => void);
  readonly options: TransferListOption[];
  readonly required?: boolean;
  readonly warningMessage?: string;
};

export const TransferList = <TFieldValues extends FieldValues, TName extends Path<TFieldValues> = Path<TFieldValues>>({
  disabled,
  height = 500,
  infoMessage,
  label,
  loading,
  name,
  onChange: onChangeProp,
  options,
  required,
  warningMessage,
}: TransferListProps<TFieldValues, TName>): ReactElement => {
  const { t } = useTranslation();

  const theme = useTheme();
  const { control, formState: { errors }, resetField } = useFormContext<TFieldValues>();
  const errorMessage = FormUtil.getFieldErrorMessage(errors, name);
  const id = useId();
  const [checked, setChecked] = useState<string[]>([]);
  const [filterValue, setFilterValue] = useState<string>();

  const inputRef = useRef<HTMLInputElement>(null);
  const hasError = !!errorMessage;

  const onFilterValueChangeDebounced = useDebouncedCallback((event: ChangeEvent<HTMLInputElement>) => {
    setFilterValue(event.target.value);
  }, 200, { trailing: true });

  const internalOnChange = useCallback((value: string[], onChange: (value: string[]) => void) => {
    if (required && value.length === 0) {
      return;
    }
    if (onChangeProp) {
      (onChangeProp as (value: string[]) => void)(value);
    }
    onChange(value);
  }, [onChangeProp, required]);

  const mappedOptions = useMemo(() => {
    return new Map(options.map(option => [option.value, option] as const));
  }, [options]);

  const checkedSet = useMemo(() => new Set(checked), [checked]);
  const isDisabled = disabled || loading;

  const handleToggle = useCallback((item: string) => () => {
    setChecked(currentChecked => {
      const currentIndex = currentChecked.indexOf(item);
      const newChecked = [...currentChecked];
      if (currentIndex === -1) {
        newChecked.push(item);
      } else {
        newChecked.splice(currentIndex, 1);
      }
      return newChecked;
    });
  }, []);

  const renderListItem = useCallback((_index: number, option: TransferListOption) => {
    const labelId = `transfer-list-item-${option.value}-label`;
    return (
      <ListItemButton
        disabled={isDisabled}
        key={option.value}
        onClick={handleToggle(option.value)}
        role={'listitem'}
        sx={{
          margin: 0,
          padding: `0 0 0 ${theme.spacing(1)}`,
        }}
      >
        <ListItemIcon
          sx={{
            margin: 0,
            minWidth: theme.spacing(4),
            padding: 0,
          }}
        >
          <Checkbox
            checked={checkedSet.has(option.value)}
            disabled={isDisabled}
            slotProps={{
              input: {
                'aria-labelledby': labelId,
              },
            }}
            sx={{
              margin: 0,
              padding: 0,
            }}
            tabIndex={-1}
          />
        </ListItemIcon>
        <ListItemText
          id={labelId}
          secondary={option.label}
        />
      </ListItemButton>
    );
  }, [checkedSet, handleToggle, isDisabled, theme]);

  const renderController = useCallback(({ field: { onBlur, onChange, ref, value } }: UseControllerReturn<TFieldValues, TName>) => {
    ref({
      focus: () => {
        inputRef?.current?.focus();
      },
    });
    const valueItems: string[] = Array.isArray(value) ? value : [];
    const optionItems = Array.from(mappedOptions.values());
    const optionValues = optionItems.map(option => option.value);
    const valueItemsSet = new Set(valueItems);
    const leftOptionItems = optionItems.filter(option => !valueItemsSet.has(option.value));
    const rightOptionItems = optionItems.filter(option => valueItemsSet.has(option.value));
    const left: string[] = leftOptionItems.map(option => option.value);
    const right: string[] = rightOptionItems.map(option => option.value);
    const leftChecked: string[] = intersection(checked, left);
    const rightChecked: string[] = intersection(checked, right);
    const normalizedFilterValue = filterValue?.toLowerCase();

    const onMoveAllRightButtonClick = () => {
      setChecked([]);
      internalOnChange(optionValues, onChange);
    };
    const onMoveAllLeftButtonClick = () => {
      setChecked([]);
      internalOnChange([], onChange);
    };
    const onMoveRightButtonClick = () => {
      setChecked([]);
      internalOnChange([...valueItems, ...leftChecked], onChange);
    };
    const onMoveLeftButtonClick = () => {
      setChecked([]);
      const rightCheckedSet = new Set(rightChecked);
      internalOnChange(valueItems.filter(x => !rightCheckedSet.has(x)), onChange);
    };

    const onResetButtonClick = () => {
      setChecked([]);
      resetField(name);
    };

    const customList = (items: readonly TransferListOption[]) => (
      <Paper
        elevation={1}
        square
        sx={{
          height,
          overflow: 'hidden',
          width: '100%',
        }}
      >
        <List
          component={'div'}
          dense
          role={'list'}
          sx={{
            height: '100%',
            padding: 0,
          }}
        >
          <Virtuoso
            data={items.filter((option) => {
              if (!normalizedFilterValue) {
                return true;
              }
              return option.label?.toLowerCase().includes(normalizedFilterValue) ?? false;
            })}
            itemContent={renderListItem}
            style={{ height: '100%' }}
          />
        </List>
      </Paper>
    );

    return (
      <Box
        onBlur={onBlur}
        sx={{
          display: 'grid',
          gridTemplateRows: 'auto max-content',
          marginTop: theme.spacing(0.5),
          width: '100%',
        }}
      >
        <Box>
          <TextField
            disabled={isDisabled}
            fullWidth
            inputRef={inputRef}
            label={t`Filter`}
            onChange={onFilterValueChangeDebounced}
            size={'small'}
            variant={'outlined'}
          />
        </Box>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: '4fr 1fr 4fr',
            width: '100%',
          }}
        >
          <Box>
            {customList(leftOptionItems)}
          </Box>
          <Box sx={{ height }}>
            <Box
              sx={{
                alignItems: 'center',
                display: 'flex',
                flexDirection: 'column',
                height,
              }}
            >

              <Button
                aria-label={t`move selected right`}
                disabled={isDisabled || leftChecked.length === 0}
                // eslint-disable-next-line @eslint-react/kit/jsx-no-bind
                onClick={onMoveRightButtonClick}
                size={'small'}
                sx={{ my: 0.5 }}
                variant={'outlined'}
              >
                {'>'}
              </Button>
              <Button
                aria-label={t`move selected left`}
                disabled={isDisabled || rightChecked.length === 0}
                // eslint-disable-next-line @eslint-react/kit/jsx-no-bind
                onClick={onMoveLeftButtonClick}
                size={'small'}
                sx={{ my: 0.5 }}
                variant={'outlined'}
              >
                {'<'}
              </Button>
              <Button
                aria-label={t`move all right`}
                disabled={isDisabled || left.length === 0}
                // eslint-disable-next-line @eslint-react/kit/jsx-no-bind
                onClick={onMoveAllRightButtonClick}
                size={'small'}
                sx={{ mt: 2, my: 0.5 }}
                variant={'outlined'}
              >
                {'≫'}
              </Button>
              <Button
                aria-label={t`move all left`}
                disabled={isDisabled || right.length === 0}
                // eslint-disable-next-line @eslint-react/kit/jsx-no-bind
                onClick={onMoveAllLeftButtonClick}
                size={'small'}
                sx={{ my: 0.5 }}
                variant={'outlined'}
              >
                {'≪'}
              </Button>
              <Button
                aria-label={t`Reset selection`}
                disabled={isDisabled || options.length === 0}
                // eslint-disable-next-line @eslint-react/kit/jsx-no-bind
                onClick={onResetButtonClick}
                size={'small'}
                sx={{ mt: 4 }}
                variant={'outlined'}
              >
                {t`Reset`}
              </Button>
              <Button
                aria-label={t`clear`}
                disabled={isDisabled}
                // eslint-disable-next-line @eslint-react/kit/jsx-no-bind
                onClick={onMoveAllLeftButtonClick}
                size={'small'}
                sx={{ mt: 0.5 }}
                variant={'outlined'}
              >
                {t`Clear`}
              </Button>
            </Box>
          </Box>
          <Box>
            {customList(rightOptionItems)}
          </Box>
        </Box>
      </Box>
    );
  }, [mappedOptions, checked, isDisabled, theme, t, onFilterValueChangeDebounced, height, options.length, internalOnChange, resetField, name, filterValue, renderListItem]);

  return (
    <FormControl
      error={hasError}
      {...TestIdUtil.createAttributes('TransferList', { label, name })}
      fullWidth
      sx={{
        margin: `${theme.spacing(2)} 0`,
      }}
    >
      <FormLabel
        component={'legend'}
        disabled={disabled || loading}
        id={id}
        required={required}
      >
        {label}
      </FormLabel>
      <Controller
        control={control}
        defaultValue={null as PathValue<TFieldValues, TName>}
        name={name}
        render={renderController}
      />
      { !!loading && <FormFieldLoadingIndicator />}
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
