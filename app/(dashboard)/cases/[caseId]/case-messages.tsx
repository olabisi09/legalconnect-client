"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  RiAttachment2,
  RiChat3Line,
  RiCheckDoubleLine,
  RiCloseLine,
  RiFileLine,
  RiSendPlaneLine,
} from "@remixicon/react";

import { CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { DashboardCard } from "@/components/dashboard-card";
import { AppButton } from "@/components/app-button";
import { AppEmpty } from "@/components/app-empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useCaseMessages,
  useMarkMessageRead,
  useSendMessage,
} from "@/hooks/features/use-messages";
import { useCaseDocuments } from "@/hooks/features/use-documents";
import { useRedirectIfRemovedFromCase } from "@/hooks/use-case-access";
import { normalizeApiError } from "@/lib/error";
import { formatDateTimeString } from "@/lib/formatter";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";
import type { ClientMessage } from "@/types/message";
import { DashboardError } from "../../dashboard/dashboard-error";
import { DocumentSheet } from "./document-sheet";

function sendError(err: unknown) {
  const e = normalizeApiError(err);
  if (e.errorCode === "CASE_CLOSED")
    return "This case is closed, so it can't take new messages.";
  if (e.errorCode === "ATTACHMENT_NOT_AVAILABLE")
    return "One of the attached documents isn't available to you any more. Remove it and try again.";
  if (e.status === 403)
    return "Your access to this case lets you read messages but not send them.";
  return e.message;
}

export function CaseMessages({
  caseId,
  caseClosed,
}: {
  caseId: string;
  caseClosed: boolean;
}) {
  const query = useCaseMessages(caseId);
  useRedirectIfRemovedFromCase(query.error);
  const markRead = useMarkMessageRead();
  const [openDocumentId, setOpenDocumentId] = useState<string | null>(null);

  const messages = useMemo(() => {
    const seen = new Set<string>();
    return (query.data?.pages ?? [])
      .flatMap((p) => p.data)
      .filter((m) => (seen.has(m.id) ? false : (seen.add(m.id), true)));
  }, [query.data]);

  // Reads are per client: once shown, mark the firm's messages up to the newest one read.
  const markedUpTo = useRef<string | null>(null);
  const newest = messages.at(-1);
  const hasUnread = messages.some((m) => !m.fromMe && m.senderType === "STAFF" && !m.readAt);
  useEffect(() => {
    if (!newest || !hasUnread || markedUpTo.current === newest.id) return;
    markedUpTo.current = newest.id;
    markRead.mutate({ caseId, upToMessageId: newest.id });
  }, [newest, hasUnread, caseId, markRead]);

  // Keep the newest message in view as messages arrive.
  const bottom = useRef<HTMLDivElement>(null);
  const newestId = newest?.id;
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [newestId]);

  return (
    <DashboardCard>
      <CardContent className="flex flex-col gap-0 p-0">
        <div className="max-h-[32rem] min-h-48 space-y-3 overflow-y-auto px-5 py-4">
          {query.hasPreviousPage ? (
            <div className="text-center">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => query.fetchPreviousPage()}
                disabled={query.isFetchingPreviousPage}
              >
                {query.isFetchingPreviousPage ? "Loading…" : "Show earlier messages"}
              </Button>
            </div>
          ) : null}

          {query.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-14 w-2/3" />
              <Skeleton className="ml-auto h-14 w-1/2" />
            </div>
          ) : query.isError ? (
            <div className="py-6">
              <DashboardError error={query.error} onRetry={() => query.refetch()} />
            </div>
          ) : messages.length === 0 ? (
            <div className="py-6">
              <AppEmpty
                title="No messages yet"
                description="Messages between you and your law firm about this case show up here."
                icon={<RiChat3Line />}
              />
            </div>
          ) : (
            messages.map((m) => (
              <MessageBubble key={m.id} message={m} onOpenDocument={setOpenDocumentId} />
            ))
          )}
          <div ref={bottom} />
        </div>

        <Composer
          caseId={caseId}
          caseClosed={caseClosed}
          onSent={() => query.fetchNextPage()}
        />
      </CardContent>

      <DocumentSheet documentId={openDocumentId} onClose={() => setOpenDocumentId(null)} />
    </DashboardCard>
  );
}

function MessageBubble({
  message: m,
  onOpenDocument,
}: {
  message: ClientMessage;
  onOpenDocument: (id: string) => void;
}) {
  return (
    <div className={cn("flex", m.fromMe ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[85%] rounded-lg border px-3.5 py-2.5 text-[13px]",
          m.fromMe ? "border-primary/20 bg-primary/5" : "bg-lc-paper-warm",
        )}
      >
        <p className="mb-1 text-[11.5px] text-muted-foreground">
          <span className="font-medium text-foreground">
            {m.fromMe ? "You" : m.senderName || "Your law firm"}
          </span>{" "}
          · {formatDateTimeString(m.createdAt)}
        </p>
        <p className="whitespace-pre-wrap break-words leading-relaxed text-foreground">
          {m.body}
        </p>
        {m.attachments?.length ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {m.attachments.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => onOpenDocument(a.id)}
                className="inline-flex items-center gap-1 rounded border bg-background px-2 py-0.5 text-xs hover:bg-muted"
              >
                <RiFileLine className="size-3.5" />
                {a.name}
              </button>
            ))}
          </div>
        ) : null}
        {m.fromMe ? (
          <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            <RiCheckDoubleLine className={cn("size-3.5", m.readAt && "text-primary")} />
            {m.readAt ? `Read by the firm ${formatDateTimeString(m.readAt)}` : "Sent"}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function Composer({
  caseId,
  caseClosed,
  onSent,
}: {
  caseId: string;
  caseClosed: boolean;
  onSent: () => void;
}) {
  const role = useAuthStore((s) => s.user?.role);
  const viewer = role === "VIEWER";
  const send = useSendMessage();
  const [body, setBody] = useState("");
  const [attached, setAttached] = useState<{ id: string; name: string }[]>([]);
  const [error, setError] = useState<string | null>(null);
  // Documents the client can open on this case: shared with them, or their own uploads.
  const docs = useCaseDocuments(caseId, { size: 100 });
  const documents = docs.data?.data ?? [];

  if (viewer || caseClosed) {
    return (
      <p className="border-t px-5 py-3 text-[12.5px] text-muted-foreground">
        {caseClosed
          ? "This case is closed, so it can't take new messages."
          : "You can read messages on this case, but your access doesn't let you send them."}
      </p>
    );
  }

  const submit = () => {
    if (!body.trim()) return;
    setError(null);
    send.mutate(
      {
        caseId,
        body: body.trim(),
        attachmentIds: attached.length ? attached.map((a) => a.id) : undefined,
      },
      {
        onSuccess: () => {
          setBody("");
          setAttached([]);
          onSent();
        },
        onError: (err) => setError(sendError(err)),
      },
    );
  };

  return (
    <div className="space-y-2 border-t px-5 py-3">
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            submit();
          }
        }}
        placeholder="Write to your law firm…"
        aria-label="Message"
        maxLength={10000}
        className="min-h-20"
      />
      {attached.length ? (
        <div className="flex flex-wrap gap-1.5">
          {attached.map((a) => (
            <span
              key={a.id}
              className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs"
            >
              <RiFileLine className="size-3.5" />
              {a.name}
              <button
                type="button"
                aria-label={`Remove ${a.name}`}
                onClick={() => setAttached((list) => list.filter((x) => x.id !== a.id))}
              >
                <RiCloseLine className="size-3.5" />
              </button>
            </span>
          ))}
        </div>
      ) : null}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
      <div className="flex items-center justify-between gap-2">
        <Popover>
          <PopoverTrigger
            render={<Button size="sm" variant="ghost" disabled={!documents.length} />}
          >
            <RiAttachment2 />
            Attach a document
          </PopoverTrigger>
          <PopoverContent align="start" className="w-72 p-2">
            <p className="px-1 pb-2 text-xs text-muted-foreground">
              Documents on this case. To send a new file, upload it on the Documents tab first.
            </p>
            <div className="max-h-64 space-y-0.5 overflow-y-auto">
              {documents.map((d) => {
                const checked = attached.some((a) => a.id === d.id);
                return (
                  <label
                    key={d.id}
                    className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1.5 text-[13px] hover:bg-muted"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(v: boolean) =>
                        setAttached((list) =>
                          v
                            ? list.length >= 10
                              ? list
                              : [...list, { id: d.id, name: d.name }]
                            : list.filter((x) => x.id !== d.id),
                        )
                      }
                    />
                    <span className="truncate">{d.name}</span>
                  </label>
                );
              })}
            </div>
          </PopoverContent>
        </Popover>
        <AppButton
          size="sm"
          loading={send.isPending}
          loadingText="Sending…"
          disabled={!body.trim()}
          onClick={submit}
        >
          <RiSendPlaneLine />
          Send
        </AppButton>
      </div>
      <p className="text-[11px] text-muted-foreground">
        Your law firm&apos;s team on this case is told. Sent messages can&apos;t be edited or
        deleted.
      </p>
    </div>
  );
}
