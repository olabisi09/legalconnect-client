"use client";

import { useState } from "react";
import Link from "next/link";
import { RiArrowRightSLine, RiReceiptLine } from "@remixicon/react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AppEmpty } from "@/components/app-empty";
import { ListPagination } from "@/components/list-pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { useCaseInvoices, useInvoices } from "@/hooks/features/use-billing";
import { formatDate, formatMoney } from "@/lib/formatter";
import { DashboardError } from "../dashboard/dashboard-error";
import { InvoiceStatus } from "./invoice-status";

const FILTERS = [
  { value: "", label: "All" },
  // UNPAID: sent, part paid and overdue together.
  { value: "UNPAID", label: "Unpaid" },
  { value: "OVERDUE", label: "Overdue" },
  { value: "PAID", label: "Paid" },
];

/** The client's invoices: all of them, or one case's (on the case page). */
export function InvoicesTable({ caseId }: { caseId?: string }) {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const params = { status: status || undefined, page, size };
  const all = useInvoices(params, !caseId);
  const forCase = useCaseInvoices(caseId ?? "", params);
  const { data, isLoading, isError, error, refetch } = caseId ? forCase : all;
  const invoices = data?.data ?? [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter invoices">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            role="tab"
            aria-selected={status === f.value}
            onClick={() => {
              setStatus(f.value);
              setPage(0);
            }}
            className={`rounded-full border px-3 py-1 text-xs transition-colors ${
              status === f.value
                ? "border-foreground bg-foreground text-background"
                : "border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : isError ? (
        <div className="py-8">
          <DashboardError error={error} onRetry={() => refetch()} />
        </div>
      ) : invoices.length ? (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden md:table-cell">Due</TableHead>
                <TableHead className="text-right">Owed</TableHead>
                <TableHead className="w-8" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((inv) => {
                const overdue = inv.status === "OVERDUE";
                return (
                  <TableRow key={inv.id} className="relative">
                    <TableCell className="py-3">
                      {/* The link's ::after covers the row, so the whole row is clickable. */}
                      <Link
                        href={`/invoices/${inv.id}`}
                        className="block font-plexmono text-[13px] font-medium text-foreground after:absolute after:inset-0"
                      >
                        {inv.invoiceNumber}
                      </Link>
                      <p className="text-[11px] text-muted-foreground">
                        Total {formatMoney(inv.total, inv.currency)}
                      </p>
                    </TableCell>
                    <TableCell>
                      <InvoiceStatus status={inv.status} />
                    </TableCell>
                    <TableCell
                      className={`hidden font-plexmono text-[11px] md:table-cell ${overdue ? "text-lc-stamp" : "text-muted-foreground"}`}
                    >
                      {inv.dueDate ? formatDate(inv.dueDate) : "—"}
                    </TableCell>
                    <TableCell
                      className={`text-right font-plexmono text-[13px] tabular-nums ${inv.amountDue > 0 ? "font-semibold" : "text-muted-foreground"}`}
                    >
                      {formatMoney(inv.amountDue, inv.currency)}
                    </TableCell>
                    <TableCell>
                      <RiArrowRightSLine className="size-4 text-muted-foreground" />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          {data && (
            <ListPagination
              pagination={data.pagination}
              onPageChange={setPage}
              onPageSizeChange={(next) => {
                setSize(next);
                setPage(0);
              }}
            />
          )}
        </>
      ) : (
        <div className="py-8">
          <AppEmpty
            title={status ? "No invoices match" : "No invoices yet"}
            description={
              status
                ? "Try another filter."
                : "When your law firm sends you an invoice, it will show up here."
            }
            icon={<RiReceiptLine />}
          />
        </div>
      )}
    </div>
  );
}
