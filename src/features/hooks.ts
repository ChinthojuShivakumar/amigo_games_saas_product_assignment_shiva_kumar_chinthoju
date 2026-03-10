import { useState, useEffect, useRef, useCallback } from 'react';

export function useDebounce<T>(value: T, delay: number = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export function useUnsavedChanges(isDirty: boolean) {
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);
}

export function usePolling(
  fn: () => Promise<boolean>, // returns true to stop
  intervalMs: number = 2000,
  enabled: boolean = false
) {
  const savedFn = useRef(fn);
  savedFn.current = fn;

  useEffect(() => {
    if (!enabled) return;
    let mounted = true;
    const poll = async () => {
      if (!mounted) return;
      try {
        const stop = await savedFn.current();
        if (stop || !mounted) return;
        setTimeout(poll, intervalMs);
      } catch {
        if (mounted) setTimeout(poll, intervalMs);
      }
    };
    poll();
    return () => { mounted = false; };
  }, [enabled, intervalMs]);
}
