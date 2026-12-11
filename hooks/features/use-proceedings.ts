import { proceedingsAPI } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";

export const useCaseProceedings = (caseId: string) =>
  useQuery({
    queryKey: ["client-proceedings", caseId],
    queryFn: () => proceedingsAPI.list(caseId),
  });

/** Turns a code into its label; falls back to the code made readable. */
export const useProceedingLabels = () => {
  const { data } = useQuery({
    queryKey: ["proceeding-labels"],
    queryFn: proceedingsAPI.labels,
    staleTime: 24 * 60 * 60_000,
  });
  return (list: string, code: string | null | undefined) => {
    if (!code) return "";
    return (
      data?.[list]?.find((i) => i.code === code)?.label ??
      code.replace(/_/g, " ").toLowerCase().replace(/^./, (c) => c.toUpperCase())
    );
  };
};
