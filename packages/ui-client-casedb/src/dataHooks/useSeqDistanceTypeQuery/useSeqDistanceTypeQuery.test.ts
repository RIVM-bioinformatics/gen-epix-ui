import { renderHook } from '@testing-library/react';
import {
  describe,
  expect,
  it,
} from 'vitest';
import { CaseDbSeqDistanceType } from '@gen-epix/api-casedb';

import { useSeqDistanceTypeOptionsQuery } from './useSeqDistanceTypeQuery';

describe('useSeqDistanceTypeOptionsQuery', () => {
  it('returns loaded options with the numeric SDK values and their labels', () => {
    const { result } = renderHook(() => useSeqDistanceTypeOptionsQuery());

    expect(result.current).toEqual({
      error: null,
      isEnabled: true,
      isFetching: false,
      isLoading: false,
      isPending: false,
      options: [
        { label: 'SNP_HAMMING', value: CaseDbSeqDistanceType.SNP_HAMMING },
        { label: 'ALLELE_HAMMING', value: CaseDbSeqDistanceType.ALLELE_HAMMING },
        { label: 'MLVA_HAMMING', value: CaseDbSeqDistanceType.MLVA_HAMMING },
        { label: 'MLVA_EUCLIDEAN', value: CaseDbSeqDistanceType.MLVA_EUCLIDEAN },
        { label: 'KMER_EUCLIDEAN', value: CaseDbSeqDistanceType.KMER_EUCLIDEAN },
      ],
    });
  });
});
