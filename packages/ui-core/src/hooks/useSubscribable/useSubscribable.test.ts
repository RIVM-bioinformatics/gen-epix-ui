import {
  act,
  renderHook,
} from '@testing-library/react';
import {
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { Subject } from '../../classes/Subject';
import { SubscribableAbstract } from '../../classes/abstracts/SubscribableAbstract';

import { useSubscribable } from './useSubscribable';

class TestSubscribable extends SubscribableAbstract<number> {
  public constructor(subject: Subject<number>) {
    super(subject);
  }
}

const selectNumber = (value: number | undefined): number => {
  if (value === undefined) {
    throw new Error('Expected a number');
  }
  return value * 10;
};

describe('useSubscribable', () => {
  it('returns the current value and updates when the subject changes', () => {
    const subscribable = new TestSubscribable(new Subject(1));
    const { result } = renderHook(() => useSubscribable(subscribable));

    expect(result.current).toBe(1);

    act(() => {
      subscribable.next(2);
    });

    expect(result.current).toBe(2);
  });

  it('selects updated values before storing them', () => {
    const subscribable = new TestSubscribable(new Subject(2));
    const { result } = renderHook(() => useSubscribable(subscribable, {
      select: selectNumber,
    }));

    expect(result.current).toBe(20);

    act(() => {
      subscribable.next(3);
    });

    expect(result.current).toBe(30);
  });

  it('calls the callback with the updated and previous values', () => {
    const subscribable = new TestSubscribable(new Subject(4));
    const callback = vi.fn();
    const { result } = renderHook(() => useSubscribable(subscribable, { callback }));

    act(() => {
      subscribable.next(5);
    });

    expect(result.current).toBe(5);
    expect(callback).toHaveBeenCalledWith(5, 4);
  });

  it('selects previous values before passing them to the callback', () => {
    const subscribable = new TestSubscribable(new Subject(2));
    const callback = vi.fn();
    const { result } = renderHook(() => useSubscribable(subscribable, {
      callback,
      select: selectNumber,
    }));

    act(() => {
      subscribable.next(3);
    });

    expect(result.current).toBe(30);
    expect(callback).toHaveBeenCalledWith(30, 20);
  });

  it('unsubscribes on unmount', () => {
    const subscribable = new TestSubscribable(new Subject(1));
    const callback = vi.fn();
    const { unmount } = renderHook(() => useSubscribable(subscribable, { callback }));

    unmount();

    act(() => {
      subscribable.next(2);
    });

    expect(callback).not.toHaveBeenCalled();
  });
});
