"use client";
import { useState } from "react";
import { Pencil } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { useSession } from "@/features/auth/providers/session-provider";
import { mutateCompany } from "../api/company.api";
import type { CompanyProfile } from "../types/company.type";
import { CompanyActionDialog } from "./company-action-dialog";
import { CompanyOperations } from "./company-operations";
import { CompanyBadge } from "./company-table";

export function CompanyOverview({
  profile,
  onChanged,
}: {
  profile: CompanyProfile;
  onChanged: (message: string) => void;
}) {
  const { getRequestToken } = useSession();
  const [editing, setEditing] = useState(false);
  return (
    <div className="space-y-5">
      <section className="workspace-panel overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold">Company profile</h2>
          <IconButton
            label="Edit company profile"
            onClick={() => setEditing(true)}
          >
            <Pencil aria-hidden="true" className="size-4" />
          </IconButton>
        </header>
        <dl className="company-detail-grid p-5">
          <dt>Company name</dt>
          <dd className="font-semibold">{profile.company.name}</dd>
          <dt>Status</dt>
          <dd>
            <CompanyBadge value={profile.company.status} />
          </dd>
          <dt>Verified domains</dt>
          <dd className="flex flex-wrap gap-2">
            {profile.company.domains.map((domain) => (
              <span
                key={domain.domain}
                className="rounded-ui border border-border bg-surface-muted px-2.5 py-1 text-sm [overflow-wrap:anywhere]"
              >
                {domain.domain}
              </span>
            ))}
          </dd>
        </dl>
      </section>
      <CompanyOperations />
      {editing && (
        <CompanyActionDialog
          title="Edit company profile"
          description="Update your company's display name. Existing domains, employees and workspace ownership stay unchanged."
          submitLabel="Save company name"
          onClose={() => setEditing(false)}
          onCompleted={onChanged}
          submit={(data, signal) =>
            mutateCompany(getRequestToken(), signal, "", "PATCH", {
              name: String(data.get("name")),
            })
          }
        >
          <label className="block text-sm font-medium">
            Company name
            <input
              name="name"
              required
              maxLength={160}
              defaultValue={profile.company.name}
              className="workspace-field mt-2"
            />
          </label>
        </CompanyActionDialog>
      )}
    </div>
  );
}
