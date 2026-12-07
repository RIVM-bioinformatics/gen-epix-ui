import { container } from 'tsyringe';
import {
  Box,
  ListItemIcon,
  ListItemText,
  MenuItem,
  useTheme,
} from '@mui/material';
import FilterAltIcon from '@mui/icons-material/FilterAlt';
import type { EChartsReactProps } from 'echarts-for-react';
import EChartsReact from 'echarts-for-react';
import {
  GeoComponent,
  LegendComponent,
  TooltipComponent,
} from 'echarts/components';
import { PieChart } from 'echarts/charts';
import {
  dispose,
  getInstanceByDom,
  init,
  use as registerECharts,
  registerMap,
} from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import type { ReactElement } from 'react';
import {
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  EChartsOption,
  EChartsType,
} from 'echarts';
import { useTranslation } from 'react-i18next';
import round from 'lodash/round';
import { useStore } from 'zustand';
import type {
  CaseDbCol,
  CaseDbRegion,
  CaseDbRegionSetShape,
  CaseDbUuidSetFilter,
} from '@gen-epix/api-casedb';
import {
  CaseDbDimType,
  CaseDbGeoApi,
} from '@gen-epix/api-casedb';
import type { MenuItemData } from '@gen-epix/ui-core-components/models/nested-menu.models';
import { QueryClientService } from '@gen-epix/ui-client-common/classes/services/QueryClientService';
import { useQueryMemo } from '@gen-epix/ui-client-common/hooks/useQueryMemo';
import { useDimensions } from '@gen-epix/ui-core/hooks/useDimensions';

import { DataService } from '../../../classes/services/DataService';
import { EventBusService } from '../../../classes/services/EventBusService';
import { DashboardStoreContext } from '../../../stores/dashboardStore';
import { CaseTypeUtil } from '../../../utils/CaseTypeUtil';
import { DashboardUtil } from '../../../utils/DashboardUtil';
import { MapUtil } from '../../../utils/MapUtil';
import type { GenEpixPieSeriesOptionEventData } from '../../../utils/MapUtil';
import type { ContextMenuConfigWithPosition } from '../ContextMenu';
import { ContextMenu } from '../ContextMenu';
import { WidgetUnavailable } from '../WidgetUnavailable';
import { CaseDbDownloadUtil } from '../../../utils/CaseDbDownloadUtil';
import { CASEDB_QUERY_KEY } from '../../../constants/query.constants';
import { StratificationUtil } from '../../../utils/StratificationUtil';
import { DashboardWidget } from '../Dashboard';
import { DASHBOARD_COMPONENT_NAME } from '../../../constants/dashboard.constants';
import { DashboardContext } from '../Dashboard/context/DashboardContext';
import type { MapWidgetData } from '../../../models/dashboard.models';

const echartsCore = {
  dispose,
  getInstanceByDom,
  init,
};

registerECharts([GeoComponent, TooltipComponent, LegendComponent, CanvasRenderer, PieChart]);

type GenEpixEchartsEvent = {
  data: GenEpixPieSeriesOptionEventData;
  event: {
    event: MouseEvent;
  };
};

type GeoJSON = { features: unknown[] };

export const MapWidget = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const [col, setCol] = useState<CaseDbCol>(null);
  const colLabel = col?.label ?? '';
  const [contextMenuConfig, setContextMenuConfig] = useState<ContextMenuConfigWithPosition | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [chartRef, setChartRef] = useState<EChartsReact>();
  const { dimensions: { height, width } } = useDimensions(containerRef, undefined);

  const dashboardContext = use(DashboardContext);
  const dashboardStore = use(DashboardStoreContext);
  const stratification = useStore(dashboardStore, (state) => state.stratification);
  const isDataLoading = useStore(dashboardStore, (state) => state.isDataLoading);
  const sortedData = useStore(dashboardStore, (state) => state.sortedData);
  const updateWidgetData = useStore(dashboardStore, (state) => state.updateWidgetData);
  const mapWidgetData = useStore(dashboardStore, (state) => state.getWidgetData<MapWidgetData>(DASHBOARD_COMPONENT_NAME.MAP));
  const setFilterValue = useStore(dashboardStore, (state) => state.setFilterValue);
  const completeCaseType = useStore(dashboardStore, (state) => state.completeCaseType);

  const [focussedRegion, setFocussedRegion] = useState<CaseDbRegion>();
  const geoDims = useMemo(() => CaseTypeUtil.getDims(completeCaseType, [CaseDbDimType.GEO]), [completeCaseType]);
  const regionSetShapesFilter = useMemo<CaseDbUuidSetFilter>(() => {
    return {
      invert: false,
      key: 'region_set_id',
      members: CaseTypeUtil.getRegionSetIds(completeCaseType),
      type: 'UUID_SET',
    };
  }, [completeCaseType]);

  const { data: regionSetShapes, error: regionSetShapesError, isLoading: isRegionSetShapesLoading } = useQueryMemo({
    queryFn: async ({ signal }) => {
      return (await container.resolve(CaseDbGeoApi).regionSetShapesPostQuery(regionSetShapesFilter, null, null, { signal })).data;
    },
    queryKey: container.resolve(QueryClientService).getGenericKey(CASEDB_QUERY_KEY.REGION_SET_SHAPES, regionSetShapesFilter),
    retry: false,
    select: (shapes) => Object.fromEntries(shapes.map(regionSetShape => [regionSetShape.region_set_id, regionSetShape])),
  });

  useEffect(() => {
    if (col) {
      return;
    }
    if (!geoDims.length) {
      throw new Error('Epi map can not be shown');
    }
    let preferredCol: CaseDbCol | undefined;
    if (mapWidgetData.columnId) {
      preferredCol = CaseTypeUtil.getCols(completeCaseType).find(c => c.id === mapWidgetData.columnId);
    } else {
      preferredCol = CaseTypeUtil.getPreferredGEOCol(CaseTypeUtil.getCols(completeCaseType, geoDims[0].id));
    }
    if (preferredCol) {
      setCol(preferredCol);
    }
  }, [col, completeCaseType, mapWidgetData.columnId, geoDims]);

  const regions = useMemo(() => {
    if (!col) {
      return [];
    }
    const regionSetId = completeCaseType.ref_cols[col.ref_col_id].region_set_id;
    return container.resolve(DataService).data.regionsByRegionSetId[regionSetId];
  }, [col, completeCaseType.ref_cols]);

  const lineListCaseCount = useMemo(() => {
    return DashboardUtil.getCaseCount(sortedData);
  }, [sortedData]);

  const onEpiContextMenuClose = useCallback(() => {
    setContextMenuConfig(null);
    setFocussedRegion(null);
  }, []);

  const isLoading = isRegionSetShapesLoading || isDataLoading;
  const error = regionSetShapesError;

  const regionSetShape = useMemo<CaseDbRegionSetShape>(() => {
    if (!col || !regionSetShapes) {
      return null;
    }
    const regionSetId = completeCaseType.ref_cols[col.ref_col_id].region_set_id;
    return regionSetShapes[regionSetId];
  }, [col, completeCaseType.ref_cols, regionSetShapes]);

  const numZones = useMemo(() => {
    if (!regionSetShape) {
      return 0;
    }
    try {
      return (JSON.parse(regionSetShape.geo_json) as GeoJSON).features.length;
    } catch {
      return 0;
    }
  }, [regionSetShape]);

  const maxPieChartArea = useMemo(() => MapUtil.getMaxPieChartArea(width, height, numZones), [height, numZones, width]);

  const lineListRegionStatistics = useMemo(() => MapUtil.getRegionStatistics(sortedData, col?.id, regions), [col, sortedData, regions]);
  const getPieChartRadius = useCallback((numCases: number): number => {
    return MapUtil.getPieChartRadius(numCases, maxPieChartArea, lineListRegionStatistics);
  }, [lineListRegionStatistics, maxPieChartArea]);

  const { mapCaseCount, series } = useMemo(
    () => MapUtil.getMapSeries(col, regions, sortedData, stratification, getPieChartRadius),
    [col, getPieChartRadius, sortedData, regions, stratification],
  );

  const caseIdTargets = useMemo(() => {
    const targetsByCaseId = new Map<string, Array<{ dataIndex: number; seriesIndex: number }>>();
    series.forEach((serie, seriesIndex) => {
      serie.data.forEach((dataArray, dataIndex) => {
        const caseIds = (dataArray as GenEpixPieSeriesOptionEventData).genEpixData.caseIds;
        caseIds.forEach((caseId) => {
          const targets = targetsByCaseId.get(caseId);
          const target = { dataIndex, seriesIndex };
          /* v8 ignore if -- MapUtil.getMapSeries puts each case in exactly one region and one stratification item, so a caseId is never seen twice */
          if (targets) {
            targets.push(target);
          } else {
            targetsByCaseId.set(caseId, [target]);
          }
        });
      });
    });
    return targetsByCaseId;
  }, [series]);

  const options = useMemo(() => {
    if (!regionSetShape) {
      return;
    }

    registerMap(regionSetShape.id, regionSetShape.geo_json);
    const aspectScale = MapUtil.getGeoJsonAspectScale(regionSetShape.geo_json);

    return {
      color: StratificationUtil.getEchartsColors(stratification, theme),
      geo: {
        aspectScale,
        emphasis: {
          disabled: true,
        },
        itemStyle: {
          areaColor: '#e7e8ea',
        },
        label: {
          show: false,
          silent: true,
        },
        map: regionSetShape.id,
        roam: true,
        scaleLimit: {
          max: 5,
          min: 1,
        },
        silent: true,
        zoom: 1,
      },
      legend: {
        show: false,
      },
      series: series as unknown,
      tooltip: {},
    } satisfies EChartsOption;
  }, [regionSetShape, series, stratification, theme]);

  const onChartReady = useCallback((chart: EChartsType) => {
    const dom = chart.getDom();
    dom?.setAttribute('aria-label', t('Figure of a map showing the geographical distribution of cases per region ({{label}})', { label: colLabel }));
    dom?.setAttribute('role', 'img');
  }, [colLabel, t]);

  const onEvents = useMemo<EChartsReactProps['onEvents']>(() => {
    return {
      mouseout: () => {
        dashboardContext.highlight({
          caseIds: [],
          origin: DASHBOARD_COMPONENT_NAME.MAP,
        });
      },
      mouseover: (event: unknown) => {
        try {
          dashboardContext.highlight({
            caseIds: (event as GenEpixEchartsEvent).data.genEpixData.caseIds,
            origin: DASHBOARD_COMPONENT_NAME.MAP,
          });
        } catch (_error) {
          // ignore
        }
      },
      mouseup: (event: unknown) => {
        const mouseEvent = (event as GenEpixEchartsEvent)?.event?.event;
        const eventCaseIds = (event as GenEpixEchartsEvent).data.genEpixData.caseIds;
        const region = regions.find(r => r.id === (event as GenEpixEchartsEvent).data.genEpixData.regionId);
        setContextMenuConfig({
          caseIds: eventCaseIds,
          mouseEvent,
          position: {
            left: (event as { event: { event: MouseEvent } }).event.event.clientX,
            top: (event as { event: { event: MouseEvent } }).event.event.clientY,
          },
        });
        setFocussedRegion(region);
      },
    };
  }, [dashboardContext, regions]);

  useEffect(() => {
    const unsubscribe = dashboardContext.highlightSubject.subscribe((highlighting) => {
      const instance = chartRef?.getEchartsInstance();
      if (!instance || highlighting.origin === DASHBOARD_COMPONENT_NAME.MAP) {
        return;
      }

      if (!highlighting.caseIds.length) {
        instance.dispatchAction({
          type: 'downplay',
        });
        return;
      }

      const foundSerieIndexes = new Set<number>();
      const foundDataIndexes = new Set<number>();
      highlighting.caseIds.forEach((caseId) => {
        caseIdTargets.get(caseId)?.forEach(({ dataIndex, seriesIndex }) => {
          foundSerieIndexes.add(seriesIndex);
          foundDataIndexes.add(dataIndex);
        });
      });

      instance.dispatchAction({
        dataIndex: [...foundDataIndexes],
        seriesIndex: [...foundSerieIndexes],
        type: 'highlight',
      });
    });

    // use highlighting imperatively
    return () => {
      unsubscribe();
    };
  }, [caseIdTargets, chartRef, dashboardContext.highlightSubject]);

  const dataMenu = useMemo<MenuItemData>(() => {
    const menu: MenuItemData = {
      disabled: !geoDims?.length,
      items: [],
      label: col?.label || t`Map`,
      tooltip: col ? completeCaseType.ref_cols[col.ref_col_id].description : undefined,
    };

    completeCaseType.ordered_dim_ids.map(x => completeCaseType.dims[x]).filter(dim => {
      const refDim = completeCaseType.ref_dims[dim.ref_dim_id];
      return refDim.dim_type === CaseDbDimType.GEO;
    }).forEach((dim) => {
      if (menu.items.length) {
        menu.items.at(-1).divider = true;
      }
      completeCaseType.ordered_col_ids_by_dim[dim.id].map(id => completeCaseType.cols[id]).forEach((c) => {
        menu.items.push({
          active: !!(c.id === col?.id),
          callback: () => {
            updateWidgetData<MapWidgetData>(DASHBOARD_COMPONENT_NAME.MAP, { columnId: c.id });
            setCol(c);
          },
          label: c.label,
          tooltip: c.description,
        });
      });
    });

    return menu;
  }, [col, completeCaseType, geoDims.length, t, updateWidgetData]);

  const menu = useMemo<MenuItemData[]>(() => [
    { ...dataMenu },
  ], [dataMenu]);

  const missingCasesCount = mapCaseCount !== undefined ? lineListCaseCount - mapCaseCount : 0;
  const missingCasesPercentage = missingCasesCount > 0 ? round(missingCasesCount / lineListCaseCount * 100, 1) : 0;
  const shouldShowLoading = isLoading && !error;
  const canShowWidget = !!col && (regionSetShape?.geo_json && regionSetShape?.geo_json !== 'null') && series.length > 0;

  const widgetUnavailableReason = useMemo<ReactElement | string>(() => {
    if (canShowWidget) {
      return;
    }
    if (!col) {
      return t`No geographical column found.`;
    }
    if (!regionSetShape?.geo_json || regionSetShape?.geo_json === 'null') {
      return t`No geographical shape found for the selected column.`;
    }
    /* v8 ignore else -- canShowWidget already requires series.length > 0, so this guard is always true when reached */
    if (!series.length) {
      return t`No cases with valid geographical information found for the selected column.`;
    }
    /* v8 ignore next -- every canShowWidget=false case returns above, so this fallback is unreachable */
    return null;
  }, [canShowWidget, col, regionSetShape?.geo_json, series.length, t]);

  const onShowOnlySelectedRegionMenuItemClick = useCallback(async (onMenuClose: () => void) => {
    await setFilterValue(col.id, [focussedRegion.id]);
    onMenuClose();
  }, [col, focussedRegion, setFilterValue]);

  const getEpiContextMenuExtraItems = useCallback((onMenuClose: () => void): ReactElement => {
    if (!col || !focussedRegion?.name) {
      return null;
    }
    return (
      <MenuItem
        divider
        // eslint-disable-next-line @eslint-react/kit/jsx-no-bind
        onClick={async () => await onShowOnlySelectedRegionMenuItemClick(onMenuClose)}
      >
        <ListItemIcon>
          <FilterAltIcon fontSize={'small'} />
        </ListItemIcon>
        <ListItemText>
          {t('Filter (show only {{regionName}})', { regionName: focussedRegion.name })}
        </ListItemText>
      </MenuItem>
    );
  }, [col, focussedRegion, onShowOnlySelectedRegionMenuItemClick, t]);

  useEffect(() => {
    const emitDownloadOptions = () => {
      container.resolve(EventBusService).emit('onDownloadOptionsChanged', {
        disabled: !canShowWidget,
        items: [
          {
            callback: () => CaseDbDownloadUtil.downloadEchartsImage(t`Incidence map`, chartRef.getEchartsInstance(), 'png', completeCaseType, t),
            disabled: !chartRef,
            label: t`Save as PNG`,
          },
          {
            callback: () => CaseDbDownloadUtil.downloadEchartsImage(t`Incidence map`, chartRef.getEchartsInstance(), 'jpeg', completeCaseType, t),
            disabled: !chartRef,
            label: t`Save as JPEG`,
          },
        ],
        zone: DASHBOARD_COMPONENT_NAME.MAP,
        zoneLabel: t`Map`,
      });
    };


    emitDownloadOptions();
    const eventBusService = container.resolve(EventBusService);
    eventBusService.addEventListener('onDownloadOptionsRequested', emitDownloadOptions);
    return () => {
      container.resolve(EventBusService).emit('onDownloadOptionsChanged', {
        items: null,
        zone: DASHBOARD_COMPONENT_NAME.MAP,
        zoneLabel: t`Map`,
      });
      eventBusService.removeEventListener('onDownloadOptionsRequested', emitDownloadOptions);
    };
  }, [completeCaseType, canShowWidget, t, chartRef]);

  return (
    <DashboardWidget
      expandDisabled={!canShowWidget}
      isLoading={shouldShowLoading}
      menu={menu}
      title={t`Map`}
      warningMessage={canShowWidget && mapCaseCount > 0 && missingCasesCount > 0 ? t('Missing cases: {{missingCasesCount}} ({{missingCasesPercentage}}%)', { missingCasesCount, missingCasesPercentage }) : undefined}
      widgetName={DASHBOARD_COMPONENT_NAME.MAP}
    >
      <Box
        ref={containerRef}
        sx={{
          height: '100%',
          position: 'relative',
        }}
      >
        {!shouldShowLoading && !canShowWidget && (
          <WidgetUnavailable
            reason={widgetUnavailableReason}
            widgetLabel={t`map`}
          />
        )}
        {canShowWidget && (
          <EChartsReact
            echarts={echartsCore}
            notMerge
            onChartReady={onChartReady}
            onEvents={onEvents}
            option={options}
            ref={setChartRef}
            style={{
              height: '100%',
              position: 'absolute',
              width: '100%',
            }}
          />
        )}
        <ContextMenu
          config={contextMenuConfig}
          getExtraItems={getEpiContextMenuExtraItems}
          onMenuClose={onEpiContextMenuClose}
        />
      </Box>
    </DashboardWidget>
  );
};
