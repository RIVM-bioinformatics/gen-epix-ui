import {
  use,
  useCallback,
  useEffect,
  useMemo,
} from 'react';
import type {
  ReactElement,
  SubmitEvent,
} from 'react';
import {
  dispose,
  getInstanceByDom,
  init,
  use as registerECharts,
} from 'echarts/core';
import {
  GridComponent,
  MarkLineComponent,
  TooltipComponent,
} from 'echarts/components';
import {
  BarChart,
  LineChart,
} from 'echarts/charts';
import { CanvasRenderer } from 'echarts/renderers';
import EChartsReact from 'echarts-for-react';
import { Decimal } from 'decimal.js';
import {
  useForm,
  useWatch,
} from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { object } from 'yup';
import { useTranslation } from 'react-i18next';
import type { DialogAction } from '@gen-epix/ui-core-components/components/Dialog';
import type {
  WithDialogRefMethods,
  WithDialogRenderProps,
} from '@gen-epix/ui-core-components/hoc/withDialog';
import { withDialog } from '@gen-epix/ui-core-components/hoc/withDialog';
import type { TreeCutoffPoint } from '@gen-epix/ui-phylogenetic-tree/classes/services/TreeService';
import { GenericForm } from '@gen-epix/ui-core-form/components/helpers/GenericForm';
import type { FormFieldDefinition } from '@gen-epix/ui-core-form/models/form.models';
import { FORM_FIELD_DEFINITION_TYPE } from '@gen-epix/ui-core-form/models/form.models';
import { SchemaUtil } from '@gen-epix/ui-core-form/utils/SchemaUtil';
import { NumberUtil } from '@gen-epix/ui-core/utils/NumberUtil';
import {
  Box,
  Button,
  Paper,
  Typography,
  useTheme,
} from '@mui/material';
import { useStore } from 'zustand';

import { DashboardStoreContext } from '../../../stores/dashboardStore';

registerECharts([BarChart, LineChart, GridComponent, MarkLineComponent, TooltipComponent, CanvasRenderer]);

const echartsCore = {
  dispose,
  getInstanceByDom,
  init,
};
const NO_CUTOFF_POINTS: TreeCutoffPoint[] = [];
const CUTOFF_SLIDER_STEPS = 100;

const getCutoffDistanceFromChartData = (data: unknown): number | undefined => {
  if (Array.isArray(data)) {
    return typeof data[0] === 'number' ? data[0] : undefined;
  }
  if (typeof data === 'object' && data !== null && 'xAxis' in data) {
    const { xAxis } = data as { xAxis?: unknown };
    return typeof xAxis === 'number' ? xAxis : undefined;
  }
  return undefined;
};

const getCutoffDistanceFromChartEvent = (event: unknown): number | undefined => {
  if (typeof event !== 'object' || event === null) {
    return undefined;
  }
  const chartEvent = event as { data?: unknown; value?: unknown };
  return getCutoffDistanceFromChartData(chartEvent.data) ?? getCutoffDistanceFromChartData(chartEvent.value);
};

const createCutoffDistanceOptions = (
  cutoffPoints: TreeCutoffPoint[],
  cutoffDistance: null | number,
  integerNodeHeights: boolean,
  maxDistance: number,
): number[] => {
  if (cutoffPoints.length === 0) {
    return [];
  }

  const cutoffDistances = new Set(cutoffPoints.map(point => point.cutoffDistance));
  if (cutoffDistance !== null && new Decimal(cutoffDistance).gte(0) && new Decimal(cutoffDistance).lte(maxDistance)) {
    cutoffDistances.add(cutoffDistance);
  }
  if (integerNodeHeights) {
    for (let integerDistance = 0; integerDistance <= maxDistance; integerDistance += 1) {
      cutoffDistances.add(integerDistance);
    }
  } else {
    const sortedNodeHeights = [...cutoffDistances].sort((firstDistance, secondDistance) =>
      new Decimal(firstDistance).comparedTo(secondDistance));
    sortedNodeHeights.forEach((upperDistance, index) => {
      const lowerDistance = sortedNodeHeights[index - 1];
      if (lowerDistance !== undefined) {
        const intermediateDistance = new Decimal(lowerDistance).plus(upperDistance).div(2).toNumber();
        if (intermediateDistance > lowerDistance && intermediateDistance < upperDistance) {
          cutoffDistances.add(intermediateDistance);
        }
      }
    });
  }

  return [...cutoffDistances].sort((firstDistance, secondDistance) => new Decimal(firstDistance).comparedTo(secondDistance));
};

const getClusterCountAtCutoffDistance = (cutoffPoints: TreeCutoffPoint[], cutoffDistance: number): number | undefined =>
  cutoffPoints.find(point => new Decimal(point.cutoffDistance).gte(cutoffDistance))?.clusterCount;

export interface TreeCutoffDialogOpenProps {
  cutoffPoints: TreeCutoffPoint[];
  initialCutoffDistance?: number;
  integerNodeHeights: boolean;
  /** The protocol's distance type controls the chart independently of the available cutoff heights. */
  isIntegerDistance?: boolean;
  maxDistance: number;
  maxStoredDistance?: null | number;
  onApply: (cutoffDistance: number) => void;
}

export interface TreeCutoffDialogProps extends WithDialogRenderProps<TreeCutoffDialogOpenProps> {
  //
}

export type TreeCutoffDialogRefMethods = WithDialogRefMethods<TreeCutoffDialogProps, TreeCutoffDialogOpenProps>;

type FormFields = {
  cutoffDistance?: null | number;
};

const getInitialCutoffDistance = (openProps?: TreeCutoffDialogOpenProps): null | number => {
  const firstCutoffPoint = openProps?.cutoffPoints[0];
  if (!firstCutoffPoint) {
    return null;
  }
  return openProps.initialCutoffDistance ?? firstCutoffPoint.cutoffDistance;
};

export const TreeCutoffDialog = withDialog<TreeCutoffDialogProps, TreeCutoffDialogOpenProps>(({
  onActionsChange,
  onClose,
  onTitleChange,
  openProps,
}: TreeCutoffDialogProps): ReactElement => {
  const { t } = useTranslation();
  const theme = useTheme();
  const initialCutoffDistance = getInitialCutoffDistance(openProps);
  const maxDistance = openProps?.maxDistance ?? 0;
  const schema = useMemo(() => object({
    cutoffDistance: SchemaUtil.number.min(0).max(maxDistance).required(),
  }), [maxDistance]);
  const formMethods = useForm<FormFields>({
    defaultValues: {
      cutoffDistance: initialCutoffDistance,
    },
    resolver: yupResolver(schema),
  });
  const { handleSubmit } = formMethods;
  const onClickApplyCutoff = useMemo(() => handleSubmit(({ cutoffDistance: submittedDistance }) => {
    openProps?.onApply(submittedDistance);
    onClose?.();
  }), [handleSubmit, onClose, openProps]);
  const onSubmit = useCallback(async (event: SubmitEvent<HTMLFormElement>) => {
    const formValue = new FormData(event.currentTarget).get('cutoffDistance');
    const parsedFormValue = typeof formValue === 'string' ? formValue : '';
    const parsedValue = NumberUtil.parse(parsedFormValue);
    formMethods.setValue('cutoffDistance', Number.isNaN(parsedValue) ? null : parsedValue);
    await onClickApplyCutoff(event);
  }, [formMethods, onClickApplyCutoff]);
  const dashboardStore = use(DashboardStoreContext);
  const stratify = useStore(dashboardStore, (state) => state.stratify);
  const watchedCutoffDistance = useWatch({ control: formMethods.control, name: 'cutoffDistance' });
  const cutoffDistance = typeof watchedCutoffDistance === 'number' && Number.isFinite(watchedCutoffDistance)
    ? watchedCutoffDistance
    : null;
  const cutoffPoints = openProps?.cutoffPoints ?? NO_CUTOFF_POINTS;
  const integerNodeHeights = openProps?.integerNodeHeights ?? true;
  const isIntegerDistance = openProps?.isIntegerDistance !== false;
  const seriesType = isIntegerDistance ? 'bar' : 'line';
  const maxStoredDistance = openProps?.maxStoredDistance ?? undefined;
  const formatCutoffDistance = useCallback((distance: number) => {
    if (maxStoredDistance !== undefined && new Decimal(distance).eq(maxStoredDistance)) {
      return t('≥ {{distance}}', { distance: maxStoredDistance });
    }
    return String(distance);
  }, [maxStoredDistance, t]);
  const onChartClick = useCallback((event: unknown) => {
    const selectedDistance = getCutoffDistanceFromChartEvent(event);
    if (selectedDistance !== undefined && Number.isFinite(selectedDistance) && new Decimal(selectedDistance).gte(0) && new Decimal(selectedDistance).lte(maxDistance)) {
      formMethods.setValue('cutoffDistance', selectedDistance);
    }
  }, [formMethods, maxDistance]);
  const onEvents = useMemo(() => ({
    click: onChartClick,
  }), [onChartClick]);
  const onSliderChange = useCallback((value: number) => {
    formMethods.setValue('cutoffDistance', value, {
      shouldDirty: true,
      shouldValidate: true,
    });
  }, [formMethods]);

  const formFieldDefinitions = useMemo<FormFieldDefinition<FormFields>[]>(() => {
    return [{
      definition: FORM_FIELD_DEFINITION_TYPE.NUMBER,
      disabled: cutoffPoints.length === 0,
      label: t`Cut-off distance`,
      max: maxDistance,
      min: 0,
      name: 'cutoffDistance',
      onSliderChange,
      showSlider: true,
      step: integerNodeHeights && Number.isInteger(initialCutoffDistance)
        ? 1
        : maxDistance / CUTOFF_SLIDER_STEPS,
    }];
  }, [cutoffPoints.length, initialCutoffDistance, integerNodeHeights, maxDistance, onSliderChange, t]);
  const clusterCount = cutoffDistance !== null && cutoffPoints.length > 0
    ? getClusterCountAtCutoffDistance(cutoffPoints, cutoffDistance)
    : undefined;

  const chartOption = useMemo(() => ({
    grid: {
      bottom: 60,
      left: 60,
      right: 30,
      top: 25,
    },
    series: [{
      color: theme.palette.primary.main,
      data: createCutoffDistanceOptions(cutoffPoints, initialCutoffDistance, integerNodeHeights, maxDistance)
        .map(distance => [distance, getClusterCountAtCutoffDistance(cutoffPoints, distance)]),
      markLine: {
        data: initialCutoffDistance === null ? [] : [{ xAxis: initialCutoffDistance }],
        label: {
          formatter: t('Selected distance: {{distance}}', { distance: initialCutoffDistance === null ? '' : formatCutoffDistance(initialCutoffDistance) }),
        },
        symbol: 'none',
      },
      name: t`Number of clusters`,
      type: seriesType,
    }],
    tooltip: {
      trigger: 'axis',
    },
    xAxis: {
      axisLabel: {
        formatter: formatCutoffDistance,
        hideOverlap: false,
      },
      interval: integerNodeHeights ? 1 : undefined,
      max: maxDistance,
      min: 0,
      minInterval: integerNodeHeights ? 1 : undefined,
      name: t`Cut-off distance`,
      nameGap: 30,
      nameLocation: 'middle',
      type: 'value',
    },
    yAxis: {
      min: 1,
      minInterval: 1,
      name: t`Number of clusters`,
      type: 'value',
    },
  }), [cutoffPoints, formatCutoffDistance, initialCutoffDistance, integerNodeHeights, maxDistance, seriesType, t, theme.palette.primary.main]);

  useEffect(() => {
    onTitleChange?.(t`Cut tree at a distance`);
  }, [onTitleChange, t]);

  useEffect(() => {
    const actions: DialogAction[] = [
      {
        color: 'secondary',
        label: t`Close`,
        onClick: onClose,
        variant: 'outlined',
      },
    ];
    if (openProps?.initialCutoffDistance) {
      actions.push({
        label: t`Clear`,
        onClick: () => {
          stratify(null);
          onClose?.();
        },
        variant: 'outlined',
      });
    }
    if (openProps && cutoffDistance !== null) {
      // NumberField commits on blur, so the changing label must not remount the Apply button.
      actions.push(
        <Button
          key={'apply-cutoff'}
          onClick={onClickApplyCutoff}
        >
          {t`Apply`}
        </Button>,
      );
    } else {
      actions.push({
        disabled: true,
        label: t`Apply`,
      });
    }
    onActionsChange?.(actions);
  }, [cutoffDistance, onActionsChange, onClickApplyCutoff, onClose, openProps, stratify, t]);

  return (
    <>
      <Box
        aria-label={t`Number of clusters by cut-off distance`}
        role={'img'}
      >
        <EChartsReact
          echarts={echartsCore}
          notMerge
          onEvents={onEvents}
          option={chartOption}
          style={{ height: 320 }}
        />
      </Box>
      <GenericForm<FormFields>
        formFieldDefinitions={formFieldDefinitions}
        formMethods={formMethods}
        onSubmit={onSubmit}
      />
      {clusterCount !== undefined && (
        <Paper
          elevation={2}
          sx={{
            alignItems: 'center',
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <Typography
            aria-live={'polite'}
            sx={{
              fontWeight: 'bold',
              padding: theme.spacing(2),
            }}
          >
            {t('{{clusterCount}} clusters', { clusterCount })}
          </Typography>
        </Paper>
      )}
      <Box sx={{ my: 2 }}>
        <Typography variant={'caption'}>
          {t`The cutoff distance is inclusive: a node at the selected height forms a cluster with its descendants.`}
        </Typography>
      </Box>
    </>
  );
}, {
  fullWidth: true,
  maxWidth: 'md',
  testId: 'TreeCutoffDialog',
});
