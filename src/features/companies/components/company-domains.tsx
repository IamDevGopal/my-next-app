"use client";
import { IconButton } from "@/components/ui/icon-button";
import { Eye, Plus } from "lucide-react";
import {
  hasTableFilters,
  TableToolbar,
  defaultTableQuery,
} from "@/components/ui/table-controls";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { useSession } from "@/features/auth/providers/session-provider";
import { companyDomainChallenge, mutateCompany } from "../api/company.api";
import { companyDate } from "../helpers/company-display.helper";
import type { CompanyProfile } from "../types/company.type";
import { CompanyActionDialog, CompanyDialog } from "./company-action-dialog";
import {
  CompanyBadge,
  CompanyCell,
  CompanyEmpty,
  CompanyRow,
  CompanyTable,
} from "./company-table";

type Challenge = Awaited<ReturnType<typeof companyDomainChallenge>>;
export function CompanyDomains({
  domains,
  onChanged,
}: {
  domains: CompanyProfile["company"]["domains"];
  onChanged: (message: string) => void;
}) {
  const { getRequestToken } = useSession();
  const [query, setQuery] = useState({
    ...defaultTableQuery,
    sortBy: "domain",
  });
  const visibleDomains = domains
    .filter((domain) =>
      domain.domain.toLowerCase().includes(query.q.toLowerCase()),
    )
    .sort((a, b) => {
      const compared =
        query.sortBy === "domain"
          ? a.domain.localeCompare(b.domain)
          : a.verifiedAt.localeCompare(b.verifiedAt) ||
            a.domain.localeCompare(b.domain);
      return query.sortOrder === "asc" ? compared : -compared;
    });
  const [adding, setAdding] = useState(false);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [details, setDetails] = useState<
    CompanyProfile["company"]["domains"][number] | null
  >(null);
  const [notice, setNotice] = useState<string | null>(null);
  const pendingChallenge = useRef<Challenge | null>(null);
  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="workspace-title">Verified domains</h2>
          <p className="workspace-description">
            Company email domains whose ownership has been verified.
          </p>
        </div>
        <Button variant="primary" onClick={() => setAdding(true)}>
          <Plus className="size-4" />
          Add domain
        </Button>
      </header>
      <TableToolbar
        onRefresh={() => onChanged("")}
        label="Domains"
        value={query}
        onChange={setQuery}
        paginated={false}
        sorts={[
          { value: "domain", label: "Domain" },
          { value: "verifiedAt", label: "Verified on" },
        ]}
      />
      {notice && (
        <p role="status" className="company-notice">
          {notice}
        </p>
      )}
      {visibleDomains.length ? (
        <CompanyTable
          sort={{
            key: query.sortBy,
            direction: query.sortOrder,
            columns: { Domain: "domain", "Verified on": "verifiedAt" },
            onChange: (sortBy, sortOrder) =>
              setQuery((value) => ({ ...value, sortBy, sortOrder })),
          }}
          label="Verified company domains"
          columns={["Domain", "Verification", "Verified on", "Actions"]}
        >
          {visibleDomains.map((domain) => (
            <CompanyRow key={domain.domain}>
              <CompanyCell label="Domain" primary>
                <span className="break-words font-semibold">
                  {domain.domain}
                </span>
              </CompanyCell>
              <CompanyCell label="Verification">
                <CompanyBadge value="VERIFIED" label="Verified" />
              </CompanyCell>
              <CompanyCell label="Verified on">
                <time dateTime={domain.verifiedAt}>
                  {companyDate(domain.verifiedAt)}
                </time>
              </CompanyCell>
              <CompanyCell label="Actions">
                <IconButton
                  label={"View details for " + domain.domain}
                  onClick={() => setDetails(domain)}
                >
                  <Eye aria-hidden="true" className="size-4" />
                </IconButton>
              </CompanyCell>
            </CompanyRow>
          ))}
        </CompanyTable>
      ) : (
        <CompanyEmpty filtered={hasTableFilters(query)}>
          No verified domains yet.
        </CompanyEmpty>
      )}
      {details && (
        <CompanyDialog
          title="Verified domain"
          description={details.domain}
          onClose={() => setDetails(null)}
        >
          <dl className="company-detail-grid">
            <dt>Domain</dt>
            <dd>{details.domain}</dd>
            <dt>Status</dt>
            <dd>
              <CompanyBadge value="VERIFIED" label="Verified" />
            </dd>
            <dt>Verified on</dt>
            <dd>{companyDate(details.verifiedAt)}</dd>
          </dl>
          <p className="mt-5 text-sm leading-6 text-muted">
            This domain belongs to your company. Existing personal accounts are
            not converted or transferred by domain verification.
          </p>
        </CompanyDialog>
      )}
      {adding && (
        <CompanyActionDialog
          title="Add company domain"
          description="Create a DNS verification record for a domain your company controls. The domain is added only after verification."
          submitLabel="Create verification record"
          sensitive
          onClose={() => setAdding(false)}
          onCompleted={() => {
            setChallenge(pendingChallenge.current);
            pendingChallenge.current = null;
          }}
          submit={async (data, signal) => {
            const result = await companyDomainChallenge(
              getRequestToken(),
              signal,
              String(data.get("domain")),
              String(data.get("currentPassword")),
            );
            if (!signal.aborted) pendingChallenge.current = result;
            return "Verification record created.";
          }}
        >
          <label className="block text-sm font-medium">
            Domain
            <input
              name="domain"
              required
              maxLength={253}
              placeholder="company.com"
              className="workspace-field mt-2"
            />
          </label>
        </CompanyActionDialog>
      )}
      {challenge && (
        <CompanyActionDialog
          title="Verify domain ownership"
          description="Add the following TXT record in your domain's DNS settings, then verify it here."
          submitLabel="Verify domain"
          sensitive
          onClose={() => setChallenge(null)}
          onCompleted={(message) => {
            setNotice(message);
            onChanged(message);
          }}
          submit={(data, signal) =>
            mutateCompany(getRequestToken(), signal, "/domains/claim", "POST", {
              proof: challenge.proof,
              currentPassword: String(data.get("currentPassword")),
            })
          }
        >
          <dl className="space-y-4 rounded-ui bg-surface-muted p-4 text-sm">
            <div>
              <dt className="font-semibold">Record type</dt>
              <dd className="mt-1">TXT</dd>
            </div>
            <div>
              <dt className="font-semibold">Record name</dt>
              <dd className="mt-1 break-all select-all font-mono text-xs leading-6">
                {challenge.dnsName}
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Record value</dt>
              <dd className="mt-1 break-all select-all font-mono text-xs leading-6">
                {challenge.dnsValue}
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Verify before</dt>
              <dd className="mt-1">{companyDate(challenge.expiresAt)}</dd>
            </div>
          </dl>
        </CompanyActionDialog>
      )}
    </section>
  );
}
