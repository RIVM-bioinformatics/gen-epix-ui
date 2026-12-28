import {
  Box,
  lighten,
  useTheme,
  useThemeProps,
} from '@mui/material';
import type { Ref } from 'react';
import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { container } from 'tsyringe';
import { DevicePixelRatioService } from '@gen-epix/ui-core/classes/services/DevicePixelRatioService';
import { Subject } from '@gen-epix/ui-core/classes/Subject';
import { useScrollbarSize } from '@gen-epix/ui-core/hooks/useScrollbarSize';
import { useDimensions } from '@gen-epix/ui-core/hooks/useDimensions';
import { useSubscribable } from '@gen-epix/ui-core/hooks/useSubscribable';
import { useDebouncedCallback } from 'use-debounce';

import { TreeService } from '../../classes/services/TreeService';
import type {
  TreeAssembly,
  TreeNode,
  TreePathProperties,
} from '../../models/tree.models';

export type PhylogeneticTreeHighlightedNodeNamesSubjectValue = {
  highlightedNodeNames?: string[];
  persistedHighlightedNodeNames?: string[];
};

export type PhylogeneticTreePathClickEvent = {
  mouseEvent: MouseEvent;
  pathProperties: TreePathProperties;
};

const DEFAULT_DIM_FN = (color: string) => lighten(color, 0.8);
const NO_ANCHOR_GUIDES: number[] = [];

const getSubjectData = <TData,>(subject: { readonly data: TData | undefined }): TData => {
  const data = subject.data;
  if (data === undefined) {
    throw new Error('Expected the subject to have a current value.');
  }
  return data;
};

export interface PhylogeneticTreeComponentTheme {
  anchorGuideColor?: string;
  backgroundColor?: string;
  labelFont?: string;
  regularFillColorSupportLine?: string;
  scaleColor?: string;
  scaleFont?: string;
  supportLineColorLinked?: string;
  supportLineColorUnlinked?: string;
  treeColor?: string;
}

export type PhylogeneticTreeProps = {
  readonly ancestorDotRadius: number;
  readonly anchorGuides?: number[];
  readonly ariaLabel: string;
  readonly collapsedLeaveNodesSubject?: Subject<string[]>;
  readonly dimFn?: (color: string) => string;
  readonly getLeafLabel?: (nodeName: string) => string;
  readonly hasLink?: boolean;
  readonly headerHeight: number;
  readonly highlightedNodeNamesSubject?: Subject<PhylogeneticTreeHighlightedNodeNamesSubjectValue>;
  readonly initialViewState?: Partial<PhylogeneticTreeViewState>;
  readonly itemHeight: number;
  readonly leafDotRadius: number;
  readonly linkedScrollDebounceDelayMs: number;
  readonly maxScaleWidthPx: number;
  readonly maxZoomLevel: number;
  readonly maxZoomSpeed: number;
  readonly minimumDistancePercentageToShowLabel: number;
  readonly minScaleWidthPx: number;
  readonly minZoomLevel: number;
  readonly minZoomSpeed: number;
  readonly nodeNameColors?: { [key: string]: string } | null;
  readonly onCanvasChange?: (canvas?: HTMLCanvasElement) => void;
  readonly onLinkStateChange?: (isLinked: boolean) => void;
  readonly onPathClick?: (event: PhylogeneticTreePathClickEvent) => void;
  readonly onViewStateChange?: (viewState: PhylogeneticTreeViewState) => void;
  readonly panningThreshold: number;
  readonly ref?: Ref<PhylogeneticTreeRef>;
  readonly scaleIncrements: number[];
  readonly scrollSubject?: Subject<PhylogeneticTreeScrollSubjectValue>;
  readonly shouldShowDistances?: boolean;
  readonly shouldShowLeafLabels?: boolean;
  readonly shouldShowSupportLinesWhenUnlinked: boolean;
  readonly sortedLeafNames: string[];
  readonly tree?: TreeNode;
  readonly treePadding: number;
  readonly visibleRangeSubject?: Subject<PhylogeneticTreeVisibleRangeSubjectValue>;
};

export interface PhylogeneticTreeRef {
  link: (verticalPosition?: number) => void;
  syncScrollToVisibleTree: () => void;
  unlink: (viewState: { positionX: number; positionY: number; zoomLevel: number }) => void;
}

export type PhylogeneticTreeScrollSubjectValue = {
  origin: HTMLElement;
  position: number;
};

export type PhylogeneticTreeViewState = {
  horizontalScrollPosition: number;
  verticalScrollPosition: number;
  zoomLevel: number;
};

export type PhylogeneticTreeVisibleRangeSubjectValue = {
  endIndex: number;
  startIndex: number;
};

type LeafLabelMeasurements = {
  canvas: HTMLCanvasElement;
  font: string;
  labels: string[];
  width: number;
};

type PhylogeneticTreeAssemblyState = {
  collapsedLeaveNodesSubject?: Subject<string[]>;
  isLinked: boolean;
  rootNode: TreeNode;
  treeAssembly: TreeAssembly;
};

export const PhylogeneticTree = (inProps: PhylogeneticTreeProps) => {
  const {
    ancestorDotRadius,
    anchorGuides = NO_ANCHOR_GUIDES,
    ariaLabel,
    collapsedLeaveNodesSubject,
    dimFn = DEFAULT_DIM_FN,
    getLeafLabel,
    hasLink,
    headerHeight,
    highlightedNodeNamesSubject,
    initialViewState,
    itemHeight,
    leafDotRadius,
    linkedScrollDebounceDelayMs,
    maxScaleWidthPx,
    maxZoomLevel,
    maxZoomSpeed,
    minimumDistancePercentageToShowLabel,
    minScaleWidthPx,
    minZoomLevel,
    minZoomSpeed,
    nodeNameColors,
    onCanvasChange,
    onLinkStateChange,
    onPathClick,
    onViewStateChange,
    panningThreshold,
    ref,
    scaleIncrements,
    scrollSubject,
    shouldShowDistances,
    shouldShowLeafLabels,
    shouldShowSupportLinesWhenUnlinked,
    sortedLeafNames,
    tree,
    treePadding,
    visibleRangeSubject,
  } = useThemeProps({ name: 'GenEpixUiPhylogeneticTree', props: inProps });
  const theme = useTheme();
  const treeService = useMemo(() => container.resolve(TreeService), []);
  const phylogeneticTreeTheme = useMemo<PhylogeneticTreeComponentTheme>(() => ({
    ...{
      anchorGuideColor: theme.palette.text.primary,
      backgroundColor: theme.palette.background.paper,
      labelFont: `bold 0.8rem ${theme.typography.fontFamily}`,
      regularFillColorSupportLine: theme.palette.divider,
      scaleColor: 'rgba(0, 0, 0, 0.87)',
      scaleFont: `bold 0.8rem ${theme.typography.fontFamily}`,
      supportLineColorLinked: '#000',
      supportLineColorUnlinked: lighten('#000', 0.75),
      treeColor: '#000',
    } satisfies PhylogeneticTreeComponentTheme,
    ...(theme.components?.GenEpixUiPhylogeneticTree ?? {}),
  }), [theme]);
  const leafLabelFont = phylogeneticTreeTheme.labelFont ?? `bold 0.8rem ${theme.typography.fontFamily}`;

  const scrollbarSize = useScrollbarSize();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { dimensions: { height, width } } = useDimensions(containerRef);
  const [treeCanvas, setTreeCanvas] = useState<HTMLCanvasElement>();
  const [treeAssemblyState, setTreeAssemblyState] = useState<null | PhylogeneticTreeAssemblyState>(null);
  const treeAssembly = treeAssemblyState?.treeAssembly ?? null;
  const [leafLabelMeasurements, setLeafLabelMeasurements] = useState<LeafLabelMeasurements>();
  const [devicePixelRatio, setDevicePixelRatio] = useState<number>(() => getSubjectData(DevicePixelRatioService.getInstance()));
  const [isLinked, setIsLinked] = useState(hasLink ?? false);
  const canvasScrollSubject = useMemo(() => new Subject<{ x: number; y: number }>({ x: 0, y: 0 }), []);
  const zoomLevelSubject = useMemo(() => new Subject<number>(initialViewState?.zoomLevel !== undefined && !Number.isNaN(initialViewState.zoomLevel) ? initialViewState.zoomLevel : 1), [initialViewState]);
  const scrollPositionSubject = useMemo(() => new Subject<{ horizontal: number; vertical: number }>({
    horizontal: initialViewState?.horizontalScrollPosition !== undefined && !Number.isNaN(initialViewState.horizontalScrollPosition) ? initialViewState.horizontalScrollPosition : 0,
    vertical: initialViewState?.verticalScrollPosition !== undefined && !Number.isNaN(initialViewState.verticalScrollPosition) ? initialViewState.verticalScrollPosition : 0,
  }), [initialViewState]);

  const treeCanvasWidth = width;
  const treeCanvasHeight = Math.max(0, height - headerHeight);
  const combinedCanvasHeight = Math.max(0, height);
  const leafLabels = useMemo(() => shouldShowLeafLabels
    ? sortedLeafNames.map(nodeName => getLeafLabel?.(nodeName) ?? nodeName)
    : [], [getLeafLabel, shouldShowLeafLabels, sortedLeafNames]);
  const currentLeafLabelMeasurements = shouldShowLeafLabels === true &&
    !!treeCanvas &&
    leafLabelMeasurements?.canvas === treeCanvas &&
    leafLabelMeasurements.font === leafLabelFont &&
    leafLabelMeasurements.labels === leafLabels
    ? leafLabelMeasurements
    : undefined;
  const leafLabelMeasurementsAreCurrent = currentLeafLabelMeasurements !== undefined;
  const leafLabelDotGap = leafDotRadius * 2;
  const leafLabelRightPadding = leafDotRadius;
  const leafLabelSpace = currentLeafLabelMeasurements && leafLabels.some(label => label.length > 0)
    ? currentLeafLabelMeasurements.width + leafLabelDotGap + leafLabelRightPadding
    : 0;
  const unreservedTreeWidth = treeCanvasWidth - (2 * treePadding);
  const treeWidthMinusPadding = shouldShowLeafLabels
    ? Math.max(1, unreservedTreeWidth - leafLabelSpace)
    : unreservedTreeWidth;
  const pixelToGeneticDistanceRatio = tree?.maxBranchLength ? treeWidthMinusPadding / tree.maxBranchLength.toNumber() : null;
  const treeAssemblyMatchesInputs = !!treeAssemblyState &&
    treeAssemblyState.rootNode === tree &&
    treeAssemblyState.isLinked === isLinked &&
    treeAssemblyState.collapsedLeaveNodesSubject === collapsedLeaveNodesSubject;
  const visibleTreeSize = !isLinked && treeAssemblyState && treeAssemblyMatchesInputs
    ? treeAssemblyState.treeAssembly.nodeLabels.length
    : tree?.size ?? 0;
  const fullTreeHeight = tree?.size ? (tree.size * itemHeight) + scrollbarSize : itemHeight;
  const treeHeight = tree?.size ? (visibleTreeSize * itemHeight) + scrollbarSize : itemHeight;

  const handleTreeCanvasRef = useCallback((canvas: HTMLCanvasElement | null) => {
    setTreeCanvas(canvas ?? undefined);
  }, []);

  useLayoutEffect(() => {
    if (!shouldShowLeafLabels || !treeCanvas) {
      return;
    }

    const longestTextWidth = treeService.getLongestTextWidth({
      canvas: treeCanvas,
      font: leafLabelFont,
      texts: leafLabels,
    });
    setLeafLabelMeasurements({
      canvas: treeCanvas,
      font: leafLabelFont,
      labels: leafLabels,
      width: longestTextWidth,
    });
  }, [leafLabelFont, leafLabels, shouldShowLeafLabels, treeCanvas, treeService]);

  useEffect(() => {
    onLinkStateChange?.(isLinked);
  }, [isLinked, onLinkStateChange]);

  useEffect(() => {
    if (!onCanvasChange) {
      return;
    }
    onCanvasChange(treeCanvas);

    return () => {
      if (treeCanvas) {
        onCanvasChange(undefined);
      }
    };
  }, [treeCanvas, onCanvasChange]);

  useEffect(() => {
    if (!onViewStateChange) {
      return;
    }

    const emitViewState = () => {
      onViewStateChange({
        horizontalScrollPosition: getSubjectData(scrollPositionSubject).horizontal,
        verticalScrollPosition: getSubjectData(scrollPositionSubject).vertical,
        zoomLevel: getSubjectData(zoomLevelSubject),
      });
    };

    const unsubscribeFromZoomLevelSubject = zoomLevelSubject.subscribe(() => {
      emitViewState();
    });
    const unsubscribeFromScrollPositionSubject = scrollPositionSubject.subscribe(() => {
      emitViewState();
    });

    emitViewState();

    return () => {
      unsubscribeFromZoomLevelSubject();
      unsubscribeFromScrollPositionSubject();
    };
  }, [onViewStateChange, scrollPositionSubject, zoomLevelSubject]);

  useEffect(() => {
    let zoomLevel = getSubjectData(zoomLevelSubject);

    const updateIsLinked = () => {
      if (isLinked && zoomLevel !== 1) {
        setIsLinked(false);
      }
    };

    const unsubscribeFromZoomLevelSubject = zoomLevelSubject.subscribe((data) => {
      zoomLevel = data;
      updateIsLinked();
    });
    updateIsLinked();

    return () => {
      unsubscribeFromZoomLevelSubject();
    };
  }, [isLinked, zoomLevelSubject]);

  useEffect(() => {
    const unsubscribe = canvasScrollSubject.subscribe((data) => {
      scrollPositionSubject.next({
        horizontal: data.x !== undefined && !Number.isNaN(data.x) ? data.x : getSubjectData(scrollPositionSubject).horizontal,
        vertical: data.y !== undefined && !Number.isNaN(data.y) ? data.y : getSubjectData(scrollPositionSubject).vertical,
      });
    });

    return () => {
      unsubscribe();
    };
  }, [canvasScrollSubject, scrollPositionSubject]);

  const emitScrollPosition = useCallback((position: number) => {
    if (!scrollSubject || !scrollContainerRef.current) {
      return;
    }

    scrollSubject.next({
      origin: scrollContainerRef.current,
      position,
    });
  }, [scrollSubject]);

  const updateScrollSubjectDebounced = useDebouncedCallback((position: number) => {
    if (!scrollSubject || !scrollContainerRef.current) {
      return;
    }

    scrollSubject.next({
      origin: scrollContainerRef.current,
      position: position / devicePixelRatio,
    });
  }, linkedScrollDebounceDelayMs, { leading: true, trailing: true });

  const updateScrollPosition = useCallback((params: { internalZoomLevel: number; isLinked?: boolean; positionX: number; positionY: number; treeHeight?: number }) => {
    const { internalZoomLevel, positionX, positionY } = params;
    if (internalZoomLevel === 0) {
      throw new Error('internalZoomLevel cannot be 0');
    }

    const { newPositionX, newPositionY } = treeService.getSanitizedScrollPosition({
      devicePixelRatio,
      headerHeight,
      internalZoomLevel,
      isLinked: params.isLinked ?? isLinked,
      positionX,
      positionY,
      treeCanvasHeight,
      treeCanvasWidth,
      treeHeight: params.treeHeight ?? treeHeight,
      treePadding,
    });

    const positionYChanged = newPositionY !== getSubjectData(canvasScrollSubject).y;

    canvasScrollSubject.next({
      x: newPositionX,
      y: newPositionY,
    });

    if (isLinked && internalZoomLevel === 1 && positionYChanged) {
      updateScrollSubjectDebounced(newPositionY);
    }
  }, [canvasScrollSubject, devicePixelRatio, headerHeight, isLinked, treeCanvasHeight, treeCanvasWidth, treeHeight, treePadding, treeService, updateScrollSubjectDebounced]);

  useEffect(() => {
    updateScrollPosition({
      internalZoomLevel: getSubjectData(zoomLevelSubject),
      positionX: getSubjectData(canvasScrollSubject).x,
      positionY: getSubjectData(canvasScrollSubject).y,
    });
  }, [canvasScrollSubject, updateScrollPosition, zoomLevelSubject]);

  const link = useCallback((verticalPosition?: number) => {
    const nextVerticalPosition = verticalPosition ?? scrollSubject?.data?.position ?? 0;

    zoomLevelSubject.next(1);
    setIsLinked(true);
    updateScrollPosition({
      internalZoomLevel: 1,
      isLinked: true,
      positionX: 0,
      positionY: nextVerticalPosition,
      treeHeight: fullTreeHeight,
    });

    if (verticalPosition !== undefined) {
      emitScrollPosition(nextVerticalPosition);
    }
  }, [emitScrollPosition, fullTreeHeight, scrollSubject, updateScrollPosition, zoomLevelSubject]);

  const unlink = useCallback((viewState: { positionX: number; positionY: number; zoomLevel: number }) => {
    setIsLinked(false);
    zoomLevelSubject.next(viewState.zoomLevel);
    updateScrollPosition({
      internalZoomLevel: viewState.zoomLevel,
      positionX: viewState.positionX,
      positionY: viewState.positionY,
    });
  }, [updateScrollPosition, zoomLevelSubject]);

  const syncScrollToVisibleTree = useCallback(() => {
    if (!tree?.size) {
      link(0);
      return;
    }

    const newScrollPosition = treeService.getScrollPositionFromTreeVisibility({
      itemHeight,
      treeCanvasHeight,
      treeHeight: fullTreeHeight,
      treeSize: tree.size,
      verticalScrollPosition: getSubjectData(scrollPositionSubject).vertical,
      zoomLevel: getSubjectData(zoomLevelSubject),
    });

    link(newScrollPosition);
  }, [fullTreeHeight, itemHeight, link, scrollPositionSubject, tree, treeCanvasHeight, treeService, zoomLevelSubject]);

  useImperativeHandle(ref, () => ({
    link,
    syncScrollToVisibleTree,
    unlink,
  }), [link, syncScrollToVisibleTree, unlink]);

  const devicePixelRatioServiceCallback = useCallback((newDevicePixelRatio: number | undefined, previousDevicePixelRatio: number | undefined) => {
    if (newDevicePixelRatio === undefined || previousDevicePixelRatio === undefined) {
      throw new Error('Device pixel ratio updates require current and previous values.');
    }
    canvasScrollSubject.next({
      x: (getSubjectData(canvasScrollSubject).x / previousDevicePixelRatio) * newDevicePixelRatio,
      y: (getSubjectData(canvasScrollSubject).y / previousDevicePixelRatio) * newDevicePixelRatio,
    });
    setDevicePixelRatio(newDevicePixelRatio);
  }, [canvasScrollSubject]);

  useSubscribable(DevicePixelRatioService.getInstance(), {
    callback: devicePixelRatioServiceCallback,
  });

  const getTickerMarkScale = useCallback((zoomLevel: number) => {
    if (!tree) {
      throw new Error('A tree is required to calculate its ticker mark scale.');
    }
    if (!tree.maxBranchLength) {
      throw new Error('Tree nodes must have a maximum branch length.');
    }
    return treeService.getTickerMarkScale({
      geneticTreeWidth: tree.maxBranchLength,
      maxScaleWidthPx,
      minGeneticScaleUnit: treeService.getMinGeneticScaleUnit(tree),
      minScaleWidthPx,
      scaleIncrements,
      treeWidthMinusPadding,
      zoomLevel,
    });
  }, [maxScaleWidthPx, minScaleWidthPx, scaleIncrements, tree, treeService, treeWidthMinusPadding]);

  const getPathPropertiesFromCanvas = useCallback((canvas: HTMLCanvasElement, event: MouseEvent): TreePathProperties | undefined => {
    if (!treeAssembly) {
      return undefined;
    }
    return treeService.getPathPropertiesFromCanvas({
      canvas,
      devicePixelRatio,
      event,
      treeAssembly,
    });
  }, [devicePixelRatio, treeAssembly, treeService]);

  useEffect(() => {
    if (!scrollSubject) {
      return;
    }

    let scrollData = scrollSubject.data;
    let zoomLevel = getSubjectData(zoomLevelSubject);

    const update = () => {
      if (!scrollData || scrollData.origin === scrollContainerRef.current) {
        return;
      }
      if (isLinked && zoomLevel === 1) {
        canvasScrollSubject.next({
          x: getSubjectData(canvasScrollSubject).x * devicePixelRatio,
          y: scrollData.position * devicePixelRatio,
        });
      }
    };

    const unsubscribeFromScrollSubject = scrollSubject.subscribe((data) => {
      scrollData = data;
      update();
    });

    const unsubscribeFromZoomLevelSubject = zoomLevelSubject.subscribe((data) => {
      zoomLevel = data;
      update();
    });

    return () => {
      unsubscribeFromScrollSubject();
      unsubscribeFromZoomLevelSubject();
    };
  }, [canvasScrollSubject, devicePixelRatio, scrollSubject, isLinked, zoomLevelSubject]);

  useEffect(() => {
    if (!tree || !pixelToGeneticDistanceRatio || (shouldShowLeafLabels && !leafLabelMeasurementsAreCurrent)) {
      setTreeAssemblyState(null);
      return;
    }

    const assembleTree = (collapsedLeaveNodes: string[] = collapsedLeaveNodesSubject?.data ?? []) => {
      setTreeAssemblyState({
        collapsedLeaveNodesSubject,
        isLinked,
        rootNode: tree,
        treeAssembly: treeService.assembleTree({
          ancestorDotRadius,
          collapsedLeaveNodes: isLinked ? [] : collapsedLeaveNodes,
          itemHeight,
          leafDotRadius,
          minimumDistancePercentageToShowLabel,
          pixelToGeneticDistanceRatio,
          rootNode: tree,
          sortedLeafNames,
          treeCanvasWidth,
          treePadding,
        }),
      });
    };
    const unsubscribe = collapsedLeaveNodesSubject?.subscribe(assembleTree);
    assembleTree();

    return () => {
      unsubscribe?.();
    };
  }, [ancestorDotRadius, collapsedLeaveNodesSubject, isLinked, itemHeight, leafDotRadius, sortedLeafNames, minimumDistancePercentageToShowLabel, pixelToGeneticDistanceRatio, shouldShowLeafLabels, leafLabelMeasurementsAreCurrent, tree, treeCanvasWidth, treePadding, treeService]);

  useEffect(() => {
    const currentTreeAssembly = treeAssembly;
    if (!treeCanvas || !currentTreeAssembly || !tree?.maxBranchLength || !pixelToGeneticDistanceRatio
      || (shouldShowLeafLabels && !leafLabelMeasurementsAreCurrent)) {
      return;
    }

    let animationFrameId: number;
    const geneticTreeWidth = tree.maxBranchLength;
    const currentPixelToGeneticDistanceRatio = pixelToGeneticDistanceRatio;
    let zoomLevel: number = getSubjectData(zoomLevelSubject);
    let tickerMarkScale = getTickerMarkScale(zoomLevel);
    let highlightedNodeNames: string[] = [...highlightedNodeNamesSubject?.data?.highlightedNodeNames ?? [], ...highlightedNodeNamesSubject?.data?.persistedHighlightedNodeNames ?? []];
    let scrollPosition = scrollSubject?.data?.position ?? 0;
    let horizontalScrollPosition = getSubjectData(scrollPositionSubject).horizontal;
    let verticalScrollPosition = getSubjectData(scrollPositionSubject).vertical;
    let range = visibleRangeSubject?.data;

    const render = () => {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = requestAnimationFrame(() => {
        treeService.drawTreeCanvas({
          anchorGuideColor: phylogeneticTreeTheme.anchorGuideColor,
          anchorGuides,
          backgroundColor: phylogeneticTreeTheme.backgroundColor ?? theme.palette.background.paper,
          canvas: treeCanvas,
          devicePixelRatio,
          dimFn,
          geneticTreeWidth,
          getLeafLabel,
          headerHeight,
          highlightedNodeNames,
          horizontalScrollPosition,
          isLinked,
          itemHeight,
          labelFont: leafLabelFont,
          leafLabelRightPadding,
          nodeNameColors: nodeNameColors ?? null,
          pixelToGeneticDistanceRatio: currentPixelToGeneticDistanceRatio,
          range: range ?? { endIndex: sortedLeafNames.length, startIndex: 0 },
          regularFillColorSupportLine: phylogeneticTreeTheme.regularFillColorSupportLine ?? theme.palette.divider,
          scaleColor: phylogeneticTreeTheme.scaleColor ?? 'rgba(0, 0, 0, 0.87)',
          scaleFont: phylogeneticTreeTheme.scaleFont ?? `bold 0.8rem ${theme.typography.fontFamily}`,
          scrollPosition,
          shouldShowDistances,
          shouldShowLeafLabels,
          shouldShowSupportLinesWhenUnlinked,
          supportLineColorLinked: phylogeneticTreeTheme.supportLineColorLinked ?? '#000',
          supportLineColorUnlinked: phylogeneticTreeTheme.supportLineColorUnlinked ?? lighten('#000', 0.75),
          tickerMarkScale,
          treeAssembly: currentTreeAssembly,
          treeCanvasHeight,
          treeCanvasWidth,
          treeColor: phylogeneticTreeTheme.treeColor ?? '#000',
          treePadding,
          verticalScrollPosition,
          zoomLevel,
        });
      });
    };

    const unsubscribeFromHighlighting = highlightedNodeNamesSubject ? highlightedNodeNamesSubject.subscribe((data) => {
      highlightedNodeNames = [...data.highlightedNodeNames ?? [], ...data.persistedHighlightedNodeNames ?? []];
      render();
    }) : (): null => null;

    const unsubscribeFromScrollPositionSubject = scrollPositionSubject.subscribe((data) => {
      horizontalScrollPosition = data.horizontal;
      verticalScrollPosition = data.vertical;
      render();
    });

    const unsubscribeFromZoomLevelSubject = zoomLevelSubject.subscribe((data) => {
      zoomLevel = data;
      tickerMarkScale = getTickerMarkScale(data);
      render();
    });

    const unsubscribeFromScrollSubject = scrollSubject?.subscribe((data) => {
      if (data.origin === scrollContainerRef.current) {
        return;
      }
      scrollPosition = data.position;
      render();
    });

    const unsubscribeFromVisibleRangeSubject = visibleRangeSubject?.subscribe((data) => {
      range = data;
      render();
    });

    render();

    return () => {
      unsubscribeFromHighlighting();
      unsubscribeFromScrollSubject?.();
      unsubscribeFromScrollPositionSubject();
      unsubscribeFromZoomLevelSubject();
      unsubscribeFromVisibleRangeSubject?.();
      cancelAnimationFrame(animationFrameId);
    };
  }, [
    anchorGuides,
    devicePixelRatio,
    dimFn,
    getTickerMarkScale,
    headerHeight,
    highlightedNodeNamesSubject,
    isLinked,
    itemHeight,
    leafLabelFont,
    leafLabelRightPadding,
    leafLabelMeasurementsAreCurrent,
    nodeNameColors,
    pixelToGeneticDistanceRatio,
    phylogeneticTreeTheme,
    scrollPositionSubject,
    scrollSubject,
    shouldShowDistances,
    shouldShowLeafLabels,
    shouldShowSupportLinesWhenUnlinked,
    sortedLeafNames.length,
    getLeafLabel,
    tree,
    treeAssembly,
    treeCanvas,
    treeCanvasHeight,
    treeCanvasWidth,
    treePadding,
    treeService,
    visibleRangeSubject,
    zoomLevelSubject,
    theme,
  ]);

  useEffect(() => {
    if (!treeCanvas) {
      return;
    }

    let zoomLevel = getSubjectData(zoomLevelSubject);

    let pos = {
      currentX: 0,
      currentY: 0,
      x: 0,
      y: 0,
    };
    let followMouse = false;

    const clearHighlighting = () => {
      if (highlightedNodeNamesSubject?.data?.highlightedNodeNames?.length) {
        highlightedNodeNamesSubject.next({
          highlightedNodeNames: [],
          persistedHighlightedNodeNames: highlightedNodeNamesSubject?.data?.persistedHighlightedNodeNames ?? [],
        });
      }
    };

    const isEventInHeader = (event: MouseEvent | WheelEvent) => event.offsetY < headerHeight;

    const onMouseDown = (event: MouseEvent) => {
      if (isEventInHeader(event)) {
        treeCanvas.style.cursor = 'default';
        return;
      }

      pos = {
        currentX: getSubjectData(canvasScrollSubject).x,
        currentY: getSubjectData(canvasScrollSubject).y,
        x: event.clientX,
        y: event.clientY,
      };
      followMouse = true;
    };

    const onMouseMove = (event: MouseEvent) => {
      if (isEventInHeader(event)) {
        followMouse = false;
        treeCanvas.style.cursor = 'default';
        clearHighlighting();
        return;
      }

      if (followMouse) {
        treeCanvas.style.cursor = 'move';

        const deltaX = event.clientX - pos.x;
        const deltaY = event.clientY - pos.y;
        const scrollPositionX = hasLink && isLinked ? pos.currentX : pos.currentX - deltaX;
        const scrollPositionY = pos.currentY - deltaY;

        let sanitizedScrollPositionX = scrollPositionX;
        if (zoomLevel === 1 && Math.abs(deltaX) < panningThreshold && pos.currentX === 0) {
          sanitizedScrollPositionX = 0;
        }
        updateScrollPosition({ internalZoomLevel: zoomLevel, positionX: sanitizedScrollPositionX, positionY: scrollPositionY });
        return;
      }

      const pathProperties = getPathPropertiesFromCanvas(treeCanvas, event);
      if (pathProperties) {
        treeCanvas.style.cursor = 'pointer';
        if (highlightedNodeNamesSubject?.data?.highlightedNodeNames !== pathProperties.subTreeLeaveNames) {
          highlightedNodeNamesSubject?.next({
            highlightedNodeNames: pathProperties.subTreeLeaveNames,
            persistedHighlightedNodeNames: highlightedNodeNamesSubject?.data?.persistedHighlightedNodeNames ?? [],
          });
        }
      } else {
        treeCanvas.style.cursor = 'default';
        clearHighlighting();
      }
    };

    const onMouseUp = (event: MouseEvent) => {
      followMouse = false;

      if (isEventInHeader(event)) {
        return;
      }

      const pathProperties = getPathPropertiesFromCanvas(treeCanvas, event);
      if (pathProperties) {
        onPathClick?.({
          mouseEvent: event,
          pathProperties,
        });
      }
    };

    const onMouseWheel = (event: WheelEvent) => {
      event.preventDefault();

      if (isEventInHeader(event)) {
        return;
      }

      if (event.shiftKey) {
        updateScrollPosition({ internalZoomLevel: zoomLevel, positionX: getSubjectData(canvasScrollSubject).x + (event.deltaX || event.deltaY), positionY: getSubjectData(canvasScrollSubject).y });
        return;
      }
      if (event.metaKey || event.ctrlKey || (hasLink && isLinked)) {
        updateScrollPosition({ internalZoomLevel: zoomLevel, positionX: getSubjectData(canvasScrollSubject).x, positionY: getSubjectData(canvasScrollSubject).y + (event.deltaX || event.deltaY) });
        return;
      }

      const zoomSpeed = Math.min(maxZoomSpeed, Math.max(minZoomSpeed, treeHeight / treeCanvasHeight * 0.2));
      const newZoomLevel = Math.min(maxZoomLevel, Math.max(minZoomLevel, zoomLevel + (event.deltaY > 0 ? zoomSpeed : -zoomSpeed)));
      const treeBodyOffsetY = event.offsetY - headerHeight;

      const newScrollPositionY = treeService.getNewScrollPositionForZoomLevel({
        currentZoomLevel: zoomLevel,
        dimensionSize: treeHeight,
        eventOffset: treeBodyOffsetY,
        newZoomLevel,
        scrollPosition: getSubjectData(canvasScrollSubject).y,
      });
      const newScrollPositionX = treeService.getNewScrollPositionForZoomLevel({
        currentZoomLevel: zoomLevel,
        dimensionSize: treeCanvasWidth,
        eventOffset: event.offsetX,
        newZoomLevel,
        scrollPosition: getSubjectData(canvasScrollSubject).x,
      });
      zoomLevelSubject.next(newZoomLevel);
      if (newZoomLevel !== 1) {
        updateScrollPosition({ internalZoomLevel: newZoomLevel, positionX: newScrollPositionX, positionY: newScrollPositionY });
      } else {
        updateScrollPosition({ internalZoomLevel: 1, positionX: newScrollPositionX, positionY: scrollSubject?.data?.position ?? 0 });
      }
    };

    const onMouseOut = () => {
      followMouse = false;
      clearHighlighting();
    };

    const unsubscribeFromZoomLevelSubject = zoomLevelSubject.subscribe((data) => {
      zoomLevel = data;
    });

    treeCanvas.addEventListener('mousemove', onMouseMove);
    treeCanvas.addEventListener('mousedown', onMouseDown);
    treeCanvas.addEventListener('mouseup', onMouseUp);
    treeCanvas.addEventListener('mouseout', onMouseOut);
    treeCanvas.addEventListener('wheel', onMouseWheel, { passive: false });

    return () => {
      treeCanvas.removeEventListener('mousemove', onMouseMove);
      treeCanvas.removeEventListener('mousedown', onMouseDown);
      treeCanvas.removeEventListener('mouseup', onMouseUp);
      treeCanvas.removeEventListener('mouseout', onMouseOut);
      treeCanvas.removeEventListener('wheel', onMouseWheel);
      unsubscribeFromZoomLevelSubject();
    };
  }, [
    canvasScrollSubject,
    highlightedNodeNamesSubject,
    scrollSubject,
    getPathPropertiesFromCanvas,
    headerHeight,
    maxZoomLevel,
    maxZoomSpeed,
    minZoomLevel,
    minZoomSpeed,
    onPathClick,
    panningThreshold,
    treeCanvas,
    treeCanvasHeight,
    treeCanvasWidth,
    treeHeight,
    updateScrollPosition,
    zoomLevelSubject,
    hasLink,
    isLinked,
    treeService,
  ]);

  const shouldRenderCanvas = !!tree && treeCanvasWidth > 0 && (tree.size ?? 0) > 0;

  return (
    <Box
      ref={containerRef}
      sx={{
        height: '100%',
        overflow: 'clip',
        position: 'relative',
        width: '100%',
      }}
    >
      <Box
        ref={scrollContainerRef}
        sx={{
          height: combinedCanvasHeight,
          overflowY: 'hidden',
          position: 'absolute',
          width: treeCanvasWidth,
        }}
      >
        {shouldRenderCanvas && (
          <Box
            aria-label={ariaLabel}
            component={'canvas'}
            ref={handleTreeCanvasRef}
            role={'figure'}
            sx={{
              height: combinedCanvasHeight,
              width: treeCanvasWidth,
            }}
          />
        )}
      </Box>
    </Box>
  );
};
