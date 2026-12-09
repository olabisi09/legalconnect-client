/** A case message as the client sees it (GET /client/cases/{id}/messages, oldest first). */
export interface ClientMessage {
  id: string;
  caseId: string;
  body: string;
  senderType: "STAFF" | "CLIENT";
  senderName: string | null;
  /** Whether the signed-in client wrote it. */
  fromMe: boolean;
  /** Open with GET /client/documents/{id}. */
  attachments: { id: string; name: string }[];
  createdAt: string;
  /** Firm message: when a client on the case first read it. Client message: when the firm did. */
  readAt: string | null;
}

export interface ClientMessagePage {
  data: ClientMessage[];
  hasOlder: boolean;
  hasNewer: boolean;
}

export interface ClientMessageCursor {
  before?: string;
  after?: string;
}

export interface UnreadMessages {
  total: number;
  byCase: Record<string, number>;
}
