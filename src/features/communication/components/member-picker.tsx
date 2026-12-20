"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/features/auth/providers/session-provider";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { communicationDirectory } from "../api/communication.api";
import type {
  CommunicationContext,
  DirectoryMember,
} from "../types/communication.type";

export function MemberPicker({
  context,
  selected,
  onChange,
  limit = 25,
}: {
  context: CommunicationContext;
  selected: DirectoryMember[];
  onChange: (members: DirectoryMember[]) => void;
  limit?: number;
}) {
  const { getRequestToken, currentUser } = useSession();
  const [search, setSearch] = useState("");
  const [members, setMembers] = useState<DirectoryMember[]>([]);
  const [after, setAfter] = useState<string>();
  const [next, setNext] = useState<string>();
  const [error, setError] = useState<string | null>(null);
  const { workspaceId, companyId, teamId } = context;
  useEffect(() => {
    if (!workspaceId && !companyId) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void communicationDirectory(
        getRequestToken(),
        { workspaceId, companyId, teamId },
        search,
        after,
        controller.signal,
      )
        .then((r) => {
          if (controller.signal.aborted) return;
          setMembers(r.users.filter((u) => u.id !== currentUser.id));
          setNext(r.users.length === 50 ? r.users.at(-1)?.id : undefined);
          setError(null);
        })
        .catch((e: unknown) => {
          if (!controller.signal.aborted) setError(getErrorMessage(e));
        });
    }, 250);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [
    after,
    companyId,
    currentUser.id,
    getRequestToken,
    search,
    teamId,
    workspaceId,
  ]);
  return (
    <fieldset className="space-y-3 rounded-ui border border-border p-4">
      <legend className="px-1 text-sm font-semibold">
        Invite members ({selected.length}/{limit})
      </legend>
      <label className="block text-sm">
        Find by name
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setAfter(undefined);
          }}
          className="mt-1 w-full rounded-ui border border-border bg-surface p-2"
          placeholder="Search eligible members"
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {selected.map((u) => (
          <span
            className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-sm text-primary"
            key={u.id}
          >
            {u.name}
            <button
              type="button"
              aria-label={`Remove ${u.name}`}
              className="rounded-full p-1 hover:bg-surface focus-visible:outline focus-visible:outline-2"
              onClick={() => onChange(selected.filter((v) => v.id !== u.id))}
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </span>
        ))}
      </div>
      <div className="max-h-48 space-y-2 overflow-y-auto">
        {members.map((u) => (
          <label key={u.id} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={selected.some((v) => v.id === u.id)}
              disabled={
                !selected.some((v) => v.id === u.id) && selected.length >= limit
              }
              onChange={(e) =>
                onChange(
                  e.target.checked
                    ? [...selected, u]
                    : selected.filter((v) => v.id !== u.id),
                )
              }
            />
            {u.name}
          </label>
        ))}
      </div>
      {!members.length && !error && (
        <p className="text-sm text-muted">No matching members.</p>
      )}
      <div className="flex gap-2">
        {after && (
          <Button onClick={() => setAfter(undefined)}>First page</Button>
        )}
        {next && <Button onClick={() => setAfter(next)}>Next members</Button>}
      </div>
    </fieldset>
  );
}
