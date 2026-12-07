type AdminPageNameCandidate<TItem extends object> =
  | OptionNameCandidate<TItem>
  | ValueNameCandidate<TItem>;

interface AdminPageNameOption {
  readonly label?: string;
  readonly value?: string;
}

interface OptionNameCandidate<TItem extends object> {
  readonly field: keyof TItem;
  readonly kind: 'option';
  readonly options: readonly AdminPageNameOption[];
}

interface ValueNameCandidate<TItem extends object> {
  readonly allowNumber?: boolean;
  readonly field: keyof TItem;
  readonly kind: 'value';
  readonly trim?: boolean;
}

const getValueName = (value: unknown, trim: boolean, allowNumber: boolean): string | undefined => {
  if (typeof value === 'string') {
    if ((trim ? value.trim() : value).length > 0) {
      return value;
    }
  }
  if (allowNumber && typeof value === 'number') {
    return String(value);
  }
  return undefined;
};

const getOptionName = (value: unknown, options: readonly AdminPageNameOption[]) => {
  if (typeof value !== 'string' || value.length === 0) {
    return undefined;
  }

  const label = options.find(option => option.value === value)?.label;
  return {
    isLabel: Boolean(label),
    value: label || value,
  };
};

const getRowId = (item: object): string | undefined => {
  if (!('id' in item)) {
    return undefined;
  }

  const id = item.id;
  return typeof id === 'string' && id.length > 0 ? id : undefined;
};

export const getAdminPageItemName = <TItem extends object>(
  item: TItem,
  candidates: readonly AdminPageNameCandidate<TItem>[],
  newItemName: () => string,
): string => {
  let fallbackValue: string | undefined;

  for (const candidate of candidates) {
    const value = item[candidate.field];
    if (candidate.kind === 'value') {
      const valueName = getValueName(value, candidate.trim ?? false, candidate.allowNumber ?? false);
      if (valueName !== undefined) {
        return valueName;
      }
      continue;
    }

    const optionName = getOptionName(value, candidate.options);
    if (optionName?.isLabel) {
      return optionName.value;
    }
    if (optionName) {
      fallbackValue ??= optionName.value;
    }
  }

  return getRowId(item) ?? fallbackValue ?? newItemName();
};
