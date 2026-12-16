"use client";

import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import Link from "next/link";
import { IconButton } from "@/components/ui/icon-button";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  SIGN_OUT_NOTICE_EVENT,
  takeSignOutNotice,
} from "../services/session-actions";
import { useForm } from "react-hook-form";
import { login } from "../api/auth.api";
import { loginSchema } from "../schemas/auth.schema";
import type { LoginFormValues } from "../types/auth.type";
import { getAuthSessionVersion, storeAuthTokens } from "../utils/auth-storage";
import { FormField } from "./form-field";
import { FormMessage, type FormFeedback } from "./form-message";
import { SubmitButton } from "./submit-button";
import { getErrorMessage } from "@/lib/http/get-error-message";

/**
 * Only dashboard destinations on this origin are valid post-login targets.
 * URL normalization also rejects traversal out of that allowed area.
 */
function getLoginDestination(next: string | null): string {
  if (!next?.startsWith("/") || next.startsWith("//")) return "/dashboard";
  try {
    const destination = new URL(next, window.location.origin);
    if (
      destination.origin === window.location.origin &&
      (destination.pathname === "/dashboard" ||
        destination.pathname.startsWith("/dashboard/"))
    ) {
      return `${destination.pathname}${destination.search}${destination.hash}`;
    }
  } catch {
    return "/dashboard";
  }
  return "/dashboard";
}

export function LoginForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const searchParams = useSearchParams();
  const [feedback, setFeedback] = useState<FormFeedback | null>(null);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    const showNotice = () => {
      const notice = takeSignOutNotice();
      if (notice) setFeedback({ message: notice, tone: "neutral" });
    };
    showNotice();
    window.addEventListener(SIGN_OUT_NOTICE_EVENT, showNotice);
    return () => {
      mounted.current = false;
      window.removeEventListener(SIGN_OUT_NOTICE_EVENT, showNotice);
    };
  }, []);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function onSubmit(values: LoginFormValues) {
    const sessionVersion = getAuthSessionVersion();
    setFeedback(null);
    try {
      const response = await login(values);
      /**
       * Leaving this page or signing in elsewhere while the request waits
       * must not let a stale response replace the browser's newer login.
       */
      if (!mounted.current || getAuthSessionVersion() !== sessionVersion)
        return;
      storeAuthTokens({
        accessToken: response.data.accessToken,
        refreshToken: response.data.refreshToken,
      });
      setFeedback({
        message:
          response.message || `Welcome back, ${response.data.user.name}.`,
        tone: "success",
      });
      router.replace(getLoginDestination(searchParams?.get("next") ?? null));
    } catch (error) {
      if (!mounted.current || getAuthSessionVersion() !== sessionVersion)
        return;
      setFeedback({ message: getErrorMessage(error), tone: "danger" });
    }
  }

  return (
    <form className="space-y-5" noValidate onSubmit={handleSubmit(onSubmit)}>
      <div className="relative">
        <Mail
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-[2.65rem] size-4 text-slate-400"
        />
        <FormField
          className="pl-10"
          error={errors.email?.message}
          id="email"
          label="Email"
          placeholder="you@example.com"
          type="email"
          autoComplete="username"
          disabled={isSubmitting}
          required
          {...register("email")}
        />
      </div>
      <div className="relative">
        <LockKeyhole
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-[2.65rem] size-4 text-slate-400"
        />
        <FormField
          className="pl-10 pr-12"
          error={errors.password?.message}
          id="password"
          label="Password"
          placeholder="Enter your password"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          disabled={isSubmitting}
          required
          {...register("password")}
        />
        <IconButton
          label={showPassword ? "Hide password" : "Show password"}
          aria-pressed={showPassword}
          className="absolute right-1 top-7"
          disabled={isSubmitting}
          onClick={() => setShowPassword((value) => !value)}
        >
          {showPassword ? (
            <EyeOff className="size-4" />
          ) : (
            <Eye className="size-4" />
          )}
        </IconButton>
      </div>
      <div className="flex justify-end">
        <Link
          href="/forgot-password"
          className="text-sm font-medium text-primary hover:underline"
        >
          Forgot password?
        </Link>
      </div>
      <FormMessage tone={feedback?.tone}>{feedback?.message}</FormMessage>
      <SubmitButton isSubmitting={isSubmitting}>Sign in</SubmitButton>
      <p className="border-t border-border pt-5 text-center text-sm text-muted">
        New to Cohespace?{" "}
        <Link
          href="/register"
          className="font-semibold text-primary hover:underline"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}
