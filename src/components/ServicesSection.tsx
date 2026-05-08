'use client';

import React, { useState, useRef, forwardRef, useImperativeHandle } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getProfileServices,
  addProfileService,
  updateProfileService,
  deleteProfileService,
  uploadFile,
  ProfileService,
  CreateServiceDto,
} from '@/services/profile';
import { getStreamUrl } from '@/utils/fileStreaming';
import WorkWithMeModal from '@/components/portfolio/WorkWithMeModal';

interface ServicesSectionProps {
  profileId: string;
  displayName?: string;
  profileImageSrc?: string;
  isLoggedIn?: boolean;
  onRequireAuth?: () => void;
}

export interface ServicesSectionRef {
  openAddModal: () => void;
}

const ServicesSection = forwardRef<ServicesSectionRef, ServicesSectionProps>(({
  profileId,
  displayName,
  profileImageSrc = '/images/profile.png',
  isLoggedIn = true,
  onRequireAuth = () => {},
}, ref) => {
  const t = useTranslations('profile');
  const tGuide = useTranslations('completeProfile');
  const queryClient = useQueryClient();

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingService, setEditingService] = useState<ProfileService | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [showWorkWithMeModal, setShowWorkWithMeModal] = useState(false);
  const [showServicesTip, setShowServicesTip] = useState(true);

  // Form state
  const [serviceName, setServiceName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [visibility, setVisibility] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC');
  const [serviceImageId, setServiceImageId] = useState<string | null>(null);
  const [serviceImagePreview, setServiceImagePreview] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useImperativeHandle(ref, () => ({
    openAddModal,
  }));

  // Fetch services
  const { data: servicesData, isLoading } = useQuery({
    queryKey: ['profileServices', profileId],
    queryFn: async () => {
      const response = await getProfileServices(profileId);
      const data = response?.data;
      return Array.isArray(data) ? data : [];
    },
    enabled: !!profileId,
  });

  const services: ProfileService[] = Array.isArray(servicesData) ? servicesData : [];

  // Add service mutation
  const addMutation = useMutation({
    mutationFn: (data: CreateServiceDto) => addProfileService(profileId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profileServices', profileId] });
      closeModal();
    },
    onError: (error: any) => {
      setFormError(error.response?.data?.message || 'Failed to add service');
    },
  });

  // Update service mutation
  const updateMutation = useMutation({
    mutationFn: ({ serviceId, data }: { serviceId: string; data: any }) =>
      updateProfileService(profileId, serviceId, data),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['profileServices', profileId] }),
        queryClient.invalidateQueries({ queryKey: ['publicProfileServices', profileId] }),
        queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] }),
      ]);
      closeModal();
    },
    onError: (error: any) => {
      setFormError(error.response?.data?.message || 'Failed to update service');
    },
  });

  // Delete service mutation
  const deleteMutation = useMutation({
    mutationFn: (serviceId: string) => deleteProfileService(profileId, serviceId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profileServices', profileId] });
      setShowDeleteConfirm(null);
    },
    onError: (error: any) => {
      setFormError(error.response?.data?.message || 'Failed to delete service');
    },
  });

  const openAddModal = () => {
    setEditingService(null);
    setServiceName('');
    setDescription('');
    setPrice('');
    setCurrency('USD');
    setVisibility('PUBLIC');
    setServiceImageId(null);
    setServiceImagePreview(null);
    setFormError(null);
    setShowModal(true);
  };

  const getFilenameFromUrl = (url?: string) => {
    if (!url) return null;
    const lastSegment = url.split('/').pop();
    return lastSegment || null;
  };

  const getServiceImageSrc = (service: ProfileService) => {
    const serviceImageId = service.service_image_id;
    if (serviceImageId && serviceImageId !== profileId) {
      return getStreamUrl(serviceImageId);
    }

    const serviceImageUrl = (service as any).service_image_url as string | undefined;
    const filename = getFilenameFromUrl(serviceImageUrl);
    if (filename) {
      return getStreamUrl(undefined, filename);
    }

    return null;
  };

  const openEditModal = (service: ProfileService) => {
    setEditingService(service);
    setServiceName(service.service_name || '');
    setDescription(service.description || '');
    setPrice(service.price?.toString() || '');
    setCurrency(service.currency || 'USD');
    setVisibility(((service as any).visibility === 'PRIVATE' ? 'PRIVATE' : 'PUBLIC'));
    setServiceImageId(service.service_image_id || null);
    setServiceImagePreview(getServiceImageSrc(service));
    setFormError(null);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingService(null);
    setFormError(null);
  };

  const isLikelyImageFile = (file: File) => {
    if (file.type && file.type.startsWith('image/')) return true;
    const extension = file.name.split('.').pop()?.toLowerCase();
    return !!extension && ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp', 'heic', 'heif', 'tif', 'tiff', 'avif'].includes(extension);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!isLikelyImageFile(file)) {
      setFormError('Please select a valid image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Image must be less than 5MB');
      return;
    }

    setIsUploadingImage(true);
    setFormError(null);

    try {
      const response = await uploadFile(file, 'other', 'Service image');
      // Handle both response structures: flat (response.id) and nested (response.data.id)
      const fileId = response.id || response.data?.id;
      if (fileId) {
        setServiceImageId(fileId);
        // Use stream API URL for preview
        setServiceImagePreview(getStreamUrl(fileId));
      } else {
        setFormError('Failed to get file ID from upload response');
      }
    } catch (error: any) {
      setFormError('Failed to upload image');
      console.error('Image upload error:', error);
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleSubmit = () => {
    setFormError(null);

    if (!serviceName.trim()) {
      setFormError('Service name is required');
      return;
    }
    if (!price || parseFloat(price) <= 0) {
      setFormError('Please enter a valid price');
      return;
    }

    const serviceData: CreateServiceDto = {
      service_name: serviceName.trim(),
      description: description.trim() || undefined,
      service_image_id: serviceImageId || undefined,
      price: parseFloat(price),
      currency,
      visibility,
    };
    if (editingService) {
      updateMutation.mutate({ serviceId: editingService.id, data: serviceData });
    } else {
      addMutation.mutate(serviceData);
    }
  };

  const isSaving = addMutation.isPending || updateMutation.isPending;
  const isFormValid = serviceName.trim().length > 0 && price && parseFloat(price) > 0;

  const handleToggleVisibility = (service: ProfileService) => {
    const currentVisibility = ((service as any).visibility === 'PRIVATE' ? 'PRIVATE' : 'PUBLIC');
    const nextVisibility: 'PUBLIC' | 'PRIVATE' = currentVisibility === 'PUBLIC' ? 'PRIVATE' : 'PUBLIC';
    updateMutation.mutate({
      serviceId: service.id,
      data: { visibility: nextVisibility },
    });
  };

  // Image component with loading state
  const ServiceImage = ({ src, alt, className = '' }: { src: string; alt: string; className?: string }) => {
    const [imgLoading, setImgLoading] = useState(true);
    const [imgError, setImgError] = useState(false);
    const streamSrc = src;

    if (!streamSrc || imgError) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-gray-100">
          <svg className="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        </div>
      );
    }

    return (
      <>
        {imgLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-100 z-10">
            <svg className="w-5 h-5 text-gray-300 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          </div>
        )}
        <Image
          src={streamSrc}
          alt={alt}
          fill
          className={`object-cover ${className}`}
          unoptimized
          onLoad={() => setImgLoading(false)}
          onError={() => { setImgLoading(false); setImgError(true); }}
        />
      </>
    );
  };

  // Preview image component for the form modal
  const PreviewImage = ({ src, alt }: { src: string; alt: string }) => {
    const [imgLoading, setImgLoading] = useState(true);
    const [imgError, setImgError] = useState(false);

    if (imgError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2">
          <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <span className="text-xs text-gray-400">Failed to load image</span>
        </div>
      );
    }

    return (
      <>
        {imgLoading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-50 z-10">
            <svg className="w-6 h-6 text-gray-300 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <span className="text-xs text-gray-400 mt-1">Loading preview...</span>
          </div>
        )}
        <Image
          src={src}
          alt={alt}
          fill
          className="object-cover"
          unoptimized
          onLoad={() => setImgLoading(false)}
          onError={() => { setImgLoading(false); setImgError(true); }}
        />
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
          <span className="text-white text-sm font-medium">Change Image</span>
        </div>
      </>
    );
  };

  return (
    <div className="w-full">
      {/* {showServicesTip && (
        <div className="fixed inset-0 z-[190] bg-black/65 backdrop-blur-[1px] flex items-start justify-end p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#f6adc1] p-5 sm:p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-300 antialiased">
            <div className="flex items-center gap-2 text-[#d81440]">
              <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 18h6m-5-3h4m-7.2-2.2A6 6 0 1118 9c0 2.07-.94 3.48-2.06 4.44-.46.4-.74.95-.74 1.56V16a1 1 0 01-1 1h-4.4a1 1 0 01-1-1v-.44c0-.61-.28-1.16-.74-1.56A5.97 5.97 0 016 9a5.98 5.98 0 01.8-3" />
              </svg>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em]">
                {tGuide('guidedDocBadge')}
              </p>
              <span className="ml-auto rounded-full bg-[#fff0f4] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#d81440]">
                {tGuide('guidedDocPriority')}
              </span>
            </div>
            <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-500">{tGuide('guidedDocSection')}</p>
            <p className="mt-3 text-base font-semibold tracking-tight text-gray-900">{tGuide('guidedDocTitle')}</p>
            <p className="mt-1 text-[13px] leading-6 text-gray-600">{tGuide('guidedDocSupportText')}</p>
            <div className="mt-4 space-y-2">
              {[tGuide('guidedDocProblem'), tGuide('guidedDocAction'), tGuide('guidedDocFlow'), tGuide('guidedDocClarity')].map((tip) => (
                <div key={tip} className="flex items-start gap-2 text-[13px] leading-6 text-gray-700">
                  <span className="mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#fff0f4] text-[#d81440]">
                    <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 3v2m0 14v2m7-9h2M3 12H5m11.36-6.36l1.41-1.41M6.22 17.78l1.41-1.41m0-10.14L6.22 4.82m11.55 12.96l-1.41-1.41" />
                    </svg>
                  </span>
                  <span>{tip}</span>
                </div>
              ))}
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowServicesTip(false)}
                className="rounded-full bg-[#d81440] px-4 py-2 text-sm font-semibold text-white hover:bg-primary"
              >
                {tGuide('guidedTipOverlayOkay')}
              </button>
            </div>
          </div>
        </div>
      )} */}

      {/* Services List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div className="flex flex-col items-center gap-3">
            <svg className="w-8 h-8 text-gray-300 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <p className="text-sm text-gray-500">Loading services...</p>
          </div>
        </div>
      ) : services.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 px-4">
          <div className="text-center max-w-md">
            <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            <p className="text-lg font-semibold text-gray-900 mb-2">No services yet</p>
            <p className="text-sm text-gray-600 mb-6">Add your first service to let clients know what you offer.</p>
            <button
              onClick={openAddModal}
              className="bg-primary text-white px-6 py-2.5 rounded-full hover:bg-primary/90 transition-colors font-medium text-sm"
            >
              Add Service
            </button>
          </div>
        </div>
      ) : (
        <div>
          {/* Services Card Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {services.map((service: ProfileService) => (
              <div
                key={service.id}
                className="bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-lg transition-all duration-200 group"
              >
                {/* Service Image */}
                <div className="w-full h-40 bg-gray-50 relative overflow-hidden">
                  {getServiceImageSrc(service) ? (
                    <ServiceImage src={getServiceImageSrc(service) || ''} alt={service.service_name} />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
                      <svg className="w-10 h-10 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  )}
                  {/* Hover Actions Overlay */}
                  <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleVisibility(service);
                      }}
                      className="p-2 bg-white/90 backdrop-blur-sm text-gray-600 hover:text-primary hover:bg-white rounded-full shadow-sm transition-colors"
                      title={(service as any).visibility === 'PRIVATE' ? 'Publish service' : 'Hide service'}
                    >
                      {(service as any).visibility === 'PRIVATE' ? (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.542-7a9.956 9.956 0 012.223-3.592m3.122-2.223A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.542 7a10.05 10.05 0 01-4.132 5.411M15 12a3 3 0 00-3-3m0 0a2.99 2.99 0 00-2.12.88M12 9l0 0m0 0L4 17m8-8l8 8" />
                        </svg>
                      )}
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); openEditModal(service); }}
                      className="p-2 bg-white/90 backdrop-blur-sm text-gray-600 hover:text-primary hover:bg-white rounded-full shadow-sm transition-colors"
                      title="Edit"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); setShowDeleteConfirm(service.id); }}
                      className="p-2 bg-white/90 backdrop-blur-sm text-gray-600 hover:text-red-500 hover:bg-white rounded-full shadow-sm transition-colors"
                      title="Delete"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Service Info */}
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h4 className="font-semibold uppercase tracking-widest text-gray-900 line-clamp-1 flex-1">
                      {service.service_name}
                    </h4>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${(service as any).visibility === 'PRIVATE'
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-green-100 text-green-700'
                      }`}>
                      {(service as any).visibility === 'PRIVATE' ? 'Private' : 'Public'}
                    </span>
                  </div>
                  {service.description && (
                    <p className="text-xs text-gray-500 line-clamp-2 mb-3">
                      {service.description}
                    </p>
                  )}
                  <div className="flex items-center justify-between pt-2 border-t border-gray-50">
                    <span className="text-sm font-bold text-gray-900">
                      {service.currency === 'USD' ? '$' : service.currency === 'EUR' ? '€' : service.currency === 'GBP' ? '£' : service.currency}{' '}
                      {service.price?.toLocaleString()}
                    </span>
                    <span className="text-xs text-gray-400">Starting price</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowWorkWithMeModal(true);
                    }}
                    className="mt-3 w-full rounded-full bg-[#d81440] px-3 py-2 text-xs font-semibold text-white hover:bg-primary transition-colors"
                  >
                    Work with me
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div
          className="fixed inset-0 bg-black/60 z-[200] flex items-center justify-center p-4"
          onClick={() => setShowDeleteConfirm(null)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-lg font-semibold text-gray-900 mb-2">Delete Service</p>
            <p className="text-sm text-gray-600 mb-6">
              Are you sure you want to delete this service? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-700 rounded-full hover:bg-gray-50 transition-colors text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (showDeleteConfirm) {
                    deleteMutation.mutate(showDeleteConfirm);
                  }
                }}
                disabled={deleteMutation.isPending}
                className="flex-1 px-4 py-2.5 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors text-sm font-medium disabled:opacity-50"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Service Modal */}
      {showModal && (
        <div
          className="fixed inset-0 bg-black/60 z-[200] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-5 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900">
                    {editingService ? 'Edit Service' : 'Add New Service'}
                  </h3>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {editingService
                      ? 'Update your service details'
                      : 'Add a service to let clients know what you offer'}
                  </p>
                </div>
                <button
                  onClick={closeModal}
                  className="p-2 border border-gray-200 rounded-full hover:bg-gray-50 transition-colors"
                >
                  <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Form Content */}
            <div className="flex-1 overflow-y-auto p-5">
              <div className="space-y-5">
                {formError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl">
                    <p className="text-red-700 text-sm">{formError}</p>
                  </div>
                )}

                {/* Service Image */}
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Service Image
                  </label>
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full h-36 border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-primary hover:bg-[#fff0f4]/30 transition-all overflow-hidden relative"
                  >
                    {serviceImagePreview ? (
                      <PreviewImage src={serviceImagePreview} alt="Service preview" />
                    ) : isUploadingImage ? (
                      <>
                        <svg className="w-6 h-6 text-gray-400 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        <span className="text-sm text-gray-500">Uploading...</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span className="text-sm text-gray-500">Click to upload image</span>
                        <span className="text-xs text-gray-400">PNG, JPG up to 5MB</span>
                      </>
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </div>

                {/* Service Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Service Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={serviceName}
                    onChange={(e) => setServiceName(e.target.value)}
                    placeholder="e.g. Logo Design, Brand Identity..."
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#fff0f4] focus:border-primary text-sm"
                  />
                </div>

                {/* Description */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-gray-900">
                      Description
                    </label>
                  </div>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe what this service includes..."
                    className="w-full h-28 px-4 py-3 border border-gray-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-[#fff0f4] focus:border-primary text-sm"
                  />
                  {description.length > 0 && (
                    <p className="text-xs text-gray-400 mt-1 text-right">
                      {description.length} characters
                    </p>
                  )}
                </div>

                {/* Price and Currency */}
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Price <span className="text-red-500">*</span>
                  </label>
                  <div className="flex gap-3">
                    <div className="relative flex-1">
                      <input
                        type="number"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        placeholder="0.00"
                        min="0"
                        step="0.01"
                        className="w-full pl-8 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#fff0f4] focus:border-primary text-sm"
                      />
                    </div>
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#fff0f4] focus:border-primary text-sm bg-white cursor-pointer"
                    >
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                      <option value="GBP">GBP</option>
                      <option value="RWF">RWF</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Visibility
                  </label>
                  <select
                    value={visibility}
                    onChange={(e) => setVisibility(e.target.value as 'PUBLIC' | 'PRIVATE')}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#fff0f4] focus:border-primary text-sm bg-white cursor-pointer"
                  >
                    <option value="PUBLIC">Public</option>
                    <option value="PRIVATE">Private</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-5 border-t border-gray-100">
              <button
                onClick={handleSubmit}
                disabled={!isFormValid || isSaving}
                className="w-full bg-primary text-white font-semibold py-3.5 rounded-full hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSaving
                  ? (editingService ? 'Updating...' : 'Adding...')
                  : (editingService ? 'Update Service' : 'Add Service')}
              </button>
            </div>
          </div>
        </div>
      )}

      <WorkWithMeModal
        isOpen={showWorkWithMeModal}
        onClose={() => setShowWorkWithMeModal(false)}
        displayName={displayName}
        profileImageSrc={profileImageSrc}
        profileId={profileId}
        services={services}
        isLoadingServices={isLoading}
        isLoggedIn={isLoggedIn}
        onRequireAuth={onRequireAuth}
      />
    </div>
  );
});

ServicesSection.displayName = 'ServicesSection';

export default ServicesSection;
