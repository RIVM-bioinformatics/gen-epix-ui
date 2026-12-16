import { container } from 'tsyringe';
import type {
  CaseDbCase,
  CaseDbCaseSet,
} from '@gen-epix/api-casedb';
import { ResponseHandler } from '@gen-epix/ui-client-common/components/ui/ResponseHandler';
import {
  use,
  useCallback,
  useEffect,
  useState,
} from 'react';
import { useStore } from 'zustand';
import {
  Box,
  GlobalStyles,
} from '@mui/material';

import { DashboardStoreContext } from '../../../stores/dashboardStore';
import { withEpiDashboardStore } from '../DashboardStoreLoader';
import { EventBusService } from '../../../classes/services/EventBusService';
import { DashboardEditCases } from '../DashboardEditCases';

import { DashboardContent } from './DashboardContent';
import { DashboardContextProvider } from './context/DashboardContextProvider';
import { useDashboardTheme } from './useDashboardTheme';

type DashboardProps = {
  readonly caseSet?: CaseDbCaseSet;
};

export const Dashboard = withEpiDashboardStore(({ caseSet }: DashboardProps) => {
  const dashboardTheme = useDashboardTheme();

  const dashboardStore = use(DashboardStoreContext);
  const dataError = useStore(dashboardStore, (state) => state.dataError);
  const [casesToEdit, setCasesToEdit] = useState<CaseDbCase[] | null>(null);

  const onDashboardEditCasesClose = useCallback(() => {
    setCasesToEdit(null);
  }, []);

  useEffect(() => {
    const eventBus = container.resolve(EventBusService);
    const removers = [
      // eslint-disable-next-line @eslint-react/web-api-no-leaked-event-listener
      eventBus.addEventListener('openEditCases', (cases: CaseDbCase[]) => {
        setCasesToEdit(cases);
      }),
    ];
    return () => {
      removers.forEach(callbackfn => callbackfn());
    };
  }, []);

  return (
    <>
      <GlobalStyles
        styles={{
          body: {
            backgroundColor: dashboardTheme.pageBackground,
          },
        }}
      />
      <DashboardContextProvider caseSet={caseSet}>
        <Box
          sx={{
            background: dashboardTheme.pageBackground,
            height: '100%',
            position: 'relative',
            width: '100%',
          }}
        >
          <ResponseHandler
            error={dataError}
            isLoading={false}
          >
            {casesToEdit ? (
              <DashboardEditCases
                cases={casesToEdit}
                onClose={onDashboardEditCasesClose}
              />
            ) : (
              <DashboardContent caseSet={caseSet} />
            )}
          </ResponseHandler>
        </Box>
      </DashboardContextProvider>
    </>
  );
});
