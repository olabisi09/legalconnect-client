import { documentsAPI } from "@/lib/api";
import { downloadDocumentFile } from "@/lib/download";
import { DocumentListParams } from "@/types/document";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

const DOCUMENTS_QUERY_KEY = "documents";

export const useCaseDocuments = (
  caseId: string,
  params: DocumentListParams = {},
) => {
  return useQuery({
    queryKey: [DOCUMENTS_QUERY_KEY, caseId, params],
    queryFn: () => documentsAPI.getCaseDocuments(caseId, params),
    placeholderData: keepPreviousData,
  });
};

export const useDocument = (documentId: string | null) => {
  return useQuery({
    queryKey: [DOCUMENTS_QUERY_KEY, "detail", documentId],
    queryFn: () => documentsAPI.getDocument(documentId!),
    enabled: !!documentId,
  });
};

export const useDownloadDocument = () => {
  return useMutation({
    mutationFn: documentsAPI.download,
    onSuccess: ({ blob, fileName }) => downloadDocumentFile(blob, fileName),
  });
};

export const useUploadRules = (enabled = true) =>
  useQuery({
    queryKey: [DOCUMENTS_QUERY_KEY, "upload-rules"],
    queryFn: documentsAPI.uploadRules,
    enabled,
    staleTime: 60 * 60_000,
  });

export const useUploadDocument = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: documentsAPI.upload,
    // Errors show in the upload dialog.
    onError: () => {},
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [DOCUMENTS_QUERY_KEY] }),
  });
};
