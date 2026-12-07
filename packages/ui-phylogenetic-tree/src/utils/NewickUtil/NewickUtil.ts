import { Decimal } from 'decimal.js';
import sum from 'lodash/sum';
import { StringUtil } from '@gen-epix/ui-core/utils/StringUtil';

import type { TreeNode } from '../../models/tree.models';

export class NewickUtil {
  public static getSortedNames(node: TreeNode): string[] {
    return [
      ...(node.children ?? []).flatMap(child => NewickUtil.getSortedNames(child)),
      ...(!node.children ? [node.name] : []),
    ];
  }

  public static parse(newick: string): TreeNode {
    const ancestors: Array<Partial<TreeNode>> = [];
    let tree: Partial<TreeNode> = {};
    const tokens = newick.split(/([;(),:])/).map(token => token.trim()).filter(Boolean);
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      const subtree: Partial<TreeNode> = {};
      const x = tokens[i - 1];
      switch (token) {
        case ',': // another branch
          ancestors.at(-1).children.push(subtree);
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
          tree = ancestors.pop();
          tree.children.forEach(child => {
            if (!child.children) {
              child.size = 1;
              child.maxBranchLength = new Decimal(child.branchLength ?? 0);
              child.subTreeLeaveNames = [child.name];
              child.subTreeNames = child.subTreeNames ?? [];
            }
          });
          tree.size = sum(tree.children.map(child => child.size));
          tree.subTreeNames = tree.children.flatMap(child => child.subTreeNames).filter(Boolean);
          tree.subTreeLeaveNames = tree.children.flatMap(child => child.subTreeLeaveNames).filter(Boolean);
          tree.maxBranchLength = Decimal.max(...tree.children.map(child => child.maxBranchLength));
          break;
        default:
          if (x === ')' || x === '(' || x === ',') {
            tree.name = token;
          } else if (x === ':') {
            tree.branchLength = new Decimal(token);
            tree.subTreeNames = (tree.children ?? []).flatMap(child => [child.name, ...child.subTreeNames]).filter(Boolean);
            tree.subTreeLeaveNames = (tree.children ?? []).flatMap(child => child.subTreeLeaveNames).filter(Boolean);
            tree.maxBranchLength = tree.branchLength.add(tree.children?.length ? Decimal.max(...tree.children.map(child => child.maxBranchLength)) : 0);
            tree.name = tree.name || `Generated-${StringUtil.createHash(tree.subTreeNames.join(','))}`;
          }
      }
    }
    tree.branchLength = tree.branchLength ?? new Decimal(0);
    tree.maxBranchLength = tree.children?.length ? Decimal.max(...tree.children.map(child => child.maxBranchLength)) : new Decimal(0);
    tree.name = 'Root';
    return tree;
  }
}
