import {
  useEffect,
  useRef,
} from 'react';
import type {
  ECElementEvent,
  EChartsType,
} from 'echarts/core';
import { getInstanceByDom } from 'echarts/core';
import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { userEvent } from 'vitest/browser';
import { container } from 'tsyringe';
import { QueryClientService } from '@gen-epix/ui-client-common/classes/services/QueryClientService';
import { DependencyContainerUtil } from '@gen-epix/ui-client-common/utils/DependencyContainerUtil';

import type { CaseDbConfig } from '../../../models/config.models';
import { STRATIFICATION_MODE } from '../../../models/stratification.models';
import { DashboardStoreContext } from '../../../stores/dashboardStore';
import { createDashboardStore } from '../../../stores/dashboardStore/dashboardStore';
import {
  clearDashboardStorage,
  createDashboardCompleteCaseType,
} from '../../../test/fixtures/dashboard';
import { renderComponent } from '../../../test/lib';

import type {
  TreeCutoffDialogOpenProps,
  TreeCutoffDialogRefMethods,
} from './TreeCutoffDialog';
import { TreeCutoffDialog } from './TreeCutoffDialog';

const TreeCutoffDialogHarness = ({ openProps }: { readonly openProps?: TreeCutoffDialogOpenProps }) => {
  const dialogRef = useRef<TreeCutoffDialogRefMethods>(null);

  useEffect(() => {
    if (openProps) {
      dialogRef.current?.open(openProps);
    } else {
      dialogRef.current?.open();
    }
  }, [openProps]);

  return (
    <TreeCutoffDialog
      ref={dialogRef}
    />
  );
};

const STORAGE_NAME_POST_FIX = 'TreeCutoffDialogTest';
let activeDashboardStore: ReturnType<typeof createDashboardStore> | undefined;

const getActiveDashboardStore = () => {
  if (!activeDashboardStore) {
    throw new Error('Expected the dialog test dashboard store to be initialized.');
  }
  return activeDashboardStore;
};

const renderTreeCutoffDialog = async (openProps?: TreeCutoffDialogOpenProps) => {
  const config = DependencyContainerUtil.resolveConfig<CaseDbConfig>();
  const dashboardStore = createDashboardStore({
    caseSetId: 'case-set-1',
    completeCaseType: createDashboardCompleteCaseType(),
    config,
    idSelectorCallback: row => row.id,
    storageNamePostFix: STORAGE_NAME_POST_FIX,
    storageVersion: 1,
  });
  activeDashboardStore = dashboardStore;

  return await renderComponent(
    <DashboardStoreContext value={dashboardStore}>
      <TreeCutoffDialogHarness openProps={openProps} />
    </DashboardStoreContext>,
  );
};

type Screen = Awaited<ReturnType<typeof renderTreeCutoffDialog>>;

afterEach(() => {
  activeDashboardStore?.getState().destroy();
  activeDashboardStore = undefined;
  container.resolve(QueryClientService).queryClient.clear();
  clearDashboardStorage();
  localStorage.removeItem(`GENEPIX-TableStore-${STORAGE_NAME_POST_FIX}`);
});

const getChart = async (screen: Screen): Promise<EChartsType> => {
  const chartContainer = screen.getByRole('img', { name: 'Number of clusters by cut-off distance' }).element();
  return vi.waitFor(() => {
    const chartDom = chartContainer.querySelector<HTMLElement>('[_echarts_instance_]');
    const chart = chartDom ? getInstanceByDom(chartDom) : undefined;
    const series = chart?.getOption().series;
    if (!chart || !Array.isArray(series) || series.length === 0) {
      throw new Error('ECharts option not applied yet');
    }
    return chart;
  });
};

const triggerChartClick = (
  chart: EChartsType,
  data: ECElementEvent['data'],
  value: ECElementEvent['value'] = data,
) => {
  chart.trigger('click', {
    $vars: [],
    componentIndex: 0,
    componentSubType: 'bar',
    componentType: 'series',
    data,
    dataIndex: 0,
    name: '',
    type: 'click',
    value,
  });
};

const getCutoffOptionTexts = () => Array.from(document.querySelectorAll('[role="option"]'))
  .map((option) => {
    const primaryLabel = option.querySelector('.MuiListItemText-primary')?.textContent?.trim();
    const secondaryLabel = option.querySelector('.MuiListItemText-secondary')?.textContent?.trim();
    return `${primaryLabel} ${secondaryLabel}`;
  });

describe('TreeCutoffDialog', () => {
  it('lets the user select a cutoff and apply the tree grouping', async () => {
    const onApply = vi.fn();
    const screen = await renderTreeCutoffDialog({
      cutoffPoints: [
        { clusterCount: 3, cutoffDistance: 0 },
        { clusterCount: 2, cutoffDistance: 1 },
      ],
      integerNodeHeights: true,
      maxDistance: 1,
      onApply,
    });

    await expect.element(screen.getByRole('dialog')).toBeVisible();
    await expect.element(screen.getByRole('img', { name: 'Number of clusters by cut-off distance' })).toBeVisible();
    await expect.element(screen.getByText('The cutoff distance is inclusive: a node at the selected height forms a cluster with its descendants.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('combobox', { name: 'Cut-off distance' }).element());
    await userEvent.click(screen.getByRole('option', { name: /^1(?:\s|$)/ }).element());
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }).element());

    expect(onApply).toHaveBeenCalledWith(1);
    await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
  });

  it('disables applying when there are no cutoff points', async () => {
    const onApply = vi.fn();
    const screen = await renderTreeCutoffDialog({
      cutoffPoints: [],
      integerNodeHeights: true,
      maxDistance: 1,
      onApply,
    });

    await expect.element(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
    await expect.element(screen.getByRole('img', { name: 'Number of clusters by cut-off distance' })).toBeVisible();
    expect((await getChart(screen)).getOption()).toMatchObject({
      series: [{ data: [] }],
    });
    expect(onApply).not.toHaveBeenCalled();
  });

  it('does not restore a cutoff when the tree contains no cluster leaves', async () => {
    const screen = await renderTreeCutoffDialog({
      cutoffPoints: [],
      initialCutoffDistance: 1,
      integerNodeHeights: true,
      maxDistance: 1,
      onApply: vi.fn(),
    });

    await expect.element(screen.getByRole('combobox', { name: 'Cut-off distance' })).not.toHaveTextContent('1');
    await expect.element(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
  });

  it.each([0, 1.5])('restores the previously selected cutoff distance %s', async (initialCutoffDistance) => {
    const screen = await renderTreeCutoffDialog({
      cutoffPoints: [
        { clusterCount: 3, cutoffDistance: 0 },
        { clusterCount: 2, cutoffDistance: 1.5 },
      ],
      initialCutoffDistance,
      integerNodeHeights: false,
      maxDistance: 1.5,
      onApply: vi.fn(),
    });

    await expect.element(screen.getByRole('combobox', { name: 'Cut-off distance' })).toHaveTextContent(String(initialCutoffDistance));
  });

  it('labels the stored-distance cap as greater than or equal in the dropdown and graph', async () => {
    const screen = await renderTreeCutoffDialog({
      cutoffPoints: [
        { clusterCount: 2, cutoffDistance: 0 },
        { clusterCount: 2, cutoffDistance: 2 },
        { clusterCount: 1, cutoffDistance: 5 },
      ],
      initialCutoffDistance: 5,
      integerNodeHeights: true,
      maxDistance: 5,
      maxStoredDistance: 5,
      onApply: vi.fn(),
    });
    const chart = await getChart(screen);

    await userEvent.click(screen.getByRole('combobox', { name: 'Cut-off distance' }).element());
    expect(getCutoffOptionTexts()).toEqual([
      '0 2 clusters',
      '1 2 clusters',
      '2 2 clusters',
      '3 1 clusters',
      '4 1 clusters',
      '≥ 5 1 clusters',
    ]);

    const chartOption = chart.getOption() as {
      series: Array<{ markLine: { label: { formatter: string } } }>;
      xAxis: Array<{ axisLabel: { formatter: (distance: number) => string } }>;
    };
    expect(chartOption.xAxis[0].axisLabel.formatter(5)).toBe('≥ 5');
    expect(chartOption.series[0].markLine.label.formatter).toBe('Selected distance: ≥ 5');
  });

  it.each([
    {
      expectedGraphData: [[0, 4], [1, 3], [2, 3], [3, 1], [4, 1]],
      expectedOptions: ['0 4 clusters', '1 3 clusters', '2 3 clusters', '3 1 clusters', '4 1 clusters'],
      integerNodeHeights: true,
      kind: 'integer',
      maxDistance: 4,
      points: [
        { clusterCount: 4, cutoffDistance: 0 },
        { clusterCount: 3, cutoffDistance: 2 },
        { clusterCount: 1, cutoffDistance: 4 },
      ],
    },
    {
      expectedGraphData: [[0, 4], [0.25, 3], [0.5, 3], [1.25, 1], [2, 1]],
      expectedOptions: ['0 4 clusters', '0.25 3 clusters', '0.5 3 clusters', '1.25 1 clusters', '2 1 clusters'],
      integerNodeHeights: false,
      kind: 'fractional',
      maxDistance: 2,
      points: [
        { clusterCount: 4, cutoffDistance: 0 },
        { clusterCount: 3, cutoffDistance: 0.5 },
        { clusterCount: 1, cutoffDistance: 2 },
      ],
    },
  ])('offers intermediate cutoff options and chart values for $kind node heights', async ({
    expectedGraphData,
    expectedOptions,
    integerNodeHeights,
    maxDistance,
    points,
  }) => {
    const screen = await renderTreeCutoffDialog({
      cutoffPoints: points,
      integerNodeHeights,
      maxDistance,
      onApply: vi.fn(),
    });

    const chart = await getChart(screen);
    await userEvent.click(screen.getByRole('combobox', { name: 'Cut-off distance' }).element());
    expect(getCutoffOptionTexts()).toEqual(expectedOptions);
    expect(chart.getOption()).toMatchObject({
      series: [{ data: expectedGraphData, type: 'bar' }],
      xAxis: [{
        axisLabel: { hideOverlap: false },
        interval: integerNodeHeights ? 1 : undefined,
      }],
    });
  });

  it('does not offer an unrepresentable midpoint between adjacent floating-point heights', async () => {
    const adjacentDistance = 1 + Number.EPSILON;
    const screen = await renderTreeCutoffDialog({
      cutoffPoints: [
        { clusterCount: 3, cutoffDistance: 0 },
        { clusterCount: 2, cutoffDistance: 1 },
        { clusterCount: 1, cutoffDistance: adjacentDistance },
      ],
      integerNodeHeights: false,
      maxDistance: adjacentDistance,
      onApply: vi.fn(),
    });

    await userEvent.click(screen.getByRole('combobox', { name: 'Cut-off distance' }).element());

    expect(getCutoffOptionTexts()).toEqual([
      '0 3 clusters',
      '0.5 2 clusters',
      '1 2 clusters',
      `${adjacentDistance} 1 clusters`,
    ]);
  });

  it('keeps decimal midpoint cutoffs exact in the dropdown and graph data', async () => {
    const screen = await renderTreeCutoffDialog({
      cutoffPoints: [
        { clusterCount: 4, cutoffDistance: 0.1 },
        { clusterCount: 3, cutoffDistance: 0.2 },
        { clusterCount: 1, cutoffDistance: 0.3 },
      ],
      integerNodeHeights: false,
      maxDistance: 0.3,
      onApply: vi.fn(),
    });
    const chart = await getChart(screen);

    await userEvent.click(screen.getByRole('combobox', { name: 'Cut-off distance' }).element());

    expect(getCutoffOptionTexts()).toEqual([
      '0.1 4 clusters',
      '0.15 3 clusters',
      '0.2 3 clusters',
      '0.25 1 clusters',
      '0.3 1 clusters',
    ]);
    expect(chart.getOption()).toMatchObject({
      series: [{
        data: [[0.1, 4], [0.15, 3], [0.2, 3], [0.25, 1], [0.3, 1]],
      }],
    });
  });

  it.each([
    {
      event: { data: [1, 2], value: [1, 2] },
      name: 'a plotted point',
      selectedDistance: 1,
    },
    {
      event: { data: { xAxis: 1.25 } },
      name: 'a vertical line',
      selectedDistance: 1.25,
    },
  ])('selects $selectedDistance when clicking $name', async ({ event, selectedDistance }) => {
    const screen = await renderTreeCutoffDialog({
      cutoffPoints: [
        { clusterCount: 3, cutoffDistance: 0 },
        { clusterCount: 2, cutoffDistance: 1 },
        { clusterCount: 1, cutoffDistance: 2 },
      ],
      integerNodeHeights: false,
      maxDistance: 2,
      onApply: vi.fn(),
    });
    const chart = await getChart(screen);

    triggerChartClick(chart, event.data, event.value);

    await expect.element(screen.getByRole('combobox', { name: 'Cut-off distance' })).toHaveTextContent(String(selectedDistance));
    await userEvent.click(screen.getByRole('combobox', { name: 'Cut-off distance' }).element());
    expect(getCutoffOptionTexts()).toContain(`${selectedDistance} ${selectedDistance === 1 ? '2' : '1'} clusters`);
  });

  it('ignores malformed and out-of-range chart clicks', async () => {
    const screen = await renderTreeCutoffDialog({
      cutoffPoints: [
        { clusterCount: 2, cutoffDistance: 0 },
        { clusterCount: 1, cutoffDistance: 1 },
      ],
      integerNodeHeights: true,
      maxDistance: 1,
      onApply: vi.fn(),
    });
    const chart = await getChart(screen);

    chart.trigger('click', null);
    triggerChartClick(chart, ['invalid', 2]);
    triggerChartClick(chart, { xAxis: 'not-numeric' });
    triggerChartClick(chart, { other: 'not a cutoff coordinate' });
    triggerChartClick(chart, [2, 1]);

    await expect.element(screen.getByRole('combobox', { name: 'Cut-off distance' })).toHaveTextContent('0');
  });

  it('disables applying after the selected cutoff is cleared', async () => {
    const screen = await renderTreeCutoffDialog({
      cutoffPoints: [
        { clusterCount: 2, cutoffDistance: 0 },
        { clusterCount: 1, cutoffDistance: 1 },
      ],
      integerNodeHeights: true,
      maxDistance: 1,
      onApply: vi.fn(),
    });

    await userEvent.click(screen.getByRole('button', { name: 'Clear selection' }).element());

    await expect.element(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
  });

  it('clears the active tree cutoff grouping from the dialog', async () => {
    const screen = await renderTreeCutoffDialog({
      cutoffPoints: [
        { clusterCount: 2, cutoffDistance: 0 },
        { clusterCount: 1, cutoffDistance: 1 },
      ],
      initialCutoffDistance: 1,
      integerNodeHeights: true,
      maxDistance: 1,
      onApply: vi.fn(),
    });
    const dashboardStore = getActiveDashboardStore();
    dashboardStore.setState({
      stratification: {
        caseIdColors: {},
        colorForIsMissing: '#000000',
        mode: STRATIFICATION_MODE.TREE_CUTOFF,
        treeCutoffDistance: 1,
      },
    });

    await userEvent.click(screen.getByRole('button', { name: 'Clear' }).element());

    expect(dashboardStore.getState().stratification).toBeNull();
    await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
  });

  it('disables applying when the dialog is opened without input data', async () => {
    const screen = await renderTreeCutoffDialog();

    await expect.element(screen.getByRole('dialog')).toBeVisible();
    await expect.element(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
  });
});
