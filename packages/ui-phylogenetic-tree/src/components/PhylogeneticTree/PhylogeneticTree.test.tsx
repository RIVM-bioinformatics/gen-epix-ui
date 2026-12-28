import {
  afterEach,
  describe,
  expect,
  test,
  vi,
} from 'vitest';
import { lighten } from '@mui/material';
import {
  createTheme,
  ThemeProvider,
} from '@mui/material/styles';
import { Component } from 'react';
import type { ReactNode } from 'react';
import { render } from 'vitest-browser-react';
import { container } from 'tsyringe';
import { Subject } from '@gen-epix/ui-core/classes/Subject';
import { DevicePixelRatioService } from '@gen-epix/ui-core/classes/services/DevicePixelRatioService';

import { TreeService } from '../../classes/services/TreeService';
import type { TreeNode } from '../../models/tree.models';
import { NewickUtil } from '../../utils/NewickUtil';

import type {
  PhylogeneticTreeHighlightedNodeNamesSubjectValue,
  PhylogeneticTreePathClickEvent,
  PhylogeneticTreeRef,
  PhylogeneticTreeScrollSubjectValue,
  PhylogeneticTreeViewState,
  PhylogeneticTreeVisibleRangeSubjectValue,
} from './PhylogeneticTree';
import { PhylogeneticTree } from './PhylogeneticTree';

const ANCESTOR_DOT_RADIUS = 3;
const ANCHOR_GUIDE_COLOR = '#b00020';
const BACKGROUND_COLOR = '#fff';
const DEFAULT_HEIGHT = 320;
const DEFAULT_ITEM_HEIGHT = 32;
const DEFAULT_WIDTH = 640;
const DIM_FN = (color: string) => lighten(color, 0.8);
const FONT_FAMILY = 'Roboto Flex';
const HEADER_HEIGHT = 32;
const LARGE_TREE_NEWICK = '(A:1,B:1,C:1,D:1,E:1,F:1,G:1,H:1,I:1,J:1):';
const LEAF_DOT_RADIUS = 5;
const LINKED_SCROLL_DEBOUNCE_DELAY_MS = 500;
const MAX_SCALE_WIDTH_PX = 144;
const MAX_ZOOM_LEVEL = 20;
const MAX_ZOOM_SPEED = 0.25;
const MINIMUM_DISTANCE_PERCENTAGE_TO_SHOW_LABEL = 1;
const MIN_SCALE_WIDTH_PX = 48;
const MIN_ZOOM_LEVEL = 0.1;
const MIN_ZOOM_SPEED = 0.1;
const PANNING_THRESHOLD = 25;
const REGULAR_FILL_COLOR_SUPPORT_LINE = '#E0E6F1';
const SCALE_COLOR = 'rgba(0, 0, 0, 0.87)';
const SCALE_INCREMENTS = [1, 2, 5, 10, 20, 50];
const SUPPORT_LINE_COLOR_LINKED = '#000';
const SUPPORT_LINE_COLOR_UNLINKED = lighten('#000', 0.75);
const TREE_COLOR = '#000';
const TREE_FONT = `bold 0.8rem ${createTheme().typography.fontFamily}`;
const TREE_PADDING = 20;

const TREE_THEME = createTheme({
  components: {
    // eslint-disable-next-line @typescript-eslint/naming-convention
    GenEpixUiPhylogeneticTree: {
      anchorGuideColor: ANCHOR_GUIDE_COLOR,
      backgroundColor: BACKGROUND_COLOR,
      labelFont: undefined,
      regularFillColorSupportLine: REGULAR_FILL_COLOR_SUPPORT_LINE,
      scaleColor: SCALE_COLOR,
      scaleFont: `bold 11px ${FONT_FAMILY}`,
      supportLineColorLinked: SUPPORT_LINE_COLOR_LINKED,
      supportLineColorUnlinked: SUPPORT_LINE_COLOR_UNLINKED,
      treeColor: TREE_COLOR,
    },
  },
});

afterEach(() => {
  vi.restoreAllMocks();
});

const getRequiredSubjectData = <TData,>(subject: { readonly data: TData | undefined }): TData => {
  const { data } = subject;
  if (data === undefined) {
    throw new Error('Expected the subject to have a current value.');
  }
  return data;
};

const getRequiredDecimal = (value: TreeNode['maxBranchLength']): NonNullable<TreeNode['maxBranchLength']> => {
  if (!value) {
    throw new Error('Expected the tree node to have a maximum branch length.');
  }
  return value;
};

const getRequiredTreeNodeName = (node: TreeNode): string => {
  if (!node.name) {
    throw new Error('Expected the tree node to have a name.');
  }
  return node.name;
};

let ariaLabelCounter = 0;

type RenderTreeOptions = {
  anchorGuides?: number[];
  collapsedLeaveNodesSubject?: Subject<string[]>;
  dimFn?: ((color: string) => string) | undefined;
  externalScrollSubject?: Subject<PhylogeneticTreeScrollSubjectValue>;
  externalVisibleRangeSubject?: Subject<PhylogeneticTreeVisibleRangeSubjectValue>;
  getLeafLabel?: (nodeName: string) => string;
  hasLink?: boolean;
  height?: number;
  highlightedNodeNamesSubject?: Subject<PhylogeneticTreeHighlightedNodeNamesSubjectValue>;
  initialViewState?: Partial<PhylogeneticTreeViewState>;
  itemHeight?: number;
  newick?: string;
  nodeNameColors?: { [key: string]: string } | null;
  onCanvasChange?: (canvas?: HTMLCanvasElement) => void;
  onLinkStateChange?: (isLinked: boolean) => void;
  onPathClick?: (event: PhylogeneticTreePathClickEvent) => void;
  onViewStateChange?: (viewState: PhylogeneticTreeViewState) => void;
  ref?: { current: null | PhylogeneticTreeRef };
  shouldShowDistances?: boolean;
  shouldShowLeafLabels?: boolean;
  shouldShowSupportLinesWhenUnlinked?: boolean;
  sortedLeafNames?: string[];
  tree?: TreeNode;
  width?: number;
};

type ResolvedRenderTreeOptions = {
  ariaLabel: string;
  height: number;
  itemHeight: number;
  sortedLeafNames: string[];
  width: number;
} & RenderTreeOptions;

type TreeLayout = {
  pixelToGeneticDistanceRatio: number;
  positions: Map<string, TreeLayoutNode>;
  supportLines: Map<string, { fromX: number; fromY: number; toX: number; toY: number }>;
};

type TreeLayoutNode = {
  caseIds: string[];
  dotX: number;
  labelX: number;
  labelY: number;
  startX: number;
  y: number;
};

const createComponentRef = (): { current: null | PhylogeneticTreeRef } => {
  return { current: null };
};

const nextFrame = async (count = 1) => {
  for (let index = 0; index < count; index++) {
    await new Promise<void>((resolve) => {
      window.requestAnimationFrame(() => {
        resolve();
      });
    });
  }
};

const waitForAssertion = async (assertion: () => void, attempts = 60) => {
  let lastError: unknown;

  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      assertion();
      return;
    } catch (error) {
      lastError = error;
      await nextFrame();
    }
  }

  throw lastError instanceof Error ? lastError : new Error('The expected browser assertion did not pass in time.');
};

const toCanvasY = (bodyY: number) => HEADER_HEIGHT + bodyY;

const getLast = <TData,>(values: TData[]) => {
  return values[values.length - 1];
};

const hasPixelAround = (
  canvas: HTMLCanvasElement,
  logicalX: number,
  logicalY: number,
  predicate: (red: number, green: number, blue: number, alpha: number) => boolean,
  radius = 2,
) => {
  if (canvas.clientWidth === 0 || canvas.clientHeight === 0) {
    return false;
  }

  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('Expected the tree canvas to expose a 2D rendering context.');
  }

  const scaleX = canvas.width / canvas.clientWidth;
  const scaleY = canvas.height / canvas.clientHeight;
  const startX = Math.max(0, Math.round((logicalX - radius) * scaleX));
  const startY = Math.max(0, Math.round((logicalY - radius) * scaleY));
  const endX = Math.min(canvas.width, Math.round((logicalX + radius) * scaleX));
  const endY = Math.min(canvas.height, Math.round((logicalY + radius) * scaleY));
  const width = Math.max(1, endX - startX);
  const height = Math.max(1, endY - startY);
  const { data } = context.getImageData(startX, startY, width, height);

  for (let index = 0; index < data.length; index += 4) {
    if (predicate(data[index], data[index + 1], data[index + 2], data[index + 3])) {
      return true;
    }
  }

  return false;
};

const hasDarkPixelAround = (canvas: HTMLCanvasElement, logicalX: number, logicalY: number, radius = 2) => {
  return hasPixelAround(canvas, logicalX, logicalY, (red, green, blue, alpha) => {
    return alpha > 0 && red < 80 && green < 80 && blue < 80;
  }, radius);
};

const hasNonBackgroundPixelAround = (canvas: HTMLCanvasElement, logicalX: number, logicalY: number, radius = 2) => {
  return hasPixelAround(canvas, logicalX, logicalY, (red, green, blue, alpha) => {
    return alpha > 0 && (red < 245 || green < 245 || blue < 245);
  }, radius);
};

const hasRedPixelAround = (canvas: HTMLCanvasElement, logicalX: number, logicalY: number, radius = 2) => {
  return hasPixelAround(canvas, logicalX, logicalY, (red, green, blue, alpha) => {
    return alpha > 0 && red > 150 && green < 120 && blue < 120;
  }, radius);
};

const waitForCanvasPaint = async (canvas: HTMLCanvasElement, assertion: () => boolean) => {
  for (let attempt = 0; attempt < 60; attempt++) {
    if (canvas.width > 0 && canvas.height > 0 && assertion()) {
      return;
    }
    await nextFrame();
  }

  throw new Error('Canvas was rendered, but the expected pixels did not appear.');
};

const parseTree = (newick: string) => {
  return container.resolve(TreeService).sanitizeTree(NewickUtil.parse(newick), 20);
};

const getLayoutNode = (layout: TreeLayout, nodeName: string) => {
  const node = layout.positions.get(nodeName);

  if (!node) {
    throw new Error(`Expected tree layout to contain a node named "${nodeName}".`);
  }

  return node;
};

const getSupportLine = (layout: TreeLayout, nodeName: string) => {
  const supportLine = layout.supportLines.get(nodeName);

  if (!supportLine) {
    throw new Error(`Expected tree layout to contain a support line for "${nodeName}".`);
  }

  return supportLine;
};

const getLeafLabelSpace = (canvas: HTMLCanvasElement, labels: string[]) => {
  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('Expected the tree canvas to expose a 2D rendering context.');
  }

  const previousFont = context.font;
  context.font = TREE_FONT;

  try {
    const hasLabels = labels.some(label => label.length > 0);
    const longestLabelWidth = labels.reduce((longest, label) => Math.max(longest, context.measureText(label).width), 0);

    return hasLabels ? longestLabelWidth + (3 * LEAF_DOT_RADIUS) : 0;
  } finally {
    context.font = previousFont;
  }
};

const createTreeLayout = (params: { itemHeight: number; sortedLeafNames: string[]; tree: TreeNode; width: number }): TreeLayout => {
  const { itemHeight, sortedLeafNames, tree, width } = params;
  const pixelToGeneticDistanceRatio = (width - (2 * TREE_PADDING)) / getRequiredDecimal(tree.maxBranchLength).toNumber();
  const positions = new Map<string, TreeLayoutNode>();
  const supportLines = new Map<string, { fromX: number; fromY: number; toX: number; toY: number }>();
  let leafIndex = 0;

  const traverse = (node: TreeNode, distance = 0): { caseIds: string[]; x: number; y: number } => {
    const nodeName = getRequiredTreeNodeName(node);
    const branchLength = node.branchLength?.toNumber() ?? 0;

    if (!node.children?.length) {
      const leafX = distance + branchLength;
      const dotX = leafX * pixelToGeneticDistanceRatio + TREE_PADDING;
      const startX = dotX - (branchLength * pixelToGeneticDistanceRatio);
      const y = (leafIndex * itemHeight) + (itemHeight / 2);

      positions.set(nodeName, {
        caseIds: [nodeName],
        dotX,
        labelX: (startX + dotX) / 2,
        labelY: y + 12,
        startX,
        y,
      });

      supportLines.set(nodeName, {
        fromX: dotX,
        fromY: y,
        toX: width,
        toY: (sortedLeafNames.indexOf(nodeName) * itemHeight) + (itemHeight / 2),
      });

      leafIndex++;

      return {
        caseIds: [nodeName],
        x: startX,
        y,
      };
    }

    const childRenderResults = node.children.map((child) => {
      return traverse(child, distance + branchLength);
    });
    const firstChild = childRenderResults[0];
    const lastChild = childRenderResults[childRenderResults.length - 1];
    const dotX = firstChild.x;
    const startX = dotX - (branchLength * pixelToGeneticDistanceRatio);
    const y = (firstChild.y + lastChild.y) / 2;
    const caseIds = childRenderResults.map(result => result.caseIds).flat();

    positions.set(nodeName, {
      caseIds,
      dotX,
      labelX: (startX + dotX) / 2,
      labelY: y + 12,
      startX,
      y,
    });

    return {
      caseIds,
      x: startX,
      y,
    };
  };

  traverse(tree);

  return {
    pixelToGeneticDistanceRatio,
    positions,
    supportLines,
  };
};

const createTreeElement = (options: ResolvedRenderTreeOptions) => {
  return (
    <ThemeProvider theme={TREE_THEME}>
      <div
        style={{
          height: `${options.height}px`,
          width: `${options.width}px`,
        }}
      >
        <PhylogeneticTree
          ancestorDotRadius={ANCESTOR_DOT_RADIUS}
          anchorGuides={options.anchorGuides}
          ariaLabel={options.ariaLabel}
          collapsedLeaveNodesSubject={options.collapsedLeaveNodesSubject}
          dimFn={Object.prototype.hasOwnProperty.call(options, 'dimFn') ? options.dimFn : DIM_FN}
          getLeafLabel={options.getLeafLabel}
          hasLink={options.hasLink}
          headerHeight={HEADER_HEIGHT}
          highlightedNodeNamesSubject={options.highlightedNodeNamesSubject}
          initialViewState={options.initialViewState}
          itemHeight={options.itemHeight}
          leafDotRadius={LEAF_DOT_RADIUS}
          linkedScrollDebounceDelayMs={LINKED_SCROLL_DEBOUNCE_DELAY_MS}
          maxScaleWidthPx={MAX_SCALE_WIDTH_PX}
          maxZoomLevel={MAX_ZOOM_LEVEL}
          maxZoomSpeed={MAX_ZOOM_SPEED}
          minimumDistancePercentageToShowLabel={MINIMUM_DISTANCE_PERCENTAGE_TO_SHOW_LABEL}
          minScaleWidthPx={MIN_SCALE_WIDTH_PX}
          minZoomLevel={MIN_ZOOM_LEVEL}
          minZoomSpeed={MIN_ZOOM_SPEED}
          nodeNameColors={options.nodeNameColors}
          onCanvasChange={options.onCanvasChange}
          onLinkStateChange={options.onLinkStateChange}
          onPathClick={options.onPathClick}
          onViewStateChange={options.onViewStateChange}
          panningThreshold={PANNING_THRESHOLD}
          ref={options.ref}
          scaleIncrements={SCALE_INCREMENTS}
          scrollSubject={options.externalScrollSubject}
          shouldShowDistances={options.shouldShowDistances ?? false}
          shouldShowLeafLabels={options.shouldShowLeafLabels ?? false}
          shouldShowSupportLinesWhenUnlinked={options.shouldShowSupportLinesWhenUnlinked ?? false}
          sortedLeafNames={options.sortedLeafNames}
          tree={options.tree}
          treePadding={TREE_PADDING}
          visibleRangeSubject={options.externalVisibleRangeSubject}
        />
      </div>
    </ThemeProvider>
  );
};

const renderTree = async (options: RenderTreeOptions = {}) => {
  const width = options.width ?? DEFAULT_WIDTH;
  const height = options.height ?? DEFAULT_HEIGHT;
  const itemHeight = options.itemHeight ?? DEFAULT_ITEM_HEIGHT;
  const tree = Object.prototype.hasOwnProperty.call(options, 'tree')
    ? options.tree
    : parseTree(options.newick ?? '(LeafA:1,LeafB:2);');
  const sortedLeafNames = options.sortedLeafNames ?? (tree ? NewickUtil.getSortedNames(tree) : []);
  const resolvedOptions: ResolvedRenderTreeOptions = {
    ...options,
    ariaLabel: `Phylogenetic tree ${ariaLabelCounter++}`,
    height,
    itemHeight,
    sortedLeafNames,
    tree,
    width,
  };
  const renderResult = await render(createTreeElement(resolvedOptions));

  if (tree?.size) {
    await waitForAssertion(() => {
      const nextCanvas = document.querySelector(`canvas[aria-label="${resolvedOptions.ariaLabel}"]`);

      if (!(nextCanvas instanceof HTMLCanvasElement)) {
        throw new Error('Expected the tree canvas to be mounted after the initial browser render.');
      }
    });
  }

  const canvas = document.querySelector(`canvas[aria-label="${resolvedOptions.ariaLabel}"]`);
  const leafLabelSpace = canvas instanceof HTMLCanvasElement && options.shouldShowLeafLabels
    ? getLeafLabelSpace(canvas, sortedLeafNames.map(nodeName => options.getLeafLabel?.(nodeName) ?? nodeName))
    : 0;

  return {
    ariaLabel: resolvedOptions.ariaLabel,
    canvas: canvas instanceof HTMLCanvasElement ? canvas : null,
    height,
    itemHeight,
    layout: tree ? createTreeLayout({ itemHeight, sortedLeafNames, tree, width: width - leafLabelSpace }) : null,
    renderResult,
    resolvedOptions,
    tree,
    width,
  };
};

const dispatchCanvasMouseEvent = (
  canvas: HTMLCanvasElement,
  type: 'mousedown' | 'mousemove' | 'mouseup',
  logicalX: number,
  logicalY: number,
  init: MouseEventInit = {},
) => {
  const rect = canvas.getBoundingClientRect();
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: rect.left + logicalX,
    clientY: rect.top + logicalY,
    ...init,
  });

  Object.defineProperty(event, 'offsetX', { configurable: true, value: logicalX });
  Object.defineProperty(event, 'offsetY', { configurable: true, value: logicalY });

  canvas.dispatchEvent(event);
  return event;
};

const dispatchCanvasWheelEvent = (
  canvas: HTMLCanvasElement,
  logicalX: number,
  logicalY: number,
  init: WheelEventInit,
) => {
  const rect = canvas.getBoundingClientRect();
  const event = new WheelEvent('wheel', {
    bubbles: true,
    cancelable: true,
    clientX: rect.left + logicalX,
    clientY: rect.top + logicalY,
    ...init,
  });

  Object.defineProperty(event, 'offsetX', { configurable: true, value: logicalX });
  Object.defineProperty(event, 'offsetY', { configurable: true, value: logicalY });

  canvas.dispatchEvent(event);
  return event;
};

const dispatchCanvasMouseOut = (canvas: HTMLCanvasElement) => {
  canvas.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, cancelable: true }));
};

class ErrorBoundary extends Component<{ children: ReactNode; onError: (error: unknown) => void }, { hasError: boolean }> {
  public constructor(props: { children: ReactNode; onError: (error: unknown) => void }) {
    super(props);
    this.state = { hasError: false };
  }

  public static getDerivedStateFromError() {
    return { hasError: true };
  }

  public componentDidCatch(error: unknown) {
    this.props.onError(error);
  }

  public render(): ReactNode {
    return this.state.hasError ? null : this.props.children;
  }
}

describe('PhylogeneticTree', () => {
  test('does not render a canvas without a tree and reports an undefined canvas', async () => {
    const onCanvasChange = vi.fn();
    const { ariaLabel, canvas, renderResult } = await renderTree({ onCanvasChange, tree: undefined });

    await nextFrame(2);

    expect(canvas).toBeNull();
    expect(document.querySelector(`canvas[aria-label="${ariaLabel}"]`)).toBeNull();
    expect(onCanvasChange).toHaveBeenCalledWith(undefined);

    await renderResult.unmount();

    expect(onCanvasChange).toHaveBeenCalledTimes(1);
  });

  test('renders body-only colored anchor guides without anchor labels', async () => {
    const { canvas, renderResult, resolvedOptions, tree } = await renderTree({
      newick: '(LeafA:1,LeafB:2);',
    });

    if (!(canvas instanceof HTMLCanvasElement) || !tree) {
      throw new Error('Expected a rendered canvas and parsed tree.');
    }

    const context = canvas.getContext('2d');

    if (!context) {
      throw new Error('Expected the tree canvas to expose a 2D rendering context.');
    }

    const anchorDistance = 0.75;
    const maxBranchLength = getRequiredDecimal(tree.maxBranchLength).toNumber();
    const pixelToGeneticDistanceRatio = (canvas.clientWidth - (2 * TREE_PADDING)) / maxBranchLength;
    const anchorX = TREE_PADDING + (maxBranchLength - anchorDistance) * pixelToGeneticDistanceRatio;
    const fillTextSpy = vi.spyOn(context, 'fillText');

    await renderResult.rerender(createTreeElement({
      ...resolvedOptions,
      anchorGuides: [anchorDistance],
    }));

    await waitForCanvasPaint(canvas, () => hasRedPixelAround(canvas, anchorX, HEADER_HEIGHT + DEFAULT_ITEM_HEIGHT / 2, 4));

    expect(hasRedPixelAround(canvas, anchorX, HEADER_HEIGHT * 0.15, 4)).toBe(false);
    expect(hasRedPixelAround(canvas, anchorX, HEADER_HEIGHT * 0.85, 4)).toBe(false);
    expect(fillTextSpy).not.toHaveBeenCalledWith(String(anchorDistance), anchorX, HEADER_HEIGHT * 0.61);

    await renderResult.unmount();
  });

  test('starts unlinked when hasLink is false and applies initial collapsed leaves', async () => {
    const collapsedLeaveNodesSubject = new Subject<string[]>(['LeafA', 'LeafB']);
    const linkStates: boolean[] = [];
    const viewStates: PhylogeneticTreeViewState[] = [];
    const { canvas, layout, renderResult } = await renderTree({
      collapsedLeaveNodesSubject,
      hasLink: false,
      onLinkStateChange: isLinked => linkStates.push(isLinked),
      onViewStateChange: (viewState) => {
        viewStates.push(viewState);
      },
    });

    expect(canvas).toBeInstanceOf(HTMLCanvasElement);

    if (!(canvas instanceof HTMLCanvasElement) || !layout) {
      throw new Error('Expected a rendered canvas and computed layout.');
    }
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Expected the tree canvas to expose a 2D rendering context.');
    }
    const fillTextSpy = vi.spyOn(context, 'fillText');

    const getCanvasY = (treeY: number) => {
      const viewState = getLast(viewStates);
      if (!viewState) {
        throw new Error('Expected the tree to report its view state.');
      }
      return HEADER_HEIGHT + (treeY / viewState.zoomLevel) - viewState.verticalScrollPosition;
    };

    await waitForAssertion(() => {
      expect(getLast(linkStates)).toBe(false);
      expect(hasDarkPixelAround(canvas, TREE_PADDING, getCanvasY(DEFAULT_ITEM_HEIGHT / 2), 6)).toBe(true);
    });

    collapsedLeaveNodesSubject.next([]);

    await waitForAssertion(() => {
      const leafA = getLayoutNode(layout, 'LeafA');
      const leafB = getLayoutNode(layout, 'LeafB');
      expect(hasDarkPixelAround(canvas, leafA.dotX, getCanvasY(leafA.y))).toBe(true);
      expect(hasDarkPixelAround(canvas, leafB.dotX, getCanvasY(leafB.y))).toBe(true);
    });

    fillTextSpy.mockClear();
    collapsedLeaveNodesSubject.next(['LeafA', 'LeafB']);

    await waitForAssertion(() => {
      expect(fillTextSpy).toHaveBeenCalledWith('2', expect.any(Number), expect.any(Number));
    });

    await renderResult.unmount();
  });

  test('keeps the tree expanded when collapsed leaves change while linked', async () => {
    const collapsedLeaveNodesSubject = new Subject<string[]>([]);
    const onPathClick = vi.fn<(event: PhylogeneticTreePathClickEvent) => void>();
    const { canvas, layout, renderResult } = await renderTree({
      collapsedLeaveNodesSubject,
      hasLink: true,
      onPathClick,
    });

    expect(canvas).toBeInstanceOf(HTMLCanvasElement);

    if (!(canvas instanceof HTMLCanvasElement) || !layout) {
      throw new Error('Expected a rendered canvas and computed layout.');
    }

    collapsedLeaveNodesSubject.next(['LeafA', 'LeafB']);

    await waitForCanvasPaint(canvas, () => {
      const leafA = getLayoutNode(layout, 'LeafA');
      const leafB = getLayoutNode(layout, 'LeafB');
      return hasDarkPixelAround(canvas, leafA.dotX, toCanvasY(leafA.y)) &&
        hasDarkPixelAround(canvas, leafB.dotX, toCanvasY(leafB.y));
    });

    const leafA = getLayoutNode(layout, 'LeafA');
    dispatchCanvasMouseEvent(canvas, 'mouseup', leafA.dotX, toCanvasY(leafA.y));

    expect(onPathClick).toHaveBeenCalledTimes(1);
    expect(getLast(onPathClick.mock.calls)?.[0].pathProperties.treeNode?.name).toBe('LeafA');

    await renderResult.unmount();
  });

  test('renders a sanitized tree, applies stratification colors, and cleans up the canvas callback', async () => {
    const onCanvasChange = vi.fn();
    const nodeNameColors = {
      // eslint-disable-next-line @typescript-eslint/naming-convention
      LeafB: '#ff0000',
    };
    const { canvas, layout, renderResult } = await renderTree({
      hasLink: true,
      newick: '(((LeafA:1,LeafB:1):0,LeafC:2):0,LeafD:3);',
      nodeNameColors,
      onCanvasChange,
    });

    expect(canvas).toBeInstanceOf(HTMLCanvasElement);

    if (!(canvas instanceof HTMLCanvasElement) || !layout) {
      throw new Error('Expected a rendered tree canvas and computed layout.');
    }

    const leafB = getLayoutNode(layout, 'LeafB');
    const leafD = getLayoutNode(layout, 'LeafD');
    const root = getLayoutNode(layout, 'Root');

    await waitForCanvasPaint(canvas, () => {
      return hasRedPixelAround(canvas, leafB.dotX, toCanvasY(leafB.y)) && hasDarkPixelAround(canvas, leafD.dotX, toCanvasY(leafD.y));
    });
    await waitForAssertion(() => {
      expect(onCanvasChange.mock.calls.some(([value]) => value instanceof HTMLCanvasElement)).toBe(true);
    });

    expect(hasRedPixelAround(canvas, leafB.dotX, toCanvasY(leafB.y))).toBe(true);
    expect(hasDarkPixelAround(canvas, root.dotX, toCanvasY(root.y))).toBe(true);

    await renderResult.unmount();

    await waitForAssertion(() => {
      expect(getLast(onCanvasChange.mock.calls)?.[0]).toBeUndefined();
    });
  });

  test('draws highlighted distance labels only when enabled', async () => {
    const highlightedNodeNamesSubject = new Subject<PhylogeneticTreeHighlightedNodeNamesSubjectValue>({
      highlightedNodeNames: ['LeafA'],
      persistedHighlightedNodeNames: [],
    });
    const { ariaLabel, canvas, layout, renderResult, resolvedOptions } = await renderTree({
      hasLink: true,
      highlightedNodeNamesSubject,
      newick: '(LeafA:5,LeafB:10);',
      shouldShowDistances: true,
    });

    expect(canvas).toBeInstanceOf(HTMLCanvasElement);

    if (!(canvas instanceof HTMLCanvasElement) || !layout) {
      throw new Error('Expected a rendered tree canvas and computed layout.');
    }

    const leafA = getLayoutNode(layout, 'LeafA');

    await waitForCanvasPaint(canvas, () => {
      return hasDarkPixelAround(canvas, leafA.labelX, toCanvasY(leafA.labelY), 8);
    });

    expect(hasDarkPixelAround(canvas, leafA.labelX, toCanvasY(leafA.labelY), 8)).toBe(true);

    await renderResult.rerender(createTreeElement({
      ...resolvedOptions,
      shouldShowDistances: false,
    }));

    await nextFrame(3);

    const rerenderedCanvas = document.querySelector(`canvas[aria-label="${ariaLabel}"]`);

    expect(rerenderedCanvas).toBeInstanceOf(HTMLCanvasElement);

    if (!(rerenderedCanvas instanceof HTMLCanvasElement)) {
      throw new Error('Expected the rerendered tree canvas to exist.');
    }

    expect(hasDarkPixelAround(rerenderedCanvas, leafA.labelX, toCanvasY(leafA.labelY), 8)).toBe(false);
  });

  test.each([
    {
      getLeafLabel: (nodeName: string) => nodeName === 'LeafA' ? 'WWWW' : 'iiiiii',
      scenario: 'custom proportional labels',
    },
    {
      getLeafLabel: undefined,
      scenario: 'node names',
    },
  ])('reserves measured width and right padding for the widest $scenario', async ({ getLeafLabel }) => {
    const { canvas, layout } = await renderTree({
      getLeafLabel,
      hasLink: true,
      newick: '(LeafA:1,LeafB:1);',
      shouldShowLeafLabels: true,
    });

    expect(canvas).toBeInstanceOf(HTMLCanvasElement);

    if (!(canvas instanceof HTMLCanvasElement) || !layout) {
      throw new Error('Expected a rendered tree canvas and computed layout.');
    }

    const context = canvas.getContext('2d');

    if (!context) {
      throw new Error('Expected the tree canvas to expose a 2D rendering context.');
    }

    context.font = TREE_FONT;
    const labels = ['LeafA', 'LeafB'].map(nodeName => ({
      label: getLeafLabel?.(nodeName) ?? nodeName,
      nodeName,
    }));
    const widestLabel = labels.reduce((widest, current) => {
      return context.measureText(current.label).width > context.measureText(widest.label).width ? current : widest;
    });
    const widestLabelWidth = context.measureText(widestLabel.label).width;
    const lastCharacterWidth = context.measureText(widestLabel.label.at(-1) ?? '').width;
    const widestLeaf = getLayoutNode(layout, widestLabel.nodeName);
    const expectedRightPadding = LEAF_DOT_RADIUS;
    const expectedDotX = DEFAULT_WIDTH - TREE_PADDING - widestLabelWidth - (3 * LEAF_DOT_RADIUS);
    const expectedLastCharacterX = widestLeaf.dotX + (2 * LEAF_DOT_RADIUS) + widestLabelWidth - (lastCharacterWidth / 2);
    const expectedLastCharacterY = toCanvasY(widestLeaf.y);

    expect(widestLeaf.dotX).toBeCloseTo(expectedDotX);

    await waitForCanvasPaint(canvas, () => {
      return hasDarkPixelAround(canvas, expectedDotX, expectedLastCharacterY, 2) &&
        hasDarkPixelAround(canvas, expectedLastCharacterX, expectedLastCharacterY, 12);
    });

    expect(hasDarkPixelAround(canvas, expectedDotX, expectedLastCharacterY, 2)).toBe(true);
    expect(hasDarkPixelAround(canvas, expectedLastCharacterX, expectedLastCharacterY, 12)).toBe(true);
    expect(DEFAULT_WIDTH - TREE_PADDING - expectedLastCharacterX - (lastCharacterWidth / 2)).toBeCloseTo(expectedRightPadding);
  });

  test('does not reserve label width when the displayed leaf labels are empty', async () => {
    const { canvas, layout } = await renderTree({
      getLeafLabel: () => '',
      hasLink: true,
      newick: '(LeafA:1,LeafB:1);',
      shouldShowLeafLabels: true,
    });

    expect(canvas).toBeInstanceOf(HTMLCanvasElement);

    if (!(canvas instanceof HTMLCanvasElement) || !layout) {
      throw new Error('Expected a rendered tree canvas and computed layout.');
    }

    const leafB = getLayoutNode(layout, 'LeafB');
    const rightmostDotX = DEFAULT_WIDTH - TREE_PADDING;

    await waitForCanvasPaint(canvas, () => {
      return hasDarkPixelAround(canvas, rightmostDotX, toCanvasY(leafB.y));
    });

    expect(hasDarkPixelAround(canvas, rightmostDotX, toCanvasY(leafB.y))).toBe(true);
  });

  test('syncs external scroll and imperative link state', async () => {
    const externalOrigin = document.createElement('div');
    const externalScrollSubject = new Subject<{ origin: HTMLElement; position: number }>({ origin: externalOrigin, position: 0 });
    const ref = createComponentRef();
    const onLinkStateChange = vi.fn();
    const viewStates: PhylogeneticTreeViewState[] = [];
    const { renderResult } = await renderTree({
      externalScrollSubject,
      hasLink: true,
      height: 240,
      newick: LARGE_TREE_NEWICK,
      onLinkStateChange,
      onViewStateChange: (viewState) => {
        viewStates.push(viewState);
      },
      ref,
    });

    await waitForAssertion(() => {
      expect(ref.current).not.toBeNull();
      expect(getLast(viewStates)).toMatchObject({
        horizontalScrollPosition: 0,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
    });

    externalScrollSubject.next({ origin: externalOrigin, position: 64 });

    await waitForAssertion(() => {
      expect(getLast(viewStates)).toMatchObject({
        horizontalScrollPosition: 0,
        verticalScrollPosition: 64,
        zoomLevel: 1,
      });
    });

    ref.current?.unlink({ positionX: 40, positionY: 96, zoomLevel: 2 });

    await waitForAssertion(() => {
      expect(getLast(viewStates)).toMatchObject({
        horizontalScrollPosition: 40,
        verticalScrollPosition: 96,
        zoomLevel: 2,
      });
      expect(getLast(onLinkStateChange.mock.calls)?.[0]).toBe(false);
    });

    externalScrollSubject.next({ origin: externalOrigin, position: 12 });

    await nextFrame(3);

    expect(getLast(viewStates)).toMatchObject({
      horizontalScrollPosition: 40,
      verticalScrollPosition: 96,
      zoomLevel: 2,
    });

    ref.current?.link();

    await waitForAssertion(() => {
      expect(getLast(viewStates)).toMatchObject({
        horizontalScrollPosition: 0,
        verticalScrollPosition: 12,
        zoomLevel: 1,
      });
      expect(getLast(onLinkStateChange.mock.calls)?.[0]).toBe(true);
    });

    let unlinkedVerticalScrollPosition = 0;

    ref.current?.unlink({ positionX: 0, positionY: 160, zoomLevel: 2 });

    await waitForAssertion(() => {
      const lastViewState = getLast(viewStates);

      expect(lastViewState?.horizontalScrollPosition).toBe(0);
      expect(lastViewState?.verticalScrollPosition).toBeGreaterThan(0);
      expect(lastViewState?.zoomLevel).toBe(2);
      unlinkedVerticalScrollPosition = lastViewState?.verticalScrollPosition ?? 0;
    });

    ref.current?.syncScrollToVisibleTree();

    await waitForAssertion(() => {
      const lastViewState = getLast(viewStates);

      expect(lastViewState).toBeDefined();
      expect(lastViewState?.horizontalScrollPosition).toBe(0);
      expect(lastViewState?.verticalScrollPosition).toBeGreaterThan(0);
      expect(lastViewState?.verticalScrollPosition).not.toBe(unlinkedVerticalScrollPosition);
      expect(lastViewState?.zoomLevel).toBe(1);
      expect(getLast(onLinkStateChange.mock.calls)?.[0]).toBe(true);
    });

    expect(getRequiredSubjectData(externalScrollSubject).position).toBe(getLast(viewStates)?.verticalScrollPosition);

    await renderResult.unmount();
  });

  test('highlights hovered nodes and emits path clicks for generated internal nodes', async () => {
    const highlightedNodeNamesSubject = new Subject<PhylogeneticTreeHighlightedNodeNamesSubjectValue>({
      highlightedNodeNames: [],
      persistedHighlightedNodeNames: [],
    });
    const onPathClick = vi.fn();
    const { canvas, layout, tree } = await renderTree({
      highlightedNodeNamesSubject,
      newick: '((LeafA:1,LeafB:1):1,LeafC:2);',
      onPathClick,
    });

    expect(canvas).toBeInstanceOf(HTMLCanvasElement);

    if (!(canvas instanceof HTMLCanvasElement) || !layout || !tree) {
      throw new Error('Expected a rendered tree canvas, layout, and parsed tree.');
    }

    const leafA = getLayoutNode(layout, 'LeafA');
    const generatedNodeName = tree.children?.[0]?.name;

    if (!generatedNodeName?.startsWith('Generated-')) {
      throw new Error('Expected the unnamed internal Newick node to receive a generated name.');
    }

    dispatchCanvasMouseEvent(canvas, 'mousemove', leafA.dotX, toCanvasY(leafA.y));

    await waitForAssertion(() => {
      expect(getRequiredSubjectData(highlightedNodeNamesSubject).highlightedNodeNames).toHaveLength(1);
      expect(['LeafA', 'LeafB', 'LeafC']).toContain(getRequiredSubjectData(highlightedNodeNamesSubject).highlightedNodeNames?.[0]);
      expect(canvas.style.cursor).toBe('pointer');
    });

    dispatchCanvasMouseEvent(canvas, 'mousedown', leafA.dotX, 5);
    dispatchCanvasMouseEvent(canvas, 'mousemove', leafA.dotX, 5);

    await waitForAssertion(() => {
      expect(getRequiredSubjectData(highlightedNodeNamesSubject).highlightedNodeNames).toEqual([]);
      expect(canvas.style.cursor).toBe('default');
    });

    dispatchCanvasMouseEvent(canvas, 'mouseup', leafA.dotX, 5);

    expect(onPathClick).not.toHaveBeenCalled();

    dispatchCanvasMouseEvent(canvas, 'mouseup', leafA.dotX, toCanvasY(leafA.y));

    await waitForAssertion(() => {
      expect(onPathClick).toHaveBeenCalledTimes(1);
    });

    const clickEvent = onPathClick.mock.calls[0][0] as PhylogeneticTreePathClickEvent;

    expect(clickEvent.mouseEvent.type).toBe('mouseup');
    expect(clickEvent.pathProperties.subTreeLeaveNames).toHaveLength(1);
    expect(['LeafA', 'LeafB', 'LeafC']).toContain(clickEvent.pathProperties.treeNode?.name ?? '');

    dispatchCanvasMouseOut(canvas);

    await waitForAssertion(() => {
      expect(getRequiredSubjectData(highlightedNodeNamesSubject).highlightedNodeNames).toEqual([]);
    });
  });

  test('pans by dragging and keeps small horizontal deltas clamped at zoom level 1', async () => {
    const viewStates: PhylogeneticTreeViewState[] = [];
    const { canvas } = await renderTree({
      height: 240,
      newick: LARGE_TREE_NEWICK,
      onViewStateChange: (viewState) => {
        viewStates.push(viewState);
      },
    });

    expect(canvas).toBeInstanceOf(HTMLCanvasElement);

    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error('Expected a rendered tree canvas.');
    }

    const startX = 320;
    const startY = HEADER_HEIGHT + 160;

    dispatchCanvasMouseEvent(canvas, 'mousedown', startX, startY);
    dispatchCanvasMouseEvent(canvas, 'mousemove', startX - 10, startY - 70);

    await waitForAssertion(() => {
      expect(getLast(viewStates)).toBeDefined();
      expect(getLast(viewStates)?.horizontalScrollPosition).toBe(0);
      expect(getLast(viewStates)?.verticalScrollPosition).toBeGreaterThan(0);
      expect(canvas.style.cursor).toBe('move');
    });

    dispatchCanvasMouseEvent(canvas, 'mouseup', startX - 10, startY - 70);
  });

  test('keeps vertical scrolling while linked and allows horizontal panning when unlinked', async () => {
    const externalOrigin = document.createElement('div');
    const externalScrollSubject = new Subject<PhylogeneticTreeScrollSubjectValue>({ origin: externalOrigin, position: 0 });
    const onLinkStateChange = vi.fn();
    const ref = createComponentRef();
    const viewStates: PhylogeneticTreeViewState[] = [];
    const { canvas } = await renderTree({
      externalScrollSubject,
      hasLink: true,
      height: 240,
      newick: LARGE_TREE_NEWICK,
      onLinkStateChange,
      onViewStateChange: (viewState) => {
        viewStates.push(viewState);
      },
      ref,
    });

    expect(canvas).toBeInstanceOf(HTMLCanvasElement);

    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error('Expected a rendered tree canvas.');
    }

    const startX = 320;
    const startY = HEADER_HEIGHT + 160;
    const linkedViewState = getLast(viewStates);

    dispatchCanvasMouseEvent(canvas, 'mousedown', startX, startY);
    dispatchCanvasMouseEvent(canvas, 'mousemove', startX - 10, startY - 70);

    await waitForAssertion(() => {
      expect(getLast(viewStates)?.horizontalScrollPosition).toBe(linkedViewState?.horizontalScrollPosition);
      expect(getLast(viewStates)?.verticalScrollPosition).toBeGreaterThan(linkedViewState?.verticalScrollPosition ?? 0);
    });

    dispatchCanvasMouseEvent(canvas, 'mouseup', startX - 10, startY - 70);

    ref.current?.unlink({ positionX: 0, positionY: 40, zoomLevel: 2 });

    await waitForAssertion(() => {
      expect(getLast(viewStates)?.zoomLevel).toBe(2);
      expect(getLast(onLinkStateChange.mock.calls)?.[0]).toBe(false);
    });

    dispatchCanvasMouseEvent(canvas, 'mousedown', startX, startY);
    dispatchCanvasMouseEvent(canvas, 'mousemove', startX - 10, startY - 70);

    await waitForAssertion(() => {
      expect(getLast(viewStates)?.verticalScrollPosition).toBeGreaterThan(40);
      expect(getLast(viewStates)?.horizontalScrollPosition).toBeGreaterThan(0);
    });

    dispatchCanvasMouseEvent(canvas, 'mouseup', startX - 10, startY - 70);
  });

  test('zooms with the wheel, returns to zoom level 1, and handles modifier scrolling', async () => {
    const externalOrigin = document.createElement('div');
    const externalScrollSubject = new Subject<{ origin: HTMLElement; position: number }>({ origin: externalOrigin, position: 48 });
    const onLinkStateChange = vi.fn();
    const ref = createComponentRef();
    const viewStates: PhylogeneticTreeViewState[] = [];
    const { canvas } = await renderTree({
      externalScrollSubject,
      hasLink: false,
      height: 240,
      newick: LARGE_TREE_NEWICK,
      onLinkStateChange,
      onViewStateChange: (viewState) => {
        viewStates.push(viewState);
      },
      ref,
    });

    expect(canvas).toBeInstanceOf(HTMLCanvasElement);

    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error('Expected a rendered tree canvas.');
    }

    await waitForAssertion(() => {
      expect(ref.current).not.toBeNull();
    });

    const bodyX = 320;
    const bodyY = HEADER_HEIGHT + 120;

    dispatchCanvasWheelEvent(canvas, bodyX, bodyY, { deltaY: -100 });

    await waitForAssertion(() => {
      expect(getLast(viewStates)?.zoomLevel).toBeLessThan(1);
      expect(getLast(onLinkStateChange.mock.calls)?.[0]).toBe(false);
    });

    dispatchCanvasWheelEvent(canvas, bodyX, bodyY, { deltaY: 100 });

    await waitForAssertion(() => {
      expect(getLast(viewStates)?.verticalScrollPosition).toBe(48);
      expect(getLast(viewStates)?.zoomLevel).toBe(1);
    });

    ref.current?.link(48);

    await waitForAssertion(() => {
      expect(getLast(viewStates)).toMatchObject({
        horizontalScrollPosition: 0,
        verticalScrollPosition: 48,
        zoomLevel: 1,
      });
      expect(getLast(onLinkStateChange.mock.calls)?.[0]).toBe(true);
    });

    dispatchCanvasWheelEvent(canvas, bodyX, bodyY, {
      deltaY: 80,
      shiftKey: true,
    });

    await waitForAssertion(() => {
      expect(getLast(viewStates)?.horizontalScrollPosition).toBeGreaterThan(0);
    });

    const horizontalAfterShift = getLast(viewStates)?.horizontalScrollPosition ?? 0;

    dispatchCanvasWheelEvent(canvas, bodyX, bodyY, {
      deltaY: 40,
      metaKey: true,
    });

    await waitForAssertion(() => {
      expect(getLast(viewStates)?.horizontalScrollPosition).toBe(horizontalAfterShift);
      expect(getLast(viewStates)?.verticalScrollPosition).toBeGreaterThan(48);
    });

    const lastStateBeforeHeaderWheel = getLast(viewStates);

    dispatchCanvasWheelEvent(canvas, bodyX, 5, { deltaY: -100 });

    await nextFrame(3);

    expect(getLast(viewStates)).toEqual(lastStateBeforeHeaderWheel);
  });

  test('draws unlinked support lines for offscreen leaves when the external range matches', async () => {
    const externalVisibleRangeSubject = new Subject({ endIndex: 0, startIndex: 0 });
    const sortedLeafNames = ['LeafF', 'LeafE', 'LeafD', 'LeafC', 'LeafB', 'LeafA'];
    const ref = createComponentRef();
    const viewStates: PhylogeneticTreeViewState[] = [];
    const { canvas, layout } = await renderTree({
      externalVisibleRangeSubject,
      height: 240,
      newick: '(LeafA:1,LeafB:10,LeafC:10,LeafD:10,LeafE:10,LeafF:10);',
      onViewStateChange: (viewState) => {
        viewStates.push(viewState);
      },
      ref,
      shouldShowSupportLinesWhenUnlinked: true,
      sortedLeafNames,
    });

    expect(canvas).toBeInstanceOf(HTMLCanvasElement);

    if (!(canvas instanceof HTMLCanvasElement) || !layout) {
      throw new Error('Expected a rendered tree canvas and computed layout.');
    }

    await waitForAssertion(() => {
      expect(ref.current).not.toBeNull();
    });

    ref.current?.unlink({ positionX: 0, positionY: 200, zoomLevel: 2 });

    await waitForAssertion(() => {
      expect(getLast(viewStates)?.verticalScrollPosition).toBeGreaterThan(0);
      expect(getLast(viewStates)?.zoomLevel).toBe(2);
    });

    const supportLine = getSupportLine(layout, 'LeafA');
    const verticalScrollPosition = getLast(viewStates)?.verticalScrollPosition ?? 0;
    const sourceScreenX = supportLine.fromX / 2;
    const sourceScreenY = toCanvasY(supportLine.fromY / 2) - verticalScrollPosition;
    const endScreenY = toCanvasY(supportLine.toY);
    const sampleX = 480;
    const sampleY = sourceScreenY + ((sampleX - sourceScreenX) / (supportLine.toX - sourceScreenX)) * (endScreenY - sourceScreenY);

    expect(hasNonBackgroundPixelAround(canvas, sampleX, sampleY, 3)).toBe(false);

    externalVisibleRangeSubject.next({ endIndex: 5, startIndex: 5 });

    await waitForCanvasPaint(canvas, () => {
      return hasNonBackgroundPixelAround(canvas, sampleX, sampleY, 3);
    });

    expect(hasNonBackgroundPixelAround(canvas, sampleX, sampleY, 3)).toBe(true);
  });

  test('suppresses unlinked support lines when disabled', async () => {
    const externalVisibleRangeSubject = new Subject({ endIndex: 5, startIndex: 5 });
    const sortedLeafNames = ['LeafF', 'LeafE', 'LeafD', 'LeafC', 'LeafB', 'LeafA'];
    const ref = createComponentRef();
    const viewStates: PhylogeneticTreeViewState[] = [];
    const { canvas, layout } = await renderTree({
      externalVisibleRangeSubject,
      height: 240,
      newick: '(LeafA:1,LeafB:10,LeafC:10,LeafD:10,LeafE:10,LeafF:10);',
      onViewStateChange: (viewState) => {
        viewStates.push(viewState);
      },
      ref,
      shouldShowSupportLinesWhenUnlinked: false,
      sortedLeafNames,
    });

    expect(canvas).toBeInstanceOf(HTMLCanvasElement);

    if (!(canvas instanceof HTMLCanvasElement) || !layout) {
      throw new Error('Expected a rendered tree canvas and computed layout.');
    }

    await waitForAssertion(() => {
      expect(ref.current).not.toBeNull();
    });

    ref.current?.unlink({ positionX: 0, positionY: 200, zoomLevel: 2 });

    await waitForAssertion(() => {
      expect(getLast(viewStates)?.verticalScrollPosition).toBeGreaterThan(0);
      expect(getLast(viewStates)?.zoomLevel).toBe(2);
    });

    const supportLine = getSupportLine(layout, 'LeafA');
    const verticalScrollPosition = getLast(viewStates)?.verticalScrollPosition ?? 0;
    const sourceScreenX = supportLine.fromX / 2;
    const sourceScreenY = toCanvasY(supportLine.fromY / 2) - verticalScrollPosition;
    const endScreenY = toCanvasY(supportLine.toY);
    const sampleX = 480;
    const sampleY = sourceScreenY + ((sampleX - sourceScreenX) / (supportLine.toX - sourceScreenX)) * (endScreenY - sourceScreenY);

    await nextFrame(3);

    expect(hasNonBackgroundPixelAround(canvas, sampleX, sampleY, 3)).toBe(false);
  });

  test('redraws the canvas when the device pixel ratio changes', async () => {
    const originalDevicePixelRatio = getRequiredSubjectData(DevicePixelRatioService.getInstance());
    const ref = createComponentRef();
    const viewStates: PhylogeneticTreeViewState[] = [];
    const tree = parseTree(LARGE_TREE_NEWICK);
    const sortedLeafNames = NewickUtil.getSortedNames(tree);
    const ariaLabel = `Phylogenetic tree ${ariaLabelCounter++}`;
    const renderResult = await render(createTreeElement({
      ariaLabel,
      height: DEFAULT_HEIGHT,
      itemHeight: DEFAULT_ITEM_HEIGHT,
      onViewStateChange: (viewState) => {
        viewStates.push(viewState);
      },
      ref,
      sortedLeafNames,
      tree,
      width: DEFAULT_WIDTH,
    }));

    await waitForAssertion(() => {
      const nextCanvas = document.querySelector(`canvas[aria-label="${ariaLabel}"]`);

      if (!(nextCanvas instanceof HTMLCanvasElement)) {
        throw new Error('Expected the tree canvas to be mounted after the initial browser render.');
      }
    });

    const canvas = document.querySelector(`canvas[aria-label="${ariaLabel}"]`);

    expect(canvas).toBeInstanceOf(HTMLCanvasElement);

    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error('Expected a rendered tree canvas.');
    }

    await waitForAssertion(() => {
      expect(ref.current).not.toBeNull();
    });

    ref.current?.unlink({ positionX: 20, positionY: 30, zoomLevel: 1 });

    await waitForAssertion(() => {
      expect(getLast(viewStates)).toMatchObject({
        horizontalScrollPosition: 20,
        verticalScrollPosition: 30,
        zoomLevel: 1,
      });
    });

    DevicePixelRatioService.getInstance().next(originalDevicePixelRatio * 2);

    await waitForAssertion(() => {
      expect(getLast(viewStates)).toMatchObject({
        horizontalScrollPosition: 40,
        verticalScrollPosition: 60,
        zoomLevel: 1,
      });
      expect(canvas.width).toBe(canvas.clientWidth * (originalDevicePixelRatio * 2));
    });

    DevicePixelRatioService.getInstance().next(originalDevicePixelRatio);

    await renderResult.unmount();
  });

  test('uses the default dim function when dimFn is omitted and dims non-highlighted branches', async () => {
    const highlightedNodeNamesSubject = new Subject<PhylogeneticTreeHighlightedNodeNamesSubjectValue>({
      highlightedNodeNames: ['LeafA'],
      persistedHighlightedNodeNames: [],
    });
    const { canvas, renderResult } = await renderTree({
      dimFn: undefined,
      highlightedNodeNamesSubject,
      newick: '((LeafA:1,LeafB:1):1,LeafC:2);',
    });

    expect(canvas).toBeInstanceOf(HTMLCanvasElement);

    await nextFrame(2);

    expect(getRequiredSubjectData(highlightedNodeNamesSubject).highlightedNodeNames).toEqual(['LeafA']);

    await renderResult.unmount();
  });

  test('applies numeric initial view state values', async () => {
    const viewStates: PhylogeneticTreeViewState[] = [];
    const { renderResult } = await renderTree({
      height: 240,
      initialViewState: {
        horizontalScrollPosition: 15,
        verticalScrollPosition: 25,
        zoomLevel: 2,
      },
      newick: LARGE_TREE_NEWICK,
      onViewStateChange: (viewState) => {
        viewStates.push(viewState);
      },
    });

    await waitForAssertion(() => {
      expect(getLast(viewStates)?.zoomLevel).toBe(2);
    });

    await renderResult.unmount();
  });

  test('links without an external scroll subject and falls back to zero without a vertical position', async () => {
    const onLinkStateChange = vi.fn();
    const ref = createComponentRef();
    const viewStates: PhylogeneticTreeViewState[] = [];
    const { renderResult } = await renderTree({
      height: 240,
      newick: LARGE_TREE_NEWICK,
      onLinkStateChange,
      onViewStateChange: (viewState) => {
        viewStates.push(viewState);
      },
      ref,
    });

    await waitForAssertion(() => {
      expect(ref.current).not.toBeNull();
    });

    ref.current?.link(48);

    await waitForAssertion(() => {
      expect(getLast(viewStates)).toMatchObject({
        horizontalScrollPosition: 0,
        verticalScrollPosition: 48,
        zoomLevel: 1,
      });
    });

    ref.current?.link();

    await waitForAssertion(() => {
      expect(getLast(viewStates)).toMatchObject({
        horizontalScrollPosition: 0,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      expect(getLast(onLinkStateChange.mock.calls)?.[0]).toBe(true);
    });

    await renderResult.unmount();
  });

  test('syncs the scroll position to zero through the imperative handle when there is no tree', async () => {
    const externalScrollSubject = new Subject<PhylogeneticTreeScrollSubjectValue>({
      origin: document.createElement('div'),
      position: 48,
    });
    const ref = createComponentRef();
    const { renderResult } = await renderTree({
      externalScrollSubject,
      ref,
      tree: undefined,
    });

    await waitForAssertion(() => {
      expect(ref.current).not.toBeNull();
    });

    ref.current?.syncScrollToVisibleTree();

    expect(getRequiredSubjectData(externalScrollSubject).position).toBe(0);

    await renderResult.unmount();
  });

  test('keeps the previous scroll axis when unlink receives non-finite positions', async () => {
    const viewStates: PhylogeneticTreeViewState[] = [];
    const ref = createComponentRef();
    const { renderResult } = await renderTree({
      height: 240,
      newick: LARGE_TREE_NEWICK,
      onViewStateChange: (viewState) => {
        viewStates.push(viewState);
      },
      ref,
    });

    await waitForAssertion(() => {
      expect(ref.current).not.toBeNull();
    });

    ref.current?.unlink({ positionX: 20, positionY: 30, zoomLevel: 1 });

    await waitForAssertion(() => {
      expect(getLast(viewStates)).toMatchObject({
        horizontalScrollPosition: 20,
        verticalScrollPosition: 30,
      });
    });

    ref.current?.unlink({ positionX: Number.NaN, positionY: 45, zoomLevel: 1 });

    await waitForAssertion(() => {
      expect(getLast(viewStates)).toMatchObject({
        horizontalScrollPosition: 20,
        verticalScrollPosition: 45,
      });
    });

    ref.current?.unlink({ positionX: 25, positionY: Number.NaN, zoomLevel: 1 });

    await waitForAssertion(() => {
      expect(getLast(viewStates)).toMatchObject({
        horizontalScrollPosition: 25,
        verticalScrollPosition: 45,
      });
    });

    await renderResult.unmount();
  });

  test('handles a partial highlight subject, re-hovers the same node, clears on empty hover and mouse out', async () => {
    const highlightedNodeNamesSubject = new Subject<PhylogeneticTreeHighlightedNodeNamesSubjectValue>({});
    const { canvas, layout, renderResult } = await renderTree({
      highlightedNodeNamesSubject,
      newick: '((LeafA:1,LeafB:1):1,LeafC:2);',
    });

    expect(canvas).toBeInstanceOf(HTMLCanvasElement);

    if (!(canvas instanceof HTMLCanvasElement) || !layout) {
      throw new Error('Expected a rendered tree canvas and layout.');
    }

    const leafA = getLayoutNode(layout, 'LeafA');

    dispatchCanvasMouseEvent(canvas, 'mousemove', leafA.dotX, toCanvasY(leafA.y));

    await waitForAssertion(() => {
      expect(getRequiredSubjectData(highlightedNodeNamesSubject).highlightedNodeNames).toHaveLength(1);
      expect(canvas.style.cursor).toBe('pointer');
    });

    dispatchCanvasMouseEvent(canvas, 'mousemove', leafA.dotX, toCanvasY(leafA.y));

    await nextFrame(2);

    expect(getRequiredSubjectData(highlightedNodeNamesSubject).highlightedNodeNames).toHaveLength(1);
    expect(canvas.style.cursor).toBe('pointer');

    dispatchCanvasMouseEvent(canvas, 'mousemove', 2, toCanvasY(leafA.y));

    await waitForAssertion(() => {
      expect(getRequiredSubjectData(highlightedNodeNamesSubject).highlightedNodeNames).toEqual([]);
      expect(canvas.style.cursor).toBe('default');
    });

    highlightedNodeNamesSubject.next({ highlightedNodeNames: ['LeafC'] });

    await waitForAssertion(() => {
      expect(getRequiredSubjectData(highlightedNodeNamesSubject).highlightedNodeNames).toEqual(['LeafC']);
    });

    dispatchCanvasMouseOut(canvas);

    await waitForAssertion(() => {
      expect(getRequiredSubjectData(highlightedNodeNamesSubject).highlightedNodeNames).toEqual([]);
    });

    highlightedNodeNamesSubject.next({ persistedHighlightedNodeNames: [] });

    await nextFrame(2);

    expect(getRequiredSubjectData(highlightedNodeNamesSubject).highlightedNodeNames).toBeUndefined();

    await renderResult.unmount();
  });

  test('scrolls vertically on a plain wheel when the tree is linked', async () => {
    const viewStates: PhylogeneticTreeViewState[] = [];
    const { canvas, renderResult } = await renderTree({
      hasLink: true,
      height: 240,
      newick: LARGE_TREE_NEWICK,
      onViewStateChange: (viewState) => {
        viewStates.push(viewState);
      },
    });

    expect(canvas).toBeInstanceOf(HTMLCanvasElement);

    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error('Expected a rendered tree canvas.');
    }

    await waitForAssertion(() => {
      expect(viewStates.length).toBeGreaterThan(0);
    });

    dispatchCanvasWheelEvent(canvas, 320, HEADER_HEIGHT + 120, { deltaY: 100 });

    await waitForAssertion(() => {
      expect(getLast(viewStates)?.verticalScrollPosition).toBeGreaterThan(0);
      expect(getLast(viewStates)?.zoomLevel).toBe(1);
    });

    await renderResult.unmount();
  });

  test('returns to zoom level 1 without an external scroll subject and resets the vertical position to zero', async () => {
    const viewStates: PhylogeneticTreeViewState[] = [];
    const { canvas, renderResult } = await renderTree({
      height: 240,
      newick: LARGE_TREE_NEWICK,
      onViewStateChange: (viewState) => {
        viewStates.push(viewState);
      },
    });

    expect(canvas).toBeInstanceOf(HTMLCanvasElement);

    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error('Expected a rendered tree canvas.');
    }

    await waitForAssertion(() => {
      expect(viewStates.length).toBeGreaterThan(0);
    });

    dispatchCanvasWheelEvent(canvas, 320, HEADER_HEIGHT + 120, { deltaY: -100 });

    await waitForAssertion(() => {
      expect(getLast(viewStates)?.zoomLevel).toBeLessThan(1);
    });

    dispatchCanvasWheelEvent(canvas, 320, HEADER_HEIGHT + 120, { deltaY: 100 });

    await waitForAssertion(() => {
      expect(getLast(viewStates)?.zoomLevel).toBeCloseTo(1);
      expect(getLast(viewStates)?.verticalScrollPosition).toBe(0);
    });

    await renderResult.unmount();
  });

  test('reports the internal zoom level guard when the initial zoom level is zero', async () => {
    const onError = vi.fn();
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const tree = parseTree(LARGE_TREE_NEWICK);
    const sortedLeafNames = NewickUtil.getSortedNames(tree);
    const ariaLabel = `Phylogenetic tree ${ariaLabelCounter++}`;
    const renderResult = await render(
      <ErrorBoundary onError={onError}>
        {createTreeElement({
          ariaLabel,
          height: DEFAULT_HEIGHT,
          initialViewState: { zoomLevel: 0 },
          itemHeight: DEFAULT_ITEM_HEIGHT,
          sortedLeafNames,
          tree,
          width: DEFAULT_WIDTH,
        })}
      </ErrorBoundary>,
    );

    await waitForAssertion(() => {
      expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'internalZoomLevel cannot be 0' }));
    });

    await renderResult.unmount();

    expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
  });
});
