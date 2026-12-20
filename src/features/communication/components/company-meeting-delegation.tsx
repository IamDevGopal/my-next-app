"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/features/auth/providers/session-provider";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { communicationRequest } from "../api/communication.api";
import type { DirectoryMember } from "../types/communication.type";
import { MemberPicker } from "./member-picker";
export function CompanyMeetingDelegation({ companyId }: { companyId: string }) {
  const { getRequestToken } = useSession();
  const [selected, setSelected] = useState<DirectoryMember[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function update(enabled: boolean) {
    if (!selected[0] || busy) return;
    setBusy(true);
    try {
      await communicationRequest(getRequestToken(), "/grants", {
        companyId,
        userId: selected[0].id,
        enabled,
      });
      setStatus(enabled ? "Capability granted." : "Capability revoked.");
    } catch (e) {
      setStatus(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-3">
      <MemberPicker
        context={{ companyId }}
        selected={selected}
        onChange={setSelected}
        limit={1}
      />
      <div className="flex gap-3">
        <Button
          disabled={busy || !selected.length}
          onClick={() => void update(true)}
        >
          Grant
        </Button>
        <Button
          disabled={busy || !selected.length}
          onClick={() => void update(false)}
        >
          Revoke
        </Button>
      </div>
      <p role="status" className="text-sm">
        {status}
      </p>
    </div>
  );
}
