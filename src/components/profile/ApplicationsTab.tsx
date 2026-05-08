'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { getMyApplications, Application, ApplicationStatus } from '@/services/profile';
import Loading from '@/components/Loading';
import { enumToCamelCase } from '@/lib/utils';
import { Eye, X } from 'lucide-react';

const STATUS_COLORS: Record<string, string> = {
  HIRED: '#aee50b',
  SHORTLISTED: '#9867f6',
  REJECTED: '#f71849',
  WITHDRAWN: '#9C9C9C',
  SUBMITTED: '#f98d21',
};

const formatDate = (dateString?: string) => {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return 'N/A';
    return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
  } catch {
    return 'N/A';
  }
};

const formatStatus = (value?: string) =>
  value
    ? value.toLowerCase().split('_').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ')
    : 'Unknown';

const ApplicationsTab: React.FC = () => {
  const t = useTranslations('profile');
  const tp = useTranslations('portfolio');
  const [selectedStatus, setSelectedStatus] = useState<ApplicationStatus | undefined>(undefined);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const limit = rowsPerPage;

  const {
    data: applicationsData,
    isLoading: isLoadingApplications,
    error: applicationsError,
  } = useQuery({
    queryKey: ['myApplications', currentPage, selectedStatus, limit],
    queryFn: async () => {
      const response = await getMyApplications(currentPage, limit, selectedStatus);
      return response;
    },
    staleTime: 1000 * 60 * 2,
  });

  const applications = applicationsData?.data || [];
  const totalPages = applicationsData?.totalPages || 1;

  if (isLoadingApplications) {
    return <Loading message={tp('loadingApplications')} />;
  }

  if (applicationsError) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <p className="text-red-600 mb-4">{t('failedToLoadApplications')}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-[#d81440] text-white rounded-lg hover:bg-primary transition-colors"
          >
            {t('retry')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Status Filter */}
      <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
        <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => { setSelectedStatus(undefined); setCurrentPage(1); }}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${!selectedStatus ? 'bg-primary text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
        >
          {t('all')}
        </button>
        {(['SUBMITTED', 'SHORTLISTED', 'HIRED', 'REJECTED', 'WITHDRAWN'] as ApplicationStatus[]).map((status) => (
          <button
            key={status}
            onClick={() => { setSelectedStatus(status); setCurrentPage(1); }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${selectedStatus === status ? 'bg-primary text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
          >
            {formatStatus(status)}
          </button>
        ))}
        </div>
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

      {/* Total count */}
      <p className="text-sm text-gray-500">
        Total: <span className="font-semibold text-gray-800">{applicationsData?.total ?? applications.length}</span>
      </p>

      {/* Table */}
      <div className="rounded-xl border border-[#EDEDEF] overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 border-b border-[#EDEDEF]">
            <tr>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">Opportunity</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">Company / Website</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">Location</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">Submitted</th>
              <th className="px-4 py-3 text-right font-semibold text-gray-700">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDEDEF]">
            {applications.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-16 text-center text-gray-500">
                  <div className="flex flex-col items-center gap-3">
                    <svg className="w-12 h-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <p className="font-semibold text-gray-600">{t('noApplicationsYet')}</p>
                    <p className="text-xs text-gray-400">{t('applicationsWillAppear')}</p>
                  </div>
                </td>
              </tr>
            ) : (
              applications.map((application: Application) => (
                <tr key={application.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-gray-900 leading-tight">
                      {application?.opportunity?.title || application?.job_title || 'Application'}
                    </p>
                    <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-[#582898]">
                      {formatStatus(application.status)}
                    </p>
                    {application?.opportunity?.applications_count && (
                      <p className="text-xs text-gray-400 mt-0.5">{application.opportunity.applications_count} interested</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-600 text-xs max-w-[160px] truncate">
                    {application?.opportunity?.company_website || 'N/A'}
                  </td>
                  <td className="px-4 py-3 text-gray-600 text-xs">
                    {application?.opportunity?.work_location
                      ? enumToCamelCase(application.opportunity.work_location)
                      : application?.location || 'N/A'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className="px-2.5 py-1 rounded-full text-[11px] font-semibold text-white whitespace-nowrap"
                      style={{ backgroundColor: STATUS_COLORS[application.status] ?? '#9C9C9C' }}
                    >
                      {formatStatus(application.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                    {formatDate(application.created_at || application.submitted_at)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => setSelectedApplication(application)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View details
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-2 mt-4">
          <p className="text-sm text-gray-500">
            Page {currentPage} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              {t('previous')}
            </button>
            <button
              onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              {t('next')}
            </button>
          </div>
        </div>
      )}

      {/* Application Detail Dialog */}
      {selectedApplication && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setSelectedApplication(null); }}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#EDEDEF]">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Application Details</h2>
                <p className="text-sm text-gray-500">Full information about this application.</p>
              </div>
              <button
                onClick={() => setSelectedApplication(null)}
                className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 grid gap-3 md:grid-cols-2">
              <DetailField label="Opportunity" value={selectedApplication?.opportunity?.title || selectedApplication?.job_title || 'N/A'} />
              <DetailField label="Status" value={formatStatus(selectedApplication.status)} />
              <DetailField label="Company / Website" value={selectedApplication?.opportunity?.company_website || 'N/A'} />
              <DetailField
                label="Work Location"
                value={
                  selectedApplication?.opportunity?.work_location
                    ? enumToCamelCase(selectedApplication.opportunity.work_location)
                    : selectedApplication?.location || 'N/A'
                }
              />
              <DetailField label="Submitted" value={formatDate(selectedApplication.created_at || selectedApplication.submitted_at)} />
              <DetailField label="Application ID" value={selectedApplication.id} mono />
              {selectedApplication?.opportunity?.id && (
                <DetailField label="Opportunity ID" value={selectedApplication.opportunity.id} mono />
              )}
              {selectedApplication?.cover_note && (
                <div className="rounded-lg border border-[#EDEDEF] bg-gray-50 p-3 md:col-span-2">
                  <p className="text-xs text-gray-500 mb-1">Cover Note</p>
                  <p className="text-sm font-medium text-gray-800 whitespace-pre-wrap">{selectedApplication.cover_note}</p>
                </div>
              )}
              {selectedApplication?.expected_budget && (
                <DetailField label="Expected Budget" value={`${selectedApplication.expected_budget} RWF`} />
              )}
              {selectedApplication?.availability_start_date && (
                <DetailField label="Availability Start" value={formatDate(selectedApplication.availability_start_date)} />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const DetailField: React.FC<{ label: string; value: string; mono?: boolean }> = ({ label, value, mono }) => (
  <div className="rounded-lg border border-[#EDEDEF] bg-gray-50 p-3">
    <p className="text-xs text-gray-500 mb-1">{label}</p>
    <p className={`text-sm font-medium text-gray-800 break-all ${mono ? 'font-mono text-xs' : ''}`}>{value}</p>
  </div>
);

export default ApplicationsTab;
