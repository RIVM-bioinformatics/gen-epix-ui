import { Decimal } from 'decimal.js';
import first from 'lodash/first';
import last from 'lodash/last';
import { singleton } from 'tsyringe';
import { NumberUtil } from '@gen-epix/ui-core/utils/NumberUtil';

import type {
  TreeAssembly,
  TreeNode,
  TreePathProperties,
} from '../../../models/tree.models';
import { DistanceLabelUtil } from '../../../utils/DistanceLabelUtil';

export type TreeCutoffPoint = {
  clusterCount: number;
  cutoffDistance: number;
};

type NodeAssemblyResult = {
  firstLeafY: number;
  lastLeafY: number;
  nodeNames: string[];
  x: number;
  y: number;
};

type SanitizeResult = { node: TreeNode; nodesToMove: TreeNode[] } | null;

type TickerMarkScale = {
  geneticDistanceOfSingleLine: number;
  minGeneticScaleUnit: Decimal;
  numberOfLines: number;
};

type TreeAssemblyContext = {
  ancestorDotRadius: number;
  itemHeight: number;
  leafDotRadius: number;
  minimumDistancePercentageToShowLabel: number;
  pixelToGeneticDistanceRatio: number;
  rootNode: TreeNode;
  treeAssembly: TreeAssembly;
  treeCanvasWidth: number;
  treePadding: number;
};

const getNodeName = (node: TreeNode): string => {
  return node.name ?? '';
};

const getRequiredMaxBranchLength = (node: TreeNode): Decimal => {
  if (!node.maxBranchLength) {
    throw new Error('Tree nodes must have a maximum branch length.');
  }
  return node.maxBranchLength;
};

@singleton()
export class TreeService {
  private readonly pathVerticalBounds = new WeakMap<Path2D, { maxY: number; minY: number }>();

  /**
   * Traverses the tree and produces a {@link TreeAssembly} containing all
   * pre-computed `Path2D` shapes and metadata needed to render the tree.
   *
   * Leaf nodes are assembled in DFS order (incrementing `leafIndex`), which
   * determines their vertical position. Fake-distance ancestors are centered
   * between their outermost descendant leaves; other ancestors use the midpoint
   * of their first and last child.
   *
   * @param params.rootNode - The root of the tree to assemble.
   * @param params.treeCanvasWidth - Width of the tree canvas in pixels, used for support lines.
   * @param params.pixelToGeneticDistanceRatio - Pixels per unit of genetic distance.
   * @param params.itemHeight - Height of each row/item in pixels.
   * @param params.sortedLeafNames - Custom sorting order of leaf nodes by name, derived from ordering (e.g. table row order). Must contain all leaf node names.
   * @param params.collapsedLeaveNodes - Leaf names whose complete ancestor subtrees should be represented as one row.
   * @returns A fully populated {@link TreeAssembly} ready for rendering.
   */
  public assembleTree(params: { ancestorDotRadius: number; collapsedLeaveNodes?: string[]; itemHeight: number; leafDotRadius: number; minimumDistancePercentageToShowLabel: number; pixelToGeneticDistanceRatio: number; rootNode: null | TreeNode; sortedLeafNames: string[]; treeCanvasWidth: number; treePadding: number }): TreeAssembly {
    const { ancestorDotRadius, collapsedLeaveNodes = [], itemHeight, leafDotRadius, minimumDistancePercentageToShowLabel, pixelToGeneticDistanceRatio, rootNode, sortedLeafNames, treeCanvasWidth, treePadding } = params;
    let leafIndex = 0;
    const collapsedLeaveNodeNames = new Set(collapsedLeaveNodes);
    const sortedLeafIndices = new Map<string, number>();
    sortedLeafNames.forEach((name, index) => {
      if (!sortedLeafIndices.has(name)) {
        sortedLeafIndices.set(name, index);
      }
    });
    const treeAssembly: TreeAssembly = {
      ancestorNodes: [],
      distanceTexts: [],
      horizontalAncestorTreeLines: [],
      horizontalLinePathPropertiesMap: new Map(),
      leafNodes: [],
      leafTreeLines: [],
      nodeLabels: [],
      nodePathPropertiesMap: new Map(),
      supportLines: [],
      verticalAncestorTreeLines: [],
      verticalLinePathPropertiesMap: new Map(),
    };

    if (!rootNode) {
      return treeAssembly;
    }

    const treeAssemblyContext: TreeAssemblyContext = {
      ancestorDotRadius,
      itemHeight,
      leafDotRadius,
      minimumDistancePercentageToShowLabel,
      pixelToGeneticDistanceRatio,
      rootNode,
      treeAssembly,
      treeCanvasWidth,
      treePadding,
    };

    const traverseTree = (node: TreeNode, distance = 0): NodeAssemblyResult => {
      const subTreeLeaveNames = node.subTreeLeaveNames ?? [];
      if (
        node.children?.length &&
        subTreeLeaveNames.length > 0 &&
        subTreeLeaveNames.every(leaveName => collapsedLeaveNodeNames.has(leaveName))
      ) {
        const result = this.assembleCollapsedAncestorNode(treeAssemblyContext, node, subTreeLeaveNames, distance, leafIndex);
        leafIndex++;
        return result;
      }

      const nodeRenderResults: NodeAssemblyResult[] = [];
      node.children?.forEach(child => {
        nodeRenderResults.push(traverseTree(child, distance + (node.branchLength?.toNumber() ?? 0)));
      });

      if (!node.children?.length) {
        const result = this.assembleLeafNode(treeAssemblyContext, node, distance, leafIndex, sortedLeafIndices.get(getNodeName(node)) ?? -1);
        leafIndex++;
        return result;
      }

      return this.assembleAncestorNode(treeAssemblyContext, node, nodeRenderResults);
    };

    const rootRenderResult = traverseTree(rootNode);
    if (rootNode?.isFakeAncestor) {
      this.assembleFakeDistanceVerticalTreeLines(treeAssemblyContext, rootRenderResult.y);
    }

    return treeAssembly;
  }


  /**
   * Assigns a dot-notation address to every node in the tree, representing its
   * position in the hierarchy (e.g. `"1.2.1"`). Zero-branch-length children are
   * always placed at index `1`; other children are indexed starting at `1` or
   * `2` depending on whether a zero-branch sibling is present.
   *
   * @param rootNode - The root of the tree to address.
   * @returns A map from node name to its dot-notation address string.
   */
  public createTreeAddresses(rootNode: TreeNode): { [key: string]: string } {
    const treeAddresses: { [key: string]: string } = {};
    const address: number[] = [];
    const traverse = (node: TreeNode): void => {
      if (node.isFakeAncestor) {
        node.children?.forEach(child => traverse(child));
        return;
      }
      treeAddresses[getNodeName(node)] = address.join('.');
      if (node.children?.length) {
        const hasZeroBranchLength = node.children.some(child => child.isFakeDistance || (child.branchLength?.toNumber() ?? 0) === 0);

        let index = hasZeroBranchLength ? 2 : 1;
        node.children.forEach((child) => {
          if (child.isFakeDistance || (child.branchLength?.toNumber() ?? 0) === 0) {
            address.push(1);
            traverse(child);
            address.pop();
          } else {
            address.push(index);
            traverse(child);
            address.pop();
            index++;
          }
        });
      }
    };
    traverse(rootNode);
    return treeAddresses;
  }

  /**
   * Draws a thin horizontal divider line across the full canvas width.
   *
   * Used to visually separate the scale header from the tree body.
   *
   * @param params.canvas - The canvas element to draw onto.
   * @param params.y - Vertical position of the divider in logical pixels.
   * @param params.devicePixelRatio - Screen DPR for correct positioning.
   */
  public drawDivider(params: { canvas: HTMLCanvasElement; devicePixelRatio: number; y: number }): void {
    const { canvas, devicePixelRatio, y } = params;

    this.draw(canvas, devicePixelRatio, (ctx) => {
      ctx.strokeStyle = '#EEEEEE';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    });
  }

  /**
   * Draws vertical dashed guide lines on the canvas at each tick mark position.
   *
   * @param params.canvas - The canvas element to draw onto.
   * @param params.tickerMarkScale - Scale tuple from {@link getTickerMarkScale}.
   * @param params.geneticTreeWidth - Total genetic width of the tree.
   * @param params.pixelToGeneticDistanceRatio - Pixels per unit of genetic distance.
   * @param params.devicePixelRatio - Screen DPR.
   * @param params.startY - Top of the drawn range in logical pixels (default 0).
   * @param params.endY - Bottom of the drawn range in logical pixels (default canvas height).
   * @param params.zoomLevel - Current zoom level.
   * @param params.horizontalScrollPosition - Current horizontal scroll offset in pixels.
   * @param params.regularFillColorSupportLine - Color for the guide lines.
   * @param params.anchorGuides - Genetic distances for emphasized guide lines.
   * @param params.anchorGuideColor - Color for emphasized guide lines.
   */
  public drawGuides(params: { anchorGuideColor?: string; anchorGuides?: number[]; canvas: HTMLCanvasElement; devicePixelRatio: number; endY?: number; geneticTreeWidth: Decimal; horizontalScrollPosition: number; paddingBottom?: number; paddingTop?: number; pixelToGeneticDistanceRatio: number; regularFillColorSupportLine: string; startY?: number; tickerMarkScale: TickerMarkScale; treePadding: number; zoomLevel: number }): void {
    const { anchorGuideColor = '#000', anchorGuides = [], canvas, devicePixelRatio, endY, geneticTreeWidth, horizontalScrollPosition = 0, paddingBottom = 0, paddingTop = 0, pixelToGeneticDistanceRatio, regularFillColorSupportLine, startY, tickerMarkScale, treePadding, zoomLevel } = params;
    const canvasHeight = endY ?? canvas.height / devicePixelRatio;

    this.draw(canvas, devicePixelRatio, (ctx) => {
      ctx.strokeStyle = regularFillColorSupportLine;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 1]);
      this.forEachScaleLine({
        callback: (x) => {
          // Draw the guide lines
          ctx.beginPath();
          ctx.moveTo(x, startY ?? paddingTop);
          ctx.lineTo(x, endY ?? (canvasHeight - paddingBottom));
          ctx.stroke();
          ctx.closePath();
        },
        devicePixelRatio,
        geneticTreeWidth,
        horizontalScrollPosition,
        pixelToGeneticDistanceRatio,
        tickerMarkScale,
        treePadding,
        zoomLevel,
      });
      ctx.strokeStyle = anchorGuideColor;
      ctx.lineWidth = 2;
      this.forEachAnchorGuide({
        anchorGuides,
        callback: (x) => {
          ctx.beginPath();
          ctx.moveTo(x, startY ?? paddingTop);
          ctx.lineTo(x, endY ?? (canvasHeight - paddingBottom));
          ctx.stroke();
          ctx.closePath();
        },
        devicePixelRatio,
        geneticTreeWidth,
        horizontalScrollPosition,
        pixelToGeneticDistanceRatio,
        treePadding,
        zoomLevel,
      });
      ctx.lineWidth = 1;
      ctx.setLineDash([0, 0]);
    });
  }

  /**
   * Draws the genetic distance scale labels onto the canvas header area.
   *
   * Labels are drawn in reverse order (right-to-left distance decreasing) so
   * the leftmost label shows the largest genetic distance.
   *
   * @param params.canvas - The canvas element to draw onto.
   * @param params.scaleFont - CSS font string for the scale labels.
   * @param params.scaleColor - Fill colour for the label text.
   * @param params.headerHeight - Height of the header area in logical pixels.
   * @param params.tickerMarkScale - Scale tuple from {@link getTickerMarkScale}.
   * @param params.geneticTreeWidth - Total genetic width of the tree.
   * @param params.pixelToGeneticDistanceRatio - Pixels per unit of genetic distance.
   * @param params.zoomLevel - Current zoom level.
   * @param params.devicePixelRatio - Screen DPR.
   * @param params.horizontalScrollPosition - Current horizontal scroll offset in pixels.
   */
  public drawScale(params: { canvas: HTMLCanvasElement; devicePixelRatio: number; geneticTreeWidth: Decimal; headerHeight: number; horizontalScrollPosition: number; pixelToGeneticDistanceRatio: number; scaleColor: string; scaleFont: string; tickerMarkScale: TickerMarkScale; treePadding: number; zoomLevel: number }): void {
    const { canvas, devicePixelRatio, geneticTreeWidth, headerHeight, horizontalScrollPosition = 0, pixelToGeneticDistanceRatio, scaleColor, scaleFont, tickerMarkScale, treePadding, zoomLevel } = params;

    this.draw(canvas, devicePixelRatio, (ctx) => {
      ctx.fillStyle = scaleColor;
      this.forEachScaleLine({
        callback: (x, i, numberOfLines) => {
          ctx.beginPath();
          ctx.textAlign = 'center';
          ctx.font = scaleFont;
          const label = new Decimal(tickerMarkScale.geneticDistanceOfSingleLine).times((numberOfLines - 1) - i).toNumber();
          ctx.fillText(NumberUtil.toStringWithPrecision(label, tickerMarkScale.geneticDistanceOfSingleLine), x, headerHeight * 0.61);
          ctx.closePath();
        },
        devicePixelRatio,
        geneticTreeWidth,
        horizontalScrollPosition,
        pixelToGeneticDistanceRatio,
        tickerMarkScale,
        treePadding,
        zoomLevel,
      });
      ctx.textAlign = 'center';
      ctx.font = scaleFont;
    });
  }

  /**
   * Renders the pre-assembled tree shapes onto a canvas using the 2D context.
   *
   * Applies a transform for zoom and scroll, then draws in order:
   * vertical ancestor lines -> horizontal ancestor lines -> (linked) support lines
   * -> (highlighted) distance labels -> (optional) leaf labels -> ancestor dots -> leaf branch lines -> leaf dots.
   *
   * When nodes are highlighted, non-highlighted shapes are dimmed via `dimFn`.
   * Leaf dot colours come from `nodeNameColors` when available.
   *
   * @param params.canvas - The canvas element to draw onto.
   * @param params.treeAssembly - Pre-computed tree shapes from {@link assembleTree}.
   * @param params.nodeNameColors - Colour mapping per node name for leaf dots.
   * @param params.treeColor - Base colour for tree lines and dots.
   * @param params.labelFont - CSS font string for tree labels.
   * @param params.dimFn - Returns a dimmed version of a colour for non-highlighted shapes.
   * @param params.supportLineColorLinked - Colour for support lines when linked.
   * @param params.supportLineColorUnlinked - Colour for support lines when unlinked.
   * @param params.zoomLevel - Current zoom level applied as a canvas transform.
   * @param params.highlightedNodeNames - Node names to highlight; all others are dimmed.
   * @param params.verticalScrollPosition - Vertical scroll offset in pixels.
   * @param params.horizontalScrollPosition - Horizontal scroll offset in pixels.
   * @param params.shouldShowDistances - Whether to render branch distance labels.
   * @param params.shouldShowLeafLabels - Whether to render a label next to each leaf node.
   * @param params.getLeafLabel - Resolves the display label for a leaf node name; falls back to the node name itself.
   * @param params.devicePixelRatio - Screen DPR for crisp rendering on HiDPI displays.
   * @param params.isLinked - Whether to draw the dashed support lines linking leaf nodes to the table.
   * @param params.shouldShowSupportLinesWhenUnlinked - Whether to render support lines when unlinked.
   */
  public drawTree(params: {
    canvas: HTMLCanvasElement;
    devicePixelRatio: number;
    dimFn: (color: string) => string;
    getLeafLabel?: (nodeName: string) => string;
    headerHeight?: number;
    highlightedNodeNames: string[];
    horizontalScrollPosition: number;
    isLinked: boolean;
    itemHeight: number;
    labelFont: string;
    leafLabelRightPadding?: number;
    nodeNameColors: { [key: string]: string } | null;
    range: { endIndex: number; startIndex: number } | null;
    scrollPosition?: number;
    shouldShowDistances?: boolean;
    shouldShowLeafLabels?: boolean;
    shouldShowSupportLinesWhenUnlinked?: boolean;
    supportLineColorLinked: string;
    supportLineColorUnlinked: string;
    treeAssembly: TreeAssembly;
    treeColor: string;
    verticalScrollPosition: number;
    zoomLevel: number;
  }): void {
    const { canvas, devicePixelRatio, dimFn, getLeafLabel: getNodeLabel, headerHeight = 0, highlightedNodeNames = [], horizontalScrollPosition, isLinked, itemHeight, labelFont, leafLabelRightPadding = 0, nodeNameColors, range, scrollPosition = 0, shouldShowDistances, shouldShowLeafLabels: shouldShowLabels, shouldShowSupportLinesWhenUnlinked, supportLineColorLinked, supportLineColorUnlinked, treeAssembly, treeColor, verticalScrollPosition, zoomLevel } = params;
    const ctx = this.getCanvasContext(canvas);
    const highlightedNodeNamesSet = new Set(highlightedNodeNames);
    const bodyStartY = headerHeight * devicePixelRatio;
    const treePixelsPerUnit = devicePixelRatio / zoomLevel;
    const visibleTreeTop = verticalScrollPosition / treePixelsPerUnit;
    const visibleTreeBottom = (verticalScrollPosition + canvas.height - bodyStartY) / treePixelsPerUnit;
    const canCullToViewport = canvas.height > 0;
    const pathViewportPadding = 1 / treePixelsPerUnit;
    const isPathVisible = (shape: Path2D) => {
      const bounds = this.pathVerticalBounds.get(shape);
      return !canCullToViewport || !bounds ||
        (bounds.maxY >= visibleTreeTop - pathViewportPadding &&
          bounds.minY <= visibleTreeBottom + pathViewportPadding);
    };
    const textViewportPadding = Math.max(itemHeight, 16);
    const isTextVisible = (y: number) => !canCullToViewport ||
      (y >= visibleTreeTop - textViewportPadding && y <= visibleTreeBottom + textViewportPadding);
    const leafCount = Math.max(treeAssembly.leafNodes.length, treeAssembly.leafTreeLines.length, treeAssembly.nodeLabels.length);
    const visibleLeafStart = canCullToViewport && itemHeight > 0
      ? Math.min(leafCount, Math.max(0, Math.floor(visibleTreeTop / itemHeight) - 1))
      : 0;
    const visibleLeafEnd = canCullToViewport && itemHeight > 0
      ? Math.max(visibleLeafStart, Math.min(leafCount, Math.ceil(visibleTreeBottom / itemHeight) + 1))
      : leafCount;
    const nodeLabelPositionsByName = shouldShowLabels
      ? new Map(treeAssembly.nodeLabels.map(({ nodeName, x }) => [nodeName, x]))
      : null;
    const setRegularTransform = () => {
      ctx.setTransform(
        (1 / zoomLevel) * devicePixelRatio, // The scale factor(X direction)
        0, // The skew factor (X-axis)
        0, // The skew factor (Y-axis)
        (1 / zoomLevel) * devicePixelRatio, // The scale factor(Y direction)
        -horizontalScrollPosition + 0.5, // The translation (X direction)
        -verticalScrollPosition + (headerHeight * devicePixelRatio) + 0.5, // The translation (Y direction)
      );
    };
    const setTransFormForSupportLine = () => {
      ctx.setTransform(
        devicePixelRatio, // The scale factor(X direction)
        0, // The skew factor (X-axis)
        0, // The skew factor (Y-axis)
        devicePixelRatio, // The scale factor(Y direction)
        -horizontalScrollPosition + 0.5, // The translation (X direction)
        (headerHeight * devicePixelRatio) + 0.5, // The translation (Y direction)
      );
    };
    const strokeTreeLine = (shape: Path2D, isFakeDistance?: boolean) => {
      if (isFakeDistance) {
        ctx.setLineDash([1, 4]);
      }
      ctx.stroke(shape);
      if (isFakeDistance) {
        ctx.setLineDash([]);
      }
    };
    const drawSupportLines = () => {
      if (!range) {
        return;
      }

      const canvasBodyHeight = canvas.height - bodyStartY;
      treeAssembly.supportLines.forEach(({ fromX, fromY, nodeName, toX, toY }) => {
        const leafScreenY = (fromY / zoomLevel) * devicePixelRatio - verticalScrollPosition;
        const isLeafVisible = leafScreenY >= 0 && leafScreenY <= canvasBodyHeight;
        const sortingIndex = itemHeight > 0 ? Math.floor(toY / itemHeight) : -1;
        const isEndInRange = range &&
          sortingIndex >= range.startIndex &&
          sortingIndex <= range.endIndex;
        const isHighlighted = highlightedNodeNamesSet.has(nodeName);

        if (!isLeafVisible && !isEndInRange) {
          return;
        }

        if (!isHighlighted && !isLinked && !shouldShowSupportLinesWhenUnlinked) {
          return;
        }

        if (isLinked) {
          ctx.setLineDash([1, 4]);
        }
        ctx.beginPath();
        if (isLinked) {
          ctx.strokeStyle = this.getFillStyle(supportLineColorLinked, dimFn, highlightedNodeNamesSet, nodeName);
        } else {
          ctx.strokeStyle = this.getFillStyle(supportLineColorUnlinked, dimFn, highlightedNodeNamesSet, nodeName);
        }
        const labelX = nodeLabelPositionsByName?.get(nodeName);
        const leafLabel = getNodeLabel?.(nodeName) ?? nodeName;
        const supportLineStartX = labelX !== undefined && leafLabel.length > 0
          ? labelX + ctx.measureText(leafLabel).width + leafLabelRightPadding
          : fromX;
        ctx.moveTo(supportLineStartX, fromY);
        setTransFormForSupportLine();
        ctx.lineTo(toX + (horizontalScrollPosition / devicePixelRatio), toY - scrollPosition);
        setRegularTransform();
        ctx.stroke();
        ctx.setLineDash([]);
      });
    };
    const drawDistanceLabels = () => {
      if (!shouldShowDistances) {
        return;
      }

      treeAssembly.distanceTexts.forEach(({ branchWidth, nodeNames, text, x, y }) => {
        if (!isTextVisible(y)) {
          return;
        }
        const isHighlighted = nodeNames.some(nodeName => highlightedNodeNamesSet.has(nodeName));
        if (!isHighlighted || (branchWidth !== undefined && ctx.measureText(text).width > branchWidth)) {
          return;
        }
        ctx.fillStyle = treeColor;
        ctx.fillText(text, x, y);
      });
    };
    const drawLeafLabels = () => {
      for (let index = visibleLeafStart; index < visibleLeafEnd; index++) {
        const nodeLabel = treeAssembly.nodeLabels[index];
        if (!nodeLabel) {
          continue;
        }
        const { isHidden, label, nodeName, nodeNames, x, y } = nodeLabel;
        if (isHidden || (!shouldShowLabels && label === undefined)) {
          continue;
        }
        if (!isTextVisible(y)) {
          continue;
        }
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.fillStyle = this.getFillStyle(treeColor, dimFn, highlightedNodeNamesSet, nodeNames ?? nodeName);
        ctx.fillText(label ?? getNodeLabel?.(nodeName) ?? nodeName ?? '', x, y);
      }
    };
    const drawTreeElements = () => {
      setRegularTransform();

      ctx.fillStyle = 'black';
      ctx.strokeStyle = 'black';
      ctx.textAlign = 'center';
      ctx.font = labelFont;
      ctx.lineWidth = 1;

      treeAssembly.verticalAncestorTreeLines.forEach(({ nodeNames, shape }) => {
        if (!isPathVisible(shape)) {
          return;
        }
        ctx.strokeStyle = this.getFillStyle(treeColor, dimFn, highlightedNodeNamesSet, nodeNames);
        strokeTreeLine(shape);
      });
      treeAssembly.horizontalAncestorTreeLines.forEach(({ isFakeDistance, nodeNames, shape }) => {
        if (!isPathVisible(shape)) {
          return;
        }
        ctx.strokeStyle = this.getFillStyle(treeColor, dimFn, highlightedNodeNamesSet, nodeNames);
        strokeTreeLine(shape, isFakeDistance);
      });

      drawSupportLines();
      drawDistanceLabels();
      drawLeafLabels();

      treeAssembly.ancestorNodes.forEach(({ nodeNames, shape }) => {
        if (!isPathVisible(shape)) {
          return;
        }
        ctx.fillStyle = this.getFillStyle(treeColor, dimFn, highlightedNodeNamesSet, nodeNames);
        ctx.fill(shape);
      });

      for (let index = visibleLeafStart; index < visibleLeafEnd; index++) {
        const leafTreeLine = treeAssembly.leafTreeLines[index];
        if (leafTreeLine) {
          ctx.strokeStyle = this.getFillStyle(treeColor, dimFn, highlightedNodeNamesSet, leafTreeLine.nodeNames ?? leafTreeLine.nodeName);
          strokeTreeLine(leafTreeLine.shape, leafTreeLine.isFakeDistance);
        }
      }

      for (let index = visibleLeafStart; index < visibleLeafEnd; index++) {
        const leafNode = treeAssembly.leafNodes[index];
        if (leafNode) {
          const fillColor = leafNode.nodeNames ? treeColor : nodeNameColors?.[leafNode.nodeName] ?? treeColor;
          ctx.fillStyle = this.getFillStyle(fillColor, dimFn, highlightedNodeNamesSet, leafNode.nodeNames ?? leafNode.nodeName);
          ctx.fill(leafNode.shape);
        }
      }
    };

    if (headerHeight > 0) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.beginPath();
      ctx.rect(0, bodyStartY, canvas.width, Math.max(0, canvas.height - bodyStartY));
      ctx.clip();
      drawTreeElements();
      ctx.restore();
      setRegularTransform();
      return;
    }

    drawTreeElements();
  }

  /**
   * Fully redraws the tree canvas from scratch.
   *
   * Resets the canvas, resizes it to match its CSS layout size at the current
   * DPR, then sequentially calls {@link drawBackground}, {@link drawGuides},
   * {@link drawScale}, and {@link drawTree}.
   *
   * @param params.canvas - The canvas element to draw onto.
   * @param params.backgroundColor - Fill colour for the canvas background.
   * @param params.treeAssembly - Pre-computed tree shapes from {@link assembleTree}.
   * @param params.nodeNameColors - Colour mapping per node name for leaf dots.
   * @param params.treeColor - Base colour for tree lines and dots.
   * @param params.labelFont - CSS font string for tree labels.
   * @param params.dimFn - Returns a dimmed version of a colour for non-highlighted shapes.
   * @param params.scaleFont - CSS font string for scale labels.
   * @param params.scaleColor - Fill colour for scale label text.
   * @param params.supportLineColorLinked - Colour for support lines when linked.
   * @param params.supportLineColorUnlinked - Colour for support lines when unlinked.
   * @param params.regularFillColorSupportLine - Colour for the dashed guide lines.
   * @param params.zoomLevel - Current zoom level.
   * @param params.isLinked - Whether to draw dashed support lines.
   * @param params.highlightedNodeNames - Node names to highlight.
   * @param params.verticalScrollPosition - Vertical scroll offset in pixels.
   * @param params.horizontalScrollPosition - Horizontal scroll offset in pixels.
   * @param params.treeCanvasWidth - Logical canvas width in pixels.
   * @param params.treeCanvasHeight - Logical canvas height in pixels.
   * @param params.headerHeight - Height of the scale header area in logical pixels.
   * @param params.pixelToGeneticDistanceRatio - Pixels per unit of genetic distance.
   * @param params.tickerMarkScale - Scale tuple from {@link getTickerMarkScale}.
   * @param params.shouldShowDistances - Whether to render branch labels.
   * @param params.shouldShowLeafLabels - Whether to render a label next to each leaf node.
   * @param params.getLeafLabel - Resolves the display label for a leaf node name; falls back to the node name itself.
   * @param params.shouldShowSupportLinesWhenUnlinked - Whether to render support lines when unlinked.
   * @param params.devicePixelRatio - Screen DPR for HiDPI rendering.
   * @param params.geneticTreeWidth - Total genetic width of the tree.
   * @param params.anchorGuides - Genetic distances for emphasized guide lines and labels.
   * @param params.anchorGuideColor - Color for emphasized guide lines and labels.
   */
  public drawTreeCanvas(params: {
    anchorGuideColor?: string;
    anchorGuides?: number[];
    backgroundColor: string;
    canvas: HTMLCanvasElement;
    devicePixelRatio: number;
    dimFn: (color: string) => string;
    geneticTreeWidth: Decimal;
    getLeafLabel?: (nodeName: string) => string;
    headerHeight?: number;
    highlightedNodeNames?: string[];
    horizontalScrollPosition: number;
    isLinked: boolean;
    itemHeight: number;
    labelFont: string;
    leafLabelRightPadding?: number;
    nodeNameColors: { [key: string]: string } | null;
    pixelToGeneticDistanceRatio: number;
    range: { endIndex: number; startIndex: number } | null;
    regularFillColorSupportLine: string;
    scaleColor: string;
    scaleFont: string;
    scrollPosition?: number;
    shouldShowDistances?: boolean;
    shouldShowLeafLabels?: boolean;
    shouldShowSupportLinesWhenUnlinked: boolean;
    supportLineColorLinked: string;
    supportLineColorUnlinked: string;
    tickerMarkScale: TickerMarkScale;
    treeAssembly: TreeAssembly;
    treeCanvasHeight: number;
    treeCanvasWidth: number;
    treeColor: string;
    treePadding: number;
    verticalScrollPosition: number;
    zoomLevel: number;
  }): void {
    const { anchorGuideColor = '#000', anchorGuides = [], backgroundColor, canvas, devicePixelRatio, dimFn, geneticTreeWidth, getLeafLabel, headerHeight = 0, highlightedNodeNames, horizontalScrollPosition, isLinked, itemHeight, labelFont, leafLabelRightPadding, nodeNameColors, pixelToGeneticDistanceRatio, range, regularFillColorSupportLine, scaleColor, scaleFont, scrollPosition = 0, shouldShowDistances, shouldShowLeafLabels, shouldShowSupportLinesWhenUnlinked, supportLineColorLinked, supportLineColorUnlinked, tickerMarkScale, treeAssembly, treeCanvasHeight, treeCanvasWidth, treeColor, treePadding, verticalScrollPosition, zoomLevel } = params;
    const canvasWidth = Math.trunc(canvas.clientWidth * devicePixelRatio);
    const canvasHeight = Math.trunc(canvas.clientHeight * devicePixelRatio);
    const ctx = this.getCanvasContext(canvas);
    if (canvas.width !== canvasWidth) {
      canvas.width = canvasWidth;
    }
    if (canvas.height !== canvasHeight) {
      canvas.height = canvasHeight;
    }
    ctx.reset();
    ctx.imageSmoothingEnabled = zoomLevel > 1;
    ctx.imageSmoothingQuality = 'high';

    this.drawBackground({ backgroundColor, canvas, devicePixelRatio, treeCanvasHeight: treeCanvasHeight + headerHeight, treeCanvasWidth });
    this.drawGuides({ anchorGuideColor, anchorGuides, canvas, devicePixelRatio, endY: headerHeight + treeCanvasHeight, geneticTreeWidth, horizontalScrollPosition, pixelToGeneticDistanceRatio, regularFillColorSupportLine, startY: headerHeight, tickerMarkScale, treePadding, zoomLevel });

    if (headerHeight > 0) {
      this.drawGuides({ canvas, devicePixelRatio, endY: headerHeight, geneticTreeWidth, horizontalScrollPosition, pixelToGeneticDistanceRatio, regularFillColorSupportLine, startY: headerHeight * 0.7, tickerMarkScale, treePadding, zoomLevel });
      this.drawGuides({ canvas, devicePixelRatio, endY: headerHeight * 0.3, geneticTreeWidth, horizontalScrollPosition, pixelToGeneticDistanceRatio, regularFillColorSupportLine, startY: 0, tickerMarkScale, treePadding, zoomLevel });
      this.drawScale({ canvas, devicePixelRatio, geneticTreeWidth, headerHeight, horizontalScrollPosition, pixelToGeneticDistanceRatio, scaleColor, scaleFont, tickerMarkScale, treePadding, zoomLevel });
      this.drawDivider({ canvas, devicePixelRatio, y: 0 });
      this.drawDivider({ canvas, devicePixelRatio, y: headerHeight - 1 });
    }

    this.drawTree({ canvas, devicePixelRatio, dimFn, getLeafLabel, headerHeight, highlightedNodeNames: highlightedNodeNames ?? [], horizontalScrollPosition, isLinked, itemHeight, labelFont, leafLabelRightPadding, nodeNameColors, range, scrollPosition, shouldShowDistances, shouldShowLeafLabels, shouldShowSupportLinesWhenUnlinked, supportLineColorLinked, supportLineColorUnlinked, treeAssembly, treeColor, verticalScrollPosition, zoomLevel });
  }

  /**
   * Finds and returns a new root node for re-rooting the tree.
   *
   * When `selector` is `'node'`, the node with the given name becomes the new root.
   * When `selector` is `'parent'`, the parent of the node with the given name is returned.
   *
   * The returned node has its `branchLength` reset to `0` and its `maxBranchLength`
   * adjusted by subtracting the original branch length, so the scale remains consistent.
   *
   * @param rootNode - The current root of the tree.
   * @param nodeName - Name of the node to search for.
   * @param selector - Whether to return the matching node itself (`'node'`) or its parent (`'parent'`).
   * @returns A shallow copy of the new root with adjusted branch length properties.
   */
  public findNewTreeRoot(rootNode: TreeNode, nodeName: string, selector: 'node' | 'parent'): TreeNode {
    let newRoot: TreeNode | undefined;
    const findNewRoot = (node: TreeNode) => {
      if (newRoot) {
        return;
      }

      if (selector === 'node' && node.name === nodeName) {
        newRoot = node;
      }
      if (node.children) {
        const hasMatchingChild = node.children.some(childNode => childNode.name === nodeName);
        if (selector === 'parent' && hasMatchingChild) {
          newRoot = node;
        } else {
          node.children.forEach(childNode => findNewRoot(childNode));
        }
      }
    };
    findNewRoot(rootNode);
    if (!newRoot) {
      throw new Error(`Tree node "${nodeName}" was not found.`);
    }
    if (newRoot.isFakeAncestor) {
      return { ...newRoot };
    }

    const rerootedNode = {
      ...newRoot,
      branchLength: new Decimal(0),
      maxBranchLength: getRequiredMaxBranchLength(newRoot).sub(newRoot.branchLength ?? 0),
    };
    if (rootNode.isFakeAncestor) {
      return this.createFakeAncestor(rerootedNode, (rootNode.branchLength ?? new Decimal(0)).toNumber());
    }
    return rerootedNode;
  }

  public getLongestTextWidth(params: { canvas: HTMLCanvasElement; font: string; texts: string[] }): number {
    const { canvas, font, texts } = params;
    const ctx = this.getCanvasContext(canvas);
    const previousFont = ctx.font;
    ctx.font = font;

    try {
      return texts.reduce((longestWidth, text) => Math.max(longestWidth, ctx.measureText(text).width), 0);
    } finally {
      ctx.font = previousFont;
    }
  }

  /**
   * Finds the smallest non-zero branch length among all leaf nodes in the tree.
   *
   * This value is used as the minimum scale unit when computing tick mark
   * intervals, ensuring the scale never subdivides below a single measurable step.
   *
   * @param tree - The root node of the tree to inspect.
   * @returns The minimum positive branch length found on any leaf, or `Infinity`
   *   if the tree is empty or all leaves have zero/undefined branch lengths. A
   *   synthetic ancestor's branch length is returned for an all-zero tree.
   */
  public getMinGeneticScaleUnit(tree: null | TreeNode | undefined): Decimal {
    if (!tree) {
      return new Decimal(Infinity);
    }
    let min = new Decimal(Infinity);
    const traverse = (node: TreeNode) => {
      const branchLength = node.branchLength ?? new Decimal(0);
      if (!node.children?.length && branchLength.greaterThan(0) && branchLength.lessThan(min)) {
        min = branchLength;
      }
      node?.children?.forEach(child => traverse(child));
    };
    traverse(tree);
    if (tree.isFakeAncestor) {
      return tree.branchLength ?? min;
    }
    return min;
  }

  /**
   * Calculates the new scroll position after a zoom level change so that the
   * point under the cursor stays in the same visual position.
   *
   * @param params.eventOffset - Pixel offset of the zoom event (e.g. mouse position) within the canvas.
   * @param params.scrollPosition - Current scroll position before the zoom change.
   * @param params.dimensionSize - Full logical size of the scrollable dimension in pixels.
   * @param params.currentZoomLevel - The zoom level before the change.
   * @param params.newZoomLevel - The zoom level after the change.
   * @returns The adjusted scroll position that keeps the cursor-point visually stable.
   */
  public getNewScrollPositionForZoomLevel(params: { currentZoomLevel: number; dimensionSize: number; eventOffset: number; newZoomLevel: number; scrollPosition: number }): number {
    const { currentZoomLevel, dimensionSize, eventOffset, newZoomLevel, scrollPosition } = params;

    const fullSizeTreePosition = ((eventOffset * devicePixelRatio) + scrollPosition) * currentZoomLevel;
    const currentSizeTreePosition = fullSizeTreePosition / (dimensionSize / (dimensionSize / currentZoomLevel));
    const newSizeTreePosition = fullSizeTreePosition / (dimensionSize / (dimensionSize / newZoomLevel));
    return scrollPosition - (currentSizeTreePosition - newSizeTreePosition);
  }

  /**
   * Performs a hit-test against the tree assembly's path maps to find the
   * tree node or line segment under the mouse cursor.
   *
   * Checks in priority order: node dots (via `isPointInPath`) -> horizontal
   * branch lines (with ±1 px vertical tolerance) -> vertical connector lines
   * (with ±1 px horizontal tolerance).
   *
   * @param params.canvas - The canvas element that received the mouse event.
   * @param params.event - The mouse event providing cursor coordinates.
   * @param params.treeAssembly - The assembly containing path maps to hit-test against.
   * @param params.devicePixelRatio - Screen DPR for correct coordinate scaling.
   * @returns The {@link TreePathProperties} of the hit shape, or `undefined` if nothing was hit.
   */
  public getPathPropertiesFromCanvas(params: { canvas: HTMLCanvasElement; devicePixelRatio: number; event: MouseEvent; treeAssembly: TreeAssembly }): TreePathProperties | undefined {
    const { canvas, devicePixelRatio, event, treeAssembly } = params;

    const ctx = this.getCanvasContext(canvas);
    const rect = (event.target as HTMLCanvasElement).getBoundingClientRect();
    const canvasX = (event.clientX - rect.left) * devicePixelRatio;
    const canvasY = (event.clientY - rect.top) * devicePixelRatio;

    for (const path of treeAssembly.nodePathPropertiesMap.keys()) {
      if (ctx.isPointInPath(path, canvasX, canvasY)) {
        return treeAssembly.nodePathPropertiesMap.get(path);
      }
    }

    // Allow for a 1px vertical margin around the mouse position to allow for easier clicking
    const canvasYs = [
      ((event.clientY - 1) - rect.top) * devicePixelRatio,
      canvasY,
      ((event.clientY + 1) - rect.top) * devicePixelRatio,
    ];

    for (const path of treeAssembly.horizontalLinePathPropertiesMap.keys()) {
      for (const y of canvasYs) {
        if (ctx.isPointInStroke(path, canvasX, y)) {
          return treeAssembly.horizontalLinePathPropertiesMap.get(path);
        }
      }
    }

    // Allow for a 1px horizontal margin around the mouse position to allow for easier clicking
    const canvasXs = [
      ((event.clientX - 1) - rect.left) * devicePixelRatio,
      canvasX,
      ((event.clientX + 1) - rect.left) * devicePixelRatio,
    ];
    for (const path of treeAssembly.verticalLinePathPropertiesMap.keys()) {
      for (const x of canvasXs) {
        if (ctx.isPointInStroke(path, x, canvasY)) {
          return treeAssembly.verticalLinePathPropertiesMap.get(path);
        }
      }
      return undefined;
    }
  }

  /**
   * Clamps X and Y scroll positions to their valid ranges for the current
   * canvas dimensions, zoom level, and link state.
   *
   * When the tree is linked and at zoom level 1, y-scrolling is constrained
   * tightly to the tree's pixel height. When unlinked or zoomed, the bounds
   * include the full canvas extent to allow free panning.
   *
   * Also applies a device-pixel-ratio-dependent correction offset to prevent
   * subtle over-scroll artefacts at non-integer DPR values (e.g. browser zoom).
   *
   * @param params.positionX - Requested horizontal scroll position.
   * @param params.positionY - Requested vertical scroll position.
   * @param params.treeCanvasWidth - Logical canvas width in pixels.
   * @param params.treeCanvasHeight - Logical canvas height in pixels.
   * @param params.treeHeight - Total rendered height of the full tree in pixels.
   * @param params.devicePixelRatio - Current screen DPR.
   * @param params.internalZoomLevel - Internal zoom level of the tree canvas.
   * @param params.isLinked - Whether the tree is linked to the case list scroll position.
   * @returns Clamped `{ newPositionX, newPositionY }` values.
   */
  public getSanitizedScrollPosition(params: { devicePixelRatio: number; headerHeight: number; internalZoomLevel: number; isLinked: boolean; positionX: number; positionY: number; treeCanvasHeight: number; treeCanvasWidth: number; treeHeight: number; treePadding: number }): { newPositionX: number; newPositionY: number } {
    const { devicePixelRatio, headerHeight, internalZoomLevel, isLinked, positionX, positionY, treeCanvasHeight, treeCanvasWidth, treeHeight, treePadding } = params;
    let positionYMax: number;
    let positionYMin: number;

    const relativeTreePadding = treePadding * devicePixelRatio;

    if (isLinked && internalZoomLevel === 1) {
      if (treeHeight < treeCanvasHeight) {
        positionYMin = 0;
        positionYMax = 0;
      } else {
        // some magic needs to be done here to prevent the tree from scrolling too far. I can't detect the exact reason, but it seems to be related to the devicePixelRatio
        // this only happens when you use the zoom functionality of the browser
        const roundedDevicePixelRatio = Math.round(devicePixelRatio * 100) / 100;
        const thresholds = [
          [1, 0],
          [1.1, 1],
          [1.25, 4],
          [1.5, 7],
          [1.75, 11],
          [2, 0],
          [2.2, 4],
          [2.5, 7],
          [3, 15],
        ];
        const divePixelRatioOffset = thresholds.find(([threshold]) => roundedDevicePixelRatio <= threshold)?.[1] ?? 0;

        positionYMin = 0;
        positionYMax = (treeHeight * devicePixelRatio) - ((treeCanvasHeight) * devicePixelRatio) - divePixelRatioOffset;
      }
    } else {
      positionYMin = (-treeCanvasHeight * devicePixelRatio) + relativeTreePadding + (headerHeight * devicePixelRatio);
      positionYMax = ((treeHeight / internalZoomLevel) * devicePixelRatio) - relativeTreePadding - (headerHeight * devicePixelRatio);
    }
    const newPositionY = Math.max(Math.min(positionYMax, positionY), positionYMin);

    const positionXMin = Math.min(0, -treeCanvasWidth + (2 * relativeTreePadding));
    const positionXMax = Math.max(0, ((treeCanvasWidth / internalZoomLevel) * devicePixelRatio) - (2 * relativeTreePadding));
    const newPositionX = Math.max(Math.min(positionXMax, positionX), positionXMin);

    return {
      newPositionX,
      newPositionY,
    };
  }

  /**
   * Calculates the vertical scroll position for a tree canvas based on the
   * currently visible rows in a linked table/list view.
   *
   * The goal is to keep the visible portion of the tree centered on the same
   * items that are currently visible in the linked view, accounting for zoom.
   *
   * @param kwArgs.treeCanvasHeight - Height of the visible tree canvas area in pixels.
   * @param kwArgs.treeHeight - Total rendered height of the full tree in pixels.
   * @param kwArgs.treeSize - Total number of leaf items (rows) in the tree.
   * @param kwArgs.verticalScrollPosition - Current vertical scroll position of the linked view in pixels.
   * @param kwArgs.zoomLevel - Current zoom level (>1 means zoomed out, items appear smaller).
   * @returns The new vertical scroll position for the tree canvas, clamped to [0, treeHeight - treeCanvasHeight].
   */
  public getScrollPositionFromTreeVisibility(kwArgs: {
    itemHeight: number;
    treeCanvasHeight: number;
    treeHeight: number;
    treeSize: number;
    verticalScrollPosition: number;
    zoomLevel: number;
  }): number {
    const { itemHeight, treeCanvasHeight, treeHeight, treeSize, verticalScrollPosition, zoomLevel } = kwArgs;

    const scaledItemHeight = itemHeight / zoomLevel;
    const scrolledByItems = Math.round(verticalScrollPosition / scaledItemHeight);
    const maxItemsInView = Math.round(treeCanvasHeight / scaledItemHeight);

    const firstItemInView = Math.max(0, scrolledByItems);
    const lastItemInView = Math.min(scrolledByItems + maxItemsInView, treeSize);
    const averageItemInView = (firstItemInView + lastItemInView) / 2;

    const newScrollPosition = Math.max(0, Math.min(treeHeight - treeCanvasHeight, averageItemInView * itemHeight - treeCanvasHeight / 2));
    return newScrollPosition;
  }

  /**
   * Determines the optimal tick mark scale for the genetic distance axis.
   *
   * Selects the number of scale lines and the genetic distance represented by
   * each interval by searching for the combination with the least leftover
   * (i.e. the product of `numLines × increment` closest to `geneticTreeWidth`).
   * Increments are drawn from `SCALE_INCREMENTS` scaled by an order-of-magnitude
   * multiplier derived from `geneticTreeWidth`, and those smaller than
   * `minGeneticScaleUnit` are skipped.
   *
   * @param params.treeWidthMinusPadding - Width of the drawable canvas area in pixels (excluding padding).
   * @param params.geneticTreeWidth - Total genetic distance represented by the full tree width.
   * @param params.minGeneticScaleUnit - The smallest meaningful genetic distance unit (see {@link getMinGeneticScaleUnit}).
   * @param params.zoomLevel - Current zoom level; divides the effective pixel width.
   * @returns A {@link TickerMarkScale} describing the number of lines and the genetic distance per line.
   *   Returns zeroed values when any required input is falsy.
   */
  public getTickerMarkScale(params: { geneticTreeWidth: Decimal; maxScaleWidthPx: number; minGeneticScaleUnit: Decimal; minScaleWidthPx: number; scaleIncrements: number[]; treeWidthMinusPadding: number; zoomLevel: number }): TickerMarkScale {
    const { geneticTreeWidth, maxScaleWidthPx, minGeneticScaleUnit, minScaleWidthPx, scaleIncrements, treeWidthMinusPadding, zoomLevel } = params;
    if (!treeWidthMinusPadding || !geneticTreeWidth || !minGeneticScaleUnit || minGeneticScaleUnit.isZero()) {
      return { geneticDistanceOfSingleLine: 0, minGeneticScaleUnit: new Decimal(0), numberOfLines: 0 };
    }
    const width = treeWidthMinusPadding / zoomLevel;

    let minNumIntervals = Math.max(Math.ceil(width / maxScaleWidthPx), 1);
    let maxNumIntervals = Math.max(Math.floor(width / minScaleWidthPx), 1);

    const geneticWidthInMinimumUnits = geneticTreeWidth.div(minGeneticScaleUnit);
    if (geneticWidthInMinimumUnits.lessThan(maxNumIntervals)) {
      maxNumIntervals = Math.max(geneticWidthInMinimumUnits.ceil().toNumber(), 1);
    }
    if (minNumIntervals > maxNumIntervals) {
      minNumIntervals = maxNumIntervals;
    }

    const geneticTreeWidthDecimal = new Decimal(geneticTreeWidth);
    const multiplier = new Decimal(10).pow(geneticTreeWidthDecimal.log(10).floor().minus(1));
    const multipliedIncrements = scaleIncrements.map(i => new Decimal(i).times(multiplier));
    const validIncrements = multipliedIncrements.filter(increment => !increment.lt(minGeneticScaleUnit));
    if (validIncrements.length === 0) {
      validIncrements.push(minGeneticScaleUnit);
    }

    let bestCombination: [Decimal, Decimal, Decimal] = [new Decimal(0), new Decimal(0), new Decimal(Infinity)];

    for (let numberOfIntervals = minNumIntervals; numberOfIntervals <= maxNumIntervals; numberOfIntervals++) {
      for (const increment of validIncrements) {
        const product = increment.times(numberOfIntervals);
        const leftover = product.minus(geneticTreeWidthDecimal).abs();
        if (leftover.lt(bestCombination[2])) {
          bestCombination = [Decimal(numberOfIntervals), increment, leftover];
        }
      }
    }

    return { geneticDistanceOfSingleLine: bestCombination[1].toNumber(), minGeneticScaleUnit, numberOfLines: bestCombination[0].add(1).toNumber() };
  }

  public getTreeCutoffClusters(rootNode: TreeNode, cutoffDistance: number): string[][] {
    if (!Number.isFinite(cutoffDistance) || cutoffDistance < 0) {
      throw new Error('Cutoff distance must be a finite non-negative number.');
    }

    const singletonCaseIds = new Set(this.getTreeCutoffSingletonCaseIds(rootNode));
    const nodeHeights = new Map(this.getNodesWithHeights(rootNode).map(({ height, node }) => [node, height]));
    const getLeafNames = (node: TreeNode): string[] => {
      if (!node.children?.length) {
        if (node.name !== undefined && singletonCaseIds.has(node.name)) {
          return [];
        }
        if (!node.name) {
          throw new Error('Tree leaf nodes must have a name.');
        }
        return [node.name];
      }
      return node.children.flatMap(getLeafNames);
    };
    const createCluster = (node: TreeNode): string[][] => {
      const leafNames = getLeafNames(node);
      return leafNames.length ? [leafNames] : [];
    };
    const traverse = (node: TreeNode): string[][] => {
      const height = nodeHeights.get(node);
      if (node.children?.length && height?.lte(cutoffDistance)) {
        return createCluster(node);
      }
      if (!node.children?.length) {
        return createCluster(node);
      }
      return node.children.flatMap(traverse);
    };

    return traverse(rootNode);
  }

  public getTreeCutoffPoints(rootNode: TreeNode, maxDistance: number, selectedCutoffDistance?: number): TreeCutoffPoint[] {
    if (!Number.isFinite(maxDistance) || maxDistance < 0) {
      throw new Error('Maximum cutoff distance must be a finite non-negative number.');
    }
    if (selectedCutoffDistance !== undefined && (
      !Number.isFinite(selectedCutoffDistance)
      || selectedCutoffDistance < 0
      || selectedCutoffDistance > maxDistance
    )) {
      throw new Error('Selected cutoff distance must be finite, non-negative, and no greater than the maximum distance.');
    }

    const singletonCaseIds = new Set(this.getTreeCutoffSingletonCaseIds(rootNode));
    const nodesWithHeights = this.getNodesWithHeights(rootNode);
    const nonSingletonLeafCounts = new Map<TreeNode, number>();
    const countNonSingletonLeaves = (node: TreeNode): number => {
      if (!node.children?.length) {
        if (!node.name) {
          throw new Error('Tree leaf nodes must have a name.');
        }
        const count = node.name !== undefined && singletonCaseIds.has(node.name) ? 0 : 1;
        nonSingletonLeafCounts.set(node, count);
        return count;
      }
      const count = node.children.reduce((total, child) => total + countNonSingletonLeaves(child), 0);
      nonSingletonLeafCounts.set(node, count);
      return count;
    };
    const leafCount = countNonSingletonLeaves(rootNode);
    if (leafCount === 0) {
      return [];
    }

    const maximumDistance = new Decimal(maxDistance);
    const zeroDistance = new Decimal(0);
    const uniqueCutoffDistances = new Map<string, Decimal>([[zeroDistance.toString(), zeroDistance]]);
    nodesWithHeights.forEach(({ height, node }) => {
      if (node.children?.length && height.gte(0) && height.lte(maximumDistance)) {
        uniqueCutoffDistances.set(height.toString(), height);
      }
    });
    if (selectedCutoffDistance !== undefined) {
      const selectedDistance = new Decimal(selectedCutoffDistance);
      uniqueCutoffDistances.set(selectedDistance.toString(), selectedDistance);
    }
    uniqueCutoffDistances.set(maximumDistance.toString(), maximumDistance);

    return [...uniqueCutoffDistances.values()]
      .sort((firstHeight, secondHeight) => firstHeight.comparedTo(secondHeight))
      .map((cutoffDistance) => {
        const clusterCount = nodesWithHeights.reduce((count, { height, node }) => {
          const clusterChildCount = (node.children ?? []).filter(child =>
            (nonSingletonLeafCounts.get(child) ?? 0) > 0).length;
          if (clusterChildCount <= 1 || !height.lte(cutoffDistance)) {
            return count;
          }
          return count - clusterChildCount + 1;
        }, leafCount);
        return {
          clusterCount,
          cutoffDistance: cutoffDistance.toNumber(),
        };
      });
  }

  public getTreeCutoffSingletonCaseIds(rootNode: TreeNode): string[] {
    const singletonCaseIds: string[] = [];
    const addRootSingletons = (node: TreeNode) => {
      if (!node.children?.length) {
        if (!node.name) {
          throw new Error('Tree leaf nodes must have a name.');
        }
        singletonCaseIds.push(node.name);
        return;
      }
      if (node.branchLength?.isZero() ?? true) {
        (node.children ?? []).forEach(addRootSingletons);
      }
    };

    (rootNode.children ?? []).forEach(addRootSingletons);
    return singletonCaseIds;
  }

  public getTreeNodeHeight(node: TreeNode): number {
    if (!node.children?.length && (node.subTreeLeaveNames?.length ?? 0) > 1) {
      if (!node.maxBranchLength) {
        throw new Error('Collapsed tree nodes must have a maximum branch length.');
      }
      return getRequiredMaxBranchLength(node).minus(node.branchLength ?? 0).toNumber();
    }
    const deepestNodeHeight = this.getNodesWithHeights(node).at(-1)?.height;
    if (!deepestNodeHeight) {
      throw new Error('Tree node heights could not be calculated.');
    }
    return deepestNodeHeight.toNumber();
  }

  /**
   * Collapses zero-length internal nodes for trees with measurable distances.
   * When every leaf has zero distance, it preserves the original tree and adds
   * a synthetic ancestor with a positive display-only branch for the scale.
   *
   * @param rootNode - The root of the tree to sanitize.
   * @param fallbackDistance - Distance to use for the synthetic ancestor when every leaf has zero distance.
   * @returns The sanitized root node, or a synthetic ancestor for an all-zero tree.
   */
  public sanitizeTree(rootNode: TreeNode, fallbackDistance = 1): TreeNode {
    const positiveFallbackDistance = Number.isFinite(fallbackDistance) && fallbackDistance > 0 ? fallbackDistance : 1;
    if (rootNode.isFakeAncestor) {
      return rootNode;
    }
    const areAllLeafDistancesZero = (node: TreeNode, distanceFromRoot = new Decimal(0)): boolean => {
      const nodeDistance = distanceFromRoot.plus(node.branchLength ?? 0);
      if (!node.children?.length) {
        return nodeDistance.isZero();
      }
      return node.children.every(child => areAllLeafDistancesZero(child, nodeDistance));
    };
    if (areAllLeafDistancesZero(rootNode)) {
      return this.createFakeAncestor(rootNode, positiveFallbackDistance);
    }

    const sanitize = (node: TreeNode): SanitizeResult => {
      const results: SanitizeResult[] = [];
      node.children?.forEach(child => {
        results.push(sanitize(child));
      });
      results.filter(x => !!x).forEach((result) => {
        const children = node.children ?? [];
        const movedNodeChildren = result.node.children ?? [];
        const subtreeNames = node.subTreeNames ?? [];
        const movedSubtreeNames = result.nodesToMove.flatMap(nodeToMove => nodeToMove.subTreeNames ?? []);
        const removalCount = movedNodeChildren.length === result.nodesToMove.length ? 1 : 0;
        children.splice(children.indexOf(result.node), removalCount, ...result.nodesToMove);
        subtreeNames.splice(subtreeNames.indexOf(result.node.name ?? ''), removalCount, ...movedSubtreeNames);
        node.children = children;
        node.subTreeNames = subtreeNames;
      });

      if (node.children?.length) {
        const nodesToMove: TreeNode[] = [];
        node.children.forEach(child => {
          if ((node.branchLength?.toNumber() ?? 0) === 0) {
            nodesToMove.push(child);
          }
        });
        return {
          node,
          nodesToMove,
        };
      }
      return null;
    };
    sanitize(rootNode);

    return rootNode;
  }

  /**
   * Assembles the visual elements for an ancestor (internal) node and appends
   * them to the tree assembly.
   *
   * Produces: vertical connector lines from each child toward the ancestor's
   * Y midpoint (split into two sorted groups above and below center to allow
   * per-segment highlighting), a horizontal branch line, an optional distance
   * label, and a filled dot when all children have positive branch lengths.
   *
   * @param treeAssemblyContext - Shared context holding the assembly target and canvas dimensions.
   * @param node - The ancestor tree node to assemble.
   * @param childRenderResults - Assembly results returned by all direct children.
   * @returns The pixel coordinates of the branch start and aggregated case IDs, for use by the parent.
   */
  private assembleAncestorNode(treeAssemblyContext: TreeAssemblyContext, node: TreeNode, childRenderResults: NodeAssemblyResult[]): NodeAssemblyResult {
    const firstChild = first(childRenderResults);
    const lastChild = last(childRenderResults);
    if (!firstChild || !lastChild) {
      throw new Error('Ancestor nodes must have at least one child.');
    }

    const ancestorXPxEnd = firstChild.x;
    const ancestorXPxDistance = (node.branchLength?.toNumber() ?? 0) * treeAssemblyContext.pixelToGeneticDistanceRatio;
    const ancestorXPxStart = ancestorXPxEnd - ancestorXPxDistance;
    const ancestorYPx = node.isFakeDistance
      ? (firstChild.firstLeafY + lastChild.lastLeafY) / 2
      : (firstChild.y + lastChild.y) / 2;
    const nodeNames = childRenderResults.flatMap(childRenderResult => childRenderResult.nodeNames);
    const label = node.isFakeDistance ? '' : this.getDistanceLabel(treeAssemblyContext, node.branchLength);

    const centerToTopChildRenderResults = childRenderResults.filter(c => c.y < ancestorYPx).sort((a, b) => a.y - b.y);
    const centerToBottomChildRenderResults = childRenderResults.filter(c => c.y > ancestorYPx).sort((a, b) => b.y - a.y);

    [centerToTopChildRenderResults, centerToBottomChildRenderResults].forEach(sortedChildRenderResults => {
      const chunkNodeNames: string[] = [];

      sortedChildRenderResults.forEach((childRenderResult, index) => {
        const lineToYPx = index === sortedChildRenderResults.length - 1 ? ancestorYPx : sortedChildRenderResults[index + 1].y;
        chunkNodeNames.push(...childRenderResult.nodeNames);

        const chunkPath = new Path2D();
        chunkPath.moveTo(childRenderResult.x, childRenderResult.y);
        chunkPath.lineTo(childRenderResult.x, lineToYPx);
        chunkPath.closePath();
        this.setPathVerticalBounds(chunkPath, childRenderResult.y, lineToYPx);
        treeAssemblyContext.treeAssembly.verticalAncestorTreeLines.push({
          isFakeDistance: node.isFakeDistance,
          nodeNames: [...chunkNodeNames],
          shape: chunkPath,
        });
        treeAssemblyContext.treeAssembly.verticalLinePathPropertiesMap.set(chunkPath, {
          subTreeLeaveNames: chunkNodeNames,
        });
      });
    });

    // add horizontal line according to distance
    const horizontalLineAccordingToDistancePath = new Path2D();
    horizontalLineAccordingToDistancePath.moveTo(ancestorXPxStart - 0.5, ancestorYPx);
    horizontalLineAccordingToDistancePath.lineTo(ancestorXPxEnd + 0.5, ancestorYPx);
    horizontalLineAccordingToDistancePath.closePath();
    this.setPathVerticalBounds(horizontalLineAccordingToDistancePath, ancestorYPx, ancestorYPx);
    treeAssemblyContext.treeAssembly.horizontalAncestorTreeLines.push({
      isFakeDistance: node.isFakeDistance,
      nodeNames: [getNodeName(node), ...nodeNames],
      shape: horizontalLineAccordingToDistancePath,
    });
    treeAssemblyContext.treeAssembly.horizontalLinePathPropertiesMap.set(horizontalLineAccordingToDistancePath, {
      subTreeLeaveNames: nodeNames,
    });

    // add distance text
    if (label) {
      treeAssemblyContext.treeAssembly.distanceTexts.push({ branchWidth: Math.abs(ancestorXPxEnd - ancestorXPxStart), nodeNames: [getNodeName(node), ...nodeNames], text: label, x: (ancestorXPxStart + ancestorXPxEnd) / 2, y: ancestorYPx + 12 });
    }

    if ((node.children ?? []).every(child => (child.branchLength?.toNumber() ?? 0) > 0)) {
      // add circle at beginning of the line representing the node itself
      const circlePath = new Path2D();
      circlePath.arc(ancestorXPxEnd, ancestorYPx, treeAssemblyContext.ancestorDotRadius, 0, 2 * Math.PI, false);
      this.setPathVerticalBounds(circlePath, ancestorYPx - treeAssemblyContext.ancestorDotRadius, ancestorYPx + treeAssemblyContext.ancestorDotRadius);
      treeAssemblyContext.treeAssembly.ancestorNodes.push({ nodeNames: [getNodeName(node), ...nodeNames], shape: circlePath });
      treeAssemblyContext.treeAssembly.nodePathPropertiesMap.set(circlePath, {
        subTreeLeaveNames: node.subTreeLeaveNames ?? [],
        treeNode: node,
      });
    }

    return {
      firstLeafY: firstChild.firstLeafY,
      lastLeafY: lastChild.lastLeafY,
      nodeNames,
      x: ancestorXPxStart,
      y: ancestorYPx,
    };
  }

  private assembleCollapsedAncestorNode(treeAssemblyContext: TreeAssemblyContext, node: TreeNode, subTreeLeaveNames: string[], distance: number, leafIndex: number): NodeAssemblyResult {
    const nodeNames = [node.name, ...subTreeLeaveNames].filter((nodeName): nodeName is string => !!nodeName);
    const nodeName = node.name ?? '';
    const branchLength = node.branchLength?.toNumber() ?? 0;
    const branchStartX = distance * treeAssemblyContext.pixelToGeneticDistanceRatio + treeAssemblyContext.treePadding;
    const branchEndX = (distance + branchLength) * treeAssemblyContext.pixelToGeneticDistanceRatio + treeAssemblyContext.treePadding;
    const nodeY = (leafIndex * treeAssemblyContext.itemHeight) + (treeAssemblyContext.itemHeight / 2);
    const distanceLabel = node.isFakeDistance ? '' : this.getDistanceLabel(treeAssemblyContext, node.branchLength);

    const branchPath = new Path2D();
    branchPath.moveTo(branchStartX - 0.5, nodeY);
    branchPath.lineTo(branchEndX, nodeY);
    branchPath.closePath();
    this.setPathVerticalBounds(branchPath, nodeY, nodeY);
    treeAssemblyContext.treeAssembly.leafTreeLines.push({
      isFakeDistance: node.isFakeDistance,
      nodeName,
      nodeNames,
      shape: branchPath,
    });
    treeAssemblyContext.treeAssembly.horizontalLinePathPropertiesMap.set(branchPath, {
      subTreeLeaveNames,
    });

    if (distanceLabel) {
      treeAssemblyContext.treeAssembly.distanceTexts.push({ branchWidth: Math.abs(branchEndX - branchStartX), nodeNames, text: distanceLabel, x: (branchStartX + branchEndX) / 2, y: nodeY + 12 });
    }

    const dotRadius = Math.max(
      treeAssemblyContext.ancestorDotRadius,
      treeAssemblyContext.ancestorDotRadius * Math.sqrt(subTreeLeaveNames.length),
    );
    treeAssemblyContext.treeAssembly.nodeLabels.push({
      label: String(subTreeLeaveNames.length),
      nodeName: '',
      nodeNames: subTreeLeaveNames,
      x: Math.max(branchEndX, branchStartX) + dotRadius + treeAssemblyContext.leafDotRadius,
      y: nodeY,
    });

    const circlePath = new Path2D();
    circlePath.arc(branchEndX, nodeY, dotRadius, 0, 2 * Math.PI, false);
    circlePath.closePath();
    this.setPathVerticalBounds(circlePath, nodeY - dotRadius, nodeY + dotRadius);
    treeAssemblyContext.treeAssembly.nodePathPropertiesMap.set(circlePath, {
      subTreeLeaveNames,
      treeNode: node,
    });
    treeAssemblyContext.treeAssembly.leafNodes.push({
      nodeName,
      nodeNames,
      shape: circlePath,
    });

    return {
      firstLeafY: nodeY,
      lastLeafY: nodeY,
      nodeNames: subTreeLeaveNames,
      x: branchStartX,
      y: nodeY,
    };
  }

  private assembleFakeDistanceVerticalTreeLines(treeAssemblyContext: TreeAssemblyContext, rootY: number): void {
    const leafPositions = treeAssemblyContext.treeAssembly.nodeLabels
      .map(({ nodeName, nodeNames, y }) => ({ nodeNames: nodeNames ?? [nodeName], y }))
      .sort((firstLeaf, secondLeaf) => firstLeaf.y - secondLeaf.y);
    const yCoordinates = [...new Set([...leafPositions.map(leaf => leaf.y), rootY])]
      .sort((firstY, secondY) => firstY - secondY);
    const branchEndX = treeAssemblyContext.treePadding +
      ((treeAssemblyContext.rootNode.branchLength?.toNumber() ?? 0) * treeAssemblyContext.pixelToGeneticDistanceRatio);
    const verticalTreeLines: TreeAssembly['verticalAncestorTreeLines'] = [];

    for (let index = 0; index < yCoordinates.length - 1; index++) {
      const startY = yCoordinates[index];
      const endY = yCoordinates[index + 1];
      const midpointY = (startY + endY) / 2;
      const nodeNames = leafPositions
        .filter(leaf => midpointY > Math.min(leaf.y, rootY) && midpointY < Math.max(leaf.y, rootY))
        .flatMap(leaf => leaf.nodeNames);

      const shape = new Path2D();
      shape.moveTo(branchEndX, startY);
      shape.lineTo(branchEndX, endY);
      shape.closePath();
      this.setPathVerticalBounds(shape, startY, endY);
      verticalTreeLines.push({ isFakeDistance: true, nodeNames, shape });
    }

    treeAssemblyContext.treeAssembly.verticalAncestorTreeLines = verticalTreeLines;
  }

  /**
   * Assembles the visual elements for a single leaf node and appends them to
   * the tree assembly.
   *
   * Produces: a horizontal branch line, an optional distance label, a node
   * label position, a dashed support line extending to the canvas edge, and a
   * filled dot.
   *
   * @param treeAssemblyContext - Shared context holding the assembly target and canvas dimensions.
   * @param node - The leaf tree node to assemble.
   * @param distance - Accumulated genetic distance from the root to the start of this node's branch.
   * @param leafIndex - Zero-based vertical index of this leaf, determining its Y position.
   * @param sortingIndex - Sorting index of this leaf derived from linked view order. Used to draw the support line.
   * @returns The pixel coordinates of the branch start and the node name, for use by the parent.
   */
  private assembleLeafNode(treeAssemblyContext: TreeAssemblyContext, node: TreeNode, distance = 0, leafIndex = 0, sortingIndex = 0): NodeAssemblyResult {
    const leafX = distance + (node.branchLength?.toNumber() ?? 0);
    const leafXPxEnd = leafX * treeAssemblyContext.pixelToGeneticDistanceRatio + treeAssemblyContext.treePadding;
    const leafYPx = ((leafIndex) * treeAssemblyContext.itemHeight) + (treeAssemblyContext.itemHeight / 2);
    const leafXPxDistance = (node.branchLength?.toNumber() ?? 0) * treeAssemblyContext.pixelToGeneticDistanceRatio;
    const leafXPxStart = leafXPxEnd - leafXPxDistance;
    const distanceLabel = node.isFakeDistance ? '' : this.getDistanceLabel(treeAssemblyContext, node.branchLength);

    // add horizontal line according to distance
    const horizontalLineAccordingToDistancePath = new Path2D();
    horizontalLineAccordingToDistancePath.moveTo(leafXPxStart - 0.5, leafYPx);
    horizontalLineAccordingToDistancePath.lineTo(leafXPxEnd, leafYPx);
    horizontalLineAccordingToDistancePath.closePath();
    this.setPathVerticalBounds(horizontalLineAccordingToDistancePath, leafYPx, leafYPx);
    treeAssemblyContext.treeAssembly.leafTreeLines.push({
      isFakeDistance: node.isFakeDistance,
      nodeName: getNodeName(node),
      shape: horizontalLineAccordingToDistancePath,
    });
    treeAssemblyContext.treeAssembly.horizontalLinePathPropertiesMap.set(horizontalLineAccordingToDistancePath, {
      subTreeLeaveNames: node.subTreeLeaveNames ?? [],
    });

    // add distance text
    if (distanceLabel) {
      treeAssemblyContext.treeAssembly.distanceTexts.push({ branchWidth: Math.abs(leafXPxEnd - leafXPxStart), nodeNames: [getNodeName(node)], text: distanceLabel, x: (leafXPxStart + leafXPxEnd) / 2, y: leafYPx + 12 });
    }
    // add node label
    treeAssemblyContext.treeAssembly.nodeLabels.push({ nodeName: getNodeName(node), x: Math.max(leafXPxEnd, leafXPxStart) + (treeAssemblyContext.leafDotRadius * 2), y: leafYPx });

    // add horizontal support line to max width
    const supportLineToYpx = sortingIndex * treeAssemblyContext.itemHeight + (treeAssemblyContext.itemHeight / 2);
    treeAssemblyContext.treeAssembly.supportLines.push({ fromX: leafXPxEnd, fromY: leafYPx, nodeName: getNodeName(node), toX: treeAssemblyContext.treeCanvasWidth, toY: supportLineToYpx });

    // add a dot to represent the node
    const circlePath = new Path2D();
    circlePath.arc(leafXPxEnd, leafYPx, treeAssemblyContext.leafDotRadius, 0, 2 * Math.PI, false);
    circlePath.closePath();
    this.setPathVerticalBounds(circlePath, leafYPx - treeAssemblyContext.leafDotRadius, leafYPx + treeAssemblyContext.leafDotRadius);

    treeAssemblyContext.treeAssembly.nodePathPropertiesMap.set(circlePath, {
      subTreeLeaveNames: node.subTreeLeaveNames ?? [],
      treeNode: node,
    });
    treeAssemblyContext.treeAssembly.leafNodes.push({ nodeName: getNodeName(node), shape: circlePath });

    return {
      firstLeafY: leafYPx,
      lastLeafY: leafYPx,
      nodeNames: [getNodeName(node)],
      x: leafXPxStart,
      y: leafYPx,
    };
  }

  private createFakeAncestor(rootNode: TreeNode, fakeDistance: number): TreeNode {
    const existingNodeNames = new Set<string>();
    const markAsFakeDistance = (node: TreeNode): void => {
      if (node.name) {
        existingNodeNames.add(node.name);
      }
      node.isFakeDistance = true;
      node.children?.forEach(child => markAsFakeDistance(child));
    };
    markAsFakeDistance(rootNode);

    let fakeAncestorName = '__fake_ancestor__';
    while (existingNodeNames.has(fakeAncestorName)) {
      fakeAncestorName = `_${fakeAncestorName}`;
    }

    const branchLength = new Decimal(fakeDistance);
    return {
      branchLength,
      children: [rootNode],
      isFakeAncestor: true,
      isFakeDistance: true,
      maxBranchLength: branchLength.plus(rootNode.maxBranchLength ?? 0),
      name: fakeAncestorName,
      size: rootNode.size,
      subTreeLeaveNames: rootNode.subTreeLeaveNames,
      subTreeNames: [rootNode.name, ...(rootNode.subTreeNames ?? [])].filter((name): name is string => !!name),
    };
  }

  /**
   * Helper that wraps a canvas drawing callback with a DPR-aware scale/translate
   * transform, then restores the context to its pre-call state.
   *
   * @param canvas - The canvas element whose 2D context to use.
   * @param devicePixelRatio - Screen DPR to scale up for HiDPI rendering.
   * @param callback - Drawing operations to perform inside the transform.
   */
  private draw(canvas: HTMLCanvasElement, devicePixelRatio: number, callback: (ctx: CanvasRenderingContext2D) => void): void {
    const ctx = this.getCanvasContext(canvas);
    ctx.scale(devicePixelRatio, devicePixelRatio);
    ctx.translate(0.5, 0.5);
    callback(ctx);
    ctx.translate(-0.5, -0.5);
    ctx.scale(1 / devicePixelRatio, 1 / devicePixelRatio);
  }

  /**
   * Fills the tree canvas background with the theme's paper colour.
   *
   * @param params.canvas - The canvas element to draw onto.
   * @param params.theme - MUI theme providing the background colour.
   * @param params.treeCanvasWidth - Width of the area to fill in pixels.
   * @param params.treeCanvasHeight - Height of the area to fill in pixels.
   * @param params.devicePixelRatio - Screen DPR for HiDPI rendering.
   */
  private drawBackground(params: { backgroundColor: string; canvas: HTMLCanvasElement; devicePixelRatio: number; treeCanvasHeight: number; treeCanvasWidth: number }): void {
    const { backgroundColor, canvas, devicePixelRatio, treeCanvasHeight, treeCanvasWidth } = params;
    this.draw(canvas, devicePixelRatio, (ctx) => {
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, treeCanvasWidth, treeCanvasHeight);
    });
  }

  private forEachAnchorGuide(params: { anchorGuides: number[]; callback: (x: number) => void; devicePixelRatio: number; geneticTreeWidth: Decimal; horizontalScrollPosition: number; pixelToGeneticDistanceRatio: number; treePadding: number; zoomLevel: number }): void {
    const { anchorGuides, callback, devicePixelRatio, geneticTreeWidth, horizontalScrollPosition, pixelToGeneticDistanceRatio, treePadding, zoomLevel } = params;

    anchorGuides.forEach((distance) => {
      if (!Number.isFinite(distance) || distance < 0 || new Decimal(distance).gt(geneticTreeWidth)) {
        return;
      }

      const x = new Decimal(treePadding)
        .plus(geneticTreeWidth.minus(distance).times(pixelToGeneticDistanceRatio))
        .div(zoomLevel)
        .minus(new Decimal(horizontalScrollPosition).div(devicePixelRatio))
        .toNumber();
      callback(x);
    });
  }

  /**
   * Iterates over each scale line position and invokes a callback with its
   * canvas X coordinate.
   *
   * Computes the pixel offset for each tick so that the rightmost line aligns
   * with the genetic tree width, accounting for the current scroll and zoom.
   *
   * @param params.tickerMarkScale - Scale tuple from {@link getTickerMarkScale}.
   * @param params.geneticTreeWidth - Total genetic width of the tree.
   * @param params.pixelToGeneticDistanceRatio - Pixels per unit of genetic distance.
   * @param params.zoomLevel - Current zoom level.
   * @param params.devicePixelRatio - Screen DPR.
   * @param params.horizontalScrollPosition - Current horizontal scroll offset in pixels (default 0).
   * @param params.callback - Called for each line with `(x, index, numberOfLines)`.
   */
  private forEachScaleLine(params: { callback: (x: number, i: number, numberOfLines: number) => void; devicePixelRatio: number; geneticTreeWidth: Decimal; horizontalScrollPosition?: number; pixelToGeneticDistanceRatio: number; tickerMarkScale: TickerMarkScale; treePadding: number; zoomLevel: number }): void {
    const { callback, devicePixelRatio, geneticTreeWidth, horizontalScrollPosition = 0, pixelToGeneticDistanceRatio, tickerMarkScale, treePadding, zoomLevel } = params;

    const numberOfLines = tickerMarkScale.numberOfLines;
    const tickerGeneticWidth = tickerMarkScale.geneticDistanceOfSingleLine;
    const tickerWidth = new Decimal(tickerGeneticWidth).times(pixelToGeneticDistanceRatio).div(zoomLevel);
    const totalTickerWidth = tickerWidth.times(numberOfLines - 1);
    const geneticTreeWidthPx = geneticTreeWidth.times(pixelToGeneticDistanceRatio).div(zoomLevel);
    const offset = totalTickerWidth.minus(geneticTreeWidthPx);

    for (let i = 0; i < numberOfLines; i++) {
      const x = new Decimal(i).times(tickerWidth).plus(new Decimal(treePadding).div(zoomLevel)).minus(offset).minus(new Decimal(horizontalScrollPosition).div(devicePixelRatio)).toNumber();
      callback(x, i, numberOfLines);
    }
  }


  private getCanvasContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to acquire 2D canvas context.');
    }
    return ctx;
  }

  /**
   * Returns a formatted distance label string for a branch, or `null` if the
   * label should be suppressed.
   *
   * A label is suppressed when:
   * - The tree has no maximum branch length, or it is zero.
   * - The branch length is zero or undefined.
   * - The branch is shorter than `MINIMUM_DISTANCE_PERCENTAGE_TO_SHOW_LABEL`
   *   percent of the maximum branch length in the tree.
   *
   * Precision is derived from the magnitude of `maxBranchLength` to avoid
   * excessive decimal places for large values.
   *
   * @param treeAssemblyContext - Context containing the root node (for `maxBranchLength`).
   * @param branchLength - The genetic distance of the branch to label.
   * @returns A rounded numeric string, or `null` if the label should be hidden.
   */
  private getDistanceLabel(treeAssemblyContext: TreeAssemblyContext, branchLength: Decimal | undefined): null | string {
    if (!treeAssemblyContext.rootNode.maxBranchLength || treeAssemblyContext.rootNode.maxBranchLength.toNumber() === 0 || !branchLength || branchLength.toNumber() === 0) {
      return null;
    }
    if (branchLength.div(treeAssemblyContext.rootNode.maxBranchLength).mul(100).lessThan(treeAssemblyContext.minimumDistancePercentageToShowLabel)) {
      return null;
    }
    const roundedValue = DistanceLabelUtil.roundDistance(branchLength.toNumber(), treeAssemblyContext.rootNode.maxBranchLength.toNumber());
    return roundedValue === 0 ? '' : String(roundedValue);
  }

  /**
   * Returns the fill/stroke colour for a shape, dimming it when highlighted
   * nodes are active and the shape is not among them.
   *
   * @param color - The full-brightness colour to use when highlighted or no highlight is active.
   * @param dimFn - A function that returns a dimmed version of the colour.
   * @param highlightedNodeNames - The currently highlighted node names.
   * @param nodeNames - The node name(s) associated with the shape being drawn.
   * @returns The resolved colour string.
   */
  private getFillStyle(color: string, dimFn: (color: string) => string, highlightedNodeNames: ReadonlySet<string>, nodeNames: string | string[]): string {
    if (highlightedNodeNames.size) {
      const isHighlighted = Array.isArray(nodeNames)
        ? nodeNames.some(nodeName => highlightedNodeNames.has(nodeName))
        : highlightedNodeNames.has(nodeNames);
      if (isHighlighted) {
        return color;
      }
      return dimFn(color);
    }
    return color;
  }

  private getNodesWithHeights(rootNode: TreeNode): Array<{ height: Decimal; node: TreeNode }> {
    const nodesWithHeights: Array<{ height: Decimal; node: TreeNode }> = [];
    const calculateHeight = (node: TreeNode): Decimal => {
      const childHeights = (node.children ?? []).map(child => calculateHeight(child).plus(child.branchLength ?? 0));
      const height = childHeights.length ? Decimal.max(...childHeights) : new Decimal(0);
      nodesWithHeights.push({ height, node });
      return height;
    };

    calculateHeight(rootNode);
    return nodesWithHeights;
  }

  private setPathVerticalBounds(path: Path2D, firstY: number, secondY: number): void {
    this.pathVerticalBounds.set(path, {
      maxY: Math.max(firstY, secondY),
      minY: Math.min(firstY, secondY),
    });
  }
}
