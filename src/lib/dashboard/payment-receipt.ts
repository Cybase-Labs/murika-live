import { jsPDF } from "jspdf";
import { formatPaymentCurrency, type AudiencePayment } from "./audience-types";

const STATUS_LABELS: Record<AudiencePayment["paymentStatus"], string> = {
  paid: "Paid",
  pending: "Pending",
  failed: "Failed",
  refunded: "Refunded",
};

function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function downloadPaymentReceipt(payment: AudiencePayment) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 48;
  const contentWidth = pageWidth - margin * 2;

  doc.setFillColor(216, 20, 64);
  doc.rect(0, 0, pageWidth, 96, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("MURIKA LIVE", margin, 44);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("Payment receipt", margin, 66);

  doc.setFontSize(9);
  doc.text("murika.live", pageWidth - margin, 44, { align: "right" });
  doc.text("support@murika.live", pageWidth - margin, 60, { align: "right" });

  let y = 140;
  doc.setTextColor(22, 22, 28);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(payment.eventTitle || "Murika Live payment", margin, y);

  y += 26;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(110, 110, 122);
  doc.text(`Receipt number: ${payment.receiptNumber || payment.transactionId || payment.id}`, margin, y);
  doc.text(`Issued: ${formatDate(payment.paidAt)}`, pageWidth - margin, y, { align: "right" });

  y += 34;
  doc.setDrawColor(232, 232, 238);
  doc.line(margin, y, pageWidth - margin, y);

  const rows: Array<[string, string]> = [
    ["Status", STATUS_LABELS[payment.paymentStatus] ?? payment.paymentStatus],
    ["Payment method", payment.paymentMethod || "—"],
    ["Transaction ID", payment.transactionId || payment.id],
    ["Organizer", payment.organizerName || "Murika Live"],
    ["Payment type", payment.paymentType],
  ];

  y += 24;
  doc.setFontSize(10);
  rows.forEach(([label, value]) => {
    doc.setTextColor(110, 110, 122);
    doc.text(label, margin, y);
    doc.setTextColor(22, 22, 28);
    doc.text(String(value), margin + 140, y);
    y += 22;
  });

  y += 12;
  doc.setFillColor(247, 247, 249);
  doc.roundedRect(margin, y, contentWidth, 56, 8, 8, "F");

  doc.setTextColor(110, 110, 122);
  doc.setFontSize(10);
  doc.text("Total paid", margin + 16, y + 24);

  doc.setTextColor(216, 20, 64);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(formatPaymentCurrency(payment.amount, payment.currency), pageWidth - margin - 16, y + 26, {
    align: "right",
  });

  y += 96;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(140, 140, 150);
  doc.text(
    "Thank you for supporting creators on Murika Live. This receipt was generated automatically.",
    margin,
    y,
  );

  const fileName = `murika-receipt-${payment.receiptNumber || payment.id}.pdf`;
  doc.save(fileName);
}
