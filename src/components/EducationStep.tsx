'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useTranslations } from 'next-intl';

export interface FormalEducation {
  id: string;
  institution: string;
  degree: string;
  period: string;
  apiId?: string; // ID from API if it exists
}

export interface InformalEducation {
  id: string;
  name: string;
  provider?: string;
  completionDate?: string;
  apiId?: string; // ID from API if it exists
}

export interface Certificate {
  id: string;
  name: string;
  organization?: string;
  description?: string;
  credentialId?: string;
  apiId?: string; // ID from API if it exists
}

interface EducationStepProps {
  formalEducation: FormalEducation | null;
  informalEducations: InformalEducation[];
  certificates: Certificate[];
  profileId: string | null;
  errors: { formal?: string; informal?: string };
  onFormalChange: (field: keyof FormalEducation, value: string) => void;
  onInformalChange: (id: string, field: keyof InformalEducation, value: string) => void;
  onCertificateChange: (id: string, field: keyof Certificate, value: string) => void;
  onAddInformal: () => void;
  onAddCertificate: () => void;
  onRemoveFormal: () => void;
  onRemoveInformal: (id: string) => void;
  onRemoveCertificate: (id: string) => void;
}

export default function EducationStep({
  formalEducation,
  informalEducations,
  certificates,
  profileId,
  errors,
  onFormalChange,
  onInformalChange,
  onCertificateChange,
  onAddInformal,
  onAddCertificate,
  onRemoveFormal,
  onRemoveInformal,
  onRemoveCertificate,
}: EducationStepProps) {
  const t = useTranslations('education');

  // Track expanded state for items being edited (no collapse functionality)
  const [expandedItems, setExpandedItems] = useState<{
    informal: Set<string>;
    certificates: Set<string>;
  }>({
    informal: new Set(),
    certificates: new Set(),
  });

  // Track temporary input value for empty fields
  const [tempInformalName, setTempInformalName] = useState('');
  const [tempInformalProvider, setTempInformalProvider] = useState('');
  const [tempInformalCompletionDate, setTempInformalCompletionDate] = useState('');
  const [tempCertificateName, setTempCertificateName] = useState('');

  // Track previous lengths to detect new items
  const [prevInformalLength, setPrevInformalLength] = useState(informalEducations.length);
  const [prevCertificatesLength, setPrevCertificatesLength] = useState(certificates.length);

  // Refs to maintain focus when items move between lists
  const certificateInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});
  const [focusedCertificateId, setFocusedCertificateId] = useState<string | null>(null);

  // Filter out empty items (only show if they have at least a name)
  const hasData = useCallback((item: { name?: string; institution?: string }) => {
    return (item.name && item.name.trim()) || (item.institution && item.institution.trim());
  }, []);

  // Track which items are currently being edited (expanded)
  const editingInformalIds = expandedItems.informal;
  const editingCertificateIds = expandedItems.certificates;

  // Show items that have data OR are currently being edited
  const filteredInformalEducations = useMemo(() =>
    informalEducations.filter(edu =>
      hasData(edu) || editingInformalIds.has(edu.id)
    ), [informalEducations, editingInformalIds, hasData]
  );

  const filteredCertificates = useMemo(() =>
    certificates.filter(cert =>
      hasData(cert) || editingCertificateIds.has(cert.id)
    ), [certificates, editingCertificateIds, hasData]
  );

  // Find empty items that should be shown for editing (only if not already in filtered list)
  const emptyInformal = useMemo(() =>
    informalEducations.find(edu =>
      !hasData(edu) && !editingInformalIds.has(edu.id) && !filteredInformalEducations.some(f => f.id === edu.id)
    ), [informalEducations, editingInformalIds, filteredInformalEducations, hasData]
  );

  const emptyCertificate = useMemo(() =>
    certificates.find(cert =>
      !hasData(cert) && !editingCertificateIds.has(cert.id) && !filteredCertificates.some(f => f.id === cert.id)
    ), [certificates, editingCertificateIds, filteredCertificates, hasData]
  );

  // Auto-expand newly created items when "+ Add" is clicked
  useEffect(() => {
    if (informalEducations.length > prevInformalLength) {
      // A new item was added
      const newItem = informalEducations[informalEducations.length - 1];
      if (newItem && !hasData(newItem)) {
        setExpandedItems(prev => ({
          ...prev,
          informal: new Set([...prev.informal, newItem.id]),
        }));
      }
      setPrevInformalLength(informalEducations.length);
    } else if (informalEducations.length < prevInformalLength) {
      // An item was removed, update the length
      setPrevInformalLength(informalEducations.length);
    }
  }, [informalEducations.length, prevInformalLength, hasData]);

  useEffect(() => {
    if (certificates.length > prevCertificatesLength) {
      // A new item was added
      const newItem = certificates[certificates.length - 1];
      if (newItem && !hasData(newItem)) {
        setExpandedItems(prev => ({
          ...prev,
          certificates: new Set([...prev.certificates, newItem.id]),
        }));
      }
      setPrevCertificatesLength(certificates.length);
    } else if (certificates.length < prevCertificatesLength) {
      // An item was removed, update the length
      setPrevCertificatesLength(certificates.length);
    }
  }, [certificates.length, prevCertificatesLength, hasData]);

  // Sync temp values when empty items are created (only run when empty item changes)
  useEffect(() => {
    if (emptyInformal?.id && tempInformalName.trim()) {
      onInformalChange(emptyInformal.id, 'name', tempInformalName);
      if (tempInformalProvider.trim()) {
        onInformalChange(emptyInformal.id, 'provider', tempInformalProvider);
      }
      if (tempInformalCompletionDate.trim()) {
        onInformalChange(emptyInformal.id, 'completionDate', tempInformalCompletionDate);
      }
      setExpandedItems(prev => ({
        ...prev,
        informal: new Set([...prev.informal, emptyInformal.id]),
      }));
      setTempInformalName('');
      setTempInformalProvider('');
      setTempInformalCompletionDate('');
    }
    // Note: tempInformalProvider and tempInformalCompletionDate are intentionally not in dependencies - they're only synced when name is set
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emptyInformal?.id, tempInformalName, onInformalChange]);

  useEffect(() => {
    if (emptyCertificate?.id && tempCertificateName.trim()) {
      onCertificateChange(emptyCertificate.id, 'name', tempCertificateName);
      setExpandedItems(prev => ({
        ...prev,
        certificates: new Set([...prev.certificates, emptyCertificate.id]),
      }));
      setTempCertificateName('');
    }
  }, [emptyCertificate?.id, tempCertificateName, onCertificateChange]);

  // Restore focus when certificate moves from emptyCertificate to filteredCertificates
  useEffect(() => {
    if (focusedCertificateId) {
      const input = certificateInputRefs.current[focusedCertificateId];
      if (input) {
        // Use setTimeout to ensure DOM has updated
        setTimeout(() => {
          input.focus();
          // Restore cursor position if possible
          const length = input.value.length;
          input.setSelectionRange(length, length);
          // Clear the focus tracking after restoring
          setFocusedCertificateId(null);
        }, 0);
      }
    }
  }, [filteredCertificates, focusedCertificateId]);
  // Show formal education if it exists (even if empty, to allow editing)
  const hasFormalEducation = formalEducation !== null;


  return (
    <div className="space-y-8 w-full">
      {/* Info Banner */}
      <div className="border border-dashed border-primary bg-[#fff0f4] rounded-full p-2 flex items-center gap-2">
        <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center flex-shrink-0 mt-0.5">
          <span className="text-white text-sm font-bold">i</span>
        </div>
        <p className="text-xs text-gray-700">{t('infoBanner') || 'Add your education information. Formal education is limited to 1 entry.'}</p>
      </div>

      {/* Formal Education Section - Limited to 1 */}
      <div>
        <p className="text-xl md:text-2xl lg:text-2xl font-bold text-black">{t('formalEducation')}</p>

        {errors.formal && (
          <p className="text-red-600 text-sm mb-2">{errors.formal}</p>
        )}

        {hasFormalEducation ? (
          <div className="mb-4 p-4 border border-primary rounded-lg bg-white">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg bg-[#ffd9e4] flex items-center justify-center flex-shrink-0">
                <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
              <div className="flex-1">
                <div className="space-y-2">
                  <input
                    type="text"
                    placeholder={t('institutionPlaceholder')}
                    value={formalEducation.institution}
                    onChange={(e) => onFormalChange('institution', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4] font-semibold"
                  />
                  <input
                    type="text"
                    placeholder={t('degreePlaceholder')}
                    value={formalEducation.degree}
                    onChange={(e) => onFormalChange('degree', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4] text-sm"
                  />
                  <input
                    type="text"
                    placeholder={t('periodPlaceholder')}
                    value={formalEducation.period}
                    onChange={(e) => onFormalChange('period', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4] text-sm"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={onRemoveFormal}
                  className="text-red-600 hover:text-red-800"
                  title={t('clear') || 'Remove'}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <button
            onClick={() => {
              // Initialize formal education with empty values
              onFormalChange('institution', '');
            }}
            className="px-4 py-2 border border-dashed border-gray-300 rounded-full text-gray-600 hover:border-primary hover:text-primary transition-colors"
          >
            + Add Formal Education
          </button>
        )}
      </div>

      {/* Informal Education Section - Unlimited */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <p className="text-xl md:text-2xl lg:text-2xl font-bold text-black">{t('informalEducation')}</p>

          <button
            onClick={onAddInformal}
            className="px-4 py-2 bg-[#d81440] text-white rounded-full text-sm hover:bg-primary transition-colors"
          >
            + Add
          </button>
        </div>
        {errors.informal && (
          <p className="text-red-600 text-sm mb-2">{errors.informal}</p>
        )}

        {filteredInformalEducations.length > 0 ? (
          filteredInformalEducations.map((edu) => {
            return (
              <div key={edu.id} className="mb-4 p-4 border border-gray-200 rounded-lg bg-white">
                <div className="flex items-start gap-4">
                  <div className="flex-1">
                    <div className="space-y-2">
                      <input
                        type="text"
                        placeholder={t('namePlaceholder') || 'Course name'}
                        value={edu.name || ''}
                        onChange={(e) => onInformalChange(edu.id, 'name', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4]"
                      />
                      <input
                        type="text"
                        placeholder="Provider (e.g., Udemy, Coursera)"
                        value={edu.provider || ''}
                        onChange={(e) => onInformalChange(edu.id, 'provider', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4] text-sm"
                      />
                      <input
                        type="date"
                        placeholder="Completion date"
                        value={edu.completionDate || ''}
                        onChange={(e) => onInformalChange(edu.id, 'completionDate', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4] text-sm"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => onRemoveInformal(edu.id)}
                      className="text-red-600 hover:text-red-800"
                      title={t('clear') || 'Remove'}
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        ) : null}

        {/* Show empty field if no items at all */}
        {filteredInformalEducations.length === 0 && informalEducations.length === 0 ? (
          <div className="mb-4 p-4 border border-gray-200 rounded-lg bg-white">
            <div className="flex items-start gap-4">
              <div className="flex-1 space-y-2">
                <input
                  type="text"
                  placeholder={t('namePlaceholder') || 'Course name'}
                  value={tempInformalName}
                  onChange={(e) => {
                    const value = e.target.value;
                    setTempInformalName(value);
                  }}
                  onBlur={() => {
                    // Only create/update item when user leaves the field, not on every keystroke
                    if (tempInformalName.trim()) {
                      if (informalEducations.length === 0) {
                        onAddInformal();
                        // Value will be synced by useEffect when item is created
                      } else {
                        const firstEmpty = informalEducations.find(edu => !hasData(edu));
                        if (firstEmpty) {
                          onInformalChange(firstEmpty.id, 'name', tempInformalName);
                          if (tempInformalProvider.trim()) {
                            onInformalChange(firstEmpty.id, 'provider', tempInformalProvider);
                          }
                          if (tempInformalCompletionDate.trim()) {
                            onInformalChange(firstEmpty.id, 'completionDate', tempInformalCompletionDate);
                          }
                          setExpandedItems(prev => ({
                            ...prev,
                            informal: new Set([...prev.informal, firstEmpty.id]),
                          }));
                          setTempInformalName('');
                          setTempInformalProvider('');
                          setTempInformalCompletionDate('');
                        }
                      }
                    }
                  }}
                  onKeyDown={(e) => {
                    // Create item on Enter key
                    if (e.key === 'Enter' && tempInformalName.trim()) {
                      e.preventDefault();
                      if (informalEducations.length === 0) {
                        onAddInformal();
                      } else {
                        const firstEmpty = informalEducations.find(edu => !hasData(edu));
                        if (firstEmpty) {
                          onInformalChange(firstEmpty.id, 'name', tempInformalName);
                          if (tempInformalProvider.trim()) {
                            onInformalChange(firstEmpty.id, 'provider', tempInformalProvider);
                          }
                          if (tempInformalCompletionDate.trim()) {
                            onInformalChange(firstEmpty.id, 'completionDate', tempInformalCompletionDate);
                          }
                          setExpandedItems(prev => ({
                            ...prev,
                            informal: new Set([...prev.informal, firstEmpty.id]),
                          }));
                          setTempInformalName('');
                          setTempInformalProvider('');
                          setTempInformalCompletionDate('');
                        }
                      }
                    }
                  }}
                  className="w-full px-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4]"
                />
                <input
                  type="text"
                  placeholder="Provider (e.g., Udemy, Coursera)"
                  value={tempInformalProvider}
                  onChange={(e) => {
                    setTempInformalProvider(e.target.value);
                  }}
                  className="w-full px-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4] text-sm"
                />
                <input
                  type="date"
                  placeholder="Completion date"
                  value={tempInformalCompletionDate}
                  onChange={(e) => {
                    setTempInformalCompletionDate(e.target.value);
                  }}
                  className="w-full px-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4] text-sm"
                />
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Certificates Section - Unlimited */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <p className="text-xl md:text-2xl lg:text-2xl font-bold text-black">{t('certificates') || 'Certificates'}</p>

          <button
            onClick={onAddCertificate}
            className="px-4 py-2 bg-[#d81440] text-white rounded-full text-sm hover:bg-primary transition-colors"
          >
            + Add
          </button>
        </div>

        {filteredCertificates.length > 0 ? (
          filteredCertificates.map((cert) => {
            return (
              <div key={cert.id} className="mb-4 p-4 border border-gray-200 rounded-lg bg-white">
                <div className="flex items-start gap-4">
                  <div className="flex-1">
                    <div className="space-y-2">
                      <input
                        ref={(el) => {
                          certificateInputRefs.current[cert.id] = el;
                        }}
                        type="text"
                        placeholder="Certificate name"
                        value={cert.name || ''}
                        onChange={(e) => {
                          onCertificateChange(cert.id, 'name', e.target.value);
                          // Ensure item stays in expanded set to prevent re-render issues
                          if (!expandedItems.certificates.has(cert.id)) {
                            setExpandedItems(prev => ({
                              ...prev,
                              certificates: new Set([...prev.certificates, cert.id]),
                            }));
                          }
                        }}
                        className="w-full px-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4]"
                      />
                      <input
                        type="text"
                        placeholder="Issuing organization"
                        value={cert.organization || ''}
                        onChange={(e) => onCertificateChange(cert.id, 'organization', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4] text-sm"
                      />
                      <textarea
                        placeholder="Description"
                        value={cert.description || ''}
                        onChange={(e) => onCertificateChange(cert.id, 'description', e.target.value)}
                        rows={3}
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4] text-sm resize-none"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => onRemoveCertificate(cert.id)}
                      className="text-red-600 hover:text-red-800"
                      title={t('clear') || 'Remove'}
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        ) : null}

        {/* Show empty item for editing if it exists, or show empty field if no items */}
        {emptyCertificate ? (
          <div className="mb-4 p-4 border border-gray-200 rounded-lg bg-white">
            <div className="flex items-start gap-4">
              <div className="flex-1">
                <div className="space-y-2">
                  <input
                    ref={(el) => {
                      certificateInputRefs.current[emptyCertificate.id] = el;
                    }}
                    type="text"
                    placeholder="Certificate name"
                    value={emptyCertificate.name || ''}
                    onChange={(e) => {
                      const value = e.target.value;
                      const wasFocused = document.activeElement === e.target;
                      onCertificateChange(emptyCertificate.id, 'name', value);
                      // Auto-expand when user starts typing
                      if (!expandedItems.certificates.has(emptyCertificate.id)) {
                        setExpandedItems(prev => ({
                          ...prev,
                          certificates: new Set([...prev.certificates, emptyCertificate.id]),
                        }));
                        // Track that this certificate should maintain focus
                        if (wasFocused) {
                          setFocusedCertificateId(emptyCertificate.id);
                        }
                      }
                    }}
                    className="w-full px-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4]"
                  />
                  <input
                    type="text"
                    placeholder="Issuing organization"
                    value={emptyCertificate.organization || ''}
                    onChange={(e) => onCertificateChange(emptyCertificate.id, 'organization', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4] text-sm"
                  />
                  <textarea
                    placeholder="Description"
                    value={emptyCertificate.description || ''}
                    onChange={(e) => onCertificateChange(emptyCertificate.id, 'description', e.target.value)}
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4] text-sm resize-none"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => onRemoveCertificate(emptyCertificate.id)}
                  className="text-red-600 hover:text-red-800"
                  title={t('clear') || 'Remove'}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        ) : filteredCertificates.length === 0 ? (
          <div className="mb-4 p-4 border border-gray-200 rounded-lg bg-white">
            <div className="flex items-start gap-4">
              <div className="flex-1 space-y-2">
                <input
                  type="text"
                  placeholder="Certificate name"
                  value={tempCertificateName}
                  onChange={(e) => {
                    const value = e.target.value;
                    setTempCertificateName(value);
                  }}
                  onBlur={() => {
                    // Only create/update item when user leaves the field, not on every keystroke
                    if (tempCertificateName.trim()) {
                      if (certificates.length === 0) {
                        onAddCertificate();
                        // Value will be synced by useEffect when item is created
                      } else {
                        const firstEmpty = certificates.find(cert => !hasData(cert));
                        if (firstEmpty) {
                          onCertificateChange(firstEmpty.id, 'name', tempCertificateName);
                          setExpandedItems(prev => ({
                            ...prev,
                            certificates: new Set([...prev.certificates, firstEmpty.id]),
                          }));
                          setTempCertificateName('');
                        }
                      }
                    }
                  }}
                  onKeyDown={(e) => {
                    // Create item on Enter key
                    if (e.key === 'Enter' && tempCertificateName.trim()) {
                      e.preventDefault();
                      if (certificates.length === 0) {
                        onAddCertificate();
                      } else {
                        const firstEmpty = certificates.find(cert => !hasData(cert));
                        if (firstEmpty) {
                          onCertificateChange(firstEmpty.id, 'name', tempCertificateName);
                          setExpandedItems(prev => ({
                            ...prev,
                            certificates: new Set([...prev.certificates, firstEmpty.id]),
                          }));
                          setTempCertificateName('');
                        }
                      }
                    }
                  }}
                  className="w-full px-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4]"
                />
                <input
                  type="text"
                  placeholder="Issuing organization"
                  className="w-full px-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4] text-sm"
                  disabled
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    placeholder="Issue date"
                    className="w-full px-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4] text-sm"
                    disabled
                  />
                  <input
                    type="date"
                    placeholder="Expiry date (optional)"
                    className="w-full px-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4] text-sm"
                    disabled
                  />
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
