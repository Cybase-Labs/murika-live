import axios from 'axios'
import { getAuthToken } from './auth'
import { apiClient } from './profile'
import { API_BASE_URL } from '@/config/api'

export { API_BASE_URL }

const buildMuxWhipUrl = (streamKey?: string) => {
  if (!streamKey) return ''
  return `https://global-live.mux.com/webrtc/v1/whip/${streamKey}`
}

// Types
export interface EventType {
  id: string
  name: string
  slug: string
}

export interface CreateEventTypeData {
  name: string
  slug: string
}
export interface Event {
  id: string
  slug?: string
  title: string
  description: string
  startAt: string
  endAt: string
  format: 'IN_PERSON' | 'VIRTUAL' | 'HYBRID'
  typeId?: string
  typeIds?: string[]
  location?: string
  city?: string
  district?: string
  address?: string
  onlineLink?: string
  externalRegistrationLink?: string
  coverImageFileId?: string
  coverImageUrl?: string
  isLivestream?: boolean
  livestreamPlaybackPolicy?: 'public' | 'signed'
  needsTechnicalSupport?: boolean
  capacity: number
  ticketMode: 'FREE' | 'PAID' | 'INVITE_ONLY'
  ticketOptions?: TicketOption[]
  visibility: 'PUBLIC' | 'MEMBERS_ONLY' | 'PRIVATE_LINK'
  disciplines: string[]
  status?: 'DRAFT' | 'SUBMITTED' | 'PUBLISHED' | 'CLOSED' | 'REJECTED' | 'CANCELLED'
  ownerId?: string
  userId?: string
  registrationsCount?: any
  organiserUserId?: string
  qrCode?: string
  creative_profile_id?: string
  livestream?: any
  liveStream?: any
  livestreamId?: string
  streamId?: string
}

export interface EventSearchPreferenceFilters {
  types?: string[]
  formats?: Array<'IN_PERSON' | 'VIRTUAL' | 'HYBRID'>
  disciplines?: string[]
  dateFrom?: string
  dateTo?: string
  freePaid?: 'free' | 'paid' | 'invite_only'
  city?: string
}

export interface SaveEventSearchPreferencePayload {
  name: string
  searchQuery?: string
  filters: EventSearchPreferenceFilters
  notifyOnMatch: boolean
}

export interface EventSearchPreference {
  id: string
  name: string
  searchQuery?: string
  filters?: EventSearchPreferenceFilters
  notifyOnMatch?: boolean
  createdAt?: string
  updatedAt?: string
}

export interface TicketOption {
  name: string
  price: string
  currency: string
  earlyBirdEndAt?: string
  seatsLimit: number
}

export interface CreateEventData {
  title: string
  description: string
  startAt: string
  endAt: string
  format: 'IN_PERSON' | 'VIRTUAL' | 'HYBRID'
  typeId?: string
  typeIds: string[]
  city?: string
  district?: string
  address?: string
  onlineLink?: string
  externalRegistrationLink?: string
  coverImageFileId?: string
  coverImageUrl?: string
  isLivestream?: boolean
  livestreamPlaybackPolicy?: 'public' | 'signed'
  needsTechnicalSupport?: boolean
  capacity: number
  ticketMode: 'FREE' | 'PAID' | 'INVITE_ONLY'
  ticketOptions?: TicketOption[]
  visibility: 'PUBLIC' | 'MEMBERS_ONLY' | 'PRIVATE_LINK'
  disciplines: string[]
  status?: 'DRAFT' | 'PUBLISHED'
}

export interface EventRegistration {
  id: string
  userId: string
  attendeeName: string
  attendeeEmail: string
  attendeePhone: string
  createdAt: string
}

export interface RegisterEventData {
  userId: string
  attendeeName: string
  attendeeEmail: string
  attendeePhone: string
}
/**
 * Get all event types
 */
export const getAllEventTypes = async (): Promise<EventType[]> => {
  try {
    const token = getAuthToken()
    const response = await axios.get(`${API_BASE_URL}/v1/events/types/all`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
    return response.data?.data || response.data || []
  } catch (error) {
    console.error('Failed to fetch event types:', error)
    throw error
  }
}

/**
 * Create a new event type
 */
export const createEventType = async (data: CreateEventTypeData): Promise<EventType> => {
  try {
    const token = getAuthToken()
    const response = await axios.post(
      `${API_BASE_URL}/v1/events/types`,
      data,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    )
    return response.data?.data || response.data
  } catch (error) {
    console.error('Failed to create event type:', error)
    throw error
  }
}

/**
 * Update an event type
 */
// export const updateEventType = async (
//   id: string,
//   data: Partial<CreateEventTypeData>
// ): Promise<EventType> => {
//   try {
//     const token = getAuthToken()
//     const response = await axios.put(
//       `${API_BASE_URL}/v1/events/types/${id}`,
//       data,
//       {
//         headers: {
//           Authorization: `Bearer ${token}`,
//           'Content-Type': 'application/json',
//         },
//       }
//     )
//     return response.data?.data || response.data
//   } catch (error) {
//     console.error('Failed to update event type:', error)
//     throw error
//   }
// }

export async function updateEvent(eventId: string, payload: Partial<CreateEventPayload>) {
  const response = await axios.put(`${API_BASE_URL}/v1/events/${eventId}`, payload, {
    headers: { Authorization: `Bearer ${getAuthToken()}` },
  });
  return unwrap<any>(response);
}


/**
 * Delete an event type
 */
export const deleteEventType = async (id: string): Promise<void> => {
  try {
    const token = getAuthToken()
    await axios.delete(`${API_BASE_URL}/v1/events/types/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
  } catch (error) {
    console.error('Failed to delete event type:', error)
    throw error
  }
}

/**
 * Get a single event type by ID
 */
export const getEventTypeById = async (id: string): Promise<EventType> => {
  try {
    const token = getAuthToken()
    const response = await axios.get(`${API_BASE_URL}/v1/events/types/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
    return response.data?.data || response.data
  } catch (error) {
    console.error('Failed to fetch event type:', error)
    throw error
  }
}

/**
 * Get all events with pagination
 */
export const getAllEvents = async (params?: {
  page?: number
  limit?: number
  typeId?: string
  format?: 'IN_PERSON' | 'VIRTUAL' | 'HYBRID'
  city?: string
  dateFrom?: string
  dateTo?: string
  discipline?: string
  ticketMode?: 'FREE' | 'PAID' | 'INVITE_ONLY'
  sortBy?: 'startAt' | 'createdAt' | 'viewsCount'
  sortOrder?: 'ASC' | 'DESC'
  search?: string
  statuses?: string
  visibilities?: string
  privateLinkToken?: string
  isFeatured?: string
  isLivestream?: string
  userId?: string
}, authToken?: string): Promise<{ events: Event[]; hasMore: boolean; page: number; limit: number; total: number; totalPages: number }> => {
  try {
    const token = authToken || getAuthToken()
    const response = await axios.get(`${API_BASE_URL}/v1/events`, {
      params: {
        page: params?.page || 1,
        limit: params?.limit || 8,
        ...params,
      },
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })

    // Handle API response structure: { statusCode, message, data, pagination }
    const apiResponse = response.data
    let events = []
    let pagination = { page: 1, limit: 8, total: 0, totalPages: 0 }

    if (apiResponse.statusCode === 200) {
      events = apiResponse.data || apiResponse.events || []
      pagination = {
        page: apiResponse.page || 1,
        limit: apiResponse.limit || params?.limit || 8,
        total: apiResponse.total || 0,
        totalPages: apiResponse.totalPages || 0,
      }
    } else {
      // Fallback for different response structure
      events = apiResponse.data || apiResponse.events || []
    }

    return {
      events,
      hasMore: events.length === (params?.limit || 8),
      ...pagination,
    }
  } catch (error: any) {
    console.error('Failed to fetch events:', error)
    // Return structured error
    if (error?.response?.status === 401) {
      throw new Error('Authentication required to fetch events')
    } else if (error?.response?.status === 403) {
      throw new Error('Access denied to events')
    } else if (error?.response?.status === 404) {
      throw new Error('Events endpoint not found')
    } else if (error?.response?.data?.message) {
      throw new Error(error.response.data.message)
    }
    throw error
  }
}

/**
 * Save event search preference
 */
export const saveEventSearchPreference = async (
  payload: SaveEventSearchPreferencePayload
): Promise<EventSearchPreference> => {
  const token = getAuthToken()
  const response = await axios.post(`${API_BASE_URL}/v1/events/search-preferences`, payload, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  })
  return response.data?.data || response.data
}

/**
 * List all saved event search preferences
 */
export const getEventSearchPreferences = async (): Promise<EventSearchPreference[]> => {
  const token = getAuthToken()
  const response = await axios.get(`${API_BASE_URL}/v1/events/search-preferences/all`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
  return response.data?.data || response.data || []
}

/**
 * Delete saved event search preference
 */
export const deleteEventSearchPreference = async (id: string): Promise<void> => {
  const token = getAuthToken()
  await axios.post(
    `${API_BASE_URL}/v1/events/search-preferences/${id}/delete`,
    {},
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )
}

/**
 * Get my events
 */
export const getMyEvents = async (params?: {
  page?: number
  limit?: number
}): Promise<{ events: Event[]; hasMore: boolean }> => {
  try {
    const token = getAuthToken()
    if (!token) throw new Error('Authentication required to fetch your events')
    const response = await axios.get(`${API_BASE_URL}/v1/events/my-events`, {
      params: {
        page: params?.page || 1,
        limit: params?.limit || 8,
      },
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
    const payload = response.data?.data ?? response.data ?? []
    const events = Array.isArray(payload)
      ? payload
      : Array.isArray(payload.data)
        ? payload.data
        : Array.isArray(payload.events)
        ? payload.events
        : []
    return {
      events,
      hasMore: events.length === (params?.limit || 8),
    }
  } catch (error) {
    console.error('Failed to fetch my events:', error)
    throw error
  }
}

export const getAllMyEvents = async (): Promise<Event[]> => {
  const allEvents: Event[] = [];
  let page = 1;
  let hasMore = true;
  while (hasMore) {
    const result = await getMyEvents({ page, limit: 100 });
    allEvents.push(...result.events);
    hasMore = result.hasMore;
    page += 1;
  }
  return allEvents;
};

/**
 * Get event by ID
 */
export const getEventById = async (id: string, authToken?: string): Promise<CreateEventPayload> => {
  try {
    const token = authToken || getAuthToken()
    const response = await axios.get(`${API_BASE_URL}/v1/events/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
    return response.data?.data || response.data
  } catch (error) {
    console.error('Failed to fetch event:', error)
    throw error
  }
}

/**
 * Create a new event
 */
export const createEvent = async (data: CreateEventPayload): Promise<Event> => {
  try {
    const token = getAuthToken()
    if (!token) throw new Error('Authentication required to create an event')
    const payload: CreateEventPayload = {
      ...data,
      status: data.status ?? 'DRAFT',
    }
    const response = await axios.post(
      `${API_BASE_URL}/v1/events`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    )
    return response.data?.data || response.data
  } catch (error) {
    console.error('Failed to create event:', error)
    throw error
  }
}

/**
 * Delete an event
 */
export const deleteEvent = async (id: string): Promise<void> => {
  try {
    const token = getAuthToken()
    await axios.delete(`${API_BASE_URL}/v1/events/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
  } catch (error) {
    console.error('Failed to delete event:', error)
    throw error
  }
}

export type CreateEventTicketOption = {
  name: string;
  price: string;
  currency: string;
  earlyBirdEndAt?: string | null;
  seatsLimit?: number;
};

/**
 * Cancel an event
 */
export const cancelEvent = async (id: string): Promise<Event> => {
  try {
    const token = getAuthToken()
    const response = await axios.post(
      `${API_BASE_URL}/v1/events/${id}/cancel`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    )
    return response.data?.data || response.data
  } catch (error) {
    console.error('Failed to cancel event:', error)
    throw error
  }
}

/**
 * Publish an event (Admin only)
 */
export const publishEvent = async (id: string): Promise<Event> => {
  try {
    const token = getAuthToken()
    const response = await axios.post(
      `${API_BASE_URL}/v1/events/${id}/publish`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    )
    return response.data?.data || response.data
  } catch (error) {
    console.error('Failed to publish event:', error)
    throw error
  }
}

/**
 * Register for an event
 */
export const registerForEvent = async (
  id: string,
  data: RegisterEventData
): Promise<any> => {
  try {
    const token = getAuthToken()
    const response = await axios.post(
      `${API_BASE_URL}/v1/events/${id}/register`,
      data,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    )
    return response.data?.data || response.data
  } catch (error) {
    console.error('Failed to register for event:', error)
    throw error
  }
}

/**
 * Register for an event with external registration link
 */
export const externalRegisterForEvent = async (eventId: string): Promise<void> => {
  const token = getAuthToken()
  await axios.post(
    `${API_BASE_URL}/v1/events/${eventId}/external-register`,
    {},
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    }
  )
}

/**
 * Get event registrations (Owner only)
 */
export const getEventRegistrations = async (id: string): Promise<EventRegistration[]> => {
  try {
    const token = getAuthToken()
    const response = await axios.get(`${API_BASE_URL}/v1/events/${id}/registrations`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
    return response.data?.data || response.data || []
  } catch (error) {
    console.error('Failed to fetch event registrations:', error)
    throw error
  }
}

/**
 * Get all livestreams with pagination
 */
export const getLivestreams = async (params?: {
  page?: number
  limit?: number
  status?: string
  appStatus?: string
  eventId?: string
}, authToken?: string): Promise<{ data: any[]; page: number; limit: number; total: number; totalPages: number; hasNextPage: boolean; hasPrevPage: boolean }> => {
  try {
    const token = authToken || getAuthToken()
    const response = await axios.get(`${API_BASE_URL}/v1/events/livestreams`, {
      params: {
        page: params?.page || 1,
        limit: params?.limit || 20,
        status: params?.status,
        appStatus: params?.appStatus,
        eventId: params?.eventId,
      },
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })

    // Handle API response structure: { statusCode, message, data, pagination }
    const apiResponse = response.data
    if (apiResponse.statusCode === 200 && apiResponse.data) {
      return {
        data: apiResponse.data,
        page: apiResponse.page || 1,
        limit: apiResponse.limit || 20,
        total: apiResponse.total || 0,
        totalPages: apiResponse.totalPages || 0,
        hasNextPage: apiResponse.hasNextPage || false,
        hasPrevPage: apiResponse.hasPrevPage || false,
      }
    }

    // Fallback for different response structure
    return {
      data: apiResponse.data || [],
      page: apiResponse.page || 1,
      limit: apiResponse.limit || 20,
      total: apiResponse.total || 0,
      totalPages: apiResponse.totalPages || 0,
      hasNextPage: apiResponse.hasNextPage || false,
      hasPrevPage: apiResponse.hasPrevPage || false,
    }
  } catch (error: any) {
    console.error('Failed to fetch livestreams:', error)
    // Return structured error
    if (error?.response?.status === 401) {
      throw new Error('Authentication required to fetch livestreams')
    } else if (error?.response?.status === 403) {
      throw new Error('Access denied to livestreams')
    } else if (error?.response?.status === 404) {
      throw new Error('Livestreams endpoint not found')
    } else if (error?.response?.data?.message) {
      throw new Error(error.response.data.message)
    }
    throw error
  }
}


export const notifyMeForLivestream = async (
  streamId: string,
): Promise<{
  id?: string
  notifyMeCount?: number
  interestedCount?: number
  isNotifyMeEnabled?: boolean
}> => {
  try {
    const token = getAuthToken()
    const response = await axios.post(
      `${API_BASE_URL}/v1/events/livestreams/${streamId}/notify-me`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    )

    return response.data?.data || response.data || {}
  } catch (error: any) {
    if (error?.response?.data?.message) {
      throw new Error(error.response.data.message)
    }
    throw error
  }
}



/**
 * Get featured artists livestream events (public)
 */
export const getFeaturedArtistLivestreams = async (): Promise<any[]> => {
  try {
    const response = await axios.get(`${API_BASE_URL}/v1/events/featuredArtists/livestreams`, {
      headers: { accept: 'application/json' },
    })
    return response.data?.data || response.data || []
  } catch (error: any) {
    console.error('Failed to fetch featured artist livestreams:', error)
    if (error?.response?.data?.message) {
      throw new Error(error.response.data.message)
    }
    throw error
  }
}

/**
 * Setup Mux livestream details for an event
 */
export const setupLivestream = async (id: string): Promise<any> => {
  try {
    const token = getAuthToken()
    if (!token) throw new Error('Authentication required to setup livestream')
    const response = await axios.post(`${API_BASE_URL}/v1/events/${id}/livestream/setup`, {}, {
      headers: { Authorization: `Bearer ${token}` },
    })
    return response.data
  } catch (error) {
    console.error('Failed to setup livestream:', error)
    throw error
  }
}

/**
 * Get livestream playback URL for an event
 */
export const getLivestreamPlayback = async (id: string, authToken?: string): Promise<{ playbackUrl: string }> => {
  try {
    const token = authToken || getAuthToken()
    const response = await axios.get(`${API_BASE_URL}/v1/events/streams/${id}/watch`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
    const payload = response.data?.data || response.data || {}
    const playbackUrl = payload.playbackUrl || payload.streamWatchUrl || ''

    return {
      ...payload,
      playbackUrl,
    }
  } catch (error) {
    console.error('Failed to fetch stream playback URL:', error)
    throw error
  }
}

/**
 * List event VOD assets synced from Mux
 */
export const getEventVodAssets = async (id: string, authToken?: string): Promise<any[]> => {
  try {
    const token = authToken || getAuthToken()
    const response = await axios.get(`${API_BASE_URL}/v1/events/${id}/assets`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    return response.data?.data || response.data || []
  } catch (error) {
    console.error('Failed to fetch VOD assets:', error)
    throw error
  }
}

/**
 * Delete an event VOD asset
 */
export const deleteEventVodAsset = async (id: string, muxAssetId: string): Promise<void> => {
  try {
    const token = getAuthToken()
    await axios.delete(`${API_BASE_URL}/v1/events/${id}/assets/${muxAssetId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
  } catch (error) {
    console.error('Failed to delete VOD asset:', error)
    throw error
  }
}

/**
 * List recorded livestream assets
 */
export const getRecordedAssets = async (params?: {
  page?: number
  limit?: number
  status?: string
}): Promise<any> => {
  try {
    const token = getAuthToken()
    const response = await axios.get(`${API_BASE_URL}/v1/events/assets`, {
      params: {
        page: params?.page ?? 1,
        limit: params?.limit ?? 20,
        status: params?.status,
      },
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })

    // Preserve pagination fields: { data, page, limit, total, totalPages, hasNextPage, ... }.
    const apiResponse = response.data
    if (apiResponse.statusCode === 200 && apiResponse.data) {
      return apiResponse
    }

    // Fallback for different response structure
    return apiResponse || { data: [] }
  } catch (error: any) {
    console.error('Failed to fetch recorded assets:', error)
    // Return structured error
    if (error?.response?.status === 401) {
      throw new Error('Authentication required to fetch recorded assets')
    } else if (error?.response?.status === 403) {
      throw new Error('Access denied to recorded assets')
    } else if (error?.response?.status === 404) {
      throw new Error('Recorded assets endpoint not found')
    } else if (error?.response?.data?.message) {
      throw new Error(error.response.data.message)
    }
    throw error
  }
}

/**
 * Watch a recorded livestream replay
 */
export const getRecordedAssetWatchUrl = async (id: string): Promise<{ playbackUrl: string }> => {
  try {
    const token = getAuthToken()
    const response = await axios.get(`${API_BASE_URL}/v1/events/assets/${id}/watch`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    const payload = response.data?.data || response.data || {}
    const playbackUrl = payload.playbackUrl || payload.streamWatchUrl || ''
    return {
      ...payload,
      playbackUrl,
    }
  } catch (error) {
    console.error('Failed to fetch watch URL:', error)
    throw error
  }
}

/**
 * Get single recorded livestream asset
 */
export const getRecordingAsset = async (id: string, authToken?: string): Promise<any> => {
  try {
    const token = authToken || getAuthToken()
    const response = await axios.get(`${API_BASE_URL}/v1/events/assets/${id}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
    return response.data?.data || response.data
  } catch (error) {
    console.error('Failed to fetch recording asset:', error)
    throw error
  }
}

/**
 * List my streams
 */
export const getMyStreams = async (params?: { page?: number; limit?: number }): Promise<any> => {
  try {
    const token = getAuthToken()
    const response = await axios.get(`${API_BASE_URL}/v1/events/streams/myStreams`, {
      params,
      headers: { Authorization: `Bearer ${token}` },
    })
    return response.data
  } catch (error) {
    console.error('Failed to fetch my streams:', error)
    throw error
  }
}

/**
 * Get Go Live ingest configuration
 */
export const getStreamGoLiveConfig = async (id: string): Promise<any> => {
  try {
    const token = getAuthToken()
    const response = await axios.get(`${API_BASE_URL}/v1/events/streams/${id}/go-live`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    const payload = response.data?.data || response.data || {}
    const ingest = payload?.ingest || payload?.obs || {}
    const rtmp = ingest?.rtmp || {}
    const webrtc = ingest?.webrtc || payload?.webrtc || {}
    const streamKey =
      payload.streamKey ||
      payload.ingestKey ||
      rtmp.streamKey ||
      rtmp.key ||
      ingest.streamKey ||
      ingest.ingestKey ||
      ingest.key ||
      ''
    const webrtcUrl =
      webrtc?.url && typeof webrtc.url === 'string' && !webrtc.url.startsWith('wss://')
        ? webrtc.url
        : buildMuxWhipUrl(streamKey)

    return {
      ...payload,
      streamUrl:
        payload.streamUrl ||
        payload.serverUrl ||
        rtmp.url ||
        ingest.streamUrl ||
        ingest.serverUrl ||
        ingest.ingestUrl ||
        '',
      streamKey:
        payload.streamKey ||
        payload.ingestKey ||
        rtmp.streamKey ||
        rtmp.key ||
        ingest.streamKey ||
        ingest.ingestKey ||
        ingest.key ||
        '',
      webrtc: {
        ...webrtc,
        url: webrtcUrl,
      },
      streamWatchUrl:
        payload.streamWatchUrl ||
        payload.watchUrl ||
        (payload.playbackId ? `https://stream.mux.com/${payload.playbackId}.m3u8` : ''),
    }
  } catch (error) {
    console.error('Failed to fetch go-live config:', error)
    throw error
  }
}

/**
 * Get event details with full livestream information (protected)
 */
export const getLivestreamEventInfo = async (id: string): Promise<any> => {
  try {
    const token = getAuthToken()
    if (!token) throw new Error('Authentication required to fetch livestream credentials')
    const response = await axios.get(`${API_BASE_URL}/v1/events/${id}/livestream/eventInfo`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    return response.data?.data || response.data
  } catch (error) {
    console.error('Failed to fetch full livestream info:', error)
    throw error
  }
}

export type RegeneratedStreamKey = {
  id: string;
  eventId: string;
  muxLiveStreamId: string;
  streamKey: string;
  rtmpUrl?: string | null;
  ingest?: {
    rtmp?: {
      url?: string | null;
      streamKey?: string | null;
    };
  };
};

export const regenerateStreamKey = async (streamId: string): Promise<RegeneratedStreamKey> => {
  try {
    const token = getAuthToken()
    if (!token) throw new Error('Authentication required to regenerate the stream key')
    const response = await axios.post(
      `${API_BASE_URL}/v1/events/streams/${streamId}/regenerate-key`,
      {},
      { headers: { Authorization: `Bearer ${token}` } },
    )
    return response.data?.data || response.data
  } catch (error) {
    console.error('Failed to regenerate stream key:', error)
    throw error
  }
}

export type SyncedStreamStatus = {
  id: string;
  muxLiveStreamId?: string;
  status?: string;
  appStatus?: string;
  previousStatus?: string;
  previousAppStatus?: string;
};

export const syncStreamStatus = async (streamId: string): Promise<SyncedStreamStatus> => {
  try {
    const token = getAuthToken()
    if (!token) throw new Error('Authentication required to sync stream status')
    const response = await axios.post(
      `${API_BASE_URL}/v1/events/streams/${streamId}/sync-status`,
      {},
      { headers: { Authorization: `Bearer ${token}` } },
    )
    return response.data?.data || response.data
  } catch (error) {
    console.error('Failed to sync stream status:', error)
    throw error
  }
}

/**
 * Get stream details
 */
export const getStreamDetails = async (id: string, authToken?: string): Promise<any> => {
  try {
    const token = authToken || getAuthToken()
    const response = await axios.get(`${API_BASE_URL}/v1/events/streams/${id}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
    return response.data?.data || response.data
  } catch (error) {
    console.error('Failed to fetch stream details:', error)
    throw error
  }
}


function unwrap<T>(response: any): T {
  return response?.data?.data ?? response?.data ?? response;
}


export async function payForLivestream(
  streamId: string,
  payload: { phone: string }
) {
  try {
    const token = getAuthToken();

    const response = await axios.post(
      `${API_BASE_URL}/v1/events/streams/${streamId}/pay`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    return unwrap<any>(response);
  } catch (error) {
    console.error('Failed to pay for livestream:', error);
    throw error;
  }
}

/**
 * Delete a stream
 */
export const deleteStream = async (id: string): Promise<void> => {
  try {
    const token = getAuthToken()
    await axios.delete(`${API_BASE_URL}/v1/events/streams/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
  } catch (error) {
    console.error('Failed to delete stream:', error)
    throw error
  }
}

/**
 * Watch live stream or replay
 */
export const getStreamWatchUrl = async (id: string): Promise<{ playbackUrl: string }> => {
  try {
    const token = getAuthToken()
    const response = await axios.get(`${API_BASE_URL}/v1/events/streams/${id}/watch`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
    return response.data
  } catch (error) {
    console.error('Failed to fetch stream watch URL:', error)
    throw error
  }
}

export type EventTicketOption = {
  id: string;
  eventId?: string;
  name: string;
  price: string | number;
  currency: string;
  earlyBirdEndAt?: string | null;
  seatsLimit?: number;
  seatsSold?: number;
};

export type EventLivestreamPayment = {
  hasPaid?: boolean;
  status?: string | null;
  paymentId?: string | null;
};

export type LivestreamDetails = {
  id: string;
  eventId?: string;
  status?: string;
  appStatus?: string;
  playbackIds?: Array<{
    id: string;
    policy: string;
  }>;
  event?: {
    id?: string;
    title?: string;
  };
};

export type LivestreamPlaybackResponse = {
  playbackUrl?: string;
  publicPlaybackUrl?: string;
  signedPlaybackUrl?: string | Record<string, any>;
  playbackId?: string;
  isLive?: boolean;
  status?: string;
};


export type EventFormat = "IN_PERSON" | "VIRTUAL" | "HYBRID";
export type EventTicketMode = "FREE" | "PAID" | "INVITE_ONLY";
export type EventVisibility = "PUBLIC" | "MEMBERS_ONLY" | "PRIVATE_LINK";



export type CreateEventPayload = {
  id?: string;
  title: string;
  description: string;
  qrCode?: string;
  startAt: string;
  endAt: string;
  registrationsCount?: any;
  format: EventFormat;
  typeIds?: string[];
  location?: string;
  status?: string;
  onlineLink?: string;
  externalRegistrationLink?: string;

  isLivestream: boolean;
  livestreamPlaybackPolicy?: "public" | "signed";
  replayEnabled?: boolean;
  needsTechnicalSupport?: boolean;

  coverImageUrl?: string;
  coverImageFileId?: string;
  capacity: number;

  ticketMode: EventTicketMode;
  ticketOptions?: CreateEventTicketOption[];

  visibility: EventVisibility;
  disciplines?: string[];

  speakers?: Array<{
    profileUserId: string;
    orderIndex: number;
  }>;

  agenda?: Array<{
    title: string;
    description?: string;
    startTime?: string;
    endTime?: string;
    speakerName?: string;
    speakerId?: string;
    orderIndex: number;
  }>;

  /**
   * Livestream watch payment amount.
   * This is the only value used for paid livestream access.
   */
  streamPrice?: number;
};

export type EventLivestreamInfo = {
  id: string;
  title: string;
  description?: string;
  startAt?: string;
  endAt?: string;
  format?: EventFormat;
  city?: string;
  district?: string;
  address?: string;
  isLivestream?: boolean;
  streamPrice?: number | string | null;
  ticketMode?: EventTicketMode | string;
  coverImageFileId?: string;
  coverImageUrl?: string;
  organiserUserId?: string;
  creative_names?: string | string[];

  /**
   * Ticket options may still exist for event attendance,
   * but they must NOT decide livestream watch payment.
   */
  ticketOptions?: Array<{
    id?: string;
    name?: string;
    price?: string | number;
    currency?: string;
    seatsLimit?: number;
    seatsSold?: number;
  }>;

  livestream?: {
    id: string;
    eventId?: string;
    muxLiveStreamId?: string;
    status?: string;
    appStatus?: string;
    playbackPolicy?: string;
    playbackIds?: Array<{
      id: string;
      policy: string;
    }>;
    payment?: {
      hasPaid?: boolean;
      status?: string | null;
      paymentId?: string | null;
    };
    ingest?: {
      playbackId?: string;
    };
  };
};

export async function getPublicEventById(
  eventId: string,
  privateLinkToken?: string
) {
  const query = privateLinkToken
    ? `?token=${encodeURIComponent(privateLinkToken)}`
    : "";

  const response = await fetch(`${API_BASE_URL}/v1/events/${eventId}${query}`, {
    method: "GET",
    headers: {
      accept: "application/json",
    },
    cache: "no-store",
  });

  let payload: any = null;

  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new Error(
      payload?.message ||
      payload?.error ||
      `Could not load event. Status ${response.status}`
    );
  }

  return payload?.data || payload;
}

export type StreamWatchPayment = {
  hasPaid: boolean;
  status: string | null;
  paymentId: string | null;
};

export type StreamWatchResponse = {
  isLive: boolean;
  playbackPolicy: "signed" | "public" | string;
  playbackUrl?: string | null;
  payment?: StreamWatchPayment;
};

export async function getStreamWatchAccess(streamId: string) {
  const token = getAuthToken();

  const response = await fetch(
    `${API_BASE_URL}/v1/events/streams/${streamId}/watch`,
    {
      method: "GET",
      headers: {
        accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      cache: "no-store",
    }
  );

  let payload: any = null;

  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new Error(
      payload?.message ||
      payload?.error ||
      `Could not check stream access. Status ${response.status}`
    );
  }

  return (payload?.data || payload) as StreamWatchResponse;
}
export async function getVideosOnDemand(params?: {
  page?: number;
  limit?: number;
  status?: string;
}) {
  const token = getAuthToken();
  const response = await axios.get(`${API_BASE_URL}/v1/events/videos/all`, {
    params: {
      page: params?.page ?? 1,
      limit: params?.limit ?? 60,
      status: params?.status,
    },
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return unwrap<any>(response);
}


export async function getRecordedLivestreamAsset(id: string) {
  return apiClient.get(`/events/assets/${id}`);
}
