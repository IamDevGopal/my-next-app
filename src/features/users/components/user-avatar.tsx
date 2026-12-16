"use client";

import { UserRound } from "lucide-react";
import { PrivateAvatarImage } from "@/features/media/components/private-avatar-image";

interface UserAvatarProps {
  avatarUrl?: string | null;
  name: string;
  size?: "sm" | "md" | "lg" | "xl";
}

const SIZE_CLASSES = {
  xl: "size-24 text-3xl",
  lg: "size-14 text-lg",
  md: "size-11 text-base",
  sm: "size-9 text-sm",
} as const;

const SIZE_PIXELS = {
  xl: 96,
  lg: 56,
  md: 44,
  sm: 36,
} as const;

export function UserAvatar({ avatarUrl, name, size = "md" }: UserAvatarProps) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <PrivateAvatarImage
      avatarUrl={avatarUrl}
      name={name}
      pixels={SIZE_PIXELS[size]}
      className={`${SIZE_CLASSES[size]} shrink-0 rounded-full object-cover`}
      fallback={
        <div
          aria-label={name}
          className={`${SIZE_CLASSES[size]} flex shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-white`}
          role="img"
        >
          {initials || <UserRound className="size-5" />}
        </div>
      }
    />
  );
}
