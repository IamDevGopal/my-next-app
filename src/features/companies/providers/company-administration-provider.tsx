"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useSession } from "@/features/auth/providers/session-provider";
import { ApiError } from "@/lib/http/api-error";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { getCompany } from "../api/company.api";

type Admission =
  | { status: "loading" | "denied" }
  | { status: "allowed"; profile: Awaited<ReturnType<typeof getCompany>> }
  | { status: "error"; message: string };

const CompanyAdministrationContext = createContext<{
  admission: Admission;
  refresh: () => void;
} | null>(null);

export function useCompanyAdministration() {
  const value = useContext(CompanyAdministrationContext);
  if (!value) throw new Error("Company administration provider is required.");
  return value;
}

/* Company administration is admitted by its API, independently of workspace
 * roles. Failed refreshes hide management controls until access is known again. */
export function CompanyAdministrationProvider({
  context,
  children,
}: {
  context: string;
  children: ReactNode;
}) {
  const { getRequestToken, sessionVersion } = useSession();
  const [state, setState] = useState<{
    scope: string;
    admission: Admission;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const scope = JSON.stringify([sessionVersion, context, attempt]);
  const refresh = useCallback(() => {
    setState(null);
    setAttempt((value) => value + 1);
  }, []);

  useEffect(() => {
    let active: AbortController | null = null;
    let disposed = false;
    let lastReadAt = 0;
    async function read() {
      active?.abort();
      const controller = new AbortController();
      active = controller;
      lastReadAt = Date.now();
      try {
        const profile = await getCompany(getRequestToken(), controller.signal);
        if (!disposed && !controller.signal.aborted) {
          setState({ scope, admission: { status: "allowed", profile } });
        }
      } catch (failure) {
        if (disposed || controller.signal.aborted) return;
        const denied =
          failure instanceof ApiError &&
          [401, 403, 404].includes(failure.statusCode);
        setState({
          scope,
          admission: denied
            ? { status: "denied" }
            : { status: "error", message: getErrorMessage(failure) },
        });
      }
    }
    const focus = () => {
      if (
        document.visibilityState === "visible" &&
        Date.now() - lastReadAt >= 5000
      )
        void read();
    };
    window.addEventListener("focus", focus);
    document.addEventListener("visibilitychange", focus);
    void read();
    return () => {
      disposed = true;
      active?.abort();
      window.removeEventListener("focus", focus);
      document.removeEventListener("visibilitychange", focus);
    };
  }, [getRequestToken, scope, attempt]);

  const admission: Admission =
    state?.scope === scope ? state.admission : { status: "loading" };
  return (
    <CompanyAdministrationContext.Provider value={{ admission, refresh }}>
      {children}
    </CompanyAdministrationContext.Provider>
  );
}
