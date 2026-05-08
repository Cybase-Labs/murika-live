import { apiClient } from './profile'

export type CommunityGroup = {
  id: string
  name: string
  description?: string
  profile_image_id?: string
  profile_url?: string
  banner_image_id?: string | null
  banner_url?: string | null
  created_by_user_id?: string | null
  is_active?: boolean
  member_count?: number
  members_count?: number
  activity_score?: number
  relevance_score?: number
  category_match_score?: number
  final_score?: number
  group_type?: string
  categories?: Array<{
    id?: string
    group_id?: string
    category_id?: string
    category_name?: string
    category_slug?: string
    description?: string
    category_attachment_url?: string | null
    category_attachment_id?: string | null
    category_color?: string
    created_at?: string
    updated_at?: string
  }>
  created_at?: string
  updated_at?: string
}

export type CommunityProfile = {
  id: string
  user_id?: string
  username?: string
  full_name?: string
  official_name?: string
  stage_name?: string
  email?: string
  profile_image_file_id?: string | null
  profile_image_url?: string | null
  professional_categories?: Array<{
    id?: string
    category_name?: string
    category_color?: string
  }>
  professional_titles?: Array<{
    id?: string
    title_name?: string
  }>
  work_experience?: Array<{
    job_title?: string
    company?: string
  }>
  user_type?: string | string[]
  profile_status?: string
  is_verified?: boolean
}

export type PostType = 'STANDARD' | 'COLLABORATION_REQUEST' | 'NEWS'
export type PostStatus = 'PUBLISHED' | 'PENDING_REVIEW' | 'UNPUBLISHED' | 'DELETED'
export type SortBy = 'newest' | 'oldest' | 'mostLiked' | 'most_liked'

export type CommunityPost = {
  id: string
  my_repost_id?: string
  user_id?: string
  title?: string | null
  content: string
  post_type: PostType
  group_id: string
  group?: CommunityGroup
  links?: string[]
  image_file_ids?: string[]
  image_urls?: string[]
  unique_views_count?: number
  status?: PostStatus
  shares_count?: number
  views_count?: number
  likes_count?: number
  comments_count?: number
  reposts_count?: number
  reports_count?: number
  is_saved?: boolean
  is_liked?: boolean
  is_downvoted?: boolean
  is_reported?: boolean
  is_reposted?: boolean
  created_at?: string
  updated_at?: string
  author?: {
    id?: string
    username?: string
    full_name?: string
    stage_name?: string
    profile_image_file_id?: string | null
    profile_image_url?: string
    user_type?: string | string[]
    job_title?: string
    professional_categories?: Array<{
      id?: string
      category_name?: string
      category_color?: string
    }>
    professional_titles?: Array<{
      id?: string
      title_name?: string
    }>
  }
  user_profile?: CommunityProfile
  reposted_post?: CommunityPost
  images?: Array<{
    id?: string
    file_id?: string
    image_url?: string
  }>
  likes?: any[]
  liked_by?: any[]
  comments?: CommunityComment[]
  collaboration_request?: {
    status?: string
    collaborator_user_ids?: string[]
  }
  collaborators?: Array<{
    id: string
    username?: string
    full_name?: string
    user_profile: CommunityProfile,
    stage_name?: string
    profile_image_url?: string | null
    is_accepted?: boolean
    profile_url?: string
  }>
}

const toNumber = (value: unknown): number | undefined => {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() && !Number.isNaN(Number(value))) return Number(value)
  return undefined
}

const normalizeCommunityPost = (post: any): CommunityPost => {
  const mediaItems = Array.isArray(post?.image_files)
    ? post.image_files
    : Array.isArray(post?.media_files)
      ? post.media_files
      : Array.isArray(post?.media)
        ? post.media
        : Array.isArray(post?.images)
          ? post.images
        : []
  const normalizedImageFileIds = Array.isArray(post?.image_file_ids)
    ? post.image_file_ids
    : mediaItems
        .map((media: any) => media?.file_id || media?.image_file_id || media?.id)
        .filter(Boolean)
  const normalizedImageUrls = Array.isArray(post?.image_urls)
    ? post.image_urls
    : mediaItems
        .map((media: any) => media?.url || media?.image_url || media?.file_url || media?.cdn_url || media?.file_id)
        .filter(Boolean)
  const normalizedRepostedPost = post?.reposted_post
    ? normalizeCommunityPost(post.reposted_post)
    : undefined
  const userProfile = post?.user_profile || post?.author?.user_profile || undefined
  const author = {
    id: post?.author?.id ?? userProfile?.id ?? post?.user_id,
    username: post?.author?.username ?? userProfile?.username,
    full_name: post?.author?.full_name ?? userProfile?.full_name ?? userProfile?.official_name,
    stage_name: post?.author?.stage_name ?? userProfile?.stage_name,
    profile_image_file_id: post?.author?.profile_image_file_id ?? userProfile?.profile_image_file_id,
    profile_image_url: post?.author?.profile_image_url ?? userProfile?.profile_image_url,
    user_type: post?.author?.user_type ?? userProfile?.user_type,
    job_title:
      post?.author?.job_title ??
      userProfile?.professional_titles?.[0]?.title_name ??
      userProfile?.work_experience?.[0]?.job_title,
    professional_categories: post?.author?.professional_categories ?? userProfile?.professional_categories ?? [],
    professional_titles: post?.author?.professional_titles ?? userProfile?.professional_titles ?? [],
  }

  const likesCount =
    toNumber(post?.likes_count) ??
    toNumber(post?.like_count) ??
    toNumber(post?.likesCount) ??
    toNumber(post?.stats?.likes) ??
    (Array.isArray(post?.likes) ? post.likes.length : undefined)
  const commentsCount =
    toNumber(post?.comments_count) ??
    toNumber(post?.comment_count) ??
    toNumber(post?.commentsCount) ??
    toNumber(post?.stats?.comments) ??
    (Array.isArray(post?.comments) ? post.comments.length : undefined)
  const repostsCount =
    toNumber(post?.reposts_count) ??
    toNumber(post?.repost_count) ??
    toNumber(post?.repostsCount) ??
    toNumber(post?.stats?.reposts) ??
    (Array.isArray(post?.reposts) ? post.reposts.length : undefined)
  const reportsCount =
    toNumber(post?.reports_count) ??
    toNumber(post?.report_count) ??
    toNumber(post?.reportsCount) ??
    toNumber(post?.stats?.reports) ??
    (Array.isArray(post?.reports) ? post.reports.length : undefined)

  // Normalize collaborators array if present
  let collaborators: CommunityPost['collaborators'] = [];
  if (Array.isArray(post?.collaborators)) {
    collaborators = post.collaborators.map((c: any) => ({
      id: c.id || c.user_id || '',
      username: c.username,
      full_name: c.full_name || c.stage_name || c.official_name,
      stage_name: c.stage_name,
      profile_image_url: c.profile_image_url || c.profile_image_file_id || c.profile_image,
      is_accepted: c.is_accepted,
      profile_url: c.profile_url,
    })).filter((c: any) => c.id);
  }
  return {
    ...post,
    collaborators,
    my_repost_id:
      post?.my_repost_id ??
      post?.my_repost?.id ??
      post?.viewer_repost_id ??
      post?.repost_id ??
      undefined,
    image_file_ids: normalizedImageFileIds,
    image_urls: normalizedImageUrls,
    author,
    user_profile: userProfile,
    reposted_post: normalizedRepostedPost,
    likes_count: likesCount,
    comments_count: commentsCount,
    reposts_count: repostsCount,
    reports_count: reportsCount,
    likes: Array.isArray(post?.likes) ? post.likes : [],
    liked_by: Array.isArray(post?.liked_by) ? post.liked_by : [],
    is_liked: Boolean(
      post?.is_liked ??
        post?.liked_by_me ??
        post?.isLiked ??
        post?.viewer_has_liked ??
        post?.my_like
    ),
    is_reported: Boolean(
      post?.is_reported ??
        post?.reported_by_me ??
        post?.isReported ??
        post?.viewer_has_reported ??
        post?.my_report
    ),
    is_reposted: Boolean(
      post?.is_reposted ??
        post?.reposted_by_me ??
        post?.isReposted ??
        post?.viewer_has_reposted ??
        post?.my_repost
    ),
    is_saved: Boolean(
      post?.is_saved ??
        post?.is_pinned ??
        post?.saved_by_me ??
        post?.isSaved ??
        post?.viewer_has_saved
    ),
  } as CommunityPost
}

export type PaginationResult<T> = {
  data: T[]
  total?: number
  page?: number
  limit?: number
  totalPages?: number
  hasNextPage?: boolean
  hasPrevPage?: boolean
}

type ProfilesQuery = {
  page?: number
  limit?: number
  search?: string
  user_type?: string[]
  profile_status?: 'ACTIVE' | 'INACTIVE' | 'DELETED'
  is_verified?: boolean
}

type CreateGroupPayload = {
  name: string
  description: string
  profile_image_id?: string | null
  profile_url?: string | null
  banner_image_id?: string | null
  banner_url?: string | null
  category_ids?: string[]
  subcategory_ids?: string[]
}

type UpdateGroupPayload = Partial<{
  name: string
  description: string
  profile_image_id: string
  profile_url: string
  is_active: boolean
  category_ids: string[]
  subcategory_ids: string[]
}>

type GroupQuery = {
  page?: number
  limit?: number
  search?: string
  category_ids?: string[]
  is_active?: boolean
  sort_by?: 'oldest' | 'newest'
}

type CreatePostPayload = {
  post: {
    title?: string
    content: string
    post_type: PostType
    group_id: string
    image_file_ids?: string[]
    links?: string[]
  }
  collaboration_request?: {
    collaborator_user_ids?: string[]
  }
}

type UpdatePostPayload = Partial<{
  content: string
  image_file_ids: string[]
  links: string[]
}>

const unwrap = <T>(response: any, fallback: T): T => {
  if (response?.data?.data != null) return response.data.data as T
  if (response?.data != null) return response.data as T
  return fallback
}

const parsePaginatedResponse = <T>(response: any): PaginationResult<T> => {
  const raw = response?.data
  const rows = raw?.data
  if (Array.isArray(rows)) {
    return {
      data: rows,
      total: toNumber(raw?.meta?.total) ?? toNumber(raw?.total),
      page: toNumber(raw?.meta?.page) ?? toNumber(raw?.page),
      limit: toNumber(raw?.meta?.limit) ?? toNumber(raw?.limit),
      totalPages: toNumber(raw?.meta?.totalPages) ?? toNumber(raw?.totalPages),
    }
  }
  const unwrapped = unwrap<any>(response, { data: [] })
  if (Array.isArray(unwrapped)) return { data: unwrapped }
  return {
    ...(unwrapped || {}),
    data: Array.isArray(unwrapped?.data) ? unwrapped.data : [],
  } as PaginationResult<T>
}

export const createCommunityGroup = async (payload: CreateGroupPayload) => {
  const response = await apiClient.post('/community/groups', payload)
  return unwrap<CommunityGroup>(response, {} as CommunityGroup)
}

export const getAllCommunityGroups = async (params?: GroupQuery) => {
  const query = {
    ...params,
    search: params?.search?.trim() || undefined,
    is_active: params?.is_active ?? true,
    sort_by: params?.sort_by ?? 'newest',
    category_ids: params?.category_ids?.length ? params.category_ids.join(',') : undefined,
  }
  const response = await apiClient.get('/community/groups', { params: query })
  const data = unwrap<any>(response, [])
  if (Array.isArray(data)) return data as CommunityGroup[]
  if (Array.isArray(data?.data)) return data.data as CommunityGroup[]
  return []
}

export const getExploreCommunityGroups = async (params?: GroupQuery) => {
  const query = {
    page: params?.page ?? 1,
    limit: params?.limit ?? 10,
    search: params?.search?.trim() || undefined,
    category_ids: params?.category_ids?.length ? params.category_ids : undefined,
    is_active: params?.is_active ?? true,
    sort_by: params?.sort_by ?? 'newest',
  }
  const response = await apiClient.get('/community/groups/explore', { params: query })
  const data = unwrap<any>(response, [])
  if (Array.isArray(data)) return data as CommunityGroup[]
  if (Array.isArray(data?.data)) return data.data as CommunityGroup[]
  return []
}

export const getAllProfiles = async (params?: ProfilesQuery) => {
  const query = {
    ...params,
    user_type: params?.user_type?.length ? params.user_type : undefined,
  }
  const response = await apiClient.get('/profiles/all', { params: query })
  const data = unwrap<any>(response, { data: [] })
  if (Array.isArray(data)) return { data } as PaginationResult<CommunityProfile>
  return {
    ...data,
    data: Array.isArray(data?.data) ? data.data : [],
  } as PaginationResult<CommunityProfile>
}

export const getMyCommunityGroups = async (params?: GroupQuery) => {
  const query = {
    ...params,
    category_ids: params?.category_ids?.length ? params.category_ids.join(',') : undefined,
  }
  const response = await apiClient.get('/community/groups/my-groups', { params: query })
  const data = unwrap<any>(response, [])
  if (Array.isArray(data)) return data as CommunityGroup[]
  if (Array.isArray(data?.data)) return data.data as CommunityGroup[]
  return []
}

export const getCommunityGroupById = async (id: string) => {
  const response = await apiClient.get(`/community/groups/${id}`)
  return unwrap<CommunityGroup>(response, {} as CommunityGroup)
}

export const updateCommunityGroup = async (id: string, payload: UpdateGroupPayload) => {
  const response = await apiClient.put(`/community/groups/${id}`, payload)
  return unwrap<CommunityGroup>(response, {} as CommunityGroup)
}

export const deleteCommunityGroup = async (id: string) => {
  const response = await apiClient.delete(`/community/groups/${id}`)
  return unwrap<{ message?: string }>(response, {})
}

export const joinCommunityGroup = async (id: string) => {
  try {
    const response = await apiClient.post(`/community/groups/${id}/join`)
    return unwrap<{ message?: string }>(response, {})
  } catch (primaryError) {
    try {
      const fallbackResponse = await apiClient.post(`/community/groups/join/${id}`)
      return unwrap<{ message?: string }>(fallbackResponse, {})
    } catch {
      throw primaryError
    }
  }
}

export const leaveCommunityGroup = async (id: string) => {
  try {
    const response = await apiClient.delete(`/community/groups/${id}/leave`)
    return unwrap<{ message?: string }>(response, {})
  } catch (primaryError) {
    try {
      const fallbackResponse = await apiClient.delete(`/community/groups/leave/${id}`)
      return unwrap<{ message?: string }>(fallbackResponse, {})
    } catch {
      throw primaryError
    }
  }
}

export const createCommunityPost = async (payload: CreatePostPayload) => {
  const response = await apiClient.post('/community/posts', payload)
  return normalizeCommunityPost(unwrap<CommunityPost>(response, {} as CommunityPost))
}

export const browseCommunityPosts = async (params?: {
  page?: number
  limit?: number
  post_type?: PostType
  status?: PostStatus
  group_id?: string
  keyword?: string
  sort_by?: SortBy
}) => {
  const response = await apiClient.get('/community/posts', { params })
  const data = unwrap<any>(response, [])

  if (Array.isArray(data)) {
    return {
      data: data.map((post) => normalizeCommunityPost(post)),
      hasNextPage: (params?.limit ?? 20) === data.length,
      page: params?.page ?? 1,
      limit: params?.limit ?? 20,
    } as PaginationResult<CommunityPost>
  }
  const normalized = data as PaginationResult<CommunityPost>
  return {
    ...normalized,
    data: Array.isArray(normalized?.data)
      ? normalized.data.map((post) => normalizeCommunityPost(post))
      : [],
  } as PaginationResult<CommunityPost>
}

export const getPopularCommunityPosts = async (params?: {
  page?: number
  limit?: number
  post_type?: PostType
  status?: PostStatus
  group_id?: string
  keyword?: string
  sort_by?: SortBy
}) => {
  const response = await apiClient.get('/community/posts/popular', { params })
  const data = unwrap<any>(response, [])

  if (Array.isArray(data)) {
    return {
      data: data.map((post) => normalizeCommunityPost(post)),
      hasNextPage: (params?.limit ?? 20) === data.length,
      page: params?.page ?? 1,
      limit: params?.limit ?? 20,
    } as PaginationResult<CommunityPost>
  }
  const normalized = data as PaginationResult<CommunityPost>
  return {
    ...normalized,
    data: Array.isArray(normalized?.data)
      ? normalized.data.map((post) => normalizeCommunityPost(post))
      : [],
  } as PaginationResult<CommunityPost>
}

export const getMyCommunityPosts = async (params?: { limit?: number; page?: number }) => {
  const response = await apiClient.get('/community/posts/my-posts', { params })
  const data = parsePaginatedResponse<CommunityPost>(response)
  return {
    ...data,
    data: Array.isArray(data?.data) ? data.data.map((post) => normalizeCommunityPost(post)) : [],
  }
}

export const getPostsByUserId = async (
  userId: string,
  params?: { limit?: number; page?: number }
) => {
  const response = await apiClient.get(`/community/posts/user/${userId}`, { params })
  const data = parsePaginatedResponse<CommunityPost>(response)
  return {
    ...data,
    data: Array.isArray(data?.data) ? data.data.map((post) => normalizeCommunityPost(post)) : [],
  }
}

export const getCommunityPostById = async (id: string) => {
  const response = await apiClient.get(`/community/posts/${id}`)
  return normalizeCommunityPost(unwrap<CommunityPost>(response, {} as CommunityPost))
}

export const updateCommunityPost = async (id: string, payload: UpdatePostPayload) => {
  const response = await apiClient.put(`/community/posts/${id}`, payload)
  return normalizeCommunityPost(unwrap<CommunityPost>(response, {} as CommunityPost))
}

export const deleteCommunityPost = async (id: string) => {
  const response = await apiClient.delete(`/community/posts/${id}`)
  return unwrap<{ message?: string }>(response, {})
}

export const softDeleteCommunityPost = async (id: string) => {
  const response = await apiClient.post(`/community/posts/${id}/soft-delete`)
  return unwrap<{ message?: string }>(response, {})
}

export const restoreCommunityPost = async (id: string) => {
  const response = await apiClient.post(`/community/posts/${id}/restore`)
  return unwrap<{ message?: string }>(response, {})
}

export const pinCommunityPost = async (id: string) => {
  const response = await apiClient.post(`/community/posts/${id}/pin`)
  return unwrap<{ message?: string }>(response, {})
}

export const unpublishCommunityPost = async (id: string) => {
  const response = await apiClient.post(`/community/posts/${id}/unpublish`)
  return unwrap<{ message?: string }>(response, {})
}

export const republishCommunityPost = async (id: string) => {
  const response = await apiClient.post(`/community/posts/${id}/republish`)
  return unwrap<{ message?: string }>(response, {})
}

export const updateCollaborationStatus = async (id: string, status: string) => {
  const response = await apiClient.put(`/community/posts/${id}/collaboration-status`, { status })
  return unwrap<{ message?: string }>(response, {})
}

export const inviteCollaborator = async (id: string, user_id: string) => {
  const response = await apiClient.post(`/community/posts/${id}/invite-collaborator`, { user_id })
  return unwrap<{ message?: string }>(response, {})
}

export const respondToCollaborationInvite = async (id: string, accept: boolean) => {
  const response = await apiClient.post(`/community/posts/${id}/respond-collaboration`, { accept })
  return unwrap<{ message?: string }>(response, {})
}

export const getMyCollaborationInvites = async () => {
  const response = await apiClient.get('/community/posts/my-collaboration-invites')
  return unwrap<any[]>(response, [])
}

export const removeCollaboratorFromPost = async (postId: string, collaboratorUserId: string) => {
  const response = await apiClient.delete(
    `/community/posts/${postId}/collaborator/${collaboratorUserId}`
  )
  return unwrap<{ message?: string }>(response, {})
}

export const saveCommunityPost = async (id: string) => {
  const response = await apiClient.post(`/community/posts/${id}/save`)
  return unwrap<{ message?: string }>(response, {})
}

export const unsaveCommunityPost = async (id: string) => {
  const response = await apiClient.delete(`/community/posts/${id}/save`)
  return unwrap<{ message?: string }>(response, {})
}

export const getMySavedCommunityPosts = async (params?: { limit?: number; page?: number }) => {
  const response = await apiClient.get('/community/posts/saved/my-saved', { params })
  const data = parsePaginatedResponse<CommunityPost>(response)
  return {
    ...data,
    data: Array.isArray(data?.data)
      ? data.data.map((entry: any) => {
          const post = entry?.post || entry
          if (!post) return entry
          return entry?.post
            ? { ...entry, post: normalizeCommunityPost(post) }
            : normalizeCommunityPost(post)
        })
      : [],
  }
}

export const trackCommunityPostView = async (id: string) => {
  const response = await apiClient.post(`/community/posts/${id}/view`)
  return unwrap<{ message?: string }>(response, {})
}

export const trackCommunityPostShare = async (id: string) => {
  const response = await apiClient.post(`/community/posts/${id}/share`)
  return unwrap<{ message?: string }>(response, {})
}

export type CommunityRepost = {
  id: string
  original_post_id: string
  reposted_post_id?: string
  repost_content?: string
  content?: string
  status?: PostStatus
  created_at?: string
  updated_at?: string
  post?: CommunityPost
  reposted_post?: CommunityPost
  user_profile?: CommunityProfile & {
    profile_image_url?: string | null
    company_name?: string | null
    company_website?: string | null
  }
}

const normalizeCommunityRepost = (repost: any): CommunityRepost => {
  const originalPost = repost?.post ?? repost?.reposted_post

  return {
    ...repost,
    original_post_id:
      repost?.original_post_id ??
      repost?.reposted_post_id ??
      repost?.post?.id ??
      repost?.reposted_post?.id ??
      '',
    reposted_post_id:
      repost?.reposted_post_id ?? repost?.original_post_id ?? repost?.reposted_post?.id ?? repost?.post?.id,
    repost_content: repost?.repost_content ?? repost?.content ?? '',
    content: repost?.content ?? repost?.repost_content ?? '',
    post: originalPost ? normalizeCommunityPost(originalPost) : undefined,
    reposted_post: originalPost ? normalizeCommunityPost(originalPost) : undefined,
  } as CommunityRepost
}

export type CommunityComment = {
  id: string
  post_id: string
  content: string
  created_at?: string
  updated_at?: string
  user?: {
    id?: string
    username?: string
    full_name?: string
    stage_name?: string
    profile_image_file_id?: string
    profile_image_url?: string
  }
}

export type CommunityReportStatus = 'PENDING' | 'REVIEWED' | 'RESOLVED'

export type CommunityReport = {
  id: string
  post_id: string
  reason: string
  description?: string
  status?: CommunityReportStatus
  created_at?: string
  updated_at?: string
  post?: CommunityPost
}

export const createCommunityRepost = async (payload: {
  original_post_id: string
  repost_content?: string
}) => {
  const response = await apiClient.post('/community/reposts', payload)
  return normalizeCommunityRepost(unwrap<CommunityRepost>(response, {} as CommunityRepost))
}

const normalizeRepostsResponse = (
  response: any,
  params?: { page?: number; limit?: number }
): PaginationResult<CommunityRepost> => {
  const raw = response?.data
  const unwrapped = unwrap<any>(response, { data: [] })

  if (Array.isArray(unwrapped)) {
    const meta = raw?.meta || {}
    return {
      data: unwrapped.map((repost) => normalizeCommunityRepost(repost)),
      total: toNumber(meta?.total),
      page: toNumber(meta?.page) ?? params?.page,
      limit: toNumber(meta?.limit) ?? params?.limit,
      totalPages: toNumber(meta?.totalPages),
    }
  }

  const typed = (unwrapped || {}) as PaginationResult<CommunityRepost>
  return {
    ...typed,
    data: Array.isArray(typed?.data) ? typed.data.map((repost) => normalizeCommunityRepost(repost)) : [],
  }
}

export const getMyCommunityReposts = async (params?: { page?: number; limit?: number }) => {
  const response = await apiClient.get('/community/reposts/my-reposts', { params })
  return normalizeRepostsResponse(response, params)
}

export const getCommunityRepostsByPostId = async (
  postId: string,
  params?: { page?: number; limit?: number }
) => {
  const response = await apiClient.get(`/community/reposts/post/${postId}`, { params })
  return normalizeRepostsResponse(response, params)
}

export const getCommunityRepostsByUserId = async (
  userId: string,
  params?: { page?: number; limit?: number }
) => {
  const response = await apiClient.get(`/community/reposts/user/${userId}`, { params })
  return normalizeRepostsResponse(response, params)
}

export const updateCommunityRepost = async (repostId: string, payload: { repost_content: string }) => {
  const response = await apiClient.put(`/community/reposts/${repostId}`, payload)
  return normalizeCommunityRepost(unwrap<CommunityRepost>(response, {} as CommunityRepost))
}

export const deleteCommunityRepost = async (repostId: string) => {
  const response = await apiClient.delete(`/community/reposts/${repostId}`)
  return unwrap<{ message?: string }>(response, {})
}

export const getMyCommunityComments = async (params?: { page?: number; limit?: number }) => {
  const response = await apiClient.get('/community/comments/my-comments', { params })
  return parsePaginatedResponse<CommunityComment>(response)
}

export const createCommunityComment = async (postId: string, payload: { content: string }) => {
  const response = await apiClient.post(`/community/comments/${postId}`, payload)
  return unwrap<CommunityComment>(response, {} as CommunityComment)
}

export const getCommunityCommentsByPostId = async (
  postId: string,
  params?: { page?: number; limit?: number }
) => {
  const response = await apiClient.get(`/community/comments/${postId}`, { params })
  const data = unwrap<any>(response, [])

  if (Array.isArray(data)) {
    return {
      data,
      hasNextPage: (params?.limit ?? 20) === data.length,
      page: params?.page ?? 1,
      limit: params?.limit ?? 20,
    } as PaginationResult<CommunityComment>
  }

  return data as PaginationResult<CommunityComment>
}

export const deleteCommunityComment = async (commentId: string) => {
  const response = await apiClient.delete(`/community/comments/${commentId}`)
  return unwrap<{ message?: string }>(response, {})
}

export const updateCommunityComment = async (commentId: string, payload: { content: string }) => {
  const response = await apiClient.put(`/community/comments/${commentId}`, payload)
  return unwrap<CommunityComment>(response, {} as CommunityComment)
}

export const toggleCommunityLike = async (postId: string) => {
  const response = await apiClient.post(`/community/likes/${postId}`)
  return unwrap<{ liked?: boolean; likes_count?: number; message?: string }>(response, {})
}

export const upvoteCommunityPost = async (postId: string) => {
  const response = await apiClient.post(`/community/likes/${postId}/upvote`)
  return unwrap<{ upvoted?: boolean; likes_count?: number; message?: string }>(response, {})
}

export const downvoteCommunityPost = async (postId: string) => {
  const response = await apiClient.post(`/community/likes/${postId}/downvote`)
  return unwrap<{ downvoted?: boolean; likes_count?: number; message?: string }>(response, {})
}

export const getCommunityPostLikesCount = async (postId: string) => {
  const response = await apiClient.get(`/community/likes/${postId}/count`)
  return unwrap<{ post_id?: string; likes_count?: number; count?: number }>(response, {})
}

export const getMyCommunityReports = async (params?: { page?: number; limit?: number }) => {
  const response = await apiClient.get('/community/reports/my-reports', { params })
  return parsePaginatedResponse<CommunityReport>(response)
}

export const createCommunityReport = async (
  postId: string,
  payload: { reason: string; description?: string }
) => {
  const response = await apiClient.post(`/community/reports/${postId}`, payload)
  return unwrap<CommunityReport>(response, {} as CommunityReport)
}

export const getAllCommunityReports = async (params?: {
  page?: number
  limit?: number
  status?: CommunityReportStatus
}) => {
  const response = await apiClient.get('/community/reports', { params })
  return parsePaginatedResponse<CommunityReport>(response)
}

export const updateCommunityReportStatus = async (
  reportId: string,
  payload: { status: CommunityReportStatus }
) => {
  const response = await apiClient.put(`/community/reports/${reportId}/status`, payload)
  return unwrap<CommunityReport>(response, {} as CommunityReport)
}

export const removeReportedCommunityPost = async (reportId: string) => {
  const response = await apiClient.delete(`/community/reports/${reportId}/remove-post`)
  return unwrap<{ message?: string }>(response, {})
}
