import {
  useEffect,
  useState,
} from 'react';

import type { SubscribableAbstract } from '../../classes/abstracts/SubscribableAbstract';

type UseSubscribableKwArgs<TSubjectData> = {
  readonly callback?: (data: TSubjectData | undefined, prevData: TSubjectData | undefined) => void;
  readonly select?: (data: TSubjectData | undefined) => TSubjectData | undefined;
};

export const useSubscribable = <TSubjectData>(subscribable: SubscribableAbstract<TSubjectData>, kwArgs: UseSubscribableKwArgs<TSubjectData> = {}) => {
  const { callback, select } = kwArgs;

  const [data, setData] = useState<TSubjectData | undefined>(() => (select ? select(subscribable.data) : subscribable.data));
  useEffect(() => {
    const unsubscribe = subscribable.subscribe((x, prevX) => {
      const newData = select ? select(x) : x;
      const previousData = select ? select(prevX) : prevX;
      setData(newData);
      if (callback) {
        callback(newData, previousData);
      }
    });
    return () => {
      unsubscribe();
    };
  }, [subscribable, select, callback]);
  return data;
};
