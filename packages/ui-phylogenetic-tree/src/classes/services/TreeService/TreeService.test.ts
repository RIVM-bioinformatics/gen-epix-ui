import { Decimal } from 'decimal.js';
import { container } from 'tsyringe';
import { vi } from 'vitest';
import type { ArgumentTypes } from '@gen-epix/ui-core/models/generic.models';

import type {
  TreeAssembly,
  TreeNode,
  TreePathProperties,
} from '../../../models/tree.models';
import { NewickUtil } from '../../../utils/NewickUtil';

import { TreeService } from './TreeService';

const treeService = container.resolve(TreeService);
const FALLBACK_DISTANCE = 20;

type RecordedArc = { radius: number; x: number; y: number };
type RecordedPathCommand = { type: 'lineTo' | 'moveTo'; x: number; y: number };

class RecordedPath2D {
  public readonly arcs: RecordedArc[] = [];
  public readonly commands: RecordedPathCommand[] = [];
  public arc(x: number, y: number, radius: number): void {
    this.arcs.push({ radius, x, y });
  }
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  public closePath(): void { }
  public lineTo(x: number, y: number): void {
    this.commands.push({ type: 'lineTo', x, y });
  }
  public moveTo(x: number, y: number): void {
    this.commands.push({ type: 'moveTo', x, y });
  }
}

// Path2D is a browser API not available in jsdom — provide a minimal stub
if (typeof Path2D === 'undefined') {
  (global as unknown as Record<string, unknown>)['Path2D'] = RecordedPath2D;
}

// Helpers to build TreeNode objects that mirror what NewickUtil.parse produces
const makeLeaf = (name: string, branchLength = 1): TreeNode => ({
  branchLength: new Decimal(branchLength),
  maxBranchLength: new Decimal(branchLength),
  name,
  size: 1,
  subTreeLeaveNames: [name],
  subTreeNames: [],
});

const makeNode = (name: string, branchLength: number, children: TreeNode[]): TreeNode => ({
  branchLength: new Decimal(branchLength),
  children,
  name,
  size: children.reduce((s, c) => s + (c.size ?? 1), 0),
  subTreeLeaveNames: children.flatMap(c => c.subTreeLeaveNames ?? []),
  // subTreeNames mirrors NewickUtil: for each child include child.name + child.subTreeNames
  subTreeNames: children.flatMap(c => [c.name, ...(c.subTreeNames ?? [])]).filter((nodeName): nodeName is string => Boolean(nodeName)),
});

const getRequiredDecimal = (value: Decimal | undefined): Decimal => {
  if (!value) {
    throw new Error('Expected the tree node to have a distance value.');
  }
  return value;
};

const getRequiredTreeNodeName = (node: TreeNode): string => {
  if (!node.name) {
    throw new Error('Expected the tree node to have a name.');
  }
  return node.name;
};

const createTreeWithZeroLengthRootSingletons = () => makeNode('root', 0, [
  makeNode('zero-clade', 0, [
    makeLeaf('singleton-a', 20),
    makeNode('nested-zero-clade', 0, [makeLeaf('singleton-b', 20)]),
  ]),
  makeNode('clade-cd', 19, [makeLeaf('cluster-c', 1), makeLeaf('cluster-d', 1)]),
  makeLeaf('root-singleton', 20),
]);

const getAllTreeNodes = (node: TreeNode): TreeNode[] => [node, ...(node.children ?? []).flatMap(getAllTreeNodes)];

const getsortedLeafNames = (rootNode: null | TreeNode): string[] => {
  if (!rootNode) {
    return [];
  }

  if (!rootNode.children?.length) {
    return [rootNode.name ?? ''];
  }

  return rootNode.children.flatMap(child => getsortedLeafNames(child));
};

const assembleTreeForTest = (params: {
  ancestorDotRadius?: number;
  collapsedLeaveNodes?: string[];
  itemHeight: number;
  leafDotRadius?: number;
  minimumDistancePercentageToShowLabel?: number;
  pixelToGeneticDistanceRatio: number;
  rootNode: null | TreeNode;
  sortedLeafNames?: string[];
  treeCanvasWidth: number;
  treePadding?: number;
}): TreeAssembly => {
  const { ancestorDotRadius = 3, leafDotRadius = 4, minimumDistancePercentageToShowLabel = 5, sortedLeafNames: sortedLeafNames, treePadding = 10, ...rest } = params;

  return treeService.assembleTree({
    ...rest,
    ancestorDotRadius,
    leafDotRadius,
    minimumDistancePercentageToShowLabel,
    sortedLeafNames: sortedLeafNames ?? getsortedLeafNames(params.rootNode),
    treePadding,
  });
};

const getPathCommand = (shape: Path2D, type: RecordedPathCommand['type']): RecordedPathCommand => {
  const command = (shape as { commands: RecordedPathCommand[] } & Path2D).commands.find(pathCommand => pathCommand.type === type);
  if (!command) {
    throw new Error(`Expected Path2D to contain a ${type} command.`);
  }
  return command;
};

const getRecordedArc = (shape: Path2D): RecordedArc => {
  const recordedPath = shape as { arcs: RecordedArc[] } & Path2D;
  const arc = recordedPath.arcs[0];
  if (!arc) {
    throw new Error('Expected Path2D to contain an arc.');
  }
  return arc;
};

const getRecordedArcRadius = (shape: Path2D): number => getRecordedArc(shape).radius;

describe('TreeService', () => {
  describe('getScrollPositionFromTreeVisibility', () => {
    const TABLE_ROW_HEIGHT = 30;

    it('returns 0 when scrolled to the top', () => {
      // 30 items total, canvas shows 10, no scroll
      expect(treeService.getScrollPositionFromTreeVisibility({
        itemHeight: TABLE_ROW_HEIGHT,
        treeCanvasHeight: 300,
        treeHeight: 900,
        treeSize: 30,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      })).toBe(0);
    });

    it('returns the correct position when scrolled to the middle', () => {
      // scrolledByItems = 10, maxItemsInView = 10, average = 15
      // newScrollPosition = 15 * 30 - 150 = 300
      expect(treeService.getScrollPositionFromTreeVisibility({
        itemHeight: TABLE_ROW_HEIGHT,
        treeCanvasHeight: 300,
        treeHeight: 900,
        treeSize: 30,
        verticalScrollPosition: 300,
        zoomLevel: 1,
      })).toBe(300);
    });

    it('returns treeHeight - treeCanvasHeight when scrolled past the end', () => {
      // scrolledByItems = 30 (over-scrolled), lastItemInView clamped to treeSize (30)
      // average = 30, newScrollPosition clamped to 900 - 300 = 600
      expect(treeService.getScrollPositionFromTreeVisibility({
        itemHeight: TABLE_ROW_HEIGHT,
        treeCanvasHeight: 300,
        treeHeight: 900,
        treeSize: 30,
        verticalScrollPosition: 900,
        zoomLevel: 1,
      })).toBe(600);
    });

    it('accounts for zoom level when computing scroll position', () => {
      // zoomLevel = 2: scaledItemHeight = 15, maxItemsInView = 20
      // firstItemInView = 0, lastItemInView = min(20, 30) = 20, average = 10
      // newScrollPosition = 10 * 30 - 150 = 150
      expect(treeService.getScrollPositionFromTreeVisibility({
        itemHeight: TABLE_ROW_HEIGHT,
        treeCanvasHeight: 300,
        treeHeight: 900,
        treeSize: 30,
        verticalScrollPosition: 0,
        zoomLevel: 2,
      })).toBe(150);
    });

    it('clamps result to 0 when computed position is negative', () => {
      // Large canvas fits many items; averageItemInView * rowHeight < treeCanvasHeight/2
      // treeCanvasHeight = 600, scrollPosition = 0, treeSize = 10, treeHeight = 300
      // scaledItemHeight = 30, scrolledByItems = 0, maxItemsInView = 20
      // lastItemInView = min(20, 10) = 10, average = 5
      // candidate = 5 * 30 - 300 = -150 -> clamped to 0
      expect(treeService.getScrollPositionFromTreeVisibility({
        itemHeight: TABLE_ROW_HEIGHT,
        treeCanvasHeight: 600,
        treeHeight: 300,
        treeSize: 10,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      })).toBe(0);
    });
  });

  describe('getTickerMarkScale', () => {
    const MAX_SCALE_WIDTH_PX = 144;
    const MIN_SCALE_WIDTH_PX = 48;
    const SCALE_INCREMENTS = [1, 2, 5, 10, 20, 50];

    it('returns [0,0,0] when treeWidthMinusPadding is 0', () => {
      expect(treeService.getTickerMarkScale({
        geneticTreeWidth: new Decimal(80),
        maxScaleWidthPx: MAX_SCALE_WIDTH_PX,
        minGeneticScaleUnit: new Decimal(1),
        minScaleWidthPx: MIN_SCALE_WIDTH_PX,
        scaleIncrements: SCALE_INCREMENTS,
        treeWidthMinusPadding: 0,
        zoomLevel: 1,
      })).toEqual({ geneticDistanceOfSingleLine: 0, minGeneticScaleUnit: new Decimal(0), numberOfLines: 0 });
    });

    it('returns [0,0,0] when minGeneticScaleUnit is 0', () => {
      expect(treeService.getTickerMarkScale({
        geneticTreeWidth: new Decimal(80),
        maxScaleWidthPx: MAX_SCALE_WIDTH_PX,
        minGeneticScaleUnit: new Decimal(0),
        minScaleWidthPx: MIN_SCALE_WIDTH_PX,
        scaleIncrements: SCALE_INCREMENTS,
        treeWidthMinusPadding: 1200,
        zoomLevel: 1,
      })).toEqual({ geneticDistanceOfSingleLine: 0, minGeneticScaleUnit: new Decimal(0), numberOfLines: 0 });
    });

    it.each([
      { geneticDistanceOfSingleLine: 1, geneticTreeWidth: 0.8, numberOfLines: 2, treeWidthMinusPadding: 1200 },
      { geneticDistanceOfSingleLine: 1, geneticTreeWidth: 2, numberOfLines: 3, treeWidthMinusPadding: 1200 },
      { geneticDistanceOfSingleLine: 5, geneticTreeWidth: 4, numberOfLines: 2, treeWidthMinusPadding: 48 },
    ])('selects $numberOfLines ticks for geneticTreeWidth $geneticTreeWidth at pixel width $treeWidthMinusPadding', ({ geneticDistanceOfSingleLine, geneticTreeWidth, numberOfLines, treeWidthMinusPadding }) => {
      expect(treeService.getTickerMarkScale({
        geneticTreeWidth: new Decimal(geneticTreeWidth),
        maxScaleWidthPx: MAX_SCALE_WIDTH_PX,
        minGeneticScaleUnit: new Decimal(1),
        minScaleWidthPx: MIN_SCALE_WIDTH_PX,
        scaleIncrements: SCALE_INCREMENTS,
        treeWidthMinusPadding,
        zoomLevel: 1,
      })).toEqual({ geneticDistanceOfSingleLine, minGeneticScaleUnit: new Decimal(1), numberOfLines });
    });

    it('clamps the interval count when geneticTree has few divisions', () => {
      // geneticTreeWidth=4, minGeneticScaleUnit=1:
      // 4 < maxNumIntervals(25) -> maxNumIntervals = ceil(4) = 4
      // minNumIntervals(9) > 4 -> minNumIntervals = 4
      // 4 intervals at increment 1 cover the tree exactly -> 5 ticks
      expect(treeService.getTickerMarkScale({
        geneticTreeWidth: new Decimal(4),
        maxScaleWidthPx: MAX_SCALE_WIDTH_PX,
        minGeneticScaleUnit: new Decimal(1),
        minScaleWidthPx: MIN_SCALE_WIDTH_PX,
        scaleIncrements: SCALE_INCREMENTS,
        treeWidthMinusPadding: 1200,
        zoomLevel: 1,
      })).toEqual({ geneticDistanceOfSingleLine: 1, minGeneticScaleUnit: new Decimal(1), numberOfLines: 5 });
    });

    it('skips increments smaller than minGeneticScaleUnit', () => {
      // minGeneticScaleUnit=5 causes increments [1, 2] to be skipped
      // numLines=16, increment=5: product=80, leftover=0 -> [17, 5, 5]
      expect(treeService.getTickerMarkScale({
        geneticTreeWidth: new Decimal(80),
        maxScaleWidthPx: MAX_SCALE_WIDTH_PX,
        minGeneticScaleUnit: new Decimal(5),
        minScaleWidthPx: MIN_SCALE_WIDTH_PX,
        scaleIncrements: SCALE_INCREMENTS,
        treeWidthMinusPadding: 1200,
        zoomLevel: 1,
      })).toEqual({ geneticDistanceOfSingleLine: 5, minGeneticScaleUnit: new Decimal(5), numberOfLines: 17 });
    });

    it('accounts for zoom level by reducing effective width', () => {
      // zoomLevel=2: width=600 -> minNumLines=5, maxNumLines=14
      // numLines=8, increment=10: product=80, leftover=0 -> [9, 10, 1]
      expect(treeService.getTickerMarkScale({
        geneticTreeWidth: new Decimal(80),
        maxScaleWidthPx: MAX_SCALE_WIDTH_PX,
        minGeneticScaleUnit: new Decimal(1),
        minScaleWidthPx: MIN_SCALE_WIDTH_PX,
        scaleIncrements: SCALE_INCREMENTS,
        treeWidthMinusPadding: 1200,
        zoomLevel: 2,
      })).toEqual({ geneticDistanceOfSingleLine: 10, minGeneticScaleUnit: new Decimal(1), numberOfLines: 9 });
    });

    it('determines the tick mark scale for various tree widths', () => {
      const cases: Array<[ArgumentTypes<typeof treeService.getTickerMarkScale>[0], ReturnType<typeof treeService.getTickerMarkScale>]> = [
        [{
          geneticTreeWidth: new Decimal(16),
          maxScaleWidthPx: MAX_SCALE_WIDTH_PX,
          minGeneticScaleUnit: new Decimal(1),
          minScaleWidthPx: MIN_SCALE_WIDTH_PX,
          scaleIncrements: SCALE_INCREMENTS,
          treeWidthMinusPadding: 1200,
          zoomLevel: 1,
        }, { geneticDistanceOfSingleLine: 1, minGeneticScaleUnit: new Decimal(1), numberOfLines: 17 }],
        [{
          geneticTreeWidth: new Decimal(80),
          maxScaleWidthPx: MAX_SCALE_WIDTH_PX,
          minGeneticScaleUnit: new Decimal(1),
          minScaleWidthPx: MIN_SCALE_WIDTH_PX,
          scaleIncrements: SCALE_INCREMENTS,
          treeWidthMinusPadding: 1200,
          zoomLevel: 1,
        }, { geneticDistanceOfSingleLine: 5, minGeneticScaleUnit: new Decimal(1), numberOfLines: 17 }],
        [{
          geneticTreeWidth: new Decimal(150),
          maxScaleWidthPx: MAX_SCALE_WIDTH_PX,
          minGeneticScaleUnit: new Decimal(1),
          minScaleWidthPx: MIN_SCALE_WIDTH_PX,
          scaleIncrements: SCALE_INCREMENTS,
          treeWidthMinusPadding: 1200,
          zoomLevel: 1,
        }, { geneticDistanceOfSingleLine: 10, minGeneticScaleUnit: new Decimal(1), numberOfLines: 16 }],
      ];

      cases.forEach(([input, expectedOutput]) => {
        expect(treeService.getTickerMarkScale(input)).toEqual(expectedOutput);
      });
    });
  });

  describe('sanitizeTree', () => {
    it('returns the same root node reference', () => {
      const root = makeNode('Root', 0, [makeLeaf('A'), makeLeaf('B')]);
      expect(treeService.sanitizeTree(root, FALLBACK_DISTANCE)).toBe(root);
    });

    it('leaves a leaf node (no children) unchanged', () => {
      const leaf = makeLeaf('A');
      treeService.sanitizeTree(leaf, FALLBACK_DISTANCE);
      expect(leaf.children).toBeUndefined();
      expect(leaf.subTreeNames).toEqual([]);
    });

    it('does not wrap an already sanitized tree again', () => {
      const root = makeNode('Root', 0, [makeLeaf('A', 0), makeLeaf('B', 0)]);
      const sanitizedRoot = treeService.sanitizeTree(root, FALLBACK_DISTANCE);

      expect(treeService.sanitizeTree(sanitizedRoot, FALLBACK_DISTANCE)).toBe(sanitizedRoot);
    });

    it('adds a synthetic stem to a single zero-distance leaf', () => {
      const leaf = makeLeaf('A', 0);

      const sanitizedRoot = treeService.sanitizeTree(leaf, FALLBACK_DISTANCE);

      expect(sanitizedRoot).toHaveProperty('isFakeAncestor', true);
      expect(sanitizedRoot.branchLength?.toNumber()).toBe(FALLBACK_DISTANCE);
      expect(sanitizedRoot.children?.[0]).toBe(leaf);
      expect(leaf.branchLength?.toNumber()).toBe(0);
    });

    it('does not modify children when all branch lengths are positive', () => {
      // Inner has branchLength=1: nodesToMove=[] -> splice is a no-op
      const a = makeLeaf('A');
      const b = makeLeaf('B');
      const inner = makeNode('Inner', 1, [b, makeLeaf('C')]);
      const root = makeNode('Root', 0, [a, inner]);

      treeService.sanitizeTree(root, FALLBACK_DISTANCE);

      expect(root.children?.map(c => c.name)).toEqual(['A', 'Inner']);
    });

    it('collapses a zero-branch-length inner node by hoisting its children', () => {
      // Inner (bl=0) should be removed; its children B, C hoisted to Root
      const a = makeLeaf('A');
      const b = makeLeaf('B');
      const c = makeLeaf('C');
      const inner = makeNode('Inner', 0, [b, c]);
      const root = makeNode('Root', 0, [a, inner]);

      treeService.sanitizeTree(root, FALLBACK_DISTANCE);

      expect(root.children?.map(n => n.name)).toEqual(['A', 'B', 'C']);
    });

    it('removes the collapsed node name from subTreeNames', () => {
      // Root.subTreeNames starts as ['A', 'Inner', 'B', 'C']; 'Inner' should be removed
      const root = makeNode('Root', 0, [
        makeLeaf('A'),
        makeNode('Inner', 0, [makeLeaf('B'), makeLeaf('C')]),
      ]);

      treeService.sanitizeTree(root, FALLBACK_DISTANCE);

      expect(root.subTreeNames).toEqual(['A', 'B', 'C']);
    });

    it('does not collapse a non-zero-branch inner node and leaves subTreeNames intact', () => {
      const inner = makeNode('Inner', 1, [makeLeaf('B'), makeLeaf('C')]);
      const root = makeNode('Root', 0, [makeLeaf('A'), inner]);
      const originalSubTreeNames = [...(root.subTreeNames ?? [])];

      treeService.sanitizeTree(root, FALLBACK_DISTANCE);

      expect(root.children?.map(n => n.name)).toEqual(['A', 'Inner']);
      expect(root.subTreeNames).toEqual(originalSubTreeNames);
    });

    it('treats a node with undefined branchLength as zero-branch (uses ?? 0 fallback)', () => {
      // inner has no branchLength property -> branchLength?.toNumber() ?? 0 === 0 -> treated as zero-branch
      const inner = {
        children: [makeLeaf('B'), makeLeaf('C')],
        name: 'Inner',
        size: 2,
        subTreeLeaveNames: ['B', 'C'],
        subTreeNames: ['B', 'C'],
      } as TreeNode;
      const root = makeNode('Root', 0, [makeLeaf('A'), inner]);

      treeService.sanitizeTree(root, FALLBACK_DISTANCE);

      // inner treated as zero-branch -> its children B,C hoisted to root
      expect(root.children?.map(n => n.name)).toEqual(['A', 'B', 'C']);
    });

    it('collapses multiple zero-branch inner nodes at the same level', () => {
      // Both Inner1 and Inner2 (bl=0) should be collapsed
      const root = makeNode('Root', 0, [
        makeNode('Inner1', 0, [makeLeaf('A'), makeLeaf('B')]),
        makeNode('Inner2', 0, [makeLeaf('C'), makeLeaf('D')]),
      ]);

      treeService.sanitizeTree(root, FALLBACK_DISTANCE);

      expect(root.children?.map(n => n.name)).toEqual(['A', 'B', 'C', 'D']);
      expect(root.subTreeNames).toEqual(['A', 'B', 'C', 'D']);
    });

    it('collapses only zero-branch inner nodes when mixed with non-zero ones', () => {
      // Inner1 (bl=0) collapsed; Inner2 (bl=1) kept
      const root = makeNode('Root', 0, [
        makeNode('Inner1', 0, [makeLeaf('A'), makeLeaf('B')]),
        makeNode('Inner2', 1, [makeLeaf('C'), makeLeaf('D')]),
      ]);

      treeService.sanitizeTree(root, FALLBACK_DISTANCE);

      expect(root.children?.map(n => n.name)).toEqual(['A', 'B', 'Inner2']);
      expect(root.subTreeNames).toEqual(['A', 'B', 'Inner2', 'C', 'D']);
    });

    it('collapses deeply nested zero-branch nodes level by level', () => {
      // Outer(bl=0) -> [Inner(bl=0) -> [B, C], D]
      // Inner first collapsed into Outer -> Outer.children=[B,C,D]
      // Then Outer collapsed into Root -> Root.children=[A,B,C,D]
      const b = makeLeaf('B');
      const c = makeLeaf('C');
      const inner = makeNode('Inner', 0, [b, c]);
      const d = makeLeaf('D');
      const outer = makeNode('Outer', 0, [inner, d]);
      const a = makeLeaf('A');
      const root = makeNode('Root', 0, [a, outer]);

      treeService.sanitizeTree(root, FALLBACK_DISTANCE);

      expect(root.children?.map(n => n.name)).toEqual(['A', 'B', 'C', 'D']);
    });

    it("retains orphaned ancestor names in ancestor's subTreeNames after deep collapse", () => {
      // Root.subTreeNames initially: ['A','Outer','Inner','B','C','D']
      // After collapse: 'Outer' is spliced out but 'Inner' (already listed before 'Outer') remains
      const root = makeNode('Root', 0, [
        makeLeaf('A'),
        makeNode('Outer', 0, [
          makeNode('Inner', 0, [makeLeaf('B'), makeLeaf('C')]),
          makeLeaf('D'),
        ]),
      ]);

      treeService.sanitizeTree(root, FALLBACK_DISTANCE);

      // 'Outer' is removed; 'Inner' stays because it was spliced from Outer (not Root) subTreeNames
      expect(root.subTreeNames).toEqual(['A', 'Inner', 'B', 'C', 'D']);
    });

    it('does not apply fallbackDistance when only some root children have zero branch length', () => {
      // Only some children have bl=0 -> edge case should NOT apply
      const root = makeNode('Root', 0, [makeLeaf('A', 1), makeLeaf('B', 0)]);

      treeService.sanitizeTree(root, FALLBACK_DISTANCE);

      // B still has bl=0 (not assigned fallbackDistance)
      expect(root.children?.[1]?.branchLength?.toNumber()).toBe(0);
    });

    it.each([
      {
        caseName: 'flat',
        createRoot: () => makeNode('Root', 0, [makeLeaf('A', 0), makeLeaf('B', 0), makeLeaf('C', 0)]),
      },
      {
        caseName: 'nested',
        createRoot: () => makeNode('Root', 0, [
          makeNode('Outer', 0, [
            makeNode('Inner', 0, [makeLeaf('A', 0), makeLeaf('B', 0)]),
            makeLeaf('C', 0),
          ]),
          makeLeaf('D', 0),
        ]),
      },
    ])('adds a synthetic stem to an all-zero $caseName tree without changing its branch lengths', ({ createRoot }) => {
      const root = createRoot();
      const originalNodes = getAllTreeNodes(root);

      const sanitizedRoot = treeService.sanitizeTree(root, FALLBACK_DISTANCE);

      expect(sanitizedRoot.branchLength?.toNumber()).toBe(FALLBACK_DISTANCE);
      expect(sanitizedRoot).toHaveProperty('isFakeAncestor', true);
      expect(sanitizedRoot.maxBranchLength?.toNumber()).toBe(FALLBACK_DISTANCE);
      expect(sanitizedRoot.children).toHaveLength(1);
      expect(sanitizedRoot.children?.[0]).toBe(root);
      expect(originalNodes.every(node => node.branchLength?.isZero() && node.isFakeDistance)).toBe(true);
    });

    it('uses the default fallback distance when none is provided', () => {
      const root = makeNode('Root', 0, [makeLeaf('A', 0), makeLeaf('B', 0)]);

      const sanitizedRoot = treeService.sanitizeTree(root);

      expect(sanitizedRoot.branchLength?.toNumber()).toBe(1);
      expect(sanitizedRoot.children?.[0]).toBe(root);
      expect(root.branchLength?.toNumber()).toBe(0);
      expect(root.children?.map(child => child.branchLength?.toNumber())).toEqual([0, 0]);
    });

    it.each([
      { caseName: 'zero', fallbackDistance: 0 },
      { caseName: 'negative', fallbackDistance: -1 },
      { caseName: 'NaN', fallbackDistance: Number.NaN },
      { caseName: 'infinite', fallbackDistance: Infinity },
    ])('uses a positive default when the protocol fallback distance is $caseName', ({ fallbackDistance }) => {
      const root = NewickUtil.parse('(((case-1:0.00,case-2:0.00):0.00,case-3:0.00):0.00,case-4:0.00);');
      const originalNodes = getAllTreeNodes(root);

      const sanitizedRoot = treeService.sanitizeTree(root, fallbackDistance);

      expect(sanitizedRoot.maxBranchLength?.toNumber()).toBe(1);
      expect(sanitizedRoot.branchLength?.toNumber()).toBe(1);
      expect(sanitizedRoot).toHaveProperty('isFakeAncestor', true);
      expect(sanitizedRoot.children?.[0]).toBe(root);
      expect(originalNodes.every(node => node.branchLength?.isZero())).toBe(true);
    });

    it('treats missing branch lengths as zero when the whole tree has zero distance', () => {
      const a = { size: 1, subTreeLeaveNames: ['A'], subTreeNames: [] } as TreeNode;
      const b = { name: 'B', size: 1, subTreeLeaveNames: ['B'], subTreeNames: [] } as TreeNode;
      const root = makeNode('Root', 0, [a, b]);
      root.name = undefined;
      root.subTreeNames = undefined;

      const sanitizedRoot = treeService.sanitizeTree(root, FALLBACK_DISTANCE);

      expect(sanitizedRoot.branchLength?.toNumber()).toBe(FALLBACK_DISTANCE);
      expect(sanitizedRoot.maxBranchLength?.toNumber()).toBe(FALLBACK_DISTANCE);
      expect(sanitizedRoot).toHaveProperty('isFakeAncestor', true);
      expect(sanitizedRoot.children?.[0]).toBe(root);
      expect(root.children?.map(child => child.branchLength?.toNumber())).toEqual([undefined, undefined]);
      expect(root.children?.every(child => child.isFakeDistance)).toBe(true);
      expect(sanitizedRoot.subTreeNames).toEqual([]);
    });

    it('uses a unique name when the tree already contains the synthetic ancestor name', () => {
      const root = makeNode('__fake_ancestor__', 0, [makeLeaf('A', 0)]);

      const sanitizedRoot = treeService.sanitizeTree(root, FALLBACK_DISTANCE);

      expect(sanitizedRoot.name).not.toBe(root.name);
      expect(sanitizedRoot.name).toBe('___fake_ancestor__');
    });

    it.each([
      {
        caseName: 'mixed leaf distances',
        createRoot: () => makeNode('Root', 0, [makeLeaf('A', 1), makeLeaf('B', 0)]),
      },
      {
        caseName: 'non-zero root distance',
        createRoot: () => makeNode('Root', 1, [makeLeaf('A', 0), makeLeaf('B', 0)]),
      },
    ])('does not fake distances in a $caseName tree', ({ createRoot }) => {
      const root = createRoot();
      const originalRootBranchLength = root.branchLength?.toNumber();
      const originalBranchLengths = root.children?.map(child => child.branchLength?.toNumber());

      const sanitizedRoot = treeService.sanitizeTree(root, FALLBACK_DISTANCE);

      expect(sanitizedRoot).toBe(root);
      expect(sanitizedRoot.isFakeDistance).toBeUndefined();
      expect(sanitizedRoot.branchLength?.toNumber()).toBe(originalRootBranchLength);
      expect(sanitizedRoot.children?.map(child => child.branchLength?.toNumber())).toEqual(originalBranchLengths);
      expect(sanitizedRoot.children?.every(child => !child.isFakeDistance)).toBe(true);
    });
  });

  describe('createTreeAddresses', () => {
    it('assigns an empty string address to a single root leaf', () => {
      const root = makeLeaf('root');
      expect(treeService.createTreeAddresses(root)).toEqual({ root: '' });
    });

    it('does not include a synthetic ancestor in node addresses', () => {
      const root = makeNode('root', 0, [makeLeaf('a', 0), makeLeaf('b', 0)]);
      const sanitizedRoot = treeService.sanitizeTree(root, FALLBACK_DISTANCE);

      expect(treeService.createTreeAddresses(sanitizedRoot)).toEqual({
        a: '1',
        b: '1',
        root: '',
      });
    });

    it('treats a child with undefined branchLength as zero-branch (uses ?? 0 fallback)', () => {
      // child has no branchLength -> (child.branchLength?.toNumber() ?? 0) === 0 -> assigned index 1
      const zeroBLChild = { name: 'z', size: 1, subTreeLeaveNames: ['z'], subTreeNames: [] } as TreeNode;
      const root = makeNode('root', 0, [zeroBLChild, makeLeaf('a', 1)]);
      const addresses = treeService.createTreeAddresses(root);
      expect(addresses['z']).toBe('1');
      expect(addresses['a']).toBe('2');
    });

    it('assigns "" to the root and "1","2" to two positive-branch children', () => {
      // No zero-branch children -> index starts at 1
      const root = makeNode('root', 0, [makeLeaf('a'), makeLeaf('b')]);
      expect(treeService.createTreeAddresses(root)).toEqual({
        a: '1',
        b: '2',
        root: '',
      });
    });

    it('increments index for each additional positive-branch child', () => {
      // Three positive-branch children -> "1", "2", "3"
      const root = makeNode('root', 0, [makeLeaf('a'), makeLeaf('b'), makeLeaf('c')]);
      expect(treeService.createTreeAddresses(root)).toEqual({
        a: '1',
        b: '2',
        c: '3',
        root: '',
      });
    });

    it('assigns address "1" to a single zero-branch child', () => {
      // hasZeroBranchLength=true -> zero-branch children always get index 1
      const root = makeNode('root', 0, [makeLeaf('a', 0)]);
      expect(treeService.createTreeAddresses(root)).toEqual({
        a: '1',
        root: '',
      });
    });

    it('assigns "1" to zero-branch child and "2" to following positive-branch child', () => {
      // hasZeroBranchLength=true -> index starts at 2 for non-zero; zero child gets 1
      const root = makeNode('root', 0, [makeLeaf('a', 0), makeLeaf('b', 1)]);
      expect(treeService.createTreeAddresses(root)).toEqual({
        a: '1',
        b: '2',
        root: '',
      });
    });

    it('assigns "2" to a positive-branch child that appears before a zero-branch child', () => {
      // hasZeroBranchLength=true -> non-zero children start at index 2, zero gets 1
      const root = makeNode('root', 0, [makeLeaf('a', 1), makeLeaf('b', 0)]);
      expect(treeService.createTreeAddresses(root)).toEqual({
        a: '2',
        b: '1',
        root: '',
      });
    });

    it('treats a fake-distance child like a zero-branch child', () => {
      const fakeDistanceChild = { ...makeLeaf('b', 1), isFakeDistance: true };
      const root = makeNode('root', 0, [makeLeaf('a', 1), fakeDistanceChild]);
      expect(treeService.createTreeAddresses(root)).toEqual({
        a: '2',
        b: '1',
        root: '',
      });
    });

    it('assigns "1" to all zero-branch children when every child has zero branch length', () => {
      // All children route to the same index 1
      const root = makeNode('root', 0, [makeLeaf('a', 0), makeLeaf('b', 0), makeLeaf('c', 0)]);
      expect(treeService.createTreeAddresses(root)).toEqual({
        a: '1',
        b: '1',
        c: '1',
        root: '',
      });
    });

    it('builds dot-notation addresses recursively for a two-level tree', () => {
      // root -> [left(bl=1) -> [a(bl=1), b(bl=1)], right(bl=1)]
      // root: "", left: "1", a: "1.1", b: "1.2", right: "2"
      const left = makeNode('left', 1, [makeLeaf('a'), makeLeaf('b')]);
      const root = makeNode('root', 0, [left, makeLeaf('right')]);
      expect(treeService.createTreeAddresses(root)).toEqual({
        a: '1.1',
        b: '1.2',
        left: '1',
        right: '2',
        root: '',
      });
    });

    it('correctly addresses a zero-branch inner node and its children', () => {
      // root -> [inner(bl=0) -> [a(bl=1), b(bl=1)], c(bl=1)]
      // hasZero=true at root level -> inner: "1", c: "2"
      // At inner level, no zero-branch -> a: "1.1", b: "1.2"
      const inner = makeNode('inner', 0, [makeLeaf('a'), makeLeaf('b')]);
      const root = makeNode('root', 0, [inner, makeLeaf('c')]);
      expect(treeService.createTreeAddresses(root)).toEqual({
        a: '1.1',
        b: '1.2',
        c: '2',
        inner: '1',
        root: '',
      });
    });

    it('correctly addresses a three-level deep tree with mixed branch lengths', () => {
      // root -> [x(bl=0) -> [y(bl=1) -> [p(bl=1), q(bl=1)]], z(bl=1)]
      // root level: hasZero=true -> x: "1", z: "2"
      // x level: no zero-branch -> y: "1.1"
      // y level: no zero-branch -> p: "1.1.1", q: "1.1.2"
      const y = makeNode('y', 1, [makeLeaf('p'), makeLeaf('q')]);
      const x = makeNode('x', 0, [y]);
      const root = makeNode('root', 0, [x, makeLeaf('z')]);
      expect(treeService.createTreeAddresses(root)).toEqual({
        p: '1.1.1',
        q: '1.1.2',
        root: '',
        x: '1',
        y: '1.1',
        z: '2',
      });
    });
  });

  describe('getTreeCutoffPoints', () => {
    it('returns sorted cluster counts without root singleton leaves', () => {
      const root = makeNode('root', 0, [
        makeNode('clade-ab', 2, [makeLeaf('A', 1), makeLeaf('B', 1)]),
        makeLeaf('C', 3),
      ]);

      expect(treeService.getTreeCutoffPoints(root, 4)).toEqual([
        { clusterCount: 2, cutoffDistance: 0 },
        { clusterCount: 1, cutoffDistance: 1 },
        { clusterCount: 1, cutoffDistance: 3 },
        { clusterCount: 1, cutoffDistance: 4 },
      ]);
    });

    it('omits node heights above the maximum cutoff boundary', () => {
      const root = makeNode('root', 0, [
        makeNode('clade-ab', 2, [makeLeaf('A', 1), makeLeaf('B', 1)]),
        makeLeaf('C', 3),
      ]);

      expect(treeService.getTreeCutoffPoints(root, 2)).toEqual([
        { clusterCount: 2, cutoffDistance: 0 },
        { clusterCount: 1, cutoffDistance: 1 },
        { clusterCount: 1, cutoffDistance: 2 },
      ]);
    });

    it('omits negative node heights', () => {
      const root = makeNode('root', 0, [makeNode('clade-a', 1, [makeLeaf('A', -1)])]);

      expect(treeService.getTreeCutoffPoints(root, 1)).toEqual([
        { clusterCount: 1, cutoffDistance: 0 },
        { clusterCount: 1, cutoffDistance: 1 },
      ]);
    });

    it('includes a previously selected distance even when it is not a node height', () => {
      const root = makeNode('root', 0, [
        makeNode('clade-ab', 2, [makeLeaf('A', 1), makeLeaf('B', 1)]),
        makeLeaf('C', 3),
      ]);

      expect(treeService.getTreeCutoffPoints(root, 3, 1.5)).toEqual([
        { clusterCount: 2, cutoffDistance: 0 },
        { clusterCount: 1, cutoffDistance: 1 },
        { clusterCount: 1, cutoffDistance: 1.5 },
        { clusterCount: 1, cutoffDistance: 3 },
      ]);
    });

    it('treats a child without a branch length as zero distance', () => {
      const root: TreeNode = {
        children: [
          { children: [{ branchLength: new Decimal(1), name: 'A' }], name: 'clade-a' },
          makeNode('clade-bc', 2, [makeLeaf('B', 1), makeLeaf('C', 1)]),
        ],
        name: 'root',
      };

      expect(treeService.getTreeCutoffPoints(root, 1)).toEqual([
        { clusterCount: 2, cutoffDistance: 0 },
        { clusterCount: 1, cutoffDistance: 1 },
      ]);
    });

    it('returns no cutoff points when the root has only singleton leaves', () => {
      const root = makeNode('root', 0, [makeLeaf('A'), makeLeaf('B')]);

      expect(treeService.getTreeCutoffPoints(root, 1)).toEqual([]);
    });

    it('preserves fractional branch heights without floating-point drift', () => {
      const root = makeNode('root', 0, [
        makeNode('clade-ab', 0.1, [makeLeaf('A', 0.15), makeLeaf('B', 0.15)]),
        makeNode('clade-cd', 0.2, [makeLeaf('C', 0.1), makeLeaf('D', 0.1)]),
      ]);

      expect(treeService.getTreeCutoffPoints(root, 0.3)).toEqual([
        { clusterCount: 4, cutoffDistance: 0 },
        { clusterCount: 3, cutoffDistance: 0.1 },
        { clusterCount: 2, cutoffDistance: 0.15 },
        { clusterCount: 1, cutoffDistance: 0.3 },
      ]);
      expect(treeService.getTreeCutoffClusters(root, 0.15)).toEqual([['A', 'B'], ['C', 'D']]);
    });

    it('counts internal root branches while excluding its direct singleton leaves', () => {
      const root = makeNode('root', 0, [
        makeNode('clade-ab', 2, [makeLeaf('A', 1), makeLeaf('B', 1)]),
        makeNode('clade-cd', 2, [makeLeaf('C', 1), makeLeaf('D', 1)]),
        makeLeaf('singleton', 3),
      ]);

      expect(treeService.getTreeCutoffPoints(root, 4)).toEqual([
        { clusterCount: 4, cutoffDistance: 0 },
        { clusterCount: 2, cutoffDistance: 1 },
        { clusterCount: 1, cutoffDistance: 3 },
        { clusterCount: 1, cutoffDistance: 4 },
      ]);
    });

    it('counts a root leaf that is not a direct descendant singleton', () => {
      expect(treeService.getTreeCutoffPoints(makeLeaf('root'), 1)).toEqual([
        { clusterCount: 1, cutoffDistance: 0 },
        { clusterCount: 1, cutoffDistance: 1 },
      ]);
    });

    it('excludes zero-branch root singleton leaves from cutoff point counts', () => {
      expect(treeService.getTreeCutoffPoints(createTreeWithZeroLengthRootSingletons(), 20, 19)).toEqual([
        { clusterCount: 2, cutoffDistance: 0 },
        { clusterCount: 1, cutoffDistance: 1 },
        { clusterCount: 1, cutoffDistance: 19 },
        { clusterCount: 1, cutoffDistance: 20 },
      ]);
    });

    it('rejects an unnamed non-singleton leaf when building cutoff points', () => {
      const root: TreeNode = {
        children: [{ branchLength: new Decimal(1), children: [{ branchLength: new Decimal(1) }], name: 'clade' }],
        name: 'root',
      };

      expect(() => treeService.getTreeCutoffPoints(root, 1)).toThrowError('Tree leaf nodes must have a name.');
    });

    it.each([
      { distance: -1, reason: 'negative' },
      { distance: Number.POSITIVE_INFINITY, reason: 'infinite' },
      { distance: Number.NaN, reason: 'not a number' },
    ])('rejects a $reason maximum distance', ({ distance }) => {
      expect(() => treeService.getTreeCutoffPoints(makeLeaf('A'), distance)).toThrowError('Maximum cutoff distance must be a finite non-negative number.');
    });

    it.each([
      { maxDistance: 4, selectedDistance: -1 },
      { maxDistance: 4, selectedDistance: Number.POSITIVE_INFINITY },
      { maxDistance: 4, selectedDistance: Number.NaN },
      { maxDistance: 2, selectedDistance: 3 },
    ])('rejects selected distance $selectedDistance outside maximum $maxDistance', ({ maxDistance, selectedDistance }) => {
      expect(() => treeService.getTreeCutoffPoints(makeLeaf('A'), maxDistance, selectedDistance)).toThrowError('Selected cutoff distance must be finite, non-negative, and no greater than the maximum distance.');
    });
  });

  describe('getTreeNodeHeight', () => {
    it.each([
      { height: 0, node: makeLeaf('leaf', 5) },
      { height: 2, node: makeNode('clade', 4, [makeLeaf('A', 1), makeLeaf('B', 2)]) },
    ])('returns the height above descendant leaves as $height', ({ height, node }) => {
      expect(treeService.getTreeNodeHeight(node)).toBe(height);
    });

    it('treats a leaf with an empty children array and no leaf metadata as height zero', () => {
      const leaf: TreeNode = {
        branchLength: new Decimal(5),
        children: [],
        name: 'leaf',
      };

      expect(treeService.getTreeNodeHeight(leaf)).toBe(0);
    });

    it('uses the maximum branch length for collapsed internal nodes', () => {
      const collapsedNode: TreeNode = {
        branchLength: new Decimal(1),
        maxBranchLength: new Decimal(2),
        name: 'clade-ab',
        subTreeLeaveNames: ['A', 'B'],
      };

      expect(treeService.getTreeNodeHeight(collapsedNode)).toBe(1);
    });

    it('uses a zero branch length when collapsed node metadata omits it', () => {
      const collapsedNode: TreeNode = {
        maxBranchLength: new Decimal(2),
        name: 'clade-ab',
        subTreeLeaveNames: ['A', 'B'],
      };

      expect(treeService.getTreeNodeHeight(collapsedNode)).toBe(2);
    });

    it('rejects a collapsed internal node without maximum branch length', () => {
      const collapsedNode: TreeNode = {
        branchLength: new Decimal(1),
        name: 'clade-ab',
        subTreeLeaveNames: ['A', 'B'],
      };

      expect(() => treeService.getTreeNodeHeight(collapsedNode)).toThrowError('Collapsed tree nodes must have a maximum branch length.');
    });
  });

  describe('getTreeCutoffClusters', () => {
    const root = makeNode('root', 0, [
      makeNode('clade-ab', 2, [makeLeaf('A', 1), makeLeaf('B', 1)]),
      makeLeaf('C', 3),
    ]);

    it.each([
      { clusters: [['A'], ['B']], cutoffDistance: 0 },
      { clusters: [['A', 'B']], cutoffDistance: 1 },
      { clusters: [['A', 'B']], cutoffDistance: 1.01 },
      { clusters: [['A', 'B']], cutoffDistance: 3 },
      { clusters: [['A', 'B']], cutoffDistance: 3.01 },
    ])('groups nodes at or below cutoff height when distance is $cutoffDistance', ({ clusters, cutoffDistance }) => {
      expect(treeService.getTreeCutoffClusters(root, cutoffDistance)).toEqual(clusters);
    });

    it('returns no clusters for a tree containing only root singleton leaves', () => {
      const singletonRoot = makeNode('root', 0, [makeLeaf('A'), makeLeaf('B')]);

      expect(treeService.getTreeCutoffClusters(singletonRoot, 10)).toEqual([]);
    });

    it('excludes leaves exposed by zero-branch nodes from cutoff clusters', () => {
      expect(treeService.getTreeCutoffClusters(createTreeWithZeroLengthRootSingletons(), 19)).toEqual([
        ['cluster-c', 'cluster-d'],
      ]);
    });

    it.each([
      { distance: -1, reason: 'negative' },
      { distance: Number.POSITIVE_INFINITY, reason: 'infinite' },
      { distance: Number.NaN, reason: 'not a number' },
    ])('rejects a $reason cutoff distance', ({ distance }) => {
      expect(() => treeService.getTreeCutoffClusters(root, distance)).toThrowError('Cutoff distance must be a finite non-negative number.');
    });

    it('rejects a leaf without a name', () => {
      const unnamedRoot: TreeNode = {
        branchLength: new Decimal(0),
        children: [{ branchLength: new Decimal(1) }],
      };

      expect(() => treeService.getTreeCutoffClusters(unnamedRoot, 0)).toThrowError('Tree leaf nodes must have a name.');
    });

    it('rejects an unnamed non-singleton leaf when building cutoff clusters', () => {
      const unnamedNestedRoot: TreeNode = {
        children: [{ branchLength: new Decimal(1), children: [{ branchLength: new Decimal(1) }], name: 'clade' }],
        name: 'root',
      };

      expect(() => treeService.getTreeCutoffClusters(unnamedNestedRoot, 0)).toThrowError('Tree leaf nodes must have a name.');
    });
  });

  describe('getTreeCutoffSingletonCaseIds', () => {
    it('returns only leaf IDs that are direct children of the root', () => {
      const singletonRoot = makeNode('root', 0, [
        makeNode('clade-ab', 1, [makeLeaf('A'), makeLeaf('B')]),
        makeLeaf('singleton'),
      ]);

      expect(treeService.getTreeCutoffSingletonCaseIds(singletonRoot)).toEqual(['singleton']);
    });

    it('returns leaves exposed by zero-branch nodes as root singleton IDs', () => {
      expect(treeService.getTreeCutoffSingletonCaseIds(createTreeWithZeroLengthRootSingletons())).toEqual([
        'singleton-a',
        'singleton-b',
        'root-singleton',
      ]);
    });

    it('returns an empty list when the root has no direct singleton leaves', () => {
      const clusteredRoot = makeNode('root', 0, [makeNode('clade-ab', 1, [makeLeaf('A'), makeLeaf('B')])]);

      expect(treeService.getTreeCutoffSingletonCaseIds(clusteredRoot)).toEqual([]);
    });

    it('returns an empty list when the root has no children', () => {
      expect(treeService.getTreeCutoffSingletonCaseIds(makeLeaf('root'))).toEqual([]);
    });

    it('rejects a root singleton leaf without a name', () => {
      const unnamedRoot: TreeNode = {
        children: [{ branchLength: new Decimal(1) }],
      };

      expect(() => treeService.getTreeCutoffSingletonCaseIds(unnamedRoot)).toThrowError('Tree leaf nodes must have a name.');
    });
  });

  describe('findNewTreeRoot', () => {
    it("selector 'node': returns a new object — not the original node reference", () => {
      const target = { ...makeLeaf('target', 3), maxBranchLength: new Decimal(10) };
      const root = makeNode('root', 0, [target]);
      const result = treeService.findNewTreeRoot(root, 'target', 'node');
      expect(result).not.toBe(target);
    });

    it("selector 'node': sets branchLength to 0 on the matched node", () => {
      const target = { ...makeLeaf('target', 3), maxBranchLength: new Decimal(10) };
      const root = makeNode('root', 0, [target]);
      const result = treeService.findNewTreeRoot(root, 'target', 'node');
      expect(getRequiredDecimal(result.branchLength).toNumber()).toBe(0);
    });

    it("selector 'node': adjusts maxBranchLength by subtracting the original branchLength", () => {
      // maxBranchLength=10, branchLength=3 -> result maxBranchLength = 7
      const target = { ...makeLeaf('target', 3), maxBranchLength: new Decimal(10) };
      const root = makeNode('root', 0, [target]);
      const result = treeService.findNewTreeRoot(root, 'target', 'node');
      expect(getRequiredDecimal(result.maxBranchLength).toNumber()).toBe(7);
    });

    it("selector 'node': preserves other properties of the matched node", () => {
      const target = { ...makeLeaf('target', 3), maxBranchLength: new Decimal(10) };
      const root = makeNode('root', 0, [target]);
      const result = treeService.findNewTreeRoot(root, 'target', 'node');
      expect(result.name).toBe('target');
      expect(result.subTreeLeaveNames).toEqual(['target']);
    });

    it("selector 'node': matches the root node itself when name equals nodeName", () => {
      const root: TreeNode = {
        branchLength: new Decimal(2),
        children: [makeLeaf('a')],
        maxBranchLength: new Decimal(8),
        name: 'root',
        size: 1,
        subTreeLeaveNames: ['a'],
        subTreeNames: ['a'],
      };
      const result = treeService.findNewTreeRoot(root, 'root', 'node');
      expect(result.name).toBe('root');
      expect(getRequiredDecimal(result.branchLength).toNumber()).toBe(0);
      expect(getRequiredDecimal(result.maxBranchLength).toNumber()).toBe(6); // 8 - 2
    });

    it("selector 'node': finds a direct child leaf", () => {
      const target = { ...makeLeaf('target', 4), maxBranchLength: new Decimal(12) };
      const root = makeNode('root', 0, [makeLeaf('other'), target]);
      const result = treeService.findNewTreeRoot(root, 'target', 'node');
      expect(result.name).toBe('target');
      expect(getRequiredDecimal(result.branchLength).toNumber()).toBe(0);
      expect(getRequiredDecimal(result.maxBranchLength).toNumber()).toBe(8); // 12 - 4
    });

    it("selector 'node': finds a deeply nested node", () => {
      const deepTarget = { ...makeLeaf('deepTarget', 5), maxBranchLength: new Decimal(15) };
      const inner = makeNode('inner', 2, [deepTarget, makeLeaf('sibling')]);
      const root = makeNode('root', 0, [makeLeaf('unrelated'), inner]);
      const result = treeService.findNewTreeRoot(root, 'deepTarget', 'node');
      expect(result.name).toBe('deepTarget');
      expect(getRequiredDecimal(result.branchLength).toNumber()).toBe(0);
      expect(getRequiredDecimal(result.maxBranchLength).toNumber()).toBe(10); // 15 - 5
    });

    it("selector 'parent': returns root when matched child is a direct child of root", () => {
      const root: TreeNode = {
        branchLength: new Decimal(0),
        children: [makeLeaf('a'), makeLeaf('b')],
        maxBranchLength: new Decimal(10),
        name: 'root',
        size: 2,
        subTreeLeaveNames: ['a', 'b'],
        subTreeNames: ['a', 'b'],
      };
      const result = treeService.findNewTreeRoot(root, 'a', 'parent');
      expect(result.name).toBe('root');
      expect(getRequiredDecimal(result.branchLength).toNumber()).toBe(0);
      expect(getRequiredDecimal(result.maxBranchLength).toNumber()).toBe(10); // 10 - 0
    });

    it("selector 'parent': returns the immediate parent of a second-level node", () => {
      const parent: TreeNode = {
        branchLength: new Decimal(3),
        children: [makeLeaf('target'), makeLeaf('sibling')],
        maxBranchLength: new Decimal(9),
        name: 'parent',
        size: 2,
        subTreeLeaveNames: ['target', 'sibling'],
        subTreeNames: ['target', 'sibling'],
      };
      const root = makeNode('root', 0, [makeLeaf('unrelated'), parent]);
      const result = treeService.findNewTreeRoot(root, 'target', 'parent');
      expect(result.name).toBe('parent');
      expect(getRequiredDecimal(result.branchLength).toNumber()).toBe(0);
      expect(getRequiredDecimal(result.maxBranchLength).toNumber()).toBe(6); // 9 - 3
    });

    it("selector 'parent': preserves the children and other properties of the matched parent", () => {
      const parent: TreeNode = {
        branchLength: new Decimal(1),
        children: [makeLeaf('target'), makeLeaf('sibling')],
        maxBranchLength: new Decimal(5),
        name: 'parent',
        size: 2,
        subTreeLeaveNames: ['target', 'sibling'],
        subTreeNames: ['target', 'sibling'],
      };
      const root = makeNode('root', 0, [parent]);
      const result = treeService.findNewTreeRoot(root, 'target', 'parent');
      expect(result.children).toBe(parent.children);
      expect(result.subTreeLeaveNames).toEqual(['target', 'sibling']);
    });

    it("selector 'parent': keeps the synthetic root when the matching parent is the fake ancestor", () => {
      const root = makeNode('Root', 0, [makeLeaf('A', 0), makeLeaf('B', 0)]);
      const sanitizedRoot = treeService.sanitizeTree(root, FALLBACK_DISTANCE);

      const rerootedRoot = treeService.findNewTreeRoot(sanitizedRoot, 'Root', 'parent');

      expect(rerootedRoot).not.toBe(sanitizedRoot);
      expect(rerootedRoot).toHaveProperty('isFakeAncestor', true);
      expect(rerootedRoot.branchLength?.toNumber()).toBe(FALLBACK_DISTANCE);
    });

    it('preserves the synthetic stem when rerooting a zero-distance tree', () => {
      const root = NewickUtil.parse('((A:0,B:0):0);');
      const sanitizedRoot = treeService.sanitizeTree(root, FALLBACK_DISTANCE);

      const rerootedRoot = treeService.findNewTreeRoot(sanitizedRoot, 'A', 'parent');

      expect(rerootedRoot).toHaveProperty('isFakeAncestor', true);
      expect(rerootedRoot.branchLength?.toNumber()).toBe(FALLBACK_DISTANCE);
      expect(rerootedRoot.maxBranchLength?.toNumber()).toBe(FALLBACK_DISTANCE);
      expect(rerootedRoot.children).toHaveLength(1);
      expect(rerootedRoot.children?.[0].branchLength?.toNumber()).toBe(0);
    });

    it("selector 'node': when branchLength equals maxBranchLength the adjusted maxBranchLength is 0", () => {
      // branchLength=5, maxBranchLength=5 -> maxBranchLength result = 0
      const target = { ...makeLeaf('target', 5), maxBranchLength: new Decimal(5) };
      const root = makeNode('root', 0, [target]);
      const result = treeService.findNewTreeRoot(root, 'target', 'node');
      expect(getRequiredDecimal(result.branchLength).toNumber()).toBe(0);
      expect(getRequiredDecimal(result.maxBranchLength).toNumber()).toBe(0);
    });

    it('throws a descriptive error when the requested node is absent', () => {
      const root = makeNode('root', 0, [makeLeaf('present')]);

      expect(() => treeService.findNewTreeRoot(root, 'missing', 'node')).toThrowError('Tree node "missing" was not found.');
    });
  });

  describe('getMinGeneticScaleUnit', () => {
    it('returns Infinity when passed a falsy value', () => {
      expect(treeService.getMinGeneticScaleUnit(null).toNumber()).toBe(Infinity);
    });

    it('returns the branchLength of a single leaf node', () => {
      expect(treeService.getMinGeneticScaleUnit(makeLeaf('a', 3)).toNumber()).toBe(3);
    });

    it('returns Infinity for a leaf whose branchLength is 0 (zero is treated as missing)', () => {
      expect(treeService.getMinGeneticScaleUnit(makeLeaf('a', 0)).toNumber()).toBe(Infinity);
    });

    it('returns Infinity for a leaf with no branchLength set', () => {
      const leaf: TreeNode = { name: 'a', size: 1, subTreeLeaveNames: ['a'], subTreeNames: [] };
      expect(treeService.getMinGeneticScaleUnit(leaf).toNumber()).toBe(Infinity);
    });

    it('returns the minimum among multiple leaf children', () => {
      // leaves: 3, 1, 7 -> min = 1
      const root = makeNode('root', 0, [makeLeaf('a', 3), makeLeaf('b', 1), makeLeaf('c', 7)]);
      expect(treeService.getMinGeneticScaleUnit(root).toNumber()).toBe(1);
    });

    it('ignores internal (non-leaf) node branch lengths when finding the minimum', () => {
      // inner branchLength=0.5 (very small) but it has children -> should be ignored
      // leaf b branchLength=2 is the true minimum
      const inner = makeNode('inner', 0.5, [makeLeaf('b', 2), makeLeaf('c', 5)]);
      const root = makeNode('root', 0, [makeLeaf('a', 3), inner]);
      expect(treeService.getMinGeneticScaleUnit(root).toNumber()).toBe(2);
    });

    it('skips zero-branch leaves and returns the minimum positive one', () => {
      // leaf a=0 (skipped), leaf b=4, leaf c=2 -> min = 2
      const root = makeNode('root', 0, [makeLeaf('a', 0), makeLeaf('b', 4), makeLeaf('c', 2)]);
      expect(treeService.getMinGeneticScaleUnit(root).toNumber()).toBe(2);
    });

    it('returns Infinity when all leaves have zero branchLength', () => {
      const root = makeNode('root', 0, [makeLeaf('a', 0), makeLeaf('b', 0)]);
      expect(treeService.getMinGeneticScaleUnit(root).toNumber()).toBe(Infinity);
    });

    it('uses the synthetic stem as a scale unit when every real leaf branch is zero', () => {
      const root = treeService.sanitizeTree(NewickUtil.parse('((A:0,B:0):0);'), FALLBACK_DISTANCE);

      expect(treeService.getMinGeneticScaleUnit(root).toNumber()).toBe(FALLBACK_DISTANCE);
    });

    it('returns Infinity for a synthetic ancestor without a stem branch length', () => {
      const root: TreeNode = { children: [makeLeaf('A', 0)], isFakeAncestor: true };

      expect(treeService.getMinGeneticScaleUnit(root).toNumber()).toBe(Infinity);
    });

    it('ignores negative leaf branch lengths when finding the minimum positive scale unit', () => {
      const root = makeNode('root', 0, [makeLeaf('a', -1), makeLeaf('b', 2), makeLeaf('c', 3)]);
      expect(treeService.getMinGeneticScaleUnit(root).toNumber()).toBe(2);
    });

    it('keeps the scale unit positive for a tree with tiny negative leaf branch lengths', () => {
      const tree = NewickUtil.parse('(((EPI_ISL_402126,EPI_ISL_402127),(EPI_ISL_402119,EPI_ISL_402120)):0.002092509375,((((((EPI_ISL_402123,EPI_ISL_402124),EPI_ISL_402125):0.0020971899999999988,((EPI_ISL_402130,EPI_ISL_402131):0.0012432290000000002,EPI_ISL_402132:0.002955551):0.0021345700000000006):0.0020992670833333343,(EPI_ISL_402128,EPI_ISL_402129):0.004207167916666666):0.00000802875000000063,EPI_ISL_402121:-0.000008030000000000406):0.0000050187500000003354,EPI_ISL_402122:-0.0000050187500000003354):0.002092509375);');
      const minGeneticScaleUnit = treeService.getMinGeneticScaleUnit(tree);

      expect(minGeneticScaleUnit.toNumber()).toBe(0.002955551);
      expect(treeService.getTickerMarkScale({
        geneticTreeWidth: getRequiredDecimal(tree.maxBranchLength),
        maxScaleWidthPx: 144,
        minGeneticScaleUnit,
        minScaleWidthPx: 48,
        scaleIncrements: [1, 2, 5, 10, 20, 50],
        treeWidthMinusPadding: 1200,
        zoomLevel: 1,
      })).toEqual({ geneticDistanceOfSingleLine: 0.005, minGeneticScaleUnit: new Decimal(0.002955551), numberOfLines: 5 });
    });

    it('traverses deeply nested leaves correctly', () => {
      // root -> inner -> deep leaf with branchLength=0.1 (smallest)
      // other leaves: 5, 3
      const deep = makeLeaf('deep', 0.1);
      const inner = makeNode('inner', 2, [deep, makeLeaf('sibling', 3)]);
      const root = makeNode('root', 0, [makeLeaf('a', 5), inner]);
      expect(treeService.getMinGeneticScaleUnit(root).toNumber()).toBe(0.1);
    });

    it('handles a tree where the root is itself a leaf (no children)', () => {
      const leaf = makeLeaf('solo', 7);
      expect(treeService.getMinGeneticScaleUnit(leaf).toNumber()).toBe(7);
    });

    it('returns the sole positive leaf value when only one leaf has a positive branchLength', () => {
      const root = makeNode('root', 0, [makeLeaf('a', 0), makeLeaf('b', 0), makeLeaf('c', 6)]);
      expect(treeService.getMinGeneticScaleUnit(root).toNumber()).toBe(6);
    });
  });

  describe('assembleTree', () => {
    const TABLE_ROW_HEIGHT = 30;
    const pixelToGeneticDistanceRatio = 100;
    const treeCanvasWidth = 800;

    it('returns an assembly with empty arrays for a single leaf (no ancestors)', () => {
      // leaf a: distance=0, bl=2 -> leafXPxEnd=210, leafYPx=15, leafXPxStart=10
      const tree = makeLeaf('a', 2);
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: tree, treeCanvasWidth });

      expect(asm.leafNodes).toHaveLength(1);
      expect(asm.leafNodes[0].nodeName).toBe('a');
      expect(asm.leafTreeLines).toHaveLength(1);
      expect(asm.leafTreeLines[0].nodeName).toBe('a');
      expect(asm.ancestorNodes).toHaveLength(0);
      expect(asm.horizontalAncestorTreeLines).toHaveLength(0);
      expect(asm.verticalAncestorTreeLines).toHaveLength(0);
      expect(asm.nodePathPropertiesMap.size).toBe(1);
      expect(asm.horizontalLinePathPropertiesMap.size).toBe(1);
      expect(asm.verticalLinePathPropertiesMap.size).toBe(0);
    });

    it('collapses a fully selected subtree into one row and skips its leaves', () => {
      const collapsedGroup = makeNode('group', 2, [makeLeaf('a', 1), makeLeaf('b', 1)]);
      const tree = makeNode('root', 0, [collapsedGroup, makeLeaf('c', 1)]);
      const asm = assembleTreeForTest({
        collapsedLeaveNodes: ['a', 'b'],
        itemHeight: TABLE_ROW_HEIGHT,
        pixelToGeneticDistanceRatio,
        rootNode: tree,
        treeCanvasWidth,
      });

      expect(asm.leafNodes.map(node => node.nodeName)).toEqual(['group', 'c']);
      expect(asm.leafTreeLines.map(line => line.nodeName)).toEqual(['group', 'c']);
      expect(asm.nodeLabels).toHaveLength(2);
      expect(asm.nodeLabels[0].label).toBe('2');
      expect(asm.nodeLabels[0].isHidden).toBeUndefined();
      expect(asm.nodeLabels[0].y).toBe(TABLE_ROW_HEIGHT / 2);
      expect(asm.nodeLabels[1].y).toBe(TABLE_ROW_HEIGHT + (TABLE_ROW_HEIGHT / 2));
      expect(asm.leafTreeLines[0].nodeNames).toEqual(['group', 'a', 'b']);
      expect([...asm.nodePathPropertiesMap.values()].find(path => path.treeNode === collapsedGroup)).toEqual({
        subTreeLeaveNames: ['a', 'b'],
        treeNode: collapsedGroup,
      });
    });

    it('keeps a subtree expanded when only some of its leaves are selected', () => {
      const tree = makeNode('root', 0, [
        makeNode('group', 2, [makeLeaf('a', 1), makeLeaf('b', 1)]),
        makeLeaf('c', 1),
      ]);
      const asm = assembleTreeForTest({
        collapsedLeaveNodes: ['a'],
        itemHeight: TABLE_ROW_HEIGHT,
        pixelToGeneticDistanceRatio,
        rootNode: tree,
        treeCanvasWidth,
      });

      expect(asm.leafNodes.map(node => node.nodeName)).toEqual(['a', 'b', 'c']);
      expect(asm.nodeLabels.every(nodeLabel => !nodeLabel.isHidden)).toBe(true);
    });

    it.each([
      { expectedRadius: 4, leafCount: 1 },
      { expectedRadius: 8, leafCount: 4 },
    ])('sizes a collapsed node for $leafCount represented leaves with the normal radius as a minimum', ({ expectedRadius, leafCount }) => {
      const leaves = Array.from({ length: leafCount }, (_, index) => makeLeaf(`leaf-${index}`));
      const leafDotRadius = 4;
      const collapsedGroup = makeNode('group', 1, leaves);
      if (leafCount === 1) {
        collapsedGroup.name = undefined;
        collapsedGroup.branchLength = undefined;
      }

      const asm = assembleTreeForTest({
        ancestorDotRadius: 4,
        collapsedLeaveNodes: leaves.map(getRequiredTreeNodeName),
        itemHeight: TABLE_ROW_HEIGHT,
        leafDotRadius,
        pixelToGeneticDistanceRatio,
        rootNode: collapsedGroup,
        treeCanvasWidth,
      });

      expect(asm.leafNodes).toHaveLength(1);
      expect(asm.leafNodes[0].nodeName).toBe(leafCount === 1 ? '' : 'group');
      expect(asm.leafNodes[0].nodeNames).toEqual([
        ...(leafCount === 1 ? [] : ['group']),
        ...leaves.map(getRequiredTreeNodeName),
      ]);
      expect(getRecordedArcRadius(asm.leafNodes[0].shape)).toBeCloseTo(expectedRadius);
      expect(asm.nodeLabels[0].x).toBeCloseTo(getRecordedArc(asm.leafNodes[0].shape).x + expectedRadius + leafDotRadius);
      expect(asm.leafTreeLines[0].shape).toBeDefined();
    });

    it('does not collapse a subtree without leaf-name metadata', () => {
      const tree: TreeNode = {
        branchLength: new Decimal(0),
        children: [makeLeaf('a'), makeLeaf('b')],
        name: 'root',
      };
      const asm = assembleTreeForTest({
        collapsedLeaveNodes: ['a', 'b'],
        itemHeight: TABLE_ROW_HEIGHT,
        pixelToGeneticDistanceRatio,
        rootNode: tree,
        treeCanvasWidth,
      });

      expect(asm.leafNodes.map(node => node.nodeName)).toEqual(['a', 'b']);
      expect(asm.nodeLabels.every(nodeLabel => !nodeLabel.isHidden)).toBe(true);
    });

    it.each([
      { expectedBranchWidths: [5 * pixelToGeneticDistanceRatio], expectedDistanceTexts: ['5'], isFakeDistance: false },
      { expectedBranchWidths: [], expectedDistanceTexts: [], isFakeDistance: true },
    ])('uses the branch-distance label rules for a collapsed node (fake distance: $isFakeDistance)', ({ expectedBranchWidths, expectedDistanceTexts, isFakeDistance }) => {
      const collapsedGroup = makeNode('group', 5, [makeLeaf('a', 1), makeLeaf('b', 1)]);
      collapsedGroup.isFakeDistance = isFakeDistance;
      const root = makeNode('root', 0, [collapsedGroup, makeLeaf('c', 1)]);
      root.maxBranchLength = new Decimal(10);

      const asm = assembleTreeForTest({
        collapsedLeaveNodes: ['a', 'b'],
        itemHeight: TABLE_ROW_HEIGHT,
        pixelToGeneticDistanceRatio,
        rootNode: root,
        treeCanvasWidth,
      });

      expect(asm.distanceTexts
        .filter(distanceText => distanceText.nodeNames.includes('group'))
        .map(distanceText => distanceText.text)).toEqual(expectedDistanceTexts);
      expect(asm.distanceTexts
        .filter(distanceText => distanceText.nodeNames.includes('group'))
        .map(distanceText => distanceText.branchWidth)).toEqual(expectedBranchWidths);
      expect(asm.leafTreeLines[0].isFakeDistance).toBe(isFakeDistance);
    });

    it('keeps all collapsed descendant names on fake-distance connectors', () => {
      const collapsedGroup = makeNode('group', 0, [makeLeaf('a', 0), makeLeaf('b', 0)]);
      const tree: TreeNode = {
        branchLength: new Decimal(0),
        children: [collapsedGroup, makeLeaf('c', 0)],
        isFakeAncestor: true,
        name: 'fake-root',
      };
      const asm = assembleTreeForTest({
        collapsedLeaveNodes: ['a', 'b'],
        itemHeight: TABLE_ROW_HEIGHT,
        pixelToGeneticDistanceRatio,
        rootNode: tree,
        treeCanvasWidth,
      });

      expect(asm.nodeLabels[0].nodeNames).toEqual(['a', 'b']);
      expect(asm.verticalAncestorTreeLines.map(line => line.nodeNames)).toEqual([['a', 'b'], ['c']]);
    });

    it('produces correct support line coordinates for a single leaf', () => {
      // leafXPxEnd = (0+2)*100+10 = 210, leafYPx = 15
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: makeLeaf('a', 2), treeCanvasWidth });
      expect(asm.supportLines).toEqual([{ fromX: 210, fromY: 15, nodeName: 'a', toX: treeCanvasWidth, toY: 15 }]);
    });

    it('produces a node label positioned past the leaf dot for each leaf', () => {
      // leafXPxEnd = 210, leafDotRadius default = 4 -> x = 210 + (4*2) = 218, y = 15
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: makeLeaf('a', 2), treeCanvasWidth });
      expect(asm.nodeLabels).toEqual([{ nodeName: 'a', x: 218, y: 15 }]);
    });

    it('produces one node label per leaf in a multi-leaf tree', () => {
      const tree = makeNode('root', 0, [makeLeaf('a', 2), makeLeaf('b', 3)]);
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: tree, treeCanvasWidth });
      expect(asm.nodeLabels).toHaveLength(2);
      expect(asm.nodeLabels.map(l => l.nodeName)).toEqual(['a', 'b']);
    });

    it('produces one entry per leaf in leafNodes, leafTreeLines, and supportLines for a two-leaf tree', () => {
      // root(bl=0) -> [a(bl=2), b(bl=3)]
      const tree = makeNode('root', 0, [makeLeaf('a', 2), makeLeaf('b', 3)]);
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: tree, treeCanvasWidth });

      expect(asm.leafNodes).toHaveLength(2);
      expect(asm.leafTreeLines).toHaveLength(2);
      expect(asm.supportLines).toHaveLength(2);
    });

    it('marks every branch line as fake when assembling a transformed zero-distance tree', () => {
      const root = treeService.sanitizeTree(NewickUtil.parse('((A,B),(C,D));'), 20);
      const asm = assembleTreeForTest({
        itemHeight: TABLE_ROW_HEIGHT,
        pixelToGeneticDistanceRatio,
        rootNode: root,
        treeCanvasWidth,
      });

      expect(asm.verticalAncestorTreeLines).toHaveLength(4);
      expect(asm.horizontalAncestorTreeLines).toHaveLength(4);
      expect(asm.leafTreeLines).toHaveLength(4);
      expect(asm.verticalAncestorTreeLines.every(line => line.isFakeDistance)).toBe(true);
      expect(asm.horizontalAncestorTreeLines.every(line => line.isFakeDistance)).toBe(true);
      expect(asm.leafTreeLines.every(line => line.isFakeDistance)).toBe(true);
      expect(asm.distanceTexts).toHaveLength(0);
    });

    it('connects zero-distance leaves to the root through vertical segments', () => {
      const root = treeService.sanitizeTree(NewickUtil.parse('(A:0,B:0);'), FALLBACK_DISTANCE);
      const asm = assembleTreeForTest({
        itemHeight: TABLE_ROW_HEIGHT,
        pixelToGeneticDistanceRatio,
        rootNode: root,
        treeCanvasWidth,
      });

      const verticalSegments = asm.verticalAncestorTreeLines.map(line => [
        getPathCommand(line.shape, 'moveTo').y,
        getPathCommand(line.shape, 'lineTo').y,
      ]);

      expect(verticalSegments).toEqual([[15, 30], [30, 45]]);
    });

    it('centers a zero-distance root branch between its outermost descendant leaves', () => {
      const root = treeService.sanitizeTree(NewickUtil.parse('(((A:0,B:0):0,C:0):0,D:0);'), FALLBACK_DISTANCE);
      const asm = assembleTreeForTest({
        itemHeight: TABLE_ROW_HEIGHT,
        pixelToGeneticDistanceRatio,
        rootNode: root,
        treeCanvasWidth,
      });

      const horizontalLineYs = asm.horizontalAncestorTreeLines.map(line => getPathCommand(line.shape, 'moveTo').y);
      const verticalSegments = asm.verticalAncestorTreeLines.map(line => ({
        fromY: getPathCommand(line.shape, 'moveTo').y,
        nodeNames: line.nodeNames,
        toY: getPathCommand(line.shape, 'lineTo').y,
      }));

      expect(horizontalLineYs).toEqual([30, 45, 60, 60]);
      expect(verticalSegments).toEqual([
        { fromY: 15, nodeNames: ['A'], toY: 45 },
        { fromY: 45, nodeNames: ['A', 'B'], toY: 60 },
        { fromY: 60, nodeNames: ['C', 'D'], toY: 75 },
        { fromY: 75, nodeNames: ['D'], toY: 105 },
      ]);
    });

    it('uses tree padding when a fake ancestor has no branch length', () => {
      const root: TreeNode = {
        children: [makeLeaf('A', 0), makeLeaf('B', 0)],
        isFakeAncestor: true,
        name: 'fake-root',
      };
      const asm = assembleTreeForTest({
        itemHeight: TABLE_ROW_HEIGHT,
        pixelToGeneticDistanceRatio,
        rootNode: root,
        treeCanvasWidth,
      });

      expect(asm.verticalAncestorTreeLines.map(line => getPathCommand(line.shape, 'moveTo').x)).toEqual([10, 10]);
    });

    it('DFS leaf ordering is reflected in support line Y positions', () => {
      // root(bl=0) -> [a(bl=2), b(bl=3)]
      // a at leafIndex=0: y=15; b at leafIndex=1: y=45
      const tree = makeNode('root', 0, [makeLeaf('a', 2), makeLeaf('b', 3)]);
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: tree, treeCanvasWidth });

      expect(asm.supportLines[0]).toEqual({ fromX: 210, fromY: 15, nodeName: 'a', toX: treeCanvasWidth, toY: 15 });
      expect(asm.supportLines[1]).toEqual({ fromX: 310, fromY: 45, nodeName: 'b', toX: treeCanvasWidth, toY: 45 });
    });

    it('uses external leaf sorting to set support line target positions', () => {
      const tree = makeNode('root', 0, [makeLeaf('a', 2), makeLeaf('b', 3)]);
      const asm = assembleTreeForTest({
        itemHeight: TABLE_ROW_HEIGHT,
        pixelToGeneticDistanceRatio,
        rootNode: tree,
        sortedLeafNames: ['b', 'a'],
        treeCanvasWidth,
      });

      expect(asm.supportLines[0]).toEqual({ fromX: 210, fromY: 15, nodeName: 'a', toX: treeCanvasWidth, toY: 45 });
      expect(asm.supportLines[1]).toEqual({ fromX: 310, fromY: 45, nodeName: 'b', toX: treeCanvasWidth, toY: 15 });
    });

    it('produces one horizontalAncestorTreeLine and two verticalAncestorTreeLines for a two-leaf tree', () => {
      const tree = makeNode('root', 0, [makeLeaf('a', 2), makeLeaf('b', 3)]);
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: tree, treeCanvasWidth });

      expect(asm.horizontalAncestorTreeLines).toHaveLength(1);
      expect(asm.verticalAncestorTreeLines).toHaveLength(2);
    });

    it("includes all descendant leaf names in the ancestor's horizontalAncestorTreeLine nodeNames", () => {
      // root horizontal line nodeNames = ['root', 'a', 'b']
      const tree = makeNode('root', 0, [makeLeaf('a', 2), makeLeaf('b', 3)]);
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: tree, treeCanvasWidth });

      expect(asm.horizontalAncestorTreeLines[0].nodeNames).toEqual(['root', 'a', 'b']);
    });

    it('adds an ancestor dot when all children have positive branch lengths', () => {
      // both a and b have bl > 0 -> ancestor dot
      const tree = makeNode('root', 0, [makeLeaf('a', 2), makeLeaf('b', 3)]);
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: tree, treeCanvasWidth });

      expect(asm.ancestorNodes).toHaveLength(1);
      expect(asm.ancestorNodes[0].nodeNames).toContain('root');
    });

    it('does NOT add an ancestor dot when a child has zero branch length', () => {
      // leaf 'a' has bl=0 -> root.children.every(bl > 0) is false -> no dot
      const tree = makeNode('root', 0, [makeLeaf('a', 0), makeLeaf('b', 2)]);
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: tree, treeCanvasWidth });

      expect(asm.ancestorNodes).toHaveLength(0);
    });

    it('correctly sizes all maps for a two-leaf tree', () => {
      // nodePathPropertiesMap: 2 leaf dots + 1 ancestor dot = 3
      // horizontalLinePathPropertiesMap: 2 leaf lines + 1 ancestor line = 3
      // verticalLinePathPropertiesMap: 2 vertical lines
      const tree = makeNode('root', 0, [makeLeaf('a', 2), makeLeaf('b', 3)]);
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: tree, treeCanvasWidth });

      expect(asm.nodePathPropertiesMap.size).toBe(3);
      expect(asm.horizontalLinePathPropertiesMap.size).toBe(3);
      expect(asm.verticalLinePathPropertiesMap.size).toBe(2);
    });

    it('stores correct subTreeLeaveNames for a leaf in nodePathPropertiesMap', () => {
      const leafA = makeLeaf('a', 2);
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: leafA, treeCanvasWidth });

      const values = [...asm.nodePathPropertiesMap.values()];
      expect(values[0].subTreeLeaveNames).toEqual(['a']);
      expect(values[0].treeNode).toBe(leafA);
    });

    it('stores correct subTreeLeaveNames for an ancestor in horizontalLinePathPropertiesMap', () => {
      // ancestor line subTreeLeaveNames = caseIds = ['a', 'b']
      const tree = makeNode('root', 0, [makeLeaf('a', 2), makeLeaf('b', 3)]);
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: tree, treeCanvasWidth });

      // The ancestor's horizontal line is the last entry (added after the two leaf lines)
      const mapValues = [...asm.horizontalLinePathPropertiesMap.values()];
      const ancestorEntry = mapValues.find(v => v.subTreeLeaveNames.length === 2);
      expect(ancestorEntry?.subTreeLeaveNames).toEqual(['a', 'b']);
    });

    it('correctly assembles a three-leaf tree with two levels', () => {
      // root(bl=0) -> [left(bl=1) -> [a(bl=1), b(bl=1)], c(bl=2)]
      // leaf a: distance=1, y=15; leaf b: distance=1, y=45; leaf c: distance=0, y=75
      const tree = makeNode('root', 0, [
        makeNode('left', 1, [makeLeaf('a', 1), makeLeaf('b', 1)]),
        makeLeaf('c', 2),
      ]);
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: tree, treeCanvasWidth });

      expect(asm.leafNodes).toHaveLength(3);
      expect(asm.leafNodes.map(n => n.nodeName)).toEqual(['a', 'b', 'c']);
      expect(asm.horizontalAncestorTreeLines).toHaveLength(2);
      expect(asm.ancestorNodes).toHaveLength(2); // both 'left' and 'root' have positive-branch children
      // 2 vertical lines for 'left' + 2 for 'root'
      expect(asm.verticalAncestorTreeLines).toHaveLength(4);
    });

    it('produces correct support lines for a three-leaf tree in DFS order', () => {
      // root(bl=0) -> [left(bl=1) -> [a(bl=1), b(bl=1)], c(bl=2)]
      // a: leafXPxEnd=(1+1)*100+10=210, y=15
      // b: leafXPxEnd=210, y=45
      // c: leafXPxEnd=(0+2)*100+10=210, y=75
      const tree = makeNode('root', 0, [
        makeNode('left', 1, [makeLeaf('a', 1), makeLeaf('b', 1)]),
        makeLeaf('c', 2),
      ]);
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: tree, treeCanvasWidth });

      expect(asm.supportLines[0]).toEqual({ fromX: 210, fromY: 15, nodeName: 'a', toX: treeCanvasWidth, toY: 15 });
      expect(asm.supportLines[1]).toEqual({ fromX: 210, fromY: 45, nodeName: 'b', toX: treeCanvasWidth, toY: 45 });
      expect(asm.supportLines[2]).toEqual({ fromX: 210, fromY: 75, nodeName: 'c', toX: treeCanvasWidth, toY: 75 });
    });

    it('ancestor horizontal line in a three-leaf tree includes all descendant leaf names', () => {
      // root horizontal line nodeNames = ['root', 'a', 'b', 'c']
      const tree = makeNode('root', 0, [
        makeNode('left', 1, [makeLeaf('a', 1), makeLeaf('b', 1)]),
        makeLeaf('c', 2),
      ]);
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: tree, treeCanvasWidth });

      const rootLine = asm.horizontalAncestorTreeLines.find(l => l.nodeNames[0] === 'root');
      expect(rootLine?.nodeNames).toEqual(['root', 'a', 'b', 'c']);
    });

    it('produces distance label texts when rootNode.maxBranchLength is set and branches are significant', () => {
      // root.maxBranchLength=10; a.bl=5 -> 5/10*100=50% >= 5% -> label; b.bl=10 -> 100% -> label
      // labelPrecision = max(1, 4 - len('10')) = max(1, 2) = 2
      // round(5, 2)='5', round(10, 2)='10'
      const rootNode: TreeNode = {
        ...makeNode('root', 0, [makeLeaf('a', 5), makeLeaf('b', 10)]),
        maxBranchLength: new Decimal(10),
      };
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode, treeCanvasWidth });

      expect(asm.distanceTexts).toHaveLength(2);
      expect(asm.distanceTexts[0].nodeNames).toEqual(['a']);
      expect(asm.distanceTexts[0].text).toBe('5');
      expect(asm.distanceTexts[0].branchWidth).toBe(5 * pixelToGeneticDistanceRatio);
      expect(asm.distanceTexts[1].nodeNames).toEqual(['b']);
      expect(asm.distanceTexts[1].text).toBe('10');
      expect(asm.distanceTexts[1].branchWidth).toBe(10 * pixelToGeneticDistanceRatio);
    });

    it('suppresses distance labels for branches below MINIMUM_DISTANCE_PERCENTAGE_TO_SHOW_LABEL', () => {
      // root.maxBranchLength=100; a.bl=4 -> 4% < 5% -> no label; b.bl=10 -> 10% -> label
      const rootNode: TreeNode = {
        ...makeNode('root', 0, [makeLeaf('a', 4), makeLeaf('b', 10)]),
        maxBranchLength: new Decimal(100),
      };
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode, treeCanvasWidth });

      expect(asm.distanceTexts).toHaveLength(1);
      expect(asm.distanceTexts[0].nodeNames).toEqual(['b']);
    });

    it('produces no distance texts when rootNode has no maxBranchLength', () => {
      // makeNode does not set maxBranchLength -> all labels suppressed
      const tree = makeNode('root', 0, [makeLeaf('a', 5), makeLeaf('b', 10)]);
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: tree, treeCanvasWidth });

      expect(asm.distanceTexts).toHaveLength(0);
    });

    it('omits a distance label when a positive branch rounds to zero', () => {
      const rootNode: TreeNode = {
        ...makeNode('root', 0, [makeLeaf('a', 0.001)]),
        maxBranchLength: new Decimal(10),
      };
      const assembly = assembleTreeForTest({
        itemHeight: TABLE_ROW_HEIGHT,
        minimumDistancePercentageToShowLabel: 0,
        pixelToGeneticDistanceRatio,
        rootNode,
        treeCanvasWidth,
      });

      expect(assembly.distanceTexts).toHaveLength(0);
    });

    it('returns an empty assembly for a null rootNode without throwing', () => {
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: null, treeCanvasWidth });
      expect(asm.leafNodes).toHaveLength(0);
      expect(asm.ancestorNodes).toHaveLength(0);
    });

    it('handles a leaf node with undefined branchLength gracefully (uses ?? 0 fallback)', () => {
      // leaf without branchLength -> branchLength?.toNumber() ?? 0 === 0
      const leafNoBL = { name: 'x', size: 1, subTreeLeaveNames: ['x'], subTreeNames: [] } as TreeNode;
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: leafNoBL, treeCanvasWidth });
      expect(asm.leafNodes).toHaveLength(1);
      // leafXPxEnd = (0 + 0)*100 + TREE_PADDING = 10
      expect(asm.supportLines[0]).toEqual({ fromX: 10, fromY: 15, nodeName: 'x', toX: treeCanvasWidth, toY: 15 });
    });

    it('handles a child with undefined branchLength via ?? 0 fallback in the every() check', () => {
      // childNoBL has branchLength: undefined -> every(bl > 0) uses ?? 0 -> 0 > 0 = false -> no dot
      const childNoBL = { name: 'a', size: 1, subTreeLeaveNames: ['a'], subTreeNames: [] } as TreeNode;
      const root = makeNode('root', 0, [childNoBL, makeLeaf('b', 0)]);
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: root, treeCanvasWidth });
      expect(asm.leafNodes).toHaveLength(2);
      expect(asm.ancestorNodes).toHaveLength(0);
    });

    it('handles an ancestor node with undefined branchLength via ?? 0 fallback in traverseTree and assembleAncestorNode', () => {
      // ancestorNoBL has branchLength: undefined
      // L316: traverseTree(child, distance + (ancestorNoBL.branchLength?.toNumber() ?? 0)) fires ?? 0
      // L408: ancestorXPxDistance = (node.branchLength?.toNumber() ?? 0) * ratio fires ?? 0
      const ancestorNoBL = {
        children: [makeLeaf('a', 1), makeLeaf('b', 1)],
        name: 'anc',
        size: 2,
        subTreeLeaveNames: ['a', 'b'],
        subTreeNames: ['a', 'b'],
      } as unknown as TreeNode;
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: ancestorNoBL, treeCanvasWidth });
      expect(asm.leafNodes).toHaveLength(2);
      expect(asm.ancestorNodes).toHaveLength(1); // both children have positive BL
    });

    it('invokes sort comparators when multiple children fall on the same side of the ancestor midpoint', () => {
      // 4 leaves at y=[15,45,75,105]; ancestorYPx=(15+105)/2=60
      // top group: a(15<60), b(45<60) -> 2 elements -> sort(a,b) => comparator invoked
      // bottom group: c(75>60), d(105>60) -> 2 elements -> sort(c,d) => comparator invoked
      const tree = makeNode('root', 0, [
        makeLeaf('a', 1),
        makeLeaf('b', 1),
        makeLeaf('c', 1),
        makeLeaf('d', 1),
      ]);
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: tree, treeCanvasWidth });
      // 4 vertical chunk paths: 2 for top group (each chunk ending at ancestorYPx) + 2 for bottom group
      expect(asm.verticalAncestorTreeLines.length).toBeGreaterThanOrEqual(4);
    });

    it('adds distance text for an ancestor node with a significant branch length', () => {
      // inner.bl=5 is 50% of maxBranchLength=10, which is >= MINIMUM_DISTANCE_PERCENTAGE_TO_SHOW_LABEL=5%
      const inner = makeNode('inner', 5, [makeLeaf('a', 5), makeLeaf('b', 5)]);
      const rootNode: TreeNode = {
        ...makeNode('root', 0, [inner]),
        maxBranchLength: new Decimal(10),
      };
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode, treeCanvasWidth });
      const ancestorText = asm.distanceTexts.find(t => t.nodeNames.includes('inner'));
      expect(ancestorText).toBeDefined();
      expect(ancestorText?.branchWidth).toBe(5 * pixelToGeneticDistanceRatio);
    });

    it('keeps the first sorted index when a leaf name appears more than once in sortedLeafNames', () => {
      const tree = makeNode('root', 0, [makeLeaf('a', 1), makeLeaf('b', 1)]);
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: tree, sortedLeafNames: ['a', 'b', 'a'], treeCanvasWidth });
      // 'a' keeps its first index (0), so its support line sits at 0 * itemHeight + itemHeight / 2
      expect(asm.supportLines.find(line => line.nodeName === 'a')?.toY).toBe(TABLE_ROW_HEIGHT / 2);
    });

    it('places the support line above the tree when a leaf name is missing from sortedLeafNames', () => {
      const tree = makeNode('root', 0, [makeLeaf('a', 1), makeLeaf('b', 1)]);
      const asm = assembleTreeForTest({ itemHeight: TABLE_ROW_HEIGHT, pixelToGeneticDistanceRatio, rootNode: tree, sortedLeafNames: ['a'], treeCanvasWidth });
      // missing 'b' falls back to sorting index -1, giving -1 * itemHeight + itemHeight / 2
      expect(asm.supportLines.find(line => line.nodeName === 'b')?.toY).toBe(-TABLE_ROW_HEIGHT / 2);
    });
  });

  describe('getNewScrollPositionForZoomLevel', () => {
    // Uses global devicePixelRatio which is 1 in jsdom env

    it('returns 0 when both scrollPosition and eventOffset are 0', () => {
      expect(treeService.getNewScrollPositionForZoomLevel({
        currentZoomLevel: 1,
        dimensionSize: 1000,
        eventOffset: 0,
        newZoomLevel: 2,
        scrollPosition: 0,
      })).toBe(0);
    });

    it('returns a negative adjustment when zooming in with cursor to the right of origin', () => {
      // devicePixelRatio=1; fullSizePos=(100+0)*1=100; curr=100/1=100; new=100/2=50; result=0-(100-50)=-50
      expect(treeService.getNewScrollPositionForZoomLevel({
        currentZoomLevel: 1,
        dimensionSize: 1000,
        eventOffset: 100,
        newZoomLevel: 2,
        scrollPosition: 0,
      })).toBe(-50);
    });

    it('returns 0 when scrollPosition offsets the eventOffset exactly after zoom', () => {
      // fullSizePos=(100+100)*1=200; curr=200/1=200; new=200/2=100; result=100-(200-100)=0
      expect(treeService.getNewScrollPositionForZoomLevel({
        currentZoomLevel: 1,
        dimensionSize: 1000,
        eventOffset: 100,
        newZoomLevel: 2,
        scrollPosition: 100,
      })).toBe(0);
    });

    it('halves the scroll when zooming from 1 to 2 with cursor at the left edge', () => {
      // fullSizePos=(0+200)*1=200; curr=200; new=100; result=200-(200-100)=100
      expect(treeService.getNewScrollPositionForZoomLevel({
        currentZoomLevel: 1,
        dimensionSize: 1000,
        eventOffset: 0,
        newZoomLevel: 2,
        scrollPosition: 200,
      })).toBe(100);
    });

    it('increases scroll when zooming out from 2 to 1', () => {
      // fullSizePos=(0+200)*2=400; curr=400/2=200; new=400/1=400; result=200-(200-400)=400
      expect(treeService.getNewScrollPositionForZoomLevel({
        currentZoomLevel: 2,
        dimensionSize: 1000,
        eventOffset: 0,
        newZoomLevel: 1,
        scrollPosition: 200,
      })).toBe(400);
    });
  });

  describe('getSanitizedScrollPosition', () => {
    const TREE_PADDING = 10;
    const HEADER_HEIGHT = 40;

    it('clamps positionY to 0 when linked at zoom=1 and treeHeight < treeCanvasHeight', () => {
      const result = treeService.getSanitizedScrollPosition({
        devicePixelRatio: 1,
        headerHeight: HEADER_HEIGHT,
        internalZoomLevel: 1,
        isLinked: true,
        positionX: 0,
        positionY: 999,
        treeCanvasHeight: 300,
        treeCanvasWidth: 400,
        treeHeight: 200,
        treePadding: TREE_PADDING,
      });
      expect(result.newPositionY).toBe(0);
    });

    it('clamps positionY to [0, treeHeight - treeCanvasHeight] when linked at zoom=1', () => {
      // treeHeight=600, treeCanvasHeight=300, devicePixelRatio=1 -> max=300
      const clamped = treeService.getSanitizedScrollPosition({
        devicePixelRatio: 1,
        headerHeight: HEADER_HEIGHT,
        internalZoomLevel: 1,
        isLinked: true,
        positionX: 0,
        positionY: 999,
        treeCanvasHeight: 300,
        treeCanvasWidth: 400,
        treeHeight: 600,
        treePadding: TREE_PADDING,
      });
      expect(clamped.newPositionY).toBe(300);

      const atMin = treeService.getSanitizedScrollPosition({
        devicePixelRatio: 1,
        headerHeight: HEADER_HEIGHT,
        internalZoomLevel: 1,
        isLinked: true,
        positionX: 0,
        positionY: -50,
        treeCanvasHeight: 300,
        treeCanvasWidth: 400,
        treeHeight: 600,
        treePadding: TREE_PADDING,
      });
      expect(atMin.newPositionY).toBe(0);
    });

    it('passes positionY through unchanged when within linked bounds', () => {
      const result = treeService.getSanitizedScrollPosition({
        devicePixelRatio: 1,
        headerHeight: HEADER_HEIGHT,
        internalZoomLevel: 1,
        isLinked: true,
        positionX: 0,
        positionY: 150,
        treeCanvasHeight: 300,
        treeCanvasWidth: 400,
        treeHeight: 600,
        treePadding: TREE_PADDING,
      });
      expect(result.newPositionY).toBe(150);
    });

    it('applies wider Y bounds when not linked (allows negative Y)', () => {
      // positionYMin = -300 + 10 + 40 = -250; positionYMax = 600 - 10 - 40 = 550
      const clampedMax = treeService.getSanitizedScrollPosition({
        devicePixelRatio: 1,
        headerHeight: HEADER_HEIGHT,
        internalZoomLevel: 1,
        isLinked: false,
        positionX: 0,
        positionY: 1000,
        treeCanvasHeight: 300,
        treeCanvasWidth: 400,
        treeHeight: 600,
        treePadding: TREE_PADDING,
      });
      expect(clampedMax.newPositionY).toBe(550);

      const clampedMin = treeService.getSanitizedScrollPosition({
        devicePixelRatio: 1,
        headerHeight: HEADER_HEIGHT,
        internalZoomLevel: 1,
        isLinked: false,
        positionX: 0,
        positionY: -1000,
        treeCanvasHeight: 300,
        treeCanvasWidth: 400,
        treeHeight: 600,
        treePadding: TREE_PADDING,
      });
      expect(clampedMin.newPositionY).toBe(-250);
    });

    it('clamps positionX to [positionXMin, positionXMax]', () => {
      // positionXMin = -400 + 2*10 = -380; positionXMax = 400 - 2*10 = 380
      const maxClamped = treeService.getSanitizedScrollPosition({
        devicePixelRatio: 1,
        headerHeight: HEADER_HEIGHT,
        internalZoomLevel: 1,
        isLinked: false,
        positionX: 999,
        positionY: 0,
        treeCanvasHeight: 300,
        treeCanvasWidth: 400,
        treeHeight: 600,
        treePadding: TREE_PADDING,
      });
      expect(maxClamped.newPositionX).toBe(380);

      const minClamped = treeService.getSanitizedScrollPosition({
        devicePixelRatio: 1,
        headerHeight: HEADER_HEIGHT,
        internalZoomLevel: 1,
        isLinked: false,
        positionX: -999,
        positionY: 0,
        treeCanvasHeight: 300,
        treeCanvasWidth: 400,
        treeHeight: 600,
        treePadding: TREE_PADDING,
      });
      expect(minClamped.newPositionX).toBe(-380);
    });

    it('passes positionX through unchanged when within bounds', () => {
      const result = treeService.getSanitizedScrollPosition({
        devicePixelRatio: 1,
        headerHeight: HEADER_HEIGHT,
        internalZoomLevel: 1,
        isLinked: false,
        positionX: 100,
        positionY: 0,
        treeCanvasHeight: 300,
        treeCanvasWidth: 400,
        treeHeight: 600,
        treePadding: TREE_PADDING,
      });
      expect(result.newPositionX).toBe(100);
    });

    it('uses divePixelRatioOffset=0 via the ?? fallback when devicePixelRatio exceeds all thresholds', () => {
      // With dpr=4 > 3 (max threshold), thresholds.find returns undefined -> ?? 0 fires
      // positionYMax = (600*4) - (300*4) - 0 = 1200; positionY=999 < 1200 -> no clamping
      const result = treeService.getSanitizedScrollPosition({
        devicePixelRatio: 4,
        headerHeight: HEADER_HEIGHT,
        internalZoomLevel: 1,
        isLinked: true,
        positionX: 0,
        positionY: 999,
        treeCanvasHeight: 300,
        treeCanvasWidth: 400,
        treeHeight: 600,
        treePadding: TREE_PADDING,
      });
      expect(result.newPositionY).toBe(999);
    });
  });

  describe('drawDivider', () => {
    const makeCtx = () => ({
      beginPath: vi.fn(),
      closePath: vi.fn(),
      fillRect: vi.fn(),
      fillStyle: '',
      fillText: vi.fn(),
      lineTo: vi.fn(),
      lineWidth: 0,
      moveTo: vi.fn(),
      scale: vi.fn(),
      setLineDash: vi.fn(),
      stroke: vi.fn(),
      strokeStyle: '',
      translate: vi.fn(),
    });

    it('draws a horizontal line at the specified y position', () => {
      const ctx = makeCtx();
      const canvas = {
        getContext: vi.fn().mockReturnValue(ctx),
        height: 400,
        width: 600,
      } as unknown as HTMLCanvasElement;

      treeService.drawDivider({ canvas, devicePixelRatio: 1, y: 20 });

      expect(ctx.moveTo).toHaveBeenCalledWith(0, 20);
      expect(ctx.lineTo).toHaveBeenCalledWith(600, 20);
      expect(ctx.stroke).toHaveBeenCalled();
    });

    it('calls stroke with lineWidth 1', () => {
      const ctx = makeCtx();
      const canvas = {
        getContext: vi.fn().mockReturnValue(ctx),
        height: 400,
        width: 600,
      } as unknown as HTMLCanvasElement;

      treeService.drawDivider({ canvas, devicePixelRatio: 1, y: 5 });

      expect(ctx.stroke).toHaveBeenCalledTimes(1);
      expect(ctx.beginPath).toHaveBeenCalledTimes(1);
    });

    it('throws when the canvas cannot provide a 2D context', () => {
      const canvas = {
        getContext: vi.fn().mockReturnValue(null),
        height: 400,
        width: 600,
      } as unknown as HTMLCanvasElement;

      expect(() => treeService.drawDivider({ canvas, devicePixelRatio: 1, y: 20 })).toThrowError('Failed to acquire 2D canvas context.');
    });
  });

  describe('drawGuides', () => {
    const TREE_PADDING_GUIDES = 10;
    const REGULAR_FILL_COLOR = '#dddddd';

    const makeGuidesCtx = () => ({
      beginPath: vi.fn(),
      closePath: vi.fn(),
      lineTo: vi.fn(),
      lineWidth: 1,
      moveTo: vi.fn(),
      scale: vi.fn(),
      setLineDash: vi.fn(),
      stroke: vi.fn(),
      strokeStyle: '',
      translate: vi.fn(),
    });

    it('calls setLineDash([3,1]) before drawing and resets to [0,0] after', () => {
      const ctx = makeGuidesCtx();
      const canvas = {
        getContext: vi.fn().mockReturnValue(ctx),
        height: 300,
        width: 800,
      } as unknown as HTMLCanvasElement;

      treeService.drawGuides({
        canvas,
        devicePixelRatio: 1,
        geneticTreeWidth: new Decimal(0),
        horizontalScrollPosition: 0,
        pixelToGeneticDistanceRatio: 100,
        regularFillColorSupportLine: REGULAR_FILL_COLOR,
        tickerMarkScale: { geneticDistanceOfSingleLine: 0, minGeneticScaleUnit: new Decimal(0), numberOfLines: 0 },
        treePadding: TREE_PADDING_GUIDES,
        zoomLevel: 1,
      });

      expect(ctx.setLineDash).toHaveBeenCalledWith([3, 1]);
      expect(ctx.setLineDash).toHaveBeenCalledWith([0, 0]);
    });

    it('strokes one vertical line per tick mark', () => {
      const ctx = makeGuidesCtx();
      const canvas = {
        getContext: vi.fn().mockReturnValue(ctx),
        height: 300,
        width: 800,
      } as unknown as HTMLCanvasElement;

      // tickerMarkScale={numberOfLines:3,...} -> 3 iterations -> 3 beginPath/moveTo/lineTo/stroke/closePath calls
      treeService.drawGuides({
        canvas,
        devicePixelRatio: 1,
        geneticTreeWidth: new Decimal(10),
        horizontalScrollPosition: 0,
        pixelToGeneticDistanceRatio: 100,
        regularFillColorSupportLine: REGULAR_FILL_COLOR,
        tickerMarkScale: { geneticDistanceOfSingleLine: 5, minGeneticScaleUnit: new Decimal(1), numberOfLines: 3 },
        treePadding: TREE_PADDING_GUIDES,
        zoomLevel: 1,
      });

      expect(ctx.beginPath).toHaveBeenCalledTimes(3);
      expect(ctx.stroke).toHaveBeenCalledTimes(3);
      expect(ctx.closePath).toHaveBeenCalledTimes(3);
    });

    it('positions the first guide line at TREE_PADDING pixels from the left', () => {
      const ctx = makeGuidesCtx();
      const canvas = {
        getContext: vi.fn().mockReturnValue(ctx),
        height: 300,
        width: 800,
      } as unknown as HTMLCanvasElement;

      // tickerMarkScale={numberOfLines:3,geneticDistanceOfSingleLine:5,minGeneticScaleUnit:1}, genetic=10, ratio=100, zoom=1, scroll=0
      // offset = totalTicker - geneticPx = (500*2) - 1000 = 0
      // i=0: x = 0*500 + (10/1) - 0 - 0 = 10
      treeService.drawGuides({
        canvas,
        devicePixelRatio: 1,
        geneticTreeWidth: new Decimal(10),
        horizontalScrollPosition: 0,
        pixelToGeneticDistanceRatio: 100,
        regularFillColorSupportLine: REGULAR_FILL_COLOR,
        tickerMarkScale: { geneticDistanceOfSingleLine: 5, minGeneticScaleUnit: new Decimal(1), numberOfLines: 3 },
        treePadding: TREE_PADDING_GUIDES,
        zoomLevel: 1,
      });

      expect(ctx.moveTo).toHaveBeenNthCalledWith(1, 10, 0);
      expect(ctx.lineTo).toHaveBeenNthCalledWith(1, 10, 300);
    });

    it('uses explicit startY and endY boundaries when provided', () => {
      const ctx = makeGuidesCtx();
      const canvas = {
        getContext: vi.fn().mockReturnValue(ctx),
        height: 300,
        width: 800,
      } as unknown as HTMLCanvasElement;

      treeService.drawGuides({
        canvas,
        devicePixelRatio: 1,
        endY: 140,
        geneticTreeWidth: new Decimal(10),
        horizontalScrollPosition: 0,
        pixelToGeneticDistanceRatio: 100,
        regularFillColorSupportLine: REGULAR_FILL_COLOR,
        startY: 40,
        tickerMarkScale: { geneticDistanceOfSingleLine: 5, minGeneticScaleUnit: new Decimal(1), numberOfLines: 3 },
        treePadding: TREE_PADDING_GUIDES,
        zoomLevel: 1,
      });

      expect(ctx.moveTo).toHaveBeenNthCalledWith(1, 10, 40);
      expect(ctx.lineTo).toHaveBeenNthCalledWith(1, 10, 140);
    });

    it('draws emphasized anchors at inclusive scale boundaries and ignores out-of-range values', () => {
      const ctx = makeGuidesCtx();
      const strokeStyles: string[] = [];
      const strokeWidths: number[] = [];
      ctx.stroke.mockImplementation(() => {
        strokeStyles.push(ctx.strokeStyle);
        strokeWidths.push(ctx.lineWidth);
      });
      const canvas = {
        getContext: vi.fn().mockReturnValue(ctx),
        height: 300,
        width: 800,
      } as unknown as HTMLCanvasElement;

      treeService.drawGuides({
        anchorGuideColor: '#222222',
        anchorGuides: [0, 4, 10, -1, 11, Number.NaN, Number.POSITIVE_INFINITY],
        canvas,
        devicePixelRatio: 1,
        geneticTreeWidth: new Decimal(10),
        horizontalScrollPosition: 0,
        pixelToGeneticDistanceRatio: 100,
        regularFillColorSupportLine: REGULAR_FILL_COLOR,
        tickerMarkScale: { geneticDistanceOfSingleLine: 0, minGeneticScaleUnit: new Decimal(0), numberOfLines: 0 },
        treePadding: TREE_PADDING_GUIDES,
        zoomLevel: 1,
      });

      expect(ctx.moveTo).toHaveBeenCalledTimes(3);
      expect(ctx.moveTo).toHaveBeenNthCalledWith(1, 1010, 0);
      expect(ctx.moveTo).toHaveBeenNthCalledWith(2, 610, 0);
      expect(ctx.moveTo).toHaveBeenNthCalledWith(3, 10, 0);
      expect(strokeStyles).toEqual(['#222222', '#222222', '#222222']);
      expect(strokeWidths).toEqual([2, 2, 2]);
    });
  });

  describe('drawScale', () => {
    const TREE_PADDING_SCALE = 10;
    const HEADER_HEIGHT_SCALE = 40;

    const makeScaleCtx = () => ({
      beginPath: vi.fn(),
      closePath: vi.fn(),
      fillStyle: '',
      fillText: vi.fn(),
      font: '',
      scale: vi.fn(),
      textAlign: 'left',
      translate: vi.fn(),
    });

    it('calls fillText once per tick mark', () => {
      const ctx = makeScaleCtx();
      const canvas = {
        getContext: vi.fn().mockReturnValue(ctx),
        height: 60,
        width: 800,
      } as unknown as HTMLCanvasElement;

      // tickerMarkScale={numberOfLines:3,geneticDistanceOfSingleLine:5,minGeneticScaleUnit:1} -> 3 fillText calls
      treeService.drawScale({
        canvas,
        devicePixelRatio: 1,
        geneticTreeWidth: new Decimal(10),
        headerHeight: HEADER_HEIGHT_SCALE,
        horizontalScrollPosition: 0,
        pixelToGeneticDistanceRatio: 100,
        scaleColor: '#111111',
        scaleFont: 'bold 11px Arial',
        tickerMarkScale: { geneticDistanceOfSingleLine: 5, minGeneticScaleUnit: new Decimal(1), numberOfLines: 3 },
        treePadding: TREE_PADDING_SCALE,
        zoomLevel: 1,
      });

      expect(ctx.fillText).toHaveBeenCalledTimes(3);
      expect(ctx.font).toBe('bold 11px Arial');
    });

    it('renders labels in descending order (largest distance at leftmost tick)', () => {
      const ctx = makeScaleCtx();
      const canvas = {
        getContext: vi.fn().mockReturnValue(ctx),
        height: 60,
        width: 800,
      } as unknown as HTMLCanvasElement;

      // tickerMarkScale={numberOfLines:3,geneticDistanceOfSingleLine:5,minGeneticScaleUnit:1}, labels: i=0->10, i=1->5, i=2->0
      // x positions: i=0->10, i=1->510, i=2->1010
      // y = HEADER_HEIGHT * 0.61 = 40 * 0.61 = 24.4
      treeService.drawScale({
        canvas,
        devicePixelRatio: 1,
        geneticTreeWidth: new Decimal(10),
        headerHeight: HEADER_HEIGHT_SCALE,
        horizontalScrollPosition: 0,
        pixelToGeneticDistanceRatio: 100,
        scaleColor: '#111111',
        scaleFont: 'bold 11px Arial',
        tickerMarkScale: { geneticDistanceOfSingleLine: 5, minGeneticScaleUnit: new Decimal(1), numberOfLines: 3 },
        treePadding: TREE_PADDING_SCALE,
        zoomLevel: 1,
      });

      expect(ctx.fillText).toHaveBeenNthCalledWith(1, '10', 10, 24.4);
      expect(ctx.fillText).toHaveBeenNthCalledWith(2, '5', 510, 24.4);
      expect(ctx.fillText).toHaveBeenNthCalledWith(3, '0', 1010, 24.4);
    });

    it('sets an explicit text fill color before drawing scale labels', () => {
      const ctx = makeScaleCtx();
      const canvas = {
        getContext: vi.fn().mockReturnValue(ctx),
        height: 60,
        width: 800,
      } as unknown as HTMLCanvasElement;

      treeService.drawScale({
        canvas,
        devicePixelRatio: 1,
        geneticTreeWidth: new Decimal(5),
        headerHeight: HEADER_HEIGHT_SCALE,
        horizontalScrollPosition: 0,
        pixelToGeneticDistanceRatio: 100,
        scaleColor: '#111111',
        scaleFont: 'bold 11px Arial',
        tickerMarkScale: { geneticDistanceOfSingleLine: 5, minGeneticScaleUnit: new Decimal(1), numberOfLines: 1 },
        treePadding: TREE_PADDING_SCALE,
        zoomLevel: 1,
      });

      expect(ctx.fillStyle).toBe('#111111');
    });

  });

  describe('drawTreeCanvas', () => {
    const TREE_PADDING_CANVAS = 10;
    const REGULAR_FILL_CANVAS = '#eeeeee';

    const makeTreeCanvasCtx = () => ({
      beginPath: vi.fn(),
      closePath: vi.fn(),
      fill: vi.fn(),
      fillRect: vi.fn(),
      fillStyle: '',
      fillText: vi.fn(),
      font: '',
      imageSmoothingEnabled: false,
      imageSmoothingQuality: 'low' as ImageSmoothingQuality,
      lineTo: vi.fn(),
      lineWidth: 0,
      moveTo: vi.fn(),
      reset: vi.fn(),
      scale: vi.fn(),
      setLineDash: vi.fn(),
      setTransform: vi.fn(),
      stroke: vi.fn(),
      strokeStyle: '',
      textAlign: 'left',
      translate: vi.fn(),
    });

    const makeEmptyAssembly = (): TreeAssembly => ({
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
    });

    it('calls ctx.reset() before drawing', () => {
      const ctx = makeTreeCanvasCtx();
      const canvas = {
        clientHeight: 100,
        clientWidth: 200,
        getContext: vi.fn().mockReturnValue(ctx),
        height: 0,
        width: 0,
      } as unknown as HTMLCanvasElement;

      treeService.drawTreeCanvas({
        backgroundColor: '#ffffff',
        canvas,
        devicePixelRatio: 1,
        dimFn: vi.fn(),
        geneticTreeWidth: new Decimal(0),
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: '12px mono',
        nodeNameColors: null,
        pixelToGeneticDistanceRatio: 100,
        range: { endIndex: 0, startIndex: 0 },
        regularFillColorSupportLine: REGULAR_FILL_CANVAS,
        scaleColor: '#000000',
        scaleFont: 'bold 11px Arial',
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: '#000000',
        supportLineColorUnlinked: '#bbbbbb',
        tickerMarkScale: { geneticDistanceOfSingleLine: 0, minGeneticScaleUnit: new Decimal(0), numberOfLines: 0 },
        treeAssembly: makeEmptyAssembly(),
        treeCanvasHeight: 100,
        treeCanvasWidth: 200,
        treeColor: '#000000',
        treePadding: TREE_PADDING_CANVAS,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });

      expect(ctx.reset).toHaveBeenCalled();
    });

    it('sets canvas dimensions from clientWidth/clientHeight × devicePixelRatio', () => {
      const ctx = makeTreeCanvasCtx();
      const canvas = {
        clientHeight: 100,
        clientWidth: 200,
        getContext: vi.fn().mockReturnValue(ctx),
        height: 0,
        width: 0,
      } as unknown as HTMLCanvasElement;

      treeService.drawTreeCanvas({
        backgroundColor: '#ffffff',
        canvas,
        devicePixelRatio: 2,
        dimFn: vi.fn(),
        geneticTreeWidth: new Decimal(0),
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: '12px mono',
        nodeNameColors: null,
        pixelToGeneticDistanceRatio: 100,
        range: { endIndex: 0, startIndex: 0 },
        regularFillColorSupportLine: REGULAR_FILL_CANVAS,
        scaleColor: '#000000',
        scaleFont: 'bold 11px Arial',
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: '#000000',
        supportLineColorUnlinked: '#bbbbbb',
        tickerMarkScale: { geneticDistanceOfSingleLine: 0, minGeneticScaleUnit: new Decimal(0), numberOfLines: 0 },
        treeAssembly: makeEmptyAssembly(),
        treeCanvasHeight: 100,
        treeCanvasWidth: 200,
        treeColor: '#000000',
        treePadding: TREE_PADDING_CANVAS,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });

      expect(canvas.width).toBe(400);  // 200 * 2
      expect(canvas.height).toBe(200); // 100 * 2
    });

    it('sets imageSmoothingEnabled to false when zoomLevel is 1', () => {
      const ctx = makeTreeCanvasCtx();
      const canvas = {
        clientHeight: 100,
        clientWidth: 200,
        getContext: vi.fn().mockReturnValue(ctx),
        height: 0,
        width: 0,
      } as unknown as HTMLCanvasElement;

      treeService.drawTreeCanvas({
        backgroundColor: '#ffffff',
        canvas,
        devicePixelRatio: 1,
        dimFn: vi.fn(),
        geneticTreeWidth: new Decimal(0),
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: '12px mono',
        nodeNameColors: null,
        pixelToGeneticDistanceRatio: 100,
        range: { endIndex: 0, startIndex: 0 },
        regularFillColorSupportLine: REGULAR_FILL_CANVAS,
        scaleColor: '#000000',
        scaleFont: 'bold 11px Arial',
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: '#000000',
        supportLineColorUnlinked: '#bbbbbb',
        tickerMarkScale: { geneticDistanceOfSingleLine: 0, minGeneticScaleUnit: new Decimal(0), numberOfLines: 0 },
        treeAssembly: makeEmptyAssembly(),
        treeCanvasHeight: 100,
        treeCanvasWidth: 200,
        treeColor: '#000000',
        treePadding: TREE_PADDING_CANVAS,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });

      expect(ctx.imageSmoothingEnabled).toBe(false);
    });

    it('sets imageSmoothingEnabled to true when zoomLevel exceeds 1', () => {
      const ctx = makeTreeCanvasCtx();
      const canvas = {
        clientHeight: 100,
        clientWidth: 200,
        getContext: vi.fn().mockReturnValue(ctx),
        height: 0,
        width: 0,
      } as unknown as HTMLCanvasElement;

      treeService.drawTreeCanvas({
        backgroundColor: '#ffffff',
        canvas,
        devicePixelRatio: 1,
        dimFn: vi.fn(),
        geneticTreeWidth: new Decimal(0),
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: '12px mono',
        nodeNameColors: null,
        pixelToGeneticDistanceRatio: 100,
        range: { endIndex: 0, startIndex: 0 },
        regularFillColorSupportLine: REGULAR_FILL_CANVAS,
        scaleColor: '#000000',
        scaleFont: 'bold 11px Arial',
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: '#000000',
        supportLineColorUnlinked: '#bbbbbb',
        tickerMarkScale: { geneticDistanceOfSingleLine: 0, minGeneticScaleUnit: new Decimal(0), numberOfLines: 0 },
        treeAssembly: makeEmptyAssembly(),
        treeCanvasHeight: 100,
        treeCanvasWidth: 200,
        treeColor: '#000000',
        treePadding: TREE_PADDING_CANVAS,
        verticalScrollPosition: 0,
        zoomLevel: 2,
      });

      expect(ctx.imageSmoothingEnabled).toBe(true);
    });

    const renderTreeCanvas = (canvas: HTMLCanvasElement, overrides: { devicePixelRatio?: number; headerHeight?: number } = {}) => {
      treeService.drawTreeCanvas({
        backgroundColor: '#ffffff',
        canvas,
        devicePixelRatio: overrides.devicePixelRatio ?? 1,
        dimFn: vi.fn(),
        geneticTreeWidth: new Decimal(0),
        headerHeight: overrides.headerHeight,
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: '12px mono',
        nodeNameColors: null,
        pixelToGeneticDistanceRatio: 1,
        range: { endIndex: 0, startIndex: 0 },
        regularFillColorSupportLine: REGULAR_FILL_CANVAS,
        scaleColor: '#000000',
        scaleFont: 'bold 11px Arial',
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: '#000000',
        supportLineColorUnlinked: '#bbbbbb',
        tickerMarkScale: { geneticDistanceOfSingleLine: 0, minGeneticScaleUnit: new Decimal(0), numberOfLines: 0 },
        treeAssembly: makeEmptyAssembly(),
        treeCanvasHeight: 100,
        treeCanvasWidth: 200,
        treeColor: '#000000',
        treePadding: TREE_PADDING_CANVAS,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
    };

    it('keeps canvas dimensions that already match the client size and device pixel ratio', () => {
      const ctx = makeTreeCanvasCtx();
      const canvas = {
        clientHeight: 100,
        clientWidth: 200,
        getContext: vi.fn().mockReturnValue(ctx),
        height: 200,
        width: 400,
      } as unknown as HTMLCanvasElement;

      renderTreeCanvas(canvas, { devicePixelRatio: 2 });

      expect(canvas.width).toBe(400);
      expect(canvas.height).toBe(200);
    });

    it('draws header dividers and clips the tree below the header', () => {
      const ctx = { ...makeTreeCanvasCtx(), clip: vi.fn(), rect: vi.fn(), restore: vi.fn(), save: vi.fn() };
      const canvas = {
        clientHeight: 100,
        clientWidth: 200,
        getContext: vi.fn().mockReturnValue(ctx),
        height: 0,
        width: 0,
      } as unknown as HTMLCanvasElement;

      renderTreeCanvas(canvas, { headerHeight: 40 });

      expect(ctx.moveTo).toHaveBeenCalledWith(0, 0);
      expect(ctx.moveTo).toHaveBeenCalledWith(0, 39);
      expect(ctx.clip).toHaveBeenCalledTimes(1);
    });
  });

  describe('getPathPropertiesFromCanvas', () => {
    const makeHitTestCtx = (
      nodeShapeToHit: null | Path2D,
      hLineShapeToHit: null | Path2D,
      vLineShapeToHit: null | Path2D,
    ) => ({
      isPointInPath: vi.fn(
        (path: Path2D, _x: number, _y: number) => path === nodeShapeToHit,
      ),
      isPointInStroke: vi.fn(
        (path: Path2D, _x: number, _y: number) => path === hLineShapeToHit || path === vLineShapeToHit,
      ),
    });

    const makeMouseEvent = (clientX: number, clientY: number) => ({
      clientX,
      clientY,
      target: { getBoundingClientRect: () => ({ left: 0, top: 0 }) },
    } as unknown as MouseEvent);

    it('returns node properties when isPointInPath matches a node dot', () => {
      const nodeShape = new Path2D();
      const nodeProps: TreePathProperties = { subTreeLeaveNames: ['a'], treeNode: makeLeaf('a') };
      const assembly: TreeAssembly = {
        ancestorNodes: [],
        distanceTexts: [],
        horizontalAncestorTreeLines: [],
        horizontalLinePathPropertiesMap: new Map(),
        leafNodes: [],
        leafTreeLines: [],
        nodeLabels: [],
        nodePathPropertiesMap: new Map([[nodeShape, nodeProps]]),
        supportLines: [],
        verticalAncestorTreeLines: [],
        verticalLinePathPropertiesMap: new Map(),
      };
      const ctx = makeHitTestCtx(nodeShape, null, null);
      const canvas = {
        getContext: vi.fn().mockReturnValue(ctx),
      } as unknown as HTMLCanvasElement;

      const result = treeService.getPathPropertiesFromCanvas({
        canvas,
        devicePixelRatio: 1,
        event: makeMouseEvent(150, 200),
        treeAssembly: assembly,
      });

      expect(result).toBe(nodeProps);
    });

    it('returns horizontal line properties when isPointInStroke matches (with y tolerance)', () => {
      const hShape = new Path2D();
      const hProps: TreePathProperties = { subTreeLeaveNames: ['a', 'b'] };
      const assembly: TreeAssembly = {
        ancestorNodes: [],
        distanceTexts: [],
        horizontalAncestorTreeLines: [],
        horizontalLinePathPropertiesMap: new Map([[hShape, hProps]]),
        leafNodes: [],
        leafTreeLines: [],
        nodeLabels: [],
        nodePathPropertiesMap: new Map(),
        supportLines: [],
        verticalAncestorTreeLines: [],
        verticalLinePathPropertiesMap: new Map(),
      };
      const ctx = makeHitTestCtx(null, hShape, null);
      const canvas = {
        getContext: vi.fn().mockReturnValue(ctx),
      } as unknown as HTMLCanvasElement;

      const result = treeService.getPathPropertiesFromCanvas({
        canvas,
        devicePixelRatio: 1,
        event: makeMouseEvent(150, 200),
        treeAssembly: assembly,
      });

      expect(result).toBe(hProps);
    });

    it('returns vertical line properties as last resort via x tolerance', () => {
      const vShape = new Path2D();
      const vProps: TreePathProperties = { subTreeLeaveNames: ['a', 'b'] };
      const assembly: TreeAssembly = {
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
        verticalLinePathPropertiesMap: new Map([[vShape, vProps]]),
      };
      // isPointInStroke returns true only for vShape
      const ctx = makeHitTestCtx(null, null, vShape);
      const canvas = {
        getContext: vi.fn().mockReturnValue(ctx),
      } as unknown as HTMLCanvasElement;

      const result = treeService.getPathPropertiesFromCanvas({
        canvas,
        devicePixelRatio: 1,
        event: makeMouseEvent(150, 200),
        treeAssembly: assembly,
      });

      expect(result).toBe(vProps);
    });

    it('returns undefined when no path matches the cursor position', () => {
      const assembly: TreeAssembly = {
        ancestorNodes: [],
        distanceTexts: [],
        horizontalAncestorTreeLines: [],
        horizontalLinePathPropertiesMap: new Map(),
        leafNodes: [],
        leafTreeLines: [],
        nodeLabels: [],
        nodePathPropertiesMap: new Map([[new Path2D(), { subTreeLeaveNames: [] }]]),
        supportLines: [],
        verticalAncestorTreeLines: [],
        verticalLinePathPropertiesMap: new Map(),
      };
      const ctx = makeHitTestCtx(null, null, null);
      const canvas = {
        getContext: vi.fn().mockReturnValue(ctx),
      } as unknown as HTMLCanvasElement;

      const result = treeService.getPathPropertiesFromCanvas({
        canvas,
        devicePixelRatio: 1,
        event: makeMouseEvent(150, 200),
        treeAssembly: assembly,
      });

      expect(result).toBeUndefined();
    });

    it('returns undefined when vertical paths exist but isPointInStroke returns false for all', () => {
      const vShape = new Path2D();
      const assembly: TreeAssembly = {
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
        verticalLinePathPropertiesMap: new Map([[vShape, { subTreeLeaveNames: ['a'] }]]),
      };
      const ctx = makeHitTestCtx(null, null, null);
      const canvas = {
        getContext: vi.fn().mockReturnValue(ctx),
      } as unknown as HTMLCanvasElement;

      const result = treeService.getPathPropertiesFromCanvas({
        canvas,
        devicePixelRatio: 1,
        event: makeMouseEvent(150, 200),
        treeAssembly: assembly,
      });

      expect(result).toBeUndefined();
    });

    it('returns undefined when horizontal paths exist but isPointInStroke returns false for all', () => {
      const hShape = new Path2D();
      const assembly: TreeAssembly = {
        ancestorNodes: [],
        distanceTexts: [],
        horizontalAncestorTreeLines: [],
        horizontalLinePathPropertiesMap: new Map([[hShape, { subTreeLeaveNames: ['a'] }]]),
        leafNodes: [],
        leafTreeLines: [],
        nodeLabels: [],
        nodePathPropertiesMap: new Map(),
        supportLines: [],
        verticalAncestorTreeLines: [],
        verticalLinePathPropertiesMap: new Map(),
      };
      // none of the shapes match -> isPointInStroke always returns false
      const ctx = makeHitTestCtx(null, null, null);
      const canvas = {
        getContext: vi.fn().mockReturnValue(ctx),
      } as unknown as HTMLCanvasElement;

      const result = treeService.getPathPropertiesFromCanvas({
        canvas,
        devicePixelRatio: 1,
        event: makeMouseEvent(150, 200),
        treeAssembly: assembly,
      });

      expect(result).toBeUndefined();
    });
  });

  describe('drawTree', () => {
    const TREE_COLOR = '#123456';
    const DIM_COLOR = '#aabbcc';
    const TREE_FONT = '12px monospace';

    type CtxDrawCall = { color: string; type: 'fill' | 'stroke' };

    const makeTrackedCtx = () => {
      let currentStrokeStyle = '';
      let currentFillStyle = '';
      const drawCalls: CtxDrawCall[] = [];

      const mockCtx = {
        beginPath: vi.fn(),
        clip: vi.fn(),
        fill: vi.fn(() => {
          drawCalls.push({ color: currentFillStyle, type: 'fill' });
        }),
        fillText: vi.fn(),
        font: '',
        lineTo: vi.fn(),
        lineWidth: 0,
        measureText: vi.fn((text: string) => ({ width: text === 'label' ? 37 : text.length * 10 })),
        moveTo: vi.fn(),
        rect: vi.fn(),
        restore: vi.fn(),
        save: vi.fn(),
        setLineDash: vi.fn(),
        setTransform: vi.fn(),
        stroke: vi.fn(() => {
          drawCalls.push({ color: currentStrokeStyle, type: 'stroke' });
        }),
        textAlign: 'left',
      };

      Object.defineProperty(mockCtx, 'strokeStyle', {
        configurable: true,
        enumerable: true,
        get: () => currentStrokeStyle,
        set: (v: string) => {
          currentStrokeStyle = v;
        },
      });

      Object.defineProperty(mockCtx, 'fillStyle', {
        configurable: true,
        enumerable: true,
        get: () => currentFillStyle,
        set: (v: string) => {
          currentFillStyle = v;
        },
      });

      return { ctx: mockCtx, drawCalls };
    };

    const makeDimFn = () => vi.fn((_c: string) => DIM_COLOR);

    const makeCanvas = (ctx: ReturnType<typeof makeTrackedCtx>['ctx']): HTMLCanvasElement =>
      ({ getContext: vi.fn().mockReturnValue(ctx), height: 300, width: 400 } as unknown as HTMLCanvasElement);

    const makeAssembly = (): TreeAssembly => ({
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
    });

    const p2d = () => new Path2D();

    it('calls setTransform with correct scale and offset parameters', () => {
      const { ctx } = makeTrackedCtx();
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 2,
        dimFn: makeDimFn(),
        highlightedNodeNames: [],
        horizontalScrollPosition: 50,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: makeAssembly(),
        treeColor: TREE_COLOR,
        verticalScrollPosition: 100,
        zoomLevel: 2,
      });
      expect(ctx.setTransform).toHaveBeenCalledWith(1, 0, 0, 1, -49.5, -99.5);
    });

    it('offsets the vertical transform by the header height when provided', () => {
      const { ctx } = makeTrackedCtx();
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 2,
        dimFn: makeDimFn(),
        headerHeight: 40,
        highlightedNodeNames: [],
        horizontalScrollPosition: 50,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: makeAssembly(),
        treeColor: TREE_COLOR,
        verticalScrollPosition: 100,
        zoomLevel: 2,
      });

      expect(ctx.setTransform).toHaveBeenCalledWith(1, 0, 0, 1, -49.5, -19.5);
    });

    it('clips tree drawing below the header when headerHeight is provided', () => {
      const { ctx } = makeTrackedCtx();
      const canvas = {
        getContext: vi.fn().mockReturnValue(ctx),
        height: 300,
        width: 400,
      } as unknown as HTMLCanvasElement;

      treeService.drawTree({
        canvas,
        devicePixelRatio: 2,
        dimFn: makeDimFn(),
        headerHeight: 40,
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: makeAssembly(),
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });

      expect(ctx.save).toHaveBeenCalled();
      expect(ctx.rect).toHaveBeenCalledWith(0, 80, 400, 220);
      expect(ctx.clip).toHaveBeenCalled();
      expect(ctx.restore).toHaveBeenCalled();
    });

    it('sets initial canvas context properties after drawing', () => {
      const { ctx } = makeTrackedCtx();
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: makeAssembly(),
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      expect(ctx.font).toBe('12px monospace');
      expect(ctx.lineWidth).toBe(1);
      expect(ctx.textAlign).toBe('center');
    });

    it('strokes every vertical ancestor tree line shape', () => {
      const { ctx } = makeTrackedCtx();
      const shape1 = p2d();
      const shape2 = p2d();
      const assembly = makeAssembly();
      assembly.verticalAncestorTreeLines = [
        { nodeNames: ['root', 'a'], shape: shape1 },
        { nodeNames: ['root', 'b'], shape: shape2 },
      ];
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      expect(ctx.stroke).toHaveBeenCalledWith(shape1);
      expect(ctx.stroke).toHaveBeenCalledWith(shape2);
    });

    it('strokes every horizontal ancestor tree line shape', () => {
      const { ctx } = makeTrackedCtx();
      const shape1 = p2d();
      const assembly = makeAssembly();
      assembly.horizontalAncestorTreeLines = [
        { nodeNames: ['root', 'a', 'b'], shape: shape1 },
      ];
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      expect(ctx.stroke).toHaveBeenCalledWith(shape1);
    });

    it('strokes every leaf tree line shape', () => {
      const { ctx } = makeTrackedCtx();
      const shapeA = p2d();
      const shapeB = p2d();
      const assembly = makeAssembly();
      assembly.leafTreeLines = [
        { nodeName: 'a', shape: shapeA },
        { nodeName: 'b', shape: shapeB },
      ];
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      expect(ctx.stroke).toHaveBeenCalledWith(shapeA);
      expect(ctx.stroke).toHaveBeenCalledWith(shapeB);
    });

    it('fills every ancestor node shape', () => {
      const { ctx } = makeTrackedCtx();
      const shape1 = p2d();
      const assembly = makeAssembly();
      assembly.ancestorNodes = [
        { nodeNames: ['root', 'a', 'b'], shape: shape1 },
      ];
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      expect(ctx.fill).toHaveBeenCalledWith(shape1);
    });

    it('fills every leaf node shape', () => {
      const { ctx } = makeTrackedCtx();
      const shapeA = p2d();
      const assembly = makeAssembly();
      assembly.leafNodes = [{ nodeName: 'a', shape: shapeA }];
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      expect(ctx.fill).toHaveBeenCalledWith(shapeA);
    });

    it('does not draw support lines when externalRange is null', () => {
      const { ctx } = makeTrackedCtx();
      const assembly = makeAssembly();
      assembly.supportLines = [{ fromX: 100, fromY: 15, nodeName: 'a', toX: 800, toY: 15 }];
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: true,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: null,
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: true,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      expect(ctx.moveTo).not.toHaveBeenCalled();
      expect(ctx.lineTo).not.toHaveBeenCalled();
    });

    it('draws support lines when isLinked is false and shouldShowSupportLinesWhenUnlinked is true', () => {
      const { ctx } = makeTrackedCtx();
      const assembly = makeAssembly();
      assembly.supportLines = [{ fromX: 100, fromY: 15, nodeName: 'a', toX: 800, toY: 15 }];
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: true,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      expect(ctx.setLineDash).toHaveBeenCalledWith([]);
      expect(ctx.moveTo).toHaveBeenCalledWith(100, 15);
      expect(ctx.lineTo).toHaveBeenCalledWith(800, 15);
    });

    it('draws support line for highlighted node when isLinked is false and shouldShowSupportLinesWhenUnlinked is false', () => {
      const { ctx } = makeTrackedCtx();
      const assembly = makeAssembly();
      assembly.supportLines = [{ fromX: 100, fromY: 15, nodeName: 'a', toX: 800, toY: 15 }];
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        highlightedNodeNames: ['a'],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      expect(ctx.moveTo).toHaveBeenCalledWith(100, 15);
      expect(ctx.lineTo).toHaveBeenCalledWith(800, 15);
    });

    it('does not draw support lines when isLinked is false and shouldShowSupportLinesWhenUnlinked is false', () => {
      const { ctx } = makeTrackedCtx();
      const assembly = makeAssembly();
      assembly.supportLines = [{ fromX: 100, fromY: 15, nodeName: 'a', toX: 800, toY: 15 }];
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      expect(ctx.setLineDash).not.toHaveBeenCalled();
      expect(ctx.moveTo).not.toHaveBeenCalled();
      expect(ctx.lineTo).not.toHaveBeenCalled();
    });

    it('draws dashed support lines when isLinked is true', () => {
      const { ctx } = makeTrackedCtx();
      const assembly = makeAssembly();
      assembly.supportLines = [
        { fromX: 100, fromY: 15, nodeName: 'a', toX: 800, toY: 15 },
        { fromX: 200, fromY: 45, nodeName: 'b', toX: 800, toY: 45 },
      ];
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: true,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      expect(ctx.setLineDash).toHaveBeenCalledWith([1, 4]);
      expect(ctx.setLineDash).toHaveBeenCalledWith([]);
      expect(ctx.beginPath).toHaveBeenCalledTimes(2);
      expect(ctx.moveTo).toHaveBeenCalledTimes(2);
      expect(ctx.lineTo).toHaveBeenCalledTimes(2);
    });

    it('draws support lines extending to toX plus the horizontal scroll offset', () => {
      const { ctx } = makeTrackedCtx();
      const assembly = makeAssembly();
      // toX=800, horizontalScrollPosition=40, devicePixelRatio=2 -> lineTo(820, 15)
      assembly.supportLines = [{ fromX: 100, fromY: 15, nodeName: 'a', toX: 800, toY: 15 }];
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 2,
        dimFn: makeDimFn(),
        highlightedNodeNames: [],
        horizontalScrollPosition: 40,
        isLinked: true,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      expect(ctx.moveTo).toHaveBeenCalledWith(100, 15);
      expect(ctx.lineTo).toHaveBeenCalledWith(820, 15);
    });

    it('offsets support line target Y by externalScrollPosition', () => {
      const { ctx } = makeTrackedCtx();
      const assembly = makeAssembly();
      assembly.supportLines = [{ fromX: 100, fromY: 15, nodeName: 'a', toX: 800, toY: 45 }];
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 2,
        dimFn: makeDimFn(),
        highlightedNodeNames: [],
        horizontalScrollPosition: 40,
        isLinked: true,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        scrollPosition: 10,
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      expect(ctx.moveTo).toHaveBeenCalledWith(100, 15);
      expect(ctx.lineTo).toHaveBeenCalledWith(820, 35);
    });

    it('skips a support line when the leaf is out of the viewport and out of external range', () => {
      const { ctx } = makeTrackedCtx();
      const assembly = makeAssembly();
      // fromY=1500 is far below the canvas body (height 300), so not visible
      // toY=1500 -> externalSortingIndex=50 (itemHeight=30), outside range [0,9]
      assembly.supportLines = [{ fromX: 100, fromY: 1500, nodeName: 'a', toX: 800, toY: 1500 }];
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 9, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: true,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      expect(ctx.moveTo).not.toHaveBeenCalled();
      expect(ctx.stroke).not.toHaveBeenCalled();
    });

    it('draws a support line when the leaf is visible in the viewport even if out of external range', () => {
      const { ctx } = makeTrackedCtx();
      const assembly = makeAssembly();
      // fromY=15 is visible (canvas height 300), toY=1500 -> externalSortingIndex=50 outside range [0,9]
      assembly.supportLines = [{ fromX: 100, fromY: 15, nodeName: 'a', toX: 800, toY: 1500 }];
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 9, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: true,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      expect(ctx.moveTo).toHaveBeenCalledWith(100, 15);
    });

    it('draws a support line when the end position is within the external range even if leaf is out of viewport', () => {
      const { ctx } = makeTrackedCtx();
      const assembly = makeAssembly();
      // fromY=1500 is outside viewport (canvas height 300), toY=45 -> externalSortingIndex=1 (itemHeight=30), inside range [0,9]
      assembly.supportLines = [{ fromX: 100, fromY: 1500, nodeName: 'a', toX: 800, toY: 45 }];
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 9, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: true,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      expect(ctx.moveTo).toHaveBeenCalledWith(100, 1500);
    });

    it('uses the fallback sorting index when itemHeight is zero', () => {
      const { ctx } = makeTrackedCtx();
      const assembly = makeAssembly();
      assembly.supportLines = [{ fromX: 100, fromY: 1500, nodeName: 'a', toX: 800, toY: 0 }];

      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 0,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: -1, startIndex: -1 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: true,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });

      expect(ctx.moveTo).toHaveBeenCalledWith(100, 1500);
    });

    it('does not call fillText when shouldShowDistances is false', () => {
      const { ctx } = makeTrackedCtx();
      const assembly = makeAssembly();
      assembly.distanceTexts = [{ nodeNames: ['a'], text: '0.5', x: 100, y: 20 }];
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        highlightedNodeNames: ['a'],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      expect(ctx.fillText).not.toHaveBeenCalled();
    });

    it('renders distance text only for nodes present in highlightedNodeNames', () => {
      const { ctx } = makeTrackedCtx();
      const assembly = makeAssembly();
      assembly.distanceTexts = [
        { nodeNames: ['a'], text: 'label-a', x: 100, y: 20 },
        { nodeNames: ['b'], text: 'label-b', x: 200, y: 50 }, // not highlighted
      ];
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        highlightedNodeNames: ['a'],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: true,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      expect(ctx.fillText).toHaveBeenCalledTimes(1);
      expect(ctx.fillText).toHaveBeenCalledWith('label-a', 100, 20);
    });

    it.each([
      { branchWidth: 9, expectedRenderCount: 0 },
      { branchWidth: 10, expectedRenderCount: 1 },
      { branchWidth: 11, expectedRenderCount: 1 },
    ])('renders distance text only when its measured width fits a $branchWidth px branch', ({ branchWidth, expectedRenderCount }) => {
      const { ctx } = makeTrackedCtx();
      const assembly = makeAssembly();
      assembly.distanceTexts = [{ branchWidth, nodeNames: ['a'], text: 'x', x: 100, y: 20 }];
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        highlightedNodeNames: ['a'],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: true,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });

      expect(ctx.measureText).toHaveBeenCalledWith('x');
      expect(ctx.fillText).toHaveBeenCalledTimes(expectedRenderCount);
    });

    it('does not call fillText for node labels when shouldShowLeafLabels is false', () => {
      const { ctx } = makeTrackedCtx();
      const assembly = makeAssembly();
      assembly.nodeLabels = [{ nodeName: 'a', x: 100, y: 20 }];
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowLeafLabels: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      expect(ctx.fillText).not.toHaveBeenCalled();
    });

    it('renders the node name as the label when shouldShowLeafLabels is true and getLeafLabel is not provided', () => {
      const { ctx } = makeTrackedCtx();
      const assembly = makeAssembly();
      assembly.nodeLabels = [{ nodeName: 'a', x: 100, y: 20 }];
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowLeafLabels: true,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      expect(ctx.fillText).toHaveBeenCalledTimes(1);
      expect(ctx.fillText).toHaveBeenCalledWith('a', 100, 20);
    });

    it('renders an empty label when a leaf node has no name', () => {
      const { ctx } = makeTrackedCtx();
      const unnamedLeaf: TreeNode = {
        branchLength: new Decimal(1),
        size: 1,
        subTreeLeaveNames: [],
        subTreeNames: [],
      };
      const assembly = assembleTreeForTest({
        itemHeight: 30,
        pixelToGeneticDistanceRatio: 100,
        rootNode: unnamedLeaf,
        treeCanvasWidth: 400,
      });

      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowLeafLabels: true,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });

      expect(ctx.fillText).toHaveBeenCalledWith('', expect.any(Number), expect.any(Number));
    });

    it('resolves the label through getLeafLabel when provided', () => {
      const { ctx } = makeTrackedCtx();
      const assembly = makeAssembly();
      assembly.nodeLabels = [{ nodeName: 'a', x: 100, y: 20 }];
      const getLeafLabel = vi.fn((nodeName: string) => `custom-${nodeName}`);
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        getLeafLabel,
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowLeafLabels: true,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      expect(getLeafLabel).toHaveBeenCalledWith('a');
      expect(ctx.fillText).toHaveBeenCalledWith('custom-a', 100, 20);
    });

    it('uses full tree color for every shape when highlightedNodeNames is empty', () => {
      const { ctx, drawCalls } = makeTrackedCtx();
      const assembly = makeAssembly();
      assembly.leafTreeLines = [{ nodeName: 'a', shape: p2d() }];
      assembly.leafNodes = [{ nodeName: 'a', shape: p2d() }];
      const dimFn = makeDimFn();
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn,
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      expect(dimFn).not.toHaveBeenCalled();
      expect(drawCalls.every(c => c.color === TREE_COLOR)).toBe(true);
    });

    it('dims non-highlighted shapes when highlightedNodeNames is non-empty', () => {
      const { ctx, drawCalls } = makeTrackedCtx();
      const assembly = makeAssembly();
      // leaf 'a' is highlighted; leaf 'b' is not -> its line and dot should be dimmed
      assembly.leafTreeLines = [
        { nodeName: 'a', shape: p2d() },
        { nodeName: 'b', shape: p2d() },
      ];
      assembly.leafNodes = [
        { nodeName: 'a', shape: p2d() },
        { nodeName: 'b', shape: p2d() },
      ];
      const dimFn = makeDimFn();
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn,
        highlightedNodeNames: ['a'],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      // 'b' leaf tree line + 'b' leaf node = 2 dimmed draw calls
      const dimmedCalls = drawCalls.filter(c => c.color === DIM_COLOR);
      expect(dimmedCalls).toHaveLength(2);
      expect(dimFn).toHaveBeenCalledWith(TREE_COLOR);
    });

    it('uses the nodeNameColors for leaf node fill', () => {
      const { ctx, drawCalls } = makeTrackedCtx();
      const leafShape = p2d();
      const assembly = makeAssembly();
      assembly.leafNodes = [{ nodeName: 'case-1', shape: leafShape }];
      const nodeNameColors: { [key: string]: string } = { 'case-1': '#ff0000' };
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      const fillCall = drawCalls.find(c => c.type === 'fill');
      expect(fillCall?.color).toBe('#ff0000');
      expect(ctx.fill).toHaveBeenCalledWith(leafShape);
    });

    it('uses the tree color for leaf node fill when stratification is null', () => {
      const { ctx, drawCalls } = makeTrackedCtx();
      const leafShape = p2d();
      const assembly = makeAssembly();
      assembly.leafNodes = [{ nodeName: 'case-1', shape: leafShape }];
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        highlightedNodeNames: [],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      const fillCall = drawCalls.find(c => c.type === 'fill');
      expect(fillCall?.color).toBe(TREE_COLOR);
    });

    it('dims ancestor tree lines (array nodeNames) that are not in highlightedNodeNames', () => {
      const { ctx, drawCalls } = makeTrackedCtx();
      const assembly = makeAssembly();
      // verticalAncestorTreeLines use nodeNames: string[], not nodeName: string
      // 'a' is highlighted; ['b','c'] is NOT highlighted -> should be dimmed via Array.isArray path
      assembly.verticalAncestorTreeLines = [
        { nodeNames: ['a'], shape: p2d() },
        { nodeNames: ['b', 'c'], shape: p2d() },
      ];
      const dimFn = makeDimFn();
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn,
        highlightedNodeNames: ['a'],
        horizontalScrollPosition: 0,
        isLinked: false,
        itemHeight: 30,
        labelFont: TREE_FONT,
        nodeNameColors: null,
        range: { endIndex: 0, startIndex: 0 },
        shouldShowDistances: false,
        shouldShowSupportLinesWhenUnlinked: false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly: assembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: 0,
        zoomLevel: 1,
      });
      const dimmedCalls = drawCalls.filter(c => c.color === DIM_COLOR);
      expect(dimmedCalls.length).toBeGreaterThanOrEqual(1);
      expect(dimFn).toHaveBeenCalledWith(TREE_COLOR);
    });

    type DrawTreeOverrides = {
      getLeafLabel?: (nodeName: string) => string;
      highlightedNodeNames?: string[];
      isLinked?: boolean;
      leafLabelRightPadding?: number;
      nodeNameColors?: { [key: string]: string } | null;
      range?: { endIndex: number; startIndex: number };
      shouldShowDistances?: boolean;
      shouldShowLeafLabels?: boolean;
      shouldShowSupportLinesWhenUnlinked?: boolean;
      verticalScrollPosition?: number;
      zoomLevel?: number;
    };

    const makeFiveGroupAssembly = (): TreeAssembly => {
      const groups = ['a', 'b', 'c', 'd', 'e'].map(prefix => makeNode(`${prefix}-group`, 1, [makeLeaf(`${prefix}1`, 1), makeLeaf(`${prefix}2`, 1)]));
      return assembleTreeForTest({ itemHeight: 30, pixelToGeneticDistanceRatio: 100, rootNode: makeNode('root', 0, groups), treeCanvasWidth: 800 });
    };

    const drawTreeWith = (ctx: ReturnType<typeof makeTrackedCtx>['ctx'], treeAssembly: TreeAssembly, overrides: DrawTreeOverrides = {}) => {
      treeService.drawTree({
        canvas: makeCanvas(ctx),
        devicePixelRatio: 1,
        dimFn: makeDimFn(),
        getLeafLabel: overrides.getLeafLabel,
        highlightedNodeNames: overrides.highlightedNodeNames ?? [],
        horizontalScrollPosition: 0,
        isLinked: overrides.isLinked ?? true,
        itemHeight: 30,
        labelFont: TREE_FONT,
        leafLabelRightPadding: overrides.leafLabelRightPadding,
        nodeNameColors: overrides.nodeNameColors ?? null,
        range: overrides.range ?? { endIndex: 0, startIndex: 0 },
        shouldShowDistances: overrides.shouldShowDistances ?? false,
        shouldShowLeafLabels: overrides.shouldShowLeafLabels ?? false,
        shouldShowSupportLinesWhenUnlinked: overrides.shouldShowSupportLinesWhenUnlinked ?? false,
        supportLineColorLinked: TREE_COLOR,
        supportLineColorUnlinked: DIM_COLOR,
        treeAssembly,
        treeColor: TREE_COLOR,
        verticalScrollPosition: overrides.verticalScrollPosition ?? 0,
        zoomLevel: overrides.zoomLevel ?? 1,
      });
    };

    it.each([
      { expectedWidth: 37, scenario: 'multiple labels', texts: ['label', 'x'] },
      { expectedWidth: 0, scenario: 'no labels', texts: [] },
    ])('measures the widest text for $scenario', ({ expectedWidth, texts }) => {
      const { ctx } = makeTrackedCtx();
      ctx.font = 'previous font';

      const width = treeService.getLongestTextWidth({
        canvas: makeCanvas(ctx),
        font: TREE_FONT,
        texts,
      });

      expect(width).toBe(expectedWidth);
      expect(ctx.font).toBe('previous font');
    });

    it('renders fake vertical branch lines solid and horizontal branch lines dashed', () => {
      const { ctx } = makeTrackedCtx();
      const shape = p2d();
      const assembly = makeAssembly();
      assembly.verticalAncestorTreeLines = [{ isFakeDistance: true, nodeNames: ['root', 'a'], shape }];
      assembly.horizontalAncestorTreeLines = [{ isFakeDistance: true, nodeNames: ['root', 'a'], shape }];
      assembly.leafTreeLines = [{ isFakeDistance: true, nodeName: 'a', shape }];

      drawTreeWith(ctx, assembly);

      expect(ctx.stroke).toHaveBeenCalledTimes(3);
      expect(ctx.setLineDash.mock.calls).toEqual([
        [[1, 4]],
        [[]],
        [[1, 4]],
        [[]],
      ]);
    });

    it.each([
      { expectedColors: [TREE_COLOR, TREE_COLOR, DIM_COLOR, DIM_COLOR], leaf: 'A' },
      { expectedColors: [DIM_COLOR, TREE_COLOR, DIM_COLOR, DIM_COLOR], leaf: 'B' },
      { expectedColors: [DIM_COLOR, DIM_COLOR, TREE_COLOR, DIM_COLOR], leaf: 'C' },
      { expectedColors: [DIM_COLOR, DIM_COLOR, TREE_COLOR, TREE_COLOR], leaf: 'D' },
    ])('highlights only the root-facing fake-tree segments for leaf $leaf', ({ expectedColors, leaf }) => {
      const root = treeService.sanitizeTree(NewickUtil.parse('(((A:0,B:0):0,C:0):0,D:0);'), FALLBACK_DISTANCE);
      const assembly = assembleTreeForTest({
        itemHeight: 30,
        pixelToGeneticDistanceRatio: 100,
        rootNode: root,
        treeCanvasWidth: 1000,
      });
      const { ctx, drawCalls } = makeTrackedCtx();

      drawTreeWith(ctx, assembly, { highlightedNodeNames: [leaf] });

      const verticalStrokeCalls = drawCalls.filter(call => call.type === 'stroke').slice(0, assembly.verticalAncestorTreeLines.length);
      expect(verticalStrokeCalls.map(call => call.color)).toEqual(expectedColors);
    });

    it('skips ancestor lines, ancestor nodes and leaves that are scrolled out of view', () => {
      const { ctx, drawCalls } = makeTrackedCtx();
      drawTreeWith(ctx, makeFiveGroupAssembly(), { range: { endIndex: 0, startIndex: 100 }, verticalScrollPosition: 5000 });
      expect(drawCalls).toHaveLength(0);
    });

    it('draws ancestor lines, ancestor nodes and leaves that are inside the viewport', () => {
      const { ctx, drawCalls } = makeTrackedCtx();
      drawTreeWith(ctx, makeFiveGroupAssembly(), { verticalScrollPosition: 0 });
      expect(drawCalls.some(call => call.type === 'stroke')).toBe(true);
      expect(drawCalls.some(call => call.type === 'fill')).toBe(true);
    });

    it('draws only distance texts that are inside the viewport', () => {
      const { ctx } = makeTrackedCtx();
      const assembly = makeAssembly();
      assembly.distanceTexts = [
        { nodeNames: ['a'], text: 'far', x: 10, y: 5000 },
        { nodeNames: ['b'], text: 'near', x: 10, y: 30 },
      ];
      drawTreeWith(ctx, assembly, { highlightedNodeNames: ['a', 'b'], shouldShowDistances: true });
      expect(ctx.fillText).toHaveBeenCalledTimes(1);
      expect(ctx.fillText).toHaveBeenCalledWith('near', 10, 30);
    });

    it('draws only leaf labels that are inside the viewport', () => {
      const { ctx } = makeTrackedCtx();
      const assembly = makeAssembly();
      assembly.nodeLabels = [
        { nodeName: 'far', x: 10, y: 5000 },
        { nodeName: 'near', x: 10, y: 30 },
      ];
      drawTreeWith(ctx, assembly, { shouldShowLeafLabels: true });
      expect(ctx.fillText).toHaveBeenCalledTimes(1);
      expect(ctx.fillText).toHaveBeenCalledWith('near', 10, 30);
    });

    it.each([
      { expectedFromX: 147, isLinked: true, label: 'label', labelsEnabled: true, leafLabelRightPadding: 10, nodeLabelX: 100, scenario: 'linked', shouldShowSupportLinesWhenUnlinked: false, zoomLevel: 1 },
      { expectedFromX: 147, isLinked: false, label: 'label', labelsEnabled: true, leafLabelRightPadding: 10, nodeLabelX: 100, scenario: 'unlinked', shouldShowSupportLinesWhenUnlinked: true, zoomLevel: 2 },
      { expectedFromX: 137, isLinked: true, label: 'label', labelsEnabled: true, leafLabelRightPadding: 0, nodeLabelX: 100, scenario: 'linked', shouldShowSupportLinesWhenUnlinked: false, zoomLevel: 1 },
      { expectedFromX: 137, isLinked: false, label: 'label', labelsEnabled: true, leafLabelRightPadding: 0, nodeLabelX: 100, scenario: 'unlinked', shouldShowSupportLinesWhenUnlinked: true, zoomLevel: 2 },
      { expectedFromX: 80, isLinked: true, label: 'label', labelsEnabled: false, leafLabelRightPadding: 10, nodeLabelX: 100, scenario: 'linked', shouldShowSupportLinesWhenUnlinked: false, zoomLevel: 1 },
      { expectedFromX: 80, isLinked: false, label: 'label', labelsEnabled: false, leafLabelRightPadding: 10, nodeLabelX: 100, scenario: 'unlinked', shouldShowSupportLinesWhenUnlinked: true, zoomLevel: 2 },
      { expectedFromX: 80, isLinked: true, label: '', labelsEnabled: true, leafLabelRightPadding: 10, nodeLabelX: 100, scenario: 'linked', shouldShowSupportLinesWhenUnlinked: false, zoomLevel: 1 },
      { expectedFromX: 80, isLinked: false, label: '', labelsEnabled: true, leafLabelRightPadding: 10, nodeLabelX: 100, scenario: 'unlinked', shouldShowSupportLinesWhenUnlinked: true, zoomLevel: 2 },
      { expectedFromX: 80, isLinked: true, label: 'label', labelsEnabled: true, leafLabelRightPadding: 10, nodeLabelX: null, scenario: 'linked', shouldShowSupportLinesWhenUnlinked: false, zoomLevel: 1 },
    ])('starts support lines after the label only when visible labels are enabled in the $scenario view', ({ expectedFromX, isLinked, label, labelsEnabled, leafLabelRightPadding, nodeLabelX, shouldShowSupportLinesWhenUnlinked, zoomLevel }) => {
      const { ctx } = makeTrackedCtx();
      const assembly = makeAssembly();
      if (nodeLabelX !== null) {
        assembly.nodeLabels = [{ nodeName: 'a', x: nodeLabelX, y: 15 }];
      }
      assembly.supportLines = [{ fromX: 80, fromY: 15, nodeName: 'a', toX: 800, toY: 15 }];

      drawTreeWith(ctx, assembly, {
        getLeafLabel: () => label,
        isLinked,
        leafLabelRightPadding,
        shouldShowLeafLabels: labelsEnabled,
        shouldShowSupportLinesWhenUnlinked,
        zoomLevel,
      });

      expect(ctx.moveTo).toHaveBeenCalledWith(expectedFromX, 15);
    });

    it('draws a collapsed leaf count when regular leaf labels are disabled', () => {
      const { ctx, drawCalls } = makeTrackedCtx();
      const tree = makeNode('root', 0, [makeLeaf('a', 1), makeLeaf('b', 1)]);
      const assembly = assembleTreeForTest({
        collapsedLeaveNodes: ['a', 'b'],
        itemHeight: 30,
        pixelToGeneticDistanceRatio: 100,
        rootNode: tree,
        treeCanvasWidth: 800,
      });
      assembly.nodeLabels.push({ nodeName: 'leaf', x: 100, y: 45 });

      drawTreeWith(ctx, assembly, {
        highlightedNodeNames: ['a'],
        nodeNameColors: { root: '#ff0000' },
      });

      expect(ctx.fillText).toHaveBeenCalledTimes(1);
      expect(ctx.fillText).toHaveBeenCalledWith('2', assembly.nodeLabels[0].x, assembly.nodeLabels[0].y);
      expect(drawCalls).toEqual([
        { color: TREE_COLOR, type: 'stroke' },
        { color: TREE_COLOR, type: 'fill' },
      ]);
    });
  });
});
