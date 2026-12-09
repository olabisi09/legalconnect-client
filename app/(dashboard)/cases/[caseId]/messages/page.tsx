import { Suspense } from "react";
import { CaseDetailSkeleton } from "../case-detail";
import { MessagesRedirect } from "./messages-redirect";

/** Message emails link to /cases/{id}/messages: the case's Messages tab. */
export default function CaseMessagesPage({
  params,
}: PageProps<"/cases/[caseId]/messages">) {
  return (
    <Suspense fallback={<CaseDetailSkeleton />}>
      <MessagesRedirect params={params} />
    </Suspense>
  );
}
