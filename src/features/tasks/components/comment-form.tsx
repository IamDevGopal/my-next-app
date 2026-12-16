"use client";

import { IconButton } from "@/components/ui/icon-button";

import {
  RefreshCcw,
  Loader2,
  MessageSquarePlus,
  SendHorizonal,
} from "lucide-react";
import { useState } from "react";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { isUncertainWrite } from "@/lib/http/request-deadline";

interface CommentFormProps {
  initialValue?: string;
  isEditing?: boolean;
  onSubmit: (body: string) => Promise<void>;
  onCancel?: () => void;
  onReconcile?: () => Promise<boolean>;
  placeholder?: string;
}

export function CommentForm({
  initialValue = "",
  isEditing = false,
  onSubmit,
  onCancel,
  onReconcile,
  placeholder = "Add a comment...",
}: CommentFormProps) {
  const [body, setBody] = useState(initialValue);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcomeUnknown, setOutcomeUnknown] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmed = body.trim();
    if (!trimmed || isSubmitting || outcomeUnknown) {
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onSubmit(trimmed);
      if (!isEditing) {
        setBody("");
      }
    } catch (err) {
      setOutcomeUnknown(isUncertainWrite(err));
      setError(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="flex flex-col gap-2" onSubmit={handleSubmit}>
      <div className="relative">
        <textarea
          aria-label={isEditing ? "Edit comment" : placeholder}
          maxLength={10000}
          className="min-h-20 w-full resize-y rounded-ui border border-border bg-surface px-3 py-2.5 pr-10 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-3 focus:ring-indigo-100 disabled:bg-surface-muted disabled:text-slate-400"
          disabled={isSubmitting}
          onChange={(event) => setBody(event.target.value)}
          placeholder={placeholder}
          value={body}
        />
        <div className="absolute bottom-3 right-3 text-slate-400">
          <MessageSquarePlus className="size-4" />
        </div>
      </div>

      {error ? (
        <p role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </p>
      ) : null}
      {outcomeUnknown ? (
        <IconButton
          label="Refresh discussion before retrying"
          type="button"
          disabled={isSubmitting}
          onClick={async () => {
            if (!onReconcile) {
              window.location.reload();
              return;
            }
            setIsSubmitting(true);
            try {
              if (!(await onReconcile())) return;
              setOutcomeUnknown(false);
              setError(
                "Discussion refreshed. Check whether your comment was saved before submitting again.",
              );
            } catch (cause) {
              setError(getErrorMessage(cause));
            } finally {
              setIsSubmitting(false);
            }
          }}
        >
          <RefreshCcw aria-hidden="true" className="size-4" />
        </IconButton>
      ) : null}

      <div className="flex items-center justify-end gap-2">
        {onCancel ? (
          <button
            className="inline-flex h-8 items-center justify-center rounded-ui border border-border bg-surface px-3 text-xs font-semibold text-slate-700 transition hover:bg-surface-muted disabled:opacity-70"
            disabled={isSubmitting}
            onClick={onCancel}
            type="button"
          >
            Cancel
          </button>
        ) : null}
        <button
          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-ui bg-primary px-3 text-xs font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-70"
          disabled={isSubmitting || outcomeUnknown || !body.trim()}
          type="submit"
        >
          {isSubmitting ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <SendHorizonal className="size-3.5" />
          )}
          {isEditing ? "Save" : "Comment"}
        </button>
      </div>
    </form>
  );
}
