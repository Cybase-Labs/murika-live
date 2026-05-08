"use client";

import { X, ExternalLink, FileText } from "lucide-react";
import { VerificationRequest } from "@/services/verification";
import { extractFileIdFromUrl, getStreamUrl } from "@/utils/fileStreaming";

interface VerificationRequestsModalProps {
  isOpen: boolean;
  onClose: () => void;
  requests: VerificationRequest[];
  isLoading?: boolean;
  errorMessage?: string | null;
}

const formatDateTime = (value?: string | null): string => {
  if (!value) return "N/A";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString();
};

const getStatusClasses = (status?: string): string => {
  if (status === "VERIFIED") return "bg-green-100 text-green-700";
  if (status === "REJECTED") return "bg-red-100 text-red-700";
  return "bg-amber-100 text-amber-700";
};

export default function VerificationRequestsModal({
  isOpen,
  onClose,
  requests,
  isLoading = false,
  errorMessage = null,
}: VerificationRequestsModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h2 className="text-lg font-semibold text-gray-900">
            Verification Requests
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[70vh] space-y-4 overflow-y-auto px-5 py-4">
          {isLoading && (
            <p className="text-sm text-gray-600">Loading verification requests...</p>
          )}

          {!isLoading && errorMessage && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {errorMessage}
            </div>
          )}

          {!isLoading && !errorMessage && requests.length === 0 && (
            <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-6 text-center text-sm text-gray-600">
              No verification requests found.
            </div>
          )}

          {!isLoading &&
            !errorMessage &&
            requests.map((request, index) => (
              <div
                key={request.id}
                className="rounded-xl border border-gray-200 bg-white p-4"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-gray-900">
                    Request #{requests.length - index}
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusClasses(request.status)}`}
                  >
                    {request.status}
                  </span>
                </div>

                <div className="grid gap-2 text-sm text-gray-700 md:grid-cols-2">
                  <p>
                    <span className="font-medium text-gray-900">Requested:</span>{" "}
                    {formatDateTime(request.requested_at || request.created_at)}
                  </p>
                  <p>
                    <span className="font-medium text-gray-900">Reviewed:</span>{" "}
                    {formatDateTime(request.reviewed_at)}
                  </p>
                </div>

                {request.request_notes && (
                  <p className="mt-3 text-sm text-gray-700">
                    <span className="font-medium text-gray-900">Request notes:</span>{" "}
                    {request.request_notes}
                  </p>
                )}

                {request.admin_notes && (
                  <p className="mt-2 text-sm text-gray-700">
                    <span className="font-medium text-gray-900">Admin notes:</span>{" "}
                    {request.admin_notes}
                  </p>
                )}

                {request.rejection_reason && (
                  <p className="mt-2 text-sm text-red-700">
                    <span className="font-medium">Rejection reason:</span>{" "}
                    {request.rejection_reason}
                  </p>
                )}

                {request.legal_documents && request.legal_documents.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Legal Documents
                    </p>
                    {request.legal_documents.map((doc) => {
                      const fileId =
                        doc.document_file_id ||
                        doc.file_id ||
                        extractFileIdFromUrl(doc.document_url) ||
                        extractFileIdFromUrl(request.verification_document_url);
                      const streamUrl = getStreamUrl(fileId);
                      const documentUrl = streamUrl || doc.document_url || request.verification_document_url || null;
                      const documentType =
                        doc.document_type?.document_type_name ||
                        doc.document_type_id ||
                        "Document";

                      return (
                        <div
                          key={doc.id || `${request.id}-${doc.document_type_id}-${doc.file_id}`}
                          className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <FileText className="h-4 w-4 text-gray-500" />
                            <p className="truncate text-sm text-gray-800">{documentType}</p>
                          </div>
                          {documentUrl ? (
                            <a
                              href={documentUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
                            >
                              View
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          ) : (
                            <span className="text-xs text-gray-400">Unavailable</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
