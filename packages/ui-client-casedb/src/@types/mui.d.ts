import '@mui/material';

import type { LineListWidgetTheme } from '../components/ui/LineListWidget';
import type { DashboardTheme } from '../components/ui/Dashboard/useDashboardTheme';

declare module '@mui/material/styles' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Required to augment MUI's generic interface.
  interface Components<TTheme = unknown> {
    // eslint-disable-next-line @typescript-eslint/naming-convention
    GenEpixUiClientCasedbDashboard?: DashboardTheme;
    // eslint-disable-next-line @typescript-eslint/naming-convention
    GenEpixUiClientCasedbLineList?: LineListWidgetTheme;
  }
}
