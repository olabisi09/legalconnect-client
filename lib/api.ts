import { ApiResponse, PagedResponse } from "@/types/shared";
import type {
  Notification,
  NotificationPreferences,
  NotificationPreferencesPatch,
  NotificationTypeInfo,
} from "@/types/notification";
import type { ClientSession } from "@/types/session";
import { apiClient, toPage, unwrap } from "./api-client";
import type { PayLinkKind, PayLinkPayment, PayLinkView } from "@/types/pay";
import type {
  BillingOverview,
  ClientFundingRequest,
  ClientInvoice,
  ClientInvoiceDetail,
  ClientPayment,
  ClientTrustAccount,
  ClientTrustTransaction,
  InvoiceListParams,
} from "@/types/billing";
import {
  CaseListParams,
  ClientCaseDeadline,
  ClientCaseDetail,
  ClientCaseSummary,
} from "@/types/case";
import {
  ClientDocument,
  DocumentListParams,
  UploadDocumentPayload,
  UploadRules,
} from "@/types/document";
import type { ClientProceeding } from "@/types/proceeding";
import type {
  ClientMessage,
  ClientMessageCursor,
  ClientMessagePage,
  UnreadMessages,
} from "@/types/message";
import { CalendarEvent, CalendarParams } from "@/types/calendar";
import { getFileNameFromContentDispositionHeader } from "./download";
import {
  AuthResponse,
  LoginPayload,
  RegisterPayload,
  RegisterResponse,
} from "@/types/auth";
import { Dashboard, RecentActivity } from "@/types/dashboard";
import { ClientProfile, UpdateProfilePayload } from "@/types/profile";

export const authAPI = {
  login: async (payload: LoginPayload) =>
    await apiClient
      .post<ApiResponse<AuthResponse>>("/client/auth/login", payload)
      .then(unwrap),

  register: async (payload: RegisterPayload) =>
    await apiClient
      .post<ApiResponse<RegisterResponse>>("/onboarding/setup", payload)
      .then(unwrap),

  forgotPassword: async (payload: { email: string }) =>
    await apiClient
      .post<
        ApiResponse<{ message: string; expiresIn: number }>
      >("/client/auth/password/reset-request", payload)
      .then(unwrap),

  resetPassword: async (payload: { password: string; token: string }) =>
    await apiClient.post("/client/auth/password/reset", payload).then(unwrap),

  /** Stores the tokens in httpOnly cookies; every proxied request reads them from there. */
  createSession: async ({ accessToken, refreshToken }: AuthResponse) => {
    const response = await fetch("/api/auth/session", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accessToken, refreshToken }),
    });

    if (!response.ok) {
      throw new Error("Unable to create authenticated session");
    }
  },

  /** Revokes the refresh token server-side (the browser can't read it) and clears the cookies. */
  logout: async () => {
    await fetch("/api/auth/session", {
      method: "DELETE",
      credentials: "include",
    });
  },

  /**
   * Changes the password while signed in. The backend signs out the client's other devices and
   * returns new tokens for this one, which go into the session cookies.
   */
  changePassword: async (payload: { currentPassword: string; newPassword: string }) => {
    const tokens = await apiClient
      .post<ApiResponse<AuthResponse>>("/client/auth/password/change", payload)
      .then(unwrap);
    if (tokens?.accessToken) await authAPI.createSession(tokens);
    return tokens;
  },

  acceptInvite: async (payload: {
    token: string;
    email: string;
    password: string;
  }) =>
    await apiClient
      .post<
        ApiResponse<AuthResponse>
      >("/client/auth/invitation/accept", payload)
      .then(unwrap),
};

export const dashboardAPI = {
  getDashboard: async () =>
    await apiClient
      .get<ApiResponse<Dashboard>>("/client/dashboard")
      .then(unwrap),

  getActivity: async (params?: { limit?: number }) =>
    await apiClient
      .get<ApiResponse<RecentActivity[]>>("/client/activity", { params })
      .then(unwrap),
};

export const notificationAPI = {
  getNotifications: async (params?: {
    page?: number;
    size?: number;
    unreadOnly?: boolean;
  }) =>
    await apiClient
      .get<ApiResponse<PagedResponse<Notification>>>(`/client/notifications`, {
        params,
      })
      .then(unwrap),
  getUnreadCount: async () =>
    await apiClient
      .get<ApiResponse<number>>(`/client/notifications/unread-count`)
      .then(unwrap),
  markAsRead: async (notificationId: string) =>
    await apiClient
      .post<
        ApiResponse<{ message: string }>
      >(`/client/notifications/${notificationId}/read`)
      .then(unwrap),
  markAllAsRead: async () =>
    await apiClient
      .post<ApiResponse<{ message: string }>>(`/client/notifications/read-all`)
      .then(unwrap),
  types: async () =>
    await apiClient
      .get<ApiResponse<NotificationTypeInfo[]>>("/client/notification-preferences/types")
      .then(unwrap),
  preferences: async () =>
    await apiClient
      .get<ApiResponse<NotificationPreferences>>("/client/notification-preferences")
      .then(unwrap),
  /** Sends only what changed; the backend keeps the rest. */
  updatePreferences: async (patch: NotificationPreferencesPatch) =>
    await apiClient
      .patch<ApiResponse<NotificationPreferences>>("/client/notification-preferences", patch)
      .then(unwrap),
};

/** The devices the client is signed in on. */
export const sessionAPI = {
  list: async () =>
    await apiClient.get<ApiResponse<ClientSession[]>>("/client/auth/sessions").then(unwrap),
  signOut: async (id: string) =>
    await apiClient.delete<ApiResponse<unknown>>(`/client/auth/sessions/${id}`).then(unwrap),
  /** Signs out every other device; this one stays signed in. */
  signOutOthers: async () =>
    await apiClient
      .post<ApiResponse<{ signedOut: number }>>("/client/auth/sessions/revoke-others")
      .then(unwrap),
};

type ListPayload<T> = Parameters<typeof toPage<T>>[0];

export const casesAPI = {
  getCases: async (params: CaseListParams = {}) =>
    await apiClient
      .get<ApiResponse<ListPayload<ClientCaseSummary>>>("/client/cases", {
        params,
      })
      .then(unwrap)
      .then((payload) => toPage(payload, params)),

  getCase: async (caseId: string) =>
    await apiClient
      .get<ApiResponse<ClientCaseDetail>>(`/client/cases/${caseId}`)
      .then(unwrap),

  /** Court events in plain words — the same entries as the activity feed. */
  getTimeline: async (
    caseId: string,
    params: { page?: number; size?: number } = {},
  ) =>
    await apiClient
      .get<
        ApiResponse<ListPayload<RecentActivity>>
      >(`/client/cases/${caseId}/timeline`, { params })
      .then(unwrap)
      .then((payload) => toPage(payload, params)),

  getDeadlines: async (caseId: string) =>
    await apiClient
      .get<
        ApiResponse<ClientCaseDeadline[]>
      >(`/client/cases/${caseId}/deadlines`)
      .then(unwrap),
};

export const documentsAPI = {
  getCaseDocuments: async (caseId: string, params: DocumentListParams = {}) =>
    await apiClient
      .get<
        ApiResponse<ListPayload<ClientDocument>>
      >(`/client/cases/${caseId}/documents`, { params })
      .then(unwrap)
      .then((payload) => toPage(payload, params)),

  getDocument: async (documentId: string) =>
    await apiClient
      .get<ApiResponse<ClientDocument>>(`/client/documents/${documentId}`)
      .then(unwrap),

  uploadRules: async () =>
    await apiClient
      .get<ApiResponse<UploadRules>>("/client/documents/upload-rules")
      .then(unwrap),

  /** Waits for the firm's review (reviewStatus PENDING_REVIEW). */
  upload: async ({ caseId, file, title, description }: UploadDocumentPayload) => {
    const form = new FormData();
    form.append("file", file);
    if (title) form.append("title", title);
    if (description) form.append("description", description);
    return await apiClient
      .post<ApiResponse<ClientDocument>>(`/client/cases/${caseId}/documents`, form)
      .then(unwrap);
  },

  /** Raw file stream, not JSON. Falls back to the stored name if the header has none. */
  download: async (document: Pick<ClientDocument, "id" | "name">) => {
    const response = await apiClient.get<Blob>(
      `/client/documents/${document.id}/download`,
      { responseType: "blob" },
    );

    let fileName = document.name;
    try {
      fileName = getFileNameFromContentDispositionHeader(
        response.headers["content-disposition"] ?? null,
      );
    } catch {
      // keep the stored file name
    }

    return { blob: response.data, fileName };
  },
};

export const proceedingsAPI = {
  list: async (caseId: string) =>
    await apiClient
      .get<ApiResponse<ClientProceeding[]>>(`/client/cases/${caseId}/proceedings`)
      .then(unwrap),
  /** Labels for the proceeding codes (a public list). */
  labels: async () =>
    await apiClient
      .get<ApiResponse<Record<string, { code: string; label: string }[]>>>("/public/lookups", {
        params: { types: "proceedingKind,proceedingRole,proceedingStatus,proceedingOutcome" },
      })
      .then(unwrap),
};

export const messagesAPI = {
  /** Oldest first: the latest 30 with no cursor; ?before= pages back, ?after= gets newer ones. */
  list: async (caseId: string, cursor: ClientMessageCursor = {}) =>
    await apiClient
      .get<ApiResponse<ClientMessagePage>>(`/client/cases/${caseId}/messages`, {
        params: { ...cursor, size: 30 },
      })
      .then(unwrap),
  send: async ({
    caseId,
    ...payload
  }: {
    caseId: string;
    body: string;
    attachmentIds?: string[];
  }) =>
    await apiClient
      .post<ApiResponse<ClientMessage>>(`/client/cases/${caseId}/messages`, payload)
      .then(unwrap),
  /** Marks the firm's messages up to that one read, for the signed-in client only. */
  markReadUpTo: async ({ caseId, upToMessageId }: { caseId: string; upToMessageId: string }) =>
    await apiClient
      .post<ApiResponse<{ marked: number }>>(`/client/cases/${caseId}/messages/read`, {
        upToMessageId,
      })
      .then(unwrap),
  unreadCount: async () =>
    await apiClient
      .get<ApiResponse<UnreadMessages>>("/client/messages/unread-count")
      .then(unwrap),
};

/** What GET /client/calendar/events sends: one row per hearing or event, with a single date. */
type CalendarEventRow = {
  id: string;
  title: string;
  type: string;
  date: string;
  location?: string | null;
  caseId?: string | null;
  caseName?: string | null;
  status?: string | null;
};

export const calendarAPI = {
  getEvents: async (params: CalendarParams = {}): Promise<CalendarEvent[]> => {
    const rows = await apiClient
      .get<ApiResponse<CalendarEventRow[]>>("/client/calendar/events", { params })
      .then(unwrap);
    return (rows ?? []).map((r) => ({
      id: r.id,
      title: r.title,
      eventType: (r.type || "OTHER") as CalendarEvent["eventType"],
      startTime: r.date,
      location: r.location,
      caseId: r.caseId,
      caseName: r.caseName,
      status: r.status,
    }));
  },
};

export const profileAPI = {
  getProfile: async () =>
    await apiClient
      .get<ApiResponse<ClientProfile>>("/client/profile")
      .then(unwrap),

  updateProfile: async (payload: UpdateProfilePayload) =>
    await apiClient
      .put<ApiResponse<ClientProfile>>("/client/profile", payload)
      .then(unwrap),
};

/** Public pay-link endpoints, authorised by the token in the emailed link. */
const payBase = (kind: PayLinkKind, token: string) =>
  `/public/${kind === "invoice" ? "pay" : "trust-pay"}/${encodeURIComponent(token)}`;

export const payLinkAPI = {
  view: async ({ kind, token }: { kind: PayLinkKind; token: string }) =>
    await apiClient
      .get<ApiResponse<PayLinkView>>(payBase(kind, token))
      .then(unwrap),
  /** Starts a checkout; the same idempotencyKey never charges twice. */
  checkout: async ({
    kind,
    token,
    idempotencyKey,
  }: {
    kind: PayLinkKind;
    token: string;
    idempotencyKey: string;
  }) =>
    await apiClient
      .post<ApiResponse<PayLinkPayment>>(`${payBase(kind, token)}/checkout`, {
        idempotencyKey,
      })
      .then(unwrap),
  /** After the provider sends the payer back with its transaction reference. */
  confirm: async ({
    kind,
    token,
    reference,
  }: {
    kind: PayLinkKind;
    token: string;
    reference: string;
  }) =>
    await apiClient
      .post<ApiResponse<PayLinkPayment>>(`${payBase(kind, token)}/confirm`, null, {
        params: { reference },
      })
      .then(unwrap),
};

/** Reads a file response's name from Content-Disposition, falling back to a default. */
const fileOf = (response: { data: Blob; headers: Record<string, unknown> }, fallback: string) => {
  let fileName = fallback;
  try {
    fileName = getFileNameFromContentDispositionHeader(
      (response.headers["content-disposition"] as string | undefined) ?? null,
    );
  } catch {
    // keep the fallback name
  }
  return { blob: response.data, fileName };
};

export const billingAPI = {
  getOverview: async () =>
    await apiClient
      .get<ApiResponse<BillingOverview>>("/client/billing/overview")
      .then(unwrap),
  getInvoices: async (params: InvoiceListParams = {}) =>
    await apiClient
      .get<ApiResponse<PagedResponse<ClientInvoice>>>("/client/invoices", { params })
      .then(unwrap),
  getCaseInvoices: async (caseId: string, params: InvoiceListParams = {}) =>
    await apiClient
      .get<
        ApiResponse<PagedResponse<ClientInvoice>>
      >(`/client/cases/${caseId}/invoices`, { params })
      .then(unwrap),
  getInvoice: async (id: string) =>
    await apiClient
      .get<ApiResponse<ClientInvoiceDetail>>(`/client/invoices/${id}`)
      .then(unwrap),
  downloadInvoice: async (invoice: Pick<ClientInvoice, "id" | "invoiceNumber">) =>
    fileOf(
      await apiClient.get<Blob>(`/client/invoices/${invoice.id}/download`, {
        responseType: "blob",
      }),
      `${invoice.invoiceNumber}.pdf`,
    ),
  /** The receipt for a payment on one of the client's cases (404 otherwise). */
  downloadReceipt: async (paymentId: string) =>
    fileOf(
      await apiClient.get<Blob>(`/client/payments/${paymentId}/receipt`, {
        responseType: "blob",
      }),
      "receipt.pdf",
    ),
  /** Starts a checkout for what's still owed; the same idempotencyKey never charges twice. */
  pay: async ({
    id,
    idempotencyKey,
    callbackUrl,
  }: {
    id: string;
    idempotencyKey: string;
    callbackUrl: string;
  }) =>
    await apiClient
      .post<ApiResponse<ClientPayment>>(`/client/invoices/${id}/pay`, {
        idempotencyKey,
        callbackUrl,
      })
      .then(unwrap),
  confirm: async ({ id, reference }: { id: string; reference: string }) =>
    await apiClient
      .post<
        ApiResponse<ClientPayment>
      >(`/client/invoices/${id}/payments/confirm`, null, { params: { reference } })
      .then(unwrap),
};

export const trustAPI = {
  getAccounts: async () =>
    await apiClient
      .get<ApiResponse<ClientTrustAccount[]>>("/client/trust/accounts")
      .then(unwrap),
  getTransactions: async (accountId: string) =>
    await apiClient
      .get<
        ApiResponse<ClientTrustTransaction[]>
      >(`/client/trust/accounts/${accountId}/transactions`)
      .then(unwrap),
  downloadStatement: async ({
    accountId,
    from,
    to,
  }: {
    accountId: string;
    from?: string;
    to?: string;
  }) =>
    fileOf(
      await apiClient.get<Blob>(`/client/trust/accounts/${accountId}/statement/pdf`, {
        params: { from, to },
        responseType: "blob",
      }),
      "trust-statement.pdf",
    ),
  getFundingRequests: async () =>
    await apiClient
      .get<ApiResponse<ClientFundingRequest[]>>("/client/trust/funding-requests")
      .then(unwrap),
  pay: async ({
    id,
    idempotencyKey,
    callbackUrl,
  }: {
    id: string;
    idempotencyKey: string;
    callbackUrl: string;
  }) =>
    await apiClient
      .post<
        ApiResponse<ClientPayment>
      >(`/client/trust/funding-requests/${id}/pay`, { idempotencyKey, callbackUrl })
      .then(unwrap),
  confirm: async ({ id, reference }: { id: string; reference: string }) =>
    await apiClient
      .post<
        ApiResponse<ClientPayment>
      >(`/client/trust/funding-requests/${id}/payments/confirm`, null, {
        params: { reference },
      })
      .then(unwrap),
};
