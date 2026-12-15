import { container } from 'tsyringe';
import type { Theme } from '@mui/material';
import uniqBy from 'lodash/uniqBy';
import type {
  CaseDbCase,
  CaseDbCol,
  CaseDbCompleteCaseType,
  CaseDbRefCol,
} from '@gen-epix/api-casedb';
import { DependencyContainerUtil } from '@gen-epix/ui-client-common/utils/DependencyContainerUtil';
import { t } from 'i18next';
import type { Range } from 'colorjs.io';

import { DataService } from '../../classes/services/DataService';
import type { CaseDbConfig } from '../../models/config.models';
import type {
  CaseTypeRowValue,
  ConceptBoundaryProps,
} from '../../models/case-db.models';
import type {
  StratifiableColumn,
  Stratification,
  StratificationLegendaItem,
} from '../../models/stratification.models';
import {
  STRATIFICATION_MODE,
  STRATIFICATION_SELECTED,
  STRATIFICATION_SIMILAR_CASE,
} from '../../models/stratification.models';
import { CaseTypeUtil } from '../CaseTypeUtil';
import { CaseUtil } from '../CaseUtil';
import { CaseDbDataUtil } from '../CaseDbDataUtil';

export class StratificationUtil {
  public static getEchartsColors(stratification: Stratification, theme: Theme): string[] {
    if (!stratification) {
      return [theme.palette.primary.main];
    }
    return stratification.legendaItems?.map(item => item.color) ?? [];
  }


  public static getStratification(
    kwArgs: {
      col?: CaseDbCol;
      completeCaseType: CaseDbCompleteCaseType;
      mode: STRATIFICATION_MODE;
      selectedIds?: string[];
      similarCaseIds?: string[];
      sortedData: CaseDbCase[];
      treeCutoffClusters?: string[][];
      treeCutoffDistance?: number;
      treeCutoffSingletonCaseIds?: string[];
      useExtraGradients?: boolean;
    },
  ): Stratification {
    const { col, completeCaseType, mode, selectedIds, similarCaseIds, sortedData } = kwArgs;
    if (!mode) {
      return null;
    }

    if (mode === STRATIFICATION_MODE.FIELD) {
      return StratificationUtil.getFieldStratification({ col, completeCaseType, sortedData, useExtraGradients: kwArgs.useExtraGradients });
    }

    if (mode === STRATIFICATION_MODE.SELECTION) {
      if (!selectedIds) {
        return null;
      }
      return StratificationUtil.getSelectionStratification({ selectedIds, sortedData });
    }

    if (mode === STRATIFICATION_MODE.SIMILAR_CASES) {
      if (!similarCaseIds) {
        return null;
      }
      return StratificationUtil.getSimilarCasesStratification({ similarCaseIds, sortedData });
    }

    if (mode === STRATIFICATION_MODE.TREE_CUTOFF) {
      if (!kwArgs.treeCutoffClusters || kwArgs.treeCutoffDistance === undefined) {
        return null;
      }
      return StratificationUtil.getTreeCutoffStratification({
        clusters: kwArgs.treeCutoffClusters,
        cutoffDistance: kwArgs.treeCutoffDistance,
        singletonCaseIds: kwArgs.treeCutoffSingletonCaseIds,
        sortedData,
      });
    }

    return null;
  }

  public static getStratifyableColumns(
    kwArgs: {
      completeCaseType: CaseDbCompleteCaseType;
      data: CaseDbCase[];
    },
  ): StratifiableColumn[] {
    const { completeCaseType, data } = kwArgs;
    const { STRATIFICATION } = DependencyContainerUtil.resolveConfig<CaseDbConfig>().epi;

    const filteredCols = CaseTypeUtil.getCols(completeCaseType).filter(col => {
      const column = completeCaseType.ref_cols[col.ref_col_id];
      return STRATIFICATION.ALLOWED_COL_TYPES.includes(column.col_type);
    });

    return filteredCols.map<StratifiableColumn>(col => {
      const numUniqueValues = new Set(data.map(row => CaseUtil.getRowValue(row.content, col, completeCaseType).raw).filter(x => !!x)).size;
      const enabled = numUniqueValues > 1 && numUniqueValues <= STRATIFICATION.MAX_ALLOWED_UNIQUE_VALUES;
      return {
        col,
        enabled,
      };
    }).sort((a, b) => completeCaseType.ordered_col_ids.indexOf(a.col.id) - completeCaseType.ordered_col_ids.indexOf(b.col.id));
  }

  private static getFieldConceptBoundaryColors(refCol: CaseDbRefCol, gradient: Range): string[] {
    const conceptSetConceptIds = container.resolve(DataService).data.conceptsIdsBySetId[refCol.concept_set_id];
    if (!conceptSetConceptIds?.length) {
      return [];
    }
    const concepts = conceptSetConceptIds.map(conceptId => container.resolve(DataService).data.conceptsById[conceptId]).sort(CaseDbDataUtil.conceptComparator);
    if (!concepts.every(concept => StratificationUtil.isEpiConceptBoundaryProps(concept.props))) {
      return [];
    }

    const boundaryProps = concepts.map(concept => concept.props as ConceptBoundaryProps);
    const finiteLbs = boundaryProps.map(boundary => boundary.lb).filter(value => Number.isFinite(value));
    const finiteUbs = boundaryProps.map(boundary => boundary.ub).filter(value => Number.isFinite(value));
    const globalMin = Math.min(...finiteLbs, ...finiteUbs);
    const globalMax = Math.max(...finiteLbs, ...finiteUbs);
    if (!Number.isFinite(globalMin) || !Number.isFinite(globalMax) || globalMax <= globalMin) {
      return [];
    }

    return boundaryProps.map((boundary) => {
      const lowerBound = Number.isFinite(boundary.lb) ? boundary.lb : globalMin;
      const upperBound = Number.isFinite(boundary.ub) ? boundary.ub : globalMax;
      const midpoint = (lowerBound + upperBound) / 2;
      const gradientPosition = Math.max(0, Math.min(1, (midpoint - globalMin) / (globalMax - globalMin)));
      return gradient(gradientPosition).toString({ format: 'hex' });
    });
  }

  private static getFieldGradient(
    col: CaseDbCol,
    completeCaseType: CaseDbCompleteCaseType,
    refCol: CaseDbRefCol,
    useExtraGradients: boolean | undefined,
    stratification: CaseDbConfig['epi']['STRATIFICATION'],
  ): Range {
    if (stratification.GRADIENT_COL_TYPES.includes(refCol.col_type)) {
      return stratification.BASE_ORDERED_GRADIENT;
    }
    if (useExtraGradients) {
      const numExtraGradients = stratification.EXTRA_GRADIENTS.length;
      const dimensionIds = Object.values(completeCaseType.dims).map(dimension => dimension.id);
      const dimensionIndex = dimensionIds.indexOf(completeCaseType.dims[col.dim_id].id);
      return stratification.EXTRA_GRADIENTS[dimensionIndex % numExtraGradients];
    }
    return stratification.BASE_UNORDERED_GRADIENT;
  }

  private static getFieldStratification(
    kwArgs: {
      col?: CaseDbCol;
      completeCaseType: CaseDbCompleteCaseType;
      sortedData: CaseDbCase[];
      useExtraGradients?: boolean;
    },
  ): Stratification {
    const { STRATIFICATION } = DependencyContainerUtil.resolveConfig<CaseDbConfig>().epi;
    const { col, completeCaseType, sortedData, useExtraGradients } = kwArgs;
    if (!col) {
      return null;
    }

    const caseIdColors: { [key: string]: string } = {};
    const legendaItems: StratificationLegendaItem[] = [];
    const legendaItemsByColor: { [key: string]: StratificationLegendaItem } = {};
    const legendaItemsByValue: { [key: string]: StratificationLegendaItem } = {};

    const refCol = completeCaseType.ref_cols[col.ref_col_id];

    const uniqueRowValues = StratificationUtil.getUniqueRowValues({ col, completeCaseType, sortedData });
    const legendaItemMissingData: StratificationLegendaItem = {
      caseIds: [],
      color: STRATIFICATION.ITEM_MISSING_COLOR,
      columnType: refCol.col_type,
      rowValue: CaseUtil.getMissingRowValue(''),
    };
    let colors: string[];
    if (STRATIFICATION.GRADIENT_COL_TYPES.includes(refCol.col_type) || uniqueRowValues.length > STRATIFICATION.BASE_COLORS.length) {
      const gradient = StratificationUtil.getFieldGradient(col, completeCaseType, refCol, useExtraGradients, STRATIFICATION);
      colors = StratificationUtil.getFieldConceptBoundaryColors(refCol, gradient);
      if (colors.length === 0) {
        colors = uniqueRowValues.map((_, index) => gradient(index / uniqueRowValues.length).toString({ format: 'hex' }));
      }
    } else {
      colors = [...STRATIFICATION.BASE_COLORS];
    }

    uniqueRowValues.forEach((rowValue, index) => {
      const color = colors[index];
      const legendaItem: StratificationLegendaItem = {
        caseIds: [],
        color,
        columnType: refCol.col_type,
        rowValue,
      };
      legendaItemsByColor[color] = legendaItem;
      legendaItemsByValue[rowValue.raw] = legendaItem;
      legendaItems.push(legendaItem);
    });

    sortedData.forEach(row => {
      const rowValue = CaseUtil.getRowValue(row.content, col, completeCaseType);
      if (rowValue.isMissing) {
        legendaItemMissingData.caseIds.push(row.id);
        caseIdColors[row.id] = legendaItemMissingData.color;
        return;
      }
      const legendaItem = legendaItemsByValue[rowValue.raw];
      legendaItem.caseIds.push(row.id);
      caseIdColors[row.id] = legendaItem.color;
    });

    if (legendaItemMissingData.caseIds.length > 0) {
      legendaItemsByColor[STRATIFICATION.ITEM_MISSING_COLOR] = legendaItemMissingData;
      legendaItemsByValue[''] = legendaItemMissingData;
      legendaItems.push(legendaItemMissingData);
    }

    return {
      caseIdColors,
      col,
      colorForIsMissing: STRATIFICATION.ITEM_MISSING_COLOR,
      legendaItems,
      legendaItemsByColor,
      legendaItemsByValue,
      mode: STRATIFICATION_MODE.FIELD,
    };
  }

  private static getSelectionStratification(
    kwArgs: {
      selectedIds: string[];
      sortedData: CaseDbCase[];
    },
  ): Stratification {
    const { STRATIFICATION } = DependencyContainerUtil.resolveConfig<CaseDbConfig>().epi;
    const { selectedIds, sortedData } = kwArgs;
    const caseIdColors: { [key: string]: string } = {};
    const legendaItems: StratificationLegendaItem[] = [];
    const legendaItemsByColor: { [key: string]: StratificationLegendaItem } = {};
    const legendaItemsByValue: { [key: string]: StratificationLegendaItem } = {};

    const rawValues: STRATIFICATION_SELECTED[] = [STRATIFICATION_SELECTED.SELECTED, STRATIFICATION_SELECTED.UNSELECTED];

    rawValues.forEach(rawValue => {
      const color = rawValue === STRATIFICATION_SELECTED.SELECTED ? STRATIFICATION.BASE_COLORS[0] : STRATIFICATION.BASE_COLORS[1];
      const presentationValue = rawValue === STRATIFICATION_SELECTED.SELECTED ? t`Selected` : t`Unselected`;
      const legendaItem: StratificationLegendaItem = {
        caseIds: [],
        color,
        rowValue: {
          full: presentationValue,
          isMissing: false,
          long: presentationValue,
          raw: rawValue,
          short: presentationValue,
        },
      };
      legendaItemsByColor[color] = legendaItem;
      legendaItemsByValue[rawValue] = legendaItem;
      legendaItems.push(legendaItem);
    });

    sortedData.forEach(row => {
      const legendaItem = selectedIds.includes(row.id) ? legendaItemsByValue[STRATIFICATION_SELECTED.SELECTED] : legendaItemsByValue[STRATIFICATION_SELECTED.UNSELECTED];
      legendaItem.caseIds.push(row.id);
      caseIdColors[row.id] = legendaItem.color;
    });

    return {
      caseIdColors,
      colorForIsMissing: STRATIFICATION.ITEM_MISSING_COLOR,
      legendaItems,
      legendaItemsByColor,
      legendaItemsByValue,
      mode: STRATIFICATION_MODE.SELECTION,
    };
  }

  private static getSimilarCasesStratification(
    kwArgs: {
      similarCaseIds: string[];
      sortedData: CaseDbCase[];
    },
  ): Stratification {
    const { STRATIFICATION } = DependencyContainerUtil.resolveConfig<CaseDbConfig>().epi;
    const { similarCaseIds, sortedData } = kwArgs;
    const caseIdColors: { [key: string]: string } = {};
    const legendaItems: StratificationLegendaItem[] = [];
    const legendaItemsByColor: { [key: string]: StratificationLegendaItem } = {};
    const legendaItemsByValue: { [key: string]: StratificationLegendaItem } = {};

    const rawValues: STRATIFICATION_SIMILAR_CASE[] = [STRATIFICATION_SIMILAR_CASE.NO, STRATIFICATION_SIMILAR_CASE.YES];

    rawValues.forEach(rawValue => {
      const color = rawValue === STRATIFICATION_SIMILAR_CASE.YES ? STRATIFICATION.BASE_COLORS[0] : STRATIFICATION.BASE_COLORS[1];
      const presentationValue = rawValue === STRATIFICATION_SIMILAR_CASE.YES ? t`Cases found by similarity` : t`Regular cases`;
      const legendaItem: StratificationLegendaItem = {
        caseIds: [],
        color,
        rowValue: {
          full: presentationValue,
          isMissing: false,
          long: presentationValue,
          raw: rawValue,
          short: presentationValue,
        },
      };
      legendaItemsByColor[color] = legendaItem;
      legendaItemsByValue[rawValue] = legendaItem;
      legendaItems.push(legendaItem);
    });

    sortedData.forEach(row => {
      const legendaItem = similarCaseIds.includes(row.id) ? legendaItemsByValue[STRATIFICATION_SIMILAR_CASE.YES] : legendaItemsByValue[STRATIFICATION_SIMILAR_CASE.NO];
      legendaItem.caseIds.push(row.id);
      caseIdColors[row.id] = legendaItem.color;
    });

    return {
      caseIdColors,
      colorForIsMissing: STRATIFICATION.ITEM_MISSING_COLOR,
      legendaItems,
      legendaItemsByColor,
      legendaItemsByValue,
      mode: STRATIFICATION_MODE.SIMILAR_CASES,
    };
  }

  private static getTreeCutoffStratification(kwArgs: {
    clusters: string[][];
    cutoffDistance: number;
    singletonCaseIds?: string[];
    sortedData: CaseDbCase[];
  }): Stratification {
    const { STRATIFICATION } = DependencyContainerUtil.resolveConfig<CaseDbConfig>().epi;
    const { clusters, cutoffDistance, sortedData } = kwArgs;
    const singletonCaseIds = new Set(kwArgs.singletonCaseIds ?? []);
    const caseIdsInData = new Set(sortedData.map(row => row.id));
    const clusterIndexesWithData = clusters
      .map((cluster, index) => cluster.some(caseId => caseIdsInData.has(caseId)) ? index : -1)
      .filter(index => index >= 0);
    const colors = clusterIndexesWithData.length > STRATIFICATION.BASE_COLORS.length
      ? clusterIndexesWithData.map((_, index) => STRATIFICATION.BASE_UNORDERED_GRADIENT(index / clusterIndexesWithData.length).toString({ format: 'hex' }))
      : STRATIFICATION.BASE_COLORS;
    const caseIdColors: { [key: string]: string } = {};
    const legendaItems: StratificationLegendaItem[] = [];
    const legendaItemsByColor: { [key: string]: StratificationLegendaItem } = {};
    const legendaItemsByValue: { [key: string]: StratificationLegendaItem } = {};
    const legendaItemsByCaseId = new Map<string, StratificationLegendaItem>();

    clusterIndexesWithData.forEach((clusterIndex, colorIndex) => {
      const clusterNumber = clusterIndex + 1;
      const color = colors[colorIndex];
      const label = t('Cluster {{clusterNumber}}', { clusterNumber });
      const legendaItem: StratificationLegendaItem = {
        caseIds: [],
        color,
        rowValue: {
          full: label,
          isMissing: false,
          long: label,
          raw: String(clusterNumber),
          short: label,
        },
      };
      clusters[clusterIndex].forEach(caseId => legendaItemsByCaseId.set(caseId, legendaItem));
      legendaItemsByColor[color] = legendaItem;
      legendaItemsByValue[legendaItem.rowValue.raw] = legendaItem;
      legendaItems.push(legendaItem);
    });

    const legendaItemMissingData: StratificationLegendaItem = {
      caseIds: [],
      color: STRATIFICATION.ITEM_MISSING_COLOR,
      rowValue: CaseUtil.getMissingRowValue(''),
    };
    sortedData.forEach((row) => {
      if (singletonCaseIds.has(row.id)) {
        return;
      }
      const legendaItem = legendaItemsByCaseId.get(row.id);
      if (!legendaItem) {
        legendaItemMissingData.caseIds.push(row.id);
        caseIdColors[row.id] = legendaItemMissingData.color;
        return;
      }
      legendaItem.caseIds.push(row.id);
      caseIdColors[row.id] = legendaItem.color;
    });

    if (legendaItemMissingData.caseIds.length > 0) {
      legendaItemsByColor[STRATIFICATION.ITEM_MISSING_COLOR] = legendaItemMissingData;
      legendaItemsByValue[''] = legendaItemMissingData;
      legendaItems.push(legendaItemMissingData);
    }

    return {
      caseIdColors,
      colorForIsMissing: STRATIFICATION.ITEM_MISSING_COLOR,
      legendaItems,
      legendaItemsByColor,
      legendaItemsByValue,
      mode: STRATIFICATION_MODE.TREE_CUTOFF,
      treeCutoffDistance: cutoffDistance,
    };
  }

  private static getUniqueRowValues(
    kwArgs: {
      col?: CaseDbCol;
      completeCaseType: CaseDbCompleteCaseType;
      sortedData: CaseDbCase[];
    },
  ): CaseTypeRowValue[] {
    const { STRATIFICATION } = DependencyContainerUtil.resolveConfig<CaseDbConfig>().epi;
    const { col, completeCaseType, sortedData } = kwArgs;
    const refCol = completeCaseType.ref_cols[col.ref_col_id];
    const conceptSetConceptIds = container.resolve(DataService).data.conceptsIdsBySetId[refCol.concept_set_id];

    if (conceptSetConceptIds) {
      const uniqueRowValues: CaseTypeRowValue[] = [];
      conceptSetConceptIds.map(conceptId => container.resolve(DataService).data.conceptsById[conceptId]).sort((a, b) => {
        if (STRATIFICATION.GRADIENT_COL_TYPES.includes(refCol.col_type) && a.rank !== b.rank) {
          return a.rank - b.rank;
        }
        return a.code.localeCompare(b.code);
      }).forEach((concept) => {
        uniqueRowValues.push({
          full: `${concept.code} (${concept.name})`,
          isMissing: false,
          long: concept.name,
          raw: concept.id,
          short: concept.code,
        });
      });
      return uniqueRowValues;
    }
    const rowValues = sortedData.map(row => CaseUtil.getRowValue(row.content, col, completeCaseType)).filter(x => !x.isMissing);
    const uniqueRowValues = uniqBy(rowValues, (rowValue => rowValue.raw)).sort((a, b) => {
      return StratificationUtil.rowValueComperator(a, b);
    });
    return uniqueRowValues;
  }

  private static isEpiConceptBoundaryProps(prop: unknown): prop is ConceptBoundaryProps {
    if (typeof prop !== 'object' || prop === null) {
      return false;
    }
    const propAsEpiConceptBoundaryProps = prop as ConceptBoundaryProps;
    return ['lb', 'lb_in', 'ub', 'ub_in', 'unit'].every(key => key in propAsEpiConceptBoundaryProps);
  }

  private static rowValueComperator(a: CaseTypeRowValue, b: CaseTypeRowValue): number {
    if (a.raw === b.raw) {
      return 0;
    }
    if (a.isMissing) {
      return 1;
    }
    if (b.isMissing) {
      return -1;
    }
    return a.short.localeCompare(b.short);
  }
}
