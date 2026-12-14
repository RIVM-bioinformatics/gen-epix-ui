import type { Decimal } from 'decimal.js';

export type TreeAssembly = {
  ancestorNodes: Array<{ nodeNames: string[]; shape: Path2D }>;
  distanceTexts: Array<{ branchWidth?: number; nodeNames: string[]; text: string; x: number; y: number }>;
  horizontalAncestorTreeLines: Array<{ isFakeDistance?: boolean; nodeNames: string[]; shape: Path2D }>;
  horizontalLinePathPropertiesMap: TreeAssemblyPathPropertiesMap;
  leafNodes: Array<{ nodeName: string; nodeNames?: string[]; shape: Path2D }>;
  leafTreeLines: Array<{ isFakeDistance?: boolean; nodeName: string; nodeNames?: string[]; shape: Path2D }>;
  nodeLabels: Array<{ isHidden?: boolean; label?: string; nodeName: string; nodeNames?: string[]; x: number; y: number }>;
  nodePathPropertiesMap: TreeAssemblyPathPropertiesMap;
  supportLines: Array<{ fromX: number; fromY: number; nodeName: string; toX: number; toY: number }>;
  verticalAncestorTreeLines: Array<{ isFakeDistance?: boolean; nodeNames: string[]; shape: Path2D }>;
  verticalLinePathPropertiesMap: TreeAssemblyPathPropertiesMap;
};

export type TreeNode = {
  address?: string;
  branchLength?: Decimal;
  children?: TreeNode[];
  /** Indicates that a node is the synthetic ancestor used to display a zero-distance tree. */
  isFakeAncestor?: boolean;
  /** Indicates that a branch belongs to the dashed zero-distance tree visualization. */
  isFakeDistance?: boolean;
  maxBranchLength?: Decimal;
  name?: string;
  size?: number;
  subTreeLeaveNames?: string[];
  subTreeNames?: string[];
};

export type TreePathProperties = {
  subTreeLeaveNames: string[];
  treeNode?: TreeNode;
};

type TreeAssemblyPathPropertiesMap = Map<Path2D, TreePathProperties>;
