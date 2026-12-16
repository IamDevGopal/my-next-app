"use client";

import { useSession } from "@/features/auth/providers/session-provider";
import { useCursorList } from "@/lib/hooks/use-cursor-list";
import {
  defaultTableQuery,
  type TableQuery,
} from "@/components/ui/table-controls";
import { getEmployees } from "../api/company.api";

/* Candidate pickers and tables keep independent, session-bound cursor result sets. */
export function useCompanyEmployees(
  search: string | TableQuery = "",
  refresh = 0,
) {
  const { getRequestToken, sessionVersion } = useSession();
  const query =
    typeof search === "string" ? { ...defaultTableQuery, q: search } : search;
  const list = useCursorList(
    JSON.stringify([sessionVersion, query, refresh]),
    async (after, signal) => {
      const page = await getEmployees(
        getRequestToken(),
        signal,
        after,
        query.q,
        query,
      );
      return { items: page.employees, nextCursor: page.nextCursor };
    },
    (employee) => employee.id,
  );
  return {
    employees: list.items,
    nextCursor: list.nextCursor,
    busy: list.loading,
    error: list.error,
    more: list.more,
    reload: list.reload,
  };
}
