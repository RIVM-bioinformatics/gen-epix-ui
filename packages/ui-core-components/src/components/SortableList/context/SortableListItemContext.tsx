import type {
  DraggableAttributes,
  DraggableSyntheticListeners,
} from '@dnd-kit/core';
import { createContext } from 'react';

export type SortableListItemContextValue = {
  attributes: DraggableAttributes | undefined;
  listeners: DraggableSyntheticListeners | undefined;
  ref: ((node: HTMLElement | null) => void) | undefined;
};

export const SortableListItemContext = createContext<SortableListItemContextValue>({
  attributes: undefined,
  listeners: undefined,
  ref: undefined,
});
