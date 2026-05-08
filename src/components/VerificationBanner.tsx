"use client"

import { useState, useRef, useCallback, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import {
  X, ShieldCheck, Upload, Trash2, CheckCircle2, Loader2,
  AlertCircle, CreditCard, BadgeCheck, Users, Plus, ChevronDown,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';

interface LegalDocumentFileDto {
  file_id: string;
  document_type_id: string;
}

interface ApiDocumentType {
  id: string;
  document_type_name: string;
  description: string;
  is_active: boolean;
  created_at: string;
}

type UploadStatus = 'uploading' | 'done' | 'error';

interface UploadedDoc {
  uid: string;
  file_id: string;
  document_type_id: string;
  file_name: string;
  file_size: string;
  status: UploadStatus;
  error?: string;
}

interface VerificationBannerProps {
  userName: string;
  profileId: string;
  onDismiss?: () => void;
  onVerified?: () => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeUid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function extractErrorMessage(err: unknown): string {
  if (!err) return 'An unexpected error occurred. Please try again.';
  if (typeof err === 'string') return err.trim() || 'An unexpected error occurred.';
  if (err instanceof Error) return err.message.trim() || 'An unexpected error occurred.';
  if (typeof err === 'object') {
    const e = err as Record<string, any>;
    const msg = e?.response?.data?.message ?? e?.data?.message ?? e?.message ?? null;
    if (typeof msg === 'string' && msg.trim()) return msg.trim();
    if (Array.isArray(msg) && msg.length > 0) return String(msg[0]).trim();
  }
  return 'An unexpected error occurred. Please try again.';
}

// ─── Per-row document type dropdown ──────────────────────────────────────────

function DocTypeSelector({
  value,
  onChange,
  docTypes,
}: {
  value: string;
  onChange: (id: string) => void;
  docTypes: ApiDocumentType[];
}) {
  const [open, setOpen] = useState(false);
  const selected = docTypes.find((d) => d.id === value) ?? docTypes[0];

  if (!selected) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        className="flex items-center gap-1.5 px-2.5 py-1 bg-[#fff0f4] border border-[#ffd0dc] rounded-xl text-[11px] font-semibold text-[#d81440] hover:bg-[#ffd9e4] transition-colors whitespace-nowrap"
      >
        <CreditCard className="w-3 h-3 flex-shrink-0" />
        <span>{selected.document_type_name}</span>
        <ChevronDown className={`w-3 h-3 transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute top-full left-0 mt-1.5 bg-white border border-gray-200 rounded-2xl shadow-xl z-40 overflow-hidden py-1 min-w-[190px]">
            {docTypes.map((dt) => (
              <button
                key={dt.id}
                type="button"
                onClick={(e) => { e.stopPropagation(); onChange(dt.id); setOpen(false); }}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs transition-colors text-left ${value === dt.id
                  ? 'bg-[#fff0f4] text-[#d81440] font-semibold'
                  : 'text-gray-700 hover:bg-gray-50'
                  }`}
              >
                <CreditCard className={`w-3.5 h-3.5 flex-shrink-0 ${value === dt.id ? 'text-[#d81440]' : 'text-gray-400'}`} />
                <div className="flex-1 min-w-0">
                  <p className="truncate">{dt.document_type_name}</p>
                </div>
                {value === dt.id && <CheckCircle2 className="w-3.5 h-3.5 text-[#d81440] flex-shrink-0" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function VerificationBanner({
  userName,
  profileId,
  onDismiss,
  onVerified,
}: VerificationBannerProps) {
  const t = useTranslations('profile.verification');

  const [isDismissed, setIsDismissed] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [notes, setNotes] = useState('');
  const [docs, setDocs] = useState<UploadedDoc[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  // Dynamic document types from API
  const [docTypes, setDocTypes] = useState<ApiDocumentType[]>([]);
  const [docTypesLoading, setDocTypesLoading] = useState(false);
  const [docTypesError, setDocTypesError] = useState<string | null>(null);
  const [defaultDocTypeId, setDefaultDocTypeId] = useState<string>('');
  const [defaultPickerOpen, setDefaultPickerOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // computed
  const successCount = docs.filter((d) => d.status === 'done').length;
  const errorCount = docs.filter((d) => d.status === 'error').length;
  const isAnyUploading = docs.some((d) => d.status === 'uploading');
  const defaultType = docTypes.find((d) => d.id === defaultDocTypeId) ?? docTypes[0];

  // ── Fetch document types from API ─────────────────────────────────────────
  const fetchDocTypes = useCallback(async () => {
    setDocTypesLoading(true);
    setDocTypesError(null);
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';
      const token = (typeof window !== 'undefined' ? localStorage.getItem('authToken') : null) ?? '';

      const res = await fetch(`${API_BASE_URL}/v1/legal-documents/types`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      let data: any = {};
      try { data = await res.json(); } catch { /* non-JSON */ }

      if (!res.ok) throw new Error(extractErrorMessage(data));

      const types: ApiDocumentType[] = (data?.data ?? []).filter((t: ApiDocumentType) => t.is_active);
      if (types.length === 0) throw new Error('No document types available. Please try again later.');

      setDocTypes(types);
      setDefaultDocTypeId(types[0].id);
    } catch (err) {
      setDocTypesError(extractErrorMessage(err));
    } finally {
      setDocTypesLoading(false);
    }
  }, []);

  // ── Modal helpers ─────────────────────────────────────────────────────────
  const handleDismiss = () => { setIsDismissed(true); onDismiss?.(); };

  const openModal = () => {
    setNotes(''); setDocs([]); setSubmitError(null); setIsSuccess(false);
    setDefaultPickerOpen(false);
    setShowModal(true);
    // Fetch doc types every time the modal opens so we always have fresh data
    fetchDocTypes();
  };

  const closeModal = () => {
    if (isSubmitting) return;
    setShowModal(false);
  };

  // ── Upload a single File object ───────────────────────────────────────────
  const uploadOneFile = useCallback(async (file: File, docTypeId: string) => {
    const localUid = makeUid();

    setDocs((prev) => [
      ...prev,
      {
        uid: localUid,
        file_id: '',
        document_type_id: docTypeId,
        file_name: file.name,
        file_size: formatBytes(file.size),
        status: 'uploading',
      },
    ]);

    try {
      const formData = new FormData();
      // Field name the file service expects
      formData.append('file', file);
      // The fileType enum value the service expects
      formData.append('fileType', 'legal_document');
      const token = (typeof window !== 'undefined' ? localStorage.getItem('authToken') : null) ?? '';

      const res = await fetch(`${API_BASE_URL}/v1/files/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      let responseData: any = {};
      try { responseData = await res.json(); } catch { /* non-JSON body */ }

      if (!res.ok) throw new Error(extractErrorMessage(responseData));

      // The upload response returns { id, originalName, ... }
      const fileId: string =
        responseData?.id ??
        responseData?.data?.id ??
        responseData?.fileId ??
        '';

      if (!fileId) throw new Error('File uploaded but ID could not be retrieved. Please try again.');

      setDocs((prev) =>
        prev.map((d) =>
          d.uid === localUid ? { ...d, file_id: fileId, status: 'done' } : d
        )
      );
    } catch (err) {
      setDocs((prev) =>
        prev.map((d) =>
          d.uid === localUid
            ? { ...d, status: 'error', error: extractErrorMessage(err) }
            : d
        )
      );
    }
  }, []);

  // ── Handle multiple files from input or drop ──────────────────────────────
  const handleFiles = useCallback(
    (files: FileList | File[]) => {
      const arr = Array.from(files);
      arr.forEach((file) => uploadOneFile(file, defaultDocTypeId));
    },
    [defaultDocTypeId, uploadOneFile]
  );

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) handleFiles(e.target.files);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) handleFiles(e.dataTransfer.files);
  };

  const removeDoc = (uid: string) => setDocs((prev) => prev.filter((d) => d.uid !== uid));
  const updateDocType = (uid: string, typeId: string) =>
    setDocs((prev) => prev.map((d) => (d.uid === uid ? { ...d, document_type_id: typeId } : d)));

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    const readyDocs = docs.filter((d) => d.status === 'done');
    if (readyDocs.length === 0) {
      setSubmitError('Please upload at least one document before submitting.');
      return;
    }
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';
      const token = (typeof window !== 'undefined' ? localStorage.getItem('authToken') : null) ?? '';

      const body = {
        request_notes: notes.trim() || undefined,
        legal_documents: readyDocs.map((doc): LegalDocumentFileDto => ({
          file_id: doc.file_id,
          document_type_id: doc.document_type_id,
        })),
      };

      const res = await fetch(
        `${API_BASE_URL}/v1/verification/profile/${profileId}/requestVerification`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(body),
        }
      );

      let responseData: any = {};
      try { responseData = await res.json(); } catch { /* non-JSON */ }

      if (!res.ok) throw new Error(extractErrorMessage(responseData));

      setIsSuccess(true);
      onVerified?.();
    } catch (err) {
      setSubmitError(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isDismissed) return null;

  return (
    <>
      {/* ── Banner ───────────────────────────────────────────────────────── */}
      <div className="flex justify-start mb-4">
        <div className="relative bg-gradient-to-r from-[#fff0f4] to-[#ffd9e4]/50 border border-[#ffb3c9] rounded-3xl p-3 md:p-4 shadow-sm w-full">
          <button
            onClick={handleDismiss}
            className="absolute top-2 right-2 text-gray-500 hover:text-gray-700 transition-colors p-1 rounded-full hover:bg-white/50 z-10"
            aria-label="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
          <div className="pr-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex-1">
              <p className="text-sm md:text-base font-semibold text-gray-900 mb-1">
                {t('notVerified', { userName })}
              </p>
              <p className="text-xs md:text-sm text-gray-700 leading-relaxed">
                {t('description')}
              </p>
            </div>
            <button
              onClick={openModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#d81440] text-white rounded-lg hover:bg-[#b5102f] transition-colors font-medium text-xs md:text-sm shadow-sm flex-shrink-0 self-start sm:self-center"
            >
              <ShieldCheck className="w-3.5 h-3.5 md:w-4 md:h-4" />
              <span>{t('verifyNow')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Modal ────────────────────────────────────────────────────────── */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
          onClick={closeModal}
        >
          <div
            className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* ── Success ──────────────────────────────────────────────── */}
            {isSuccess ? (
              <div className="flex flex-col items-center justify-center px-10 py-16 gap-5 text-center">
                <div className="relative">
                  <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center">
                    <CheckCircle2 className="w-11 h-11 text-green-500" />
                  </div>
                  <div className="absolute -top-1 -right-1 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center shadow-sm">
                    <span className="text-white text-[10px] font-bold">✓</span>
                  </div>
                </div>
                <div>
                  <p className="text-xl font-bold text-gray-900 mb-2">Request Submitted!</p>
                  <p className="text-sm text-gray-500 leading-relaxed max-w-sm">
                    Your request has been received successfully. Please note that the verification process is not yet active on the platform. You will be notified as soon as the verification system becomes available and your request can be processed.
                  </p>
                </div>
                <button
                  onClick={() => { setShowModal(false); handleDismiss(); }}
                  className="mt-2 px-8 py-3 bg-[#d81440] text-white rounded-2xl hover:bg-[#b5102f] font-semibold text-sm transition-colors shadow-sm"
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                {/* ── Sticky header ────────────────────────────────────── */}
                <div className="flex-shrink-0 px-8 py-5 border-b border-gray-100 flex items-center justify-between rounded-t-3xl bg-white">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#fff0f4] flex items-center justify-center">
                      <ShieldCheck className="w-5 h-5 text-[#d81440]" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-gray-900 leading-tight">Verify Your Account</h2>
                      <p className="text-xs text-gray-400">Upload your documents for review · usually 2–3 business days</p>
                    </div>
                  </div>
                  <button
                    onClick={closeModal}
                    disabled={isSubmitting}
                    className="p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* ── Scrollable body ──────────────────────────────────── */}
                <div className="flex-1 overflow-y-auto px-8 py-6 space-y-6">

                  {/* ── Identity info block ── */}
                  <div className="rounded-2xl border border-[#FBA557]/30 bg-[#FFF8F0] p-5">
                    {/* Top row: icon + title */}
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-xl bg-[#FBA557]/15 border border-[#FBA557]/25 flex items-center justify-center flex-shrink-0">
                        <BadgeCheck className="w-5 h-5 text-[#FBA557]" />
                      </div>
                      <p className="text-sm font-bold text-gray-900">{t('modalTitle')}</p>
                    </div>
                    {/* Description */}
                    <p className="text-sm text-gray-600 leading-relaxed mb-4">
                      {t('modalDescription')}{' '}
                      Once approved, a{' '}
                      <span className="font-bold text-[#FBA557]">verified badge</span>{' '}
                      will appear on your profile, building trust with clients and collaborators.
                    </p>
                    {/* Trust badges */}
                    <div className="flex flex-wrap gap-2">
                      <span className="inline-flex items-center gap-1.5 bg-white border border-[#FBA557]/30 rounded-xl px-3 py-1.5 text-xs font-medium text-gray-600 shadow-sm">
                        <Users className="w-3.5 h-3.5 text-[#FBA557]" />
                        Builds trust with clients
                      </span>
                      <span className="inline-flex items-center gap-1.5 bg-white border border-[#FBA557]/30 rounded-xl px-3 py-1.5 text-xs font-medium text-gray-600 shadow-sm">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#FBA557]" />
                        Secure &amp; confidential
                      </span>
                    </div>
                  </div>

                  {/* ── Notes ── */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                      Why should you be verified?
                      <span className="ml-2 text-xs font-normal text-gray-400">(optional)</span>
                    </label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={3}
                      placeholder="e.g. I am a professional designer with 5+ years of experience and have completed 50+ projects…"
                      className="w-full px-4 py-3 border border-gray-200 rounded-2xl text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#d81440]/20 focus:border-[#d81440] resize-none transition-all bg-gray-50/50"
                    />
                  </div>

                  {/* ── Divider ── */}
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-px bg-gray-100" />
                    <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">Legal Documents</span>
                    <div className="flex-1 h-px bg-gray-100" />
                  </div>

                  {/* ── Doc types loading / error state ── */}
                  {docTypesLoading && (
                    <div className="flex items-center justify-center gap-2 py-4 text-sm text-gray-500">
                      <Loader2 className="w-4 h-4 animate-spin text-[#d81440]" />
                      Loading document types…
                    </div>
                  )}

                  {docTypesError && !docTypesLoading && (
                    <div className="flex items-start gap-2.5 px-4 py-3 bg-red-50 border border-red-200 rounded-2xl">
                      <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-red-600">{docTypesError}</p>
                        <button
                          onClick={fetchDocTypes}
                          className="text-xs text-[#d81440] font-semibold mt-1 hover:underline"
                        >
                          Try again
                        </button>
                      </div>
                    </div>
                  )}

                  {/* ── Default doc type + drop zone (only when types loaded) ── */}
                  {!docTypesLoading && !docTypesError && docTypes.length > 0 && (
                    <div className="space-y-3">
                      {/* Default type selector row */}
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-gray-500">New files will be tagged as:</p>
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setDefaultPickerOpen((v) => !v)}
                            className="flex items-center gap-2 px-3 py-1.5 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 bg-white hover:border-[#d81440]/40 hover:text-[#d81440] transition-colors"
                          >
                            <CreditCard className="w-3.5 h-3.5 text-[#d81440]" />
                            {defaultType
                              ? defaultType.document_type_name
                              : 'Select type'}
                            <ChevronDown className={`w-3 h-3 text-gray-400 transition-transform ${defaultPickerOpen ? 'rotate-180' : ''}`} />
                          </button>
                          {defaultPickerOpen && (
                            <>
                              <div className="fixed inset-0 z-30" onClick={() => setDefaultPickerOpen(false)} />
                              <div className="absolute top-full right-0 mt-1.5 bg-white border border-gray-200 rounded-2xl shadow-xl z-40 overflow-hidden py-1 min-w-[210px]">
                                {docTypes.map((dt) => (
                                  <button
                                    key={dt.id}
                                    type="button"
                                    onClick={() => { setDefaultDocTypeId(dt.id); setDefaultPickerOpen(false); }}
                                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs transition-colors text-left ${defaultDocTypeId === dt.id
                                      ? 'bg-[#fff0f4] text-[#d81440] font-semibold'
                                      : 'text-gray-700 hover:bg-gray-50'
                                      }`}
                                  >
                                    <CreditCard className={`w-3.5 h-3.5 flex-shrink-0 ${defaultDocTypeId === dt.id ? 'text-[#d81440]' : 'text-gray-400'}`} />
                                    <div className="flex-1 min-w-0">
                                      <p className="truncate">{dt.document_type_name}</p>
                                    </div>
                                    {defaultDocTypeId === dt.id && <CheckCircle2 className="w-3.5 h-3.5 text-[#d81440]" />}
                                  </button>
                                ))}
                              </div>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Drop zone */}
                      <div
                        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOver(false); }}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                        className={`group relative flex flex-col items-center justify-center py-8 border-2 border-dashed rounded-2xl cursor-pointer transition-all select-none ${dragOver
                          ? 'border-[#d81440] bg-[#fff0f4] scale-[1.01]'
                          : 'border-gray-200 bg-gray-50/50 hover:border-[#d81440]/50 hover:bg-[#fff8fa]'
                          }`}
                      >
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-3 shadow-sm transition-all ${dragOver
                          ? 'bg-[#d81440] scale-110'
                          : 'bg-white border border-gray-200 group-hover:border-[#d81440]/30 group-hover:bg-[#fff0f4]'
                          }`}>
                          <Upload className={`w-6 h-6 transition-colors ${dragOver ? 'text-white' : 'text-gray-400 group-hover:text-[#d81440]'}`} />
                        </div>
                        <p className={`text-sm font-semibold transition-colors ${dragOver ? 'text-[#d81440]' : 'text-gray-700'}`}>
                          {dragOver ? 'Release to upload' : 'Drag & drop files here'}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          or click to browse · PDF, JPG, PNG · Multiple files at once
                        </p>
                        <div className={`mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold shadow-sm transition-colors ${dragOver ? 'bg-white text-[#d81440]' : 'bg-[#d81440] text-white group-hover:bg-[#b5102f]'
                          }`}>
                          <Plus className="w-3.5 h-3.5" />
                          Select Files
                        </div>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          multiple
                          className="hidden"
                          onChange={handleFileInputChange}
                        />
                      </div>
                    </div>
                  )}

                  {/* ── Upload status bar ── */}
                  {docs.length > 0 && (
                    <div className="flex items-center justify-between text-xs px-1">
                      <div className="flex items-center gap-3 flex-wrap">
                        {successCount > 0 && (
                          <span className="flex items-center gap-1 text-green-600 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {successCount} ready
                          </span>
                        )}
                        {isAnyUploading && (
                          <span className="flex items-center gap-1 text-amber-500 font-semibold">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            uploading…
                          </span>
                        )}
                        {errorCount > 0 && (
                          <span className="flex items-center gap-1 text-red-500 font-semibold">
                            <AlertCircle className="w-3.5 h-3.5" />
                            {errorCount} failed
                          </span>
                        )}
                      </div>
                      <span className="text-gray-400">
                        {docs.length} file{docs.length !== 1 ? 's' : ''} total
                      </span>
                    </div>
                  )}

                  {/* ── Document rows ── */}
                  {docs.length > 0 && (
                    <div className="rounded-2xl border border-gray-100 overflow-hidden divide-y divide-gray-100 shadow-sm">
                      {docs.map((doc) => (
                        <div
                          key={doc.uid}
                          className={`flex items-center gap-3 px-4 py-3 transition-colors ${doc.status === 'error'
                            ? 'bg-red-50/70'
                            : doc.status === 'uploading'
                              ? 'bg-amber-50/40'
                              : 'bg-white hover:bg-gray-50/60'
                            }`}
                        >
                          {/* Status icon */}
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${doc.status === 'error' ? 'bg-red-100' :
                            doc.status === 'uploading' ? 'bg-amber-100/60' :
                              'bg-[#fff0f4]'
                            }`}>
                            {doc.status === 'uploading' ? (
                              <Loader2 className="w-4 h-4 text-amber-500 animate-spin" />
                            ) : doc.status === 'error' ? (
                              <AlertCircle className="w-4 h-4 text-red-400" />
                            ) : (
                              <CreditCard className="w-4 h-4 text-[#d81440]" />
                            )}
                          </div>

                          {/* File info */}
                          <div className="flex-1 min-w-0 space-y-1">
                            <p className="text-sm font-semibold text-gray-800 truncate leading-tight">
                              {doc.file_name}
                            </p>
                            {doc.status === 'error' ? (
                              <div className="flex items-center gap-2">
                                <p className="text-xs text-red-500 truncate flex-1">{doc.error}</p>
                                <button
                                  onClick={() => removeDoc(doc.uid)}
                                  className="text-[11px] text-[#d81440] font-semibold hover:underline flex-shrink-0"
                                >
                                  Remove &amp; retry
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 flex-wrap">
                                {doc.status === 'done' && (
                                  <DocTypeSelector
                                    value={doc.document_type_id}
                                    onChange={(id) => updateDocType(doc.uid, id)}
                                    docTypes={docTypes}
                                  />
                                )}
                                {doc.file_size && (
                                  <span className="text-[11px] text-gray-400">{doc.file_size}</span>
                                )}
                                {doc.status === 'done' && (
                                  <span className="flex items-center gap-1 text-[10px] font-bold text-green-700 bg-green-100 px-2 py-0.5 rounded-full">
                                    <CheckCircle2 className="w-3 h-3" />
                                    Ready
                                  </span>
                                )}
                                {doc.status === 'uploading' && (
                                  <span className="text-[10px] font-bold text-amber-600 bg-amber-100 px-2 py-0.5 rounded-full">
                                    Uploading…
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Remove */}
                          <button
                            onClick={() => removeDoc(doc.uid)}
                            className="p-1.5 rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 transition-all flex-shrink-0"
                            title="Remove"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}

                      {/* Add more row */}
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full flex items-center justify-center gap-2 py-3 text-xs text-gray-400 hover:text-[#d81440] hover:bg-[#fff8fa] transition-colors bg-gray-50/60 font-medium"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add more files
                      </button>
                    </div>
                  )}

                  {/* ── Submit error ── */}
                  {submitError && (
                    <div className="flex items-start gap-2.5 px-4 py-3 bg-red-50 border border-red-200 rounded-2xl">
                      <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-red-600 leading-relaxed">{submitError}</p>
                    </div>
                  )}
                </div>

                {/* ── Sticky footer ─────────────────────────────────────── */}
                <div className="flex-shrink-0 bg-white border-t border-gray-100 px-8 py-4 rounded-b-3xl flex items-center justify-between gap-3">
                  <div className="text-xs text-gray-400">
                    {successCount > 0 ? (
                      <span className="text-green-600 font-semibold">
                        {successCount} document{successCount !== 1 ? 's' : ''} ready to submit
                      </span>
                    ) : isAnyUploading ? (
                      <span className="text-amber-500 font-medium">Uploading documents…</span>
                    ) : (
                      'No documents uploaded yet'
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={closeModal}
                      disabled={isSubmitting}
                      className="px-5 py-2.5 border border-gray-200 text-gray-600 rounded-2xl hover:bg-gray-50 text-sm font-medium transition-all disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSubmit}
                      disabled={successCount === 0 || isAnyUploading || isSubmitting || docTypesLoading}
                      className="flex items-center gap-2 px-6 py-2.5 bg-[#d81440] text-white rounded-2xl hover:bg-[#b5102f] text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                    >
                      {isSubmitting ? (
                        <><Loader2 className="w-4 h-4 animate-spin" />Submitting…</>
                      ) : (
                        <><ShieldCheck className="w-4 h-4" />Submit for Verification</>
                      )}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}