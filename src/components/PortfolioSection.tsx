'use client';

import React, { useState, useEffect, useRef, useImperativeHandle, forwardRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Image from 'next/image';
import { useClickOutside } from '@/hooks/useClickOutside';

import {
  getProfilePortfolioItems,
  createPortfolioItem,
  updatePortfolioItem,
  deletePortfolioItem,
  addExternalLinkToPortfolioItem,
  uploadFile,
  FileType,
  deleteFile,
  PortfolioItem,
  PortfolioItemType,
  CreatePortfolioItemDto,
  UpdatePortfolioItemDto,
  AddExternalLinkDto,
  getFileInfo,
  getFilesInfoBatch,
  getPredefinedSkills,
  PredefinedSkill,
} from '@/services/profile';
import PortfolioItemViewModal from './PortfolioItemViewModal';
import Loading from './Loading';
import PortfolioItemCard from '@/components/portfolio/PortfolioItemCard';
import LinkPreviewCard from '@/components/portfolio/LinkPreviewCard';
import {
  getEmbedUrl,
  isEmbeddable,
  getPreviewImageUrl,
  extractFilenameFromUrl,
  getStreamUrl,
  getGridClass,
} from '@/utils/portfolioHelpers';

interface PortfolioSectionProps {
  profileId: string;
  userType: string;
  displayName?: string;
  profileImageFileId?: string | null;
  categoryName?: string;
  userName?: string;
  isPublicProfile?: boolean;
}

export interface PortfolioSectionRef {
  openAddModal: () => void;
  editItem: (item: PortfolioItem) => void;
  deleteItem: (item: PortfolioItem) => void;
}

const PortfolioSection = forwardRef<PortfolioSectionRef, PortfolioSectionProps>(({
  profileId,
  userType,
  displayName,
  profileImageFileId,
  categoryName,
  userName,
  isPublicProfile
}, ref) => {
  const t = useTranslations('portfolio');
  const queryClient = useQueryClient();
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadingAudioFile, setIsUploadingAudioFile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState<PortfolioItem | null>(null);
  const [viewingItem, setViewingItem] = useState<PortfolioItem | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<{ item: PortfolioItem; countdown: number } | null>(null);
  const deleteTimerRef = useRef<NodeJS.Timeout | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const pageSize = 16;

  const [title, setTitle] = useState('');
  const [titleTouched, setTitleTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [descriptionTouched, setDescriptionTouched] = useState(false);
  const [externalUrlTouched, setExternalUrlTouched] = useState(false);
  const [skillsTouched, setSkillsTouched] = useState(false);
  const [coverImageTouched, setCoverImageTouched] = useState(false);
  const [audioFileTouched, setAudioFileTouched] = useState(false);
  const [itemType, setItemType] = useState<PortfolioItemType>(PortfolioItemType.IMAGE);
  const [itemVisibility, setItemVisibility] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC');
  const [externalUrl, setExternalUrl] = useState('');
  const [uploadedFileIds, setUploadedFileIds] = useState<string[]>([]);
  const [uploadedFileInfos, setUploadedFileInfos] = useState<Array<{ filename: string; fileId: string }>>([]);
  const [existingFileIds, setExistingFileIds] = useState<string[]>([]);
  const [existingFileInfos, setExistingFileInfos] = useState<Array<{ filename: string; fileId: string }>>([]);
  const [uploadedFileId, setUploadedFileId] = useState<string | null>(null);
  const [existingFileInfo, setExistingFileInfo] = useState<{ filename: string; fileId: string } | null>(null);
  const [coverImageFileId, setCoverImageFileId] = useState<string | null>(null);
  const [coverImageFileInfo, setCoverImageFileInfo] = useState<{ filename: string; fileId: string } | null>(null);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [audioCoverFileId, setAudioCoverFileId] = useState<string | null>(null);
  const [audioCoverFileInfo, setAudioCoverFileInfo] = useState<{ filename: string; fileId: string, id?: string } | null>(null);
  const [externalLinkImageFileId, setExternalLinkImageFileId] = useState<string | null>(null);
  const [externalLinkImageInfo, setExternalLinkImageInfo] = useState<{ filename: string; fileId: string, id?: string } | null>(null);
  const [isUploadingAudioCover, setIsUploadingAudioCover] = useState(false);
  const [externalLinkCoverFileId, setExternalLinkCoverFileId] = useState<string | null>(null);
  const [externalLinkCoverFileInfo, setExternalLinkCoverFileInfo] = useState<{ filename: string; fileId: string, id?: string } | null>(null);
  const [isUploadingExternalLinkCover, setIsUploadingExternalLinkCover] = useState(false);
  const [videoCoverFileId, setVideoCoverFileId] = useState<string | null>(null);
  const [videoCoverFileInfo, setVideoCoverFileInfo] = useState<{ filename: string; fileId: string, id?: string } | null>(null);
  const [isUploadingVideoCover, setIsUploadingVideoCover] = useState(false);

  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>([]);
  const [selectedSkillsData, setSelectedSkillsData] = useState<Map<string, string>>(new Map());
  const [skillSearchQuery, setSkillSearchQuery] = useState('');
  const [skillSuggestions, setSkillSuggestions] = useState<PredefinedSkill[]>([]);
  const [skillPage, setSkillPage] = useState(1);
  const [skillLoading, setSkillLoading] = useState(false);
  const [skillHasMore, setSkillHasMore] = useState(true);
  const [showSkillSuggestions, setShowSkillSuggestions] = useState(false);
  const skillSearchInputRef = useRef<HTMLInputElement>(null);
  const skillDropdownRef = useRef<HTMLDivElement>(null);
  const skillObserverTarget = useRef<HTMLDivElement>(null);

  const [formErrors, setFormErrors] = useState<{
    title?: string;
    description?: string;
    externalUrl?: string;
    skills?: string;
    coverImage?: string;
    audioFile?: string;
    pdfFile?: string;
  }>({});

  const validateForm = useCallback(() => {
    const nextErrors: {
      title?: string;
      description?: string;
      externalUrl?: string;
      skills?: string;
      coverImage?: string;
      audioFile?: string;
      pdfFile?: string;
    } = {};

    if (!title.trim()) {
      nextErrors.title = 'Title is required';
    }

    if (
      (itemType === PortfolioItemType.EXTERNAL_LINK ||
        itemType === PortfolioItemType.VIDEO_EMBED) &&
      !externalUrl.trim()
    ) {
      nextErrors.externalUrl =
        itemType === PortfolioItemType.VIDEO_EMBED
          ? 'Video embed URL is required'
          : 'External URL is required for external link items';
    }

    if (itemType === PortfolioItemType.IMAGE) {
      const allGalleryFileIds = [...uploadedFileIds, ...existingFileIds];
      const hasCoverImage = !!coverImageFileId || !!coverImageFileInfo?.fileId || allGalleryFileIds.length > 0;
      if (!hasCoverImage) {
        nextErrors.coverImage = 'Please upload a cover image';
      }
    } else if (itemType === PortfolioItemType.AUDIO) {
      if (!uploadedFileId && !existingFileInfo) {
        nextErrors.audioFile = 'Please upload an audio file';
      }
      if (!audioCoverFileId && !audioCoverFileInfo?.fileId) {
        nextErrors.coverImage = 'Cover image is required for audio and PDF items. Please upload a cover image.';
      }
    } else if (itemType === PortfolioItemType.PDF) {
      if (!uploadedFileId && !existingFileInfo) {
        nextErrors.pdfFile = 'Please upload a PDF file';
      }
      if (!audioCoverFileId && !audioCoverFileInfo?.fileId) {
        nextErrors.coverImage = 'Cover image is required for audio and PDF items. Please upload a cover image.';
      }
    }

    if (selectedSkillIds.length === 0) {
      nextErrors.skills = 'At least one skill is required';
    }

    return nextErrors;
  }, [
    title,
    description,
    itemType,
    externalUrl,
    uploadedFileIds,
    existingFileIds,
    coverImageFileId,
    coverImageFileInfo?.fileId,
    uploadedFileId,
    existingFileInfo,
    selectedSkillIds.length,
  ]);

  useEffect(() => {
    if (!showAddModal) return;
    if (
      !titleTouched &&
      !descriptionTouched &&
      !externalUrlTouched &&
      !skillsTouched &&
      !coverImageTouched &&
      !audioFileTouched
    ) {
      return;
    }
    setFormErrors(validateForm());
  }, [
    showAddModal,
    titleTouched,
    descriptionTouched,
    externalUrlTouched,
    skillsTouched,
    coverImageTouched,
    audioFileTouched,
    validateForm,
  ]);

  const fetchSkills = useCallback(async (search: string = '') => {
    setSkillLoading(true);
    try {
      const response = await getPredefinedSkills(search || undefined);
      const skills = response?.data || [];
      setSkillSuggestions(skills);
      setSkillHasMore(false);
    } catch (error) {
      console.error('Error fetching skills:', error);
      setSkillSuggestions([]);
    } finally {
      setSkillLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchSkills(skillSearchQuery);
    }, 400);
    return () => clearTimeout(timeoutId);
  }, [skillSearchQuery, fetchSkills]);

  const filteredSkills = useMemo(() => {
    if (!skillSearchQuery.trim()) {
      return skillSuggestions;
    } else {
      return skillSuggestions.filter(skill =>
        skill.skill_name.toLowerCase().includes(skillSearchQuery.toLowerCase())
      );
    }
  }, [skillSuggestions, skillSearchQuery]);

  const addSkill = (skill: PredefinedSkill) => {
    if (skill && skill.id && !selectedSkillIds.includes(skill.id)) {
      setSelectedSkillIds(prev => [...prev, skill.id]);
      setSelectedSkillsData(prev => new Map(prev).set(skill.id, skill.skill_name));
      setSkillSearchQuery('');
      skillSearchInputRef.current?.focus();
      if (skillsTouched) {
        setFormErrors(validateForm());
      }
    }
  };

  const removeSkill = (skillId: string) => {
    setSelectedSkillIds(prev => prev.filter(id => id !== skillId));
    setSelectedSkillsData(prev => {
      const newMap = new Map(prev);
      newMap.delete(skillId);
      return newMap;
    });
    if (skillsTouched) {
      setFormErrors(validateForm());
    }
  };

  const handleSkillSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && skillSearchQuery.trim()) {
      e.preventDefault();
      const exactMatch = filteredSkills.find(skill =>
        skill.skill_name.toLowerCase() === skillSearchQuery.toLowerCase()
      );
      if (exactMatch) {
        addSkill(exactMatch);
      }
    } else if (e.key === 'Backspace' && !skillSearchQuery && selectedSkillIds.length > 0) {
      const lastSkillId = selectedSkillIds[selectedSkillIds.length - 1];
      removeSkill(lastSkillId);
    }
  };

  useClickOutside(skillDropdownRef, () => {
    setShowSkillSuggestions(false);
  });

  const isCreativeUser = userType === 'CREATIVE_ARTIST' || userType === 'CREATIVE_HUB';

  const {
    data: portfolioPages,
    isLoading,
    error: queryError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['portfolioItems', profileId],
    queryFn: async ({ pageParam = 1 }) => {
      const response = await getProfilePortfolioItems(profileId, {
        page: pageParam,
        limit: pageSize,
        is_published: true,
      });
      const itemsData = response.data || [];
      const hasMore =
        typeof response.hasNextPage === 'boolean'
          ? response.hasNextPage
          : response.page && response.limit && typeof response.total === 'number'
            ? response.page * response.limit < response.total
            : itemsData.length === pageSize;

      return {
        items: itemsData,
        nextPage: hasMore ? pageParam + 1 : undefined,
      };
    },
    getNextPageParam: (lastPage) => lastPage.nextPage,
    enabled: isCreativeUser && !!profileId,
    staleTime: 1000 * 60 * 2,
    initialPageParam: 1,
  });

  const items = useMemo(
    () => {
      const allItems = portfolioPages?.pages.flatMap((page) => page?.items || []) || [];
      if (!isPublicProfile) return allItems;
      return allItems.filter((item: any) => (item?.visibility || 'PUBLIC') !== 'PRIVATE');
    },
    [portfolioPages, isPublicProfile]
  );

  useEffect(() => {
    if (!hasNextPage || !loadMoreRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  useEffect(() => {
    if (queryError) {
      const errorMessage = (queryError as any)?.response?.data?.message || 'Failed to load portfolio items';
      setError(errorMessage);
    } else {
      setError(null);
    }
  }, [queryError]);

  useEffect(() => {
    return () => {
      if (deleteTimerRef.current) {
        clearInterval(deleteTimerRef.current);
      }
    };
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, options?: {
    isAudioCover?: boolean;
    isMultiple?: boolean;
    maxFiles?: number;
  }) => {
    if (!e.target.files || !e.target.files[0]) return;

    const files = Array.from(e.target.files);
    const { isAudioCover = false, isMultiple = false, maxFiles = 6 } = options || {};

    const setUploadState = (value: boolean) => {
      if (isAudioCover) {
        setIsUploadingAudioCover(value);
        return;
      }
      if (!isMultiple && itemType === PortfolioItemType.AUDIO) {
        setIsUploadingAudioFile(value);
        return;
      }
      setIsUploading(value);
    };

    setUploadState(true);
    setError(null);

    try {
      if (isAudioCover) {
        const file = files[0];
        if (audioCoverFileId) {
          try {
            await deleteFile(audioCoverFileId);
          } catch (deleteError) {
            console.warn('Failed to delete existing audio cover image:', deleteError);
          }
        }
        const fileUploadResponse = await uploadFile(file, FileType.PORTFOLIO_IMAGE, 'Audio cover image');
        const fileId = fileUploadResponse.id || fileUploadResponse.data?.id;
        const serverFilename = fileUploadResponse.filename || fileUploadResponse.data?.file_name;
        if (!fileId || !serverFilename) {
          throw new Error('Failed to get file ID or filename from upload');
        }
        setAudioCoverFileId(fileId);
        setAudioCoverFileInfo({ filename: serverFilename, fileId });
        if (e.target) e.target.value = '';
        return;
      }

      if (isMultiple && itemType === PortfolioItemType.IMAGE) {
        const currentCount = uploadedFileIds.length + existingFileIds.length;
        const remainingSlots = maxFiles - currentCount;
        if (remainingSlots <= 0) {
          setError(`Maximum ${maxFiles} images allowed`);
          return;
        }
        const filesToUpload = files.slice(0, remainingSlots);
        const uploadPromises = filesToUpload.map(file =>
          uploadFile(file, FileType.PORTFOLIO_IMAGE, 'Portfolio image')
        );
        const uploadResponses = await Promise.all(uploadPromises);
        const newFileIds = uploadResponses.map(res => res.id || res.data?.id).filter(Boolean) as string[];
        if (newFileIds.length > 0) {
          const newFileInfos = uploadResponses.map((res, idx) => ({
            filename: res.filename || res.data?.file_name || filesToUpload[idx].name,
            fileId: newFileIds[idx]
          }));
          if (!coverImageFileId) {
            const [coverId, ...restIds] = newFileIds;
            const [coverInfo, ...restInfos] = newFileInfos;
            if (coverId && coverInfo) {
              setCoverImageFileId(coverId);
              setCoverImageFileInfo(coverInfo);
            }
            if (restIds.length > 0) {
              setUploadedFileIds(prev => [...prev, ...restIds]);
              setUploadedFileInfos(prev => [...prev, ...restInfos]);
            }
          } else {
            setUploadedFileIds(prev => [...prev, ...newFileIds]);
            setUploadedFileInfos(prev => [...prev, ...newFileInfos]);
          }
        }
        if (e.target) e.target.value = '';
        return;
      }

      const file = files[0];
      let fileType = FileType.PORTFOLIO_IMAGE;
      if (file.type.startsWith('audio/')) {
        fileType = FileType.PORTFOLIO_AUDIO;
      } else if (itemType === PortfolioItemType.PDF && file.type === 'application/pdf') {
        fileType = FileType.OTHER || 'portfolio_pdf';
      }

      const fileUploadResponse = await uploadFile(file, fileType, 'Portfolio item');
      const fileId = fileUploadResponse.id || fileUploadResponse.data?.id;
      const serverFilename = fileUploadResponse.filename || fileUploadResponse.data?.file_name || file.name;

      if (!fileId) {
        throw new Error('Failed to get file ID from upload');
      }

      if (itemType === PortfolioItemType.IMAGE) {
        setUploadedFileIds(prev => [...prev, fileId]);
        setUploadedFileInfos(prev => [...prev, { filename: serverFilename, fileId }]);
      } else if (itemType === PortfolioItemType.AUDIO || itemType === PortfolioItemType.PDF) {
        setUploadedFileId(fileId);
        setExistingFileInfo(null);
      } else if (itemType === PortfolioItemType.EXTERNAL_LINK) {
        setExternalLinkImageFileId(fileId);
        setExternalLinkImageInfo({ filename: serverFilename, fileId });
      } else {
        setUploadedFileId(fileId);
        setExistingFileInfo(null);
      }
    } catch (error: any) {
      console.error('Error uploading file:', error);
      setError(error.response?.data?.message || 'Failed to upload file');
    } finally {
      setUploadState(false);
    }
  };

  const removeUploadedFile = async (fileId: string, index: number) => {
    try {
      await deleteFile(fileId);
      setUploadedFileIds(prev => prev.filter((id, idx) => idx !== index));
      setUploadedFileInfos(prev => prev.filter((info, idx) => idx !== index));
    } catch (error) {
      console.error('Error removing file:', error);
      setError('Failed to remove file');
    }
  };

  const removeExistingFile = async (fileId: string, index: number) => {
    try {
      await deleteFile(fileId);
      setExistingFileIds(prev => prev.filter((id, idx) => idx !== index));
      setExistingFileInfos(prev => prev.filter((info, idx) => idx !== index));
    } catch (error) {
      console.error('Error removing file:', error);
      setError('Failed to remove file');
    }
  };

  const resetForm = () => {
    setTitle('');
    setTitleTouched(false);
    setDescription('');
    setDescriptionTouched(false);
    setExternalUrl('');
    setExternalUrlTouched(false);
    setUploadedFileId(null);
    setExistingFileInfo(null);
    setExternalLinkImageFileId(null);
    setExternalLinkImageInfo(null);
    setCoverImageFileId(null);
    setCoverImageFileInfo(null);
    setIsUploadingCover(false);
    setSelectedSkillIds([]);
    setSelectedSkillsData(new Map());
    setSkillSearchQuery('');
    setShowSkillSuggestions(false);
    setSkillsTouched(false);
    setCoverImageTouched(false);
    setAudioFileTouched(false);
    setFormErrors({});
    setItemVisibility('PUBLIC');
    setShowAddModal(false);
    setEditingItem(null);
  };

  const createMutation = useMutation({
    mutationFn: async (data: CreatePortfolioItemDto) => {
      const response = await createPortfolioItem(profileId, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portfolioItems', profileId] });
      queryClient.invalidateQueries({ queryKey: ['profilePortfolioItems', profileId] });
      queryClient.invalidateQueries({ queryKey: ['creativeHubPortfolioItems', profileId] });
      queryClient.invalidateQueries({ queryKey: ['myPortfolioItemsStats', profileId] });
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
      queryClient.invalidateQueries({ queryKey: ['publicProfile'] });
      resetForm();
    },
    onError: (error: any) => {
      console.error('Error creating portfolio item:', error);
      setError(error.response?.data?.message || 'Failed to save portfolio item');
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ itemId, data }: { itemId: string; data: UpdatePortfolioItemDto }) => {
      const response = await updatePortfolioItem(profileId, itemId, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portfolioItems', profileId] });
      queryClient.invalidateQueries({ queryKey: ['profilePortfolioItems', profileId] });
      queryClient.invalidateQueries({ queryKey: ['creativeHubPortfolioItems', profileId] });
      queryClient.invalidateQueries({ queryKey: ['myPortfolioItemsStats', profileId] });
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
      queryClient.invalidateQueries({ queryKey: ['publicProfile'] });
      resetForm();
    },
    onError: (error: any) => {
      console.error('Error updating portfolio item:', error);
      setError(error.response?.data?.message || 'Failed to update portfolio item');
    },
  });

  const handleSubmit = async () => {
    setTitleTouched(true);
    setDescriptionTouched(true);
    if (itemType === PortfolioItemType.EXTERNAL_LINK || itemType === PortfolioItemType.VIDEO_EMBED) {
      setExternalUrlTouched(true);
    }

    if (editingItem) {
      const updateData: UpdatePortfolioItemDto = {
        title,
        description: description.trim(),
        item_type: itemType,
        visibility: itemVisibility,
      };
      if (itemType === PortfolioItemType.IMAGE) {
        const galleryFileIds = [...uploadedFileIds, ...existingFileIds];
        if (galleryFileIds.length > 0) updateData.file_ids = galleryFileIds;
        if (coverImageFileId) updateData.audio_cover_id = coverImageFileId;
        else if (coverImageFileInfo?.fileId) updateData.audio_cover_id = coverImageFileInfo.fileId;
      } else if (itemType === PortfolioItemType.AUDIO || itemType === PortfolioItemType.PDF) {
        const fileIdToUse = uploadedFileId || existingFileInfo?.fileId;
        if (fileIdToUse) updateData.file_ids = [fileIdToUse];
        if (audioCoverFileId) updateData.audio_cover_id = audioCoverFileId;
        else if (audioCoverFileInfo?.fileId) updateData.audio_cover_id = audioCoverFileInfo.fileId;
        else updateData.audio_cover_id = undefined;
      } else if (itemType === PortfolioItemType.EXTERNAL_LINK) {
        updateData.external_url = externalUrl;
        if (externalLinkImageFileId) updateData.audio_cover_id = externalLinkImageFileId;
        else if (externalLinkImageInfo?.fileId) updateData.audio_cover_id = externalLinkImageInfo.fileId;
      } else if (itemType === PortfolioItemType.VIDEO_EMBED) {
        updateData.external_url = externalUrl;
        if (videoCoverFileId) updateData.audio_cover_id = videoCoverFileId;
        else if (videoCoverFileInfo?.fileId) updateData.audio_cover_id = videoCoverFileInfo.fileId;
      }
      if (selectedSkillIds.length > 0) updateData.skill_ids = selectedSkillIds;
      updateMutation.mutate({ itemId: editingItem.id, data: updateData });
    }

    setSkillsTouched(true);
    const nextErrors = validateForm();
    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsUploading(true);
    setError(null);

    if (!editingItem) {
      const createData: CreatePortfolioItemDto = {
        title,
        description: description.trim(),
        item_type: itemType,
        visibility: itemVisibility,
      };

      if (itemType === PortfolioItemType.IMAGE) {
        const galleryFileIds = [...uploadedFileIds, ...existingFileIds];
        if (galleryFileIds.length > 0) createData.file_ids = galleryFileIds;
        if (coverImageFileId) createData.audio_cover_id = coverImageFileId;
        else if (coverImageFileInfo?.fileId) createData.audio_cover_id = coverImageFileInfo.fileId;
      } else if (itemType === PortfolioItemType.AUDIO || itemType === PortfolioItemType.PDF) {
        const fileIdToUse = uploadedFileId || existingFileInfo?.fileId;
        if (fileIdToUse) createData.file_ids = [fileIdToUse];
        if (audioCoverFileId) createData.audio_cover_id = audioCoverFileId;
        else if (audioCoverFileInfo?.fileId) createData.audio_cover_id = audioCoverFileInfo.fileId;
      } else if (itemType === PortfolioItemType.EXTERNAL_LINK) {
        createData.external_url = externalUrl;
        if (externalLinkCoverFileId) createData.audio_cover_id = externalLinkCoverFileId;
        else if (externalLinkCoverFileInfo?.fileId) createData.audio_cover_id = externalLinkCoverFileInfo.fileId;
      } else if (itemType === PortfolioItemType.VIDEO_EMBED) {
        createData.external_url = externalUrl;
        if (videoCoverFileId) createData.audio_cover_id = videoCoverFileId;
        else if (videoCoverFileInfo?.fileId) createData.audio_cover_id = videoCoverFileInfo.fileId;
      }

      if (selectedSkillIds.length > 0) createData.skill_ids = selectedSkillIds;
      createMutation.mutate(createData);
    }

    setIsUploading(false);
  };

  const handleDeleteClick = (item: PortfolioItem) => {
    setShowDeleteConfirm({ item, countdown: 5 });
    deleteTimerRef.current = setInterval(() => {
      setShowDeleteConfirm((prev) => {
        if (!prev) return null;
        if (prev.countdown <= 1) {
          if (deleteTimerRef.current) {
            clearInterval(deleteTimerRef.current);
            deleteTimerRef.current = null;
          }
          handleDelete(prev.item.id, prev.item.file_id, prev.item.media_file?.file_id);
          return null;
        }
        return { ...prev, countdown: prev.countdown - 1 };
      });
    }, 1000);
  };

  const handleDeleteCancel = () => {
    if (deleteTimerRef.current) {
      clearInterval(deleteTimerRef.current);
      deleteTimerRef.current = null;
    }
    setShowDeleteConfirm(null);
  };

  const deleteMutation = useMutation({
    mutationFn: async ({ itemId, fileId, mediaFileId }: { itemId: string; fileId?: string; mediaFileId?: string }) => {
      await deletePortfolioItem(profileId, itemId);
      const fileIdToDelete = fileId || mediaFileId;
      if (fileIdToDelete) {
        try {
          await deleteFile(fileIdToDelete);
        } catch (fileError) {
          console.warn('Failed to delete file:', fileError);
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portfolioItems', profileId] });
      queryClient.invalidateQueries({ queryKey: ['profilePortfolioItems', profileId] });
      queryClient.invalidateQueries({ queryKey: ['creativeHubPortfolioItems', profileId] });
      queryClient.invalidateQueries({ queryKey: ['myPortfolioItemsStats', profileId] });
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
      setShowDeleteConfirm(null);
      if (deleteTimerRef.current) {
        clearInterval(deleteTimerRef.current);
        deleteTimerRef.current = null;
      }
    },
    onError: (error: any) => {
      console.error('Error deleting portfolio item:', error);
      setError(error.response?.data?.message || 'Failed to delete portfolio item');
      setShowDeleteConfirm(null);
      if (deleteTimerRef.current) {
        clearInterval(deleteTimerRef.current);
        deleteTimerRef.current = null;
      }
    },
  });

  const handleDelete = async (itemId: string, fileId?: string, mediaFileId?: string) => {
    deleteMutation.mutate({ itemId, fileId, mediaFileId });
  };

  const toggleVisibilityMutation = useMutation({
    mutationFn: async ({ itemId, visibility }: { itemId: string; visibility: 'PUBLIC' | 'PRIVATE' }) => {
      const response = await updatePortfolioItem(profileId, itemId, { visibility });
      return response.data;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['portfolioItems', profileId] }),
        queryClient.invalidateQueries({ queryKey: ['profilePortfolioItems', profileId] }),
        queryClient.invalidateQueries({ queryKey: ['publicProfilePortfolioItems', profileId] }),
        queryClient.invalidateQueries({ queryKey: ['creativeHubPortfolioItems', profileId] }),
        queryClient.invalidateQueries({ queryKey: ['myPortfolioItemsStats', profileId] }),
        queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] }),
        queryClient.invalidateQueries({ queryKey: ['publicProfile'] }),
      ]);
    },
    onError: (error: any) => {
      setError(error?.response?.data?.message || 'Failed to update visibility');
    },
  });

  const handleToggleItemVisibility = (item: PortfolioItem) => {
    const currentVisibility = ((item as any).visibility === 'PRIVATE' ? 'PRIVATE' : 'PUBLIC');
    const nextVisibility: 'PUBLIC' | 'PRIVATE' = currentVisibility === 'PUBLIC' ? 'PRIVATE' : 'PUBLIC';
    toggleVisibilityMutation.mutate({ itemId: item.id, visibility: nextVisibility });
  };

  useImperativeHandle(ref, () => ({
    openAddModal: () => {
      setShowAddModal(true);
      setEditingItem(null);
      setTitle('');
      setTitleTouched(false);
      setDescription('');
      setDescriptionTouched(false);
      setExternalUrl('');
      setExternalUrlTouched(false);
      setUploadedFileId(null);
      setExistingFileInfo(null);
      setExternalLinkImageFileId(null);
      setExternalLinkImageInfo(null);
      setCoverImageFileId(null);
      setCoverImageFileInfo(null);
      setIsUploadingCover(false);
      setSelectedSkillIds([]);
      setSelectedSkillsData(new Map());
      setSkillSearchQuery('');
      setShowSkillSuggestions(false);
      setSkillsTouched(false);
      setCoverImageTouched(false);
      setAudioFileTouched(false);
      setFormErrors({});
      setItemType(PortfolioItemType.IMAGE);
      setItemVisibility('PUBLIC');
    },
    editItem: (item: PortfolioItem) => {
      handleEdit(item);
    },
    deleteItem: (item: PortfolioItem) => {
      handleDeleteClick(item);
    },
  }));

  const handleEdit = (item: PortfolioItem) => {
    if (item.item_type === PortfolioItemType.EXTERNAL_LINK && item.external_link && item.external_link.audio_cover_id) {
      setExternalLinkImageFileId(item.external_link.audio_cover_id);
      let filename = '';
      if (item.external_link.audio_cover_url) {
        filename = item.external_link.audio_cover_url.split('/').pop() || 'Cover image';
      }
      setExternalLinkImageInfo({ filename, fileId: item.external_link.audio_cover_id });
      getFileInfo(item.external_link.audio_cover_id).then(coverFileInfo => {
        const coverFilename = coverFileInfo?.filename || (coverFileInfo as any)?.data?.filename || filename || 'Cover image';
        setExternalLinkImageInfo({ filename: coverFilename, fileId: item.external_link?.audio_cover_id });
      }).catch(() => {});
    }

    setEditingItem(item);
    setTitle(item.title);
    setTitleTouched(false);
    setDescription(item.description || '');
    setDescriptionTouched(false);
    const normalizedItemType = Object.values(PortfolioItemType).includes(item.item_type as PortfolioItemType)
      ? (item.item_type as PortfolioItemType)
      : PortfolioItemType.IMAGE;
    setItemType(normalizedItemType);
    setItemVisibility(((item as any).visibility === 'PRIVATE' ? 'PRIVATE' : 'PUBLIC'));
    const url = item.external_url ||
      ((item as any).external_link?.url) ||
      (typeof (item as any).external_link === 'string' ? (item as any).external_link : '') ||
      '';
    setExternalUrl(url);
    setExternalUrlTouched(false);
    setUploadedFileId(null);
    setUploadedFileIds([]);
    setUploadedFileInfos([]);
    setExistingFileIds([]);
    setExistingFileInfos([]);
    setCoverImageFileId(null);
    setCoverImageFileInfo(null);
    setIsUploadingCover(false);
    setAudioCoverFileId(null);
    setAudioCoverFileInfo(null);
    setExternalLinkImageFileId(null);
    setExternalLinkImageInfo(null);
    setVideoCoverFileId(null);
    setVideoCoverFileInfo(null);

    if (item.item_type === PortfolioItemType.VIDEO_EMBED && item.external_link && item.external_link.audio_cover_id) {
      const videoCoverId = item.external_link.audio_cover_id;
      setVideoCoverFileId(videoCoverId);
      let filename = '';
      if (item.external_link.audio_cover_url) {
        filename = item.external_link.audio_cover_url.split('/').pop() || 'Cover image';
      }
      setVideoCoverFileInfo({ filename, fileId: videoCoverId });
      getFileInfo(videoCoverId).then(coverFileInfo => {
        const coverFilename = coverFileInfo?.filename || (coverFileInfo as any)?.data?.filename || filename || 'Cover image';
        setVideoCoverFileInfo({ filename: coverFilename, fileId: videoCoverId });
      }).catch(() => {});
    }

    const skills: PredefinedSkill[] = (item as any).skills || [];
    const skillIds: string[] = (item as any).skill_ids || skills.map((s: PredefinedSkill) => s.id);
    if (skillIds.length > 0 && skills.length > 0) {
      setSelectedSkillIds(skillIds);
      const skillsMap = new Map<string, string>(skills.map((s: PredefinedSkill) => [s.id, s.skill_name]));
      setSelectedSkillsData(skillsMap);
    } else if (skillIds.length > 0) {
      setSelectedSkillIds(skillIds);
    } else {
      setSelectedSkillIds([]);
      setSelectedSkillsData(new Map());
    }
    setSkillSearchQuery('');
    setShowSkillSuggestions(false);
    setSkillsTouched(false);
    setCoverImageTouched(false);
    setAudioFileTouched(false);
    setFormErrors({});

    if (item.media_files && item.media_files.length > 0) {
      const fileIds = item.media_files.map(mf => mf.file_id).filter(Boolean) as string[];
      setExistingFileIds(fileIds);
      const fileInfoArray = fileIds.map((fid, idx) => ({
        filename: item.media_files?.[idx]?.file_name || `Image ${idx + 1}`,
        fileId: fid
      }));
      setExistingFileInfos(fileInfoArray);
      if (item.item_type === PortfolioItemType.AUDIO && fileIds.length > 0) {
        setExistingFileInfo({ filename: item.media_files[0]?.file_name || 'Audio file', fileId: fileIds[0] });
      }
    }

    const itemAudioCoverId = item.media_files?.[0]?.audio_cover_id || null;
    if (itemAudioCoverId) {
      if (item.item_type === PortfolioItemType.IMAGE) {
        setCoverImageFileId(itemAudioCoverId);
        setCoverImageFileInfo({ filename: 'Cover image', fileId: itemAudioCoverId });
      } else if (item.item_type === PortfolioItemType.AUDIO) {
        setAudioCoverFileId(itemAudioCoverId);
        setAudioCoverFileInfo({ filename: 'Cover image', fileId: itemAudioCoverId });
      }
      getFileInfo(itemAudioCoverId).then(coverFileInfo => {
        const coverFilename = coverFileInfo?.filename || (coverFileInfo as any)?.data?.filename || 'Cover image';
        if (item.item_type === PortfolioItemType.IMAGE) {
          setCoverImageFileInfo({ filename: coverFilename, fileId: itemAudioCoverId });
        } else if (item.item_type === PortfolioItemType.AUDIO) {
          setAudioCoverFileInfo({ filename: coverFilename, fileId: itemAudioCoverId });
        }
      }).catch(() => {});
    }

    setShowAddModal(true);
  };

  const handleCardView = (item: PortfolioItem) => {
    setViewingItem(item);
  };

  if (!isCreativeUser) {
    return null;
  }

  return (
    <div className="w-full">
      {error && (
        <div className="mb-3 sm:mb-4 bg-red-50 border border-red-200 text-red-700 px-3 sm:px-4 py-2 sm:py-3 rounded-xl text-sm sm:text-base">
          {error}
        </div>
      )}

      {isLoading ? (
        <Loading message="Loading portfolio..." size="sm" />
      ) : items.length === 0 ? (
        <div className="text-center py-8 sm:py-12 bg-white">
          <p className="text-sm sm:text-base text-gray-500 px-4">{t('noItems') || 'No portfolio items yet. Add your first item!'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-6 auto-rows-[200px] sm:auto-rows-[240px] md:auto-rows-[280px] overflow-visible">
          {items.map((item, index) => {
            const gridClass = getGridClass(index);
            const showActions = !isPublicProfile;
            return (
              <div key={item.id} className={`${gridClass} overflow-visible`}>
                <PortfolioItemCard
                  item={item}
                  index={index}
                  isPublicProfile={isPublicProfile}
                  onEdit={showActions ? handleEdit : undefined}
                  onDelete={showActions ? handleDeleteClick : undefined}
                  onToggleVisibility={showActions ? handleToggleItemVisibility : undefined}
                  onView={handleCardView}
                />
              </div>
            );
          })}
        </div>
      )}

      {items.length > 0 && (
        <div className="mt-4 flex justify-center">
          {isFetchingNextPage && <Loading message="Loading more..." size="sm" />}
        </div>
      )}

      <div ref={loadMoreRef} className="h-6" />

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && typeof window !== 'undefined' ? createPortal(
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] p-4 sm:p-6 pt-20 sm:pt-20 backdrop-blur-sm">
          <div className="bg-white rounded-xl sm:rounded-2xl p-4 sm:p-6 max-w-md w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 sm:h-16 sm:w-16 rounded-full bg-red-100 mb-3 sm:mb-4">
                <svg className="h-6 w-6 sm:h-8 sm:w-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <p className="text-lg sm:text-xl font-bold text-gray-900 mb-2">Delete Portfolio Item</p>
              <p className="text-sm sm:text-base text-gray-600 mb-4 sm:mb-6 px-2">
                Are you sure you want to delete &quot;{showDeleteConfirm.item.title}&quot;? This action cannot be undone.
              </p>
              <div className="mb-4 sm:mb-6">
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <span className="text-xs sm:text-sm text-gray-500">Deleting in:</span>
                  <div className="flex items-center gap-1">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-red-100 flex items-center justify-center">
                      <span className="text-xl sm:text-2xl font-bold text-red-600">{showDeleteConfirm.countdown}</span>
                    </div>
                    <span className="text-xs sm:text-sm text-gray-500">seconds</span>
                  </div>
                </div>
                <div className="mt-2 sm:mt-3 w-full bg-gray-200 rounded-full h-1.5 sm:h-2">
                  <div
                    className="bg-red-600 h-1.5 sm:h-2 rounded-full transition-all duration-1000"
                    style={{ width: `${((5 - showDeleteConfirm.countdown) / 5) * 100}%` }}
                  />
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                <button
                  onClick={handleDeleteCancel}
                  className="flex-1 px-4 py-2.5 sm:py-3 border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors font-semibold text-sm sm:text-base text-gray-700"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (deleteTimerRef.current) {
                      clearInterval(deleteTimerRef.current);
                      deleteTimerRef.current = null;
                    }
                    handleDelete(showDeleteConfirm.item.id, showDeleteConfirm.item.file_id, showDeleteConfirm.item.media_file?.file_id);
                  }}
                  disabled={deleteMutation.isPending}
                  className="flex-1 px-4 py-2.5 sm:py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors font-semibold text-sm sm:text-base disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {deleteMutation.isPending ? (
                    <span className="inline-flex items-center justify-center gap-2">
                      <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      Deleting...
                    </span>
                  ) : 'Delete Now'}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      ) : null}

      {/* Add/Edit Modal */}
      {showAddModal && typeof window !== 'undefined' ? createPortal(
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-3 sm:p-4 pt-16 sm:pt-20"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              resetForm();
            }
          }}
        >
          <div className="bg-white rounded-xl sm:rounded-2xl p-4 sm:p-6 max-w-2xl w-full max-h-[90vh] sm:max-h-[95vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <p className="text-lg sm:text-xl font-bold text-black">
                {editingItem ? t('editItem') || 'Edit Item' : t('addItem') || 'Add Portfolio Item'}
              </p>
              <button onClick={resetForm} className="text-gray-500 hover:text-gray-700 p-1">
                <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {error && showAddModal && error.includes('File type application/pdf is not allowed') && (
              <div className="mb-3 sm:mb-4 bg-red-50 border border-red-200 text-red-700 px-3 sm:px-4 py-2 sm:py-3 rounded-xl text-sm sm:text-base">
                PDF upload failed: Only image files (jpeg, jpg, png, webp) are allowed for this field.
              </div>
            )}

            <div className="space-y-3 sm:space-y-4">
              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                  {t('title') || 'Title'} *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (titleTouched) setFormErrors(validateForm());
                  }}
                  onBlur={() => setTitleTouched(true)}
                  className="w-full px-3 sm:px-4 py-2 sm:py-3 text-sm sm:text-base border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#fff0f4] focus:border-transparent"
                  placeholder={t('titlePlaceholder') || 'Enter title'}
                />
                {titleTouched && formErrors.title && (
                  <p className="mt-1 text-xs sm:text-sm text-red-600">{formErrors.title}</p>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                  {t('description') || 'Description'}
                </label>
                <textarea
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (error && !description.trim() && e.target.value.trim()) setError(null);
                    if (descriptionTouched) setFormErrors(validateForm());
                  }}
                  onBlur={() => setDescriptionTouched(true)}
                  rows={3}
                  className="w-full overflow-hidden px-3 sm:px-4 py-2 sm:py-3 text-sm sm:text-base border rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent border-gray-300"
                  placeholder={t('descriptionPlaceholder') || 'Enter description (optional)'}
                />
              </div>

              {/* Item Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                  {t('itemType') || 'Item Type'} *
                </label>
                <select
                  value={itemType}
                  onChange={(e) => {
                    setItemType(e.target.value as PortfolioItemType);
                    setUploadedFileId(null);
                    setExistingFileInfo(null);
                    setExternalUrl('');
                    setExternalLinkImageFileId(null);
                    setExternalLinkImageInfo(null);
                    setExternalUrlTouched(false);
                    setCoverImageTouched(false);
                    setAudioFileTouched(false);
                    setFormErrors(validateForm());
                  }}
                  className="w-full px-3 sm:px-4 py-2 sm:py-3 text-sm sm:text-base border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#fff0f4] focus:border-transparent"
                >
                  <option value={PortfolioItemType.IMAGE}>{t('image') || 'Image'}</option>
                  <option value={PortfolioItemType.AUDIO}>{t('audio') || 'Audio'}</option>
                  <option value={PortfolioItemType.VIDEO_EMBED}>{t('videoEmbed') || 'Video Embed'}</option>
                  <option value={PortfolioItemType.EXTERNAL_LINK}>{t('externalLink') || 'External Link'}</option>
                  <option value={PortfolioItemType.PDF}>{t('pdf') || 'PDF'}</option>
                </select>
              </div>

              {/* Visibility */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                  Visibility
                </label>
                <select
                  value={itemVisibility}
                  onChange={(e) => setItemVisibility(e.target.value as 'PUBLIC' | 'PRIVATE')}
                  className="w-full px-3 sm:px-4 py-2 sm:py-3 text-sm sm:text-base border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#fff0f4] focus:border-transparent"
                >
                  <option value="PUBLIC">Public</option>
                  <option value="PRIVATE">Private</option>
                </select>
              </div>

              {/* Skills Multiselect */}
              <div className="relative" ref={skillDropdownRef}>
                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                  Skills <span className="text-red-500">*</span>
                </label>
                {selectedSkillIds.length > 0 && (
                  <div className="mb-2 flex flex-wrap gap-1.5 sm:gap-2">
                    {selectedSkillIds.map((skillId) => {
                      const skillName = selectedSkillsData.get(skillId) || skillId;
                      return (
                        <span key={skillId} className="px-2 sm:px-3 py-1 bg-primary text-white rounded-full text-xs sm:text-sm flex items-center gap-1 sm:gap-2">
                          <span className="truncate max-w-37.5 sm:max-w-none">{skillName}</span>
                          <button
                            onClick={() => removeSkill(skillId)}
                            className="hover:text-gray-200 shrink-0"
                            type="button"
                            aria-label={`Remove ${skillName}`}
                          >
                            <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
                <div className="relative">
                  <div className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 z-10">
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  <input
                    ref={skillSearchInputRef}
                    type="text"
                    placeholder="Search skills..."
                    value={skillSearchQuery}
                    onChange={(e) => setSkillSearchQuery(e.target.value)}
                    onKeyDown={handleSkillSearchKeyDown}
                    onFocus={() => {
                      setShowSkillSuggestions(true);
                      if (!skillSearchQuery.trim()) fetchSkills('');
                      setSkillsTouched(true);
                    }}
                    onBlur={() => {
                      setTimeout(() => setShowSkillSuggestions(false), 200);
                      setSkillsTouched(true);
                      setFormErrors(validateForm());
                    }}
                    className="w-full pl-10 sm:pl-12 pr-3 sm:pr-4 py-2 sm:py-3 text-sm sm:text-base border border-gray-200 rounded-full focus:outline-none focus:ring-2 focus:ring-[#F71749]"
                  />
                </div>
                {showSkillSuggestions && (
                  <div className="absolute z-50 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 sm:max-h-80 overflow-y-auto">
                    {skillLoading ? (
                      <div className="p-3 sm:p-4 text-center text-gray-500 text-sm">Loading...</div>
                    ) : filteredSkills.length > 0 ? (
                      <>
                        <div className="p-2 text-xs text-gray-500 border-b border-gray-100">
                          {filteredSkills.length} skills available {selectedSkillIds.length > 0 && `(${selectedSkillIds.length} selected)`}
                        </div>
                        {filteredSkills.map((skill) => {
                          const isSelected = selectedSkillIds.includes(skill.id);
                          return (
                            <button
                              key={skill.id}
                              onMouseDown={(e) => {
                                e.preventDefault();
                                if (!isSelected) addSkill(skill);
                              }}
                              type="button"
                              className={`w-full text-left px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base hover:bg-gray-100 transition-colors cursor-pointer ${isSelected ? 'bg-gray-50 text-gray-400' : 'text-black'}`}
                              disabled={isSelected}
                            >
                              <span className="block truncate">{skill.skill_name}</span>
                              {isSelected && <span className="ml-2 text-xs text-gray-400">(selected)</span>}
                            </button>
                          );
                        })}
                      </>
                    ) : (
                      <div className="p-3 sm:p-4 text-center text-gray-500 text-sm">No matching skills found.</div>
                    )}
                  </div>
                )}
                <p className="text-xs text-gray-500 mt-1 sm:mt-1.5">
                  Search and select skills that best describe this portfolio item
                </p>
                {skillsTouched && formErrors.skills && (
                  <p className="mt-1 text-xs sm:text-sm text-red-600">{formErrors.skills}</p>
                )}
              </div>

              {/* VIDEO EMBED */}
              {itemType === PortfolioItemType.VIDEO_EMBED && (
                <div className="space-y-3 sm:space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                      {t('videoEmbedUrl') || 'Video Embed URL'} *
                    </label>
                    <input
                      type="url"
                      value={externalUrl}
                      onChange={(e) => {
                        setExternalUrl(e.target.value);
                        if (externalUrlTouched) setFormErrors(validateForm());
                      }}
                      onBlur={() => {
                        setExternalUrlTouched(true);
                        setFormErrors(validateForm());
                      }}
                      className="w-full px-3 sm:px-4 py-2 sm:py-3 text-sm sm:text-base border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#fff0f4] focus:border-transparent"
                      placeholder="https://www.youtube.com/watch?v=... or https://vimeo.com/..."
                    />
                    <p className="text-xs text-gray-500 mt-1">Enter YouTube or Vimeo video URL</p>
                  </div>

                  {/* Embeddable preview - Show YouTube/Vimeo thumbnail */}
                  {externalUrl && isEmbeddable(externalUrl) && getEmbedUrl(externalUrl) && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">Video Preview</label>
                      <div className="relative w-full rounded-xl overflow-hidden border border-gray-300 bg-gray-100" style={{ paddingBottom: '56.25%' }}>
                        {getPreviewImageUrl(externalUrl) ? (
                          <>
                            <Image
                              src={getPreviewImageUrl(externalUrl)!}
                              alt="Video thumbnail"
                              fill
                              className="object-cover"
                              unoptimized
                              onError={(e) => {
                                // Fallback to medium quality if maxresdefault fails
                                const target = e.currentTarget as HTMLImageElement;
                                if (target.src.includes('maxresdefault')) {
                                  target.src = target.src.replace('maxresdefault', 'hqdefault');
                                }
                              }}
                            />
                          </>
                        ) : (
                          <iframe
                            src={getEmbedUrl(externalUrl)!}
                            className="absolute top-0 left-0 w-full h-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            title="Video embed preview"
                          />
                        )}
                      </div>
                      <p className="text-xs text-gray-400 mt-1.5">Video thumbnail from {new URL(externalUrl).hostname}</p>
                    </div>
                  )}

                  {/* ✅ NEW: Live OG preview for non-embeddable video URLs */}
                  {externalUrl && !isEmbeddable(externalUrl) && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">Link Preview</label>
                      <div className="relative h-44 rounded-xl overflow-hidden border border-gray-200">
                        <LinkPreviewCard url={externalUrl} title={title} />
                      </div>
                      <p className="text-xs text-gray-400 mt-1.5">Preview fetched automatically from the page</p>
                    </div>
                  )}

                  {externalUrlTouched && formErrors.externalUrl && (
                    <p className="mt-1 text-xs sm:text-sm text-red-600">{formErrors.externalUrl}</p>
                  )}

                  {/* Video Cover Image */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                      Cover Image (Optional)
                    </label>
                    <p className="text-xs text-gray-500 mb-2">
                      {t('audioCoverHelper') || 'Upload an image to display as cover art for this audio file'}
                    </p>
                    {videoCoverFileInfo && (
                      <div className="mb-3 sm:mb-4 p-3 sm:p-4 bg-green-50 rounded-xl border border-green-200 flex items-center gap-3">
                        <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-green-300 flex-shrink-0">
                          <Image
                            key={`cover-image-${videoCoverFileInfo.fileId}`}
                            src={getStreamUrl(videoCoverFileInfo.fileId, videoCoverFileInfo.filename) || ''}
                            alt="Video Cover"
                            fill
                            className="object-cover"
                            unoptimized
                          />
                          <button
                            type="button"
                            className="absolute top-1 right-1 bg-white/80 hover:bg-red-500 hover:text-white text-gray-700 rounded-full p-1 shadow transition-colors z-10"
                            title="Delete cover image"
                            onClick={async () => {
                              if (videoCoverFileId) {
                                try { await deleteFile(videoCoverFileId); } catch (err) {}
                              }
                              setVideoCoverFileId(null);
                              setVideoCoverFileInfo(null);
                            }}
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs sm:text-sm font-medium text-green-900">Cover image preview</p>
                          <p className="text-[10px] sm:text-xs text-green-700 truncate">{videoCoverFileInfo.filename}</p>
                        </div>
                      </div>
                    )}
                    <div className="border-2 border-dashed border-gray-300 rounded-xl p-4 sm:p-6 text-center">
                      <input
                        type="file"
                        accept="image/*"
                        disabled={isUploadingVideoCover}
                        onChange={async (e) => {
                          if (!e.target.files || !e.target.files[0]) return;
                          setIsUploadingVideoCover(true);
                          try {
                            const file = e.target.files[0];
                            const fileUploadResponse = await uploadFile(file, FileType.PORTFOLIO_IMAGE, 'Video cover image');
                            const fileId = fileUploadResponse.id || fileUploadResponse.data?.id;
                            const serverFilename = fileUploadResponse.filename || fileUploadResponse.data?.file_name;
                            if (!fileId || !serverFilename) throw new Error('Failed to upload');
                            setVideoCoverFileId(fileId);
                            setVideoCoverFileInfo({ filename: serverFilename, fileId });
                          } catch (err) {
                            setError('Failed to upload video cover image');
                          } finally {
                            setIsUploadingVideoCover(false);
                            if (e.target) e.target.value = '';
                          }
                        }}
                        className="hidden"
                        id="video-cover-upload"
                      />
                      <label htmlFor="video-cover-upload" className={`cursor-pointer ${isUploadingVideoCover ? 'opacity-50 cursor-not-allowed' : ''}`}>
                        {isUploadingVideoCover ? (
                          <div className="flex items-center gap-2 justify-center">
                            <svg className="w-5 h-5 sm:w-6 sm:h-6 text-primary animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                            <span className="text-sm sm:text-base">{t('uploading') || 'Uploading...'}</span>
                          </div>
                        ) : (
                          <>
                            <svg className="w-10 h-10 sm:w-12 sm:h-12 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                            </svg>
                            <p className="text-xs sm:text-sm text-gray-600">{t('clickToUpload') || 'Click to upload cover image'}</p>
                            {editingItem && videoCoverFileInfo && (
                              <p className="text-xs text-gray-500 mt-1">or keep the current image</p>
                            )}
                          </>
                        )}
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* EXTERNAL LINK */}
              {itemType === PortfolioItemType.EXTERNAL_LINK && (
                <div className="space-y-3 sm:space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                      {t('externalUrl') || 'External URL'} *
                    </label>
                    <input
                      type="url"
                      value={externalUrl}
                      onChange={(e) => {
                        setExternalUrl(e.target.value);
                        if (externalUrlTouched) setFormErrors(validateForm());
                      }}
                      onBlur={() => {
                        setExternalUrlTouched(true);
                        setFormErrors(validateForm());
                      }}
                      className="w-full px-3 sm:px-4 py-2 sm:py-3 text-sm sm:text-base border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      placeholder="https://github.com/... or https://behance.net/..."
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Supports YouTube, Vimeo, GitHub, Behance, and any other URL
                    </p>
                  </div>

                  {/* Embeddable preview (YouTube/Vimeo) - Show thumbnail */}
                  {externalUrl && isEmbeddable(externalUrl) && getEmbedUrl(externalUrl) && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">Video Preview</label>
                      <div className="relative w-full rounded-xl overflow-hidden border border-gray-300 bg-gray-100" style={{ paddingBottom: '56.25%' }}>
                        {getPreviewImageUrl(externalUrl) ? (
                          <>
                            <Image
                              src={getPreviewImageUrl(externalUrl)!}
                              alt="Video thumbnail"
                              fill
                              className="object-cover"
                              unoptimized
                              onError={(e) => {
                                // Fallback to medium quality if maxresdefault fails
                                const target = e.currentTarget as HTMLImageElement;
                                if (target.src.includes('maxresdefault')) {
                                  target.src = target.src.replace('maxresdefault', 'hqdefault');
                                }
                              }}
                            />
                          </>
                        ) : (
                          <iframe
                            src={getEmbedUrl(externalUrl)!}
                            className="absolute top-0 left-0 w-full h-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            title="Embedded content preview"
                          />
                        )}
                      </div>
                      <p className="text-xs text-gray-400 mt-1.5">Video thumbnail from {new URL(externalUrl).hostname}</p>
                    </div>
                  )}

                  {/* ✅ NEW: Live OG preview for non-embeddable URLs (GitHub, Behance, etc.) */}
                  {externalUrl && !isEmbeddable(externalUrl) && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">Link Preview</label>
                      <div className="relative h-44 rounded-xl overflow-hidden border border-gray-200">
                        <LinkPreviewCard url={externalUrl} title={title} />
                      </div>
                      <p className="text-xs text-gray-400 mt-1.5">Preview fetched automatically from the page</p>
                    </div>
                  )}

                  {externalUrlTouched && formErrors.externalUrl && (
                    <p className="mt-1 text-xs sm:text-sm text-red-600">{formErrors.externalUrl}</p>
                  )}

                  {/* Existing cover image preview when editing */}
                  {externalLinkImageFileId && externalLinkImageInfo && (
                    <div className="mb-3 sm:mb-4 p-3 sm:p-4 bg-green-50 rounded-xl border border-green-200 flex items-center gap-3">
                      <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-green-300 flex-shrink-0">
                        <Image
                          key={`external-link-cover-image-${externalLinkImageInfo.fileId}`}
                          src={getStreamUrl(externalLinkImageInfo.fileId, externalLinkImageInfo.filename) || ''}
                          alt="External link cover image"
                          fill
                          className="object-cover"
                          unoptimized
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-green-900">New cover image uploaded</p>
                        <p className="text-[10px] sm:text-xs text-green-700 truncate">{externalLinkImageInfo.filename}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          try { await deleteFile(externalLinkImageInfo.fileId); } catch (err) {}
                          setExternalLinkImageFileId(null);
                          setExternalLinkImageInfo(null);
                        }}
                        className="p-2 hover:bg-red-100 rounded-full transition-colors"
                        title="Remove uploaded cover"
                      >
                        <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  )}

                  {editingItem && !externalLinkImageFileId && (() => {
                    const mfAudioCoverId = editingItem.media_files && editingItem.media_files[0]?.audio_cover_id;
                    const extAudioCoverId = (editingItem as any).external_link?.audio_cover_id;
                    const coverId = mfAudioCoverId || extAudioCoverId;
                    if (coverId) {
                      return (
                        <div className="mb-3 sm:mb-4 p-3 sm:p-4 bg-green-50 rounded-xl border border-green-200 flex items-center gap-3">
                          <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-green-300 flex-shrink-0">
                            <Image
                              key={`external-link-cover-image-editing-${coverId}`}
                              src={getStreamUrl(coverId) || ''}
                              alt="External link cover image"
                              fill
                              className="object-cover"
                              unoptimized
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs sm:text-sm font-medium text-green-900">Current cover image</p>
                            <p className="text-[10px] sm:text-xs text-green-700 truncate">Cover image</p>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              if (audioCoverFileId) {
                                try { await deleteFile(audioCoverFileId); } catch (err) {}
                              }
                              setAudioCoverFileId(null);
                              setAudioCoverFileInfo(null);
                            }}
                            className="p-2 hover:bg-red-100 rounded-full transition-colors"
                            title="Remove cover image"
                          >
                            <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      );
                    }
                    return null;
                  })()}

                  {/* Cover image upload */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                      Cover Image (Optional)
                    </label>
                    <p className="text-xs text-gray-500 mb-2">
                      Upload a custom cover image, or leave blank to use the auto-fetched preview above
                    </p>
                    <div className="border-2 border-dashed border-gray-300 rounded-xl p-4 sm:p-6 text-center">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileUpload(e, { isAudioCover: false })}
                        disabled={isUploading}
                        className="hidden"
                        id="external-link-image-upload"
                      />
                      <label htmlFor="external-link-image-upload" className={`cursor-pointer ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                        {isUploading ? (
                          <div className="flex items-center gap-2 justify-center">
                            <svg className="w-5 h-5 sm:w-6 sm:h-6 text-primary animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                            <span className="text-sm sm:text-base">{t('uploading') || 'Uploading...'}</span>
                          </div>
                        ) : externalLinkImageFileId ? (
                          <div className="flex flex-col items-center gap-2">
                            <svg className="w-6 h-6 sm:w-8 sm:h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <p className="text-sm sm:text-base text-green-600 font-medium">{t('fileUploaded') || 'Image uploaded successfully'}</p>
                            <p className="text-xs text-gray-500">Click to upload a different image</p>
                          </div>
                        ) : (
                          <>
                            <svg className="w-10 h-10 sm:w-12 sm:h-12 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                            </svg>
                            <p className="text-xs sm:text-sm text-gray-600">{t('clickToUpload') || 'Click to upload cover image'}</p>
                            {editingItem && externalLinkImageInfo && (
                              <p className="text-xs text-gray-500 mt-1">or keep the current image</p>
                            )}
                          </>
                        )}
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* IMAGE */}
              {itemType === PortfolioItemType.IMAGE && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                      Cover Image *
                    </label>
                    <p className="text-xs text-gray-500 mb-2">This image will be shown on the portfolio card</p>

                    {coverImageFileInfo && !coverImageFileId && (
                      <div className="mb-3 sm:mb-4 p-3 sm:p-4 bg-gray-50 rounded-xl border border-gray-200">
                        <div className="flex items-center gap-3">
                          <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-gray-200 flex-shrink-0">
                            <Image
                              src={getStreamUrl(coverImageFileInfo.fileId, coverImageFileInfo.filename) || ''}
                              alt="Cover image"
                              fill
                              className="object-cover"
                              unoptimized
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs sm:text-sm font-medium text-gray-900">Current cover image</p>
                            <p className="text-[10px] sm:text-xs text-gray-500 truncate">{coverImageFileInfo.filename}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {coverImageFileId && (
                      <div className="mb-3 sm:mb-4 p-3 sm:p-4 bg-green-50 rounded-xl border border-green-200">
                        <div className="flex items-center gap-3">
                          <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-green-300 flex-shrink-0">
                            {coverImageFileInfo && coverImageFileInfo.fileId === coverImageFileId ? (
                              <Image
                                key={`cover-image-${coverImageFileId}`}
                                src={getStreamUrl(coverImageFileInfo.fileId, coverImageFileInfo.filename) || ''}
                                alt="Cover image"
                                fill
                                className="object-cover"
                                unoptimized
                              />
                            ) : (
                              <Image
                                key={`cover-image-fallback-${coverImageFileId}`}
                                src={getStreamUrl(coverImageFileId) || ''}
                                alt="Cover image"
                                fill
                                className="object-cover"
                                unoptimized
                              />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs sm:text-sm font-medium text-green-900">New cover image uploaded</p>
                            <p className="text-[10px] sm:text-xs text-green-700">Ready to save</p>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              if (coverImageFileId) {
                                try { await deleteFile(coverImageFileId); } catch (err) {}
                              }
                              setCoverImageFileId(null);
                              setCoverImageFileInfo(null);
                            }}
                            className="p-2 hover:bg-red-100 rounded-full transition-colors"
                            title="Remove uploaded cover"
                          >
                            <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    )}

                    {!coverImageFileId && (
                      <div className="border-2 border-dashed border-gray-300 rounded-xl p-4 sm:p-6 text-center hover:border-primary transition-colors">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={async (e) => {
                            setCoverImageTouched(true);
                            if (!e.target.files || !e.target.files[0]) return;
                            const file = e.target.files[0];
                            setIsUploadingCover(true);
                            try {
                              const response = await uploadFile(file, FileType.PORTFOLIO_IMAGE, 'Cover image');
                              const fileId = response.id || response.data?.id;
                              const serverFilename = response.filename || response.data?.file_name;
                              if (fileId && serverFilename) {
                                setCoverImageFileId(fileId);
                                setCoverImageFileInfo({ filename: serverFilename, fileId });
                                setFormErrors(validateForm());
                              }
                            } catch (error: any) {
                              setError(error.response?.data?.message || 'Failed to upload cover image');
                            } finally {
                              setIsUploadingCover(false);
                            }
                            e.target.value = '';
                          }}
                          disabled={isUploadingCover}
                          className="hidden"
                          id="portfolio-cover-image-upload"
                        />
                        <label htmlFor="portfolio-cover-image-upload" className={`cursor-pointer ${isUploadingCover ? 'opacity-50 cursor-not-allowed' : ''}`}>
                          {isUploadingCover ? (
                            <div className="flex items-center gap-2 justify-center">
                              <svg className="w-5 h-5 sm:w-6 sm:h-6 text-primary animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                              </svg>
                              <span className="text-sm sm:text-base">{t('uploading') || 'Uploading...'}</span>
                            </div>
                          ) : (
                            <>
                              <svg className="w-10 h-10 sm:w-12 sm:h-12 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                              </svg>
                              <p className="text-xs sm:text-sm text-gray-600">{t('clickToUpload') || 'Click to upload cover image'}</p>
                              {editingItem && coverImageFileInfo && (
                                <p className="text-xs text-gray-500 mt-1">or keep the current image</p>
                              )}
                            </>
                          )}
                        </label>
                      </div>
                    )}
                  </div>

                  {/* Gallery Images */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                      Gallery Images (up to 6)
                    </label>
                    {(existingFileInfos.length > 0 || uploadedFileInfos.length > 0) && (
                      <div className="mb-3 sm:mb-4">
                        <p className="text-xs text-gray-600 mb-2">{editingItem ? 'Gallery images:' : 'Uploaded images:'}</p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
                          {existingFileInfos.map((fileInfo, index) => (
                            <div key={`existing-${fileInfo.fileId}`} className="relative group">
                              <div className="relative w-full aspect-square rounded-xl overflow-hidden border border-gray-200 bg-gray-100">
                                <Image src={getStreamUrl(fileInfo.fileId, fileInfo.filename) || ''} alt={`Image ${index + 1}`} fill className="object-cover" unoptimized />
                              </div>
                              <button
                                type="button"
                                onClick={() => removeExistingFile(fileInfo.fileId, index)}
                                className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                            </div>
                          ))}
                          {uploadedFileInfos.map((fileInfo, index) => (
                            <div key={`new-${fileInfo.fileId}`} className="relative group">
                              <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-gray-100">
                                <Image src={getStreamUrl(fileInfo.fileId, fileInfo.filename) || ''} alt={`New ${index + 1}`} fill className="object-cover" unoptimized />
                              </div>
                              <button
                                type="button"
                                onClick={() => removeUploadedFile(fileInfo.fileId, index)}
                                className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {(uploadedFileIds.length + existingFileIds.length) < 6 && (
                      <div className="border-2 border-dashed border-gray-300 rounded-xl p-4 sm:p-6 text-center hover:border-primary transition-colors">
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={(e) => {
                            setCoverImageTouched(true);
                            handleFileUpload(e, { isMultiple: true, maxFiles: 6 });
                          }}
                          disabled={isUploading}
                          className="hidden"
                          id="portfolio-images-upload"
                        />
                        <label htmlFor="portfolio-images-upload" className={`cursor-pointer ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                          {isUploading ? (
                            <div className="flex items-center gap-2 justify-center">
                              <svg className="w-5 h-5 sm:w-6 sm:h-6 text-primary animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                              </svg>
                              <span className="text-sm sm:text-base">{t('uploading') || 'Uploading...'}</span>
                            </div>
                          ) : (
                            <>
                              <svg className="w-10 h-10 sm:w-12 sm:h-12 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                              </svg>
                              <p className="text-xs sm:text-sm text-gray-600">{t('clickToUpload') || 'Click to upload images'}</p>
                              <p className="text-xs text-gray-500 mt-1">{uploadedFileIds.length + existingFileIds.length} / 6 images uploaded</p>
                            </>
                          )}
                        </label>
                      </div>
                    )}
                    {coverImageTouched && formErrors.coverImage && (
                      <p className="mt-2 text-xs sm:text-sm text-red-600">{formErrors.coverImage}</p>
                    )}
                  </div>
                </div>
              )}

              {/* AUDIO */}
              {itemType === PortfolioItemType.AUDIO && (
                <div className="space-y-3 sm:space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                      Audio File *
                    </label>
                    {editingItem && existingFileInfo && !uploadedFileId && (
                      <div className="mb-3 sm:mb-4 p-3 sm:p-4 bg-gray-50 rounded-xl border border-gray-200">
                        <div className="flex items-center justify-between gap-2 sm:gap-4">
                          <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0">
                              <svg className="w-5 h-5 sm:w-6 sm:h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                              </svg>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs sm:text-sm font-medium text-gray-900">Current audio file</p>
                              <p className="text-[10px] sm:text-xs text-gray-500 truncate">{existingFileInfo.filename}</p>
                            </div>
                            <button
                              type="button"
                              className="ml-2 text-red-500 hover:text-red-700 focus:outline-none"
                              title="Remove audio file"
                              onClick={async () => {
                                await removeExistingFile(existingFileInfo.fileId, 0);
                                setExistingFileInfo(null);
                                setAudioFileTouched(true);
                                setFormErrors(validateForm());
                              }}
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                    <div className="border-2 border-dashed border-gray-300 rounded-xl p-4 sm:p-6 text-center">
                      <input
                        type="file"
                        accept="audio/*"
                        onChange={(e) => {
                          setAudioFileTouched(true);
                          handleFileUpload(e);
                        }}
                        disabled={isUploadingAudioFile}
                        className="hidden"
                        id="portfolio-audio-upload"
                      />
                      <label htmlFor="portfolio-audio-upload" className={`cursor-pointer ${isUploadingAudioFile ? 'opacity-50 cursor-not-allowed' : ''}`}>
                        {isUploadingAudioFile ? (
                          <div className="flex items-center gap-2 justify-center">
                            <svg className="w-5 h-5 sm:w-6 sm:h-6 text-primary animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                            <span className="text-sm sm:text-base">{t('uploading') || 'Uploading...'}</span>
                          </div>
                        ) : uploadedFileId ? (
                          <div className="flex flex-col items-center gap-2 relative">
                            <svg className="w-6 h-6 sm:w-8 sm:h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <p className="text-sm sm:text-base text-green-600 font-medium">{t('fileUploaded') || 'File uploaded successfully'}</p>
                            <p className="text-xs text-gray-500">Click to upload a different file</p>
                            <button
                              type="button"
                              className="absolute top-0 right-0 text-red-500 hover:text-red-700 focus:outline-none"
                              title="Remove audio file"
                              onClick={async () => {
                                await removeUploadedFile(uploadedFileId, uploadedFileIds.findIndex(id => id === uploadedFileId));
                                setUploadedFileId(null);
                                setAudioFileTouched(true);
                                setFormErrors(validateForm());
                              }}
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          </div>
                        ) : (
                          <>
                            <svg className="w-10 h-10 sm:w-12 sm:h-12 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                            </svg>
                            <p className="text-xs sm:text-sm text-gray-600">{t('clickToUpload') || 'Click to upload audio file'}</p>
                            {editingItem && existingFileInfo && (
                              <p className="text-xs text-gray-500 mt-1">or keep the current file</p>
                            )}
                          </>
                        )}
                      </label>
                    </div>
                    {audioFileTouched && formErrors.audioFile && (
                      <p className="mt-2 text-xs sm:text-sm text-red-600">{formErrors.audioFile}</p>
                    )}
                  </div>

                  {/* Audio Cover Image */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                      Cover Image *
                    </label>
                    <p className="text-xs text-gray-500 mb-2">
                      {t('audioCoverHelper') || 'Upload an image to display as cover art for this audio file'}
                    </p>
                    {audioCoverFileInfo && (
                      <div className="mb-3 sm:mb-4 p-3 sm:p-4 bg-green-50 rounded-xl border border-green-200 flex items-center gap-3">
                        <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-green-300 flex-shrink-0">
                          <Image
                            key={`cover-image-${audioCoverFileInfo.fileId}`}
                            src={getStreamUrl(audioCoverFileInfo.fileId, audioCoverFileInfo.filename) || ''}
                            alt="Audio Cover"
                            fill
                            className="object-cover"
                            unoptimized
                          />
                          <button
                            type="button"
                            className="absolute top-1 right-1 bg-white/80 hover:bg-red-500 hover:text-white text-gray-700 rounded-full p-1 shadow transition-colors z-10"
                            title="Delete cover image"
                            onClick={async () => {
                              if (audioCoverFileId) {
                                try { await deleteFile(audioCoverFileId); } catch (err) {}
                              }
                              setAudioCoverFileId(null);
                              setAudioCoverFileInfo(null);
                            }}
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs sm:text-sm font-medium text-green-900">Cover image preview</p>
                          <p className="text-[10px] sm:text-xs text-green-700 truncate">{audioCoverFileInfo.filename}</p>
                        </div>
                      </div>
                    )}
                    <div className="border-2 border-dashed border-gray-300 rounded-xl p-4 sm:p-6 text-center">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileUpload(e, { isAudioCover: true })}
                        disabled={isUploadingAudioCover}
                        className="hidden"
                        required={!audioCoverFileInfo}
                        id="audio-cover-upload"
                      />
                      <label htmlFor="audio-cover-upload" className={`cursor-pointer ${isUploadingAudioCover ? 'opacity-50 cursor-not-allowed' : ''}`}>
                        {isUploadingAudioCover ? (
                          <div className="flex items-center gap-2 justify-center">
                            <svg className="w-5 h-5 sm:w-6 sm:h-6 text-primary animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                            <span className="text-sm sm:text-base">{t('uploading') || 'Uploading...'}</span>
                          </div>
                        ) : (
                          <>
                            <svg className="w-10 h-10 sm:w-12 sm:h-12 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                            </svg>
                            <p className="text-xs sm:text-sm text-gray-600">{t('clickToUpload') || 'Click to upload cover image'}</p>
                            {editingItem && audioCoverFileInfo && (
                              <p className="text-xs text-gray-500 mt-1">or keep the current image</p>
                            )}
                          </>
                        )}
                      </label>
                    </div>
                    {!audioCoverFileId && !audioCoverFileInfo && (
                      <p className="mt-2 text-xs sm:text-sm text-red-600">Audio cover required</p>
                    )}
                  </div>
                </div>
              )}

              {/* PDF */}
              {itemType === PortfolioItemType.PDF && (
                <div className="space-y-3 sm:space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                      {t('pdfFileLabel') || 'PDF File *'}
                    </label>
                    {editingItem && existingFileInfo && !uploadedFileId && (
                      <div className="mb-3 sm:mb-4 p-3 sm:p-4 bg-gray-50 rounded-xl border border-gray-200">
                        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0">
                            <svg className="w-5 h-5 sm:w-6 sm:h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                            </svg>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs sm:text-sm font-medium text-gray-900">Current PDF file</p>
                            <p className="text-[10px] sm:text-xs text-gray-500 truncate">{existingFileInfo.filename}</p>
                          </div>
                        </div>
                      </div>
                    )}
                    <div className="border-2 border-dashed border-gray-300 rounded-xl p-4 sm:p-6 text-center">
                      <input
                        type="file"
                        accept="application/pdf"
                        onChange={(e) => {
                          setAudioFileTouched(true);
                          handleFileUpload(e);
                        }}
                        disabled={isUploadingAudioFile}
                        className="hidden"
                        id="portfolio-pdf-upload"
                      />
                      <label htmlFor="portfolio-pdf-upload" className={`cursor-pointer ${isUploadingAudioFile ? 'opacity-50 cursor-not-allowed' : ''}`}>
                        {isUploadingAudioFile ? (
                          <div className="flex items-center gap-2 justify-center">
                            <svg className="w-5 h-5 sm:w-6 sm:h-6 text-primary animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                            <span className="text-sm sm:text-base">{t('uploading') || 'Uploading...'}</span>
                          </div>
                        ) : uploadedFileId ? (
                          <div className="flex flex-col items-center gap-2">
                            <svg className="w-6 h-6 sm:w-8 sm:h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <p className="text-sm sm:text-base text-green-600 font-medium">{t('fileUploaded') || 'File uploaded successfully'}</p>
                            <p className="text-xs text-gray-500">Click to upload a different file</p>
                          </div>
                        ) : (
                          <>
                            <svg className="w-10 h-10 sm:w-12 sm:h-12 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                            </svg>
                            <p className="text-xs sm:text-sm text-gray-600">{t('clickToUpload') || 'Click to upload PDF file'}</p>
                            {editingItem && existingFileInfo && (
                              <p className="text-xs text-gray-500 mt-1">or keep the current file</p>
                            )}
                          </>
                        )}
                      </label>
                    </div>
                    {audioFileTouched && formErrors.pdfFile && (
                      <p className="mt-2 text-xs sm:text-sm text-red-600">{formErrors.pdfFile}</p>
                    )}
                  </div>

                  {/* PDF Cover Image */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                      Cover Image
                    </label>
                    <p className="text-xs text-gray-500 mb-2">
                      Upload an image to display as cover art for this PDF
                    </p>
                    {audioCoverFileInfo && (
                      <div className="mb-3 sm:mb-4 p-3 sm:p-4 bg-green-50 rounded-xl border border-green-200 flex items-center gap-3">
                        <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-green-300 flex-shrink-0">
                          <Image
                            key={`cover-image-${audioCoverFileInfo.fileId}`}
                            src={getStreamUrl(audioCoverFileInfo.fileId, audioCoverFileInfo.filename) || ''}
                            alt="PDF Cover"
                            fill
                            className="object-cover"
                            unoptimized
                          />
                          <button
                            type="button"
                            className="absolute top-1 right-1 bg-white/80 hover:bg-red-500 hover:text-white text-gray-700 rounded-full p-1 shadow transition-colors z-10"
                            title="Delete cover image"
                            onClick={async () => {
                              if (audioCoverFileId) {
                                try { await deleteFile(audioCoverFileId); } catch (err) {}
                              }
                              setAudioCoverFileId(null);
                              setAudioCoverFileInfo(null);
                            }}
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs sm:text-sm font-medium text-green-900">Cover image preview</p>
                          <p className="text-[10px] sm:text-xs text-green-700 truncate">{audioCoverFileInfo.filename}</p>
                        </div>
                      </div>
                    )}
                    <div className="border-2 border-dashed border-gray-300 rounded-xl p-4 sm:p-6 text-center">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileUpload(e, { isAudioCover: true })}
                        disabled={isUploadingAudioCover}
                        className="hidden"
                        id="audio-cover-upload"
                      />
                      <label htmlFor="audio-cover-upload" className={`cursor-pointer ${isUploadingAudioCover ? 'opacity-50 cursor-not-allowed' : ''}`}>
                        {isUploadingAudioCover ? (
                          <div className="flex items-center gap-2 justify-center">
                            <svg className="w-5 h-5 sm:w-6 sm:h-6 text-primary animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                            <span className="text-sm sm:text-base">{t('uploading') || 'Uploading...'}</span>
                          </div>
                        ) : (
                          <>
                            <svg className="w-10 h-10 sm:w-12 sm:h-12 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                            </svg>
                            <p className="text-xs sm:text-sm text-gray-600">{t('clickToUpload') || 'Click to upload cover image'}</p>
                            {editingItem && audioCoverFileInfo && (
                              <p className="text-xs text-gray-500 mt-1">or keep the current image</p>
                            )}
                          </>
                        )}
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* Submit / Cancel */}
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 pt-3 sm:pt-4">
                <button
                  onClick={handleSubmit}
                  disabled={isUploading || isUploadingAudioFile || isUploadingAudioCover || isUploadingCover || createMutation.isPending || updateMutation.isPending || !title.trim()}
                  className="flex-1 pointer-cursor bg-primary text-white py-2.5 sm:py-3 text-sm sm:text-base rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {(isUploading || isUploadingAudioFile || isUploadingAudioCover || isUploadingCover || createMutation.isPending || updateMutation.isPending) ? (
                    <span className="inline-flex items-center justify-center gap-2">
                      <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      {t('saving') || 'Saving...'}
                    </span>
                  ) : editingItem ? t('update') || 'Update' : t('save') || 'Save'}
                </button>
                <button
                  onClick={resetForm}
                  className="px-4 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  {t('cancel') || 'Cancel'}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      ) : null}

      {/* Portfolio Item View Modal */}
      <PortfolioItemViewModal
        item={viewingItem}
        itemId={viewingItem?.id}
        isOpen={!!viewingItem}
        onClose={() => setViewingItem(null)}
        displayName={displayName}
        profileImageFileId={profileImageFileId}
        categoryName={categoryName}
        profileId={profileId}
        userName={userName}
      />
    </div>
  );
});

PortfolioSection.displayName = 'PortfolioSection';

export default PortfolioSection;