"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileSpreadsheet, FileText } from "lucide-react";
import toast from "react-hot-toast";
import { DashboardSkeleton, StatusBadge } from "@/components/dashboard";
import { ApiErrorState } from "@/components/dashboard/ApiErrorState";
import {
  getCreativeEarningsPayments,
  type CreativeEarningPayment,
} from "@/services/creative-dashboard";

type PaymentFilter = "all" | "completed" | "failed" | "gifting";

type PaymentTableSection = {
  key: Exclude<PaymentFilter, "all">;
  title: string;
  description: string;
  rows: CreativeEarningPayment[];
  showMessage?: boolean;
};

const statusLabels: Record<string, string> = {
  SUCCESS: "Completed",
  FAILED: "Failed",
  REFUNDED: "Refunded",
  PENDING: "Pending",
};

function statusTone(status: string): "green" | "yellow" | "red" | "purple" | "gray" {
  switch (status.toUpperCase()) {
    case "SUCCESS":
      return "green";
    case "PENDING":
      return "yellow";
    case "FAILED":
      return "red";
    case "REFUNDED":
      return "purple";
    default:
      return "gray";
  }
}

function formatCurrency(amount: number, currency = "RWF") {
  return new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency: currency || "RWF",
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

function formatDateTime(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-RW", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatStatus(status: string) {
  return statusLabels[status.toUpperCase()] || status.replaceAll("_", " ").toLowerCase();
}

function payerName(payment: CreativeEarningPayment) {
  return payment.payerName || "Audience member";
}

function payerDetails(payment: CreativeEarningPayment) {
  return [payment.payerPhone, payment.payerEmail].filter(Boolean).join(" · ") || "—";
}

function reference(payment: CreativeEarningPayment) {
  return payment.paymentCode || payment.paymentId || payment.id;
}

function sumAmounts(rows: CreativeEarningPayment[]) {
  return rows.reduce((total, payment) => total + Number(payment.amount || 0), 0);
}

export default function CreativeEarningsPayments() {
  const [activeFilter, setActiveFilter] = useState<PaymentFilter>("all");
  const [exporting, setExporting] = useState<"excel" | "pdf" | null>(null);
  const query = useQuery({
    queryKey: ["creative-earnings-payments"],
    queryFn: getCreativeEarningsPayments,
  });

  const data = query.data;
  const sections: PaymentTableSection[] = useMemo(
    () => [
      {
        key: "completed",
        title: "Completed payments",
        description: "Successful livestream access payments.",
        rows: data?.completed ?? [],
      },
      {
        key: "failed",
        title: "Failed payments",
        description: "Failed, refunded, or pending livestream payments.",
        rows: data?.failed ?? [],
      },
      {
        key: "gifting",
        title: "Gifting payments",
        description: "Gifts sent by supporters on your livestreams.",
        rows: data?.gifting ?? [],
        showMessage: true,
      },
    ],
    [data]
  );

  const allPayments = useMemo(
    () =>
      sections
        .flatMap((section) => section.rows)
        .sort(
          (a, b) =>
            new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        ),
    [sections]
  );

  const filterCounts: Record<PaymentFilter, number> = {
    all: allPayments.length,
    completed: sections[0].rows.length,
    failed: sections[1].rows.length,
    gifting: sections[2].rows.length,
  };
  const filters: Array<{ key: PaymentFilter; label: string }> = [
    { key: "all", label: "All" },
    { key: "completed", label: "Completed" },
    { key: "failed", label: "Failed" },
    { key: "gifting", label: "Gifting" },
  ];
  const activeSection = sections.find((section) => section.key === activeFilter);
  const activeRows = activeFilter === "all" ? allPayments : activeSection?.rows ?? [];
  const activeTitle = activeFilter === "all" ? "All payments" : activeSection?.title || "Payments";
  const activeDescription =
    activeFilter === "all"
      ? "Every completed, failed, and gifting payment."
      : activeSection?.description || "";
  const showMessage = activeFilter === "gifting";
  const activeTotal = sumAmounts(activeRows);
  const activeCurrency = activeRows[0]?.currency || data?.summary.currency || "RWF";
  const totalPayments = allPayments.length;
  const fileDate = new Date().toISOString().slice(0, 10);

  const handleExport = async (format: "excel" | "pdf") => {
    if (!totalPayments || exporting) return;
    setExporting(format);
    try {
      if (format === "excel") {
        const xlsxModule: any = await import("xlsx");
        const XLSX = xlsxModule.default ?? xlsxModule;
        const workbook = XLSX.utils.book_new();

        sections.forEach((section) => {
          const rows = section.rows.map((payment) => ({
            Date: formatDateTime(payment.createdAt),
            Event: payment.eventTitle,
            Type: payment.type === "gift" ? "Gift" : "Livestream access",
            Payer: payerName(payment),
            Phone: payment.payerPhone || "",
            Email: payment.payerEmail || "",
            ...(section.showMessage ? { Message: payment.message || "", Stars: payment.stars ?? "" } : {}),
            Method: payment.paymentMethod || "",
            Reference: reference(payment),
            Status: formatStatus(payment.status),
            Amount: Number(payment.amount || 0),
            Currency: payment.currency || "RWF",
          }));
          const sheet = XLSX.utils.json_to_sheet(
            rows.length ? rows : [{ Date: "", Event: "No payments yet" }]
          );
          XLSX.utils.book_append_sheet(workbook, sheet, section.title);
        });

        XLSX.writeFile(workbook, `creative-earnings-payments-${fileDate}.xlsx`);
        toast.success("Excel report downloaded.");
      } else {
        const [{ jsPDF }, { default: autoTable }] = await Promise.all([
          import("jspdf"),
          import("jspdf-autotable"),
        ]);
        const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();

        doc.setFillColor(247, 24, 73);
        doc.rect(0, 0, pageWidth, 58, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(18);
        doc.text("Murika Live — My Earnings", 36, 36);

        doc.setTextColor(90, 90, 100);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        let cursorY = 82;
        doc.text(
          `Payment report generated ${new Date().toLocaleString()} · ${totalPayments} payments`,
          36,
          cursorY
        );
        cursorY += 22;

        sections.forEach((section) => {
          if (cursorY > pageHeight - 110) {
            doc.addPage();
            cursorY = 48;
          }
          doc.setTextColor(22, 22, 28);
          doc.setFont("helvetica", "bold");
          doc.setFontSize(12);
          doc.text(`${section.title} (${section.rows.length})`, 36, cursorY);
          doc.setFont("helvetica", "normal");

          const head = [
            "Date",
            "Event",
            "Payer",
            "Method",
            "Reference",
            "Status",
            ...(section.showMessage ? ["Message"] : []),
            "Amount",
          ];
          const body = section.rows.length
            ? section.rows.map((payment) => [
                formatDateTime(payment.createdAt),
                payment.eventTitle || "Livestream",
                `${payerName(payment)}${payment.payerPhone ? ` · ${payment.payerPhone}` : ""}`,
                payment.paymentMethod || payment.provider || "—",
                reference(payment),
                formatStatus(payment.status),
                ...(section.showMessage ? [payment.message || "—"] : []),
                formatCurrency(payment.amount, payment.currency),
              ])
            : [["No payments yet", "", "", "", "", ...(section.showMessage ? [""] : []), ""]];

          autoTable(doc, {
            startY: cursorY + 8,
            head: [head],
            body,
            margin: { left: 36, right: 36 },
            styles: { fontSize: 8, cellPadding: 4, overflow: "linebreak" },
            headStyles: { fillColor: [247, 24, 73], textColor: 255, fontStyle: "bold" },
            alternateRowStyles: { fillColor: [250, 250, 252] },
          });

          cursorY = ((doc as any).lastAutoTable?.finalY || cursorY) + 28;
        });

        doc.save(`creative-earnings-payments-${fileDate}.pdf`);
        toast.success("PDF report downloaded.");
      }
    } catch (exportError) {
      console.error(exportError);
      toast.error("Could not export the payments report.");
    } finally {
      setExporting(null);
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-primary">Transactions</p>
          <h2 className="mt-1 text-lg font-semibold text-text">Payments</h2>
          <p className="mt-1 text-sm text-text-muted">
            Completed, failed, and gifting payments from your livestreams.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleExport("excel")}
            disabled={!totalPayments || exporting !== null}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background-elevated px-3.5 py-2 text-xs font-semibold text-text transition hover:bg-border-subtle disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileSpreadsheet className="h-4 w-4" />
            {exporting === "excel" ? "Exporting…" : "Export Excel"}
          </button>
          <button
            type="button"
            onClick={() => void handleExport("pdf")}
            disabled={!totalPayments || exporting !== null}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background-elevated px-3.5 py-2 text-xs font-semibold text-text transition hover:bg-border-subtle disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileText className="h-4 w-4" />
            {exporting === "pdf" ? "Exporting…" : "Export PDF"}
          </button>
        </div>
      </div>

      {query.isPending ? (
        <DashboardSkeleton variant="list" count={3} />
      ) : query.error ? (
        <ApiErrorState
          compact
          error={query.error}
          resource="your payment history"
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : (
        <div className="space-y-4">
          <div
            role="tablist"
            aria-label="Payment filters"
            className="flex flex-wrap items-center gap-2"
          >
            {filters.map((filter) => {
              const isActive = activeFilter === filter.key;
              return (
                <button
                  key={filter.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveFilter(filter.key)}
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                    isActive
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-background-elevated text-text-secondary hover:border-primary/40 hover:text-text"
                  }`}
                >
                  {filter.label}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      isActive ? "bg-primary/15 text-primary" : "bg-background-card text-text-muted"
                    }`}
                  >
                    {filterCounts[filter.key]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="overflow-hidden rounded-2xl border border-border-subtle bg-background-card shadow-[0_14px_34px_-30px_rgba(16,24,40,0.35)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle px-4 py-4 sm:px-5">
              <div>
                <h3 className="text-[15px] font-semibold text-text">{activeTitle}</h3>
                <p className="mt-0.5 text-xs text-text-muted">{activeDescription}</p>
              </div>
              <span className="rounded-full border border-border bg-background-elevated px-3 py-1.5 text-xs font-medium text-text-secondary">
                {activeRows.length} {activeRows.length === 1 ? "payment" : "payments"}
                {activeRows.length ? ` · ${formatCurrency(activeTotal, activeCurrency)}` : ""}
              </span>
            </div>

            {activeRows.length ? (
              <div className="max-h-[420px] overflow-auto">
                <table className="w-full min-w-[860px] border-collapse text-left text-sm">
                  <thead className="sticky top-0 z-10 bg-background-elevated/95 text-[11px] uppercase tracking-wide text-text-muted backdrop-blur">
                    <tr className="border-b border-border-subtle">
                      <th scope="col" className="px-4 py-3 font-semibold sm:px-5">Date</th>
                      <th scope="col" className="px-3 py-3 font-semibold">Event</th>
                      <th scope="col" className="px-3 py-3 font-semibold">Payer</th>
                      <th scope="col" className="px-3 py-3 font-semibold">Type</th>
                      {showMessage ? (
                        <th scope="col" className="px-3 py-3 font-semibold">Message</th>
                      ) : null}
                      <th scope="col" className="px-3 py-3 font-semibold">Method</th>
                      <th scope="col" className="px-3 py-3 font-semibold">Reference</th>
                      <th scope="col" className="px-3 py-3 font-semibold">Status</th>
                      <th scope="col" className="px-3 py-3 text-right font-semibold sm:pr-5">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {activeRows.map((payment) => (
                      <tr key={`${activeFilter}-${payment.id}`} className="transition-colors hover:bg-background-elevated/50">
                        <td className="whitespace-nowrap px-4 py-3.5 text-text-secondary sm:px-5">
                          {formatDateTime(payment.createdAt)}
                        </td>
                        <td className="max-w-[190px] truncate px-3 py-3.5 font-medium text-text">
                          {payment.eventTitle || "Livestream"}
                        </td>
                        <td className="px-3 py-3.5">
                          <p className="max-w-[170px] truncate font-medium text-text">{payerName(payment)}</p>
                          <p className="mt-0.5 max-w-[170px] truncate text-xs text-text-muted">{payerDetails(payment)}</p>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5 text-text-secondary">
                          {payment.type === "gift" ? "Gift" : "Livestream access"}
                        </td>
                        {showMessage ? (
                          <td className="px-3 py-3.5">
                            <p className="max-w-[190px] truncate text-text-secondary" title={payment.message || undefined}>
                              {payment.message || "—"}
                            </p>
                            {payment.stars ? (
                              <p className="mt-0.5 text-xs text-text-muted">{payment.stars} stars</p>
                            ) : null}
                          </td>
                        ) : null}
                        <td className="whitespace-nowrap px-3 py-3.5 text-text-secondary">
                          {payment.paymentMethod || payment.provider || "—"}
                        </td>
                        <td className="max-w-[140px] truncate px-3 py-3.5 font-mono text-xs text-text-muted" title={reference(payment)}>
                          {reference(payment)}
                        </td>
                        <td className="px-3 py-3.5">
                          <StatusBadge label={formatStatus(payment.status)} tone={statusTone(payment.status)} />
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5 text-right font-semibold text-text sm:pr-5">
                          {formatCurrency(payment.amount, payment.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="px-5 py-10 text-center text-sm text-text-muted">
                {activeFilter === "all"
                  ? "No payments yet."
                  : activeFilter === "completed"
                    ? "No completed payments yet."
                    : activeFilter === "failed"
                      ? "No failed payments yet."
                      : "No gift payments yet."}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
