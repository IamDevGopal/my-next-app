"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useSession } from "@/features/auth/providers/session-provider";
import { usePresenceSocket } from "../hooks/use-presence-socket";

const PresenceContext = createContext<((userId: string) => boolean) | null>(
  null,
);

export function PresenceProvider({ children }: { children: ReactNode }) {
  const { accessToken } = useSession();
  const { isUserOnline } = usePresenceSocket({ accessToken });
  return (
    <PresenceContext.Provider value={isUserOnline}>
      {children}
    </PresenceContext.Provider>
  );
}

export function useUserPresence() {
  const isUserOnline = useContext(PresenceContext);
  if (!isUserOnline)
    throw new Error("useUserPresence requires a PresenceProvider.");
  return isUserOnline;
}
