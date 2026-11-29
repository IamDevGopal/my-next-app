"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CalendarDays,
  CircleCheck,
  Globe2,
  KeyRound,
  Mail,
  MapPin,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useSession } from "@/features/auth/providers/session-provider";
import { UserAvatar } from "./user-avatar";
import { WorkspaceIntro } from "@/components/ui/workspace-intro";
import { ProfileForm } from "./profile-form";

export function ProfileScreen() {
  const {
    accessToken,
    currentUser: user,
    updateCurrentUser: setUser,
  } = useSession();
  return (
    <div className="min-w-0 space-y-6">
      <WorkspaceIntro
        artwork="profile"
        eyebrow="Personal account"
        title="Your professional profile"
        description="Put a face to your work. Keep your details up to date so your teammates can get to know you."
      >
        <span
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-medium ${user.isEmailVerified ? "border-emerald-200 bg-white/80 text-primary" : "border-amber-200 bg-amber-50 text-amber-800"}`}
        >
          {user.isEmailVerified ? (
            <BadgeCheck aria-hidden="true" className="size-5" />
          ) : (
            <Mail aria-hidden="true" className="size-5" />
          )}
          {user.isEmailVerified ? "Email verified" : "Email not verified"}
        </span>
      </WorkspaceIntro>

      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <section className="workspace-panel min-w-0">
          <header className="flex items-center gap-3 border-b border-border px-5 py-5 sm:px-7">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <UserRound aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-semibold">Edit profile</h2>
              <p className="mt-1 text-xs leading-5 text-muted">
                Your details, photo and personal preferences.
              </p>
            </div>
          </header>
          <ProfileForm
            accessToken={accessToken}
            key={user.id}
            onUserUpdated={setUser}
            user={user}
          />
        </section>

        <aside
          className="min-w-0 space-y-5"
          aria-label="Saved profile and account details"
        >
          <section className="workspace-panel min-w-0 overflow-hidden">
            <div className="border-b border-border bg-primary-soft/60 px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">Teammate preview</h3>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-primary">
                  <CircleCheck aria-hidden="true" className="size-4" />
                  Saved profile
                </span>
              </div>
            </div>
            <div className="p-5">
              <UserAvatar
                avatarUrl={user.avatarUrl}
                name={user.name}
                size="xl"
              />
              <h3 className="mt-4 break-words text-xl font-semibold tracking-tight">
                {user.name}
              </h3>
              {user.username ? (
                <p className="mt-1 break-all text-sm font-medium text-primary">
                  @{user.username}
                </p>
              ) : null}
              <p className="mt-2 break-words text-sm leading-6 text-muted">
                {user.profile?.headline ||
                  "Add a headline to introduce your work."}
              </p>
              {user.bio ? (
                <p className="mt-4 whitespace-pre-wrap break-words border-t border-border pt-4 text-sm leading-6 text-foreground">
                  {user.bio}
                </p>
              ) : null}
              {user.profile?.company || user.profile?.location ? (
                <div className="mt-4 space-y-2.5 border-t border-border pt-4">
                  {user.profile?.company ? (
                    <PreviewDetail
                      icon={Building2}
                      value={user.profile.company}
                    />
                  ) : null}
                  {user.profile?.location ? (
                    <PreviewDetail
                      icon={MapPin}
                      value={user.profile.location}
                    />
                  ) : null}
                </div>
              ) : null}
            </div>
            <p className="border-t border-border bg-surface-muted/50 px-5 py-3 text-xs leading-5 text-muted">
              Preview uses your saved information.
            </p>
          </section>

          <section className="workspace-panel min-w-0 p-5">
            <h3 className="text-sm font-semibold">Account details</h3>
            <dl className="mt-4 divide-y divide-border">
              <InfoRow icon={Mail} label="Email address" value={user.email} />
              <InfoRow
                icon={ShieldCheck}
                label="Account status"
                value={user.status.toLowerCase()}
              />
              <InfoRow
                icon={CalendarDays}
                label="Member since"
                value={formatDate(user.createdAt)}
              />
              {user.timezone ? (
                <InfoRow icon={Globe2} label="Timezone" value={user.timezone} />
              ) : null}
            </dl>
            <Link
              href="/dashboard/settings/security"
              className="mt-4 flex min-h-11 items-center gap-2 rounded-lg bg-primary-soft px-3 py-2 text-xs font-semibold text-primary hover:bg-emerald-100"
            >
              <KeyRound aria-hidden="true" className="size-5 shrink-0" />
              <span className="min-w-0 flex-1">
                Password & account security
              </span>
              <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}

function PreviewDetail({
  icon: Icon,
  value,
}: {
  icon: LucideIcon;
  value: string;
}) {
  return (
    <div className="flex min-w-0 items-start gap-2.5 text-xs leading-5 text-muted">
      <Icon
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-primary"
      />
      <span className="min-w-0 break-words">{value}</span>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3 py-3 first:pt-0 last:pb-0">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-primary">
        <Icon aria-hidden="true" className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <dt className="text-[11px] font-medium text-muted">{label}</dt>
        <dd className="mt-1 break-words text-xs font-semibold leading-5 [overflow-wrap:anywhere]">
          {value}
        </dd>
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
