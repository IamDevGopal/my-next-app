"use client";
import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import { useSession } from "@/features/auth/providers/session-provider";
import { MeetingCreateDialog } from "../components/meeting-create-dialog";
import type { MeetingCreationOptions } from "../types/communication.type";
const CreationContext = createContext<
  ((options?: MeetingCreationOptions) => void) | null
>(null);
export function useMeetingCreation() {
  const open = useContext(CreationContext);
  if (!open) throw new Error("Meeting creation provider is required.");
  return open;
}
export function MeetingCreationProvider({ children }: { children: ReactNode }) {
  const { sessionVersion } = useSession();
  const [dialog, setDialog] = useState<{
    options: MeetingCreationOptions;
    owner: string;
    id: string;
  } | null>(null);
  const open = useCallback(
    (options: MeetingCreationOptions = {}) =>
      setDialog({ options, owner: sessionVersion, id: crypto.randomUUID() }),
    [sessionVersion],
  );
  return (
    <CreationContext.Provider value={open}>
      {children}
      {dialog?.owner === sessionVersion && (
        <MeetingCreateDialog
          key={dialog.id}
          options={dialog.options}
          onClose={() => setDialog(null)}
        />
      )}
    </CreationContext.Provider>
  );
}
