// Clients only see documents the firm shared with the case's clients (CASE_CLIENTS).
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
}

export interface DocumentListParams {
  page?: number;
  size?: number;
  fileType?: string;
  search?: string;
}
