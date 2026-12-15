import { container } from 'tsyringe';
import {
  use,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useState,
} from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import {
  mixed,
  object,
  string,
} from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import type { Resolver } from 'react-hook-form';
import {
  useForm,
  useWatch,
} from 'react-hook-form';
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Divider,
  Typography,
} from '@mui/material';
import { useStore } from 'zustand';
import { produce } from 'immer';
import {
  format,
  parseISO,
} from 'date-fns';
import type {
  CaseDbCase,
  CaseDbCol,
  CaseDbCompleteCaseType,
} from '@gen-epix/api-casedb';
import { CaseDbCaseApi } from '@gen-epix/api-casedb';
import type { DialogAction } from '@gen-epix/ui-core-components/components/Dialog';
import type {
  WithDialogRefMethods,
  WithDialogRenderProps,
} from '@gen-epix/ui-core-components/hoc/withDialog';
import { QueryClientService } from '@gen-epix/ui-client-common/classes/services/QueryClientService';
import { ResponseHandler } from '@gen-epix/ui-client-common/components/ui/ResponseHandler';
import { useQueryMemo } from '@gen-epix/ui-client-common/hooks/useQueryMemo';
import { useConfig } from '@gen-epix/ui-client-common/hooks/useConfig';
import { withDialog } from '@gen-epix/ui-core-components/hoc/withDialog';
import { TestIdUtil } from '@gen-epix/ui-core/utils/TestIdUtil';
import { GenericForm } from '@gen-epix/ui-core-form/components/helpers/GenericForm';
import type {
  AutoCompleteOption,
  FormFieldDefinition,
} from '@gen-epix/ui-core-form/models/form.models';
import { FORM_FIELD_DEFINITION_TYPE } from '@gen-epix/ui-core-form/models/form.models';
import { SchemaUtil } from '@gen-epix/ui-core-form/utils/SchemaUtil';
import { DATE_FORMAT } from '@gen-epix/ui-core/constants/date.constants';

import { CASEDB_QUERY_KEY } from '../../../constants/query.constants';
import type { CaseDbConfig } from '../../../models/config.models';
import { DashboardStoreContext } from '../../../stores/dashboardStore';
import { TreeWidgetUtil } from '../../../utils/TreeWidgetUtil';
import type {
  CaseDbSimilarCaseWithIsOwnCase,
  FindSimilarCasesChartDataPoint,
  FindSimilarCasesOrganizationFilter,
} from '../../../models/case-db.models';
import type { TreeWidgetDataPersistable } from '../../../models/dashboard.models';
import { DASHBOARD_COMPONENT_NAME } from '../../../constants/dashboard.constants';
import { EventBusService } from '../../../classes/services/EventBusService';

import { FindSimilarCasesDialogDateRangeChart } from './FindSimilarCasesDialogDateRangeChart';

export interface FindSimilarCasesDialogOpenProps {
  allRows: CaseDbCase[];
  completeCaseType: CaseDbCompleteCaseType;
  selectedRows: CaseDbCase[];
}

export interface FindSimilarCasesDialogProps extends WithDialogRenderProps<FindSimilarCasesDialogOpenProps> {
  //
}

export type FindSimilarCasesDialogRefMethods = WithDialogRefMethods<FindSimilarCasesDialogProps, FindSimilarCasesDialogOpenProps>;

type FormFields = {
  dateRange: [string, string] | null;
  maxDistance: number;
  organizationFilter: FindSimilarCasesOrganizationFilter;
  treeColId: string;
};

export const FindSimilarCasesDialog = withDialog<FindSimilarCasesDialogProps, FindSimilarCasesDialogOpenProps>((
  {
    onActionsChange,
    onClose,
    onTitleChange,
    openProps,
  }: FindSimilarCasesDialogProps,
): ReactElement => {
  const { t } = useTranslation();
  const config = useConfig<CaseDbConfig>();
  const searchFormId = useId();
  const dashboardStore = use(DashboardStoreContext);
  const treeConfiguration = dashboardStore.getState().getWidgetDataPersistable<TreeWidgetDataPersistable>(DASHBOARD_COMPONENT_NAME.TREE).treeConfiguration;
  const setFindSimilarCasesResults = useStore(dashboardStore, (state) => state.setFindSimilarCasesResults);
  const setSorting = useStore(dashboardStore, (state) => state.setSorting);
  const findSimilarCasesResults = useStore(dashboardStore, (state) => state.findSimilarCasesResults);
  const treeConfigurations = useMemo(() => TreeWidgetUtil.getTreeConfigurations(openProps.completeCaseType), [openProps.completeCaseType]);
  const [formData, setFormData] = useState<FormFields>(null);

  const schema = useMemo(() => object<FormFields>().shape({
    dateRange: mixed<[string, string] | null>().nullable().default(null),
    maxDistance: SchemaUtil.number.required().positive().when('treeColId', ([treeColId], s) => {
      const currentTreeConfiguration = treeConfigurations.find(x => x.col.id === treeColId);
      if (!currentTreeConfiguration) {
        return s;
      }
      const sWithIntegerCheck = s.integer(t`Max distance must be an integer`);
      return sWithIntegerCheck.max(currentTreeConfiguration.geneticDistanceProtocol.seqdb_max_stored_distance || config.epi.SEQDB_MAX_STORED_DISTANCE_FALLBACK);
    }),
    organizationFilter: string<FindSimilarCasesOrganizationFilter>().required().oneOf(['all', 'own', 'otherOrganization']),
    treeColId: string().required(),
  }), [config.epi.SEQDB_MAX_STORED_DISTANCE_FALLBACK, t, treeConfigurations]);

  const treeOptions = useMemo<AutoCompleteOption<string>[]>(() => {
    const cols = new Set<CaseDbCol>();
    treeConfigurations.forEach(x => {
      cols.add(x.col);
    });
    return Array.from(cols).map(x => {
      return {
        label: x.label,
        value: x.id,
      } satisfies AutoCompleteOption<string>;
    });

  }, [treeConfigurations]);

  const formMethods = useForm<FormFields>({
    defaultValues: {
      dateRange: null,
      maxDistance: 0,
      organizationFilter: 'all',
      treeColId: treeConfiguration ? treeConfiguration.col.id : null,
    },
    resolver: yupResolver(schema, undefined, { raw: true }) as Resolver<FormFields>,
  });
  const { control, handleSubmit } = formMethods;

  const formValues = useWatch({ control });

  const searchFormFieldDefinitions = useMemo(() => {
    const currentTreeConfiguration = treeConfigurations.find(x => x.col.id === formValues.treeColId);
    return [
      {
        definition: FORM_FIELD_DEFINITION_TYPE.SELECT,
        label: t`Tree`,
        name: 'treeColId',
        options: treeOptions,
      } as const satisfies FormFieldDefinition<FormFields>,
      {
        definition: FORM_FIELD_DEFINITION_TYPE.NUMBER,
        label: t`Max distance`,
        max: currentTreeConfiguration?.geneticDistanceProtocol?.seqdb_max_stored_distance || config.epi.SEQDB_MAX_STORED_DISTANCE_FALLBACK,
        min: 0,
        name: 'maxDistance',
        showSlider: true,
        step: 1,
      } as const satisfies FormFieldDefinition<FormFields>,
    ];
  }, [config.epi.SEQDB_MAX_STORED_DISTANCE_FALLBACK, formValues.treeColId, t, treeConfigurations, treeOptions]);

  useEffect(() => {
    onTitleChange(t`Find similar cases`);
  }, [t, onTitleChange]);

  const onFormSubmit = useCallback((data: FormFields) => {
    formMethods.setValue('dateRange', null);
    setFormData({ ...data, dateRange: null });
  }, [formMethods]);

  const onOrganizationFilterChange = useCallback((organizationFilter: FindSimilarCasesOrganizationFilter) => {
    formMethods.setValue('organizationFilter', organizationFilter);
  }, [formMethods]);

  const query = useQueryMemo({
    enabled: !!formData,
    queryFn: async ({ signal }) => {
      const retrieveSimilarCasesResponse = await container.resolve(CaseDbCaseApi).retrieveSimilarCases({
        case_ids: openProps.selectedRows.map(x => x.id),
        case_type_id: openProps.completeCaseType.id,
        genetic_distance_col_id: formData?.treeColId,
        max_distance: formData?.maxDistance,
      }, { signal });
      const retrieveIsOwnCasesResponse = await container.resolve(CaseDbCaseApi).retrieveIsOwnCases({
        case_ids: retrieveSimilarCasesResponse.data.cases.map(x => x.id),
        case_type_id: openProps.completeCaseType.id,
      }, { signal });

      return retrieveSimilarCasesResponse.data.cases.map(caseDbCase => {
        return {
          ...caseDbCase,
          is_own_case: retrieveIsOwnCasesResponse.data[caseDbCase.id] || false,
        } satisfies CaseDbSimilarCaseWithIsOwnCase;
      });
    },
    queryKey: [container.resolve(QueryClientService).getGenericKey(CASEDB_QUERY_KEY.SIMILAR_CASES), JSON.stringify({ formData, rowIds: openProps.selectedRows.map(row => row.id) })],
  });

  const organizationFilteredCases = useMemo<CaseDbSimilarCaseWithIsOwnCase[]>(() => {
    if (!query.data) {
      return [];
    }
    return query.data.filter(c => {
      if (formValues.organizationFilter === 'own') {
        return c.is_own_case;
      }
      if (formValues.organizationFilter === 'otherOrganization') {
        return !c.is_own_case;
      }
      return true;
    });
  }, [query.data, formValues.organizationFilter]);

  const chartData = useMemo<FindSimilarCasesChartDataPoint[]>(() => {
    const counts = new Map<string, FindSimilarCasesChartDataPoint>();
    for (const { is_own_case, timed_at } of query.data ?? []) {
      if (timed_at) {
        const currentCount = counts.get(timed_at) ?? {
          count: 0,
          date: timed_at,
          otherOrganizationCaseCount: 0,
          ownCaseCount: 0,
        };
        currentCount.count += 1;
        if (is_own_case) {
          currentCount.ownCaseCount += 1;
        } else {
          currentCount.otherOrganizationCaseCount += 1;
        }
        counts.set(timed_at, currentCount);
      }
    }
    return Array.from(counts.values())
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [query.data]);

  const filteredCases = useMemo<CaseDbSimilarCaseWithIsOwnCase[]>(() => {
    const dateRange = formValues.dateRange;
    if (!dateRange) {
      return organizationFilteredCases;
    }
    const [startDate, endDate] = dateRange;
    return organizationFilteredCases.filter(c => {
      if (!c.timed_at) {
        return false;
      }
      const caseDateOnly = format(parseISO(c.timed_at), DATE_FORMAT.DATE);
      return caseDateOnly >= startDate && caseDateOnly <= endDate;
    });
  }, [formValues.dateRange, organizationFilteredCases]);

  const similarCaseIdsNotInLineListWithDateFilter = useMemo<string[]>(() => {
    const allRowIds = new Set(openProps.allRows.map(x => x.id));
    return filteredCases.reduce<string[]>((acc, caseIdAndDate) => {
      const caseId = caseIdAndDate.id;
      if (!allRowIds.has(caseId)) {
        acc.push(caseId);
      }
      return acc;
    }, []);
  }, [filteredCases, openProps.allRows]);

  const similarCaseIdsAlreadyInLineListWithDateFilter = useMemo<string[]>(() => {
    const allRowIds = new Set(openProps.allRows.map(x => x.id));
    return filteredCases.reduce<string[]>((acc, caseIdAndDate) => {
      const caseId = caseIdAndDate.id;
      if (allRowIds.has(caseId)) {
        acc.push(caseId);
      }
      return acc;
    }, []);
  }, [filteredCases, openProps.allRows]);

  const onAddToLineListButtonClick = useCallback(async () => {

    await setFindSimilarCasesResults(produce(findSimilarCasesResults, draft => {
      draft.push({
        colId: formData?.treeColId,
        distance: formData?.maxDistance,
        key: findSimilarCasesResults.length.toString(),
        originalCaseIds: openProps.allRows.map(x => x.id),
        similarCaseIds: similarCaseIdsNotInLineListWithDateFilter,
      });
      return draft;
    }));
    await setSorting(null, null);
    container.resolve(EventBusService).emit('onLinkLineListAndTree');

    onClose();
  }, [setFindSimilarCasesResults, findSimilarCasesResults, setSorting, onClose, formData?.treeColId, formData?.maxDistance, openProps.allRows, similarCaseIdsNotInLineListWithDateFilter]);

  useEffect(() => {
    const actions: DialogAction[] = [];
    actions.push(
      {
        ...TestIdUtil.createAttributes('FindSimilarCasesDialog-closeButton'),
        color: 'primary',
        label: t`Close`,
        onClick: onClose,
        variant: 'outlined',
      },
      {
        ...TestIdUtil.createAttributes('FindSimilarCasesDialog-addSimilarCasesButton'),
        color: 'secondary',
        disabled: similarCaseIdsNotInLineListWithDateFilter.length === 0,
        label: t('Add {{count}} similar cases to line list', { count: similarCaseIdsNotInLineListWithDateFilter.length }),
        onClick: onAddToLineListButtonClick,
        variant: 'contained',
      },
    );
    onActionsChange(actions);
  }, [onActionsChange, onAddToLineListButtonClick, onClose, similarCaseIdsNotInLineListWithDateFilter.length, t]);

  return (
    <Box>
      <Box
        sx={{
          marginBottom: 2,
        }}
      >
        <Typography>
          {t('Select a tree and maximum distance to find similar cases for the {{count}} selected cases.', { count: openProps.selectedRows.length })}
        </Typography>
      </Box>
      <Box>
        <GenericForm<FormFields>
          formFieldDefinitions={searchFormFieldDefinitions}
          formId={searchFormId}
          formMethods={formMethods}
          onSubmit={handleSubmit(onFormSubmit)}
          schema={schema}
        />
      </Box>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'flex-end',
          marginTop: 2,
        }}
      >
        <Button
          color={'secondary'}
          form={searchFormId}
          type={'submit'}
          variant={'contained'}
        >
          {formData ? t`Search again` : t`Search`}
        </Button>
      </Box>
      <Divider sx={{ marginY: 2 }} />
      <ResponseHandler
        inlineSpinner
        loadables={query}
      >
        {query.data && (
          <>
            <Box
              sx={{
                marginY: 2,
              }}
            >
              <Alert
                severity={query.data.length > 0 ? 'success' : 'warning'}
              >
                <AlertTitle>
                  {t('Found {{count}} similar cases with a distance of {{distance}}.', { count: query.data.length, distance: formData?.maxDistance })}
                </AlertTitle>
              </Alert>
            </Box>
            {chartData.length > 0 && (
              <Box
                sx={{
                  marginY: 2,
                }}
              >
                <FindSimilarCasesDialogDateRangeChart<FormFields>
                  control={control}
                  data={chartData}
                  name={'dateRange'}
                  onOrganizationFilterChange={onOrganizationFilterChange}
                  organizationFilter={formValues.organizationFilter}
                />
              </Box>
            )}
            <Box
              sx={{
                marginY: 2,
              }}
            >
              <Alert
                severity={'info'}
              >
                <AlertTitle>
                  {t('{{count}} similar cases can be added to the line list.', { count: similarCaseIdsNotInLineListWithDateFilter.length })}
                </AlertTitle>
              </Alert>
            </Box>
            {similarCaseIdsAlreadyInLineListWithDateFilter.length > 0 && (
              <Alert
                severity={'warning'}
              >
                <AlertTitle>
                  {t('{{count}} similar cases found that are already in the line list.', { count: similarCaseIdsAlreadyInLineListWithDateFilter.length })}
                </AlertTitle>
              </Alert>
            )}
          </>
        )}
      </ResponseHandler>
    </Box>
  );
}, {
  defaultTitle: '',
  fullWidth: true,
  maxWidth: 'md',
  testId: 'FindSimilarCasesDialog',
});
