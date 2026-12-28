import { t } from 'i18next';
import type { CommonDbFiltersInner } from '@gen-epix/api-commondb';
import type { Filter } from '@gen-epix/ui-core-filters/models/filter.models';
import { FilterAbstract } from '@gen-epix/ui-core-filters/classes/abstracts/FilterAbstract';

export class TreeFilter extends FilterAbstract<string, CommonDbFiltersInner> implements Filter<string, string, CommonDbFiltersInner> {
  public filterValue: string = null;
  public initialFilterValue: string = null;
  public showInSidebar = false;

  public getPresentationValue(): string {
    return t('Selected tree node ({{nodeName}})', { nodeName: this.filterValue });
  }

  public matchRowValue(): boolean {
    return true;
  }

  public toBackendFilter(): CommonDbFiltersInner {
    return undefined;
  }
}
