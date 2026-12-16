"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "@/features/auth/providers/session-provider";
import { requestApiBlob } from "@/lib/http/api-blob-client";

/* Persisted avatar URLs identify an asset; never fetch them as public capabilities. */
export function usePrivateAvatar(avatarUrl?: string | null) {
  const { getRequestToken, sessionVersion } = useSession();
  const pathname = usePathname();
  const workspaceId = /^\/dashboard\/workspaces\/([a-f0-9-]{36})(?:\/|$)/i.exec(
    pathname ?? "",
  )?.[1];
  const filename = /\/([a-f0-9-]{36}\.(?:jpg|png|webp))$/i.exec(
    avatarUrl ?? "",
  )?.[1];
  const key = `${sessionVersion}:${workspaceId ?? "self"}:${filename ?? ""}`;
  const [image, setImage] = useState<{ key: string; url: string } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl: string | undefined;
    if (filename) {
      const path = workspaceId
        ? `/workspaces/${workspaceId}/media/assets/${filename}`
        : `/users/me/avatar/${filename}`;
      void requestApiBlob(path, getRequestToken(), 10000, controller.signal)
        .then((blob) => {
          if (controller.signal.aborted) return;
          objectUrl = URL.createObjectURL(blob);
          setImage({ key, url: objectUrl });
        })
        .catch(() => {
          if (!controller.signal.aborted) setImage(null);
        });
    }
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [filename, workspaceId, key, getRequestToken]);
  return image?.key === key ? image.url : null;
}
