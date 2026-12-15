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

const renderFractionalCutoff = async (onApply: TreeCutoffDialogOpenProps['onApply']) => await renderTreeCutoffDialog({
  cutoffPoints: [
    { clusterCount: 2, cutoffDistance: 0 },
    { clusterCount: 1, cutoffDistance: 0.3 },
  ],
  integerNodeHeights: false,
  isIntegerDistance: false,
  maxDistance: 0.3,
  onApply,
});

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

describe('TreeCutoffDialog', () => {
  it('lets the user enter a cutoff and apply the tree grouping', async () => {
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

    await screen.getByRole('textbox', { name: 'Cut-off distance' }).fill('1');
    await screen.getByRole('button', { name: /^Apply/ }).click();

    expect(onApply).toHaveBeenCalledWith(1);
    await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
  });

  it('applies the cutoff when Enter is pressed in the form', async () => {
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

    await screen.getByRole('textbox', { name: 'Cut-off distance' }).fill('1');
    await userEvent.keyboard('{Enter}');

    expect(onApply).toHaveBeenCalledWith(1);
    await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
  });

  it('rejects form submission when the cutoff input is missing', async () => {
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
    const input = screen.getByRole('textbox', { name: 'Cut-off distance' }).element();
    const form = input.closest('form');
    if (!form) {
      throw new Error('Expected the cutoff field to be inside a form');
    }
    input.remove();

    form.requestSubmit();

    await expect.element(screen.getByRole('alert')).toBeVisible();
    expect(onApply).not.toHaveBeenCalled();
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
    await expect.element(screen.getByRole('textbox', { name: 'Cut-off distance' })).toBeDisabled();
    await expect.element(screen.getByRole('img', { name: 'Number of clusters by cut-off distance' })).toBeVisible();
    expect((await getChart(screen)).getOption()).toMatchObject({
      series: [{ data: [] }],
      xAxis: [{ splitLine: { show: false } }],
      yAxis: [{ splitLine: { show: true } }],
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

    await expect.element(screen.getByRole('textbox', { name: 'Cut-off distance' })).not.toHaveValue('1');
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

    await expect.element(screen.getByRole('textbox', { name: 'Cut-off distance' })).toHaveValue(String(initialCutoffDistance).replace('.', ','));
  });

  it('labels the stored-distance cap on the distance axis', async () => {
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

    await expect.element(screen.getByRole('textbox', { name: 'Cut-off distance' })).toHaveValue('5');

    const chartOption = chart.getOption() as {
      xAxis: Array<{ axisLabel: { formatter: (distance: number) => string } }>;
    };
    expect(chartOption.xAxis[0].axisLabel.formatter(5)).toBe('≥ 5');
  });

  it.each([
    {
      expectedGraphData: [[0, 4], [1, 3], [2, 3], [3, 1], [4, 1]],
      initialClusterCount: 4,
      integerNodeHeights: true,
      kind: 'integer',
      maxDistance: 4,
      points: [
        { clusterCount: 4, cutoffDistance: 0 },
        { clusterCount: 3, cutoffDistance: 2 },
        { clusterCount: 1, cutoffDistance: 4 },
      ],
      selectedClusterCount: 3,
      selectedDistance: 1,
      sliderKey: '{ArrowRight}',
    },
    {
      expectedGraphData: [[0, 4], [0.25, 3], [0.5, 3], [1.25, 1], [2, 1]],
      initialClusterCount: 4,
      integerNodeHeights: false,
      kind: 'fractional',
      maxDistance: 2,
      points: [
        { clusterCount: 4, cutoffDistance: 0 },
        { clusterCount: 3, cutoffDistance: 0.5 },
        { clusterCount: 1, cutoffDistance: 2 },
      ],
      selectedClusterCount: 1,
      selectedDistance: 2,
      sliderKey: '{End}',
    },
  ])('keeps the chart fixed when selecting a cutoff for $kind node heights', async ({
    expectedGraphData,
    initialClusterCount,
    integerNodeHeights,
    maxDistance,
    points,
    selectedClusterCount,
    selectedDistance,
    sliderKey,
  }) => {
    const onApply = vi.fn();
    const screen = await renderTreeCutoffDialog({
      cutoffPoints: points,
      integerNodeHeights,
      isIntegerDistance: integerNodeHeights,
      maxDistance,
      onApply,
    });

    const chart = await getChart(screen);
    const numberField = screen.getByRole('textbox', { name: 'Cut-off distance' });
    const slider = screen.getByRole('slider', { name: 'Value' });
    expect(screen.getByRole('combobox', { name: 'Cut-off distance' }).elements()).toHaveLength(0);
    expect(chart.getDom().compareDocumentPosition(numberField.element())).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    await expect.element(screen.getByText(`${initialClusterCount} clusters`)).toBeVisible();
    const initialChart = chart.getOption();
    expect(initialChart).toMatchObject({
      series: [{
        data: expectedGraphData,
        type: integerNodeHeights ? 'bar' : 'line',
      }],
      xAxis: [{
        axisLabel: { hideOverlap: false },
        interval: integerNodeHeights ? 1 : undefined,
      }],
    });

    slider.element().focus();
    await userEvent.keyboard(sliderKey);
    await expect.element(numberField).toHaveValue(String(selectedDistance));
    await expect.element(screen.getByText(`${selectedClusterCount} clusters`)).toBeVisible();
    expect(chart.getOption()).toEqual(initialChart);

    await screen.getByRole('button', { name: /^Apply/ }).click();
    expect(onApply).toHaveBeenCalledWith(selectedDistance);
  });

  it('applies an exact typed cutoff without snapping to a slider step', async () => {
    const onApply = vi.fn();
    const screen = await renderFractionalCutoff(onApply);

    await screen.getByRole('textbox', { name: 'Cut-off distance' }).fill('0.275');
    await userEvent.tab();
    await expect.element(screen.getByText('1 clusters')).toBeVisible();
    await screen.getByRole('button', { name: /^Apply/ }).click();

    await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
    expect(onApply).toHaveBeenCalledWith(0.275);
  });

  it.each([
    { expectedError: 'Should be greater or equal to 0', value: '-0.01' },
    { expectedError: 'Should be lower or equal to 0.3', value: '0.31' },
  ])('rejects a typed cutoff of $value outside the slider range', async ({ expectedError, value }) => {
    const onApply = vi.fn();
    const screen = await renderFractionalCutoff(onApply);

    await screen.getByRole('textbox', { name: 'Cut-off distance' }).fill(value);
    await userEvent.tab();
    await screen.getByRole('button', { name: /^Apply/ }).click();

    await expect.element(screen.getByText(expectedError)).toBeVisible();
    expect(onApply).not.toHaveBeenCalled();
  });

  it('renders the fixed chart across adjacent floating-point heights', async () => {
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

    const chart = await getChart(screen);
    expect(chart.getOption()).toMatchObject({
      series: [{ data: [[0, 3], [0.5, 2], [1, 2], [adjacentDistance, 1]] }],
    });
  });

  it('keeps an out-of-range restored cutoff out of the chart data', async () => {
    const screen = await renderTreeCutoffDialog({
      cutoffPoints: [
        { clusterCount: 2, cutoffDistance: 0 },
        { clusterCount: 1, cutoffDistance: 1 },
      ],
      initialCutoffDistance: 1.5,
      integerNodeHeights: true,
      maxDistance: 1,
      onApply: vi.fn(),
    });

    expect((await getChart(screen)).getOption()).toMatchObject({
      series: [{ data: [[0, 2], [1, 1]] }],
    });
  });

  it('keeps decimal midpoint data in the fixed chart', async () => {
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

    await expect.element(screen.getByRole('textbox', { name: 'Cut-off distance' })).toHaveValue(String(selectedDistance).replace('.', ','));
    await expect.element(screen.getByText(`${selectedDistance === 1 ? '2' : '1'} clusters`)).toBeVisible();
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

    await expect.element(screen.getByRole('textbox', { name: 'Cut-off distance' })).toHaveValue('0');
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

    await screen.getByTestId('NumberField').hover();
    await userEvent.click(screen.getByRole('button', { name: 'Clear text field' }).element());

    await expect.element(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
  });

  it.each([
    { cutoffDistance: 0 },
    { cutoffDistance: 1 },
  ])('clears the active tree cutoff grouping at distance $cutoffDistance', async ({ cutoffDistance }) => {
    const screen = await renderTreeCutoffDialog({
      cutoffPoints: [
        { clusterCount: 2, cutoffDistance: 0 },
        { clusterCount: 1, cutoffDistance: 1 },
      ],
      initialCutoffDistance: cutoffDistance,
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
        treeCutoffDistance: cutoffDistance,
      },
    });

    await expect.element(screen.getByRole('button', { name: 'Clear' })).toBeVisible();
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
