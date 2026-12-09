'use client'

import React, { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useParams, useRouter } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { ArrowLeft, Users, Mail, Phone, Calendar, Loader2, Download, Search } from 'lucide-react'
import { withAuth } from '@/hoc/withAuth'
import { getEventRegistrations, getEventById } from '@/services/events'
import { isViewerEventOwner } from '@/lib/eventOwnership'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

function EventRegistrationsPage() {
  const params = useParams()
  const router = useRouter()
  const locale = useLocale()
  const t = useTranslations('landing')
  const eventId = params.id as string

  const { data: event, isLoading: isEventLoading } = useQuery({
    queryKey: ['event', eventId],
    queryFn: () => getEventById(eventId),
  })

  const isOwner = event ? isViewerEventOwner(event as any) : false

  useEffect(() => {
    if (!event || isOwner) return
    toast.error(t('eventsOwnerOnly'))
    router.replace(`/${locale}/events/${eventId}`)
  }, [event, isOwner, eventId, locale, router, t])

  const { data: registrations = [], isLoading: isRegistrationsLoading } = useQuery({
    queryKey: ['eventRegistrations', eventId],
    queryFn: () => getEventRegistrations(eventId),
    enabled: Boolean(event) && isOwner,
  })

  const exportToCSV = () => {
    if (!registrations || registrations.length === 0) {
      toast.error(t('eventsRegistrationsNoneToExport'))
      return
    }

    const headers = [
      t('eventsRegistrantName'),
      t('eventsRegistrantEmail'),
      t('eventsRegistrantPhone'),
      t('eventsRegistrationDate')
    ]
    const rows = registrations.map((reg: any) => [
      reg.attendeeName,
      reg.attendeeEmail,
      reg.attendeePhone,
      format(new Date(reg.createdAt), 'MMM dd, yyyy HH:mm')
    ])

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${event?.title || t('events')} - ${t('eventsRegistrations')}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success(t('eventsRegistrationsExported'))
  }

  const isLoading = isEventLoading || (isOwner && isRegistrationsLoading)

  if (event && !isOwner) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm font-semibold text-gray-500">{t('eventsOwnerOnly')}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white relative">
      <div className="mx-auto px-8 lg:px-16 py-8">
        {/* Back Button */}
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          {t('eventsBackToEvent')}
        </button>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="bg-white rounded-2xl shadow-sm p-8 mb-8">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="uppercase text-3xl tracking-wider font-bold text-gray-900 mb-2">
                    {t('eventsRegistrations')}
                  </h1>
                  <p className="text-gray-600 text-lg">
                    {event?.title}
                  </p>
                </div>
                <button
                  onClick={exportToCSV}
                  className="flex items-center gap-2 px-6 py-3 bg-[#d81440] text-white rounded-xl hover:bg-primary transition-colors"
                >
                  <Download className="w-5 h-5" />
                  {t('eventsExport')}
                </button>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
                <div className="p-6 bg-[#fff0f4] rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center">
                      <Users className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">{t('eventsTotalRegistrations')}</p>
                      <p className="text-2xl font-bold text-gray-900">{registrations.length}</p>
                    </div>
                  </div>
                </div>

                <div className="p-6 bg-purple-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center">
                      <Users className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">{t('eventsCapacity')}</p>
                      <p className="text-2xl font-bold text-gray-900">{event?.capacity}</p>
                    </div>
                  </div>
                </div>

                <div className="p-6 bg-pink-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-pink-500 rounded-lg flex items-center justify-center">
                      <Users className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">{t('eventsAvailableSpots')}</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {(event?.capacity || 0) - registrations.length}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Registrations List */}
            {registrations.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-sm p-12 text-center">
                <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-700 mb-2">
                  {t('eventsNoRegistrations')}
                </h3>
                <p className="text-gray-500">
                  {t('eventsRegistrationsHint')}
                </p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                          #
                        </th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                          {t('eventsRegistrantName')}
                        </th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                          {t('eventsRegistrantEmail')}
                        </th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                          {t('eventsRegistrantPhone')}
                        </th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                          {t('eventsRegistrationDate')}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {registrations.map((registration: any, index: number) => (
                        <tr key={registration.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 text-sm text-gray-900">
                            {index + 1}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                                <span className="text-white font-semibold text-sm">
                                  {registration.attendeeName.charAt(0).toUpperCase()}
                                </span>
                              </div>
                              <span className="font-medium text-gray-900">
                                {registration.attendeeName}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <Mail className="w-4 h-4 text-gray-400" />
                              {registration.attendeeEmail}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <Phone className="w-4 h-4 text-gray-400" />
                              {registration.attendeePhone}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <Calendar className="w-4 h-4 text-gray-400" />
                              {format(new Date(registration.createdAt), 'MMM dd, yyyy HH:mm')}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default withAuth(EventRegistrationsPage, { 
  allowedRoles: ['ADMIN', 'CREATIVE_ARTIST', 'CREATIVE_HUB', 'CLIENT'] 
})
