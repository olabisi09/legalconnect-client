import { cn } from "@/lib/utils";
import type { ReviewStatus } from "@/types/document";

const REVIEW: Record<ReviewStatus, { label: string; className: string }> = {
  PENDING_REVIEW: {
    label: "Waiting for review",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  },
  ACCEPTED: {
    label: "Accepted",
    className: "border-green-200 bg-green-50 text-green-800",
  },
  REJECTED: {
    label: "Not accepted",
    className: "border-red-200 bg-red-50 text-red-700",
  },
};

/** The firm's review of one of the client's own uploads. */
export function ReviewStatusBadge({
  status,
  className,
}: {
  status: ReviewStatus | null | undefined;
  className?: string;
}) {
  const r = REVIEW[status ?? "PENDING_REVIEW"];
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-[3px] border px-1.5 py-0.5 text-[10.5px] font-medium",
        r.className,
        className,
      )}
    >
      {r.label}
    </span>
  );
}
