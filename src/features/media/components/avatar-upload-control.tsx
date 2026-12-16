"use client";

import { ImageIcon, Trash2, Upload } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { FormMessage } from "@/features/auth/components/form-message";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirmation-provider";
import { AVATAR_UPLOAD_RULES } from "../types/media.type";
import { usePrivateAvatar } from "../hooks/use-private-avatar";
import {
  createImagePreviewUrl,
  validateAvatarImage,
} from "../utils/image-preview";

interface AvatarUploadControlProps {
  avatarUrl: string | null;
  busy?: boolean;
  disabled?: boolean;
  message?: string | null;
  messageTone?: "neutral" | "success" | "danger";
  name: string;
  size?: "md" | "lg";
  onRemove: () => Promise<void>;
  onUpload: (file: File) => Promise<void>;
}

export function AvatarUploadControl({
  avatarUrl,
  busy = false,
  disabled = false,
  message,
  messageTone = "neutral",
  name,
  size = "md",
  onRemove,
  onUpload,
}: AvatarUploadControlProps) {
  const confirm = useConfirm();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const privateUrl = usePrivateAvatar(avatarUrl);
  const displayUrl = previewUrl ?? privateUrl;
  const errorId = `${inputId}-error`;
  const messageId = `${inputId}-message`;
  const hintId = `${inputId}-hint`;
  const feedbackIds = [
    hintId,
    localError ? errorId : null,
    message ? messageId : null,
  ]
    .filter(Boolean)
    .join(" ");

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    const validationError = validateAvatarImage(file);

    if (validationError) {
      setLocalError(validationError);
      event.target.value = "";
      return;
    }

    const nextPreviewUrl = createImagePreviewUrl(file);

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setLocalError(null);
    setPreviewUrl(nextPreviewUrl);

    try {
      await onUpload(file);
    } catch {
      setPreviewUrl(null);
    } finally {
      event.target.value = "";
    }
  }

  async function handleRemove() {
    if (
      !(await confirm({
        title: "Remove photo?",
        description:
          "Your initials will appear in place of this photo. You can upload a new photo later.",
        confirmLabel: "Remove photo",
      }))
    )
      return;
    setLocalError(null);

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }

    await onRemove();
  }

  return (
    <section className="avatar-upload-control space-y-3">
      <div
        className={
          size === "lg"
            ? "avatar-upload-panel"
            : "flex flex-wrap items-center gap-3"
        }
      >
        <div
          aria-label={name}
          className={`flex shrink-0 items-center justify-center bg-primary bg-cover bg-center font-semibold text-white shadow-sm ${size === "lg" ? "avatar-upload-image rounded-full text-4xl ring-4 ring-white" : "size-16 rounded-full text-lg"}`}
          role="img"
          style={
            displayUrl ? { backgroundImage: `url("${displayUrl}")` } : undefined
          }
        >
          {displayUrl
            ? null
            : getInitials(name) || <ImageIcon className="size-6" />}
        </div>

        <div
          className={
            size === "lg"
              ? "avatar-upload-actions min-w-0"
              : "min-w-0 flex-[1_1_13rem] space-y-3"
          }
        >
          <input
            ref={inputRef}
            accept="image/jpeg,image/png,image/webp"
            aria-label="Choose avatar image"
            aria-describedby={feedbackIds || undefined}
            aria-invalid={Boolean(localError)}
            className="sr-only"
            disabled={disabled}
            id={inputId}
            onChange={handleFileChange}
            type="file"
          />
          <div
            className={
              size === "lg" ? "avatar-upload-buttons" : "flex flex-wrap gap-2"
            }
          >
            <Button
              variant={size === "lg" ? "primary" : "secondary"}
              className={size === "lg" ? "min-h-11 min-w-0 w-full" : ""}
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              type="button"
            >
              <Upload aria-hidden="true" className="size-5" />
              {busy ? "Uploading…" : "Upload photo"}
            </Button>
            <Button
              variant="danger"
              className={size === "lg" ? "min-h-11 min-w-0 w-full" : ""}
              disabled={disabled || !avatarUrl}
              onClick={handleRemove}
              type="button"
            >
              <Trash2 aria-hidden="true" className="size-5" />
              Remove
            </Button>
          </div>
          <p className="text-xs leading-5 text-muted" id={hintId}>
            JPEG, PNG or WebP. Max{" "}
            {AVATAR_UPLOAD_RULES.maxFileSizeBytes / (1024 * 1024)} MB.
          </p>
        </div>
      </div>

      {localError ? (
        <div id={errorId}>
          <FormMessage tone="danger">{localError}</FormMessage>
        </div>
      ) : null}
      {message ? (
        <div id={messageId}>
          <FormMessage tone={messageTone}>{message}</FormMessage>
        </div>
      ) : null}
    </section>
  );
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}
