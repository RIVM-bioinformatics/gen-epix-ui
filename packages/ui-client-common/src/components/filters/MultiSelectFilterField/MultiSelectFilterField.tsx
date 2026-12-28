import { Box } from '@mui/material';
import { CheckboxGroup } from '@gen-epix/ui-core-form/components/fields/CheckboxGroup';
import { Autocomplete } from '@gen-epix/ui-core-form/components/fields/Autocomplete';
import type { AutoCompleteOption } from '@gen-epix/ui-core-form/models/form.models';

import type { MultiSelectFilter } from '../../../classes/filters/MultiSelectFilter';

export type MultiSelectFilterFieldProps = {
  readonly filter: MultiSelectFilter;
};

export const MultiSelectFilterField = ({ filter }: MultiSelectFilterFieldProps) => {
  const options = filter.options.filter((option): option is AutoCompleteOption => option.value !== undefined);

  return (
    <Box>
      {filter.options.length <= filter.maxNumOptionsExpanded && (
        <CheckboxGroup
          label={filter.label}
          name={filter.id}
          options={options}
        />
      )}
      {filter.options.length > filter.maxNumOptionsExpanded && (
        <Autocomplete
          label={filter.label}
          multiple
          name={filter.id}
          options={options}
        />
      )}
    </Box>
  );
};
