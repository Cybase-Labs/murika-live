// 'use client';

// import { useState, useEffect, useRef } from 'react';
// import { X, Clock, FileText, GraduationCap } from 'lucide-react';
// import { fetchOpportunityById, updateOpportunity, EStatus } from '@/services/opportunity';
// import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
// import { useTranslations } from 'next-intl';
// import axios from 'axios';
// import { getAuthToken } from '@/services/auth';
// import Loading from './Loading';
// import { calculateJobDurationDates, enumToCamelCase } from '@/lib/utils';
// import { DollarSign, Wallet, Briefcase, MapPin } from 'lucide-react';
// import RichTextEditor from '@/components/editor/RichTextEditor';

// const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;
// type EmploymentType = 'full-time' | 'part-time' | 'contract' | 'internship';
// type WorkArrangement = 'onsite' | 'hybrid' | 'remote';
// type HiringType = 'creative-hub' | 'individual';
// type BudgetFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'CUSTOM';
// const NOT_APPLICABLE_VALUE = 'NOT_APPLICABLE';

// interface Skill {
//   id: string;
//   skill_name: string;
//   category?: string;
// }

// interface JobViewEditModalProps {
//   jobId: string | null;
//   isOpen: boolean;
//   onClose: () => void;
//   onUpdate?: () => void;
// }

// const employmentTypeFromApi = (v: string): EmploymentType => {
//   if (v === 'PART_TIME') return 'part-time';
//   if (v === 'CONTRACT') return 'contract';
//   if (v === 'VOLUNTEER_UNPAID') return 'internship';
//   return 'full-time';
// };
// const workArrangementFromApi = (v: string): WorkArrangement => {
//   if (v === 'REMOTE') return 'remote';
//   if (v === 'HYBRID') return 'hybrid';
//   return 'onsite';
// };
// const hiringTypeFromApi = (v: string): HiringType =>
//   v === 'FIRMS' ? 'creative-hub' : 'individual';

// export default function JobViewEditModal({
//   jobId,
//   isOpen,
//   onClose,
//   onUpdate,
// }: JobViewEditModalProps) {
//   const t = useTranslations('postJob');
//   const [isEditing, setIsEditing] = useState(false);
//   const [step, setStep] = useState(1);
//   const [showFullDescription, setShowFullDescription] = useState(false);
//   const [editError, setEditError] = useState('');
//   const queryClient = useQueryClient();
//   const totalSteps = 4;
//   const dropdownRef = useRef<HTMLDivElement>(null);

//   // Fetch job details
//   const {
//     data: jobResponse,
//     isLoading,
//     error,
//   } = useQuery({
//     queryKey: ['opportunity', jobId],
//     queryFn: async () => {
//       if (!jobId) return null;
//       const response = await fetchOpportunityById(jobId);
//       return response;
//     },
//     enabled: isOpen && !!jobId,
//   });

//   const jobData = jobResponse?.data;

//   // Categories and skills (same as post-job)
//   const [availableSkills, setAvailableSkills] = useState<Skill[]>([]);
//   const [skillsLoading, setSkillsLoading] = useState(true);
//   const [categories, setCategories] = useState<any[]>([]);

//   // Step 1: Basic Info
//   const [jobCompanyName, setJobCompanyName] = useState('');
//   const [jobTitle, setJobTitle] = useState('');
//   const [employmentType, setEmploymentType] = useState<EmploymentType>('full-time');
//   const [workArrangement, setWorkArrangement] = useState<WorkArrangement>('onsite');
//   const [officeLocation, setOfficeLocation] = useState('');
//   const [formStatus, setFormStatus] = useState<string>('DRAFT');

//   // Step 2: Description
//   const [jobSummary, setJobSummary] = useState('');
//   const [jobDescription, setJobDescription] = useState('');

//   // Step 3: Qualifications
//   const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>([]);
//   const [skillSearchTerm, setSkillSearchTerm] = useState('');
//   const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
//   const [categorySearchTerm, setCategorySearchTerm] = useState('');
//   const [minEducation, setMinEducation] = useState("Bachelor's Degree");
//   const [yearsExperience, setYearsExperience] = useState('3');
//   const [responsibilities, setResponsibilities] = useState('');
//   const [qualifications, setQualifications] = useState('');
//   const [bonusSkills, setBonusSkills] = useState('');

//   // Step 4: Budget
//   const [hiringType, setHiringType] = useState<HiringType>('individual');
//   const [currency, setCurrency] = useState('RWF');
//   const [budgetMin, setBudgetMin] = useState('');
//   const [budgetMax, setBudgetMax] = useState('');
//   const [applicationDeadline, setApplicationDeadline] = useState('');
//   const [applicationExternalLink, setApplicationExternalLink] = useState('');
//   const [isBudgetNegotiable, setIsBudgetNegotiable] = useState(false);
//   const [hasBudget, setHasBudget] = useState(true);
//   const [isBudgetTaxInclusive, setIsBudgetTaxInclusive] = useState(false);
//   const [budgetFrequency, setBudgetFrequency] = useState<BudgetFrequency>('MONTHLY');
//   const [customBudgetFrequency, setCustomBudgetFrequency] = useState('');

//   // Fetch categories and skills when modal opens
//   useEffect(() => {
//     if (!isOpen) return;
//     const fetchCategories = async () => {
//       try {
//         const token = getAuthToken();
//         const response = await axios.get(`${API_BASE_URL}/v1/categories`, {
//           headers: token ? { Authorization: `Bearer ${token}` } : {},
//         });
//         setCategories(response.data.data || []);
//       } catch (err) {
//         console.error('Failed to fetch categories:', err);
//       }
//     };
//     const fetchSkills = async () => {
//       try {
//         const token = getAuthToken();
//         const response = await axios.get(`${API_BASE_URL}/v1/skills/predefined`, {
//           headers: token ? { Authorization: `Bearer ${token}` } : {},
//         });
//         setAvailableSkills(response?.data?.data || []);
//       } catch (err) {
//         console.error('Failed to fetch skills:', err);
//       } finally {
//         setSkillsLoading(false);
//       }
//     };
//     fetchCategories();
//     fetchSkills();
//   }, [isOpen]);

//   // Prefill all form state from jobData (including skills and categories)
//   useEffect(() => {
//     if (!jobData) return;
//     setJobCompanyName(jobData.company_name || '');
//     setJobTitle(jobData.title || '');
//     setEmploymentType(employmentTypeFromApi(jobData.employment_type || 'FULL_TIME'));
//     setWorkArrangement(workArrangementFromApi(jobData.work_location || 'ON_SITE'));
//     setOfficeLocation(jobData.city || '');
//     setFormStatus(jobData.status || 'DRAFT');
//     setJobSummary(jobData.jobSubtitle || jobData.summary || '');
//     setJobDescription(jobData.description || '');
//     setSelectedSkillIds(
//       (jobData.opportunity_skills || []).map((s: any) => s.skill_id || s.id).filter(Boolean)
//     );
//     setSelectedCategoryIds(
//       jobData.category_ids && Array.isArray(jobData.category_ids)
//         ? jobData.category_ids
//         : (jobData.categories || []).map((c: any) => c.id).filter(Boolean)
//     );
//     setMinEducation(jobData.minimum_education_level || "Bachelor's Degree");
//     setYearsExperience(
//       jobData.years_of_experience != null ? String(jobData.years_of_experience) : '3'
//     );
//     setResponsibilities(jobData.responsibilities || '');
//     setQualifications(jobData.qualifications || '');
//     setBonusSkills(jobData.bonus_skills || '');
//     setHiringType(hiringTypeFromApi(jobData.target_audience || 'INDIVIDUALS'));
//     setCurrency(jobData.budget_currency || 'RWF');
//     setBudgetMin(jobData.budget_min != null ? String(jobData.budget_min) : '');
//     setBudgetMax(jobData.budget_max != null ? String(jobData.budget_max) : '');
//     setApplicationDeadline(
//       jobData.application_deadline ? jobData.application_deadline.slice(0, 10) : ''
//     );
//     setApplicationExternalLink(jobData.application_external_link || '');
//     setIsBudgetNegotiable(!!jobData.is_budget_negotiable);
//     setHasBudget(
//       jobData.has_budget != null
//         ? jobData.has_budget
//         : !!(jobData.budget_min != null || jobData.budget_max != null)
//     );
//     setIsBudgetTaxInclusive(!!jobData.is_budget_tax_inclusive);
//     setBudgetFrequency((jobData.budget_frequency as BudgetFrequency) || 'MONTHLY');
//     setCustomBudgetFrequency(jobData.custom_budget_frequency || '');
//   }, [jobData]);

//   // Update mutation
//   const updateMutation = useMutation({
//     mutationFn: async (data: any) => {
//       if (!jobId) throw new Error('Job ID is required');
//       return await updateOpportunity(jobId, data);
//     },
//     onSuccess: () => {
//       queryClient.invalidateQueries({ queryKey: ['opportunity', jobId] });
//       queryClient.invalidateQueries({ queryKey: ['myCreatedOpportunities'] });
//       setIsEditing(false);
//       setStep(1);
//       if (onUpdate) onUpdate();
//     },
//     onError: (err: any) => {
//       setEditError(err?.response?.data?.message || 'Failed to update job');
//     },
//   });

//   const employmentTypeMap: Record<EmploymentType, string> = {
//     'full-time': 'FULL_TIME',
//     'part-time': 'PART_TIME',
//     contract: 'CONTRACT',
//     internship: 'VOLUNTEER_UNPAID',
//   };
//   const workLocationMap: Record<WorkArrangement, string> = {
//     onsite: 'ON_SITE',
//     hybrid: 'HYBRID',
//     remote: 'REMOTE',
//   };
//   const targetAudienceMap: Record<HiringType, string> = {
//     individual: 'INDIVIDUALS',
//     'creative-hub': 'FIRMS',
//   };

//   const toggleSkill = (skillId: string) => {
//     setSelectedSkillIds(prev =>
//       prev.includes(skillId) ? prev.filter(id => id !== skillId) : [...prev, skillId]
//     );
//   };
//   const toggleCategory = (categoryId: string) => {
//     setSelectedCategoryIds(prev =>
//       prev.includes(categoryId) ? prev.filter(id => id !== categoryId) : [...prev, categoryId]
//     );
//   };

//   const filteredCategories = categories.filter(c =>
//     c.category_name?.toLowerCase().includes(categorySearchTerm.toLowerCase())
//   );
//   const filteredSkills = availableSkills.filter(s =>
//     s.skill_name?.toLowerCase().includes(skillSearchTerm.toLowerCase())
//   );
//   const selectedSkills = availableSkills.filter(s => selectedSkillIds.includes(s.id));
//   const selectedCategories = categories.filter(c => selectedCategoryIds.includes(c.id));
//   function sanitizeHtml(input: string) {
//     if (!input) return '';

//     return (
//       input
//         // remove ALL style attributes entirely
//         .replace(/\sstyle="[^"]*"/gi, '')
//         // optional: remove span tags but keep inner text
//         .replace(/<\/?span[^>]*>/gi, '')
//         .trim()
//     );
//   }
//   const removeUndefined = (obj: Record<string, any>) =>
//     Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));
//   // const handleSave = () => {
//   //   setEditError('');
//   //   const yearsExperienceValue =
//   //     yearsExperience === NOT_APPLICABLE_VALUE ? undefined : Number(yearsExperience);
//   //   const minimumEducationValue = minEducation === NOT_APPLICABLE_VALUE ? undefined : minEducation;
//   //   const payload: any = {
//   //     hiring_company_name: jobCompanyName || undefined,
//   //     title: jobTitle,
//   //     // description: jobDescription,
//   //     description: sanitizeHtml(jobData.description || ''),
//   //     jobSubtitle: jobSummary || undefined,
//   //     opportunity_type: 'PROJECT',
//   //     target_audience: targetAudienceMap[hiringType],
//   //     work_location: workLocationMap[workArrangement],
//   //     employment_type: employmentTypeMap[employmentType],
//   //     category_ids: selectedCategoryIds,
//   //     has_budget: hasBudget && (!!budgetMin || !!budgetMax),
//   //     budget_min: hasBudget && budgetMin ? parseFloat(budgetMin) : undefined,
//   //     budget_max: hasBudget && budgetMax ? parseFloat(budgetMax) : undefined,
//   //     budget_currency: hasBudget ? currency : undefined,
//   //     city: officeLocation.split(',')[0]?.trim() || jobData?.city || 'Kigali',
//   //     country: jobData?.country || 'Rwanda',
//   //     skill_ids: selectedSkillIds,
//   //     years_of_experience: yearsExperienceValue,
//   //     minimum_education_level: minimumEducationValue,
//   //     bonus_skills: bonusSkills || undefined,
//   //     // job_description: jobDescription,
//   //     // job_description: sanitizeHtml(String(jobData.jobDescription)),
//   //     job_description: jobData.job_description ? sanitizeHtml(jobData.job_description) : null,
//   //     responsibilities: jobData.responsibilities ? sanitizeHtml(jobData.responsibilities) : null,
//   //     qualifications: jobData.qualifications ? sanitizeHtml(jobData.qualifications) : null,
//   //     // responsibilities: sanitizeHtml(String(jobData.responsibilities || undefined)),
//   //     // qualifications: sanitizeHtml(String(jobData.qualifications || undefined)),
//   //     // responsibilities: responsibilities || undefined,
//   //     // qualifications: qualifications || undefined,
//   //     application_deadline: applicationDeadline || undefined,
//   //     application_external_link: applicationExternalLink || undefined,
//   //     is_budget_negotiable: hasBudget ? isBudgetNegotiable : undefined,
//   //     is_budget_tax_inclusive: hasBudget ? isBudgetTaxInclusive : undefined,
//   //     budget_frequency: hasBudget ? budgetFrequency : undefined,
//   //     custom_budget_frequency:
//   //       hasBudget && budgetFrequency === 'CUSTOM'
//   //         ? customBudgetFrequency.trim() || undefined
//   //         : undefined,
//   //     status: formStatus,
//   //   };
//   //   console.log('Payload being sent:', payload);
//   //   updateMutation.mutate(payload);
//   // };

//   const handleSave = () => {
//     setEditError('');

//     const yearsExperienceValue =
//       yearsExperience === NOT_APPLICABLE_VALUE ? undefined : Number(yearsExperience);

//     const minimumEducationValue = minEducation === NOT_APPLICABLE_VALUE ? undefined : minEducation;

//     // ✅ primary category_id (backend has category_id, not category_ids)
//     const primaryCategoryId = selectedCategoryIds?.[0];

//     // ✅ backend relation-like payloads (based on GET structure)
//     const opportunity_categories = (selectedCategoryIds || []).filter(Boolean).map((id, index) => ({
//       category_id: id,
//       is_primary: index === 0,
//     }));

//     const opportunity_skills = (selectedSkillIds || []).filter(Boolean).map(id => ({
//       skill_id: id,
//       is_required: true,
//     }));

//     const payload = removeUndefined({
//       company_name: jobCompanyName || undefined,
//       title: jobTitle,

//       // ✅ keep as string HTML (sanitized if you want)
//       description: sanitizeHtml(jobData.description || ''),

//       // ✅ backend field is jobSubtitle (camelCase)
//       jobSubtitle: jobSummary || undefined,

//       opportunity_type: 'PROJECT',
//       target_audience: targetAudienceMap[hiringType],
//       work_location: workLocationMap[workArrangement],
//       employment_type: employmentTypeMap[employmentType],

//       // ✅ use what backend stores
//       category_id: primaryCategoryId || undefined,

//       // ✅ if backend supports relation updates (likely)
//       // opportunity_categories: opportunity_categories.length ? opportunity_categories : undefined,
//       // opportunity_skills: opportunity_skills.length ? opportunity_skills : undefined,

//       has_budget: hasBudget && (!!budgetMin || !!budgetMax),
//       budget_min: hasBudget && budgetMin ? parseFloat(budgetMin) : undefined,
//       budget_max: hasBudget && budgetMax ? parseFloat(budgetMax) : undefined,
//       budget_currency: hasBudget ? currency : undefined,

//       city: officeLocation.split(',')[0]?.trim() || jobData?.city || 'Kigali',
//       country: jobData?.country || 'Rwanda',

//       years_of_experience: yearsExperienceValue,
//       minimum_education_level: minimumEducationValue,
//       bonus_skills: bonusSkills || undefined,

//       job_description: jobData.job_description ? sanitizeHtml(jobData.job_description) : null,
//       responsibilities: jobData.responsibilities ? sanitizeHtml(jobData.responsibilities) : null,
//       qualifications: jobData.qualifications ? sanitizeHtml(jobData.qualifications) : null,

//       application_deadline: applicationDeadline || undefined,
//       application_external_link: applicationExternalLink || undefined,

//       is_budget_negotiable: hasBudget ? isBudgetNegotiable : undefined,
//       is_budget_tax_inclusive: hasBudget ? isBudgetTaxInclusive : undefined,
//       budget_frequency: hasBudget ? budgetFrequency : undefined,
//       custom_budget_frequency:
//         hasBudget && budgetFrequency === 'CUSTOM'
//           ? customBudgetFrequency.trim() || undefined
//           : undefined,

//       // ⚠️ if status updates are handled separately, this can 500. Try removing if still failing.
//       status: formStatus,
//     });

//     // console.log('Payload being sent:', payload);
//     updateMutation.mutate(payload);
//   };

//   const handleCancel = () => {
//     setIsEditing(false);
//     setStep(1);
//     setEditError('');
//     if (jobData) {
//       setJobCompanyName(jobData.company_name || '');
//       setJobTitle(jobData.title || '');
//       setEmploymentType(employmentTypeFromApi(jobData.employment_type || 'FULL_TIME'));
//       setWorkArrangement(workArrangementFromApi(jobData.work_location || 'ON_SITE'));
//       setOfficeLocation(jobData.city || '');
//       setFormStatus(jobData.status || 'DRAFT');
//       setJobSummary(jobData.jobSubtitle || jobData.summary || '');
//       setJobDescription(jobData.description || '');
//       setSelectedSkillIds(
//         (jobData.opportunity_skills || []).map((s: any) => s.skill_id || s.id).filter(Boolean)
//       );
//       setSelectedCategoryIds(
//         jobData.category_ids && Array.isArray(jobData.category_ids)
//           ? jobData.category_ids
//           : (jobData.categories || []).map((c: any) => c.id).filter(Boolean)
//       );
//       setMinEducation(jobData.minimum_education_level || "Bachelor's Degree");
//       setYearsExperience(
//         jobData.years_of_experience != null ? String(jobData.years_of_experience) : '3'
//       );
//       setResponsibilities(jobData.responsibilities || '');
//       setQualifications(jobData.qualifications || '');
//       setBonusSkills(jobData.bonus_skills || '');
//       setHiringType(hiringTypeFromApi(jobData.target_audience || 'INDIVIDUALS'));
//       setCurrency(jobData.budget_currency || 'RWF');
//       setBudgetMin(jobData.budget_min != null ? String(jobData.budget_min) : '');
//       setBudgetMax(jobData.budget_max != null ? String(jobData.budget_max) : '');
//       setApplicationDeadline(
//         jobData.application_deadline ? jobData.application_deadline.slice(0, 10) : ''
//       );
//       setApplicationExternalLink(jobData.application_external_link || '');
//       setIsBudgetNegotiable(!!jobData.is_budget_negotiable);
//       setHasBudget(
//         jobData.has_budget != null
//           ? jobData.has_budget
//           : !!(jobData.budget_min != null || jobData.budget_max != null)
//       );
//       setIsBudgetTaxInclusive(!!jobData.is_budget_tax_inclusive);
//       setBudgetFrequency((jobData.budget_frequency as BudgetFrequency) || 'MONTHLY');
//       setCustomBudgetFrequency(jobData.custom_budget_frequency || '');
//     }
//   };

//   const handleNext = () => {
//     if (step < totalSteps) {
//       setStep(step + 1);
//     }
//   };

//   const handleBack = () => {
//     if (step > 1) {
//       setStep(step - 1);
//     }
//   };

//   // Reset step when editing mode changes
//   useEffect(() => {
//     if (!isEditing) {
//       setStep(1);
//     }
//   }, [isEditing]);

//   // Reset editing state when modal closes
//   useEffect(() => {
//     if (!isOpen) {
//       setIsEditing(false);
//       setStep(1);
//       setShowFullDescription(false);
//       setEditError('');
//     }
//   }, [isOpen]);

//   if (!isOpen) return null;

//   const { startDate, endDate } = calculateJobDurationDates(
//     jobData?.start_date,
//     jobData?.duration_weeks
//   );
//   const dateRange = startDate && endDate ? `${startDate} - ${endDate}` : 'Date not specified';

//   return (
//     <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50">
//       <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
//         {/* Header - Sticky and always visible */}
//         <div className="flex-shrink-0 sticky top-0 z-20 bg-white border-b border-gray-200 px-6 py-4 shadow-sm">
//           <div className="flex items-center justify-between">
//             <p className="text-xl font-medium text-gray-900">{jobData?.title || 'Job Title'}</p>
//             <div className="flex items-center gap-2">
//               {isEditing && (
//                 <button
//                   onClick={handleCancel}
//                   className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
//                 >
//                   Cancel
//                 </button>
//               )}
//               {!isEditing && (
//                 <button
//                   onClick={() => setIsEditing(true)}
//                   className="px-4 py-2 text-sm bg-[#d81440] text-white rounded-lg hover:bg-primary transition-colors"
//                 >
//                   Edit
//                 </button>
//               )}
//               <button
//                 onClick={onClose}
//                 className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
//               >
//                 <X className="w-5 h-5" />
//               </button>
//             </div>
//           </div>
//           {/* Progress Bar - Only show when editing */}
//           {isEditing && (
//             <div className="mt-4">
//               <div className="flex items-center justify-between mb-2">
//                 <span className="text-sm text-gray-600">
//                   Step {step} of {totalSteps}
//                 </span>
//               </div>
//               <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
//                 <div
//                   className="h-full bg-primary transition-all duration-300"
//                   style={{ width: `${(step / totalSteps) * 100}%` }}
//                 />
//               </div>
//             </div>
//           )}
//         </div>

//         {/* Content - Scrollable */}
//         <div className="flex-1 overflow-y-auto p-4 md:p-6 min-h-0">
//           {isLoading ? (
//             <div className="flex items-center justify-center py-12">
//               <Loading message="Loading job details..." size="sm" />
//             </div>
//           ) : error ? (
//             <div className="text-center py-8">
//               <p className="text-red-600 mb-4">Failed to load job details. Please try again.</p>
//               <button
//                 onClick={() => {
//                   queryClient.invalidateQueries({ queryKey: ['opportunity', jobId] });
//                 }}
//                 className="px-4 py-2 bg-[#d81440] text-white rounded-lg hover:bg-primary transition-colors"
//               >
//                 Retry
//               </button>
//             </div>
//           ) : jobData ? (
//             <>
//               {!isEditing ? (
//                 // View Mode - Show all fields
//                 <div className="space-y-6">
//                   {/* Job Title - Prominent */}
//                   <div>
//                     {/* <p className="text-2xl font-normal text-gray-900 mb-6">{jobData.title || 'Untitled Job'}</p> */}
//                   </div>

//                   {/* Employment Type & Work Location - Inline with icons */}
//                   <div className="flex flex-wrap items-center gap-6 mb-4">
//                     <div className="flex items-center gap-2">
//                       <Briefcase className="w-5 h-5 text-gray-600" />
//                       <span className="text-gray-700 font-medium">
//                         {enumToCamelCase(jobData.employment_type)}
//                       </span>
//                     </div>
//                     <div className="flex items-center gap-2">
//                       <MapPin className="w-5 h-5 text-gray-600" />
//                       <span className="text-gray-700 font-medium">
//                         {enumToCamelCase(jobData.work_location)}
//                       </span>
//                     </div>
//                     <div>
//                       <span
//                         className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
//                           jobData.status === 'PUBLISHED'
//                             ? 'bg-green-100 text-green-800'
//                             : jobData.status === 'DRAFT'
//                               ? 'bg-gray-100 text-gray-800'
//                               : jobData.status === 'CLOSED'
//                                 ? 'bg-red-100 text-red-800'
//                                 : 'bg-yellow-100 text-yellow-800'
//                         }`}
//                       >
//                         {jobData.status}
//                       </span>
//                     </div>
//                   </div>

//                   {/* Location */}
//                   {(jobData.city || jobData.country) && (
//                     <div className="mb-6">
//                       <p className="text-gray-700">
//                         {[jobData.city, jobData.country].filter(Boolean).join(', ')}
//                       </p>
//                     </div>
//                   )}
//                   {/* Hiring Company */}
//                   {jobData.company_name && (
//                     <div className="mb-6">
//                       <p className="text-lg font-semibold text-gray-900 mb-3">Hiring Company</p>
//                       <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
//                         {jobData.company_name}
//                       </p>
//                     </div>
//                   )}
//                   {/* Job Summary */}
//                   {jobData.jobSubtitle && (
//                     <div className="mb-6">
//                       <p className="text-lg font-semibold text-gray-900 mb-3">Job Summary</p>
//                       <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
//                         {jobData.jobSubtitle}
//                       </p>
//                     </div>
//                   )}
//                   {/* Description */}
//                   {jobData.description && (
//                     <div className="mb-6">
//                       <p className="text-lg font-semibold text-gray-900 mb-3">Description</p>
//                       <div className="text-gray-700 leading-relaxed">
//                         {jobData.description.includes('About the role:') ? (
//                           <>
//                             {/* <div
//                               dangerouslySetInnerHTML={{ __html: jobData.description }}
//                               className={showFullDescription ? '' : 'line-clamp-6'}
//                             /> */}
//                             <div
//                               dangerouslySetInnerHTML={{ __html: jobData.description }}
//                               className={`rich-text ${showFullDescription ? '' : 'line-clamp-6'}`}
//                             />
//                             {/* Show "Read more" if description is longer than ~300 characters (roughly 6 lines) */}
//                             {jobData.description.length > 300 && (
//                               <button
//                                 onClick={() => setShowFullDescription(!showFullDescription)}
//                                 className="mt-2 text-[#d81440] hover:text-primary text-sm font-medium transition-colors"
//                               >
//                                 {showFullDescription ? 'Show less' : 'Read more'}
//                               </button>
//                             )}
//                           </>
//                         ) : (
//                           <div>
//                             <p className={showFullDescription ? 'mb-4' : 'mb-4 line-clamp-6'}>
//                               <div
//                                 dangerouslySetInnerHTML={{ __html: jobData.description }}
//                                 className={`rich-text ${showFullDescription ? '' : 'line-clamp-6'}`}
//                               />
//                             </p>
//                             {/* Show "Read more" if description is longer than ~300 characters (roughly 6 lines) */}
//                             {jobData.description.length > 300 && (
//                               <button
//                                 onClick={() => setShowFullDescription(!showFullDescription)}
//                                 className="mt-2 text-[#d81440] hover:text-primary text-sm font-medium transition-colors"
//                               >
//                                 {showFullDescription ? 'Show less' : 'Read more'}
//                               </button>
//                             )}
//                           </div>
//                         )}
//                       </div>
//                     </div>
//                   )}

//                   {/* What you'll do section - Only show if description has bullet points */}
//                   {jobData.description &&
//                     (() => {
//                       const lines = jobData.description.split('\n');
//                       const bulletPoints = lines.filter((line: string) => {
//                         const trimmed = line.trim();
//                         return (
//                           trimmed.startsWith('-') ||
//                           trimmed.startsWith('•') ||
//                           trimmed.match(/^\d+\./)
//                         );
//                       });

//                       if (bulletPoints.length > 0) {
//                         return (
//                           <div className="mb-6">
//                             <p className="text-lg font-semibold text-gray-900 mb-3">
//                               What you'll do:
//                             </p>
//                             <ul className="list-disc list-inside space-y-2 text-gray-700 ml-4">
//                               {bulletPoints
//                                 .map((line: string, idx: number) => {
//                                   const cleaned = line.replace(/^[-•]\s*|\d+\.\s*/g, '').trim();
//                                   if (
//                                     cleaned &&
//                                     !cleaned.toLowerCase().includes('about the role')
//                                   ) {
//                                     return (
//                                       <li key={idx} className="mb-1">
//                                         {cleaned}
//                                       </li>
//                                     );
//                                   }
//                                   return null;
//                                 })
//                                 .filter(Boolean)}
//                             </ul>
//                           </div>
//                         );
//                       }
//                       return null;
//                     })()}

//                   {/* Skills - Full width */}
//                   {jobData.opportunity_skills && jobData.opportunity_skills.length > 0 && (
//                     <div className="mb-6">
//                       <p className="text-lg font-semibold text-gray-900 mb-3">Required Skills</p>
//                       <div className="flex flex-wrap gap-2">
//                         {jobData.opportunity_skills.map((skill: any, idx: number) => (
//                           <span
//                             key={skill.id || skill.skill_name || idx}
//                             className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm"
//                           >
//                             {skill.skill_name}
//                           </span>
//                         ))}
//                       </div>
//                     </div>
//                   )}

//                   {/* Budget, Duration, Applications - Hidden in view mode, shown in edit */}
//                   <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
//                     {jobData.budget_min && (
//                       <div>
//                         <label className="block text-sm font-medium text-gray-700 mb-2">
//                           Min Budget
//                         </label>
//                         <div className="flex items-center gap-2">
//                           <Wallet className="w-4 h-4 text-gray-500" />
//                           <span className="text-gray-700">
//                             {jobData.budget_currency} {jobData.budget_min?.toLocaleString()}
//                           </span>
//                         </div>
//                       </div>
//                     )}
//                     {jobData.budget_max && (
//                       <div>
//                         <label className="block text-sm font-medium text-gray-700 mb-2">
//                           Max Budget
//                         </label>
//                         <div className="flex items-center gap-2">
//                           <DollarSign className="w-4 h-4 text-gray-500" />
//                           <span className="text-gray-700">
//                             {jobData.budget_currency} {jobData.budget_max?.toLocaleString()}
//                           </span>
//                         </div>
//                       </div>
//                     )}
//                     <div>
//                       <label className="block text-sm font-medium text-gray-700 mb-2">
//                         Applications
//                       </label>
//                       <p className="text-gray-700">{jobData.applications_count || 0} received</p>
//                     </div>
//                   </div>
//                 </div>
//               ) : (
//                 // Edit Mode - 4 steps (same as post-job)
//                 <div className="space-y-6">
//                   {editError && (
//                     <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
//                       {editError}
//                     </div>
//                   )}

//                   {/* Step 1: Basic Info */}
//                   {step === 1 && (
//                     <div className="space-y-4">
//                       <p className="text-lg font-medium text-gray-900 mb-4">{t('basicInfo')}</p>
//                       <div>
//                         <label className="block text-sm font-medium text-black mb-2">
//                           {t('jobCompanyName')}
//                         </label>
//                         <input
//                           type="text"
//                           placeholder="e.g. Bank of Kigali"
//                           value={jobCompanyName}
//                           onChange={e => setJobCompanyName(e.target.value)}
//                           className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
//                         />
//                       </div>
//                       <div>
//                         <label className="block text-sm font-medium text-gray-700 mb-2">
//                           {t('jobTitle')}
//                         </label>
//                         <input
//                           type="text"
//                           value={jobTitle}
//                           onChange={e => setJobTitle(e.target.value)}
//                           placeholder="e.g. Actor"
//                           className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
//                         />
//                       </div>
//                       <div>
//                         <label className="block text-sm font-medium text-gray-700 mb-2">
//                           {t('employmentType')}
//                         </label>
//                         <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
//                           {[
//                             { type: 'full-time' as const, icon: Clock, label: 'Full-time' },
//                             { type: 'part-time' as const, icon: Clock, label: 'Part-time' },
//                             { type: 'contract' as const, icon: FileText, label: 'Contract' },
//                             {
//                               type: 'internship' as const,
//                               icon: GraduationCap,
//                               label: 'Internship',
//                             },
//                           ].map(({ type, icon: Icon, label }) => (
//                             <button
//                               key={type}
//                               type="button"
//                               onClick={() => setEmploymentType(type)}
//                               className={`p-3 border-2 rounded-lg flex flex-col items-center gap-1 transition-all ${
//                                 employmentType === type
//                                   ? 'border-primary bg-[#fff0f4]'
//                                   : 'border-gray-200'
//                               }`}
//                             >
//                               <Icon
//                                 className={`w-5 h-5 ${employmentType === type ? 'text-primary' : 'text-gray-400'}`}
//                               />
//                               <span className="text-xs font-medium">{label}</span>
//                             </button>
//                           ))}
//                         </div>
//                       </div>
//                       <div>
//                         <label className="block text-sm font-medium text-gray-700 mb-2">
//                           {t('workArrangement')}
//                         </label>
//                         <div className="flex gap-3">
//                           {(['onsite', 'hybrid', 'remote'] as WorkArrangement[]).map(type => (
//                             <button
//                               key={type}
//                               type="button"
//                               onClick={() => setWorkArrangement(type)}
//                               className={`flex-1 px-4 py-2 border rounded-lg font-medium capitalize ${
//                                 workArrangement === type
//                                   ? 'bg-primary text-white border-primary'
//                                   : 'border-gray-300'
//                               }`}
//                             >
//                               {type}
//                             </button>
//                           ))}
//                         </div>
//                       </div>
//                       <div>
//                         <label className="block text-sm font-medium text-gray-700 mb-2">
//                           {t('officeLocation')}
//                         </label>
//                         <input
//                           type="text"
//                           value={officeLocation}
//                           onChange={e => setOfficeLocation(e.target.value)}
//                           placeholder="e.g. Kigali, Nyarugenge"
//                           className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
//                         />
//                       </div>
//                       <div>
//                         <label className="block text-sm font-medium text-gray-700 mb-2">
//                           Status
//                         </label>
//                         <select
//                           value={formStatus}
//                           onChange={e => setFormStatus(e.target.value)}
//                           className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
//                         >
//                           <option value="DRAFT">Draft</option>
//                           <option value="PUBLISHED">Published</option>
//                           <option value="CLOSED">Closed</option>
//                           <option value="REMOVED">Removed</option>
//                         </select>
//                       </div>
//                       <div className="flex justify-end pt-4">
//                         <button
//                           type="button"
//                           onClick={handleNext}
//                           className="px-6 py-2 bg-[#d81440] text-white rounded-lg hover:bg-primary flex items-center gap-2"
//                         >
//                           {t('continueToDescription')}
//                           <svg
//                             className="w-4 h-4"
//                             fill="none"
//                             stroke="currentColor"
//                             viewBox="0 0 24 24"
//                           >
//                             <path
//                               strokeLinecap="round"
//                               strokeLinejoin="round"
//                               strokeWidth={2}
//                               d="M9 5l7 7-7 7"
//                             />
//                           </svg>
//                         </button>
//                       </div>
//                     </div>
//                   )}

//                   {/* Step 2: Description */}
//                   {step === 2 && (
//                     <div className="space-y-4">
//                       <p className="text-lg font-medium text-gray-900 mb-4">
//                         {t('jobDescription')}
//                       </p>
//                       <div>
//                         <label className="block text-sm font-medium text-gray-700 mb-2">
//                           Job Summary
//                         </label>
//                         <textarea
//                           value={jobSummary}
//                           onChange={e => setJobSummary(e.target.value)}
//                           placeholder="Brief overview of the role (plain text)"
//                           rows={4}
//                           className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-sm"
//                         />
//                       </div>
//                       <div>
//                         <label className="block text-sm font-medium text-gray-700 mb-2">
//                           Description
//                         </label>
//                         <RichTextEditor
//                           value={jobDescription}
//                           onChange={html => setJobDescription(html)}
//                           placeholder={t('jobDescriptionPlaceholder')}
//                           minHeightClassName="min-h-[240px]"
//                           uploadingLabel={t('uploading')}
//                           onError={() => setEditError(t('postJobFailed'))}
//                         />
//                       </div>
//                       <div className="flex justify-between pt-4">
//                         <button
//                           type="button"
//                           onClick={handleBack}
//                           className="px-6 py-2 text-gray-700 hover:bg-gray-100 rounded-lg flex items-center gap-2"
//                         >
//                           <svg
//                             className="w-4 h-4"
//                             fill="none"
//                             stroke="currentColor"
//                             viewBox="0 0 24 24"
//                           >
//                             <path
//                               strokeLinecap="round"
//                               strokeLinejoin="round"
//                               strokeWidth={2}
//                               d="M15 19l-7-7 7-7"
//                             />
//                           </svg>
//                           {t('back')}
//                         </button>
//                         <button
//                           type="button"
//                           onClick={handleNext}
//                           className="px-6 py-2 bg-[#d81440] text-white rounded-lg flex items-center gap-2"
//                         >
//                           {t('continueToQualifications')}
//                           <svg
//                             className="w-4 h-4"
//                             fill="none"
//                             stroke="currentColor"
//                             viewBox="0 0 24 24"
//                           >
//                             <path
//                               strokeLinecap="round"
//                               strokeLinejoin="round"
//                               strokeWidth={2}
//                               d="M9 5l7 7-7 7"
//                             />
//                           </svg>
//                         </button>
//                       </div>
//                     </div>
//                   )}

//                   {/* Step 3: Qualifications (categories, skills, education, responsibilities, qualifications) */}
//                   {step === 3 && (
//                     <div className="space-y-4">
//                       <p className="text-lg font-medium text-gray-900 mb-4">
//                         {t('qualifications')}
//                       </p>

//                       <div>
//                         <label className="block text-sm font-medium text-gray-700 mb-2">
//                           {t('categories')}
//                         </label>
//                         <input
//                           type="text"
//                           value={categorySearchTerm}
//                           onChange={e => setCategorySearchTerm(e.target.value)}
//                           placeholder={t('searchCategoriesPlaceholder')}
//                           className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm mb-3"
//                         />
//                         {selectedCategories.length > 0 && (
//                           <div className="flex flex-wrap gap-2 mb-3 p-3 bg-gray-50 rounded-lg">
//                             {selectedCategories.map(cat => (
//                               <span
//                                 key={cat.id}
//                                 className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm flex items-center gap-2"
//                               >
//                                 {cat.category_name}
//                                 <button
//                                   type="button"
//                                   onClick={() => toggleCategory(cat.id)}
//                                   className="hover:text-green-900"
//                                 >
//                                   <X className="w-3 h-3" />
//                                 </button>
//                               </span>
//                             ))}
//                           </div>
//                         )}
//                         <div className="border border-gray-300 rounded-lg max-h-40 overflow-y-auto">
//                           {filteredCategories.map(cat => (
//                             <button
//                               key={cat.id}
//                               type="button"
//                               onClick={() => toggleCategory(cat.id)}
//                               className={`w-full px-4 py-2 text-left hover:bg-gray-50 border-b border-gray-200 last:border-b-0 flex justify-between ${
//                                 selectedCategoryIds.includes(cat.id) ? 'bg-green-50' : ''
//                               }`}
//                             >
//                               <span className="text-sm">{cat.category_name}</span>
//                               {selectedCategoryIds.includes(cat.id) && (
//                                 <span className="text-green-600">✓</span>
//                               )}
//                             </button>
//                           ))}
//                         </div>
//                       </div>

//                       <div>
//                         <label className="block text-sm font-medium text-gray-700 mb-2">
//                           {t('technicalSkills')}
//                         </label>
//                         <input
//                           type="text"
//                           value={skillSearchTerm}
//                           onChange={e => setSkillSearchTerm(e.target.value)}
//                           placeholder={t('searchSkillsPlaceholder')}
//                           className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm mb-3"
//                         />
//                         {selectedSkills.length > 0 && (
//                           <div className="flex flex-wrap gap-2 mb-3 p-3 bg-gray-50 rounded-lg">
//                             {selectedSkills.map(skill => (
//                               <span
//                                 key={skill.id}
//                                 className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm flex items-center gap-2"
//                               >
//                                 {skill.skill_name}
//                                 <button
//                                   type="button"
//                                   onClick={() => toggleSkill(skill.id)}
//                                   className="hover:text-blue-900"
//                                 >
//                                   <X className="w-3 h-3" />
//                                 </button>
//                               </span>
//                             ))}
//                           </div>
//                         )}
//                         <div className="border border-gray-300 rounded-lg max-h-40 overflow-y-auto">
//                           {skillsLoading ? (
//                             <div className="p-4 text-sm text-gray-500">{t('loadingSkills')}</div>
//                           ) : (
//                             filteredSkills.map(skill => (
//                               <button
//                                 key={skill.id}
//                                 type="button"
//                                 onClick={() => toggleSkill(skill.id)}
//                                 className={`w-full px-4 py-2 text-left hover:bg-gray-50 border-b border-gray-200 last:border-b-0 flex justify-between ${
//                                   selectedSkillIds.includes(skill.id) ? 'bg-blue-50' : ''
//                                 }`}
//                               >
//                                 <span className="text-sm">{skill.skill_name}</span>
//                                 {selectedSkillIds.includes(skill.id) && (
//                                   <span className="text-blue-600">✓</span>
//                                 )}
//                               </button>
//                             ))
//                           )}
//                         </div>
//                       </div>

//                       <div className="grid grid-cols-2 gap-4">
//                         <div>
//                           <label className="block text-sm font-medium text-gray-700 mb-2">
//                             {t('minimumEducation')}
//                           </label>
//                           <select
//                             value={minEducation}
//                             onChange={e => setMinEducation(e.target.value)}
//                             className="w-full px-4 py-2 border border-gray-300 rounded-lg"
//                           >
//                             <option>High School</option>
//                             <option>Bachelor&apos;s Degree</option>
//                             <option>Master&apos;s Degree</option>
//                             <option>PhD</option>
//                             <option value={NOT_APPLICABLE_VALUE}>{t('notApplicable')}</option>
//                           </select>
//                         </div>
//                         <div>
//                           <label className="block text-sm font-medium text-gray-700 mb-2">
//                             {t('yearsExperience')}
//                           </label>
//                           <select
//                             value={yearsExperience}
//                             onChange={e => setYearsExperience(e.target.value)}
//                             className="w-full px-4 py-2 border border-gray-300 rounded-lg"
//                           >
//                             <option value="0">Entry Level (0-2 years)</option>
//                             <option value="3">Mid-Senior (3-5 years)</option>
//                             <option value="5">Senior (5+ years)</option>
//                             <option value={NOT_APPLICABLE_VALUE}>{t('notApplicable')}</option>
//                           </select>
//                         </div>
//                       </div>

//                       <div>
//                         <label className="block text-sm font-medium text-gray-700 mb-2">
//                           {t('responsibilities')}
//                         </label>
//                         <RichTextEditor
//                           value={responsibilities}
//                           onChange={setResponsibilities}
//                           placeholder={t('responsibilitiesPlaceholder')}
//                           minHeightClassName="min-h-[180px]"
//                           uploadingLabel={t('uploading')}
//                           onError={() => setEditError(t('postJobFailed'))}
//                         />
//                       </div>
//                       <div>
//                         <label className="block text-sm font-medium text-gray-700 mb-2">
//                           {t('qualificationsLabel')}
//                         </label>
//                         <RichTextEditor
//                           value={qualifications}
//                           onChange={setQualifications}
//                           placeholder={t('qualificationsPlaceholder')}
//                           minHeightClassName="min-h-[180px]"
//                           uploadingLabel={t('uploading')}
//                           onError={() => setEditError(t('postJobFailed'))}
//                         />
//                       </div>
//                       <div>
//                         <label className="block text-sm font-medium text-gray-700 mb-2">
//                           {t('bonusSkills')} ({t('optional')})
//                         </label>
//                         <textarea
//                           value={bonusSkills}
//                           onChange={e => setBonusSkills(e.target.value)}
//                           placeholder={t('bonusSkillsPlaceholder')}
//                           rows={2}
//                           className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm"
//                         />
//                       </div>

//                       <div className="flex justify-between pt-4">
//                         <button
//                           type="button"
//                           onClick={handleBack}
//                           className="px-6 py-2 text-gray-700 hover:bg-gray-100 rounded-lg flex items-center gap-2"
//                         >
//                           <svg
//                             className="w-4 h-4"
//                             fill="none"
//                             stroke="currentColor"
//                             viewBox="0 0 24 24"
//                           >
//                             <path
//                               strokeLinecap="round"
//                               strokeLinejoin="round"
//                               strokeWidth={2}
//                               d="M15 19l-7-7 7-7"
//                             />
//                           </svg>
//                           {t('back')}
//                         </button>
//                         <button
//                           type="button"
//                           onClick={handleNext}
//                           className="px-6 py-2 bg-[#d81440] text-white rounded-lg flex items-center gap-2"
//                         >
//                           {t('continueToBudget')}
//                           <svg
//                             className="w-4 h-4"
//                             fill="none"
//                             stroke="currentColor"
//                             viewBox="0 0 24 24"
//                           >
//                             <path
//                               strokeLinecap="round"
//                               strokeLinejoin="round"
//                               strokeWidth={2}
//                               d="M9 5l7 7-7 7"
//                             />
//                           </svg>
//                         </button>
//                       </div>
//                     </div>
//                   )}

//                   {/* Step 4: Budget */}
//                   {step === 4 && (
//                     <div className="space-y-4">
//                       <p className="text-lg font-medium text-gray-900 mb-4">{t('jobTypeBudget')}</p>

//                       <div>
//                         <label className="block text-sm font-medium text-gray-700 mb-2">
//                           {t('whoAreYouHiring')}
//                         </label>
//                         <div className="flex gap-3">
//                           <button
//                             type="button"
//                             onClick={() => setHiringType('creative-hub')}
//                             className={`flex-1 px-4 py-2 border-2 rounded-lg ${hiringType === 'creative-hub' ? 'border-primary bg-[#fff0f4]' : 'border-gray-200'}`}
//                           >
//                             {t('creativeHub')}
//                           </button>
//                           <button
//                             type="button"
//                             onClick={() => setHiringType('individual')}
//                             className={`flex-1 px-4 py-2 border-2 rounded-lg ${hiringType === 'individual' ? 'border-primary bg-[#fff0f4]' : 'border-gray-200'}`}
//                           >
//                             {t('individual')}
//                           </button>
//                         </div>
//                       </div>

//                       <div>
//                         <label className="block text-sm font-medium text-gray-700 mb-2">
//                           {t('budget')}
//                         </label>
//                         <select
//                           value={hasBudget ? 'yes' : 'no'}
//                           onChange={e => setHasBudget(e.target.value === 'yes')}
//                           className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-3"
//                         >
//                           <option value="yes">{t('yes')}</option>
//                           <option value="no">{t('no')}</option>
//                         </select>
//                       </div>
//                       {hasBudget && (
//                         <>
//                           <div>
//                             <label className="block text-sm font-medium text-gray-700 mb-2">
//                               {t('currency')}
//                             </label>
//                             <select
//                               value={currency}
//                               onChange={e => setCurrency(e.target.value)}
//                               className="w-full px-4 py-2 border border-gray-300 rounded-lg"
//                             >
//                               <option value="RWF">RWF</option>
//                               <option value="USD">USD</option>
//                               <option value="EUR">EUR</option>
//                             </select>
//                           </div>
//                           <div className="grid grid-cols-2 gap-4">
//                             <div>
//                               <label className="block text-sm font-medium text-gray-700 mb-2">
//                                 {t('minimumBudget')}
//                               </label>
//                               <input
//                                 type="number"
//                                 value={budgetMin}
//                                 onChange={e => setBudgetMin(e.target.value)}
//                                 placeholder="e.g. 500000"
//                                 className="w-full px-4 py-2 border border-gray-300 rounded-lg"
//                               />
//                             </div>
//                             <div>
//                               <label className="block text-sm font-medium text-gray-700 mb-2">
//                                 {t('maximumBudget')}
//                               </label>
//                               <input
//                                 type="number"
//                                 value={budgetMax}
//                                 onChange={e => setBudgetMax(e.target.value)}
//                                 placeholder="e.g. 1000000"
//                                 className="w-full px-4 py-2 border border-gray-300 rounded-lg"
//                               />
//                             </div>
//                           </div>
//                           <div>
//                             <label className="block text-sm font-medium text-gray-700 mb-2">
//                               {t('budgetFrequency')}
//                             </label>
//                             <select
//                               value={budgetFrequency}
//                               onChange={e => setBudgetFrequency(e.target.value as BudgetFrequency)}
//                               className="w-full px-4 py-2 border border-gray-300 rounded-lg"
//                             >
//                               <option value="DAILY">{t('budgetFrequencyDaily')}</option>
//                               <option value="WEEKLY">{t('budgetFrequencyWeekly')}</option>
//                               <option value="MONTHLY">{t('budgetFrequencyMonthly')}</option>
//                               <option value="CUSTOM">{t('budgetFrequencyCustom')}</option>
//                             </select>
//                           </div>
//                           {budgetFrequency === 'CUSTOM' && (
//                             <div>
//                               <label className="block text-sm font-medium text-gray-700 mb-2">
//                                 {t('customBudgetFrequency')}
//                               </label>
//                               <input
//                                 type="text"
//                                 value={customBudgetFrequency}
//                                 onChange={e => setCustomBudgetFrequency(e.target.value)}
//                                 className="w-full px-4 py-2 border border-gray-300 rounded-lg"
//                               />
//                             </div>
//                           )}
//                           <label className="flex items-center gap-3 mt-3">
//                             <input
//                               type="checkbox"
//                               checked={isBudgetNegotiable}
//                               onChange={e => setIsBudgetNegotiable(e.target.checked)}
//                             />
//                             <span className="text-sm">{t('isBudgetNegotiable')}</span>
//                           </label>
//                           <label className="flex items-center gap-3 mt-2">
//                             <input
//                               type="checkbox"
//                               checked={isBudgetTaxInclusive}
//                               onChange={e => setIsBudgetTaxInclusive(e.target.checked)}
//                             />
//                             <span className="text-sm">{t('isBudgetTaxInclusive')}</span>
//                           </label>
//                         </>
//                       )}

//                       <div>
//                         <label className="block text-sm font-medium text-gray-700 mb-2">
//                           {t('applicationDeadline')}
//                         </label>
//                         <input
//                           type="date"
//                           value={applicationDeadline}
//                           onChange={e => setApplicationDeadline(e.target.value)}
//                           className="w-full px-4 py-2 border border-gray-300 rounded-lg"
//                         />
//                       </div>
//                       <div>
//                         <label className="block text-sm font-medium text-gray-700 mb-2">
//                           {t('applicationExternalLink')}
//                         </label>
//                         <input
//                           type="url"
//                           value={applicationExternalLink}
//                           onChange={e => setApplicationExternalLink(e.target.value)}
//                           placeholder={t('applicationExternalLinkPlaceholder')}
//                           className="w-full px-4 py-2 border border-gray-300 rounded-lg"
//                         />
//                       </div>

//                       <div className="flex justify-between pt-4">
//                         <button
//                           type="button"
//                           onClick={handleBack}
//                           className="px-6 py-2 text-gray-700 hover:bg-gray-100 rounded-lg flex items-center gap-2"
//                         >
//                           <svg
//                             className="w-4 h-4"
//                             fill="none"
//                             stroke="currentColor"
//                             viewBox="0 0 24 24"
//                           >
//                             <path
//                               strokeLinecap="round"
//                               strokeLinejoin="round"
//                               strokeWidth={2}
//                               d="M15 19l-7-7 7-7"
//                             />
//                           </svg>
//                           {t('back')}
//                         </button>
//                         <button
//                           type="button"
//                           onClick={handleSave}
//                           disabled={updateMutation.isPending}
//                           className="px-6 py-2 bg-[#d81440] text-white rounded-lg hover:bg-primary disabled:opacity-50"
//                         >
//                           {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
//                         </button>
//                       </div>
//                     </div>
//                   )}
//                 </div>
//               )}
//             </>
//           ) : null}
//         </div>
//       </div>
//     </div>
//   );
// }
'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  Clock,
  FileText,
  GraduationCap,
  DollarSign,
  Wallet,
  Briefcase,
  MapPin,
} from 'lucide-react';
import { fetchOpportunityById, updateOpportunity } from '@/services/opportunity';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import axios from 'axios';
import { getAuthToken } from '@/services/auth';
import Loading from './Loading';
import { calculateJobDurationDates, enumToCamelCase } from '@/lib/utils';
import RichTextEditor from '@/components/editor/RichTextEditor';
import toast from 'react-hot-toast';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

type EmploymentType = 'full-time' | 'part-time' | 'contract' | 'internship';
type WorkArrangement = 'onsite' | 'hybrid' | 'remote';
type HiringType = 'creative-hub' | 'individual';
type BudgetFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'CUSTOM';
const NOT_APPLICABLE_VALUE = 'NOT_APPLICABLE';

interface Skill {
  id: string;
  skill_name: string;
  category?: string;
}

interface JobViewEditModalProps {
  jobId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate?: () => void;
}

const employmentTypeFromApi = (v: string): EmploymentType => {
  if (v === 'PART_TIME') return 'part-time';
  if (v === 'CONTRACT') return 'contract';
  if (v === 'VOLUNTEER_UNPAID') return 'internship';
  return 'full-time';
};

const workArrangementFromApi = (v: string): WorkArrangement => {
  if (v === 'REMOTE') return 'remote';
  if (v === 'HYBRID') return 'hybrid';
  return 'onsite';
};

const hiringTypeFromApi = (v: string): HiringType =>
  v === 'FIRMS' ? 'creative-hub' : 'individual';

export default function JobViewEditModal({
  jobId,
  isOpen,
  onClose,
  onUpdate,
}: JobViewEditModalProps) {
  const t = useTranslations('postJob');
  const tMarket = useTranslations('marketPlace');
  const queryClient = useQueryClient();

  const [isEditing, setIsEditing] = useState(false);
  const [step, setStep] = useState(1);
  const [showFullDescription, setShowFullDescription] = useState(false);
  const [editError, setEditError] = useState('');

  const totalSteps = 4;

  // =========================
  // React Query: Job Details
  // =========================
  const {
    data: jobResponse,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['opportunity', jobId],
    queryFn: async () => {
      if (!jobId) return null;
      return await fetchOpportunityById(jobId);
    },
    enabled: isOpen && !!jobId,
    // ✅ prevents surprise refetch overwriting draft while editing
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    staleTime: 60_000,
  });

  const jobData = jobResponse?.data;

  // =========================
  // Categories & Skills
  // =========================
  const [availableSkills, setAvailableSkills] = useState<Skill[]>([]);
  const [skillsLoading, setSkillsLoading] = useState(true);
  const [categories, setCategories] = useState<any[]>([]);

  useEffect(() => {
    if (!isOpen) return;

    const fetchCategories = async () => {
      try {
        const token = getAuthToken();
        const response = await axios.get(`${API_BASE_URL}/v1/categories`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        setCategories(response.data.data || []);
      } catch (err) {
        console.error('Failed to fetch categories:', err);
      }
    };

    const fetchSkills = async () => {
      try {
        const token = getAuthToken();
        const response = await axios.get(`${API_BASE_URL}/v1/skills/predefined`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        setAvailableSkills(response?.data?.data || []);
      } catch (err) {
        console.error('Failed to fetch skills:', err);
      } finally {
        setSkillsLoading(false);
      }
    };

    fetchCategories();
    fetchSkills();
  }, [isOpen]);

  // =========================
  // Form State (Draft)
  // =========================
  // Step 1
  const [jobCompanyName, setJobCompanyName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [employmentType, setEmploymentType] = useState<EmploymentType>('full-time');
  const [workArrangement, setWorkArrangement] = useState<WorkArrangement>('onsite');
  const [officeLocation, setOfficeLocation] = useState('');
  const [formStatus, setFormStatus] = useState<string>('DRAFT');

  // Step 2
  const [jobSummary, setJobSummary] = useState('');
  const [jobDescription, setJobDescription] = useState('');

  // Step 3
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>([]);
  const [skillSearchTerm, setSkillSearchTerm] = useState('');
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [categorySearchTerm, setCategorySearchTerm] = useState('');
  const [minEducation, setMinEducation] = useState("Bachelor's Degree");
  const [yearsExperience, setYearsExperience] = useState('3');
  const [responsibilities, setResponsibilities] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [bonusSkills, setBonusSkills] = useState('');

  // Step 4
  const [hiringType, setHiringType] = useState<HiringType>('individual');
  const [currency, setCurrency] = useState('RWF');
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [applicationDeadline, setApplicationDeadline] = useState('');
  const [applicationExternalLink, setApplicationExternalLink] = useState('');
  const [isBudgetNegotiable, setIsBudgetNegotiable] = useState(false);
  const [hasBudget, setHasBudget] = useState(true);
  const [isBudgetTaxInclusive, setIsBudgetTaxInclusive] = useState(false);
  const [budgetFrequency, setBudgetFrequency] = useState<BudgetFrequency>('MONTHLY');
  const [customBudgetFrequency, setCustomBudgetFrequency] = useState('');

  // =========================
  // ✅ Prefill ONCE per open/jobId
  // (prevents overwriting what user types)
  // =========================
  const didPrefillRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      didPrefillRef.current = false;
      return;
    }
    if (!jobId) {
      didPrefillRef.current = false;
      return;
    }
    if (!jobData) return;
    if (didPrefillRef.current) return;

    setJobCompanyName(jobData.company_name || '');
    setJobTitle(jobData.title || '');
    setEmploymentType(employmentTypeFromApi(jobData.employment_type || 'FULL_TIME'));
    setWorkArrangement(workArrangementFromApi(jobData.work_location || 'ON_SITE'));
    setOfficeLocation(jobData.city || '');
    setFormStatus(jobData.status || 'DRAFT');

    setJobSummary(jobData.jobSubtitle || jobData.summary || '');
    setJobDescription(jobData.description || '');

    setSelectedSkillIds(
      (jobData.opportunity_skills || []).map((s: any) => s.skill_id || s.id).filter(Boolean)
    );

    setSelectedCategoryIds(
      jobData.category_ids && Array.isArray(jobData.category_ids)
        ? jobData.category_ids
        : (jobData.categories || []).map((c: any) => c.id).filter(Boolean)
    );

    setMinEducation(jobData.minimum_education_level || "Bachelor's Degree");
    setYearsExperience(
      jobData.years_of_experience != null ? String(jobData.years_of_experience) : '3'
    );

    setResponsibilities(jobData.responsibilities || '');
    setQualifications(jobData.qualifications || '');
    setBonusSkills(jobData.bonus_skills || '');

    setHiringType(hiringTypeFromApi(jobData.target_audience || 'INDIVIDUALS'));

    setCurrency(jobData.budget_currency || 'RWF');
    setBudgetMin(jobData.budget_min != null ? String(jobData.budget_min) : '');
    setBudgetMax(jobData.budget_max != null ? String(jobData.budget_max) : '');

    setApplicationDeadline(
      jobData.application_deadline ? jobData.application_deadline.slice(0, 10) : ''
    );
    setApplicationExternalLink(jobData.application_external_link || '');

    setIsBudgetNegotiable(!!jobData.is_budget_negotiable);

    setHasBudget(
      jobData.has_budget != null
        ? jobData.has_budget
        : !!(jobData.budget_min != null || jobData.budget_max != null)
    );

    setIsBudgetTaxInclusive(!!jobData.is_budget_tax_inclusive);
    setBudgetFrequency((jobData.budget_frequency as BudgetFrequency) || 'MONTHLY');
    setCustomBudgetFrequency(jobData.custom_budget_frequency || '');

    didPrefillRef.current = true;
  }, [isOpen, jobId, jobData]);

  // If jobId changes while modal open, allow prefill again
  useEffect(() => {
    didPrefillRef.current = false;
  }, [jobId]);

  // =========================
  // Helpers
  // =========================
  function sanitizeHtml(input: string) {
    if (!input) return '';
    return input
      .replace(/\sstyle="[^"]*"/gi, '')
      .replace(/<\/?span[^>]*>/gi, '')
      .trim();
  }

  const removeUndefined = (obj: Record<string, any>) =>
    Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));

  const employmentTypeMap: Record<EmploymentType, string> = {
    'full-time': 'FULL_TIME',
    'part-time': 'PART_TIME',
    contract: 'CONTRACT',
    internship: 'VOLUNTEER_UNPAID',
  };

  const workLocationMap: Record<WorkArrangement, string> = {
    onsite: 'ON_SITE',
    hybrid: 'HYBRID',
    remote: 'REMOTE',
  };

  const targetAudienceMap: Record<HiringType, string> = {
    individual: 'INDIVIDUALS',
    'creative-hub': 'FIRMS',
  };

  const toggleSkill = (skillId: string) => {
    setSelectedSkillIds(prev =>
      prev.includes(skillId) ? prev.filter(id => id !== skillId) : [...prev, skillId]
    );
  };

  const toggleCategory = (categoryId: string) => {
    setSelectedCategoryIds(prev =>
      prev.includes(categoryId) ? prev.filter(id => id !== categoryId) : [...prev, categoryId]
    );
  };

  const filteredCategories = useMemo(
    () =>
      categories.filter(c =>
        c.category_name?.toLowerCase().includes(categorySearchTerm.toLowerCase())
      ),
    [categories, categorySearchTerm]
  );

  const filteredSkills = useMemo(
    () =>
      availableSkills.filter(s =>
        s.skill_name?.toLowerCase().includes(skillSearchTerm.toLowerCase())
      ),
    [availableSkills, skillSearchTerm]
  );

  const selectedSkills = useMemo(
    () => availableSkills.filter(s => selectedSkillIds.includes(s.id)),
    [availableSkills, selectedSkillIds]
  );

  const selectedCategories = useMemo(
    () => categories.filter(c => selectedCategoryIds.includes(c.id)),
    [categories, selectedCategoryIds]
  );

  // =========================
  // Update Mutation
  // =========================
  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!jobId) throw new Error('Job ID is required');
      return await updateOpportunity(jobId, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['opportunity', jobId] });
      queryClient.invalidateQueries({ queryKey: ['myCreatedOpportunities'] });
      setIsEditing(false);
      setStep(1);
      if (onUpdate) onUpdate();
      toast.success(t('jobUpdatedSuccessfully'));
    },
    onError: (err: any) => {
      setEditError(err?.response?.data?.message || 'Failed to update job');
    },
  });

  // =========================
  // ✅ Save uses EDITED STATE (not jobData.*)
  // =========================

  const handleSave = () => {
    setEditError('');

    const yearsExperienceValue =
      yearsExperience === NOT_APPLICABLE_VALUE ? undefined : Number(yearsExperience);

    const minimumEducationValue = minEducation === NOT_APPLICABLE_VALUE ? undefined : minEducation;

    // ✅ primary category_id (backend has category_id, not category_ids)
    const primaryCategoryId = selectedCategoryIds?.[0];

    // ✅ backend relation-like payloads (based on GET structure)
    const opportunity_categories = (selectedCategoryIds || []).filter(Boolean).map((id, index) => ({
      category_id: id,
      is_primary: index === 0,
    }));

    const opportunity_skills = (selectedSkillIds || []).filter(Boolean).map(id => ({
      skill_id: id,
      is_required: true,
    }));

    const payload = removeUndefined({
      company_name: jobCompanyName || undefined,
      title: jobTitle,

      // ✅ keep as string HTML (sanitized if you want)
      description: sanitizeHtml(jobData.description || ''),

      // ✅ backend field is jobSubtitle (camelCase)
      jobSubtitle: jobSummary || undefined,

      opportunity_type: 'PROJECT',
      target_audience: targetAudienceMap[hiringType],
      work_location: workLocationMap[workArrangement],
      employment_type: employmentTypeMap[employmentType],

      // ✅ use what backend stores
      category_id: primaryCategoryId || undefined,

      // ✅ if backend supports relation updates (likely)
      // opportunity_categories: opportunity_categories.length ? opportunity_categories : undefined,
      // opportunity_skills: opportunity_skills.length ? opportunity_skills : undefined,

      has_budget: hasBudget && (!!budgetMin || !!budgetMax),
      budget_min: hasBudget && budgetMin ? parseFloat(budgetMin) : undefined,
      budget_max: hasBudget && budgetMax ? parseFloat(budgetMax) : undefined,
      budget_currency: hasBudget ? currency : undefined,

      city: officeLocation.split(',')[0]?.trim() || jobData?.city || 'Kigali',
      country: jobData?.country || 'Rwanda',

      years_of_experience: yearsExperienceValue,
      minimum_education_level: minimumEducationValue,
      bonus_skills: bonusSkills || undefined,

      job_description: jobData.job_description ? sanitizeHtml(jobData.job_description) : null,
      responsibilities: jobData.responsibilities ? sanitizeHtml(jobData.responsibilities) : null,
      qualifications: jobData.qualifications ? sanitizeHtml(jobData.qualifications) : null,

      application_deadline: applicationDeadline || undefined,
      application_external_link: applicationExternalLink || undefined,

      is_budget_negotiable: hasBudget ? isBudgetNegotiable : undefined,
      is_budget_tax_inclusive: hasBudget ? isBudgetTaxInclusive : undefined,
      budget_frequency: hasBudget ? budgetFrequency : undefined,
      custom_budget_frequency:
        hasBudget && budgetFrequency === 'CUSTOM'
          ? customBudgetFrequency.trim() || undefined
          : undefined,

      // ⚠️ if status updates are handled separately, this can 500. Try removing if still failing.
      status: formStatus,
    });

    // console.log('Payload being sent:', payload);
    updateMutation.mutate(payload);
  };

  // Cancel: restore from jobData (but only if jobData exists)
  const handleCancel = () => {
    setIsEditing(false);
    setStep(1);
    setEditError('');

    if (!jobData) return;

    setJobCompanyName(jobData.company_name || '');
    setJobTitle(jobData.title || '');
    setEmploymentType(employmentTypeFromApi(jobData.employment_type || 'FULL_TIME'));
    setWorkArrangement(workArrangementFromApi(jobData.work_location || 'ON_SITE'));
    setOfficeLocation(jobData.city || '');
    setFormStatus(jobData.status || 'DRAFT');

    setJobSummary(jobData.jobSubtitle || jobData.summary || '');
    setJobDescription(jobData.description || '');

    setSelectedSkillIds(
      (jobData.opportunity_skills || []).map((s: any) => s.skill_id || s.id).filter(Boolean)
    );

    setSelectedCategoryIds(
      jobData.category_ids && Array.isArray(jobData.category_ids)
        ? jobData.category_ids
        : (jobData.categories || []).map((c: any) => c.id).filter(Boolean)
    );

    setMinEducation(jobData.minimum_education_level || "Bachelor's Degree");
    setYearsExperience(
      jobData.years_of_experience != null ? String(jobData.years_of_experience) : '3'
    );

    setResponsibilities(jobData.responsibilities || '');
    setQualifications(jobData.qualifications || '');
    setBonusSkills(jobData.bonus_skills || '');

    setHiringType(hiringTypeFromApi(jobData.target_audience || 'INDIVIDUALS'));

    setCurrency(jobData.budget_currency || 'RWF');
    setBudgetMin(jobData.budget_min != null ? String(jobData.budget_min) : '');
    setBudgetMax(jobData.budget_max != null ? String(jobData.budget_max) : '');

    setApplicationDeadline(
      jobData.application_deadline ? jobData.application_deadline.slice(0, 10) : ''
    );
    setApplicationExternalLink(jobData.application_external_link || '');

    setIsBudgetNegotiable(!!jobData.is_budget_negotiable);

    setHasBudget(
      jobData.has_budget != null
        ? jobData.has_budget
        : !!(jobData.budget_min != null || jobData.budget_max != null)
    );

    setIsBudgetTaxInclusive(!!jobData.is_budget_tax_inclusive);
    setBudgetFrequency((jobData.budget_frequency as BudgetFrequency) || 'MONTHLY');
    setCustomBudgetFrequency(jobData.custom_budget_frequency || '');
  };

  const handleNext = () => step < totalSteps && setStep(s => s + 1);
  const handleBack = () => step > 1 && setStep(s => s - 1);

  // Reset step when editing ends
  useEffect(() => {
    if (!isEditing) setStep(1);
  }, [isEditing]);

  // Reset editing when modal closes
  useEffect(() => {
    if (!isOpen) {
      setIsEditing(false);
      setStep(1);
      setShowFullDescription(false);
      setEditError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const { startDate, endDate } = calculateJobDurationDates(
    jobData?.start_date,
    jobData?.duration_weeks
  );
  const dateRange = startDate && endDate ? `${startDate} - ${endDate}` : 'Date not specified';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex-shrink-0 sticky top-0 z-20 bg-white border-b border-gray-200 px-6 py-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xl font-medium text-gray-900">{jobData?.title || 'Job Title'}</p>
            <div className="flex items-center gap-2">
              {isEditing && (
                <button
                  onClick={handleCancel}
                  className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              )}

              {!isEditing && (
                <button
                  onClick={() => setIsEditing(true)}
                  className="px-4 py-2 text-sm bg-[#d81440] text-white rounded-lg hover:bg-primary transition-colors"
                >
                  Edit
                </button>
              )}

              <button
                onClick={onClose}
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {isEditing && (
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">
                  Step {step} of {totalSteps}
                </span>
              </div>
              <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-300"
                  style={{ width: `${(step / totalSteps) * 100}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 min-h-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loading message="Loading job details..." size="sm" />
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <p className="text-red-600 mb-4">Failed to load job details. Please try again.</p>
              <button
                onClick={() => queryClient.invalidateQueries({ queryKey: ['opportunity', jobId] })}
                className="px-4 py-2 bg-[#d81440] text-white rounded-lg hover:bg-primary transition-colors"
              >
                Retry
              </button>
            </div>
          ) : jobData ? (
            <>
              {!isEditing ? (
                // =========================
                // View Mode
                // =========================
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center gap-6 mb-4">
                    <div className="flex items-center gap-2">
                      <Briefcase className="w-5 h-5 text-gray-600" />
                      <span className="text-gray-700 font-medium">
                        {enumToCamelCase(jobData.employment_type)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-5 h-5 text-gray-600" />
                      <span className="text-gray-700 font-medium">
                        {enumToCamelCase(jobData.work_location)}
                      </span>
                    </div>
                    <div>
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                          jobData.status === 'PUBLISHED'
                            ? 'bg-green-100 text-green-800'
                            : jobData.status === 'DRAFT'
                              ? 'bg-gray-100 text-gray-800'
                              : jobData.status === 'CLOSED'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-yellow-100 text-yellow-800'
                        }`}
                      >
                        {jobData.status}
                      </span>
                    </div>
                  </div>

                  {(jobData.city || jobData.country) && (
                    <div className="mb-6">
                      <p className="text-gray-700">
                        {[jobData.city, jobData.country].filter(Boolean).join(', ')}
                      </p>
                    </div>
                  )}

                  {jobData.company_name && (
                    <div className="mb-6">
                      <p className="text-lg font-semibold text-gray-900 mb-3">Hiring Company</p>
                      <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                        {jobData.company_name}
                      </p>
                    </div>
                  )}

                  {jobData.jobSubtitle && (
                    <div className="mb-6">
                      <p className="text-lg font-semibold text-gray-900 mb-3">Job Summary</p>
                      <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                        {jobData.jobSubtitle}
                      </p>
                    </div>
                  )}

                  {jobData.description && (
                    <div className="mb-6">
                      <p className="text-lg font-semibold text-gray-900 mb-3">Description</p>
                      <div className="text-gray-700 leading-relaxed">
                        <div
                          dangerouslySetInnerHTML={{ __html: jobData.description }}
                          className={`rich-text ${showFullDescription ? '' : 'line-clamp-6'}`}
                        />
                        {jobData.description.length > 300 && (
                          <button
                            onClick={() => setShowFullDescription(!showFullDescription)}
                            className="mt-2 text-[#d81440] hover:text-primary text-sm font-medium transition-colors"
                          >
                            {showFullDescription ? 'Show less' : 'Read more'}
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {jobData.opportunity_skills && jobData.opportunity_skills.length > 0 && (
                    <div className="mb-6">
                      <p className="text-lg font-semibold text-gray-900 mb-3">Required Skills</p>
                      <div className="flex flex-wrap gap-2">
                        {jobData.opportunity_skills.map((skill: any, idx: number) => (
                          <span
                            key={skill.id || skill.skill_name || idx}
                            className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm"
                          >
                            {skill.skill_name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    {jobData.budget_min && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Min Budget
                        </label>
                        <div className="flex items-center gap-2">
                          <Wallet className="w-4 h-4 text-gray-500" />
                          <span className="text-gray-700">
                            {jobData.budget_currency} {jobData.budget_min?.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    )}
                    {jobData.budget_max && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Max Budget
                        </label>
                        <div className="flex items-center gap-2">
                          <DollarSign className="w-4 h-4 text-gray-500" />
                          <span className="text-gray-700">
                            {jobData.budget_currency} {jobData.budget_max?.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    )}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Applications
                      </label>
                      <p className="text-gray-700">
                        {(jobData.applications_count || 0) === 1
                          ? tMarket('onePersonInterested')
                          : tMarket('peopleInterested', { count: jobData.applications_count || 0 })}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                // =========================
                // Edit Mode (4 steps)
                // =========================
                <div className="space-y-6">
                  {editError && (
                    <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
                      {editError}
                    </div>
                  )}

                  {/* Step 1 */}
                  {step === 1 && (
                    <div className="space-y-4">
                      <p className="text-lg font-medium text-gray-900 mb-4">{t('basicInfo')}</p>

                      <div>
                        <label className="block text-sm font-medium text-black mb-2">
                          {t('jobCompanyName')}
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Bank of Kigali"
                          value={jobCompanyName}
                          onChange={e => setJobCompanyName(e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('jobTitle')}
                        </label>
                        <input
                          type="text"
                          value={jobTitle}
                          onChange={e => setJobTitle(e.target.value)}
                          placeholder="e.g. Actor"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('employmentType')}
                        </label>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                          {[
                            { type: 'full-time' as const, icon: Clock, label: 'Full-time' },
                            { type: 'part-time' as const, icon: Clock, label: 'Part-time' },
                            { type: 'contract' as const, icon: FileText, label: 'Contract' },
                            {
                              type: 'internship' as const,
                              icon: GraduationCap,
                              label: 'Internship',
                            },
                          ].map(({ type, icon: Icon, label }) => (
                            <button
                              key={type}
                              type="button"
                              onClick={() => setEmploymentType(type)}
                              className={`p-3 border-2 rounded-lg flex flex-col items-center gap-1 transition-all ${
                                employmentType === type
                                  ? 'border-primary bg-[#fff0f4]'
                                  : 'border-gray-200'
                              }`}
                            >
                              <Icon
                                className={`w-5 h-5 ${
                                  employmentType === type ? 'text-primary' : 'text-gray-400'
                                }`}
                              />
                              <span className="text-xs font-medium">{label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('workArrangement')}
                        </label>
                        <div className="flex gap-3">
                          {(['onsite', 'hybrid', 'remote'] as WorkArrangement[]).map(type => (
                            <button
                              key={type}
                              type="button"
                              onClick={() => setWorkArrangement(type)}
                              className={`flex-1 px-4 py-2 border rounded-lg font-medium capitalize ${
                                workArrangement === type
                                  ? 'bg-primary text-white border-primary'
                                  : 'border-gray-300'
                              }`}
                            >
                              {type}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('officeLocation')}
                        </label>
                        <input
                          type="text"
                          value={officeLocation}
                          onChange={e => setOfficeLocation(e.target.value)}
                          placeholder="e.g. Kigali, Nyarugenge"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Status
                        </label>
                        <select
                          value={formStatus}
                          onChange={e => setFormStatus(e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        >
                          <option value="DRAFT">Draft</option>
                          <option value="PUBLISHED">Published</option>
                          <option value="CLOSED">Closed</option>
                          <option value="REMOVED">Removed</option>
                        </select>
                      </div>

                      <div className="flex justify-end pt-4">
                        <button
                          type="button"
                          onClick={handleNext}
                          className="px-6 py-2 bg-[#d81440] text-white rounded-lg hover:bg-primary flex items-center gap-2"
                        >
                          {t('continueToDescription')}
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M9 5l7 7-7 7"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Step 2 */}
                  {step === 2 && (
                    <div className="space-y-4">
                      <p className="text-lg font-medium text-gray-900 mb-4">
                        {t('jobDescription')}
                      </p>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Job Summary
                        </label>
                        <textarea
                          value={jobSummary}
                          onChange={e => setJobSummary(e.target.value)}
                          placeholder="Brief overview of the role (plain text)"
                          rows={4}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Description
                        </label>
                        <RichTextEditor
                          value={jobDescription}
                          onChange={html => setJobDescription(html)}
                          placeholder={t('jobDescriptionPlaceholder')}
                          minHeightClassName="min-h-[240px]"
                          uploadingLabel={t('uploading')}
                          onError={() => setEditError(t('postJobFailed'))}
                        />
                      </div>

                      <div className="flex justify-between pt-4">
                        <button
                          type="button"
                          onClick={handleBack}
                          className="px-6 py-2 text-gray-700 hover:bg-gray-100 rounded-lg flex items-center gap-2"
                        >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M15 19l-7-7 7-7"
                            />
                          </svg>
                          {t('back')}
                        </button>

                        <button
                          type="button"
                          onClick={handleNext}
                          className="px-6 py-2 bg-[#d81440] text-white rounded-lg flex items-center gap-2"
                        >
                          {t('continueToQualifications')}
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M9 5l7 7-7 7"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Step 3 */}
                  {step === 3 && (
                    <div className="space-y-4">
                      <p className="text-lg font-medium text-gray-900 mb-4">
                        {t('qualifications')}
                      </p>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('categories')}
                        </label>
                        <input
                          type="text"
                          value={categorySearchTerm}
                          onChange={e => setCategorySearchTerm(e.target.value)}
                          placeholder={t('searchCategoriesPlaceholder')}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm mb-3"
                        />

                        {selectedCategories.length > 0 && (
                          <div className="flex flex-wrap gap-2 mb-3 p-3 bg-gray-50 rounded-lg">
                            {selectedCategories.map(cat => (
                              <span
                                key={cat.id}
                                className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm flex items-center gap-2"
                              >
                                {cat.category_name}
                                <button
                                  type="button"
                                  onClick={() => toggleCategory(cat.id)}
                                  className="hover:text-green-900"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="border border-gray-300 rounded-lg max-h-40 overflow-y-auto">
                          {filteredCategories.map(cat => (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => toggleCategory(cat.id)}
                              className={`w-full px-4 py-2 text-left hover:bg-gray-50 border-b border-gray-200 last:border-b-0 flex justify-between ${
                                selectedCategoryIds.includes(cat.id) ? 'bg-green-50' : ''
                              }`}
                            >
                              <span className="text-sm">{cat.category_name}</span>
                              {selectedCategoryIds.includes(cat.id) && (
                                <span className="text-green-600">✓</span>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('technicalSkills')}
                        </label>
                        <input
                          type="text"
                          value={skillSearchTerm}
                          onChange={e => setSkillSearchTerm(e.target.value)}
                          placeholder={t('searchSkillsPlaceholder')}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm mb-3"
                        />

                        {selectedSkills.length > 0 && (
                          <div className="flex flex-wrap gap-2 mb-3 p-3 bg-gray-50 rounded-lg">
                            {selectedSkills.map(skill => (
                              <span
                                key={skill.id}
                                className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm flex items-center gap-2"
                              >
                                {skill.skill_name}
                                <button
                                  type="button"
                                  onClick={() => toggleSkill(skill.id)}
                                  className="hover:text-blue-900"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="border border-gray-300 rounded-lg max-h-40 overflow-y-auto">
                          {skillsLoading ? (
                            <div className="p-4 text-sm text-gray-500">{t('loadingSkills')}</div>
                          ) : (
                            filteredSkills.map(skill => (
                              <button
                                key={skill.id}
                                type="button"
                                onClick={() => toggleSkill(skill.id)}
                                className={`w-full px-4 py-2 text-left hover:bg-gray-50 border-b border-gray-200 last:border-b-0 flex justify-between ${
                                  selectedSkillIds.includes(skill.id) ? 'bg-blue-50' : ''
                                }`}
                              >
                                <span className="text-sm">{skill.skill_name}</span>
                                {selectedSkillIds.includes(skill.id) && (
                                  <span className="text-blue-600">✓</span>
                                )}
                              </button>
                            ))
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            {t('minimumEducation')}
                          </label>
                          <select
                            value={minEducation}
                            onChange={e => setMinEducation(e.target.value)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                          >
                            <option>High School</option>
                            <option>Bachelor&apos;s Degree</option>
                            <option>Master&apos;s Degree</option>
                            <option>PhD</option>
                            <option value={NOT_APPLICABLE_VALUE}>{t('notApplicable')}</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            {t('yearsExperience')}
                          </label>
                          <select
                            value={yearsExperience}
                            onChange={e => setYearsExperience(e.target.value)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                          >
                            <option value="0">Entry Level (0-2 years)</option>
                            <option value="3">Mid-Senior (3-5 years)</option>
                            <option value="5">Senior (5+ years)</option>
                            <option value={NOT_APPLICABLE_VALUE}>{t('notApplicable')}</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('responsibilities')}
                        </label>
                        <RichTextEditor
                          value={responsibilities}
                          onChange={setResponsibilities}
                          placeholder={t('responsibilitiesPlaceholder')}
                          minHeightClassName="min-h-[180px]"
                          uploadingLabel={t('uploading')}
                          onError={() => setEditError(t('postJobFailed'))}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('qualificationsLabel')}
                        </label>
                        <RichTextEditor
                          value={qualifications}
                          onChange={setQualifications}
                          placeholder={t('qualificationsPlaceholder')}
                          minHeightClassName="min-h-[180px]"
                          uploadingLabel={t('uploading')}
                          onError={() => setEditError(t('postJobFailed'))}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('bonusSkills')} ({t('optional')})
                        </label>
                        <textarea
                          value={bonusSkills}
                          onChange={e => setBonusSkills(e.target.value)}
                          placeholder={t('bonusSkillsPlaceholder')}
                          rows={2}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm"
                        />
                      </div>

                      <div className="flex justify-between pt-4">
                        <button
                          type="button"
                          onClick={handleBack}
                          className="px-6 py-2 text-gray-700 hover:bg-gray-100 rounded-lg flex items-center gap-2"
                        >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M15 19l-7-7 7-7"
                            />
                          </svg>
                          {t('back')}
                        </button>

                        <button
                          type="button"
                          onClick={handleNext}
                          className="px-6 py-2 bg-[#d81440] text-white rounded-lg flex items-center gap-2"
                        >
                          {t('continueToBudget')}
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M9 5l7 7-7 7"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Step 4 */}
                  {step === 4 && (
                    <div className="space-y-4">
                      <p className="text-lg font-medium text-gray-900 mb-4">{t('jobTypeBudget')}</p>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('whoAreYouHiring')}
                        </label>
                        <div className="flex gap-3">
                          <button
                            type="button"
                            onClick={() => setHiringType('creative-hub')}
                            className={`flex-1 px-4 py-2 border-2 rounded-lg ${
                              hiringType === 'creative-hub'
                                ? 'border-primary bg-[#fff0f4]'
                                : 'border-gray-200'
                            }`}
                          >
                            {t('creativeHub')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setHiringType('individual')}
                            className={`flex-1 px-4 py-2 border-2 rounded-lg ${
                              hiringType === 'individual'
                                ? 'border-primary bg-[#fff0f4]'
                                : 'border-gray-200'
                            }`}
                          >
                            {t('individual')}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('budget')}
                        </label>
                        <select
                          value={hasBudget ? 'yes' : 'no'}
                          onChange={e => setHasBudget(e.target.value === 'yes')}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-3"
                        >
                          <option value="yes">{t('yes')}</option>
                          <option value="no">{t('no')}</option>
                        </select>
                      </div>

                      {hasBudget && (
                        <>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              {t('currency')}
                            </label>
                            <select
                              value={currency}
                              onChange={e => setCurrency(e.target.value)}
                              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                            >
                              <option value="RWF">RWF</option>
                              <option value="USD">USD</option>
                              <option value="EUR">EUR</option>
                            </select>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                {t('minimumBudget')}
                              </label>
                              <input
                                type="number"
                                value={budgetMin}
                                onChange={e => setBudgetMin(e.target.value)}
                                placeholder="e.g. 500000"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                              />
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                {t('maximumBudget')}
                              </label>
                              <input
                                type="number"
                                value={budgetMax}
                                onChange={e => setBudgetMax(e.target.value)}
                                placeholder="e.g. 1000000"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              {t('budgetFrequency')}
                            </label>
                            <select
                              value={budgetFrequency}
                              onChange={e => setBudgetFrequency(e.target.value as BudgetFrequency)}
                              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                            >
                              <option value="DAILY">{t('budgetFrequencyDaily')}</option>
                              <option value="WEEKLY">{t('budgetFrequencyWeekly')}</option>
                              <option value="MONTHLY">{t('budgetFrequencyMonthly')}</option>
                              <option value="CUSTOM">{t('budgetFrequencyCustom')}</option>
                            </select>
                          </div>

                          {budgetFrequency === 'CUSTOM' && (
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                {t('customBudgetFrequency')}
                              </label>
                              <input
                                type="text"
                                value={customBudgetFrequency}
                                onChange={e => setCustomBudgetFrequency(e.target.value)}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                              />
                            </div>
                          )}

                          <label className="flex items-center gap-3 mt-3">
                            <input
                              type="checkbox"
                              checked={isBudgetNegotiable}
                              onChange={e => setIsBudgetNegotiable(e.target.checked)}
                            />
                            <span className="text-sm">{t('isBudgetNegotiable')}</span>
                          </label>

                          <label className="flex items-center gap-3 mt-2">
                            <input
                              type="checkbox"
                              checked={isBudgetTaxInclusive}
                              onChange={e => setIsBudgetTaxInclusive(e.target.checked)}
                            />
                            <span className="text-sm">{t('isBudgetTaxInclusive')}</span>
                          </label>
                        </>
                      )}

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('applicationDeadline')}
                        </label>
                        <input
                          type="date"
                          value={applicationDeadline}
                          onChange={e => setApplicationDeadline(e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('applicationExternalLink')}
                        </label>
                        <input
                          type="url"
                          value={applicationExternalLink}
                          onChange={e => setApplicationExternalLink(e.target.value)}
                          placeholder={t('applicationExternalLinkPlaceholder')}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                        />
                      </div>

                      <div className="flex justify-between pt-4">
                        <button
                          type="button"
                          onClick={handleBack}
                          className="px-6 py-2 text-gray-700 hover:bg-gray-100 rounded-lg flex items-center gap-2"
                        >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M15 19l-7-7 7-7"
                            />
                          </svg>
                          {t('back')}
                        </button>

                        <button
                          type="button"
                          onClick={handleSave}
                          disabled={updateMutation.isPending}
                          className="px-6 py-2 bg-[#d81440] text-white rounded-lg hover:bg-primary disabled:opacity-50"
                        >
                          {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
