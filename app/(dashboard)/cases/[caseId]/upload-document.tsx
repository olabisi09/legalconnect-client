"use client";

import { useRef, useState } from "react";
import { RiUploadCloud2Line } from "@remixicon/react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AppButton } from "@/components/app-button";
import { useUploadDocument, useUploadRules } from "@/hooks/features/use-documents";
import { normalizeApiError } from "@/lib/error";
import { formatBytes } from "@/lib/formatter";
import type { UploadRules } from "@/types/document";

/** Checked before sending, so a wrong file is caught without waiting for the upload. */
function fileProblem(file: File, rules: UploadRules | undefined): string | null {
  if (file.size === 0) return "This file is empty.";
  if (!rules) return null;
  if (file.size > rules.maxSizeBytes)
    return `This file is ${formatBytes(file.size)}. The largest you can upload is ${formatBytes(rules.maxSizeBytes)}.`;
  const ext = file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase() : "";
  const allowed = rules.allowedExtensions.map((e) => e.toLowerCase());
  if (allowed.length && !allowed.includes(ext))
    return `${ext ? `.${ext} files` : "Files without an extension"} can't be uploaded. Allowed: ${allowed.join(", ")}.`;
  return null;
}

function uploadError(err: unknown) {
  const e = normalizeApiError(err);
  switch (e.errorCode) {
    case "FILE_TYPE_NOT_ALLOWED":
      return "This type of file can't be uploaded.";
    case "FILE_TOO_LARGE":
      return "This file is too large.";
    case "INVALID_FILE":
      return "This file is empty.";
    case "CASE_CLOSED":
      return "This case is closed, so it can't take new documents.";
  }
  if (e.status === 403) return "Your access to this case doesn't let you upload documents.";
  return e.message;
}

export function UploadDocumentButton({ caseId }: { caseId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        <RiUploadCloud2Line />
        Upload a document
      </Button>
      <UploadDocumentDialog
        key={open ? "open" : "closed"}
        caseId={caseId}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}

function UploadDocumentDialog({
  caseId,
  open,
  onOpenChange,
}: {
  caseId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const rules = useUploadRules(open);
  const upload = useUploadDocument();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const problem = file ? fileProblem(file, rules.data) : null;
  const accept = rules.data?.allowedExtensions.map((e) => `.${e}`).join(",");

  const submit = () => {
    if (!file || problem) return;
    setError(null);
    upload.mutate(
      {
        caseId,
        file,
        title: title.trim() || undefined,
        description: description.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast.success("Uploaded. Your law firm will review it.");
          onOpenChange(false);
        },
        onError: (err) => setError(uploadError(err)),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Upload a document</DialogTitle>
          <DialogDescription>
            Your law firm&apos;s team on this case is told and reviews it. You&apos;ll see
            whether they accept it.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="upload-file">File</Label>
            <Input
              id="upload-file"
              ref={input}
              type="file"
              accept={accept}
              onChange={(e) => {
                setError(null);
                setFile(e.target.files?.[0] ?? null);
              }}
            />
            {rules.data ? (
              <p className="text-[11.5px] text-muted-foreground">
                Up to {formatBytes(rules.data.maxSizeBytes)}:{" "}
                {rules.data.allowedExtensions.join(", ")}.
              </p>
            ) : null}
            {problem ? <p className="text-xs text-destructive">{problem}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="upload-title">Name (optional)</Label>
            <Input
              id="upload-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={file?.name ?? "Uses the file's name"}
              maxLength={255}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="upload-description">Note for your law firm (optional)</Label>
            <Textarea
              id="upload-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1000}
            />
          </div>
          {error ? (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </p>
          ) : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={upload.isPending}>
            Cancel
          </Button>
          <AppButton
            loading={upload.isPending}
            loadingText="Uploading…"
            disabled={!file || !!problem}
            onClick={submit}
          >
            Upload
          </AppButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
