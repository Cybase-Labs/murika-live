'use client'
import { API_BASE_URL } from '@/config/api';

import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react'
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import Image from 'next/image'
import Link from 'next/link'
import {
  Calendar, MapPin, Users, Plus, Loader2,
  Edit2, Trash2, X, AlertTriangle,
  CheckCircle, Clock, Eye, EyeOff, Globe, Lock, Radio, Copy, ExternalLink, MonitorUp, Mic, Camera, Smartphone, CircleOff, Volume2, Sparkles, ShieldCheck, Zap
} from 'lucide-react'
import { format } from 'date-fns'
import { getStreamUrl } from '@/utils/fileStreaming'
import { getLivestreamEventInfo, updateEvent } from '@/services/events'
import { isViewerEventOwner } from '@/lib/eventOwnership'
import { isLivestreamLive } from '@/lib/livestreamStatus'
import Modal from '@/components/ui/Modal'

const EVENTS_PAGE_SIZE = 8
// ─── API helpers ─────────────────────────────────────────────────────────────

const getAuthToken = (): string | null =>
  (typeof window !== 'undefined' &&
    (localStorage.getItem('authToken') || sessionStorage.getItem('authToken'))) || null

const fetchMyEvents = async ({ pageParam = 1, queryKey }: any) => {
  const [, , filters] = queryKey
  const token = getAuthToken()
  const params = new URLSearchParams({
    page: String(pageParam),
    limit: String(EVENTS_PAGE_SIZE),
    ...(filters.search ? { search: filters.search } : {}),
    ...(filters.sortBy ? { sortBy: filters.sortBy } : {}),
    sortOrder: filters.sortOrder || 'DESC',
  })

  const res = await fetch(`${API_BASE_URL}/v1/events/my-events?${params}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  })
  if (!res.ok) throw new Error('Failed to fetch my events')
  const data = await res.json()
  // normalise various shapes the API might return
  const events: any[] = data?.data?.events ?? data?.events ?? data?.data ?? []
  const total: number = data?.data?.total ?? data?.total ?? events.length
  const hasMore: boolean =
    data?.data?.hasMore ?? data?.hasMore ?? pageParam * EVENTS_PAGE_SIZE < total
  return { events, total, hasMore, page: pageParam }
}

const deleteEvent = async (eventId: string) => {
  const token = getAuthToken()
  const res = await fetch(`${API_BASE_URL}/v1/events/${eventId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error('Failed to delete event')
  return res.json()
}

const extractErrorMessage = (err: unknown): string => {
  if (!err) return 'An unexpected error occurred.'
  if (typeof err === 'string') return err
  if (err instanceof Error) return err.message
  const responseData = (err as any)?.response?.data
  const message = responseData?.message ?? responseData?.error ?? responseData?.detail ?? (err as any)?.message
  if (typeof message === 'string') return message
  return 'An unexpected error occurred.'
}



// ─── Sub-components ───────────────────────────────────────────────────────────

interface DeleteModalProps {
  eventTitle: string
  isDeleting: boolean
  onConfirm: () => void
  onCancel: () => void
}

function DeleteModal({ eventTitle, isDeleting, onConfirm, onCancel }: DeleteModalProps) {
  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xl animate-in fade-in duration-300">
      <div className="relative overflow-hidden bg-slate-900 border border-white/10 rounded-[32px] shadow-[0_32px_120px_rgba(0,0,0,0.5)] max-w-md w-full p-8 animate-in zoom-in-95 duration-300">
        <div className="absolute -top-24 -right-24 h-48 w-48 rounded-full bg-red-500/10 blur-[80px]" />

        <div className="relative flex flex-col items-center text-center space-y-6">
          <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center ring-1 ring-red-500/20">
            <Trash2 className="w-10 h-10 text-red-500 animate-pulse" />
          </div>

          <div className="space-y-3">
            <h2 className="text-3xl font-blocklyn text-white tracking-tight uppercase leading-none">Confirm <span className="text-red-500 italic">Delete</span></h2>
            <p className="text-sm text-white/40 leading-relaxed">
              Are you sure you want to remove <span className="text-white font-bold italic">"{eventTitle}"</span>? This action is permanent and cannot be reversed.
            </p>
          </div>
        </div>

        <div className="relative mt-10 grid grid-cols-2 gap-4">
          <button
            onClick={onCancel}
            disabled={isDeleting}
            className="px-6 py-4 bg-white/5 border border-white/10 text-white/50 rounded-2xl hover:bg-white hover:text-black transition-all font-black uppercase tracking-widest text-[10px] disabled:opacity-30"
          >
            Go Back
          </button>
          <button
            onClick={onConfirm}
            disabled={isDeleting}
            className="px-6 py-4 bg-red-600 text-white rounded-2xl hover:bg-red-700 transition-all font-black uppercase tracking-widest text-[10px] disabled:opacity-30 shadow-xl shadow-red-600/20 flex items-center justify-center gap-2 group active:scale-95"
          >
            {isDeleting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              'Confirm'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

interface GoLiveModalProps {
  event: any
  onClose: () => void
}

function GoLiveControlRoom({ event, onClose }: GoLiveModalProps) {
  const [info, setInfo] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [copiedField, setCopiedField] = useState<string | null>(null)

  useEffect(() => {
    const fetchInfo = async () => {
      try {
        const eventId = event?.id || event?.eventId || event?._id
        if (!eventId) throw new Error('Invalid event selection.')
        const data = await getLivestreamEventInfo(eventId)
        setInfo(data)
      } catch (err: any) {
        setError(extractErrorMessage(err))
      } finally {
        setIsLoading(false)
      }
    }
    fetchInfo()
  }, [event])

  const copyToClipboard = (text: string, field: string) => {
    if (!text) return
    navigator.clipboard.writeText(text)
    setCopiedField(field)
    setTimeout(() => setCopiedField(null), 2000)
  }

  const renderField = (label: string, value: string, fieldId: string) => (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">{label}</label>
        {copiedField === fieldId && (
          <span className="text-[10px] font-black text-primary animate-in fade-in slide-in-from-right-2">COPIED!</span>
        )}
      </div>
      <div className="flex items-center gap-3">
        <div className="flex-1 bg-white border border-rose-100 rounded-2xl px-5 py-4 font-mono text-xs text-slate-700 break-all select-all shadow-sm">
          {value || 'Not available'}
        </div>
        <button
          onClick={() => copyToClipboard(value, fieldId)}
          className={`p-4 rounded-2xl transition-all duration-300 ${copiedField === fieldId ? 'bg-primary text-white' : 'bg-white border border-rose-100 text-slate-500 hover:border-primary/30 hover:text-primary'}`}
          title="Copy"
        >
          {copiedField === fieldId ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        </button>
      </div>
    </div>
  )

  const rtmpUrl = info?.livestream?.ingest?.rtmp?.url || info?.livestream?.rtmpUrl
  const streamKey = info?.livestream?.ingest?.rtmp?.streamKey || info?.livestream?.streamKey

  return (
    <div className="relative overflow-hidden rounded-[40px] bg-white animate-in fade-in zoom-in-95 duration-500">
      <div className="absolute -top-40 -left-24 h-80 w-80 rounded-full bg-rose-50/50" />
      <div className="absolute -bottom-36 -right-20 h-72 w-72 rounded-full bg-rose-50/50" />

      <div className="relative flex flex-col max-h-[90vh]">
        <div className="p-4 md:p-6 shrink-0">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-3">
              <h3 className="text-3xl md:text-4xl font-blocklyn tracking-tight uppercase leading-none">
                Stream <span className="text-primary">Credentials</span>
              </h3>
              <p className="text-sm font-medium text-slate-600 max-w-2xl leading-relaxed">
                Connect your external encoder (OBS, vMix, etc.) to broadcast <span className="text-slate-900 font-bold">"{event.title}"</span>.
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
          {isLoading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-4">
              <div className="relative h-14 w-14">
                <div className="absolute inset-0 rounded-full border-4 border-primary/20" />
                <div className="absolute inset-0 rounded-full border-4 border-primary border-t-transparent animate-spin" />
              </div>
              <p className="text-[11px] font-black uppercase tracking-widest text-slate-500">Generating secure credentials...</p>
            </div>
          ) : error ? (
            <div className="rounded-[28px] bg-white border border-primary/20 p-8 text-center space-y-4 shadow-sm">
              <AlertTriangle className="h-11 w-11 text-primary mx-auto" />
              <p className="text-sm font-bold text-primary/90">{error}</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="rounded-[2rem] border border-rose-100 bg-white/60 backdrop-blur-sm p-6 shadow-sm space-y-5">
                {renderField('RTMP Server URL', rtmpUrl || '', 'rtmp')}
                {renderField('Stream Key (Keep Private)', streamKey || '', 'key')}
              </div>
            </div>
          )}
        </div>

        <div className="p-6 md:p-8 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-8 py-4 rounded-[1.2rem] bg-primary text-[11px] font-black uppercase tracking-widest text-white hover:bg-primary/90 transition-all hover:scale-[1.02] active:scale-95 shadow-xl shadow-primary/20"
          >
            Close & Return
          </button>
        </div>
      </div>
    </div>
  )
}

// Status badge colours
const statusConfig: Record<string, { label: string; classes: string; icon: React.ReactNode }> = {
  DRAFT: {
    label: 'Draft',
    classes: 'bg-gray-100 text-gray-600',
    icon: <Clock className="w-3 h-3" />,
  },
  PUBLISHED: {
    label: 'Published',
    classes: 'bg-green-100 text-green-700',
    icon: <CheckCircle className="w-3 h-3" />,
  },
  CLOSED: {
    label: 'Closed',
    classes: 'bg-blue-100 text-blue-700',
    icon: <Clock className="w-3 h-3" />,
  },
  SUBMITTED: {
    label: 'Submitted',
    classes: 'bg-yellow-100 text-yellow-700',
    icon: <Clock className="w-3 h-3" />,
  },
  REJECTED: {
    label: 'Rejected',
    classes: 'bg-red-100 text-red-700',
    icon: <X className="w-3 h-3" />,
  },
  CANCELLED: {
    label: 'Cancelled',
    classes: 'bg-red-100 text-red-700',
    icon: <X className="w-3 h-3" />,
  },
  COMPLETED: {
    label: 'Completed',
    classes: 'bg-blue-100 text-blue-700',
    icon: <CheckCircle className="w-3 h-3" />,
  },
}

// ─── Main component ───────────────────────────────────────────────────────────

interface MyEventsTabProps {
  profileId: string
  locale: string
  canHostEvents: boolean
}

export default function MyEventsTab({ profileId, locale, canHostEvents }: MyEventsTabProps) {
  const queryClient = useQueryClient()

  const [filters, setFilters] = useState({ search: '', sortBy: 'startAt', sortOrder: 'DESC' })
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null)
  const [goLiveTarget, setGoLiveTarget] = useState<any | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useInfiniteQuery({
    queryKey: ['myEvents', profileId, filters],
    queryFn: fetchMyEvents,
    getNextPageParam: (lastPage: any) => (lastPage.hasMore ? lastPage.page + 1 : undefined),
    initialPageParam: 1,
    staleTime: 30_000,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    refetchInterval: 15_000,
  })

  const events = useMemo(
    () => (data?.pages ?? []).flatMap((p: any) => p.events),
    [data]
  )

  const handleDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    setDeleteError(null)
    try {
      await deleteEvent(deleteTarget.id)
      queryClient.invalidateQueries({ queryKey: ['myEvents'] })
      queryClient.invalidateQueries({ queryKey: ['myEventStats'] })
      setSuccessMsg(`"${deleteTarget.title}" has been deleted.`)
      setDeleteTarget(null)
      setTimeout(() => setSuccessMsg(null), 3000)
    } catch (err: any) {
      setDeleteError(err?.message || 'Failed to delete event. Please try again.')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleToggleEventStatus = async (event: any) => {
    const current = String(event?.status || '').toUpperCase()
    const nextStatus =
      current === 'PUBLISHED' ? 'DRAFT' : current === 'DRAFT' || current === 'CLOSED' ? 'PUBLISHED' : null
    if (!nextStatus || statusUpdatingId) return

    if (nextStatus === 'PUBLISHED') {
      const deadline = event.endAt || event.startAt
      if (deadline && new Date(deadline).getTime() <= Date.now()) {
        setDeleteError('Update the event end time to the future before publishing it again.')
        return
      }
    }

    setDeleteError(null)
    setStatusUpdatingId(event.id)
    try {
      await updateEvent(event.id, { status: nextStatus })
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['myEvents'] }),
        queryClient.invalidateQueries({ queryKey: ['myEventStats'] }),
        queryClient.invalidateQueries({ queryKey: ['creative-events'] }),
        queryClient.invalidateQueries({ queryKey: ['creative-event-list'] }),
      ])
      setSuccessMsg(
        nextStatus === 'PUBLISHED'
          ? `"${event.title}" has been published.`
          : `"${event.title}" has been unpublished.`
      )
      setTimeout(() => setSuccessMsg(null), 3000)
    } catch (err: unknown) {
      setDeleteError(extractErrorMessage(err))
    } finally {
      setStatusUpdatingId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* ── Top bar and Content ────────────────────────────────────────────────── */}
      {!goLiveTarget && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
            <input
              type="text"
              placeholder="Search my events…"
              value={filters.search}
              onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
              className="w-full sm:w-72 px-5 py-3 bg-white border border-gray-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            {canHostEvents && (
              <Link href={`/${locale}/events/create`}>
                <button className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-2xl text-sm font-black uppercase tracking-[0.2em] shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all whitespace-nowrap">
                  <Plus className="w-4 h-4" />
                  Create Event
                </button>
              </Link>
            )}
          </div>

          {/* Success toast */}
          {successMsg && (
            <div className="flex items-center gap-3 px-6 py-4 bg-green-500/10 border border-green-500/20 rounded-[2rem] text-green-400 text-xs font-bold backdrop-blur-xl animate-in slide-in-from-top-4 duration-500">
              <div className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
              {successMsg}
            </div>
          )}

          {/* ── Error toast ──────────────────────────────────────────────────────── */}
          {deleteError && (
            <div className="flex items-center gap-4 px-6 py-4 bg-red-500/10 border border-red-500/20 rounded-[2rem] text-red-400 text-xs font-bold backdrop-blur-xl animate-in slide-in-from-top-4 duration-500">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <p className="flex-1">{deleteError}</p>
              <button onClick={() => setDeleteError(null)} className="ml-auto p-2 rounded-full hover:bg-white/10 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ── Loading ──────────────────────────────────────────────────────────── */}
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="animate-pulse rounded-2xl overflow-hidden bg-gray-100">
                  <div className="h-48 bg-gray-200" />
                  <div className="p-4 space-y-3">
                    <div className="h-4 bg-gray-200 rounded w-3/4" />
                    <div className="h-3 bg-gray-200 rounded w-1/2" />
                    <div className="h-3 bg-gray-200 rounded w-2/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : events.length === 0 ? (
            /* ── Empty state ──────────────────────────────────────────────────── */
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-pink-100 to-rose-100 flex items-center justify-center mb-5">
                <Calendar className="w-10 h-10 text-[#d81440]" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">No events yet</h3>
              <p className="text-sm text-gray-500 mb-6 max-w-xs">
                {canHostEvents
                  ? "You haven't created any events yet. Start by creating your first event!"
                  : "No events have been created yet."}
              </p>
              {canHostEvents && (
                <Link href={`/${locale}/events/create`}>
                  <button className="flex items-center gap-2 px-6 py-3 bg-[#d81440] text-white rounded-xl font-semibold hover:bg-primary transition-colors">
                    <Plus className="w-4 h-4" />
                    Create Your First Event
                  </button>
                </Link>
              )}
            </div>
          ) : (
            /* ── Event grid ───────────────────────────────────────────────────── */
            <div className="space-y-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {events.map((event: any) => {
                  const coverUrl = event.coverImageFileId
                    ? getStreamUrl(event.coverImageFileId)
                    : event.coverImageUrl || null

                  const rawEventStatus = String(event.status || '').toUpperCase()
                  const status = statusConfig[rawEventStatus] ?? statusConfig.DRAFT

                  return (
                    <div key={event.id} className="group relative rounded-2xl overflow-hidden bg-white border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200">
                      {/* Cover image */}
                      <div className="relative h-48 bg-gradient-to-br from-pink-200 to-rose-300 overflow-hidden">
                        {coverUrl ? (
                          <>
                            <Image
                              src={coverUrl}
                              alt={event.title}
                              fill
                              className="object-cover transition-transform duration-300 group-hover:scale-105"
                              unoptimized
                            />
                            <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/60 to-transparent" />
                          </>
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Calendar className="w-14 h-14 text-white/40" />
                          </div>
                        )}

                        {/* Status badge */}
                        <div className={`absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${status.classes}`}>
                          {status.icon}
                          {status.label}
                        </div>

                        {/* Ticket mode badge */}
                        <div className={`absolute top-3 right-2 px-2.5 py-1 rounded-full text-xs font-bold ${event.ticketMode === 'FREE'
                          ? 'bg-primary text-white'
                          : 'bg-amber-500/90 text-white'
                          }`}>
                          {event.ticketMode === 'FREE' ? 'Free' : 'Paid'}
                        </div>

                        {/* button if the event is live */}
                        {isLivestreamLive(event?.livestream) && (
                          <button className="bg-red-500 absolute top-3 right-16 text-white px-2 py-1 rounded-xl text-xs font-bold">
                            LIVE
                          </button>
                        )}

                        {/* ─── Hover action buttons ──────────────────────────── */}
                        <div className="absolute top-2 right-2 flex flex-col gap-1.5 opacity-0 group-hover:opacity-100 transition-all duration-200 translate-x-2 group-hover:translate-x-0">
                          {isViewerEventOwner(event) && (
                            <>
                              {/* Edit */}
                              <Link href={`/${locale}/events/${event.id}/edit`}>
                                <button
                                  title="Edit event"
                                  className="w-8 h-8 rounded-full bg-white/95 backdrop-blur-sm shadow-lg flex items-center justify-center hover:bg-blue-50 hover:text-blue-600 transition-colors text-gray-600"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                              </Link>

                              {['DRAFT', 'PUBLISHED', 'CLOSED'].includes(rawEventStatus) && (
                                <button
                                  title={rawEventStatus === 'PUBLISHED' ? 'Unpublish event' : 'Publish event'}
                                  disabled={statusUpdatingId === event.id}
                                  onClick={(e) => {
                                    e.preventDefault()
                                    void handleToggleEventStatus(event)
                                  }}
                                  className="w-8 h-8 rounded-full bg-white/95 backdrop-blur-sm shadow-lg flex items-center justify-center hover:bg-emerald-50 hover:text-emerald-600 transition-colors text-gray-600 disabled:opacity-50"
                                >
                                  {statusUpdatingId === event.id ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : rawEventStatus === 'PUBLISHED' ? (
                                    <EyeOff className="w-3.5 h-3.5" />
                                  ) : (
                                    <CheckCircle className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              )}

                              {/* Delete */}
                              <button
                                title="Delete event"
                                onClick={(e) => {
                                  e.preventDefault()
                                  setDeleteTarget({ id: event.id, title: event.title })
                                }}
                                className="w-8 h-8 rounded-full bg-white/95 backdrop-blur-sm shadow-lg flex items-center justify-center hover:bg-red-50 hover:text-red-600 transition-colors text-gray-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}

                          {/* View */}
                          <Link href={`/${locale}/events/${event.id}`}>
                            <button
                              title="View event"
                              className="w-8 h-8 rounded-full bg-white/95 backdrop-blur-sm shadow-lg flex items-center justify-center hover:bg-gray-100 transition-colors text-gray-600"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          </Link>

                          {/* Go Live */}
                          {event.isLivestream && isViewerEventOwner(event) && (
                            <button
                              title="Go Live"
                              onClick={(e) => {
                                e.preventDefault()
                                setGoLiveTarget(event)
                              }}
                              className="w-8 h-8 rounded-full bg-primary text-white shadow-lg flex items-center justify-center hover:bg-primary/90 hover:scale-110 transition-all"
                            >
                              <Radio className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Card body */}
                      <div className="p-4">
                        <h2 className="font-semibold text-gray-900 mb-2 line-clamp-1 group-hover:text-[#d81440] uppercase tracking-wider transition-colors">
                          {event.title}
                        </h2>

                        <div className="space-y-1.5 text-xs text-gray-500">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-[#d81440]" />
                            <span className="font-medium text-gray-700">
                              {format(new Date(event.startAt), 'MMM dd, yyyy · HH:mm')}
                            </span>
                          </div>

                          {(event.city || event.district) && (
                            <div className="flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-gray-400" />
                              <span className="truncate">
                                {[event.city, event.district].filter(Boolean).join(', ')}
                              </span>
                            </div>
                          )}

                          <div className="flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-gray-400" />
                            <span>
                              {event.registrationsCount ?? 0} / {event.capacity ?? '∞'} registered
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {event.visibility === 'PUBLIC' ? (
                              <Globe className="w-3.5 h-3.5 text-gray-400" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-gray-400" />
                            )}
                            <span className="capitalize">{(event.visibility ?? 'PUBLIC').toLowerCase()}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Load more */}
              {hasNextPage && (
                <div className="flex justify-center pt-8">
                  <button
                    onClick={() => fetchNextPage()}
                    disabled={isFetchingNextPage}
                    className="px-10 py-4 bg-white border border-secondary/5 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] text-secondary hover:bg-secondary/[0.02] hover:border-primary/20 transition-all disabled:opacity-50 shadow-sm flex items-center gap-3"
                  >
                    {isFetchingNextPage ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                        Syncing...
                      </>
                    ) : (
                      'Discover More Events'
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── Delete confirmation modal ─────────────────────────────────────────── */}
      {deleteTarget && (
        <DeleteModal
          eventTitle={deleteTarget.title}
          isDeleting={isDeleting}
          onConfirm={handleDelete}
          onCancel={() => {
            setDeleteTarget(null)
            setDeleteError(null)
          }}
        />
      )}

      {/* ── Go Live Control Room (Modal) ────────────────────────────────────── */}
      <Modal
        isOpen={Boolean(goLiveTarget)}
        onClose={() => setGoLiveTarget(null)}
        size="xl"
        panelClassName="!bg-transparent shadow-none"
        contentClassName="p-0"
        closeButtonOutside
      >
        {goLiveTarget && (
          <GoLiveControlRoom
            event={goLiveTarget}
            onClose={() => setGoLiveTarget(null)}
          />
        )}
      </Modal>
    </div>
  )
}