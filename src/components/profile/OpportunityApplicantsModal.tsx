"use client";

import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import toast from "react-hot-toast";
import Modal from "@/components/ui/Modal";
import Loading from "@/components/Loading";
import {
  Applicants,
  ApplicationStatus,
  getApplicants,
  getExternalApplicants,
} from "@/services/profile";

type ApplicantSource = "INTERNAL" | "EXTERNAL";
type SourceTab = "INTERNAL" | "EXTERNAL";
type ApplicantWithSource = Applicants & { source: ApplicantSource };

type ExportRow = {
  applicant: string;
  status: string;
  email: string;
  phone: string;
  budget: string;
  availabilityStartDate: string;
  resume: string;
  profile: string;
  linkedin: string;
  coverNote: string;
  workExperience: string;
  education: string;
  submitted: string;
};

const exportColumns: Array<{ key: keyof ExportRow; label: string }> = [
  { key: "applicant", label: "Applicant" },
  { key: "status", label: "Status" },
  { key: "email", label: "Email" },
  { key: "phone", label: "Phone" },
  { key: "budget", label: "Budget" },
  { key: "availabilityStartDate", label: "Avail Start" },
  { key: "resume", label: "Resume" },
  { key: "profile", label: "Portfolio" },
  { key: "linkedin", label: "LinkedIn" },
  { key: "coverNote", label: "Cover Note" },
  { key: "workExperience", label: "Work Exp" },
  { key: "education", label: "Education" },
  { key: "submitted", label: "Submitted" },
];

interface OpportunityApplicantsModalProps {
  isOpen: boolean;
  onClose: () => void;
  opportunityId: string | null;
  opportunityTitle?: string;
}

const formatDate = (value?: string) => {
  if (!value) return "-";
  try {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
  } catch {
    return value;
  }
};

const getApplicantName = (application: Applicants) =>
  application.applicant_details?.official_name ||
  application.applicant_details?.stage_name ||
  (application as any)?.name ||
  "Applicant";

const getApplicantEmail = (application: Applicants) =>
  application.applicant_details?.email || (application as any)?.email || "";

const getApplicantPhone = (application: Applicants) =>
  application.applicant_details?.phone || (application as any)?.phone || "";

const getApplicantLinkedin = (application: Applicants) =>
  application.applicant_details?.linkedin_url || (application as any)?.linkedin_url || "";

const downloadBlob = (content: BlobPart, filename: string, mimeType: string) => {
  if (typeof window === "undefined") return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const formatStructuredField = (value: unknown): string => {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === "string" ? item : JSON.stringify(item)))
      .join(" | ");
  }
  if (typeof value === "object") {
    return JSON.stringify(value);
  }
  return String(value);
};

const resolveResumeUrl = (application: Applicants): string =>
  application.applicant_details?.resume_url ||
  (application as any)?.resume_url ||
  (application as any)?.resume ||
  "";

const resolveProfileUrl = (application: Applicants): string =>
  (application as any)?.profile_url ||
  (application as any)?.portfolio_url ||
  application.applicant_details?.profile_url ||
  "";

const OpportunityApplicantsModal: React.FC<OpportunityApplicantsModalProps> = ({
  isOpen,
  onClose,
  opportunityId,
  opportunityTitle,
}) => {
  const [selectedStatus, setSelectedStatus] = useState<ApplicationStatus | undefined>(undefined);
  const [currentPage, setCurrentPage] = useState(1);
  const [activeSourceTab, setActiveSourceTab] = useState<SourceTab>("INTERNAL");
  const [isExporting, setIsExporting] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const limit = rowsPerPage;

  const enabled = isOpen && Boolean(opportunityId);

  const {
    data: applicantsData,
    isLoading: isLoadingApplicants,
    error: applicantsError,
  } = useQuery({
    queryKey: ["modalApplicants", opportunityId, currentPage, selectedStatus, limit],
    queryFn: async () => getApplicants(opportunityId!, currentPage, limit, selectedStatus),
    enabled,
    staleTime: 1000 * 60 * 2,
  });

  const {
    data: externalApplicantsData,
    isLoading: isLoadingExternalApplicants,
    error: externalApplicantsError,
  } = useQuery({
    queryKey: ["modalExternalApplicants", opportunityId, currentPage, limit],
    queryFn: async () => getExternalApplicants(opportunityId!, currentPage, limit),
    enabled,
    staleTime: 1000 * 60 * 2,
  });

  const internalApplicants: ApplicantWithSource[] = useMemo(
    () =>
      (applicantsData?.data || []).map((application: Applicants) => ({
        ...application,
        source: "INTERNAL",
      })),
    [applicantsData?.data]
  );

  const externalApplicants: ApplicantWithSource[] = useMemo(
    () =>
      (externalApplicantsData?.data || []).map((application: any) => ({
        ...application,
        status: application.status || "SUBMITTED",
        source: "EXTERNAL",
      })),
    [externalApplicantsData?.data]
  );

  const applications = useMemo(() => {
    const sourceFiltered =
      activeSourceTab === "INTERNAL" ? internalApplicants : externalApplicants;
    const statusFiltered = selectedStatus
      ? sourceFiltered.filter((application) => application.status === selectedStatus)
      : sourceFiltered;

    return statusFiltered.sort((a, b) => {
      const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
      const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
      return bTime - aTime;
    });
  }, [activeSourceTab, externalApplicants, internalApplicants, selectedStatus]);

  const totalPages =
    activeSourceTab === "INTERNAL"
      ? applicantsData?.totalPages || 1
      : externalApplicantsData?.totalPages || 1;

  const isLoading = isLoadingApplicants || isLoadingExternalApplicants;
  const hasError = Boolean(applicantsError || externalApplicantsError);

  const getAllInternalApplicants = async () => {
    if (!opportunityId) return [] as ApplicantWithSource[];
    const all: ApplicantWithSource[] = [];
    let page = 1;
    let totalPagesInternal = 1;

    while (page <= totalPagesInternal) {
      const response = await getApplicants(opportunityId, page, limit, selectedStatus);
      totalPagesInternal = response.totalPages || 1;
      const items = (response.data || []).map((application: Applicants) => ({
        ...application,
        source: "INTERNAL" as const,
      }));
      all.push(...items);
      page += 1;
    }

    return all;
  };

  const getAllExternalApplicants = async () => {
    if (!opportunityId) return [] as ApplicantWithSource[];
    const all: ApplicantWithSource[] = [];
    let page = 1;
    let totalPagesExternal = 1;

    while (page <= totalPagesExternal) {
      const response = await getExternalApplicants(opportunityId, page, limit);
      totalPagesExternal = response.totalPages || 1;
      const items = (response.data || []).map((application: any) => ({
        ...application,
        status: application.status || "SUBMITTED",
        source: "EXTERNAL" as const,
      }));
      all.push(...items);
      page += 1;
    }

    return selectedStatus
      ? all.filter((application) => application.status === selectedStatus)
      : all;
  };

  const fetchAllRowsForActiveTab = async () => {
    const [internal, external] = await Promise.all([
      getAllInternalApplicants(),
      getAllExternalApplicants(),
    ]);

    const bySource = activeSourceTab === "INTERNAL" ? internal : external;
    const merged = [...bySource].sort((a, b) => {
      const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
      const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
      return bTime - aTime;
    });

    return merged;
  };

  const resolveExportBaseName = () => {
    if (!opportunityId) return;
    return `applications-${activeSourceTab.toLowerCase()}-${opportunityId}`;
  };

  const getExportRows = (rows: ApplicantWithSource[]): ExportRow[] =>
    rows.map((application) => ({
      applicant: getApplicantName(application),
      status: application.status || "SUBMITTED",
      email: getApplicantEmail(application),
      phone: getApplicantPhone(application),
      budget: String(application.expected_budget || ""),
      availabilityStartDate: application.availability_start_date || "",
      resume: resolveResumeUrl(application),
      profile: resolveProfileUrl(application),
      linkedin: getApplicantLinkedin(application),
      coverNote: application.cover_note || "",
      workExperience: formatStructuredField((application as any)?.work_experience),
      education: formatStructuredField((application as any)?.education),
      submitted: formatDate(application.created_at),
    }));

  const exportCsv = async () => {
    if (!opportunityId) return;
    try {
      setIsExporting(true);
      const allRows = await fetchAllRowsForActiveTab().catch(() => {
        toast.error("Could not load all applications for export.");
        return [] as ApplicantWithSource[];
      });
      const exportRows = getExportRows(allRows);
      if (!exportRows.length) return toast.error("No data to export.");
      const headers = exportColumns.map((column) => column.label);
      const escapeCsv = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
      const lines = [
        headers.join(","),
        ...exportRows.map((row) =>
          exportColumns.map((column) => escapeCsv(row[column.key])).join(",")
        ),
      ];
      const fileName = `${resolveExportBaseName()}.csv`;
      downloadBlob(lines.join("\n"), fileName, "text/csv;charset=utf-8;");
      setIsExportModalOpen(false);
      toast.success(`CSV exported as ${fileName}.`);
    } finally {
      setIsExporting(false);
    }
  };

  const exportExcel = async () => {
    if (!opportunityId) return;
    try {
      setIsExporting(true);
      const allRows = await fetchAllRowsForActiveTab().catch(() => {
        toast.error("Could not load all applications for export.");
        return [] as ApplicantWithSource[];
      });
      const exportRows = getExportRows(allRows);
      if (!exportRows.length) return toast.error("No data to export.");
      const worksheetRows = exportRows.map((row) =>
        Object.fromEntries(
          exportColumns.map((column) => [column.label, String(row[column.key] ?? "")])
        )
      );
      const worksheet = XLSX.utils.json_to_sheet(worksheetRows);
      worksheet["!cols"] = [
        { wch: 20 },
        { wch: 14 },
        { wch: 28 },
        { wch: 16 },
        { wch: 14 },
        { wch: 14 },
        { wch: 60 },
        { wch: 42 },
        { wch: 36 },
        { wch: 80 },
        { wch: 36 },
        { wch: 28 },
        { wch: 18 },
      ];
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Applications");
      const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
      const fileName = `${resolveExportBaseName()}.xlsx`;
      downloadBlob(
        excelBuffer,
        fileName,
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );
      setIsExportModalOpen(false);
      toast.success(`Excel file exported as ${fileName}.`);
    } finally {
      setIsExporting(false);
    }
  };

  const exportPdf = async () => {
    if (!opportunityId) return;
    try {
      setIsExporting(true);
      const allRows = await fetchAllRowsForActiveTab().catch(() => {
        toast.error("Could not load all applications for export.");
        return [] as ApplicantWithSource[];
      });
      const exportRows = getExportRows(allRows);
      if (!exportRows.length) return toast.error("No data to export.");
      const fileName = `${resolveExportBaseName()}.pdf`;
      const headers = exportColumns.map((column) => column.label);
      const resumeColumnIndex = exportColumns.findIndex((column) => column.key === "resume");
      const body = exportRows.map((row) =>
        exportColumns.map((column) =>
          column.key === "resume" ? (row.resume ? "" : "N/A") : String(row[column.key] ?? "")
        )
      );

      const doc = new jsPDF({
        orientation: "landscape",
        unit: "pt",
        format: "a3",
      });
      doc.setFontSize(14);
      doc.text(`${activeSourceTab === "INTERNAL" ? "Internal" : "External"} Applications`, 40, 36);
      autoTable(doc, {
        startY: 52,
        head: [headers],
        body,
        tableWidth: "wrap",
        styles: { fontSize: 6, cellPadding: 2, overflow: "linebreak", valign: "top" },
        headStyles: { fillColor: [88, 40, 152] },
        margin: { left: 20, right: 20 },
        horizontalPageBreak: true,
        horizontalPageBreakRepeat: 0,
        rowPageBreak: "auto",
        columnStyles: {
          0: { cellWidth: 65 },
          1: { cellWidth: 50 },
          2: { cellWidth: 80 },
          3: { cellWidth: 55 },
          4: { cellWidth: 50 },
          5: { cellWidth: 58 },
          6: { cellWidth: 135 },
          7: { cellWidth: 90 },
          8: { cellWidth: 70 },
          9: { cellWidth: 150 },
          10: { cellWidth: 70 },
          11: { cellWidth: 65 },
          12: { cellWidth: 55 },
        },
        didDrawCell: (hookData) => {
          if (hookData.section !== "body") return;
          if (hookData.column.index !== resumeColumnIndex) return;
          const resumeUrl = exportRows[hookData.row.index]?.resume;
          if (!resumeUrl) return;
          doc.setTextColor(37, 99, 235);
          doc.textWithLink("Open Resume", hookData.cell.x + 2, hookData.cell.y + 10, {
            url: resumeUrl,
            newWindow: true,
          } as never);
          doc.setTextColor(0, 0, 0);
        },
      });
      doc.save(fileName);
      setIsExportModalOpen(false);
      toast.success(`PDF exported as ${fileName}.`);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      title={opportunityTitle ? `Applicants - ${opportunityTitle}` : "Applicants"}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="grid grid-cols-2 gap-2 sm:w-fit">
            <button
              onClick={() => {
                setActiveSourceTab("INTERNAL");
                setCurrentPage(1);
              }}
              className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${activeSourceTab === "INTERNAL"
                ? "bg-primary text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
            >
              Internal
            </button>
            <button
              onClick={() => {
                setActiveSourceTab("EXTERNAL");
                setCurrentPage(1);
              }}
              className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${activeSourceTab === "EXTERNAL"
                ? "bg-primary text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
            >
              External
            </button>
          </div>

          <div>
            <button
              onClick={() => setIsExportModalOpen(true)}
              disabled={isExporting || !opportunityId}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              {isExporting ? "Exporting..." : "Export"}
            </button>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => {
              setSelectedStatus(undefined);
              setCurrentPage(1);
            }}
            className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors ${!selectedStatus ? "bg-primary text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
          >
            All
          </button>
          {(["SUBMITTED", "SHORTLISTED", "HIRED", "REJECTED", "WITHDRAWN"] as ApplicationStatus[]).map(
            (status) => (
              <button
                key={status}
                onClick={() => {
                  setSelectedStatus(status);
                  setCurrentPage(1);
                }}
                className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors ${selectedStatus === status
                  ? "bg-primary text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
              >
                {status}
              </button>
            )
          )}
        </div>
        <div className="flex justify-end">
          <label className="inline-flex items-center gap-2 text-xs text-gray-600">
            Rows per page
            <select
              value={rowsPerPage}
              onChange={(event) => {
                setRowsPerPage(Number(event.target.value));
                setCurrentPage(1);
              }}
              className="rounded-lg border border-gray-300 px-2 py-1 text-xs text-gray-700"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
            </select>
          </label>
        </div>


        {isLoading ? (
          <Loading message="Loading applicants..." />
        ) : hasError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm text-red-700">
              Failed to load applications. Please close and reopen this modal.
            </p>
          </div>
        ) : applications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <FileText className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-base font-semibold text-gray-900 mb-1">No applications yet</p>
            <p className="text-xs text-gray-600">
              Applications to this opportunity will appear here.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-[#EDEDEF] overflow-hidden">
            <div className="max-h-[52vh] overflow-auto">
              <table className="min-w-[960px] w-full text-xs sm:text-sm">
                <thead className="bg-gray-50 border-b border-[#EDEDEF] sticky top-0">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold text-gray-700">Source</th>
                    <th className="px-3 py-2 text-left font-semibold text-gray-700">Applicant</th>
                    <th className="px-3 py-2 text-left font-semibold text-gray-700">Email</th>
                    <th className="px-3 py-2 text-left font-semibold text-gray-700">Phone</th>
                    <th className="px-3 py-2 text-left font-semibold text-gray-700">LinkedIn</th>
                    <th className="px-3 py-2 text-left font-semibold text-gray-700">Status</th>
                    <th className="px-3 py-2 text-left font-semibold text-gray-700">Budget</th>
                    <th className="px-3 py-2 text-left font-semibold text-gray-700">Available From</th>
                    <th className="px-3 py-2 text-left font-semibold text-gray-700">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDEDEF] bg-white">
                  {applications.map((application, index) => (
                    <tr key={`${application.source}-${application.id || index}`} className="hover:bg-gray-50">
                      <td className="px-3 py-2">
                        <span
                          className={`rounded-full px-2 py-1 text-[11px] font-semibold ${application.source === "EXTERNAL"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-blue-100 text-blue-700"
                            }`}
                        >
                          {application.source}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-medium text-gray-900">{getApplicantName(application)}</td>
                      <td className="px-3 py-2 text-gray-700">{getApplicantEmail(application) || "-"}</td>
                      <td className="px-3 py-2 text-gray-700">{getApplicantPhone(application) || "-"}</td>
                      <td className="px-3 py-2 text-gray-700">{getApplicantLinkedin(application) || "-"}</td>
                      <td className="px-3 py-2 text-gray-700">{application.status || "SUBMITTED"}</td>
                      <td className="px-3 py-2 text-gray-700">{String(application.expected_budget || "-")}</td>
                      <td className="px-3 py-2 text-gray-700">{application.availability_start_date || "-"}</td>
                      <td className="px-3 py-2 text-gray-700 whitespace-nowrap">
                        {formatDate(application.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-gray-500">
              Page {currentPage} of {totalPages}
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="px-3 py-2 border border-gray-300 rounded-lg text-xs disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Previous
              </button>
              <button
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-2 border border-gray-300 rounded-lg text-xs disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <Modal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        size="xl"
        title="Export Applicants"
      >
        <div className="space-y-4">
          <div>
            <p className="text-sm font-semibold text-gray-900">Export applications</p>
            <p className="mt-1 text-sm text-gray-500">Downloads all applications for the active source tab and selected status filter.</p>
          </div>

          <div>
            <p className="text-sm font-semibold text-gray-900">Choose a format</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={exportCsv}
                disabled={isExporting}
                className="rounded-xl border border-gray-200 bg-white px-4 py-4 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
              >
                <span className="flex flex-col items-center gap-2">
                  <FileText className="h-5 w-5" />
                  CSV
                </span>
              </button>
              <button
                type="button"
                onClick={exportExcel}
                disabled={isExporting}
                className="rounded-xl border border-gray-200 bg-white px-4 py-4 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
              >
                <span className="flex flex-col items-center gap-2">
                  <FileSpreadsheet className="h-5 w-5" />
                  Excel
                </span>
              </button>
              <button
                type="button"
                onClick={exportPdf}
                disabled={isExporting}
                className="rounded-xl border border-gray-200 bg-white px-4 py-4 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
              >
                <span className="flex flex-col items-center gap-2">
                  <Download className="h-5 w-5" />
                  PDF
                </span>
              </button>
            </div>
          </div>
        </div>
      </Modal>
    </Modal>
  );
};

export default OpportunityApplicantsModal;
