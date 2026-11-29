"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  AtSign,
  BriefcaseBusiness,
  Building2,
  Camera,
  CircleAlert,
  CircleCheck,
  Clock3,
  Globe2,
  Languages,
  Link2,
  Loader2,
  MapPin,
  Phone,
  Save,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ComponentPropsWithRef, ReactNode } from "react";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { FormMessage } from "@/features/auth/components/form-message";
import { AvatarUploadControl } from "@/features/media/components/avatar-upload-control";
import { ApiError } from "@/lib/http/api-error";
import { getErrorMessage } from "@/lib/http/get-error-message";
import {
  getCurrentUser,
  removeCurrentUserAvatar,
  updateCurrentUser,
  updateCurrentUserAvatar,
  UsersRequestTimeoutError,
} from "../api/users.api";
import {
  updateCurrentUserSchema,
  type UpdateCurrentUserFormValues,
} from "../schemas/user.schema";
import type { CurrentUserData } from "../types/user.type";

type ProfileFormInputValues = z.input<typeof updateCurrentUserSchema>;

interface ProfileFormProps {
  accessToken: string;
  user: CurrentUserData;
  onUserUpdated: (user: CurrentUserData) => void;
}

function getProfileDefaultValues(
  user: CurrentUserData,
): ProfileFormInputValues {
  return {
    name: user.name,
    username: user.username ?? "",
    bio: user.bio ?? "",
    timezone: user.timezone ?? "",
    headline: user.profile?.headline ?? "",
    location: user.profile?.location ?? "",
    websiteUrl: user.profile?.websiteUrl ?? "",
    company: user.profile?.company ?? "",
    phoneNumber: user.profile?.phoneNumber ?? "",
    locale: user.profile?.locale ?? "",
  };
}

export function ProfileForm({
  accessToken,
  user,
  onUserUpdated,
}: ProfileFormProps) {
  const bioId = useId();
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [formMessageTone, setFormMessageTone] = useState<
    "neutral" | "success" | "danger"
  >("neutral");
  const [avatarMessage, setAvatarMessage] = useState<string | null>(null);
  const [avatarMessageTone, setAvatarMessageTone] = useState<
    "neutral" | "success" | "danger"
  >("neutral");
  const [isAvatarSaving, setIsAvatarSaving] = useState(false);
  const [profileVersion, setProfileVersion] = useState(user.updatedAt);
  const {
    register,
    reset,
    handleSubmit,
    setError,
    formState: { dirtyFields, errors, isDirty, isSubmitting },
  } = useForm<ProfileFormInputValues, unknown, UpdateCurrentUserFormValues>({
    resolver: zodResolver(updateCurrentUserSchema),
    defaultValues: getProfileDefaultValues(user),
  });

  async function onSubmit(values: UpdateCurrentUserFormValues) {
    if (isAvatarSaving) {
      return;
    }

    setFormMessage(null);
    setFormMessageTone("neutral");
    const changedValues = Object.fromEntries(
      Object.entries(values).filter(
        ([field]) => dirtyFields[field as keyof typeof dirtyFields],
      ),
    ) as Partial<UpdateCurrentUserFormValues>;

    try {
      const response = await updateCurrentUser(accessToken, {
        ...changedValues,
        expectedUpdatedAt: profileVersion,
      });
      reset(getProfileDefaultValues(response.data.user));
      setProfileVersion(response.data.user.updatedAt);
      onUserUpdated(response.data.user);
      setFormMessage(response.message || "Profile updated.");
      setFormMessageTone("success");
    } catch (error) {
      if (error instanceof UsersRequestTimeoutError) {
        setFormMessageTone("danger");
        try {
          const latestResponse = await getCurrentUser(accessToken);
          const latestUser = latestResponse.data.user;
          setProfileVersion(latestUser.updatedAt);
          onUserUpdated(latestUser);
          setFormMessage(
            `${error.message} Current profile loaded; your draft is preserved. If the save completes later, review any conflict before retrying.`,
          );
        } catch (refreshError) {
          setFormMessage(
            `${error.message} Current profile could not be reloaded: ${getErrorMessage(refreshError)}`,
          );
        }
        return;
      }

      if (
        error instanceof ApiError &&
        error.code === "USER_USERNAME_ALREADY_EXISTS"
      ) {
        setError("username", {
          type: "server",
          message: "Username is already taken.",
        });
        return;
      }

      if (error instanceof ApiError && error.code === "USER_PROFILE_CONFLICT") {
        setFormMessageTone("neutral");
        try {
          const latestResponse = await getCurrentUser(accessToken);
          const latestUser = latestResponse.data.user;
          setProfileVersion(latestUser.updatedAt);
          onUserUpdated(latestUser);
          setFormMessage(
            "Profile changed elsewhere. Your draft is preserved; review it and save again.",
          );
        } catch (refreshError) {
          setFormMessage(getErrorMessage(refreshError));
          setFormMessageTone("danger");
        }
        return;
      }

      setFormMessage(getErrorMessage(error));
      setFormMessageTone("danger");
    }
  }

  async function onAvatarUpload(file: File) {
    setAvatarMessage(null);
    setAvatarMessageTone("neutral");
    setIsAvatarSaving(true);

    try {
      const response = await updateCurrentUserAvatar(accessToken, file);
      setProfileVersion(response.data.user.updatedAt);
      onUserUpdated(response.data.user);
      setAvatarMessage(response.message || "Avatar updated.");
      setAvatarMessageTone("success");
    } catch (error) {
      if (error instanceof UsersRequestTimeoutError) {
        setAvatarMessageTone("danger");
        try {
          const latestResponse = await getCurrentUser(accessToken);
          setProfileVersion(latestResponse.data.user.updatedAt);
          onUserUpdated(latestResponse.data.user);
          setAvatarMessage(
            `${error.message} Current avatar loaded; it may still change if the upload finishes later.`,
          );
        } catch (refreshError) {
          setAvatarMessage(
            `${error.message} Current avatar could not be reloaded: ${getErrorMessage(refreshError)}`,
          );
        }
      } else {
        setAvatarMessage(getErrorMessage(error));
        setAvatarMessageTone("danger");
      }
      throw error;
    } finally {
      setIsAvatarSaving(false);
    }
  }

  async function onAvatarRemove() {
    setAvatarMessage(null);
    setAvatarMessageTone("neutral");
    setIsAvatarSaving(true);

    try {
      const response = await removeCurrentUserAvatar(accessToken);
      setProfileVersion(response.data.user.updatedAt);
      onUserUpdated(response.data.user);
      setAvatarMessage(response.message || "Avatar removed.");
      setAvatarMessageTone("success");
    } catch (error) {
      if (error instanceof UsersRequestTimeoutError) {
        setAvatarMessageTone("danger");
        try {
          const latestResponse = await getCurrentUser(accessToken);
          setProfileVersion(latestResponse.data.user.updatedAt);
          onUserUpdated(latestResponse.data.user);
          setAvatarMessage(
            `${error.message} Current avatar loaded; it may still change if removal finishes later.`,
          );
        } catch (refreshError) {
          setAvatarMessage(
            `${error.message} Current avatar could not be reloaded: ${getErrorMessage(refreshError)}`,
          );
        }
      } else {
        setAvatarMessage(getErrorMessage(error));
        setAvatarMessageTone("danger");
      }
    } finally {
      setIsAvatarSaving(false);
    }
  }

  return (
    <div className="profile-form-layout min-w-0">
      <section
        className="border-b border-border bg-surface-muted/30 px-5 py-6 sm:px-7"
        aria-label="Profile photo"
      >
        <div className="mb-5 flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <Camera aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold">Profile photo</h3>
            <p className="mt-1 text-xs leading-5 text-muted">
              A familiar face makes collaboration more personal.
            </p>
          </div>
        </div>
        <AvatarUploadControl
          avatarUrl={user.avatarUrl}
          size="lg"
          busy={isAvatarSaving}
          disabled={isAvatarSaving || isSubmitting}
          message={avatarMessage}
          messageTone={avatarMessageTone}
          name={user.name}
          onRemove={onAvatarRemove}
          onUpload={onAvatarUpload}
        />
        <p className="mt-3 text-xs leading-5 text-muted">
          Photo changes save immediately, separately from your profile details.
        </p>
      </section>

      <form noValidate onSubmit={handleSubmit(onSubmit)}>
        <fieldset className="min-w-0 border-0 p-0" disabled={isSubmitting}>
          <div className="divide-y divide-border px-5 sm:px-7">
            <ProfileSection
              icon={UserRound}
              title="Personal details"
              description="How you introduce yourself to your teammates."
            >
              <ProfileInput
                icon={UserRound}
                error={errors.name?.message}
                label="Full name"
                autoComplete="name"
                maxLength={120}
                placeholder="Your full name"
                {...register("name")}
              />
              <ProfileInput
                icon={AtSign}
                error={errors.username?.message}
                label="Username"
                autoComplete="nickname"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={40}
                placeholder="your_username"
                hint="3–40 characters: lowercase letters, numbers or underscores."
                {...register("username")}
              />
              <div className="col-span-full min-w-0">
                <label className="workspace-control-label" htmlFor={bioId}>
                  About you
                </label>
                <textarea
                  id={bioId}
                  aria-describedby={`${bioId}-hint${errors.bio?.message ? ` ${bioId}-error` : ""}`}
                  aria-invalid={Boolean(errors.bio?.message)}
                  className="workspace-field mt-2 min-h-32 resize-y leading-6"
                  placeholder="A little about your experience, interests and what you enjoy working on…"
                  rows={5}
                  maxLength={500}
                  {...register("bio")}
                />
                <p
                  className="mt-2 text-xs leading-5 text-muted"
                  id={`${bioId}-hint`}
                >
                  A short introduction, up to 500 characters.
                </p>
                {errors.bio?.message ? (
                  <p
                    className="mt-1 text-xs font-medium text-danger"
                    id={`${bioId}-error`}
                    role="alert"
                  >
                    {errors.bio.message}
                  </p>
                ) : null}
              </div>
            </ProfileSection>

            <ProfileSection
              icon={BriefcaseBusiness}
              title="Work & background"
              description="Give your collaborators a little context about your work."
            >
              <ProfileInput
                icon={BriefcaseBusiness}
                error={errors.headline?.message}
                label="Headline"
                maxLength={160}
                placeholder="e.g. Product designer"
                hint="Your role, specialty or a short professional introduction."
                {...register("headline")}
              />
              <ProfileInput
                icon={Building2}
                error={errors.company?.message}
                label="Company"
                autoComplete="organization"
                maxLength={160}
                placeholder="Where you work"
                {...register("company")}
              />
              <ProfileInput
                icon={MapPin}
                error={errors.location?.message}
                label="Location"
                maxLength={120}
                placeholder="City, country"
                {...register("location")}
              />
              <ProfileInput
                icon={Link2}
                error={errors.websiteUrl?.message}
                label="Website"
                type="url"
                autoComplete="url"
                maxLength={2048}
                placeholder="https://your-website.com"
                {...register("websiteUrl")}
              />
            </ProfileSection>

            <ProfileSection
              icon={Globe2}
              title="Contact & preferences"
              description="Your contact number, timezone and language preferences."
            >
              <ProfileInput
                icon={Phone}
                error={errors.phoneNumber?.message}
                label="Phone number"
                type="tel"
                autoComplete="tel"
                maxLength={32}
                placeholder="+91 98765 43210"
                {...register("phoneNumber")}
              />
              <ProfileInput
                icon={Clock3}
                error={errors.timezone?.message}
                label="Timezone"
                maxLength={64}
                placeholder="Asia/Kolkata"
                hint="For example, Asia/Kolkata or Europe/London."
                {...register("timezone")}
              />
              <ProfileInput
                icon={Languages}
                error={errors.locale?.message}
                label="Language & region"
                maxLength={32}
                placeholder="en-IN"
                hint="A language and region tag, for example en-IN or en-US."
                {...register("locale")}
              />
            </ProfileSection>
          </div>

          {formMessage ? (
            <div className="px-5 pb-5 sm:px-7">
              <FormMessage tone={formMessageTone}>{formMessage}</FormMessage>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-b-2xl border-t border-border bg-surface-muted/40 px-5 py-4 sm:px-7">
            <p
              className="flex min-w-0 items-center gap-2 text-xs font-medium text-muted"
              role="status"
            >
              {isSubmitting || isAvatarSaving ? (
                <Loader2
                  aria-hidden="true"
                  className="size-4 shrink-0 animate-spin text-primary"
                />
              ) : isDirty ? (
                <CircleAlert
                  aria-hidden="true"
                  className="size-4 shrink-0 text-amber-600"
                />
              ) : (
                <CircleCheck
                  aria-hidden="true"
                  className="size-4 shrink-0 text-primary"
                />
              )}
              {isSubmitting
                ? "Saving your changes…"
                : isAvatarSaving
                  ? "Updating your photo…"
                  : isDirty
                    ? "You have unsaved changes"
                    : "No unsaved changes"}
            </p>
            <Button
              variant="primary"
              className="w-full sm:w-auto"
              disabled={isSubmitting || isAvatarSaving || !isDirty}
              type="submit"
            >
              <Save aria-hidden="true" className="size-5" />
              {isSubmitting ? "Saving changes…" : "Save changes"}
            </Button>
          </div>
        </fieldset>
      </form>
    </div>
  );
}

function ProfileSection({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <fieldset className="min-w-0 border-0 py-6">
      <legend className="float-left mb-5 w-full p-0">
        <span className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-primary">
            <Icon aria-hidden="true" className="size-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold">{title}</span>
            <span className="mt-1 block text-xs leading-5 text-muted">
              {description}
            </span>
          </span>
        </span>
      </legend>
      <div className="profile-fields-grid clear-both min-w-0">{children}</div>
    </fieldset>
  );
}

interface ProfileInputProps extends ComponentPropsWithRef<"input"> {
  error?: string;
  hint?: string;
  icon?: LucideIcon;
  label: string;
}

function ProfileInput({
  error,
  hint,
  icon: Icon,
  label,
  ...props
}: ProfileInputProps) {
  const generatedId = useId();
  const inputId = props.id ?? generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;
  const descriptions = [
    props["aria-describedby"],
    hint ? hintId : null,
    error ? errorId : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="min-w-0">
      <label className="workspace-control-label" htmlFor={inputId}>
        {label}
      </label>
      <div className="relative mt-2">
        {Icon ? (
          <Icon
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-3 size-5 text-primary"
          />
        ) : null}
        <input
          {...props}
          id={inputId}
          className={`workspace-field ${Icon ? "pl-10" : ""} ${error ? "border-rose-300" : ""} ${props.className ?? ""}`}
          aria-describedby={descriptions || undefined}
          aria-invalid={Boolean(error)}
        />
      </div>
      {hint ? (
        <p className="mt-2 text-xs leading-5 text-muted" id={hintId}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          className="mt-1 text-xs font-medium text-danger"
          id={errorId}
          role="alert"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
