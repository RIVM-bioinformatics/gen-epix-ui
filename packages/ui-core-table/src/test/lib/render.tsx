import type { ReactNode } from 'react';
import { renderComponent as renderCoreFormComponent } from '@gen-epix/ui-core-form/test/lib';

export const renderComponent = async (
  ui: ReactNode,
  options: NonNullable<Parameters<typeof renderCoreFormComponent>[1]> = {},
) => renderCoreFormComponent(ui, options);

export const renderFormComponent = renderComponent;
