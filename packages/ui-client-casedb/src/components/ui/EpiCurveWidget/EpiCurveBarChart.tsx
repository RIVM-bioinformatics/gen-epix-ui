import type { EChartsReactProps } from 'echarts-for-react';
import EChartsReact from 'echarts-for-react';
import type {
  EChartsOption,
  EChartsType,
} from 'echarts';
import {
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import type {
  Dispatch,
  SetStateAction,
} from 'react';
import { useTheme } from '@mui/material';
import { useConfig } from '@gen-epix/ui-client-common/hooks/useConfig';

import { EpiCurveUtil } from '../../../utils/EpiCurveUtil';
import type { EpiCurveChartItem } from '../../../utils/EpiCurveUtil';
import type { CaseDbConfig } from '../../../models/config.models';
import type { Stratification } from '../../../models/stratification.models';
import { DashboardContext } from '../Dashboard/context/DashboardContext';
import { DASHBOARD_COMPONENT_NAME } from '../../../constants/dashboard.constants';

export interface EpiCurveBarChartProps {
  echarts: unknown;
  getXAxisLabel: (value: Date) => string;
  items: EpiCurveChartItem[];
  onCaseIdsChange?: (caseIds: string[]) => void;
  onChartReady?: (chart: EChartsType) => void;
  onPointMouseUp?: (payload: { caseIds: string[]; focussedDate: string; mouseEvent: MouseEvent }) => void;
  setChartRef: Dispatch<SetStateAction<EChartsReact>>;
  stratification?: Stratification;
  xAxisIntervals: Date[];
}

export const EpiCurveBarChart = ({
  echarts,
  getXAxisLabel,
  items,
  onCaseIdsChange,
  onChartReady,
  onPointMouseUp,
  setChartRef,
  stratification,
  xAxisIntervals,
}: EpiCurveBarChartProps) => {
  const config = useConfig<CaseDbConfig>();
  const theme = useTheme();
  const chartInstanceRef = useRef<EChartsType | null>(null);
  const dashboardContext = use(DashboardContext);

  // Calculate series data only when rendering
  const seriesData = useMemo(() => EpiCurveUtil.getBarChartSeriesData(items, xAxisIntervals, getXAxisLabel, stratification, theme), [items, xAxisIntervals, getXAxisLabel, stratification, theme]);

  const { caseIdsByPoint, caseIdTargets } = useMemo(() => EpiCurveUtil.getCaseIdLookup(seriesData.series), [seriesData.series]);

  useEffect(() => {
    const unsubscribe = dashboardContext.highlightSubject.subscribe((highlighting) => {
      if (highlighting.origin === DASHBOARD_COMPONENT_NAME.EPI_CURVE) {
        return;
      }

      EpiCurveUtil.applyCaseIdHighlight(chartInstanceRef.current, highlighting.caseIds, caseIdTargets);
    });

    return () => {
      unsubscribe();
    };
  }, [caseIdTargets, dashboardContext]);

  const onInternalChartReady = useCallback((chart: EChartsType) => {
    chartInstanceRef.current = chart;
    onChartReady?.(chart);
  }, [onChartReady]);

  const option = useMemo(() => ({
    ...EpiCurveUtil.getChartAxisOptions(xAxisIntervals, getXAxisLabel, seriesData.max, config.epiCurve.MAX_Y_AXIS_INTERVAL_COUNT),
    series: seriesData.series,
    tooltip: {
      formatter: (params) => {
        const typedParams = params as { name: string; seriesName: string; value: number[] };

        // For bar chart, show count
        if (stratification?.legendaItems?.length) {
          return `${typedParams.name} - ${typedParams.seriesName} (n=${typedParams.value[1]})`;
        }
        return `${typedParams.name} (n=${typedParams.value[1]})`;
      },
      show: true,
      trigger: 'item',
      triggerOn: 'mousemove',
    },
  } satisfies EChartsOption), [config.epiCurve.MAX_Y_AXIS_INTERVAL_COUNT, stratification, seriesData.series, seriesData.max, xAxisIntervals, getXAxisLabel]);

  const onEvents = useMemo<EChartsReactProps['onEvents']>(() => {
    const getCaseIdsFromEvent = (event: unknown): string[] => {
      const { dataIndex, seriesIndex } = event as { dataIndex: number; seriesIndex: number };
      return caseIdsByPoint[seriesIndex][dataIndex];
    };

    return {
      mouseout: () => {
        onCaseIdsChange?.([]);
      },
      mouseover: (event: unknown) => {
        onCaseIdsChange?.(getCaseIdsFromEvent(event));
      },
      mouseup: (event: unknown) => {
        const mouseEvent = (event as { event?: { event?: MouseEvent } })?.event?.event;
        onPointMouseUp?.({
          caseIds: getCaseIdsFromEvent(event),
          focussedDate: (event as { name?: string })?.name,
          mouseEvent,
        });
      },
    };
  }, [caseIdsByPoint, onCaseIdsChange, onPointMouseUp]);

  return (
    <EChartsReact
      echarts={echarts}
      notMerge
      onChartReady={onInternalChartReady}
      onEvents={onEvents}
      option={option}
      ref={setChartRef}
      style={{
        height: '100%',
        position: 'absolute',
        width: '100%',
      }}
    />
  );
};
