import type { Duration } from 'date-fns';
import {
  eachDayOfInterval,
  eachMonthOfInterval,
  eachQuarterOfInterval,
  eachWeekOfInterval,
  eachYearOfInterval,
  format,
  intervalToDuration,
  isAfter,
  isBefore,
  isEqual,
  isValid,
} from 'date-fns';
import type {
  CaseDbCase,
  CaseDbCol,
  CaseDbCompleteCaseType,
} from '@gen-epix/api-casedb';
import { CaseDbColType } from '@gen-epix/api-casedb';
import type {
  EChartsOption,
  EChartsType,
} from 'echarts';
import type { Theme } from '@mui/material';
import { DATE_FORMAT } from '@gen-epix/ui-core/constants/date.constants';

import { CaseTypeUtil } from '../CaseTypeUtil';
import { FilterUtil } from '../FilterUtil';
import type { Stratification } from '../../models/stratification.models';

export interface EpiCurveChartItem {
  date: Date;
  row: CaseDbCase;
  value: number;
}

export interface EpiCurveNormalizedAreaChartDataPoint {
  caseIds: { [seriesName: string]: string[] };
  date: Date;
  values: { [seriesName: string]: number };
}

type EpiCurveChartTarget = { dataIndex: number; seriesIndex: number };

type EpiCurveSeries = Array<{ caseIds: string[]; date: Date; value: number }>;

type IntervalBucket = {
  byColor: { [color: string]: { caseIds: string[]; value: number } };
  caseIds: string[];
  value: number;
};

export class EpiCurveUtil {
  public static applyCaseIdHighlight(
    chart: EChartsType | null,
    caseIds: string[],
    caseIdTargets: Map<string, EpiCurveChartTarget[]>,
  ): void {
    if (!caseIds.length) {
      chart?.dispatchAction({
        type: 'downplay',
      });
      return;
    }

    const highlightTargetsBySeries = new Map<number, Set<number>>();
    caseIds.forEach((caseId) => {
      caseIdTargets.get(caseId)?.forEach(({ dataIndex, seriesIndex }) => {
        const dataIndexes = highlightTargetsBySeries.get(seriesIndex) ?? new Set<number>();
        dataIndexes.add(dataIndex);
        highlightTargetsBySeries.set(seriesIndex, dataIndexes);
      });
    });

    const highlightTargets: EpiCurveChartTarget[] = [];
    highlightTargetsBySeries.forEach((dataIndexes, seriesIndex) => {
      dataIndexes.forEach((dataIndex) => {
        highlightTargets.push({ dataIndex, seriesIndex });
      });
    });
    highlightTargets.sort((firstTarget, secondTarget) => (
      firstTarget.seriesIndex - secondTarget.seriesIndex
      || firstTarget.dataIndex - secondTarget.dataIndex
    ));

    chart?.dispatchAction({
      type: 'downplay',
    });

    chart?.dispatchAction({
      batch: highlightTargets,
      type: 'highlight',
    });
  }

  /**
   * Creates normalized stacked area chart series data (0-100%) for the epi curve
   * @param items
   * @param xAxisIntervals
   * @param getXAxisLabel
   * @param stratification
   * @returns Area chart series data with max value (always 100) and series array
   */
  public static getAreaChartSeriesData(
    items: EpiCurveChartItem[],
    xAxisIntervals: Date[],
    getXAxisLabel: (value: Date) => string,
    includeMissingValues: boolean,
    stratification: Stratification,
  ): { max: number; series: (null | unknown[]) } {
    // Note: an area chart will always have stratification, as it doesn't make sense without it.

    if (!items || !stratification?.legendaItems?.length) {
      return {
        max: 100,
        series: null,
      };
    }

    const visibleLegendaItems = includeMissingValues
      ? stratification.legendaItems
      : stratification.legendaItems.filter(item => item.color !== stratification.colorForIsMissing);

    if (!visibleLegendaItems.length) {
      return {
        max: 100,
        series: null,
      };
    }

    const visibleStratification = {
      caseIdColors: stratification.caseIdColors,
      legendaItems: visibleLegendaItems.map(item => ({
        color: item.color,
        rowValue: {
          full: item.rowValue.full,
        },
      })),
    };

    // Step 1: Interpolate and normalize data for each series
    const normalizedDataPoints = EpiCurveUtil.getNormalizedAreaChartData(items, xAxisIntervals, visibleStratification);

    if (!normalizedDataPoints.length) {
      return {
        max: 100,
        series: null,
      };
    }

    // Step 2: Output series for ECharts (each series: [x, y, caseIds])
    const seriesNames = visibleLegendaItems.map(item => item.rowValue.full);
    const xAxisLabels = xAxisIntervals.map(interval => getXAxisLabel(interval));
    const areaSeries: unknown[] = seriesNames.map((seriesName, seriesIndex) => {
      return {
        areaStyle: {},
        color: visibleLegendaItems[seriesIndex].color,
        data: normalizedDataPoints.map((point, pointIdx) => [
          xAxisLabels[pointIdx],
          point.values[seriesName],
          JSON.stringify(point.caseIds[seriesName]),
        ]),
        emphasis: {
          focus: 'series',
        },
        name: seriesName,
        smooth: false,
        stack: 'total',
        triggerEvent: true,
        type: 'line',
      };
    });

    return {
      max: 100,
      series: areaSeries,
    };
  }

  /**
   * Gets items within a specific interval (for bar chart)
   * @param items
   * @param intervals
   * @param index
   * @returns
   */
  public static getBarChartItemsWithinInterval(items: EpiCurveChartItem[], intervals: Date[], index: number): EpiCurveChartItem[] {
    return items.filter(item => {
      const nextInterval = intervals[index + 1];
      const itemDate = item.date;
      return isEqual(itemDate, intervals[index]) || (isAfter(itemDate, intervals[index]) && (!nextInterval || isBefore(itemDate, nextInterval)));
    });
  }

  /**
   * Creates bar chart series data for the epi curve
   * @param items
   * @param xAxisIntervals
   * @param getXAxisLabel
   * @param stratification
   * @returns Bar chart series data with max value and series array
   */
  public static getBarChartSeriesData(
    items: EpiCurveChartItem[],
    xAxisIntervals: Date[],
    getXAxisLabel: (value: Date) => string,
    stratification: Stratification,
    theme: Theme,
  ): { max: number; series: (null | unknown[]) } {
    if (!items) {
      return {
        max: null,
        series: null,
      };
    }

    let max = 0;
    const barSerieOptionsBase = {
      emphasis: {
        focus: 'self',
      },
      stack: 'total',
      type: 'bar',
    };
    const barSeries: unknown[] = [];

    const hasStratification = stratification?.legendaItems?.length;
    const buckets = EpiCurveUtil.getIntervalBuckets(items, xAxisIntervals, stratification?.caseIdColors);

    if (!hasStratification) {
      (barSeries).push({
        ...barSerieOptionsBase,
        color: theme.palette.primary.main,
        data: [],
        name: '',
      });
    } else {
      stratification.legendaItems.forEach(legendaItem => {
        (barSeries).push({
          ...barSerieOptionsBase,
          color: legendaItem.color,
          data: [],
          name: legendaItem.rowValue.full,
        });
      });
    }

    const xAxisLabels = xAxisIntervals.map(interval => getXAxisLabel(interval));
    for (let intervalIndex = 0; intervalIndex < xAxisIntervals.length; intervalIndex++) {
      const intervalBucket = buckets[intervalIndex];
      const xAxisLabel = xAxisLabels[intervalIndex];
      const intervalTotal = intervalBucket.value;

      if (intervalTotal > max) {
        max = intervalTotal;
      }

      if (!hasStratification) {
        const firstBarSerie = (barSeries as Array<{ data: unknown[] }>)[0];
        firstBarSerie?.data.push([
          xAxisLabel,
          intervalTotal,
          JSON.stringify(intervalBucket.caseIds),
        ]);
      } else {
        barSeries.forEach((barSerie) => {
          const barSerieData = (barSerie as { color: string; data: unknown[] });
          const bucketByColor = intervalBucket.byColor[barSerieData.color] ?? { caseIds: [], value: 0 };
          barSerieData.data.push([
            xAxisLabel,
            bucketByColor.value,
            JSON.stringify(bucketByColor.caseIds),
          ]);
        });
      }
    }

    return {
      max,
      series: barSeries,
    };
  }

  /**
   * Gets rows sorted by time for bar chart
   * @param completeCaseType
   * @param cases
   * @param cols
   * @returns
   */
  public static getBarChartSortedItems(completeCaseType: CaseDbCompleteCaseType, cases: CaseDbCase[], cols: CaseDbCol[]): EpiCurveChartItem[] {
    return EpiCurveUtil.getSortedItems(completeCaseType, cases, cols);
  }

  public static getCaseIdLookup(series: null | unknown[]): {
    caseIdsByPoint: string[][][];
    caseIdTargets: Map<string, EpiCurveChartTarget[]>;
  } {
    const typedSeries = series as Array<{ data: Array<[unknown, unknown, string]> }> | null;
    const caseIdsByPoint = typedSeries?.map(serie => serie.data.map(dataArray => JSON.parse(dataArray[2]) as string[])) ?? [];
    const caseIdTargets = new Map<string, EpiCurveChartTarget[]>();

    caseIdsByPoint.forEach((seriesCaseIds, seriesIndex) => {
      seriesCaseIds.forEach((caseIds, dataIndex) => {
        caseIds.forEach((caseId) => {
          const targets = caseIdTargets.get(caseId);
          const target = { dataIndex, seriesIndex };
          if (targets) {
            targets.push(target);
          } else {
            caseIdTargets.set(caseId, [target]);
          }
        });
      });
    });

    return {
      caseIdsByPoint,
      caseIdTargets,
    };
  }

  public static getChartAxisOptions(
    xAxisIntervals: Date[],
    getXAxisLabel: (value: Date) => string,
    max: number,
    maxYAxisIntervalCount = 5,
  ): Pick<EChartsOption, 'grid' | 'xAxis' | 'yAxis'> {
    const yAxisInterval = Math.max(1, Math.ceil(max / maxYAxisIntervalCount));
    const yAxisMax = Math.max(yAxisInterval, Math.ceil(max / yAxisInterval) * yAxisInterval);

    return {
      grid: {
        bottom: 64,
        left: 48,
        right: 8,
        top: 16,
      },
      xAxis: {
        axisLabel: {
          height: 100,
          rotate: 45,
        },
        axisTick: {
          alignWithLabel: true,
          show: true,
        },
        data: xAxisIntervals.map(interval => getXAxisLabel(interval)),
        type: 'category',
      },
      yAxis: {
        interval: yAxisInterval,
        max: yAxisMax,
        min: 0,
        minInterval: 1,
        type: 'value',
      },
    };
  }

  /**
   * Creates normalized stacked area chart data (0-100%) with linear interpolation
   * @param items
   * @param xAxisIntervals
   * @param stratification
   * @returns Normalized data points ready for area chart
   */
  public static getNormalizedAreaChartData(
    items: EpiCurveChartItem[],
    xAxisIntervals: Date[],
    stratification: { caseIdColors: { [caseId: string]: string }; legendaItems: Array<{ color: string; rowValue: { full: string } }> } | null,
  ): EpiCurveNormalizedAreaChartDataPoint[] {
    if (!stratification || !xAxisIntervals.length) {
      return [];
    }

    // Step 1: Build value matrix for each series at each interval
    const seriesNames = stratification.legendaItems.map(item => item.rowValue.full);
    const seriesColors = stratification.legendaItems.map(item => item.color);
    const buckets = EpiCurveUtil.getIntervalBuckets(items, xAxisIntervals, stratification.caseIdColors);

    // Matrix: seriesIndex -> array of {date, value, caseIds}
    const seriesMatrix: EpiCurveSeries[] = seriesNames.map((_, seriesIndex) => {
      const seriesColor = seriesColors[seriesIndex];
      return xAxisIntervals.map((interval, intervalIndex) => {
        const byColorBucket = buckets[intervalIndex].byColor[seriesColor] ?? { caseIds: [], value: 0 };
        return {
          caseIds: byColorBucket.caseIds,
          date: interval,
          value: byColorBucket.value,
        };
      });
    });

    // Step 2: Interpolate missing values for each series
    seriesMatrix.forEach(series => EpiCurveUtil.interpolateSeriesValues(series));

    // Step 3: For each interval, collect values for all series and normalize to 100%
    return xAxisIntervals.map((interval, index) => EpiCurveUtil.createNormalizedAreaChartDataPoint(interval, index, seriesNames, seriesMatrix));
  }

  /**
   * Finds the initial column (resolution) for the given dimensionId in the given lineList
   * @param completeCaseType
   * @param lineList
   * @param cols
   * @returns
   */
  public static getPreferredTimeColumn(completeCaseType: CaseDbCompleteCaseType, cases: CaseDbCase[], cols: CaseDbCol[]): CaseDbCol | null {
    const items = EpiCurveUtil.getSortedItems(completeCaseType, cases, cols);

    if (!items?.length) {
      return cols?.[0] ?? null;
    }

    const duration: Duration = intervalToDuration({
      end: items.at(-1).date,
      start: items[0].date,
    });
    const years = duration.years ?? 0;
    const months = duration.months ?? 0;

    const dayCol = cols.find(col => completeCaseType.ref_cols[col.ref_col_id].col_type === CaseDbColType.TIME_DAY);
    if (dayCol && years === 0 && months <= 3) {
      return dayCol;
    }
    const weekCol = cols.find(col => completeCaseType.ref_cols[col.ref_col_id].col_type === CaseDbColType.TIME_WEEK);
    if (weekCol && years <= 1) {
      return weekCol;
    }
    const monthCol = cols.find(col => completeCaseType.ref_cols[col.ref_col_id].col_type === CaseDbColType.TIME_MONTH);
    if (monthCol && years <= 2) {
      return monthCol;
    }
    const quarterCol = cols.find(col => completeCaseType.ref_cols[col.ref_col_id].col_type === CaseDbColType.TIME_QUARTER);
    if (quarterCol && years <= 5) {
      return quarterCol;
    }
    const yearCol = cols.find(col => completeCaseType.ref_cols[col.ref_col_id].col_type === CaseDbColType.TIME_YEAR);
    if (yearCol) {
      return yearCol;
    }

    return CaseTypeUtil.getPreferredColInDimHavingHighestRank(cols, completeCaseType) ?? null;
  }

  /**
   * Gets rows sorted by time
   * @param completeCaseType
   * @param cases
   * @param cols
   * @returns
   */
  public static getSortedItems(completeCaseType: CaseDbCompleteCaseType, cases: CaseDbCase[], cols: CaseDbCol[]): EpiCurveChartItem[] {
    if (!cols.length || !cases.length || !completeCaseType) {
      return [];
    }

    // cache the parsers
    const dateParsers: { [key: string]: (date: string) => Date } = {};
    cols.forEach(col => {
      dateParsers[col.id] = FilterUtil.getDateParser(completeCaseType.ref_cols[col.ref_col_id]);
    });

    const items: EpiCurveChartItem[] = cases.map(row => {
      const date = cols.map(col => {
        const columnDate = row.content[col.id];
        if (!columnDate) {
          return null;
        }
        const parsedColumnDate = dateParsers[col.id](columnDate);
        if (!isValid(parsedColumnDate)) {
          return null;
        }
        return parsedColumnDate;
      }).find(d => !!d) ?? null;

      return {
        date,
        row,
        // when count is null, 1 should be assumed
        value: row.count ?? 1,
      };
    }).filter(item => !!item.date);

    return items.sort((a, b) => {
      const aData = a.date;
      const bData = b.date;

      if (isAfter(aData, bData)) {
        return 1;
      }
      if (isBefore(aData, bData)) {
        return -1;
      }
      return 0;
    });
  }

  public static getXAxisIntervals(colType: CaseDbColType, items: EpiCurveChartItem[]): Date[] {
    if (items.length === 0) {
      return [];
    }

    const start = items[0].date;
    const end = items.at(-1).date;

    switch (colType) {
      case CaseDbColType.TIME_DAY:
        return eachDayOfInterval({ end, start });
      case CaseDbColType.TIME_MONTH:
        return eachMonthOfInterval({ end, start });
      case CaseDbColType.TIME_QUARTER:
        return eachQuarterOfInterval({ end, start });
      case CaseDbColType.TIME_WEEK:
        return eachWeekOfInterval({ end, start });
      case CaseDbColType.TIME_YEAR:
        return eachYearOfInterval({ end, start });
      default:
        throw new Error(`unknown col_type ${colType}`);
    }
  }

  public static getXAxisLabel(colType: CaseDbColType, value: Date): string {
    switch (colType) {
      case CaseDbColType.TIME_DAY:
        return format(value, DATE_FORMAT.DATE);
      case CaseDbColType.TIME_MONTH:
        return format(value, DATE_FORMAT.YEAR_MONTH);
      case CaseDbColType.TIME_QUARTER:
        return format(value, DATE_FORMAT.YEAR_QUARTER);
      case CaseDbColType.TIME_WEEK:
        return format(value, DATE_FORMAT.YEAR_WEEK, { useAdditionalWeekYearTokens: true });
      case CaseDbColType.TIME_YEAR:
        return format(value, DATE_FORMAT.YEAR);
      default:
        throw new Error(`unknown col_type ${colType}`);
    }
  }

  private static createNormalizedAreaChartDataPoint(
    date: Date,
    intervalIndex: number,
    seriesNames: string[],
    seriesMatrix: EpiCurveSeries[],
  ): EpiCurveNormalizedAreaChartDataPoint {
    const values: { [seriesName: string]: number } = {};
    const caseIds: { [seriesName: string]: string[] } = {};
    let total = 0;
    for (const series of seriesMatrix) {
      total += series[intervalIndex].value;
    }
    for (const [seriesIndex, seriesName] of seriesNames.entries()) {
      const seriesPoint = seriesMatrix[seriesIndex][intervalIndex];
      values[seriesName] = total > 0 ? (seriesPoint.value / total) * 100 : 0;
      caseIds[seriesName] = seriesPoint.caseIds;
    }
    return {
      caseIds,
      date,
      values,
    };
  }

  private static getIntervalBuckets(
    items: EpiCurveChartItem[],
    intervals: Date[],
    caseIdColors?: { [caseId: string]: string },
  ): IntervalBucket[] {
    if (!intervals.length) {
      return [];
    }

    const intervalStartTimes = intervals.map(interval => interval.getTime());
    const lastIntervalIndex = intervalStartTimes.length - 1;
    const buckets: IntervalBucket[] = intervals.map(() => ({
      byColor: {},
      caseIds: [] as string[],
      value: 0,
    }));

    let intervalIndex = 0;
    for (const item of items) {
      const itemTime = item.date.getTime();

      // Move interval pointer until item belongs to [interval, nextInterval).
      while (
        intervalIndex < lastIntervalIndex
        && itemTime >= intervalStartTimes[intervalIndex + 1]
      ) {
        intervalIndex += 1;
      }

      const bucket = buckets[intervalIndex];
      bucket.value += item.value;
      bucket.caseIds.push(item.row.id);

      const color = caseIdColors?.[item.row.id];
      if (!color) {
        continue;
      }

      if (!bucket.byColor[color]) {
        bucket.byColor[color] = {
          caseIds: [] as string[],
          value: 0,
        };
      }
      bucket.byColor[color].value += item.value;
      bucket.byColor[color].caseIds.push(item.row.id);
    }

    return buckets;
  }

  private static interpolateSeriesValues(series: EpiCurveSeries): void {
    let lastKnownIndex = -1;
    for (let index = 0; index < series.length; index++) {
      if (series[index].value > 0) {
        if (lastKnownIndex >= 0 && index - lastKnownIndex > 1) {
          const previousValue = series[lastKnownIndex].value;
          const nextValue = series[index].value;
          const previousTime = series[lastKnownIndex].date.getTime();
          const nextTime = series[index].date.getTime();
          for (let missingIndex = lastKnownIndex + 1; missingIndex < index; missingIndex++) {
            const missingTime = series[missingIndex].date.getTime();
            const interpolationRatio = (missingTime - previousTime) / (nextTime - previousTime);
            series[missingIndex].value = previousValue + (nextValue - previousValue) * interpolationRatio;
            series[missingIndex].caseIds = [];
          }
        }
        lastKnownIndex = index;
      }
    }
  }

  // interpolateAreaChartData is now inlined in getNormalizedAreaChartData for per-series interpolation
}
