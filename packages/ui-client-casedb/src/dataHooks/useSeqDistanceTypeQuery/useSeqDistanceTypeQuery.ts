import { useMemo } from 'react';
import { CaseDbSeqDistanceType } from '@gen-epix/api-casedb';
import type { UseOptions } from '@gen-epix/ui-client-common/models/data-hooks.models';

export const seqDistanceTypePresentationValues: Record<CaseDbSeqDistanceType, string> = {
  [CaseDbSeqDistanceType.ALLELE_HAMMING]: 'ALLELE_HAMMING',
  [CaseDbSeqDistanceType.KMER_EUCLIDEAN]: 'KMER_EUCLIDEAN',
  [CaseDbSeqDistanceType.MLVA_EUCLIDEAN]: 'MLVA_EUCLIDEAN',
  [CaseDbSeqDistanceType.MLVA_HAMMING]: 'MLVA_HAMMING',
  [CaseDbSeqDistanceType.SNP_HAMMING]: 'SNP_HAMMING',
};

export const useSeqDistanceTypeOptionsQuery = (): UseOptions<CaseDbSeqDistanceType> => {
  return useMemo<UseOptions<CaseDbSeqDistanceType>>(() => {
    const options = Object.values(CaseDbSeqDistanceType).map(value => ({
      label: seqDistanceTypePresentationValues[value],
      value,
    }));

    return {
      error: null,
      isEnabled: true,
      isFetching: false,
      isLoading: false,
      isPending: false,
      options,
    };
  }, []);
};
