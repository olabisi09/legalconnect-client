/** A court proceeding on the client's case (GET /client/cases/{id}/proceedings); the firm's notes are left out. */
export interface ClientProceeding {
  id?: string;
  kind: string;
  court: string | null;
  courtName: string | null;
  /** e.g. "Court of Appeal, Abuja Division". */
  displayName: string | null;
  suitNumber: string | null;
  judgeName: string | null;
  clientRole: string | null;
  status: string;
  outcome: string | null;
  filedOn: string | null;
  concludedOn: string | null;
  appealFromId: string | null;
  current: boolean;
}
