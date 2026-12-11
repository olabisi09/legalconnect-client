import { notificationAPI } from "@/lib/api";
import { useLivePollInterval } from "@/lib/live-status";
import type { NotificationPreferences, NotificationPreferencesPatch } from "@/types/notification";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const NOTIFICATIONS_QUERY_KEY = "notifications";
export const useNotifications = (params?: { page?: number; size?: number }) => {
  return useQuery({
    queryKey: [NOTIFICATIONS_QUERY_KEY, params],
    queryFn: () => notificationAPI.getNotifications(params),
  });
};

/** Live events refresh it; the poll is the safety net (fast only while they're down). */
export const useNotificationUnreadCount = () => {
  const pollMs = useLivePollInterval();
  return useQuery({
    queryKey: ["unread-count"],
    queryFn: () => notificationAPI.getUnreadCount(),
    refetchInterval: pollMs,
  });
};

export const useMarkNotificationAsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: notificationAPI.markAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [NOTIFICATIONS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: ["unread-count"] });
    },
  });
};

export const useMarkAllNotificationsAsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: notificationAPI.markAllAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [NOTIFICATIONS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: ["unread-count"] });
    },
  });
};

const PREFS_KEY = ["notification-preferences"];

export const useNotificationTypes = () =>
  useQuery({ queryKey: [...PREFS_KEY, "types"], queryFn: notificationAPI.types, staleTime: 60 * 60 * 1000 });

export const useNotificationPreferences = () =>
  useQuery({ queryKey: PREFS_KEY, queryFn: notificationAPI.preferences });

/** Saves one change at a time, showing it straight away and putting it back if the backend refuses. */
export const useUpdateNotificationPreferences = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: notificationAPI.updatePreferences,
    onMutate: async (patch: NotificationPreferencesPatch) => {
      await queryClient.cancelQueries({ queryKey: PREFS_KEY, exact: true });
      const previous = queryClient.getQueryData<NotificationPreferences>(PREFS_KEY);
      if (previous) {
        const types = { ...previous.types };
        for (const [type, change] of Object.entries(patch.types ?? {})) {
          types[type] = { ...types[type], ...change };
        }
        queryClient.setQueryData<NotificationPreferences>(PREFS_KEY, {
          ...previous,
          ...(patch.emailNotifications !== undefined && { emailNotifications: patch.emailNotifications }),
          ...(patch.inAppNotifications !== undefined && { inAppNotifications: patch.inAppNotifications }),
          types,
        });
      }
      return { previous };
    },
    onError: (_error, _patch, context) => {
      if (context?.previous) queryClient.setQueryData(PREFS_KEY, context.previous);
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(PREFS_KEY, saved);
      // Turning a type off in the app hides those notices, so the list and the count change too.
      queryClient.invalidateQueries({ queryKey: [NOTIFICATIONS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: ["unread-count"] });
    },
  });
};
