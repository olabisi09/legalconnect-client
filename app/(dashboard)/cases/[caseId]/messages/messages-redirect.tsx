"use client";

import { use } from "react";
import { redirect } from "next/navigation";

export function MessagesRedirect({
  params,
}: {
  params: Promise<{ caseId: string }>;
}): React.ReactNode {
  const { caseId } = use(params);
  redirect(`/cases/${encodeURIComponent(caseId)}?tab=messages`);
  return null;
}
