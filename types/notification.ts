export interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  resourceType: string;
  resourceId: string;
  /** The case it's about, when there is one. */
  caseId?: string | null;
  read: boolean;
  readAt: string;
  createdAt: string;
}

export interface NotificationTypeInfo {
  type: string;
  label: string;
  group: string;
  /** False for notices that always go out, such as new invoices. */
  canTurnOff: boolean;
}

export interface NotificationChannels {
  email: boolean;
  inApp: boolean;
}

export interface NotificationPreferences {
  userId: string;
  emailNotifications: boolean;
  inAppNotifications: boolean;
  types: Record<string, NotificationChannels>;
}

export interface NotificationPreferencesPatch {
  emailNotifications?: boolean;
  inAppNotifications?: boolean;
  types?: Record<string, Partial<NotificationChannels>>;
}
