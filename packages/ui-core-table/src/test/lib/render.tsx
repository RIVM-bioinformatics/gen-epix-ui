import type { ReactNode } from 'react';
import { renderComponent as renderCoreFormComponent } from '@gen-epix/ui-core-form/test/lib';

import type { TableConfig } from '../../context/tableConfig';
import { TableConfigContextProvider } from '../../context/tableConfig';

export const renderComponent = async (
  ui: ReactNode,
  { tableConfig, wrapper: Wrapper, ...options }: { tableConfig?: Partial<TableConfig> } & NonNullable<Parameters<typeof renderCoreFormComponent>[1]> = {},
) => {
  const TestWrapper = ({ children }: { children: ReactNode }) => (
    <TableConfigContextProvider config={tableConfig}>
      {Wrapper ? (
        <Wrapper>
          {children}
        </Wrapper>
      ) : children}
    </TableConfigContextProvider>
  );
  return await renderCoreFormComponent(ui, { ...options, wrapper: TestWrapper });
};

export const renderFormComponent = renderComponent;
