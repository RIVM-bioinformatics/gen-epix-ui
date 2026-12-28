import type { RefObject } from 'react';
import {
  useCallback,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import { WindowService } from '../../classes/services/WindowService';


type Dimensions = { height: number; width: number };

type Result = {
  dimensions: Dimensions;
  isResizing: boolean;
};

export const useDimensions = (ref: RefObject<HTMLElement | null>, onResizeCallback?: () => void) => {
  const timeoutHandleRef = useRef<ReturnType<typeof window.setTimeout>>(null);
  const [isResizing, setIsResizing] = useState(false);
  const dimensionsRef = useRef<Dimensions>(null);

  const subscribe = useCallback((callback: () => void): (() => void) => {
    const current = ref?.current;

    if (!current) {
      return () => undefined;
    }

    const observer = new ResizeObserver((mutations) => {
      const dimensions: Dimensions = {
        height: mutations?.[0].contentRect.height,
        width: mutations?.[0].contentRect.width,
      };

      if (dimensionsRef.current?.width === dimensions.width && dimensionsRef.current?.height === dimensions.height) {
        return;
      }

      dimensionsRef.current = dimensions;

      if (!isResizing) {
        setIsResizing(true);
      }
      if (timeoutHandleRef.current) {
        clearTimeout(timeoutHandleRef.current);
      }
      timeoutHandleRef.current = WindowService.getInstance().window.setTimeout(() => {
        setIsResizing(false);
        if (onResizeCallback) {
          onResizeCallback();
        }
        callback();
      }, 0);
    });

    observer.observe(current, {
      box: 'content-box',
    });
    observer.observe(document.body);

    return () => {
      observer.disconnect();
      if (timeoutHandleRef.current) {
        WindowService.getInstance().window.clearTimeout(timeoutHandleRef.current);
      }
    };
  }, [isResizing, onResizeCallback, ref]);

  const resultString = useSyncExternalStore(
    subscribe,
    () => {
      return JSON.stringify({
        dimensions: {
          height: dimensionsRef?.current?.height ?? 0,
          width: dimensionsRef?.current?.width ?? 0,
        },
        isResizing,
      });
    },
  );
  return useMemo<Result>(() => JSON.parse(resultString) as Result, [resultString]);
};
