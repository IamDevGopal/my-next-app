"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getErrorMessage } from "@/lib/http/get-error-message";

export interface CursorListPage<T> {
  items: T[];
  nextCursor: string | null;
}

/* Account, workspace and query identify a result set. Mutation callbacks reload
 * the latest query, even when the initiating render has since been replaced. */
export function useCursorList<T>(
  scope: string,
  fetchPage: (
    cursor: string | undefined,
    signal: AbortSignal,
  ) => Promise<CursorListPage<T>>,
  keyOf: (item: T) => string,
) {
  const context = useRef({ scope, fetchPage, keyOf });
  useEffect(() => {
    context.current = { scope, fetchPage, keyOf };
  }, [scope, fetchPage, keyOf]);
  const [state, setState] = useState<{
    scope: string;
    items: T[];
    nextCursor: string | null;
    loading: boolean;
    error: string | null;
  }>(() => ({
    scope,
    items: [],
    nextCursor: null,
    loading: true,
    error: null,
  }));
  const active = useRef<AbortController | null>(null);
  const sequence = useRef(0);
  const lock = useRef(false);
  const mounted = useRef(false);

  const run = useCallback(async (cursor?: string) => {
    if (!mounted.current || (cursor && lock.current)) return;
    const requestContext = context.current;
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    const request = ++sequence.current;
    lock.current = true;
    setState((previous) =>
      cursor && previous.scope === requestContext.scope
        ? { ...previous, loading: true, error: null }
        : {
            scope: requestContext.scope,
            items: [],
            nextCursor: null,
            loading: true,
            error: null,
          },
    );
    try {
      const page = await requestContext.fetchPage(cursor, controller.signal);
      if (controller.signal.aborted || request !== sequence.current) return;
      setState((previous) => {
        const items =
          cursor && previous.scope === requestContext.scope
            ? [...previous.items]
            : [];
        const seen = new Set(items.map(requestContext.keyOf));
        for (const item of page.items) {
          const id = requestContext.keyOf(item);
          if (!seen.has(id)) {
            seen.add(id);
            items.push(item);
          }
        }
        return {
          scope: requestContext.scope,
          items,
          nextCursor: page.nextCursor,
          loading: false,
          error: null,
        };
      });
    } catch (failure) {
      if (!controller.signal.aborted && request === sequence.current)
        setState((previous) => ({
          ...previous,
          loading: false,
          error: getErrorMessage(failure),
        }));
    } finally {
      if (request === sequence.current) lock.current = false;
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void run();
    return () => {
      mounted.current = false;
      /* Invalidate the latest numeric request generation, including refreshes started after this effect. */
      /* eslint-disable-next-line react-hooks/exhaustive-deps */
      ++sequence.current;
      active.current?.abort();
      lock.current = false;
    };
  }, [scope, run]);

  const current =
    state.scope === scope
      ? state
      : {
          scope,
          items: [] as T[],
          nextCursor: null,
          loading: true,
          error: null,
        };
  return {
    ...current,
    reload: () => run(),
    more: () =>
      current.nextCursor && context.current.scope === scope
        ? run(current.nextCursor)
        : Promise.resolve(),
  };
}
