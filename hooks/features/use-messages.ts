import { useEffect } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { messagesAPI } from "@/lib/api";
import { useLivePollInterval } from "@/lib/live-status";
import type { ClientMessageCursor } from "@/types/message";

const UNREAD_KEY = ["client-unread-messages"];

/**
 * A case's messages. The first page is the latest 30; older pages come before it
 * (?before=first id), and every 30 seconds we ask for anything newer (?after=last id).
 */
export const useCaseMessages = (caseId: string) => {
  const query = useInfiniteQuery({
    queryKey: ["client-messages", caseId],
    queryFn: ({ pageParam }) => messagesAPI.list(caseId, pageParam),
    initialPageParam: {} as ClientMessageCursor,
    // Always one more "page": whatever arrived after the newest message we have.
    getNextPageParam: (_last, pages): ClientMessageCursor => {
      const newest = pages.flatMap((p) => p.data).at(-1);
      return newest ? { after: newest.id } : {};
    },
    getPreviousPageParam: (first): ClientMessageCursor | undefined =>
      first.hasOlder && first.data[0] ? { before: first.data[0].id } : undefined,
    // Refetching every stored page would repeat the polling; new ones come via fetchNextPage.
    refetchOnWindowFocus: false,
  });

  // Live events refresh the thread; polling is the safety net (fast only while they're down).
  const pollMs = useLivePollInterval();
  const { fetchNextPage, isSuccess } = query;
  useEffect(() => {
    if (!isSuccess) return;
    const timer = setInterval(() => fetchNextPage(), pollMs);
    return () => clearInterval(timer);
  }, [fetchNextPage, isSuccess, pollMs]);

  return query;
};

export const useSendMessage = () =>
  useMutation({
    mutationFn: messagesAPI.send,
    // Errors show under the message box, not as a toast.
    onError: () => {},
  });

export const useMarkMessageRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: messagesAPI.markReadUpTo,
    onError: () => {},
    onSuccess: () => queryClient.invalidateQueries({ queryKey: UNREAD_KEY }),
  });
};

/** The signed-in client's unread firm messages, in all and by case. */
export const useUnreadMessages = () => {
  const pollMs = useLivePollInterval();
  return useQuery({
    queryKey: UNREAD_KEY,
    queryFn: messagesAPI.unreadCount,
    refetchInterval: pollMs,
  });
};
