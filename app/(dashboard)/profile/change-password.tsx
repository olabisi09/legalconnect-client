"use client";

import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DashboardCard } from "@/components/dashboard-card";
import { FormInput } from "@/components/forms/form-input";
import { AppButton } from "@/components/app-button";
import { useChangePassword } from "@/hooks/features/use-auth";
import { normalizeApiError } from "@/lib/error";

type Values = { currentPassword: string; newPassword: string; confirm: string };

export function ChangePasswordCard() {
  const change = useChangePassword();
  const [problems, setProblems] = useState<string[]>([]);
  const form = useForm<Values>({
    defaultValues: { currentPassword: "", newPassword: "", confirm: "" },
  });

  const onSubmit = async (v: Values) => {
    setProblems([]);
    if (!v.currentPassword) return form.setError("currentPassword", { message: "Required" });
    if (!v.newPassword) return form.setError("newPassword", { message: "Required" });
    if (v.newPassword !== v.confirm) {
      return form.setError("confirm", { message: "The two new passwords don't match" });
    }
    try {
      await change.mutateAsync({ currentPassword: v.currentPassword, newPassword: v.newPassword });
      form.reset();
      toast.success("Password changed. You've been signed out on your other devices.");
    } catch (e) {
      const err = normalizeApiError(e);
      const data = (err.data ?? {}) as { messages?: unknown };
      if (err.errorCode === "INVALID_CURRENT_PASSWORD") {
        form.setError("currentPassword", { message: "That isn't your current password" });
      } else if (err.errorCode === "PASSWORD_REUSED") {
        form.setError("newPassword", { message: "You've used this password before; choose a new one" });
      } else if (err.errorCode === "PASSWORD_POLICY_VIOLATION" && Array.isArray(data.messages)) {
        setProblems(data.messages.map(String));
      } else {
        setProblems([err.message]);
      }
    }
  };

  return (
    <DashboardCard className="lg:col-span-3">
      <FormProvider {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <CardHeader>
            <CardTitle>Password</CardTitle>
            <CardDescription>
              Changing it signs you out on your other devices. You stay signed in here.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid max-w-3xl gap-4 sm:grid-cols-3">
              <FormInput
                name="currentPassword"
                label="Current password"
                type="password"
                autoComplete="current-password"
              />
              <FormInput
                name="newPassword"
                label="New password"
                type="password"
                autoComplete="new-password"
              />
              <FormInput
                name="confirm"
                label="New password again"
                type="password"
                autoComplete="new-password"
              />
            </div>
            {problems.length ? (
              <div className="mt-4 max-w-3xl rounded-[3px] border border-lc-stamp/30 bg-lc-stamp/5 px-4 py-3 text-[13px]">
                <p className="font-medium">The new password doesn&apos;t meet the rules:</p>
                <ul className="mt-1 list-disc pl-5">
                  {problems.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </CardContent>
          <CardFooter className="justify-end rounded-none border-t bg-background">
            <AppButton type="submit" loading={change.isPending} loadingText="Changing…">
              Change password
            </AppButton>
          </CardFooter>
        </form>
      </FormProvider>
    </DashboardCard>
  );
}
