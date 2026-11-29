"use client";
import { CreateTeamFormSchema } from "../schemas/team.schema";
import { isUncertainWrite } from "@/lib/http/request-deadline";

import { Loader2, Plus, X } from "lucide-react";
import { useState } from "react";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { createTeam } from "../api/teams.api";
import type {
  TeamDetailData,
  TeamJoinPolicy,
  TeamVisibility,
} from "../types/team.type";
import { TextField, SelectField } from "./team-workspace-controls";
import {
  teamVisibilityOptions,
  teamJoinPolicyOptions,
} from "../constants/team-options.constants";

export interface CreateTeamDialogProps {
  accessToken: string;
  isOpen: boolean;
  onClose: () => void;
  onCreated: (team: TeamDetailData) => void | Promise<void>;
}

export function CreateTeamDialog({
  accessToken,
  isOpen,
  onClose,
  onCreated,
}: CreateTeamDialogProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<TeamVisibility>("PRIVATE");
  const [joinPolicy, setJoinPolicy] =
    useState<TeamJoinPolicy>("INVITE_OR_REQUEST");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [outcomeUnknown, setOutcomeUnknown] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting || outcomeUnknown) return;
    const input = CreateTeamFormSchema.safeParse({
      name,
      description,
      visibility,
      joinPolicy,
    });
    if (!input.success) {
      setMessage(input.error.issues[0]?.message ?? "Team details are invalid.");
      return;
    }

    setIsSubmitting(true);
    setMessage(null);

    try {
      const response = await createTeam(accessToken, input.data);
      setName("");
      setDescription("");
      await onCreated(response.data.team);
    } catch (error) {
      setOutcomeUnknown(isUncertainWrite(error));
      setMessage(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 py-6">
      <form
        className="w-full max-w-2xl rounded-lg bg-white shadow-xl"
        onSubmit={handleSubmit}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-4 py-4 sm:px-5">
          <div>
            <h3 className="text-lg font-semibold text-slate-950">
              Create team
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Set the team identity and joining rules before inviting members.
            </p>
          </div>
          <button
            className="inline-flex size-9 items-center justify-center rounded-md border border-slate-200 text-slate-600 transition hover:bg-slate-50"
            onClick={onClose}
            type="button"
            title="Close"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-4 px-4 py-5 sm:px-5">
          <TextField label="Team name" onChange={setName} value={name} />
          <label className="block text-sm font-semibold text-slate-800">
            Description
            <textarea
              className="mt-2 min-h-24 w-full resize-y rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-3 focus:ring-emerald-100"
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What this team will coordinate"
              value={description}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectField
              label="Visibility"
              onChange={(value) => setVisibility(value as TeamVisibility)}
              options={teamVisibilityOptions}
              value={visibility}
            />
            <SelectField
              label="Join policy"
              onChange={(value) => setJoinPolicy(value as TeamJoinPolicy)}
              options={teamJoinPolicyOptions}
              value={joinPolicy}
            />
          </div>
          {message ? (
            <p className="text-sm font-medium text-rose-600">{message}</p>
          ) : null}
          {outcomeUnknown ? (
            <button
              type="button"
              className="text-sm text-emerald-800 underline"
              onClick={() => window.location.reload()}
            >
              Reload to review teams before retrying
            </button>
          ) : null}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-4 py-4 sm:flex-row sm:justify-end sm:px-5">
          <button
            className="inline-flex h-10 items-center justify-center rounded-md border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
            onClick={onClose}
            type="button"
          >
            Cancel
          </button>
          <button
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-emerald-700 px-4 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-70"
            disabled={isSubmitting || outcomeUnknown}
            type="submit"
          >
            {isSubmitting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Plus className="size-4" />
            )}
            Create team
          </button>
        </div>
      </form>
    </div>
  );
}
