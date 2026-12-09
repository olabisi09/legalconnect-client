import { billingAPI, trustAPI } from "@/lib/api";
import { downloadDocumentFile } from "@/lib/download";
import type { InvoiceListParams } from "@/types/billing";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

const BILLING = "client-billing";
const TRUST = "client-trust";

export const useBillingOverview = () =>
  useQuery({ queryKey: [BILLING, "overview"], queryFn: billingAPI.getOverview });

export const useInvoices = (params: InvoiceListParams = {}, enabled = true) =>
  useQuery({
    queryKey: [BILLING, "invoices", params],
    queryFn: () => billingAPI.getInvoices(params),
    enabled,
    placeholderData: keepPreviousData,
  });

export const useCaseInvoices = (caseId: string, params: InvoiceListParams = {}) =>
  useQuery({
    queryKey: [BILLING, "case", caseId, params],
    queryFn: () => billingAPI.getCaseInvoices(caseId, params),
    enabled: !!caseId,
    placeholderData: keepPreviousData,
  });

export const useInvoice = (id: string) =>
  useQuery({
    queryKey: [BILLING, "invoice", id],
    queryFn: () => billingAPI.getInvoice(id),
    enabled: !!id,
  });

export const useDownloadInvoice = () =>
  useMutation({
    mutationFn: billingAPI.downloadInvoice,
    onSuccess: ({ blob, fileName }) => downloadDocumentFile(blob, fileName),
  });

export const useDownloadReceipt = () =>
  useMutation({
    mutationFn: billingAPI.downloadReceipt,
    onSuccess: ({ blob, fileName }) => downloadDocumentFile(blob, fileName),
  });

/** After a payment, refresh every invoice view and the dashboard's balances. */
export const useRefreshBilling = () => {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: [BILLING] });
    queryClient.invalidateQueries({ queryKey: [TRUST] });
  };
};

export const useTrustAccounts = () =>
  useQuery({ queryKey: [TRUST, "accounts"], queryFn: trustAPI.getAccounts });

export const useTrustTransactions = (accountId: string) =>
  useQuery({
    queryKey: [TRUST, "transactions", accountId],
    queryFn: () => trustAPI.getTransactions(accountId),
    enabled: !!accountId,
  });

export const useFundingRequests = () =>
  useQuery({ queryKey: [TRUST, "funding"], queryFn: trustAPI.getFundingRequests });

export const useDownloadStatement = () =>
  useMutation({
    mutationFn: trustAPI.downloadStatement,
    onSuccess: ({ blob, fileName }) => downloadDocumentFile(blob, fileName),
  });
