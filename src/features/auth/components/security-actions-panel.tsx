"use client";
import { useConfirm } from "@/components/ui/confirmation-provider";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { getErrorMessage } from "@/lib/http/get-error-message";
import {
  changeAccountPassword,
  signOutAllSessions,
} from "../services/session-actions";
import { changePasswordSchema, logoutAllSchema } from "../schemas/auth.schema";
import { getAuthSessionVersion } from "../utils/auth-storage";
import { FormField } from "./form-field";
import { FormMessage } from "./form-message";
import { PasswordGuidance } from "./password-guidance";
import { SubmitButton } from "./submit-button";

export function SecurityActionsPanel() {
  const confirm = useConfirm();
  const router = useRouter();
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const passwordForm = useForm<z.infer<typeof changePasswordSchema>>({
    resolver: zodResolver(changePasswordSchema),
  });
  const logoutForm = useForm<z.infer<typeof logoutAllSchema>>({
    resolver: zodResolver(logoutAllSchema),
  });
  const newPassword = useWatch({
    control: passwordForm.control,
    name: "newPassword",
    defaultValue: "",
  });
  const busy =
    passwordForm.formState.isSubmitting || logoutForm.formState.isSubmitting;

  async function submitPassword(values: z.infer<typeof changePasswordSchema>) {
    const version = getAuthSessionVersion();
    setPasswordError(null);
    try {
      const result = await changeAccountPassword(
        values.currentPassword,
        values.newPassword,
      );
      passwordForm.reset();
      if (result.sessionCleared) router.replace("/login");
    } catch (error) {
      if (getAuthSessionVersion() === version)
        setPasswordError(getErrorMessage(error));
    }
  }

  async function submitLogout(values: z.infer<typeof logoutAllSchema>) {
    if (!(await confirm("Sign out every device, including this one?"))) return;
    const version = getAuthSessionVersion();
    setLogoutError(null);
    try {
      const result = await signOutAllSessions(values.currentPassword);
      logoutForm.reset();
      if (result.sessionCleared) router.replace("/login");
    } catch (error) {
      if (getAuthSessionVersion() === version)
        setLogoutError(getErrorMessage(error));
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-ui border border-border bg-surface p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-foreground">
          Change password
        </h2>
        <p className="mt-2 text-sm text-muted">
          Changing your password signs out every device, including this one. Use
          8–128 characters.
        </p>
        <form
          className="mt-4 space-y-4"
          noValidate
          onSubmit={passwordForm.handleSubmit(submitPassword)}
        >
          <FormField
            id="change-current-password"
            label="Current password"
            type="password"
            autoComplete="current-password"
            error={passwordForm.formState.errors.currentPassword?.message}
            {...passwordForm.register("currentPassword")}
          />
          <FormField
            id="change-new-password"
            label="New password"
            type="password"
            autoComplete="new-password"
            required
            hint={<PasswordGuidance password={newPassword} />}
            error={passwordForm.formState.errors.newPassword?.message}
            {...passwordForm.register("newPassword")}
          />
          <FormField
            id="change-confirm-password"
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            error={passwordForm.formState.errors.confirmPassword?.message}
            {...passwordForm.register("confirmPassword")}
          />
          <FormMessage tone="danger">{passwordError}</FormMessage>
          <SubmitButton isSubmitting={busy}>
            Change password and sign out
          </SubmitButton>
        </form>
      </section>
      <section className="rounded-ui border border-border bg-surface p-6">
        <h2 className="text-lg font-semibold text-danger">
          Sign out all devices
        </h2>
        <p className="mt-2 text-sm text-muted">
          Enter your current password to end all sessions. You will also be
          signed out here.
        </p>
        <form
          className="mt-4 space-y-4"
          noValidate
          onSubmit={logoutForm.handleSubmit(submitLogout)}
        >
          <FormField
            id="logout-current-password"
            label="Current password"
            type="password"
            autoComplete="current-password"
            error={logoutForm.formState.errors.currentPassword?.message}
            {...logoutForm.register("currentPassword")}
          />
          <FormMessage tone="danger">{logoutError}</FormMessage>
          <SubmitButton isSubmitting={busy}>Sign out all devices</SubmitButton>
        </form>
      </section>
    </div>
  );
}
