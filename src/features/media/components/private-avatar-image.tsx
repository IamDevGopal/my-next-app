"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { usePrivateAvatar } from "../hooks/use-private-avatar";

export function PrivateAvatarImage({
  avatarUrl,
  name,
  pixels,
  className,
  fallback,
}: {
  avatarUrl?: string | null;
  name: string;
  pixels: number;
  className: string;
  fallback: ReactNode;
}) {
  const privateUrl = usePrivateAvatar(avatarUrl);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (!privateUrl || privateUrl === failedUrl) return fallback;
  return (
    <Image
      alt={name}
      className={className}
      height={pixels}
      width={pixels}
      unoptimized
      src={privateUrl}
      onError={() => setFailedUrl(privateUrl)}
    />
  );
}
