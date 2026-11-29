"use client";

import {
  CalendarDays,
  CheckCircle2,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useSession } from "@/features/auth/providers/session-provider";
import { ProfileForm } from "./profile-form";

export function ProfileScreen() {
  const {
    accessToken,
    currentUser: user,
    updateCurrentUser: setUser,
  } = useSession();
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-950">
              Edit profile
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              This information powers your public user card and team member
              identity.
            </p>
          </div>
          <div className="flex size-10 items-center justify-center rounded-md bg-emerald-50 text-emerald-700">
            <UserRound className="size-5" />
          </div>
        </div>
        <ProfileForm
          accessToken={accessToken}
          key={user.id}
          onUserUpdated={setUser}
          user={user}
        />
      </section>

      <aside className="space-y-5">
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-semibold text-slate-950">
            Account summary
          </h3>
          <div className="mt-4 space-y-3">
            <InfoRow
              icon={<Mail className="size-4" />}
              label="Email"
              value={user.email}
            />
            <InfoRow
              icon={<ShieldCheck className="size-4" />}
              label="Status"
              value={user.status}
            />
            <InfoRow
              icon={<CheckCircle2 className="size-4" />}
              label="Verified"
              value={user.isEmailVerified ? "Yes" : "No"}
            />
            <InfoRow
              icon={<CalendarDays className="size-4" />}
              label="Joined"
              value={formatDate(user.createdAt)}
            />
          </div>
        </section>
      </aside>
    </div>
  );
}

interface InfoRowProps {
  icon: React.ReactNode;
  label: string;
  value: string;
}

function InfoRow({ icon, label, value }: InfoRowProps) {
  return (
    <div className="flex items-center gap-3 rounded-md bg-slate-50 px-3 py-2.5">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-white text-slate-600">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          {label}
        </p>
        <p className="truncate text-sm font-semibold text-slate-800">{value}</p>
      </div>
    </div>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}
