/* eslint-disable @typescript-eslint/naming-convention */
import type { TableTheme } from '../components/ui/Table/Table';

declare module '@mui/material/styles' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Required to augment MUI's generic interface.
  interface Components<TTheme = unknown> {
    GenEpixUiCoreTable?: TableTheme;
  }
}
