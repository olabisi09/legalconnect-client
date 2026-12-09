// Clients see documents the firm shared with the case's clients (CASE_CLIENTS), plus their own uploads.
// Field names follow GET /client/cases/{id}/documents and GET /client/documents/{id}.

export interface ClientDocument {
  id: string;
  caseId: string;
  name: string;
  fileType?: string | null;
  fileSize?: number | null;
  /** Version number, from 1. */
  version?: number | null;
  /** When the firm shared it with the client (list only). */
  sharedAt?: string | null;
  /** Detail only. */
  description?: string | null;
  downloadAvailable?: boolean;
  createdAt?: string;
  updatedAt?: string;
  /** FIRM, or CLIENT for the signed-in client's own upload. */
  source?: "FIRM" | "CLIENT";
  /** The client's own upload: the firm's review. */
  reviewStatus?: ReviewStatus | null;
  /** Why the firm turned it down (REJECTED). */
  reviewReason?: string | null;
}

export type ReviewStatus = "PENDING_REVIEW" | "ACCEPTED" | "REJECTED";

/** GET /client/documents/upload-rules. Extensions come without dots. */
export interface UploadRules {
  allowedExtensions: string[];
  allowedMimeTypes: string[];
  maxSizeBytes: number;
}

export interface UploadDocumentPayload {
  caseId: string;
  file: File;
  title?: string;
  description?: string;
}

export interface DocumentListParams {
  page?: number;
  size?: number;
  fileType?: string;
  search?: string;
}
