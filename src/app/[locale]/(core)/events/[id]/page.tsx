'use client'
import { API_BASE_URL } from '@/config/api';

import React, { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams, useRouter } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowLeft, Calendar, MapPin, Users, Clock, Video, Globe,
  Ticket, Edit2, Trash2, Ban, UserPlus, Download, Loader2,
  Share2, CalendarPlus,
  X
} from 'lucide-react'
import LoginModal from '@/components/auth/LoginModal'
import { withAuth } from '@/hoc/withAuth'
import { getAuthToken } from '@/services/auth'
import { getEventById, registerForEvent, externalRegisterForEvent, deleteEvent, cancelEvent } from '@/services/events'
import { isViewerEventOwner } from '@/lib/eventOwnership'
import { formatCurrencyAmount } from '@/lib/currency'
import { getCurrentUserProfile } from '@/services/profile'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import { CardsGridSkeleton, EventGridSkeleton } from '@/components/common/skeleton'
import { getStreamUrl } from '@/utils/fileStreaming'

const getEventCoverStreamUrl = (fileId?: string | null): string | null => {
  if (!fileId) return null
  if (API_BASE_URL) return `${API_BASE_URL}/v1/files/stream/id/${fileId}`
  return `/api/v1/files/stream/id/${fileId}`
}

function EventDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const locale = useLocale()
  const t = useTranslations('landing')
  const queryClient = useQueryClient()
  const eventId = params.id as string

  const [showRegisterModal, setShowRegisterModal] = useState(false)
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [registerData, setRegisterData] = useState({
    attendeeName: '',
    attendeeEmail: '',
    attendeePhone: '',
  })

  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showCancelModal, setShowCancelModal] = useState(false)

  const { data: event, isLoading } = useQuery({
    queryKey: ['event', eventId],
    queryFn: () => getEventById(eventId),
  })

  const { data: currentUser } = useQuery({
    queryKey: ['currentUser'],
    queryFn: getCurrentUserProfile,
  })

  const registerMutation = useMutation({
    mutationFn: (data: any) => registerForEvent(eventId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['event', eventId] })
      setShowRegisterModal(false)
      setRegisterData({ attendeeName: '', attendeeEmail: '', attendeePhone: '' })
      toast.success(t('eventsRegisterSuccess'))
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || t('eventsRegisterFail'))
    }
  })

  const deleteMutation = useMutation({
    mutationFn: () => deleteEvent(eventId),
    onSuccess: () => {
      toast.success(t('eventsDeleteSuccess'))
      router.push(`/${locale}/events`)
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || t('eventsDeleteFail'))
    }
  })

  const cancelMutation = useMutation({
    mutationFn: () => cancelEvent(eventId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['event', eventId] })
      toast.success(t('eventsCancelSuccess'))
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || t('eventsCancelFail'))
    }
  })

  const externalRegisterMutation = useMutation({
    mutationFn: async ({ eventId, link }: { eventId: string; link: string }) => {
      await externalRegisterForEvent(eventId)
      return link
    },
    onSuccess: (link) => {
      queryClient.invalidateQueries({ queryKey: ['event', eventId] })
      window.open(link, '_blank', 'noopener,noreferrer')
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || t('eventsRegisterFail'))
    },
  })

  const handleRegister = () => {
    // if (!currentUser?.data?.id) {
    //   toast.error(t('eventsLoginToRegister'))
    //   return
    // }

    registerMutation.mutate({
      userId: currentUser?.data.id,
      ...registerData
    })
  }

  const handleRegisterClick = () => {
    const token = getAuthToken()
    if (!token) {
      if (typeof window !== 'undefined') {
        const redirectUrl = `/${locale}/events/${eventId}`
        localStorage.setItem('eventRegisterRedirect', redirectUrl)
        const externalRegistrationLink = event?.externalRegistrationLink?.trim()
        const hasNoExternalLink = !externalRegistrationLink
        if (hasNoExternalLink) {
          localStorage.setItem('eventRegisterOpenModal', eventId)
        } else {
          const normalizedLink = /^https?:\/\//i.test(externalRegistrationLink)
            ? externalRegistrationLink
            : `https://${externalRegistrationLink}`
          localStorage.setItem('eventRegisterExternalLink', normalizedLink)
        }
      }
      setShowLoginModal(true)
      return
    }

    const externalRegistrationLink = event?.externalRegistrationLink?.trim()
    if (!externalRegistrationLink) {
      setShowRegisterModal(true)
      return
    }

    const normalizedLink = /^https?:\/\//i.test(externalRegistrationLink)
      ? externalRegistrationLink
      : `https://${externalRegistrationLink}`
    externalRegisterMutation.mutate({ eventId, link: normalizedLink })
  }

  const handleLoginSuccess = () => {
    setShowLoginModal(false)
    if (typeof window === 'undefined') return
    const redirectUrl = localStorage.getItem('eventRegisterRedirect')
    localStorage.removeItem('eventRegisterRedirect')
    const openModalForEvent = localStorage.getItem('eventRegisterOpenModal')

    if (openModalForEvent === eventId) {
      localStorage.removeItem('eventRegisterOpenModal')
      setShowRegisterModal(true)
      return
    }

    if (redirectUrl) {
      const externalLink = localStorage.getItem('eventRegisterExternalLink')
      if (externalLink) {
        localStorage.removeItem('eventRegisterExternalLink')
        externalRegisterMutation.mutate({ eventId, link: externalLink })
      } else {
        router.push(redirectUrl)
      }
    }
  }

  useEffect(() => {
    if (typeof window === 'undefined') return
    const openModalForEvent = localStorage.getItem('eventRegisterOpenModal')
    if (openModalForEvent === eventId) {
      localStorage.removeItem('eventRegisterOpenModal')
      setShowRegisterModal(true)
    }
  }, [eventId])

  const handleDelete = () => {
    setShowDeleteModal(true)
  }

  const handleCancel = () => {
    setShowCancelModal(true)
  }

  const executeDelete = () => {
    deleteMutation.mutate()
    setShowDeleteModal(false)
  }

  const executeCancel = () => {
    cancelMutation.mutate()
    setShowCancelModal(false)
  }

  const addToCalendar = () => {
    if (!event) return

    const startDate = new Date(event.startAt)
    const endDate = new Date(event.endAt)

    const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
DTSTART:${startDate.toISOString().replace(/[-:]/g, '').split('.')[0]}Z
DTEND:${endDate.toISOString().replace(/[-:]/g, '').split('.')[0]}Z
SUMMARY:${event.title}
DESCRIPTION:${event.description}
LOCATION:${event.location || event.onlineLink || ''}
END:VEVENT
END:VCALENDAR`

    const blob = new Blob([icsContent], { type: 'text/calendar' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${event.title}.ics`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success(t('eventsAddedToCalendar'))
  }

  const shareEvent = () => {
    const url = window.location.href
    if (navigator.share) {
      navigator.share({
        title: event?.title,
        text: event?.description,
        url: url,
      })
    } else {
      navigator.clipboard.writeText(url)
      toast.success(t('eventsLinkCopied'))
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="px-4 md:px-8 lg:px-16 py-8">
          <div className="max-w-7xl mx-auto">
            <EventGridSkeleton />
          </div>
        </div>
      </div>
    )
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="px-4 md:px-8 lg:px-16 py-8">
          <div className="max-w-7xl mx-auto">
            <div className="max-w-4xl mx-auto py-20 text-center">
              <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">{t('eventsNotFound')}</h2>
              <Link href={`/${locale}/events`} className="text-primary hover:underline">
                {t('eventsBackToEvents')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const isOwner = isViewerEventOwner(event as any);
  const storedRole = typeof window !== 'undefined' ? localStorage.getItem('userRole') : null;
  const isAdmin = storedRole === 'ADMIN'
  const canEdit = isOwner
  const canDelete = isOwner || isAdmin
  const canCancel = isOwner

  const getFormatIcon = (format: string) => {
    switch (format) {
      case 'VIRTUAL': return <Video className="w-5 h-5" />
      case 'HYBRID': return <Globe className="w-5 h-5" />
      default: return <MapPin className="w-5 h-5" />
    }
  }

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'CANCELLED':
        return <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-lg font-medium">{t('eventsStatusCancelled')}</span>
      case 'DRAFT':
        return <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-lg font-medium">{t('eventsStatusDraft')}</span>
      case 'PUBLISHED':
        return <span className="px-3 py-1 bg-[#ffd9e4] text-[#b51036] rounded-full text-lg font-medium">{t('eventsStatusPublished')}</span>
      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-white relative">
      <div className="px-4 md:px-8 lg:px-16 py-8">
        <div className="max-w-7xl mx-auto">
          {/* Back Button */}
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
          >
            <ArrowLeft className="w-5 h-5" />
            {t('eventsBack')}
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Cover Image */}
              <div className="relative h-96 rounded-2xl overflow-hidden bg-gradient-to-br from-[#ff5c86] to-pink-500">
                {(() => {
                  const eventStreamUrl = getEventCoverStreamUrl(event.coverImageFileId) || (event.coverImageFileId ? getStreamUrl(event.coverImageFileId) : null)
                  const eventImageSrc = eventStreamUrl || event.coverImageUrl || ''
                  return eventImageSrc ? (
                    <Image
                      src={eventImageSrc}
                      alt={event.title}
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Calendar className="w-24 h-24 text-white/50" />
                    </div>
                  )
                })()}

                {/* Action Buttons Overlay */}
                <div className="absolute top-4 right-4 flex gap-2">
                  <button
                    onClick={shareEvent}
                    className="p-3 bg-white/90 backdrop-blur-sm rounded-lg hover:bg-white transition-colors"
                    title={t('eventsShare')}
                  >
                    <Share2 className="w-5 h-5 text-gray-700" />
                  </button>
                  <button
                    onClick={addToCalendar}
                    className="p-3 bg-white/90 backdrop-blur-sm rounded-lg hover:bg-white transition-colors"
                    title={t('eventsAddToCalendar')}
                  >
                    <CalendarPlus className="w-5 h-5 text-gray-700" />
                  </button>
                </div>
              </div>

              {/* Event Info */}
              <div className="bg-white rounded-2xl shadow-sm p-8">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h1 className="uppercase text-[20px] md:text-[24px] text-gray-900 mb-4 leading-tight" style={{ fontFamily: 'var(--font-body)' }}>
                      {event.title}
                    </h1>
                    <div className="flex items-center gap-2">
                      {getStatusBadge(event.status)}
                    </div>
                  </div>

                  {/* Owner Actions */}
                  {(canEdit || canDelete || canCancel) && (
                    <div className="flex gap-2">
                      {canEdit && (
                        <Link href={`/${locale}/events/${event.id}/edit`}>
                          <button className="p-2 hover:bg-[#fff0f4] rounded-lg transition-colors text-[#d81440]">
                            <Edit2 className="w-5 h-5" />
                          </button>
                        </Link>
                      )}
                      {canCancel && event.status !== 'CANCELLED' && (
                        <button
                          onClick={handleCancel}
                          className="p-2 hover:bg-gray-50 rounded-lg transition-colors text-gray-600"
                        >
                          <Ban className="w-5 h-5" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          onClick={handleDelete}
                          className="p-2 hover:bg-red-50 rounded-lg transition-colors text-red-600"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Description */}
                <p className="text-gray-700 leading-relaxed mb-6 text-lg">
                  {event.description}
                </p>

                {/* Disciplines */}
                {event.disciplines && event.disciplines.length > 0 && (
                  <div className="border-t border-gray-200 pt-6 mt-6">
                    <p className="font-semibold text-gray-900 mb-3">{t('eventsDisciplines')}</p>
                    <div className="flex flex-wrap gap-2">
                      {event.disciplines.map((discipline, index) => (
                        <span
                          key={index}
                          className="px-3 py-1 bg-[#ffd9e4] text-primary rounded-full"
                        >
                          {discipline}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Registration Card */}
              {!isOwner && !isAdmin && event.status !== 'CANCELLED' && (
                <div className="bg-white rounded-2xl shadow-sm p-6">
                  {/* <p className="font-bold text-gray-900 mb-4">{t('eventsRegisterForEvent')}</p> */}

                  {event.ticketMode === 'PAID' && event.ticketOptions && event.ticketOptions.length > 0 && (
                    <div className="space-y-3 mb-4">
                      {event.ticketOptions.map((option, index) => (
                        <div key={index} className="p-3 border border-gray-200 rounded-lg">
                          <div className="flex justify-between items-start mb-1">
                            <p className="font-medium text-gray-900">{option.name}</p>
                            <p className="font-bold text-primary">{formatCurrencyAmount(option.price, option.currency)}</p>
                          </div>
                          <p className="text-xs text-gray-600">{option.seatsLimit} {t('eventsSeatsAvailable')}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    onClick={handleRegisterClick}
                    disabled={externalRegisterMutation.isPending}
                    className="w-full py-3 bg-[#d81440] text-white rounded-xl hover:bg-primary transition-colors font-medium flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {externalRegisterMutation.isPending ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <UserPlus className="w-5 h-5" />
                    )}
                    {t('eventsLearnMore')}
                  </button>
                </div>
              )}

              {/* Key Details */}
              <div className="bg-white rounded-2xl shadow-sm p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <Calendar className="w-5 h-5 text-primary mt-0.5" />
                  <div>
                    <p className="font-medium text-gray-900 text-lg">
                      {format(new Date(event.startAt), 'EEEE, MMMM dd, yyyy')}
                    </p>
                    <p className="text-lg text-gray-600">
                      {format(new Date(event.startAt), 'HH:mm')} - {format(new Date(event.endAt), 'HH:mm')}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 text-lg">
                  {getFormatIcon(event.format)}
                  <div>
                    <p className="font-medium text-gray-900">{t(`eventsFormat_${event.format}`)}</p>
                    {event.format !== 'VIRTUAL' && event.location && (
                      <p className="text-lg text-gray-600">{event.location}</p>
                    )}
                    {(event.format === 'VIRTUAL' || event.format === 'HYBRID') && event.onlineLink && (
                      <a
                        href={event.onlineLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-lg text-primary hover:underline"
                      >
                        {t('eventsJoinOnline')}
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Users className="w-5 h-5 text-primary" />
                  <div>
                    <p className="font-medium text-gray-900 text-lg">
                      {event.registrationsCount || 0} / {event.capacity} {t('eventsRegistered')}
                    </p>
                    <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                      <div
                        className="bg-primary h-2 rounded-full transition-all"
                        style={{ width: `${((event.registrationsCount || 0) / event.capacity) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Ticket className="w-5 h-5 text-primary" />
                  <p className="font-medium text-gray-900 text-lg">
                    {event.ticketMode === 'FREE' && t('eventsFreeEvent')}
                  </p>
                  {event.ticketMode === 'PAID' && event.ticketOptions && event.ticketOptions.length > 0 && (
                    <div className="space-y-3 pt-4 border-t border-gray-100">
                      <div className="flex items-center justify-between">
                        <p className="text-lg font-medium text-gray-900">{t('eventsTickets')}</p>
                      </div>

                      <div className="space-y-2">
                        {event.ticketOptions.map((ticket: any) => {
                          const isSoldOut = (ticket.seatsLimit - ticket.seatsSold) <= 0;
                          const isEarlyBird = ticket.earlyBirdEndAt && new Date(ticket.earlyBirdEndAt) > new Date();

                          return (
                            <div
                              key={ticket.id}
                              className={`flex items-center justify-between p-3 rounded-lg ${isSoldOut
                                ? 'bg-red-50 border border-red-100'
                                : isEarlyBird
                                  ? 'bg-[#fff0f4] border border-[#ffd9e4]'
                                  : 'bg-gray-50 border border-gray-100'
                                }`}
                            >
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium text-gray-900">
                                    {ticket.name}
                                  </span>
                                </div>

                                {!isSoldOut && (
                                  <p className="text-xs text-gray-500 mt-1">
                                    {(ticket.seatsLimit - ticket.seatsSold)} {t('eventsSeatsAvailable')}
                                  </p>
                                )}
                              </div>

                              <div className="">
                                {isEarlyBird && (
                                  <span className="px-2 py-0.5 bg-[#ffd9e4] text-[#d81440] text-sm font-medium rounded-full">
                                    {t('eventsEarlyBird')}
                                  </span>
                                )}
                                {isSoldOut && (
                                  <span className="px-2 py-0.5 bg-red-300 text-red-700 text-sm font-medium rounded-full">
                                    {t('eventsSoldOut')}
                                  </span>
                                )}
                                <p className="text-lg font-bold text-gray-900">
                                  {formatCurrencyAmount(ticket.price, ticket.currency)}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Owner Actions Card */}
              {isOwner && (
                <div className="bg-white rounded-2xl shadow-sm p-6">
                  <p className="font-bold text-gray-900 mb-4">{t('eventsManageEvent')}</p>
                  <div className="space-y-2 flex flex-col">
                    <Link href={`/${locale}/events/${event.id}/registrations`}>
                      <button className="w-full py-2.5 px-4 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-left flex items-center gap-2">
                        <Users className="w-4 h-4" />
                        {t('eventsViewRegistrations', { count: event.registrationsCount || 0 })}
                      </button>
                    </Link>
                    <Link href={`/${locale}/events/${event.id}/edit`}>
                      <button className="w-full py-2.5 px-4 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-left flex items-center gap-2">
                        <Edit2 className="w-4 h-4" />
                        {t('eventsEditTitle')}
                      </button>
                    </Link>
                  </div>
                </div>
              )}

              {/* qr code */}
              {event?.qrCode && (
                <div className="bg-white rounded-2xl shadow-sm p-6">
                  <img src={event?.qrCode} alt={t('eventsQrCodeAlt')} className="w-full h-auto" />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Register Modal */}
        {showRegisterModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
              <div className="border-b border-gray-200 p-6 flex items-center justify-between">
                <p className="text-2xl font-bold text-gray-900">{t('eventsRegisterForEvent')}</p>
                <button
                  onClick={() => setShowRegisterModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-6 h-6 text-gray-600" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-lg font-medium text-gray-700 mb-2">
                    {t('eventsFullName')}
                  </label>
                  <input
                    type="text"
                    required
                    value={registerData.attendeeName}
                    onChange={(e) => setRegisterData(prev => ({ ...prev, attendeeName: e.target.value }))}
                    placeholder={t('eventsFullNamePlaceholder')}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#fff0f4] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-lg font-medium text-gray-700 mb-2">
                    {t('eventsEmail')}
                  </label>
                  <input
                    type="email"
                    required
                    value={registerData.attendeeEmail}
                    onChange={(e) => setRegisterData(prev => ({ ...prev, attendeeEmail: e.target.value }))}
                    placeholder={t('eventsEmailPlaceholder')}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#fff0f4] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-lg font-medium text-gray-700 mb-2">
                    {t('eventsPhone')}
                  </label>
                  <input
                    type="tel"
                    required
                    value={registerData.attendeePhone}
                    onChange={(e) => setRegisterData(prev => ({ ...prev, attendeePhone: e.target.value }))}
                    placeholder={t('eventsPhonePlaceholder')}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#fff0f4] outline-none"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowRegisterModal(false)}
                    className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium"
                  >
                    {t('eventsCancel')}
                  </button>
                  <button
                    onClick={handleRegister}
                    disabled={registerMutation.isPending || !registerData.attendeeName || !registerData.attendeeEmail || !registerData.attendeePhone}
                    className="flex-1 px-6 py-3 bg-[#d81440] text-white rounded-xl hover:bg-primary transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {registerMutation.isPending ? (
                      <span className="flex items-center justify-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        {t('eventsRegistering')}
                      </span>
                    ) : (
                      t('eventsConfirmRegistration')
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        {/* Delete Confirmation Modal */}
        {showDeleteModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
              <div className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                    <Trash2 className="w-6 h-6 text-red-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{t('eventsDeleteTitle')}</h3>
                    <p className="text-lg text-gray-600">{t('eventsDeleteSubtitle')}</p>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-xl p-4 mb-6">
                  <p className="text-lg text-gray-700 mb-2">
                    {t('eventsDeleteConfirm')}
                  </p>
                  <div className="bg-white rounded-lg p-3 border border-gray-200">
                    <h4 className="font-semibold text-gray-900 mb-1">{event.title}</h4>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <Calendar className="w-3 h-3" />
                      <span>{format(new Date(event.startAt), 'MMM dd, yyyy • HH:mm')}</span>
                    </div>
                  </div>
                  <p className="text-xs text-red-600 mt-3 font-medium">
                    {t('eventsDeleteWarning')}
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowDeleteModal(false)}
                    className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium"
                  >
                    {t('eventsCancel')}
                  </button>
                  <button
                    onClick={executeDelete}
                    disabled={deleteMutation.isPending}
                    className="flex-1 px-6 py-3 bg-red-600 text-white rounded-xl font-medium hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {deleteMutation.isPending ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        {t('eventsDeleting')}
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-5 h-5" />
                        {t('eventsDeleteTitle')}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Cancel Confirmation Modal */}
        {showCancelModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
              <div className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-full bg-yellow-100 flex items-center justify-center">
                    <Ban className="w-6 h-6 text-yellow-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{t('eventsCancelTitle')}</h3>
                    <p className="text-lg text-gray-600">{t('eventsCancelSubtitle')}</p>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-xl p-4 mb-6">
                  <p className="text-lg text-gray-700 mb-2">
                    {t('eventsCancelConfirm')}
                  </p>
                  <div className="bg-white rounded-lg p-3 border border-gray-200">
                    <h4 className="font-semibold text-gray-900 mb-1">{event.title}</h4>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <Calendar className="w-3 h-3" />
                      <span>{format(new Date(event.startAt), 'MMM dd, yyyy • HH:mm')}</span>
                    </div>
                    {event?.registrationsCount > 0 && (
                      <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                        <Users className="w-3 h-3" />
                        <span>{t('eventsRegisteredAttendees', { count: event?.registrationsCount })}</span>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-yellow-600 mt-3 font-medium">
                    {t('eventsCancelWarning')}
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowCancelModal(false)}
                    className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium"
                  >
                    {t('eventsKeepEvent')}
                  </button>
                  <button
                    onClick={executeCancel}
                    disabled={cancelMutation.isPending}
                    className="flex-1 px-6 py-3 bg-yellow-600 text-white rounded-xl font-medium hover:bg-yellow-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {cancelMutation.isPending ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        {t('eventsCancelling')}
                      </>
                    ) : (
                      <>
                        <Ban className="w-5 h-5" />
                        {t('eventsCancelTitle')}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <LoginModal
          isOpen={showLoginModal}
          onClose={() => setShowLoginModal(false)}
          onLoginSuccess={handleLoginSuccess}
        />
      </div>
    </div>
  )
}

export default withAuth(EventDetailsPage, {
  // allowedRoles: ['ADMIN', 'CREATIVE_ARTIST', 'CREATIVE_HUB', 'CLIENT'] 
})
