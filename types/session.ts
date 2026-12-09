/** A device the client is signed in on. */
export interface ClientSession {
  id: string;
  device: string | null;
  browser: string | null;
  os: string | null;
  ipAddress: string | null;
  createdAt: string;
  lastActiveAt: string | null;
  current: boolean;
}
