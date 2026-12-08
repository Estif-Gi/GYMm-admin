import { useCallback, useEffect, useState } from "react";
import type { CursorPage } from "@gym/shared";
import { formatApiError } from "../lib/api";

export interface CursorPageState<T> {
  items: T[];
  nextCursor: string | null;
  currentCursor: string | undefined;
  pageIndex: number;
  limit: number;
  loading: boolean;
  error: string | null;
  hasPrevious: boolean;
  hasNext: boolean;
  setLimit: (limit: number) => void;
  goNext: () => void;
  goPrevious: () => void;
  goFirst: () => void;
  refresh: () => Promise<void>;
}

export function useCursorPage<T>(
  fetcher: (params: { after?: string; limit: number }) => Promise<CursorPage<T>>,
  initialLimit = 25,
): CursorPageState<T> {
  const [items, setItems] = useState<T[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [cursorStack, setCursorStack] = useState<Array<string | undefined>>([undefined]);
  const [limit, setLimitState] = useState(initialLimit);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const currentCursor = cursorStack[cursorStack.length - 1];

  const load = useCallback(
    async (after: string | undefined, pageLimit: number) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetcher({ after, limit: pageLimit });
        setItems(res.items);
        setNextCursor(res.nextCursor);
      } catch (err) {
        setError(formatApiError(err));
      } finally {
        setLoading(false);
      }
    },
    [fetcher],
  );

  useEffect(() => {
    void load(currentCursor, limit);
  }, [currentCursor, limit, load]);

  const setLimit = useCallback((nextLimit: number) => {
    setCursorStack([undefined]);
    setLimitState(nextLimit);
  }, []);

  const goNext = useCallback(() => {
    if (!nextCursor) return;
    setCursorStack((prev) => [...prev, nextCursor]);
  }, [nextCursor]);

  const goPrevious = useCallback(() => {
    setCursorStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, []);

  const goFirst = useCallback(() => {
    setCursorStack([undefined]);
  }, []);

  const refresh = useCallback(async () => {
    await load(currentCursor, limit);
  }, [currentCursor, limit, load]);

  return {
    items,
    nextCursor,
    currentCursor,
    pageIndex: cursorStack.length,
    limit,
    loading,
    error,
    hasPrevious: cursorStack.length > 1,
    hasNext: nextCursor !== null,
    setLimit,
    goNext,
    goPrevious,
    goFirst,
    refresh,
  };
}
