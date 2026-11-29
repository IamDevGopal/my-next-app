"use client";

import { useSession } from "@/features/auth/providers/session-provider";
import { UserSearchPanel } from "@/features/users/components/user-search-panel";

export default function UserSearchPanelPage() {
  const { accessToken } = useSession();

  return <UserSearchPanel accessToken={accessToken} />;
}
