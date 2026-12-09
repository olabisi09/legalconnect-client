import { sessionAPI } from "@/lib/api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const SESSIONS_KEY = ["client-sessions"];

export const useSessions = () => useQuery({ queryKey: SESSIONS_KEY, queryFn: sessionAPI.list });

export const useSignOutSession = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sessionAPI.signOut,
    // 404 means it was already signed out; either way, show the list as it is now.
    onSettled: () => queryClient.invalidateQueries({ queryKey: SESSIONS_KEY }),
  });
};

export const useSignOutOthers = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sessionAPI.signOutOthers,
    onSettled: () => queryClient.invalidateQueries({ queryKey: SESSIONS_KEY }),
  });
};
