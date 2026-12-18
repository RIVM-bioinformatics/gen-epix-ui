import { container } from 'tsyringe';
import type { CaseDbCompleteCaseType } from '@gen-epix/api-casedb';
import { CaseDbColType } from '@gen-epix/api-casedb';

import type { TreeConfiguration } from '../../models/dashboard.models';
import { DataService } from '../../classes/services/DataService';

type TreeConfigurationIds = {
  colId: string;
  geneticDistanceProtocolId: string;
  refColId: string;
  treeAlgorithmId: string;
};

export class TreeWidgetUtil {
  public static getTreeConfigurationId(treeConfiguration: Omit<TreeConfiguration, 'computedId'>): string {
    return `${treeConfiguration.col.id}_${treeConfiguration.refCol.id}_${treeConfiguration.geneticDistanceProtocol.id}_${treeConfiguration.treeAlgorithm.id}`;
  }

  public static getTreeConfigurationLabel(config: TreeConfiguration): string {
    return `${config.geneticDistanceProtocol.name} - ${config.treeAlgorithm.name}`;
  }

  public static getTreeConfigurations(completeCaseType: CaseDbCompleteCaseType): TreeConfiguration[] {
    const treeConfigurations: TreeConfiguration[] = [];

    const geneticDistanceCols = Object.values(completeCaseType.cols).filter(col => {
      const refCol = completeCaseType.ref_cols[col.ref_col_id];
      return refCol.col_type === CaseDbColType.GENETIC_DISTANCE;
    });

    const sortedTreeAlgorithmCodes = container.resolve(DataService).data.treeAlgorithms.map(x => x.code);

    geneticDistanceCols.forEach(col => {
      const refCol = completeCaseType.ref_cols[col.ref_col_id];
      const geneticDistanceProtocol = completeCaseType.genetic_distance_protocols[refCol.genetic_distance_protocol_id];
      const treeAlgorithms = [...col.tree_algorithm_codes].sort((a, b) => {
        return sortedTreeAlgorithmCodes.indexOf(a) - sortedTreeAlgorithmCodes.indexOf(b);
      }).map(treeAlgorithmCode => completeCaseType.tree_algorithms[treeAlgorithmCode]);

      treeAlgorithms.forEach(treeAlgorithm => {
        treeConfigurations.push({
          col,
          computedId: TreeWidgetUtil.getTreeConfigurationId({ col, geneticDistanceProtocol, refCol, treeAlgorithm }),
          geneticDistanceProtocol,
          refCol,
          treeAlgorithm,
        });
      });
    });

    return treeConfigurations;
  }

  public static resolveTreeConfiguration(value: unknown, completeCaseType: CaseDbCompleteCaseType): null | TreeConfiguration {
    const ids = TreeWidgetUtil.getTreeConfigurationIds(value);
    if (!ids) {
      return null;
    }

    return TreeWidgetUtil.getTreeConfigurations(completeCaseType).find(configuration => (
      configuration.col.id === ids.colId
      && configuration.geneticDistanceProtocol.id === ids.geneticDistanceProtocolId
      && configuration.refCol.id === ids.refColId
      && configuration.treeAlgorithm.id === ids.treeAlgorithmId
    )) ?? null;
  }

  public static treeConfigurationReplacer(key: string, value: unknown): unknown {
    if (key !== 'treeConfiguration' || value === null) {
      return value;
    }
    return TreeWidgetUtil.getTreeConfigurationIds(value);
  }

  private static getNestedId(value: unknown): string | undefined {
    if (!TreeWidgetUtil.isRecord(value) || typeof value.id !== 'string') {
      return undefined;
    }
    return value.id;
  }

  private static getTreeConfigurationIds(value: unknown): null | TreeConfigurationIds {
    if (!TreeWidgetUtil.isRecord(value)) {
      return null;
    }

    const colId = TreeWidgetUtil.getNestedId(value.col) ?? value.colId;
    const geneticDistanceProtocolId = TreeWidgetUtil.getNestedId(value.geneticDistanceProtocol) ?? value.geneticDistanceProtocolId;
    const refColId = TreeWidgetUtil.getNestedId(value.refCol) ?? value.refColId;
    const treeAlgorithmId = TreeWidgetUtil.getNestedId(value.treeAlgorithm) ?? value.treeAlgorithmId;
    if (
      typeof colId !== 'string'
      || typeof geneticDistanceProtocolId !== 'string'
      || typeof refColId !== 'string'
      || typeof treeAlgorithmId !== 'string'
    ) {
      return null;
    }

    return {
      colId,
      geneticDistanceProtocolId,
      refColId,
      treeAlgorithmId,
    };
  }

  private static isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
  }
}
