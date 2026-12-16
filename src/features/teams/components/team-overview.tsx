"use client";
import { useConfirm } from "@/components/ui/confirmation-provider";

import { OwnerLabel } from "@/components/ui/owner-label";

import { Edit3, Loader2, Trash2 } from "lucide-react";
import { useState } from "react";
import { AvatarUploadControl } from "@/features/media/components/avatar-upload-control";
import { getErrorMessage } from "@/lib/http/get-error-message";
import {
  deleteTeam,
  removeTeamAvatar,
  updateTeam,
  updateTeamAvatar,
} from "../api/teams.api";
import type {
  TeamDetailData,
  TeamJoinPolicy,
  TeamVisibility,
} from "../types/team.type";
import { RoleBadge } from "./role-badge";
import { StatusPill, TextField, SelectField } from "./team-workspace-controls";
import {
  teamVisibilityOptions,
  teamJoinPolicyOptions,
} from "../constants/team-options.constants";

export interface TeamOverviewProps {
  accessToken: string;
  canDelete: boolean;
  canEdit: boolean;
  onDeleted: () => void | Promise<void>;
  onUpdated: (team: TeamDetailData) => void;
  team: TeamDetailData;
}

export function TeamOverview({
  accessToken,
  canDelete,
  canEdit,
  onDeleted,
  onUpdated,
  team,
}: TeamOverviewProps) {
  const confirm = useConfirm();
  const [name, setName] = useState(team.name);
  const [description, setDescription] = useState(team.description ?? "");
  const [visibility, setVisibility] = useState<TeamVisibility>(team.visibility);
  const [joinPolicy, setJoinPolicy] = useState<TeamJoinPolicy>(team.joinPolicy);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isAvatarSaving, setIsAvatarSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [avatarMessage, setAvatarMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canEdit) {
      return;
    }

    setIsSaving(true);
    setMessage(null);

    try {
      const response = await updateTeam(accessToken, team.id, {
        name,
        description,
        visibility,
        joinPolicy,
      });
      onUpdated(response.data.team);
      setMessage("Team updated.");
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!canDelete) {
      return;
    }

    const confirmed = await confirm({
      title: "Archive team?",
      description:
        "Team work and chat will become unavailable. The owner can restore this team from the Archived filter.",
      confirmLabel: "Archive team",
    });

    if (!confirmed) {
      return;
    }

    setIsDeleting(true);
    setMessage(null);

    try {
      await deleteTeam(accessToken, team.id);
      await onDeleted();
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleAvatarUpload(file: File) {
    if (!canEdit) {
      return;
    }

    setIsAvatarSaving(true);
    setAvatarMessage(null);

    try {
      const response = await updateTeamAvatar(accessToken, team.id, file);
      onUpdated(response.data.team);
      setAvatarMessage(response.message || "Team avatar updated.");
    } catch (error) {
      setAvatarMessage(getErrorMessage(error));
      throw error;
    } finally {
      setIsAvatarSaving(false);
    }
  }

  async function handleAvatarRemove() {
    if (!canEdit) {
      return;
    }

    setIsAvatarSaving(true);
    setAvatarMessage(null);

    try {
      const response = await removeTeamAvatar(accessToken, team.id);
      onUpdated(response.data.team);
      setAvatarMessage(response.message || "Team avatar removed.");
    } catch (error) {
      setAvatarMessage(getErrorMessage(error));
    } finally {
      setIsAvatarSaving(false);
    }
  }

  return (
    <form
      className="min-w-0 rounded-ui border border-border p-3 sm:p-4"
      onSubmit={handleSubmit}
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-primary">/{team.slug}</p>
          <h3 className="mt-1 truncate text-xl font-semibold text-foreground sm:text-2xl">
            {team.name}
          </h3>
          <p className="mt-1 text-sm text-muted">
            <OwnerLabel>Owned by {team.owner.name}</OwnerLabel> ·{" "}
            {team.membersCount} active members
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusPill value={team.status} />
          <RoleBadge role={team.currentUserRole} />
        </div>
      </div>

      <div className="mt-5">
        <AvatarUploadControl
          avatarUrl={team.avatarUrl}
          disabled={!canEdit || isAvatarSaving}
          message={avatarMessage}
          name={team.name}
          onRemove={handleAvatarRemove}
          onUpload={handleAvatarUpload}
        />
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <TextField
          disabled={!canEdit}
          label="Team name"
          onChange={setName}
          value={name}
        />
        <div className="grid gap-2 sm:grid-cols-2">
          <SelectField
            disabled={!canEdit}
            label="Visibility"
            onChange={(value) => setVisibility(value as TeamVisibility)}
            options={teamVisibilityOptions}
            value={visibility}
          />
          <SelectField
            disabled={!canEdit}
            label="Join policy"
            onChange={(value) => setJoinPolicy(value as TeamJoinPolicy)}
            options={teamJoinPolicyOptions}
            value={joinPolicy}
          />
        </div>
      </div>
      <label className="mt-3 block text-sm font-semibold text-slate-800">
        Description
        <textarea
          className="mt-2 min-h-24 w-full resize-y rounded-ui border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-primary focus:ring-3 focus:ring-primary/15 disabled:bg-surface-muted disabled:text-muted"
          disabled={!canEdit}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="What this team is responsible for"
          value={description}
        />
      </label>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm font-medium text-muted">{message}</p>
        <div className="flex w-full flex-col gap-2 min-[360px]:flex-row min-[360px]:justify-end sm:w-auto">
          {canDelete ? (
            <button
              className="inline-flex h-10 min-w-0 items-center justify-center gap-2 rounded-ui border border-danger/20 bg-surface px-4 text-sm font-semibold text-danger transition hover:bg-danger-surface disabled:cursor-not-allowed disabled:opacity-70"
              disabled={isDeleting || isSaving}
              onClick={() => void handleDelete()}
              type="button"
            >
              {isDeleting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Trash2 className="size-4" />
              )}
              Archive
            </button>
          ) : null}
          {canEdit ? (
            <button
              className="inline-flex h-10 min-w-0 items-center justify-center gap-2 rounded-ui bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-70"
              disabled={isSaving || isDeleting}
              type="submit"
            >
              {isSaving ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Edit3 className="size-4" />
              )}
              Save
            </button>
          ) : null}
        </div>
      </div>
    </form>
  );
}
