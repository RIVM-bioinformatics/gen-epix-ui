import { Decimal } from 'decimal.js';
import sum from 'lodash/sum';
import { StringUtil } from '@gen-epix/ui-core/utils/StringUtil';

import type { TreeNode } from '../../models/tree.models';

export class NewickUtil {
  public static getSortedNames(node: TreeNode): string[] {
    if (node.children?.length) {
      return node.children.flatMap(child => NewickUtil.getSortedNames(child));
    }
    if (node.name === undefined) {
      throw new Error('Tree leaf nodes must have a name.');
    }
    return [node.name];
  }

  public static parse(newick: string): TreeNode {
    const ancestors: Array<Partial<TreeNode>> = [];
    let tree: Partial<TreeNode> = {};
    const tokens = newick.split(/([;(),:])/).map(token => token.trim()).filter(Boolean);
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      if (token === undefined) {
        continue;
      }
      const subtree: Partial<TreeNode> = {};
      const x = tokens[i - 1];
      switch (token) {
        case ',': // another branch
          {
            const parent = ancestors.at(-1);
            if (!parent) {
              throw new Error('Newick tree has a branch without a parent.');
            }
            parent.children = [...(parent.children ?? []), subtree];
          }
          tree = subtree;
          break;
        case ';': // end of tree, nothing to do
          break;
        case ':': // optional length next
          break;
        case '(': // new children
          tree.children = [subtree];
          ancestors.push(tree);
          tree = subtree;
          break;
        case ')': // optional name next
          {
            const parent = ancestors.pop();
            if (!parent) {
              throw new Error('Newick tree has an unbalanced closing parenthesis.');
            }
            tree = parent;
          }
          (tree.children ?? []).forEach(child => {
            if (!child.children) {
              if (child.name === undefined) {
                throw new Error('Tree leaf nodes must have a name.');
              }
              child.size = 1;
              child.maxBranchLength = new Decimal(child.branchLength ?? 0);
              child.subTreeLeaveNames = [child.name];
              child.subTreeNames = child.subTreeNames ?? [];
            }
          });
          tree.size = sum((tree.children ?? []).map(child => child.size ?? 0));
          tree.subTreeNames = (tree.children ?? [])
            .flatMap(child => child.subTreeNames ?? [])
            .filter((name): name is string => Boolean(name));
          tree.subTreeLeaveNames = (tree.children ?? [])
            .flatMap(child => child.subTreeLeaveNames ?? [])
            .filter((name): name is string => Boolean(name));
          tree.maxBranchLength = Decimal.max(...(tree.children ?? []).map(child => child.maxBranchLength ?? 0));
          break;
        default:
          if (x === ')' || x === '(' || x === ',') {
            tree.name = token;
          } else if (x === ':') {
            tree.branchLength = new Decimal(token);
            tree.subTreeNames = (tree.children ?? [])
              .flatMap(child => [child.name, ...(child.subTreeNames ?? [])])
              .filter((name): name is string => Boolean(name));
            tree.subTreeLeaveNames = (tree.children ?? [])
              .flatMap(child => child.subTreeLeaveNames ?? [])
              .filter((name): name is string => Boolean(name));
            tree.maxBranchLength = tree.branchLength.add(tree.children?.length
              ? Decimal.max(...tree.children.map(child => child.maxBranchLength ?? 0))
              : 0);
            tree.name = tree.name || `Generated-${StringUtil.createHash(tree.subTreeNames.join(','))}`;
          }
      }
    }
    const branchLength = tree.branchLength ?? new Decimal(0);
    const maxBranchLength = tree.children?.length
      ? Decimal.max(...tree.children.map(child => child.maxBranchLength ?? 0))
      : new Decimal(0);
    return {
      ...tree,
      branchLength,
      maxBranchLength,
      name: 'Root',
    };
  }
}
