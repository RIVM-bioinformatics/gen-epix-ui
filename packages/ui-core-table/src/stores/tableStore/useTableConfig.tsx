import { useStore } from 'zustand';

import type { TableConfig } from './tableStore';
import { useTableStoreContext } from './useTableStoreContext';

/** The table configuration injected at store creation (see TableConfig). */
export const useTableConfig = (): TableConfig => {
  const store = useTableStoreContext();
  return useStore(store, (state) => state.config);
};
