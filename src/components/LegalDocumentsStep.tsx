'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { 
  getLegalDocumentTypes, 
  uploadLegalDocument, 
  getProfileLegalDocuments, 
  deleteLegalDocument,
  uploadFile,
  FileType,
  deleteFile,
  LegalDocumentType,
  LegalDocument,
} from '@/services/profile';

interface LegalDocumentsStepProps {
  profileId: string | null;
  onComplete?: () => void;
}

export default function LegalDocumentsStep({ profileId, onComplete }: LegalDocumentsStepProps) {
  const t = useTranslations('legalDocuments');
  const [documentTypes, setDocumentTypes] = useState<LegalDocumentType[]>([]);
  const [existingDocuments, setExistingDocuments] = useState<LegalDocument[]>([]);
  const [selectedType, setSelectedType] = useState<string>('');
  const [uploadedFileId, setUploadedFileId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load document types and existing documents
  useEffect(() => {
    if (profileId) {
      loadData();
    }
  }, [profileId]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [typesResponse, documentsResponse] = await Promise.all([
        getLegalDocumentTypes(),
        getProfileLegalDocuments(profileId!),
      ]);
      setDocumentTypes(typesResponse.data || []);
      setExistingDocuments(documentsResponse.data || []);
    } catch (error: any) {
      console.error('Error loading legal documents:', error);
      setError(error.response?.data?.message || 'Failed to load legal documents');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0] || !selectedType) {
      return;
    }

    const file = e.target.files[0];
    setIsUploading(true);
    setError(null);

    try {
      // Upload file to file service
      const fileUploadResponse = await uploadFile(file, FileType.LEGAL_DOCUMENT, 'Legal document');
      const fileId = fileUploadResponse.id || fileUploadResponse.data?.id;
      
      if (!fileId) {
        throw new Error('Failed to get file ID from upload');
      }

      setUploadedFileId(fileId);

      // Upload document to profile
      if (profileId) {
        await uploadLegalDocument(profileId, {
          document_type_id: selectedType,
          file_id: fileId,
        });

        // Reload documents
        await loadData();
        setSelectedType('');
        setUploadedFileId(null);
        if (e.target) {
          e.target.value = '';
        }
      }
    } catch (error: any) {
      console.error('Error uploading legal document:', error);
      setError(error.response?.data?.message || 'Failed to upload document');
      // Delete uploaded file if document upload failed
      if (uploadedFileId) {
        try {
          await deleteFile(uploadedFileId);
        } catch (deleteError) {
          console.warn('Failed to delete uploaded file:', deleteError);
        }
        setUploadedFileId(null);
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteDocument = async (documentId: string, fileId: string) => {
    if (!confirm('Are you sure you want to delete this document?')) {
      return;
    }

    try {
      // Delete from profile
      await deleteLegalDocument(documentId);
      // Delete file from file service
      try {
        await deleteFile(fileId);
      } catch (fileError) {
        console.warn('Failed to delete file from file service:', fileError);
      }
      // Reload documents
      await loadData();
    } catch (error: any) {
      console.error('Error deleting document:', error);
      setError(error.response?.data?.message || 'Failed to delete document');
    }
  };

  const getVerificationStatusColor = (status: string) => {
    switch (status) {
      case 'VERIFIED':
        return 'bg-green-100 text-green-800';
      case 'REJECTED':
        return 'bg-red-100 text-red-800';
      case 'PENDING':
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto">
      <div className="mb-8">
        <h2 className="text-2xl font-bold uppercase tracking-widest text-black mb-2">{t('title')}</h2>
        <p className="text-gray-600">{t('subtitle')}</p>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Upload Section */}
      <div className="bg-white rounded-2xl p-6 mb-6 border border-gray-200">
        <h3 className="text-lg font-semibold text-black mb-4">{t('uploadTitle')}</h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t('documentType')}
            </label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              disabled={isUploading || isLoading}
            >
              <option value="">{t('selectType')}</option>
              {documentTypes
                .filter(type => type.is_active)
                .map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.document_type_name}
                    {type.description && ` - ${type.description}`}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t('documentFile')}
            </label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-primary transition-colors">
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleFileUpload}
                disabled={!selectedType || isUploading || isLoading}
                className="hidden"
                id="legal-document-upload"
              />
              <label
                htmlFor="legal-document-upload"
                className={`cursor-pointer flex flex-col items-center ${!selectedType || isUploading ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {isUploading ? (
                  <div className="flex items-center gap-2">
                    <svg className="w-6 h-6 text-primary animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    <span className="text-gray-600">{t('uploading')}</span>
                  </div>
                ) : (
                  <>
                    <svg className="w-12 h-12 text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    <p className="text-sm text-gray-600">
                      {selectedType ? t('clickToUpload') : t('selectTypeFirst')}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">{t('fileFormats')}</p>
                  </>
                )}
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Existing Documents */}
      <div className="bg-white rounded-2xl p-6 border border-gray-200">
        <h3 className="text-lg font-semibold text-black mb-4">{t('uploadedDocuments')}</h3>
        
        {isLoading ? (
          <div className="text-center py-8">
            <svg className="w-8 h-8 text-gray-400 animate-spin mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </div>
        ) : existingDocuments.length === 0 ? (
          <p className="text-gray-500 text-center py-8">{t('noDocuments')}</p>
        ) : (
          <div className="space-y-3">
            {existingDocuments.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-4 flex-1">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-black">
                      {doc.document_type?.document_type_name || 'Unknown Type'}
                    </p>
                    <p className="text-sm text-gray-500">
                      {new Date(doc.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getVerificationStatusColor(doc.verification_status)}`}>
                    {doc.verification_status}
                  </span>
                </div>
                <button
                  onClick={() => handleDeleteDocument(doc.id, doc.file_id)}
                  className="ml-4 p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  title="Delete"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

