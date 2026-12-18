import {
  CaseDbColType,
  CaseDbSeqDistanceType,
} from '@gen-epix/api-casedb';
import type {
  CaseDbCase,
  CaseDbCol,
  CaseDbCompleteCaseType,
  CaseDbGeneticDistanceProtocol,
  CaseDbRefCol,
  CaseDbTreeAlgorithm,
} from '@gen-epix/api-casedb';
import { Subject } from '@gen-epix/ui-core/classes/Subject';
import { mockApiRequest } from '@gen-epix/ui-client-common/test/lib';
import { DependencyContainerUtil } from '@gen-epix/ui-client-common/utils/DependencyContainerUtil';
import { TableUtil } from '@gen-epix/ui-client-common/utils/TableUtil';
import { QueryClientService } from '@gen-epix/ui-client-common/classes/services/QueryClientService';
import { container } from 'tsyringe';
import { ErrorBoundary } from 'react-error-boundary';
import type { FallbackProps } from 'react-error-boundary';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { userEvent } from 'vitest/browser';
import { getInstanceByDom } from 'echarts/core';

import { EventBusService } from '../../../classes/services/EventBusService';
import { DASHBOARD_COMPONENT_NAME } from '../../../constants/dashboard.constants';
import type { CaseDbConfig } from '../../../models/config.models';
import { STRATIFICATION_MODE } from '../../../models/stratification.models';
import type {
  TreeWidgetData,
  TreeWidgetDataPersistable,
} from '../../../models/dashboard.models';
import { TreeWidgetUtil } from '../../../utils/TreeWidgetUtil/TreeWidgetUtil';
import type {
  Highlighting,
  LineListRangeSubjectValue,
  LinkedScrollSubjectValue,
} from '../../../models/case-db.models';
import { DashboardStoreContext } from '../../../stores/dashboardStore/dashboardStoreContext';
import { createDashboardStore } from '../../../stores/dashboardStore/dashboardStore';
import { UserProfileStoreContext } from '../../../stores/userProfileStore/userProfileStoreContext';
import { createUserProfileStore } from '../../../stores/userProfileStore/userProfileStore';
import {
  clearDashboardStorage,
  createDashboardCase,
  createDashboardCompleteCaseType,
  mockDashboardApi,
} from '../../../test/fixtures/dashboard';
import { COMPLETE_CASE_TYPE_TEXT_COL_ID } from '../../../test/fixtures/completeCaseType';
import { renderComponent } from '../../../test/lib';
import { DashboardContext } from '../Dashboard/context/DashboardContext';
import type { CaseInfoDialogOpenProps } from '../CaseInfoDialog';
import type { DashboardContextValue } from '../Dashboard/context/DashboardContext';

import { TreeWidget } from './TreeWidget';

const STORAGE_NAME_POST_FIX_PREFIX = 'tree-widget-test';
const TREE_PATH = '/v1/calculate/phylogenetic_tree';
const SNP_COL_ID = 'col-gd-snp';
const MLVA_COL_ID = 'col-gd-mlva';
const SNP_COL_LABEL = 'SNP distance';
const MLVA_COL_LABEL = 'MLVA distance';
const SNP_PROTOCOL_NAME = 'SNP protocol';
const MLVA_PROTOCOL_NAME = 'MLVA protocol';
const NJ_ALGORITHM_NAME = 'NJ algorithm';
const UPGMA_ALGORITHM_NAME = 'UPGMA algorithm';
const VALID_NEWICK = '(row-a:1,row-b:2);';
const EMPTY_NEWICK = '();';
const NESTED_NEWICK = '((row-a:1,row-b:1)clade-ab:1,row-c:2);';
const FILTERABLE_TREE_NEWICK = '(((row-a:1,row-b:1)clade-ab:1,row-c:2)clade-abc:1,row-d:3);';
const TREE_FIGURE_NAME = `Figure of a phylogenetic tree belonging to ${SNP_COL_LABEL}. Generated using ${SNP_PROTOCOL_NAME} and ${NJ_ALGORITHM_NAME}.`;
const MLVA_TREE_FIGURE_NAME = `Figure of a phylogenetic tree belonging to ${MLVA_COL_LABEL}. Generated using ${MLVA_PROTOCOL_NAME} and ${UPGMA_ALGORITHM_NAME}.`;
const SNP_CONFIGURATION_LABEL = `${SNP_PROTOCOL_NAME} - ${NJ_ALGORITHM_NAME}`;
const MLVA_CONFIGURATION_LABEL = `${MLVA_PROTOCOL_NAME} - ${UPGMA_ALGORITHM_NAME}`;
const TWO_CASES = [createDashboardCase({ content: {}, id: 'row-a' }), createDashboardCase({ content: {}, id: 'row-b' })];
const THREE_CASES = [...TWO_CASES, createDashboardCase({ content: {}, id: 'row-c' })];
const FOUR_CASES = [...THREE_CASES, createDashboardCase({ content: {}, id: 'row-d' })];

const createTreeAlgorithm = (code: string, isUltrametric = false): CaseDbTreeAlgorithm => ({
  code,
  id: `tree-algorithm-${code}`,
  is_ultrametric: isUltrametric,
  name: `${code} algorithm`,
  seqdb_tree_algorithm_id: `seqdb-tree-algorithm-${code}`,
  tree_algorithm_class_id: `tree-algorithm-class-${code}`,
} as CaseDbTreeAlgorithm);

const createTreeCompleteCaseType = (props: Partial<CaseDbCompleteCaseType['props']> = {}, isUltrametric = false, isIntegerDistance = true): CaseDbCompleteCaseType => {
  const baseCaseType = createDashboardCompleteCaseType({ props: { read_max_n_cases: 1000, read_max_tree_size: 100, ...props } });
  const dimId = baseCaseType.ordered_dim_ids[0];
  const refDimId = baseCaseType.dims[dimId].ref_dim_id;
  const createGeneticDistanceCol = (id: string, label: string, refColId: string, treeAlgorithmCode: string): CaseDbCol => ({
    case_type_id: baseCaseType.id,
    code: id,
    dim_id: dimId,
    id,
    label,
    rank: 2,
    ref_col_id: refColId,
    tree_algorithm_codes: [treeAlgorithmCode],
  } as CaseDbCol);
  const snpCol = createGeneticDistanceCol(SNP_COL_ID, SNP_COL_LABEL, 'ref-col-gd-snp', 'NJ');
  const mlvaCol = createGeneticDistanceCol(MLVA_COL_ID, MLVA_COL_LABEL, 'ref-col-gd-mlva', 'UPGMA');
  const refCols: Record<string, CaseDbRefCol> = {
    ...baseCaseType.ref_cols,
    'ref-col-gd-mlva': { code: 'gd_mlva', col_type: CaseDbColType.GENETIC_DISTANCE, genetic_distance_protocol_id: 'gdp-mlva', label: MLVA_COL_LABEL, ref_dim_id: refDimId },
    'ref-col-gd-snp': { code: 'gd_snp', col_type: CaseDbColType.GENETIC_DISTANCE, genetic_distance_protocol_id: 'gdp-snp', label: SNP_COL_LABEL, ref_dim_id: refDimId },
  };
  const snpProtocol: CaseDbGeneticDistanceProtocol = {
    id: 'gdp-snp',
    min_scale_unit: 1,
    name: SNP_PROTOCOL_NAME,
    seqdb_is_integer_distance: isIntegerDistance,
    seqdb_max_stored_distance: 5,
    seqdb_seq_distance_protocol_id: 'seqdb-protocol-snp',
    seqdb_seq_distance_type: CaseDbSeqDistanceType.SNP_HAMMING,
  };
  const mlvaProtocol: CaseDbGeneticDistanceProtocol = {
    id: 'gdp-mlva',
    min_scale_unit: 1,
    name: MLVA_PROTOCOL_NAME,
    seqdb_is_integer_distance: true,
    seqdb_max_stored_distance: 5,
    seqdb_seq_distance_protocol_id: 'seqdb-protocol-mlva',
    seqdb_seq_distance_type: CaseDbSeqDistanceType.MLVA_HAMMING,
  };
  const treeAlgorithms: Record<string, CaseDbTreeAlgorithm> = {
    NJ: createTreeAlgorithm('NJ', isUltrametric),
    UPGMA: createTreeAlgorithm('UPGMA'),
  };

  return createDashboardCompleteCaseType({
    // Built from an ordered array because lint sorts object literal keys; the default tree is the first genetic-distance col.
    cols: Object.fromEntries([...Object.entries(baseCaseType.cols), [SNP_COL_ID, snpCol], [MLVA_COL_ID, mlvaCol]]),
    genetic_distance_protocols: { 'gdp-mlva': mlvaProtocol, 'gdp-snp': snpProtocol },
    ordered_col_ids: [...baseCaseType.ordered_col_ids, SNP_COL_ID, MLVA_COL_ID],
    ordered_col_ids_by_dim: { ...baseCaseType.ordered_col_ids_by_dim, [dimId]: [...baseCaseType.ordered_col_ids, SNP_COL_ID, MLVA_COL_ID] },
    props: { read_max_n_cases: 1000, read_max_tree_size: 100, ...props },
    ref_cols: refCols,
    tree_algorithms: treeAlgorithms,
  });
};

const createDashboardContextValue = (): DashboardContextValue => ({
  highlight: vi.fn(),
  highlightSubject: new Subject<Highlighting>({ caseIds: [], origin: null }),
  lineListRangeSubject: new Subject<LineListRangeSubjectValue>(),
  linkedScrollSubject: new Subject<LinkedScrollSubjectValue>(),
  reset: vi.fn(),
});

let activeDashboardStore: ReturnType<typeof createDashboardStore> | undefined;
let storageCounter = 0;
let requestBodies: Record<string, unknown>[];

const seedTextColumn = (dashboardStore: ReturnType<typeof createDashboardStore>) => {
  const columns = [
    TableUtil.createTextColumn<CaseDbCase, CaseDbCompleteCaseType>({ id: COMPLETE_CASE_TYPE_TEXT_COL_ID as keyof CaseDbCase, name: 'Text' }),
  ];
  dashboardStore.getState().setColumns(columns);
  dashboardStore.getState().setColumnVisualSettingsUncondensed(TableUtil.createInitialVisualColumnSettings(columns));
};

type TreeResponder = (body: Record<string, unknown>) => Promise<Response> | Response;

const defaultTreeResponder: TreeResponder = (body) => {
  const protocolId = body.genetic_distance_col_id === MLVA_COL_ID ? 'gdp-mlva' : 'gdp-snp';
  return Response.json({ newick_repr: VALID_NEWICK, protocol_id: protocolId });
};

const yieldToEventLoop = async () => new Promise<void>((resolve) => {
  const channel = new MessageChannel();
  channel.port1.onmessage = () => {
    channel.port1.close();
    resolve();
  };
  channel.port2.postMessage(null);
});

const findMenuItemByLabel = (itemLabel: string): HTMLElement | undefined => Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]'))
  .find((item) => item.textContent?.trim() === itemLabel);

const openTreeMenuItemBySweep = async (canvas: HTMLCanvasElement, itemLabel: string): Promise<HTMLElement> => {
  const rect = canvas.getBoundingClientRect();
  const sweepStepPx = 3;

  for (let clientY = rect.top + 1; clientY < rect.bottom; clientY += sweepStepPx) {
    for (let clientX = rect.left + 1; clientX < rect.right; clientX += sweepStepPx) {
      canvas.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX, clientY }));
      await yieldToEventLoop();
      const menuItem = findMenuItemByLabel(itemLabel);
      if (menuItem) {
        return menuItem;
      }
    }
  }
  const availableMenuItems = Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]'))
    .map(menuItem => menuItem.textContent?.trim());
  throw new Error(`Menu item "${itemLabel}" was not reached by clicking the tree. Available: ${availableMenuItems.join(', ')}`);
};

const renderErrorFallback = ({ error }: FallbackProps) => (
  <div>
    {(error as Error).message}
  </div>
);

type RenderTreeWidgetOptions = {
  cases?: CaseDbCase[];
  completeCaseType?: CaseDbCompleteCaseType;
  treeResponder?: TreeResponder;
  widgetData?: Partial<TreeWidgetData>;
  widgetDataPersistable?: Partial<TreeWidgetDataPersistable>;
};

const renderTreeWidget = async ({
  cases = TWO_CASES,
  completeCaseType = createTreeCompleteCaseType(),
  treeResponder = defaultTreeResponder,
  widgetData = {},
  widgetDataPersistable = {},
}: RenderTreeWidgetOptions = {}) => {
  const config = DependencyContainerUtil.resolveConfig<CaseDbConfig>();
  const userProfileStore = createUserProfileStore(config);
  storageCounter += 1;
  const storageNamePostFix = `${STORAGE_NAME_POST_FIX_PREFIX}-${storageCounter}`;
  const dashboardStore = createDashboardStore({
    caseSetId: 'case-set-1',
    completeCaseType,
    config,
    idSelectorCallback: (row) => row.id,
    storageNamePostFix,
    storageVersion: 1,
  });
  activeDashboardStore = dashboardStore;
  seedTextColumn(dashboardStore);

  requestBodies = [];
  mockDashboardApi(completeCaseType);
  mockApiRequest('POST', '/v1/retrieve/case_ids_by_query', () => Response.json({ case_ids: cases.map((caseItem) => caseItem.id), is_max_results_exceeded: false }));
  mockApiRequest('POST', '/v1/retrieve/cases_by_ids', () => Response.json(cases));
  mockApiRequest('POST', TREE_PATH, async (request) => {
    const body = await request.json() as Record<string, unknown>;
    requestBodies.push(body);
    return treeResponder(body);
  });

  dashboardStore.getState().updateWidgetData<TreeWidgetData>(DASHBOARD_COMPONENT_NAME.TREE, widgetData);
  dashboardStore.getState().updateWidgetDataPersistable<TreeWidgetDataPersistable>(DASHBOARD_COMPONENT_NAME.TREE, widgetDataPersistable);
  dashboardStore.setState({ globalAbortSignal: new AbortController().signal });
  await dashboardStore.getState().fetchData();

  const dashboardContext = createDashboardContextValue();
  const screen = await renderComponent(
    <UserProfileStoreContext value={userProfileStore}>
      <DashboardStoreContext value={dashboardStore}>
        <DashboardContext value={dashboardContext}>
          <div style={{ height: 600, width: 800 }}>
            <ErrorBoundary
              fallbackRender={renderErrorFallback}
            >
              <TreeWidget />
            </ErrorBoundary>
          </div>
        </DashboardContext>
      </DashboardStoreContext>
    </UserProfileStoreContext>,
  );
  return { dashboardContext, dashboardStore, screen, storageNamePostFix };
};

describe('TreeWidget', () => {
  beforeEach(() => {
    clearDashboardStorage();
  });

  afterEach(() => {
    activeDashboardStore?.getState().destroy();
    activeDashboardStore = undefined;
    container.resolve(QueryClientService).queryClient.clear();
    clearDashboardStorage();
    for (let index = 1; index <= storageCounter; index += 1) {
      const storageNamePostFix = `${STORAGE_NAME_POST_FIX_PREFIX}-${index}`;
      localStorage.removeItem(`GENEPIX-TableStore-${storageNamePostFix}`);
      localStorage.removeItem(`GENEPIX-TableStore-epiDashboardStoreLoader-${storageNamePostFix}`);
    }
  });

  it('renders the phylogenetic tree for the default configuration', async () => {
    const { screen } = await renderTreeWidget();

    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();
    await expect.element(screen.getByRole('heading', { name: 'Tree' })).toBeInTheDocument();
    await expect.element(screen.getByRole('button', { name: SNP_CONFIGURATION_LABEL })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cut tree at distance X' }).element().querySelector('svg')).not.toBeNull();
    expect(requestBodies).toEqual([
      expect.objectContaining({
        case_ids: ['row-a', 'row-b'],
        genetic_distance_col_id: SNP_COL_ID,
        tree_algorithm_code: 'NJ',
      }),
    ]);
  });

  it('disables the cutoff action for a non-ultrametric tree algorithm', async () => {
    const { screen } = await renderTreeWidget();
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();

    await expect.element(screen.getByRole('button', { name: 'Cut tree at distance X' })).toBeDisabled();
  });

  it.each([
    { chartType: 'bar', isIntegerDistance: true },
    { chartType: 'line', isIntegerDistance: false },
  ])('shows a $chartType chart and applies the selected tree grouping', async ({ chartType, isIntegerDistance }) => {
    const { dashboardStore, screen } = await renderTreeWidget({
      cases: THREE_CASES,
      completeCaseType: createTreeCompleteCaseType({}, true, isIntegerDistance),
      treeResponder: () => Response.json({ newick_repr: NESTED_NEWICK, protocol_id: 'gdp-snp' }),
    });
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Cut tree at distance X' }).element());

    await expect.element(screen.getByRole('dialog')).toBeVisible();
    const chart = screen.getByRole('img', { name: 'Number of clusters by cut-off distance' });
    await expect.element(chart).toBeVisible();
    await expect.poll(() => {
      const chartElement = chart.element().querySelector<HTMLElement>('[_echarts_instance_]');
      return chartElement ? getInstanceByDom(chartElement)?.getOption().series : undefined;
    }).toMatchObject([{ type: chartType }]);
    expect(screen.getByRole('slider').elements()).toHaveLength(1);
    await screen.getByRole('textbox', { name: 'Cut-off distance' }).fill('2');
    await screen.getByRole('button', { name: /^Apply/ }).click();

    expect(dashboardStore.getState().stratification).toMatchObject({
      mode: STRATIFICATION_MODE.TREE_CUTOFF,
      treeCutoffDistance: 2,
    });
    expect(dashboardStore.getState().stratification.legendaItems.map(item => item.caseIds)).toEqual([['row-a', 'row-b']]);
    expect(dashboardStore.getState().stratification.caseIdColors).not.toHaveProperty('row-c');
    await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
  });

  it('excludes zero-branch singleton leaves when cutting at distance 19 of 20', async () => {
    const cases = [
      ...FOUR_CASES,
      createDashboardCase({ content: {}, id: 'row-e' }),
    ];
    const { dashboardStore, screen } = await renderTreeWidget({
      cases,
      completeCaseType: createTreeCompleteCaseType({}, true),
      treeResponder: () => Response.json({
        newick_repr: '((row-a:20,row-b:20)clade-ab:0,(row-c:1,row-d:1)clade-cd:19,row-e:20);',
        protocol_id: 'gdp-snp',
      }),
    });

    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cut tree at distance X' }).element());
    await screen.getByRole('textbox', { name: 'Cut-off distance' }).fill('19');
    await screen.getByRole('button', { name: /^Apply/ }).click();

    expect(dashboardStore.getState().stratification).toMatchObject({
      mode: STRATIFICATION_MODE.TREE_CUTOFF,
      treeCutoffDistance: 19,
    });
    expect(dashboardStore.getState().stratification.legendaItems.map(item => item.caseIds)).toEqual([['row-c', 'row-d']]);
    ['row-a', 'row-b', 'row-e'].forEach(caseId => {
      expect(dashboardStore.getState().stratification.caseIdColors).not.toHaveProperty(caseId);
    });
  });

  it('does not render a separate label for the active tree cut-off', async () => {
    const cutoffDistance = 1.25;
    const { dashboardStore, screen } = await renderTreeWidget({
      cases: THREE_CASES,
      completeCaseType: createTreeCompleteCaseType({}, true, false),
      treeResponder: () => Response.json({ newick_repr: NESTED_NEWICK, protocol_id: 'gdp-snp' }),
    });
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();
    const canvas = screen.getByRole('figure', { name: TREE_FIGURE_NAME }).element() as HTMLCanvasElement;
    const context = canvas.getContext('2d');

    if (!context) {
      throw new Error('Expected the tree canvas to expose a 2D rendering context.');
    }

    const fillTextSpy = vi.spyOn(context, 'fillText');

    try {
      await userEvent.click(screen.getByRole('button', { name: 'Cut tree at distance X' }).element());
      await screen.getByRole('textbox', { name: 'Cut-off distance' }).fill(String(cutoffDistance));
      fillTextSpy.mockClear();
      await screen.getByRole('button', { name: /^Apply/ }).click();

      expect(dashboardStore.getState().stratification).toMatchObject({
        mode: STRATIFICATION_MODE.TREE_CUTOFF,
        treeCutoffDistance: cutoffDistance,
      });
      await vi.waitFor(() => {
        expect(fillTextSpy).toHaveBeenCalled();
      });
      expect(fillTextSpy).not.toHaveBeenCalledWith(String(cutoffDistance), expect.any(Number), expect.any(Number));
    } finally {
      fillTextSpy.mockRestore();
    }
  });

  it('labels the sequence distance cap in the cutoff menu', async () => {
    const cases = [
      ...THREE_CASES,
      createDashboardCase({ content: {}, id: 'row-d' }),
    ];
    const { screen } = await renderTreeWidget({
      cases,
      completeCaseType: createTreeCompleteCaseType({}, true),
      treeResponder: () => Response.json({
        newick_repr: '((row-a:1,row-b:1)clade-ab:4,(row-c:1,row-d:1)clade-cd:4);',
        protocol_id: 'gdp-snp',
      }),
    });
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Cut tree at distance X' }).element());
    await expect.element(screen.getByRole('slider', { name: 'Value' })).toHaveAttribute('aria-valuemax', '5');
  });

  it('keeps the cutoff selected and updates the cluster count for the filtered subtree', async () => {
    const { dashboardStore, screen } = await renderTreeWidget({
      cases: FOUR_CASES,
      completeCaseType: createTreeCompleteCaseType({}, true),
      treeResponder: () => Response.json({ newick_repr: FILTERABLE_TREE_NEWICK, protocol_id: 'gdp-snp' }),
    });
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Cut tree at distance X' }).element());
    await screen.getByRole('textbox', { name: 'Cut-off distance' }).fill('2');
    await screen.getByRole('button', { name: /^Apply/ }).click();

    expect(dashboardStore.getState().stratification).toMatchObject({
      mode: STRATIFICATION_MODE.TREE_CUTOFF,
      treeCutoffDistance: 2,
    });
    expect(dashboardStore.getState().stratification.legendaItems.map(item => item.caseIds)).toEqual([['row-a', 'row-b', 'row-c']]);
    expect(dashboardStore.getState().stratification.caseIdColors).not.toHaveProperty('row-d');

    await dashboardStore.getState().addTreeFilter('clade-abc');

    expect(dashboardStore.getState().stratification).toMatchObject({
      mode: STRATIFICATION_MODE.TREE_CUTOFF,
      treeCutoffDistance: 2,
    });
    expect(dashboardStore.getState().stratification.legendaItems.map(item => item.caseIds)).toEqual([['row-a', 'row-b']]);
    expect(dashboardStore.getState().stratification.caseIdColors).not.toHaveProperty('row-c');
    await userEvent.click(screen.getByRole('button', { name: 'Cut tree at distance X' }).element());

    await expect.element(screen.getByRole('textbox', { name: 'Cut-off distance' })).toHaveValue('2');
    await expect.element(screen.getByText('1 clusters')).toBeVisible();
  });

  it('shows the loading spinner while the tree is being generated', async () => {
    let releaseTree: (response: Response) => void = () => undefined;
    const pendingTree = new Promise<Response>((resolve) => {
      releaseTree = resolve;
    });
    const { screen } = await renderTreeWidget({
      treeResponder: async () => pendingTree,
    });

    await expect.element(screen.getByRole('status').getByText('Loading')).toBeInTheDocument();

    releaseTree(Response.json({ newick_repr: VALID_NEWICK, protocol_id: 'gdp-snp' }));

    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();
  });

  it('shows a notice when there are not enough sequences for a tree', async () => {
    const { screen } = await renderTreeWidget({ cases: [TWO_CASES[0]] });

    await expect.element(screen.getByText('not enough sequences', { exact: false })).toBeInTheDocument();
    expect(requestBodies).toHaveLength(0);
  });

  it('shows a notice when the tree could not be generated', async () => {
    const { screen } = await renderTreeWidget({
      treeResponder: () => Response.json({ newick_repr: EMPTY_NEWICK, protocol_id: 'gdp-snp' }),
    });

    await expect.element(screen.getByText('could not be generated', { exact: false })).toBeInTheDocument();
  });

  it('shows a notice with a refine filters action when there are too many cases', async () => {
    const { screen } = await renderTreeWidget({
      completeCaseType: createTreeCompleteCaseType({ read_max_tree_size: 1 }),
    });
    const openFiltersMenuListener = vi.fn();
    const eventBus = container.resolve(EventBusService);
    eventBus.addEventListener('openFiltersMenu', openFiltersMenuListener);

    await expect.element(screen.getByText('exceeds the maximum allowed number of cases', { exact: false })).toBeInTheDocument();
    expect(requestBodies).toHaveLength(0);

    await userEvent.click(screen.getByRole('button', { name: 'Refine filters' }).element());
    expect(openFiltersMenuListener).toHaveBeenCalledTimes(1);
    eventBus.removeEventListener('openFiltersMenu', openFiltersMenuListener);
  });

  it('shows the unavailable state when the tree request fails', async () => {
    const { screen } = await renderTreeWidget({
      treeResponder: () => new Response('server error', { status: 500 }),
    });

    await vi.waitFor(() => {
      expect(requestBodies).toHaveLength(1);
    });
    await expect.poll(() => document.querySelector('[role="figure"]')).toBeNull();
    await expect.element(screen.getByRole('button', { name: SNP_CONFIGURATION_LABEL })).toBeInTheDocument();
  });

  it('shows the widget without a tree configuration when no tree algorithms are available', async () => {
    const { screen } = await renderTreeWidget({
      completeCaseType: createDashboardCompleteCaseType(),
    });

    await expect.element(screen.getByRole('heading', { name: 'Tree' })).toBeInTheDocument();
    expect(requestBodies).toHaveLength(0);
  });

  it('switches the tree configuration through the data menu', async () => {
    const { dashboardContext, screen } = await renderTreeWidget();

    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();
    await expect.element(screen.getByRole('heading', { name: 'Tree' })).toBeInTheDocument();
    const linkedScrollListener = vi.fn<(value: LinkedScrollSubjectValue) => void>();
    const unsubscribeLinkedScroll = dashboardContext.linkedScrollSubject.subscribe(linkedScrollListener);
    await userEvent.click(screen.getByRole('button', { name: SNP_CONFIGURATION_LABEL }).element());
    await userEvent.click(screen.getByRole('menuitem', { name: MLVA_CONFIGURATION_LABEL }).element());

    await expect.element(screen.getByRole('figure', { name: MLVA_TREE_FIGURE_NAME })).toBeInTheDocument();
    expect(linkedScrollListener.mock.calls.some(([value]) => value.position === 0 && value.origin instanceof HTMLElement)).toBe(true);
    unsubscribeLinkedScroll();
    expect(requestBodies.at(-1)).toEqual(expect.objectContaining({
      genetic_distance_col_id: MLVA_COL_ID,
      tree_algorithm_code: 'UPGMA',
    }));
  });

  it('emits download options for the tree and runs the export actions', async () => {
    const { screen } = await renderTreeWidget();
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();

    const eventBus = container.resolve(EventBusService);
    const downloadOptionsListener = vi.fn();
    eventBus.addEventListener('onDownloadOptionsChanged', downloadOptionsListener);
    eventBus.emit('onDownloadOptionsRequested');

    await vi.waitFor(() => {
      const latestPayload = downloadOptionsListener.mock.lastCall?.[0] as { items: { disabled: boolean }[] } | undefined;
      expect(latestPayload?.items.every((item) => !item.disabled)).toBe(true);
    });
    const payload = downloadOptionsListener.mock.lastCall?.[0] as { disabled: boolean; items: { callback: () => void; label: string }[]; zone: string };
    expect(payload.zone).toBe(DASHBOARD_COMPONENT_NAME.TREE);
    expect(payload.disabled).toBe(false);
    expect(payload.items.map((item) => item.label)).toEqual(['Save as Newick', 'Save as JPEG', 'Save as PNG']);

    payload.items[0].callback();
    payload.items[1].callback();
    payload.items[2].callback();

    await screen.unmount();
    expect(downloadOptionsListener).toHaveBeenLastCalledWith(expect.objectContaining({ items: null, zone: DASHBOARD_COMPONENT_NAME.TREE }));
    eventBus.removeEventListener('onDownloadOptionsChanged', downloadOptionsListener);
  });

  it('toggles the link between the tree and the line list', async () => {
    const { screen } = await renderTreeWidget();
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();

    const linkToggle = screen.getByRole('button', { name: /Tree and Line List/ });
    await expect.element(linkToggle).toBeInTheDocument();
    const initialLabel = linkToggle.element().getAttribute('aria-label');
    await userEvent.click(linkToggle.element());

    await expect.poll(() => screen.getByRole('button', { name: /Tree and Line List/ }).element().getAttribute('aria-label')).not.toBe(initialLabel);
  });

  it('unlinks and links the tree through event bus events', async () => {
    const { screen } = await renderTreeWidget();
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();
    const eventBus = container.resolve(EventBusService);

    eventBus.emit('onUnlinkLineListAndTree', { userInitiated: false });
    await expect.element(screen.getByRole('button', { name: 'Link Tree and Line List' })).toBeInTheDocument();

    eventBus.emit('onLinkLineListAndTree');
    await expect.element(screen.getByRole('button', { name: 'Unlink Tree and Line List' })).toBeInTheDocument();
  });

  it('disables the tree filter actions without an active tree filter', async () => {
    const { screen } = await renderTreeWidget();
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();

    await expect.element(screen.getByRole('button', { name: 'Remove tree filter' })).toBeDisabled();
    await expect.element(screen.getByRole('button', { name: 'Change tree filter to nearest ancestor' })).toBeDisabled();
  });

  it('steps out of an active tree filter to the tree root from the primary menu', async () => {
    const { dashboardStore, screen } = await renderTreeWidget();
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();

    await dashboardStore.getState().addTreeFilter('row-a');
    await expect.element(screen.getByRole('button', { name: 'Remove tree filter' })).toBeEnabled();
    await userEvent.click(screen.getByRole('button', { name: 'Change tree filter to nearest ancestor' }).element());

    await expect.element(screen.getByRole('button', { name: 'Remove tree filter' })).toBeDisabled();
    await expect.element(screen.getByRole('button', { name: 'Change tree filter to nearest ancestor' })).toBeDisabled();
  });

  it('removes an active tree filter from the primary menu', async () => {
    const { dashboardStore, screen } = await renderTreeWidget();
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();

    await dashboardStore.getState().addTreeFilter('row-a');
    await expect.element(screen.getByRole('button', { name: 'Remove tree filter' })).toBeEnabled();
    await userEvent.click(screen.getByRole('button', { name: 'Remove tree filter' }).element());

    await expect.element(screen.getByRole('button', { name: 'Remove tree filter' })).toBeDisabled();
  });

  it('forwards highlights from other widgets to the tree without echoing them back', async () => {
    const { dashboardContext, screen } = await renderTreeWidget();
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();

    dashboardContext.highlightSubject.next({ caseIds: ['row-a'], origin: DASHBOARD_COMPONENT_NAME.LINE_LIST });
    dashboardContext.highlightSubject.next({ caseIds: ['row-a'], origin: DASHBOARD_COMPONENT_NAME.TREE });

    expect(dashboardContext.highlight).not.toHaveBeenCalled();
  });

  it('filters to the subtree of an internal node selected on the tree', async () => {
    const { dashboardStore, screen } = await renderTreeWidget({
      cases: THREE_CASES,
      treeResponder: () => Response.json({ newick_repr: NESTED_NEWICK, protocol_id: 'gdp-snp' }),
    });
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();
    const canvas = screen.getByRole('figure', { name: TREE_FIGURE_NAME }).element() as HTMLCanvasElement;

    const zoomInItem = await openTreeMenuItemBySweep(canvas, 'Filter (show only this subtree)');
    zoomInItem.click();

    await expect.element(screen.getByRole('button', { name: 'Remove tree filter' })).toBeEnabled();
    expect(dashboardStore.getState().filters.some((filter) => filter.filterValue === 'clade-ab')).toBe(true);
  }, 120_000);

  it('cuts the tree at the selected internal node height', async () => {
    const { dashboardStore, screen } = await renderTreeWidget({
      cases: THREE_CASES,
      completeCaseType: createTreeCompleteCaseType({}, true),
      treeResponder: () => Response.json({ newick_repr: NESTED_NEWICK, protocol_id: 'gdp-snp' }),
    });
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();
    const canvas = screen.getByRole('figure', { name: TREE_FIGURE_NAME }).element() as HTMLCanvasElement;

    const filterMenuItem = await openTreeMenuItemBySweep(canvas, 'Filter (show only this subtree)');
    const cutoffMenuItem = screen.getByRole('menuitem', { name: /^Cut off here/ }).element();
    expect(cutoffMenuItem.textContent?.trim()).toBe('Cut off here (1)');
    const menuItemLabels = Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]'))
      .map(menuItem => menuItem.textContent?.trim());
    expect(menuItemLabels.indexOf(cutoffMenuItem.textContent?.trim())).toBe(menuItemLabels.indexOf(filterMenuItem.textContent?.trim()) + 1);
    await userEvent.click(cutoffMenuItem);

    expect(dashboardStore.getState().stratification).toMatchObject({
      mode: STRATIFICATION_MODE.TREE_CUTOFF,
      treeCutoffDistance: 1,
    });
    expect(dashboardStore.getState().stratification.legendaItems.map(item => item.caseIds)).toEqual([['row-a', 'row-b']]);
    expect(dashboardStore.getState().stratification.caseIdColors).not.toHaveProperty('row-c');
  }, 120_000);

  it('disables cutting at a node for a non-ultrametric tree algorithm', async () => {
    const { screen } = await renderTreeWidget({
      cases: THREE_CASES,
      treeResponder: () => Response.json({ newick_repr: NESTED_NEWICK, protocol_id: 'gdp-snp' }),
    });
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();
    const canvas = screen.getByRole('figure', { name: TREE_FIGURE_NAME }).element() as HTMLCanvasElement;

    await openTreeMenuItemBySweep(canvas, 'Filter (show only this subtree)');
    const cutoffMenuItem = screen.getByRole('menuitem', { name: /^Cut off here/ }).element();

    expect(cutoffMenuItem.getAttribute('aria-disabled')).toBe('true');
  }, 120_000);

  it('opens the case details from a leaf selected on the tree', async () => {
    const { screen } = await renderTreeWidget({
      cases: THREE_CASES,
      treeResponder: () => Response.json({ newick_repr: NESTED_NEWICK, protocol_id: 'gdp-snp' }),
    });
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();
    const canvas = screen.getByRole('figure', { name: TREE_FIGURE_NAME }).element() as HTMLCanvasElement;
    const eventBus = container.resolve(EventBusService);
    const openCaseInfoListener = vi.fn<(payload: CaseInfoDialogOpenProps) => void>();
    eventBus.addEventListener('openCaseInfoDialog', openCaseInfoListener);

    const showDetailsItem = await openTreeMenuItemBySweep(canvas, 'Show details');
    showDetailsItem.click();

    await vi.waitFor(() => {
      expect(openCaseInfoListener).toHaveBeenCalledOnce();
    });
    expect(openCaseInfoListener.mock.lastCall?.[0].caseId).toMatch(/^row-[abc]$/);
    eventBus.removeEventListener('openCaseInfoDialog', openCaseInfoListener);
  }, 120_000);

  it('sends the genetic distance col of the tree when a leaf is used as reference', async () => {
    const completeCaseType = createTreeCompleteCaseType();
    const seqDistancesRequestBodies: Record<string, unknown>[] = [];
    mockApiRequest('POST', '/v1/retrieve/seq_distances_by_cases', async (request) => {
      seqDistancesRequestBodies.push(await request.json() as Record<string, unknown>);
      return Response.json([]);
    });
    const { screen } = await renderTreeWidget({
      cases: THREE_CASES,
      completeCaseType,
      treeResponder: () => Response.json({ newick_repr: NESTED_NEWICK, protocol_id: 'gdp-snp' }),
    });
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();
    const canvas = screen.getByRole('figure', { name: TREE_FIGURE_NAME }).element() as HTMLCanvasElement;

    const useAsReferenceItem = await openTreeMenuItemBySweep(canvas, 'Use as reference');
    useAsReferenceItem.click();

    await vi.waitFor(() => {
      expect(seqDistancesRequestBodies).toHaveLength(1);
    });
    expect(seqDistancesRequestBodies[0]).toMatchObject({
      case_type_id: completeCaseType.id,
      filter_other_cases: true,
      genetic_distance_col_id: SNP_COL_ID,
    });
    expect((seqDistancesRequestBodies[0].case_ids as string[]).sort()).toEqual(['row-a', 'row-b', 'row-c']);
  }, 120_000);

  it('rounds and left pads the leaf labels to the precision of the edge labels', async () => {
    mockApiRequest('POST', '/v1/retrieve/seq_distances_by_cases', async (request) => {
      const body = await request.json() as { case_ids: string[] };
      return Response.json(body.case_ids.map((caseId) => ({
        distances: Object.fromEntries(body.case_ids.map((otherCaseId) => [otherCaseId, otherCaseId === caseId ? 0 : 0.12345])),
        id: caseId,
      })));
    });
    const { screen } = await renderTreeWidget({
      cases: THREE_CASES,
      treeResponder: () => Response.json({ newick_repr: NESTED_NEWICK, protocol_id: 'gdp-snp' }),
    });
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();
    const canvas = screen.getByRole('figure', { name: TREE_FIGURE_NAME }).element() as HTMLCanvasElement;
    const fillTextSpy = vi.spyOn(CanvasRenderingContext2D.prototype, 'fillText');
    const getDrawnTexts = () => fillTextSpy.mock.calls.map(([text]) => text);

    try {
      const useAsReferenceItem = await openTreeMenuItemBySweep(canvas, 'Use as reference');
      useAsReferenceItem.click();

      await vi.waitFor(() => {
        expect(getDrawnTexts()).toContain('\u2007Ref.');
      });
      expect(getDrawnTexts()).toContain('0.123');
      expect(getDrawnTexts()).not.toContain('0.12345');
    } finally {
      fillTextSpy.mockRestore();
    }
  }, 120_000);

  it('pads the unknown leaf labels to the width of the reference label', async () => {
    mockApiRequest('POST', '/v1/retrieve/seq_distances_by_cases', async (request) => {
      const body = await request.json() as { case_ids: string[] };
      return Response.json(body.case_ids.map((caseId) => ({ distances: {}, id: caseId })));
    });
    const { screen } = await renderTreeWidget({
      cases: THREE_CASES,
      treeResponder: () => Response.json({ newick_repr: NESTED_NEWICK, protocol_id: 'gdp-snp' }),
    });
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();
    const canvas = screen.getByRole('figure', { name: TREE_FIGURE_NAME }).element() as HTMLCanvasElement;
    const fillTextSpy = vi.spyOn(CanvasRenderingContext2D.prototype, 'fillText');
    const getDrawnTexts = () => fillTextSpy.mock.calls.map(([text]) => text);

    try {
      const useAsReferenceItem = await openTreeMenuItemBySweep(canvas, 'Use as reference');
      useAsReferenceItem.click();

      await vi.waitFor(() => {
        expect(getDrawnTexts()).toContain('\u2007\u2007\u2007?');
      });
      expect(getDrawnTexts()).toContain('Ref.');
    } finally {
      fillTextSpy.mockRestore();
    }
  }, 120_000);

  it('removes the leaf labels when the reference is removed', async () => {
    mockApiRequest('POST', '/v1/retrieve/seq_distances_by_cases', async (request) => {
      const body = await request.json() as { case_ids: string[] };
      return Response.json(body.case_ids.map((caseId) => ({ distances: {}, id: caseId })));
    });
    const { screen } = await renderTreeWidget({
      cases: THREE_CASES,
      treeResponder: () => Response.json({ newick_repr: NESTED_NEWICK, protocol_id: 'gdp-snp' }),
    });
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();
    const canvas = screen.getByRole('figure', { name: TREE_FIGURE_NAME }).element() as HTMLCanvasElement;
    const fillTextSpy = vi.spyOn(CanvasRenderingContext2D.prototype, 'fillText');
    const getDrawnTexts = () => fillTextSpy.mock.calls.map(([text]) => text);

    try {
      const useAsReferenceItem = await openTreeMenuItemBySweep(canvas, 'Use as reference');
      useAsReferenceItem.click();
      await vi.waitFor(() => {
        expect(getDrawnTexts()).toContain('Ref.');
      });

      const removeReferenceItem = await openTreeMenuItemBySweep(canvas, 'Remove reference');
      fillTextSpy.mockClear();
      removeReferenceItem.click();

      await vi.waitFor(() => {
        expect(getDrawnTexts().length).toBeGreaterThan(0);
      });
      expect(getDrawnTexts()).not.toContain('Ref.');
      expect(getDrawnTexts()).not.toContain('?');
    } finally {
      fillTextSpy.mockRestore();
    }
  }, 120_000);

  it('shows the unavailable state when the sequence distances of the reference case fail', async () => {
    mockApiRequest('POST', '/v1/retrieve/seq_distances_by_cases', () => new Response('server error', { status: 500 }));
    const { screen } = await renderTreeWidget({
      cases: THREE_CASES,
      treeResponder: () => Response.json({ newick_repr: NESTED_NEWICK, protocol_id: 'gdp-snp' }),
    });
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();
    const canvas = screen.getByRole('figure', { name: TREE_FIGURE_NAME }).element() as HTMLCanvasElement;

    const useAsReferenceItem = await openTreeMenuItemBySweep(canvas, 'Use as reference');
    useAsReferenceItem.click();

    await expect.element(screen.getByText('there was an error retrieving sequence distances for the reference case', { exact: false })).toBeInTheDocument();
    await expect.poll(() => document.querySelector('[role="figure"]')).toBeNull();
  }, 120_000);

  it('unlinks the tree from the line list when the line list gets sorted', async () => {
    const { dashboardStore, screen } = await renderTreeWidget();
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();
    await expect.element(screen.getByRole('button', { name: 'Unlink Tree and Line List' })).toBeInTheDocument();

    await dashboardStore.getState().setSorting(COMPLETE_CASE_TYPE_TEXT_COL_ID, 'asc');

    await expect.element(screen.getByRole('button', { name: 'Link Tree and Line List' })).toBeInTheDocument();
  });

  it('links the tree back to the line list and clears the sorting from the primary menu', async () => {
    const { dashboardStore, screen } = await renderTreeWidget();
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();
    await dashboardStore.getState().setSorting(COMPLETE_CASE_TYPE_TEXT_COL_ID, 'asc');
    await expect.element(screen.getByRole('button', { name: 'Link Tree and Line List' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Link Tree and Line List' }).element());

    await expect.element(screen.getByRole('button', { name: 'Unlink Tree and Line List' })).toBeInTheDocument();
    await vi.waitFor(() => {
      expect(dashboardStore.getState().sortByField).toBeNull();
    });
  });

  it('clears the tree highlight with a TREE origin when the pointer leaves the tree', async () => {
    const { dashboardContext, screen } = await renderTreeWidget();
    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();
    const canvas = screen.getByRole('figure', { name: TREE_FIGURE_NAME }).element() as HTMLCanvasElement;

    dashboardContext.highlightSubject.next({ caseIds: ['row-a'], origin: DASHBOARD_COMPONENT_NAME.LINE_LIST });
    await yieldToEventLoop();
    const rect = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: rect.left + 2, clientY: rect.bottom - 2 }));

    await vi.waitFor(() => {
      expect(dashboardContext.highlight).toHaveBeenCalledWith({ caseIds: [], origin: DASHBOARD_COMPONENT_NAME.TREE });
    });
  });

  it('uses the default view state when the persisted scroll and zoom values are missing', async () => {
    const { screen } = await renderTreeWidget({
      widgetData: { horizontalScrollPosition: undefined, verticalScrollPosition: undefined, zoomLevel: undefined },
    });

    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();
  });

  it('uses fallback labels when the persisted tree configuration has empty names', async () => {
    const [defaultTreeConfiguration] = TreeWidgetUtil.getTreeConfigurations(createTreeCompleteCaseType());
    const { screen } = await renderTreeWidget({
      widgetDataPersistable: {
        treeConfiguration: {
          ...defaultTreeConfiguration,
          col: { ...defaultTreeConfiguration.col, label: '' },
          geneticDistanceProtocol: { ...defaultTreeConfiguration.geneticDistanceProtocol, name: '' },
          treeAlgorithm: { ...defaultTreeConfiguration.treeAlgorithm, name: '' },
        },
      },
    });

    await expect.element(screen.getByRole('figure', { name: 'Figure of a phylogenetic tree belonging to data. Generated using unknown protocol and unknown algorithm.' })).toBeInTheDocument();
  });

  it('restores the default tree configuration when the persisted configuration is null', async () => {
    const { screen } = await renderTreeWidget({ widgetDataPersistable: { treeConfiguration: null } });

    await expect.element(screen.getByRole('figure', { name: TREE_FIGURE_NAME })).toBeInTheDocument();
    await expect.element(screen.getByRole('heading', { name: 'Tree' })).toBeInTheDocument();
    await expect.element(screen.getByRole('button', { name: SNP_CONFIGURATION_LABEL })).toBeInTheDocument();
  });
});
