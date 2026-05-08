"use client"

import { useState, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { X, Upload, Trash2, Loader } from 'lucide-react';
import { uploadFile } from '@/services/files';
import { useQueryClient, useQuery } from '@tanstack/react-query';
import { submitVerificationRequest } from '@/services/verification';
import { getLegalDocumentTypes } from '@/services/profile';

interface LegalDocument {
  file_id: string;
  document_type_id: string;
  fileName: string;
  documentTypeName: string;
}

interface VerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  profileId: string;
}

export default function VerificationModal({ isOpen, onClose, profileId }: VerificationModalProps) {
  const t = useTranslations('profile.verification');
  const tLegal = useTranslations('legalDocuments');
  const [requestNotes, setRequestNotes] = useState('');
  const [documents, setDocuments] = useState<LegalDocument[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedDocType, setSelectedDocType] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  // Fetch document types from API
  const { data: documentTypesResponse, isLoading: isLoadingDocTypes } = useQuery({
    queryKey: ['legalDocumentTypes'],
    queryFn: async () => {
      const response = await getLegalDocumentTypes();
      return (response.data || []).filter(type => type.is_active);
    },
  });

  const documentTypes = documentTypesResponse || [];

  if (!isOpen) return null;

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || !selectedDocType) {
      alert(tLegal('selectTypeFirst'));
      return;
    }

    setIsUploading(true);
    try {
      for (const file of files) {
        const response = await uploadFile(file, profileId);
        const fileId = response.fileId;

        const selectedDocTypeObj = documentTypes.find(dt => dt.id === selectedDocType);
        const docTypeName = selectedDocTypeObj?.document_type_name || selectedDocType;
        
        setDocuments(prev => [...prev, {
          file_id: fileId,
          document_type_id: selectedDocType,
          fileName: file.name,
          documentTypeName: docTypeName
        }]);
      }
      setSelectedDocType('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error: any) {
      console.error('Error uploading file:', error);
      alert(error.message || 'Failed to upload file');
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveDocument = (index: number) => {
    setDocuments(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!requestNotes.trim()) {
      alert(t('pleaseEnterNotes'));
      return;
    }

    if (documents.length === 0) {
      alert(t('pleaseUploadDocument'));
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        request_notes: requestNotes,
        legal_documents: documents.map(doc => ({
          file_id: doc.file_id,
          document_type_id: doc.document_type_id
        }))
      };

      await submitVerificationRequest(profileId, payload);

      // Invalidate verification requests query
      queryClient.invalidateQueries({ queryKey: ['verificationRequests', profileId] });
      queryClient.invalidateQueries({ queryKey: ['publicProfile'] });
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });

      alert(`${t('requestSubmittedTitle')}\n\n${t('requestSubmittedDescription')}`);
      handleClose();
    } catch (error: any) {
      console.error('Error submitting verification request:', error);
      alert(error.response?.data?.message || t('submitFailed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setRequestNotes('');
    setDocuments([]);
    setSelectedDocType('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 sticky top-0 bg-white z-10">
          <h2 className="text-2xl font-bold text-gray-900">{t('modalTitle')}</h2>
          <button
            onClick={handleClose}
            className="text-gray-500 hover:text-gray-700 transition-colors"
            aria-label={t('close')}
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Description */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-900">
              {t('modalDescription')}
            </p>
          </div>

          {/* Request Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">
              {t('requestNotes')} *
            </label>
            <textarea
              value={requestNotes}
              onChange={(e) => setRequestNotes(e.target.value)}
              placeholder={t('requestNotesPlaceholder')}
              rows={4}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
              maxLength={500}
            />
            <p className="text-xs text-gray-500 mt-1">
              {requestNotes.length}/500 {t('characters')}
            </p>
          </div>

          {/* Document Type Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">
              {tLegal('documentType')} *
            </label>
            {isLoadingDocTypes ? (
              <div className="flex items-center justify-center py-2 text-gray-500">
                <Loader className="w-4 h-4 animate-spin mr-2" />
                <span className="text-sm">{t('loading') || 'Loading...'}</span>
              </div>
            ) : documentTypes.length === 0 ? (
              <div className="text-sm text-red-600 py-2">
                {t('noDocumentTypesAvailable') || 'No document types available'}
              </div>
            ) : (
              <select
                value={selectedDocType}
                onChange={(e) => setSelectedDocType(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option value="">{tLegal('selectType')}</option>
                {documentTypes.map(type => (
                  <option key={type.id} value={type.id}>
                    {type.document_type_name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* File Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">
              {tLegal('documentFile')} *
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              multiple
              onChange={handleFileSelect}
              disabled={!selectedDocType || isUploading || isLoadingDocTypes || documentTypes.length === 0}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={!selectedDocType || isUploading || isLoadingDocTypes || documentTypes.length === 0}
              className="w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-primary disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              {isUploading ? (
                <>
                  <Loader className="w-5 h-5 animate-spin" />
                  <span>{tLegal('uploading')}</span>
                </>
              ) : (
                <>
                  <Upload className="w-5 h-5" />
                  <span>{tLegal('clickToUpload')}</span>
                </>
              )}
            </button>
            <p className="text-xs text-gray-500 mt-2">{tLegal('fileFormats')}</p>
          </div>

          {/* Uploaded Documents */}
          {documents.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-gray-900 mb-3">
                {tLegal('uploadedDocuments')} ({documents.length})
              </h3>
              <div className="space-y-2">
                {documents.map((doc, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-gray-50 border border-gray-200 rounded-lg"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {doc.fileName}
                      </p>
                      <p className="text-xs text-gray-500">
                        {doc.documentTypeName}
                      </p>
                    </div>
                    <button
                      onClick={() => handleRemoveDocument(index)}
                      className="ml-4 text-red-600 hover:text-red-700 transition-colors"
                      aria-label={t('remove')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* No Documents Message */}
          {documents.length === 0 && (
            <div className="text-center py-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-500">{tLegal('noDocuments')}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 p-6 border-t border-gray-200 sticky bottom-0 bg-white">
          <button
            onClick={handleClose}
            className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors font-medium"
            disabled={isSubmitting}
          >
            {t('cancel')}
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting || documents.length === 0 || !requestNotes.trim()}
            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium flex items-center gap-2"
          >
            {isSubmitting && <Loader className="w-4 h-4 animate-spin" />}
            <span>{t('submitVerification')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
