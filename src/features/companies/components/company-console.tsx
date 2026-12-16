"use client";
import {
  Building2,
  Globe2,
  KeyRound,
  Layers3,
  LayoutDashboard,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useWorkspaceLocation } from "@/lib/navigation/use-workspace-location";
import { useSession } from "@/features/auth/providers/session-provider";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { Button } from "@/components/ui/button";
import { getCompany } from "../api/company.api";
import type { CompanyEmployee, CompanyProfile } from "../types/company.type";
import { CompanyOverview } from "./company-overview";
import { CompanyEmployees } from "./company-employees";
import { CompanyWorkspaces } from "./company-workspaces";
import { CompanyDomains } from "./company-domains";
import { CompanyEmployeeSessions } from "./company-employee-sessions";
import { CompanyAuthority } from "./company-authority";
import { CompanyBadge } from "./company-table";

/*
 * This component owns company admission and navigation. Each record section
 * owns its bounded reads and mutations; a roster search cannot reset another
 * section's workspace or determine whose identity is displayed there.
 */
export function CompanyConsole() {
  const { sessionVersion } = useSession();
  return <CompanyConsoleContent key={sessionVersion} />;
}

function CompanyConsoleContent() {
  const { getRequestToken, sessionVersion } = useSession();
  const location = useWorkspaceLocation();
  const requestedSection = location.params?.get("section") ?? "overview";
  const [profile, setProfile] = useState<CompanyProfile | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [sessionEmployee, setSessionEmployee] = useState<
    CompanyEmployee | undefined
  >();
  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    setError(null);
    void Promise.resolve()
      .then(() => getCompany(getRequestToken(), controller.signal))
      .then((result) => {
        if (!controller.signal.aborted) setProfile(result);
      })
      .catch((failure) => {
        if (!controller.signal.aborted) {
          setProfile(null);
          setError(getErrorMessage(failure));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [getRequestToken, sessionVersion, attempt]);
  function changed(message: string) {
    setNotice(message);
    setAttempt((value) => value + 1);
  }
  if (!profile || busy)
    return (
      <section className="workspace-panel space-y-4 p-6">
        {busy ? (
          <p role="status" className="text-sm text-muted">
            Loading company administration…
          </p>
        ) : (
          <>
            <h2 className="workspace-title">
              Company administration unavailable
            </h2>
            <p role="alert" className="text-sm text-muted">
              {error ?? "Company administrator access is required."}
            </p>
            <Button onClick={() => setAttempt((value) => value + 1)}>
              Try again
            </Button>
          </>
        )}
      </section>
    );
  const sections = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "employees", label: "Employees", icon: UsersRound },
    { id: "workspaces", label: "Workspaces", icon: Layers3 },
    { id: "domains", label: "Domains", icon: Globe2 },
    { id: "sessions", label: "Sessions", icon: KeyRound },
    ...(profile.role === "COMPANY_OWNER"
      ? [{ id: "authority", label: "Ownership & roles", icon: ShieldCheck }]
      : []),
  ];
  const section =
    sections.find((item) => item.id === requestedSection)?.id ?? "overview";
  return (
    <div className="space-y-5">
      <header className="workspace-panel flex flex-wrap items-center gap-3 p-4 sm:px-5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-ui bg-primary-soft text-primary">
          <Building2 aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="break-words text-lg font-semibold tracking-tight">
            {profile.company.name}
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Company settings and employee access
          </p>
        </div>
        <CompanyBadge value={profile.role} />
      </header>
      {notice && (
        <p role="status" className="company-notice">
          {notice}
        </p>
      )}
      <div className="company-console-layout">
        <nav
          aria-label="Company administration sections"
          className="flex min-w-0 flex-wrap gap-1.5 xl:sticky xl:top-24 xl:flex-col"
        >
          {sections.map((item) => (
            <Link
              key={item.id}
              href={location.href({
                section: item.id === "overview" ? null : item.id,
              })}
              scroll={false}
              aria-current={section === item.id ? "page" : undefined}
              className={
                "flex min-h-11 items-center gap-2.5 rounded-ui border px-3 py-2 text-sm font-medium transition " +
                (section === item.id
                  ? "border-emerald-200 bg-primary-soft text-primary"
                  : "border-transparent text-muted hover:border-border hover:bg-surface")
              }
            >
              <item.icon aria-hidden="true" className="size-4 shrink-0" />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="company-section-content min-w-0" aria-busy={busy}>
          {section === "overview" && (
            <CompanyOverview profile={profile} onChanged={changed} />
          )}
          {section === "employees" && (
            <CompanyEmployees
              role={profile.role}
              onSessions={(employee) => {
                setSessionEmployee(employee);
                location.update({ section: "sessions" });
              }}
            />
          )}
          {section === "workspaces" && <CompanyWorkspaces />}
          {section === "domains" && (
            <CompanyDomains
              domains={profile.company.domains}
              onChanged={changed}
            />
          )}
          {section === "sessions" && (
            <CompanyEmployeeSessions
              key={sessionEmployee?.id ?? "choose"}
              initialEmployee={sessionEmployee}
              role={profile.role}
            />
          )}
          {section === "authority" && profile.role === "COMPANY_OWNER" && (
            <CompanyAuthority onChanged={changed} />
          )}
        </div>
      </div>
    </div>
  );
}
