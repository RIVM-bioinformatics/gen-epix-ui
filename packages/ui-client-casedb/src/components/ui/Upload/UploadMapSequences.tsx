import {
  Alert,
  AlertTitle,
  Autocomplete,
  Box,
  TextField,
  useTheme,
} from '@mui/material';
import {
  use,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useStore } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import type {
  CaseDbCaseUploadResult,
  CaseDbCol,
} from '@gen-epix/api-casedb';
import type {
  TableColumn,
  TableRowParams,
} from '@gen-epix/ui-core-table/models/table.models';
import {
  createTableStore,
  TableStoreContextProvider,
} from '@gen-epix/ui-core-table/stores/tableStore';
import { Table } from '@gen-epix/ui-core-table/components/ui/Table';
import { TableUtil } from '@gen-epix/ui-core-table/utils/TableUtil';
import { useConfig } from '@gen-epix/ui-client-common/hooks/useConfig';
import { TableConfigUtil } from '@gen-epix/ui-client-common/utils/TableConfigUtil';
import { useInitializeTableStore } from '@gen-epix/ui-core-table/hooks/useInitializeTableStore';

import { CaseUtil } from '../../../utils/CaseUtil';
import { UploadStoreContext } from '../../../stores/uploadStore';
import { UploadUtil } from '../../../utils/UploadUtil';

import { UploadNavigation } from './UploadNavigation';

export const UploadMapSequences = () => {
  const { t } = useTranslation();
  const theme = useTheme();

  const store = use(UploadStoreContext);
  const goToNextStep = useStore(store, (state) => state.goToNextStep);
  const goToPreviousStep = useStore(store, (state) => state.goToPreviousStep);
  const completeCaseType = useStore(store, (state) => state.completeCaseType);
  const sampleIdColId = useStore(store, (state) => state.sampleIdColId);
  const sequenceFilesDataTransfer = useStore(store, (state) => state.sequenceFilesDataTransfer);
  const selectedValidatedCases = useStore(store, useShallow((state) => {
    const selectedIdsForUpload = state.selectedIdsForUpload;
    return state.validatedCases.filter(vc => selectedIdsForUpload.includes(vc.id));
  }));
  const setSequenceMapping = useStore(store, (state) => state.setSequenceMapping);

  const completeCaseTypeColStats = useMemo(() => {
    return UploadUtil.getCompleteCaseTypeColStats(completeCaseType);
  }, [completeCaseType]);

  const alertTitleId = useId();
  const alertContentId = useId();

  const uploadSequenceMappingRef = useRef(store.getState().sequenceMapping);

  const onProceedButtonClick = useCallback(async () => {
    setSequenceMapping(uploadSequenceMappingRef.current);
    await goToNextStep();
  }, [setSequenceMapping, goToNextStep]);

  const onGoBackButtonClick = useCallback(() => {
    goToPreviousStep();
  }, [goToPreviousStep]);

  const updateAlert = useCallback(() => {
    // Note: This is done via DOM manipulation to prevent excessive re-renders of the entire table

    const alertTitleElement = document.getElementById(alertTitleId);
    const alertContentElement = document.getElementById(alertContentId);
    /* v8 ignore start -- the alert title and content elements are always rendered by this component, so the early return is unreachable */
    if (!alertTitleElement || !alertContentElement) {
      return;
    }
    /* v8 ignore stop */
    const {
      mappedFiles,
      numberOfFilesToMap,
      unmappedFileNames,
    } = UploadUtil.getSequenceMappingStats(uploadSequenceMappingRef.current, sequenceFilesDataTransfer);

    alertTitleElement.innerHTML = numberOfFilesToMap === mappedFiles.length ? t('All {{numberOfFilesToMap}} files are mapped', { numberOfFilesToMap }) : t('{{mappedFilesLength}} of {{numberOfFilesToMap}} files mapped', { mappedFilesLength: mappedFiles.length, numberOfFilesToMap });
    alertContentElement.innerHTML = numberOfFilesToMap === mappedFiles.length ? '' : t('Unmapped files: {{unmappedFileNames}}', { unmappedFileNames: unmappedFileNames.join(', ') });
  }, [alertContentId, alertTitleId, sequenceFilesDataTransfer, t]);

  useEffect(() => {
    updateAlert();
  }, [updateAlert]);

  const config = useConfig();
  const tableStore = useMemo(() => createTableStore<CaseDbCaseUploadResult>({
    config: TableConfigUtil.createTableConfig(config),
    idSelectorCallback: (row) => row.id,
  }), [config]);

  const caseHasColumnContent = useCallback((rows: CaseDbCaseUploadResult[], col: CaseDbCol): boolean => {
    return rows.some((row) => {
      const value = CaseUtil.getRowValue(row.validated_content, col, completeCaseType);
      return value && !value?.isMissing;
    });
  }, [completeCaseType]);

  const sequenceDropDownOptions = useMemo(() => {
    return Array.from(sequenceFilesDataTransfer.files).map((file) => file.name).filter(name => name.endsWith('.fasta') || name.endsWith('.fa') || name.endsWith('.fa.gz') || name.endsWith('.fasta.gz'));
  }, [sequenceFilesDataTransfer.files]);

  const readsDropDownOptions = useMemo(() => {
    return Array.from(sequenceFilesDataTransfer.files).map((file) => file.name).filter(name => name.endsWith('.fastq') || name.endsWith('.fq') || name.endsWith('.fq.gz') || name.endsWith('.fastaq.gz'));
  }, [sequenceFilesDataTransfer.files]);

  const createDropDown = useCallback((kwArgs: { dropDownOptions: string[]; dropDownValue: string; label: string; onChange: (newValue: string) => void }) => {
    const { dropDownOptions, dropDownValue, label, onChange } = kwArgs;

    return (
      <Autocomplete
        freeSolo
        fullWidth
        // eslint-disable-next-line @eslint-react/kit/jsx-no-bind
        onChange={(_, newValue) => {
          onChange(newValue);
          setSequenceMapping(uploadSequenceMappingRef.current);
          updateAlert();
        }}
        options={dropDownOptions}
        // eslint-disable-next-line @eslint-react/kit/jsx-no-bind
        renderInput={(params) => (
          <TextField
            {...params}
            label={label}
            size={'small'}
          />
        )}
        sx={{
          lineHeight: 'initial',
        }}
        value={dropDownValue}
      />
    );
  }, [setSequenceMapping, updateAlert]);

  const renderSequenceCell = useCallback((tableRowParams: TableRowParams<CaseDbCaseUploadResult>) => {
    const col = completeCaseType.cols[tableRowParams.id];

    const id = tableRowParams.row.id;
    const dropDownValue = uploadSequenceMappingRef.current?.[tableRowParams.row.id]?.sequenceFileNames[col.id] || '';
    const onChange = (newValue: string) => {
      if (!newValue) {
        delete uploadSequenceMappingRef.current?.[id]?.sequenceFileNames[col.id];
      } else {
        uploadSequenceMappingRef.current[id].sequenceFileNames[col.id] = newValue;
      }
    };

    return (
      <Box
        sx={{
          alignItems: 'center',
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          justifyContent: 'center',
        }}
      >
        {createDropDown({
          dropDownOptions: sequenceDropDownOptions,
          dropDownValue,
          label: col.label,
          onChange,
        })}
      </Box>
    );
  }, [completeCaseType, createDropDown, sequenceDropDownOptions]);


  const renderReadsCell = useCallback((tableRowParams: TableRowParams<CaseDbCaseUploadResult>) => {
    const col = completeCaseType.cols[tableRowParams.id];
    const isSequenceColumn = completeCaseTypeColStats.sequenceColumns.includes(col);

    const id = tableRowParams.row.id;
    const dropDownValueFwd = uploadSequenceMappingRef.current?.[id]?.readsFileNames?.[col.id]?.fwd || '';
    const dropDownValueRev = uploadSequenceMappingRef.current?.[id]?.readsFileNames?.[col.id]?.rev || '';
    const onChangeFwd = (newValue: string) => {
      if (!newValue) {

        delete uploadSequenceMappingRef.current?.[id]?.readsFileNames?.[col.id]?.fwd;
      } else {
        uploadSequenceMappingRef.current[id].readsFileNames[col.id].fwd = newValue;
      }
    };
    const onChangeRev = (newValue: string) => {
      if (!newValue) {

        delete uploadSequenceMappingRef.current?.[id]?.readsFileNames?.[col.id]?.rev;
      } else {
        uploadSequenceMappingRef.current[id].readsFileNames[col.id].rev = newValue;
      }
    };

    return (
      <Box
        sx={{
          alignItems: 'center',
          display: 'flex',
          flexDirection: 'row',
          gap: 1,
          height: '100%',
          justifyContent: 'center',
        }}
      >
        {createDropDown({
          /* v8 ignore next -- completeCaseTypeColStats.sequenceColumns and readsColumns are disjoint by column type, so isSequenceColumn is never true for a reads cell */
          dropDownOptions: isSequenceColumn ? sequenceDropDownOptions : readsDropDownOptions,
          dropDownValue: dropDownValueFwd,
          label: `${col.label} FWD`,
          onChange: onChangeFwd,
        })}
        {createDropDown({
          /* v8 ignore next -- completeCaseTypeColStats.sequenceColumns and readsColumns are disjoint by column type, so isSequenceColumn is never true for a reads cell */
          dropDownOptions: isSequenceColumn ? sequenceDropDownOptions : readsDropDownOptions,
          dropDownValue: dropDownValueRev,
          label: `${col.label} REV`,
          onChange: onChangeRev,
        })}
      </Box>
    );
  }, [completeCaseType, completeCaseTypeColStats.sequenceColumns, createDropDown, sequenceDropDownOptions, readsDropDownOptions]);


  const tableColumns = useMemo<TableColumn<CaseDbCaseUploadResult>[]>(() => {
    const tableCols: TableColumn<CaseDbCaseUploadResult>[] = [];
    tableCols.push(
      TableUtil.createReadableIndexColumn(),
    );

    const columnsUsedForMapping = [
      ...completeCaseTypeColStats.sampleIdColumns,
      ...completeCaseTypeColStats.sequenceColumns,
      ...completeCaseTypeColStats.readsColumns,
    ];

    const sampleIdCol = completeCaseTypeColStats.sampleIdColumns.find(x => x.id === sampleIdColId);
    if (sampleIdCol && caseHasColumnContent(selectedValidatedCases, sampleIdCol)) {
      tableCols.push({
        headerName: sampleIdCol.label,
        hideInDownload: true,
        hideInFilter: true,
        id: sampleIdCol.id,
        isInitiallyVisible: true,
        type: 'text',
        valueGetter: (params) => CaseUtil.getRowValue(params.row.validated_content, sampleIdCol, completeCaseType).short,
        widthPx: 300,
      });
    }

    // eslint-disable-next-line react-hooks/refs
    completeCaseTypeColStats.sequenceColumns.forEach((col) => {
      tableCols.push({
        cellTitleGetter: () => null,
        headerName: col.label,
        hideInDownload: true,
        hideInFilter: true,
        id: col.id,
        isInitiallyVisible: true,
        renderCell: renderSequenceCell,
        type: 'text',
        /* v8 ignore next -- valueGetter runs only for sort, filter or export, which are disabled for this column (no comparatorFactory, hideInFilter, hideInDownload) */
        valueGetter: (params) => CaseUtil.getRowValue(params.row.validated_content, col, completeCaseType).short,
        widthPx: 400,
      });
    });

    // eslint-disable-next-line react-hooks/refs
    completeCaseTypeColStats.readsColumns.forEach((col) => {
      tableCols.push({
        cellTitleGetter: () => null,
        headerName: col.label,
        hideInDownload: true,
        hideInFilter: true,
        id: col.id,
        isInitiallyVisible: true,
        renderCell: renderReadsCell,
        type: 'text',
        /* v8 ignore next -- valueGetter runs only for sort, filter or export, which are disabled for this column (no comparatorFactory, hideInFilter, hideInDownload) */
        valueGetter: (params) => CaseUtil.getRowValue(params.row.validated_content, col, completeCaseType).short,
        widthPx: 800,
      });
    });

    const uniqueColIds: Set<string> = new Set();
    selectedValidatedCases.forEach((vc) => {
      /* v8 ignore next -- uploadStore computes the sequence mapping from validated_content for every case before this renders, so validated_content is never undefined here */
      Object.keys(vc.validated_content || {}).forEach((colId) => uniqueColIds.add(colId));
    });

    const colIdsToIgnore = new Set([...completeCaseTypeColStats.sequenceColumns.map(x => x.id), ...completeCaseTypeColStats.readsColumns.map(x => x.id), sampleIdCol?.id]);

    completeCaseType.ordered_col_ids.forEach((colId) => {
      if (colIdsToIgnore.has(colId) || !uniqueColIds.has(colId) || columnsUsedForMapping.some(c => c.id === colId)) {
        return;
      }

      const col = completeCaseType.cols[colId];
      /* v8 ignore else -- ordered_col_ids and cols are built from the same complete case type, so every ordered id has a column */
      if (col) {
        tableCols.push({
          headerName: col.code,
          hideInFilter: true,
          id: col.id,
          isInitiallyVisible: true,
          type: 'text',
          valueGetter: (params) => CaseUtil.getRowValue(params.row.validated_content, col, completeCaseType).short,
          widthPx: 250,
        } satisfies TableColumn<CaseDbCaseUploadResult>);
      }
    });

    return tableCols;
  }, [caseHasColumnContent, completeCaseType, completeCaseTypeColStats.readsColumns, completeCaseTypeColStats.sampleIdColumns, completeCaseTypeColStats.sequenceColumns, renderReadsCell, renderSequenceCell, sampleIdColId, selectedValidatedCases]);

  useInitializeTableStore<CaseDbCaseUploadResult>({ columns: tableColumns, createFiltersFromColumns: true, rows: selectedValidatedCases, store: tableStore });

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateRows: 'max-content auto max-content',
        height: '100%',
      }}
    >
      <Box sx={{ paddingBottom: 1 }}>
        <Alert severity={'info'}>
          <AlertTitle id={alertTitleId} />
          <Box id={alertContentId} />
        </Alert>
      </Box>
      <TableStoreContextProvider store={tableStore}>
        <Table
          font={theme.components.GenEpixUiClientCasedbLineList.font}
          rowHeight={7}
        />
        <UploadNavigation
          onGoBackButtonClick={onGoBackButtonClick}
          onProceedButtonClick={onProceedButtonClick}
        />
      </TableStoreContextProvider>
    </Box>
  );
};
