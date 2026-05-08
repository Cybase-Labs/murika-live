'use client';

import React, { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { Trash2, Plus } from 'lucide-react';
import { WorkExperienceDto } from '@/services/profile';

interface WorkExperienceStepProps {
  workExperiences: WorkExperienceDto[];
  profileId: string | null;
  errors?: { workExperience?: string };
  onChange: (index: number, field: keyof WorkExperienceDto, value: string) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
}

export default function WorkExperienceStep({
  workExperiences,
  profileId,
  errors,
  onChange,
  onAdd,
  onRemove,
}: WorkExperienceStepProps) {
  const t = useTranslations('workExperience');

  const hasCoreData = (item: WorkExperienceDto) => {
    return Boolean(item.job_title?.trim() && item.company?.trim() && item.start_date?.trim());
  };

  const existingWorkExperiences = useMemo(
    () =>
      workExperiences
        .map((exp, index) => ({ exp, index }))
        .filter(({ exp }) => Boolean(exp.id) && hasCoreData(exp)),
    [workExperiences]
  );

  const draftWorkExperiences = useMemo(
    () =>
      workExperiences
        .map((exp, index) => ({ exp, index }))
        .filter(({ exp }) => !exp.id),
    [workExperiences]
  );

  return (
    <div className="space-y-6 w-full">
      {errors?.workExperience && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {errors.workExperience}
        </div>
      )}

      {existingWorkExperiences.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-700">
            Existing Work Experience
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {existingWorkExperiences.map(({ exp, index }) => (
              <div
                key={exp.id || `existing-exp-${index}`}
                className="rounded-xl border border-gray-200 bg-gradient-to-br from-gray-50 to-gray-100 p-4 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{exp.job_title}</p>
                    <p className="text-xs text-gray-700 truncate">{exp.company}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      {exp.start_date}
                      {exp.end_date ? ` - ${exp.end_date}` : ' - Present'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemove(index)}
                    className="p-1 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors flex-shrink-0"
                    title={t('remove') || 'Remove'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-4">
        {draftWorkExperiences.map(({ exp, index }) => (
          <div
            key={exp.id || `exp-${index}`}
            className="border border-gray-200 rounded-lg p-5 bg-white shadow-sm"
          >
            <div className="flex items-start justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900 uppercase tracking-wider">
                {exp.job_title || 'New Work Experience'}
              </h3>
              {workExperiences.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemove(index)}
                  className="p-1.5 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors flex-shrink-0"
                  title={t('remove') || 'Remove'}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  {t('jobTitle') || 'Job Title'} <span className="text-[#d81440]">*</span>
                </label>
                <input
                  type="text"
                  value={exp.job_title || ''}
                  onChange={(e) => onChange(index, 'job_title', e.target.value)}
                  placeholder={t('jobTitlePlaceholder') || 'e.g., Software Engineer'}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#d81440] focus:border-transparent bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  {t('company') || 'Company'} <span className="text-[#d81440]">*</span>
                </label>
                <input
                  type="text"
                  value={exp.company || ''}
                  onChange={(e) => onChange(index, 'company', e.target.value)}
                  placeholder={t('companyPlaceholder') || 'e.g., Tech Company Inc.'}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#d81440] focus:border-transparent bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  {t('startDate') || 'Start Date'} <span className="text-[#d81440]">*</span>
                </label>
                <input
                  type="date"
                  value={exp.start_date || ''}
                  onChange={(e) => onChange(index, 'start_date', e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#d81440] focus:border-transparent bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  {t('endDate') || 'End Date'} <span className="text-gray-500">(Optional)</span>
                </label>
                <input
                  type="date"
                  value={exp.end_date || ''}
                  onChange={(e) => onChange(index, 'end_date', e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#d81440] focus:border-transparent bg-white"
                />
                <p className="text-xs text-gray-500 mt-1.5">
                  {t('endDateHint') || 'Leave empty if currently working here'}
                </p>
              </div>
            </div>

            <div className="mt-5">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                {t('description') || 'Description'} <span className="text-gray-500">(Optional)</span>
              </label>
              <textarea
                value={exp.description || ''}
                onChange={(e) => onChange(index, 'description', e.target.value)}
                placeholder={t('descriptionPlaceholder') || 'Describe your responsibilities and achievements...'}
                rows={3}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#d81440] focus:border-transparent resize-none bg-white"
              />
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={onAdd}
        className="w-full py-3 cursor-pointer border-2 border-dashed border-[#d81440] rounded-lg text-[#d81440] hover:border-[#b80930] hover:text-[#b80930] hover:bg-red-50/30 transition-all font-semibold flex items-center justify-center gap-2"
      >
        <Plus className="w-4 h-4" />
        {t('addWorkExperience') || 'Add Work Experience'}
      </button>
    </div>
  );
}

