import { createDemoThemeOptions } from '@gen-epix/ui-client-common/theme/demoTheme';
import type {
  PaletteMode,
  Theme,
  ThemeOptions,
} from '@mui/material';
import {
  lighten,
  createTheme as muiCreateTheme,
} from '@mui/material';

export const createCaseDbDemoThemeOptions = (paletteMode: PaletteMode): ThemeOptions => {
  const commonThemeOptions = createDemoThemeOptions(paletteMode);
  const themeOptions: ThemeOptions = {
    ...commonThemeOptions,
    components: {
      ...commonThemeOptions.components,
      // eslint-disable-next-line @typescript-eslint/naming-convention
      GenEpixUiClientCasedbDashboard: {
        pageBackground: '#f3f6f8',
        widget: {
          background: '#fff',
          border: '1px solid #E7EDF1',
          borderRadius: 1,
        },
      },
      // eslint-disable-next-line @typescript-eslint/naming-convention
      GenEpixUiClientCasedbLineList: {
        font: '0.8rem "Noto Sans Mono"',
      },
      // eslint-disable-next-line @typescript-eslint/naming-convention
      GenEpixUiPhylogeneticTree: {
        anchorGuideColor: 'rgba(255, 0, 0, 0.87)',
        backgroundColor: '#fff',
        defaultProps: {
          dimFn: (color: string) => lighten(color, 0.8),
        },
        labelFont: '0.8rem "Noto Sans Mono"',
        regularFillColorSupportLine: '#E0E6F1',
        scaleColor: 'rgba(0, 0, 0, 0.87)',
        scaleFont: 'bold 0.8rem "Noto Sans Mono"',
        supportLineColorLinked: '#000',
        supportLineColorUnlinked: lighten('#000', 0.75),
        treeColor: '#000',
      },
    },
  };
  return themeOptions;
};

export const createCaseDbDemoTheme = (paletteMode: PaletteMode): Theme => {
  return muiCreateTheme(createCaseDbDemoThemeOptions(paletteMode));
};
