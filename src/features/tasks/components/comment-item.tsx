"use client";
import { useConfirm } from "@/components/ui/confirmation-provider";

import { Edit3, Reply, Trash2 } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { useState } from "react";
import { UserAvatar } from "@/features/users/components/user-avatar";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { formatTaskTime } from "../helpers/task-time.helper";
import type { CommentData } from "../types/comment.type";
import { CommentForm } from "./comment-form";
import { CommentAttachments } from "./comment-attachments";

interface CommentItemProps {
  comment: CommentData;
  isOwnComment: boolean;
  canModerate: boolean;
  canWrite: boolean;
  canAttach: boolean;
  accessToken: string;
  taskId: string;
  onUpdate: (id: string, body: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onReply?: () => void;
}

export function CommentItem({
  comment,
  isOwnComment,
  canModerate,
  canWrite,
  canAttach,
  accessToken,
  taskId,
  onUpdate,
  onDelete,
  onReply,
}: CommentItemProps) {
  const confirm = useConfirm();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    if (
      !(await confirm(
        "Delete this comment and its replies and attachments? This cannot be undone.",
      ))
    )
      return;
    setDeleting(true);
    setError(null);
    try {
      await onDelete(comment.id);
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setDeleting(false);
    }
  }
  async function update(body: string) {
    await onUpdate(comment.id, body);
    setEditing(false);
  }

  return (
    <article
      id={"comment-" + comment.id}
      className="scroll-mt-24 rounded-ui border border-border bg-surface p-3"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <UserAvatar
            avatarUrl={comment.author.avatarUrl}
            name={comment.author.name}
            size="sm"
          />
          <div>
            <p className="text-sm font-semibold">{comment.author.name}</p>
            <time dateTime={comment.createdAt} className="text-xs text-muted">
              {formatTaskTime(comment.createdAt)}
              {comment.editedAt ? " (edited)" : ""}
            </time>
          </div>
        </div>
        {canWrite && !editing ? (
          <div className="flex gap-1 text-xs">
            {onReply ? (
              <IconButton
                label="Reply to comment"
                className="size-9 min-h-9"
                onClick={onReply}
              >
                <Reply className="size-4" />
              </IconButton>
            ) : null}
            {isOwnComment ? (
              <IconButton
                label="Edit comment"
                className="size-9 min-h-9"
                onClick={() => setEditing(true)}
              >
                <Edit3 className="size-4" />
              </IconButton>
            ) : null}
            {isOwnComment || canModerate ? (
              <IconButton
                label="Delete comment"
                danger
                className="size-9 min-h-9"
                disabled={deleting}
                onClick={() => void remove()}
              >
                <Trash2 className="size-4" />
              </IconButton>
            ) : null}
          </div>
        ) : null}
      </div>
      {editing && canWrite ? (
        <div className="mt-3">
          <CommentForm
            initialValue={comment.body}
            isEditing
            onSubmit={update}
            onCancel={() => setEditing(false)}
          />
        </div>
      ) : (
        <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
          {comment.body}
        </p>
      )}
      <CommentAttachments
        attachments={comment.attachments}
        accessToken={accessToken}
        taskId={taskId}
        commentId={comment.id}
        canAttach={canAttach}
      />
      {error ? (
        <p role="alert" className="mt-2 text-sm text-rose-700">
          {error}
        </p>
      ) : null}
    </article>
  );
}
