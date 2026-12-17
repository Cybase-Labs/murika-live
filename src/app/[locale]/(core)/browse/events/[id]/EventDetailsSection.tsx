import Image from 'next/image'
import { getStreamUrl } from '@/utils/fileStreaming'
import { isLivestreamEnded, isLivestreamLive } from '@/lib/livestreamStatus'

type Props = {
  event: any // Using any to support the enriched API object
}

function getOrganiserProfile(event: any) {
  return (
    event?.organiserProfile ||
    event?.organizerProfile ||
    event?.organiser_profile ||
    event?.organizer_profile ||
    null
  )
}

function getOrganiserImageUrl(event: any) {
  const profile = getOrganiserProfile(event)
  const profileFileId =
    profile?.profile_image_file_id ||
    profile?.profileImageFileId ||
    profile?.profileImageFileID ||
    profile?.avatar_file_id ||
    profile?.avatarFileId
  const legacyFileId = event?.organiserPicture || event?.organizerPicture
  const streamedImage = profileFileId ? getStreamUrl(profileFileId) : null

  return (
    streamedImage ||
    profile?.profile_image_url ||
    profile?.profileImageUrl ||
    profile?.avatar_url ||
    profile?.avatarUrl ||
    (legacyFileId ? getStreamUrl(legacyFileId) : null)
  )
}

function getOrganiserName(event: any) {
  const profile = getOrganiserProfile(event)

  return (
    profile?.official_name ||
    profile?.officialName ||
    profile?.stage_name ||
    profile?.stageName ||
    profile?.displayName ||
    profile?.name ||
    event?.organiserName ||
    event?.organizerName ||
    event?.creative_names ||
    event?.creativeNames ||
    ''
  )
}

export default function EventDetailsSection({ event }: Props) {
  const organiserImageUrl = getOrganiserImageUrl(event)
  const organiserName = getOrganiserName(event)
  const livestream = event?.livestream || null
  const liveStatus = livestream
    ? isLivestreamLive(livestream)
      ? 'live'
      : isLivestreamEnded(livestream)
        ? 'ended'
        : livestream.appStatus || 'scheduled'
    : null
  const playbackPolicy = livestream?.playbackPolicy || null
  const streamIdentifier = livestream?.muxLiveStreamId || event?.muxLiveStreamId || event?.streamRouteId || null
  
  // Format venue information
  const venueDisplay = event.address 
    ? `${event.address}${event.district ? `, ${event.district}` : ''}${event.city ? `, ${event.city}` : ''}`
    : 'Murika Network'

  return (
    <div className="px-4 md:px-8 xl:px-10">
      <section className="relative z-10 mx-auto mt-0 w-full max-w-7xl overflow-hidden">
        <div className="mb-6">
          <h2 className="font-body text-2xl font-bold text-white md:text-3xl">Event Details</h2>
          <div className="mt-2 h-[3px] w-[64px] rounded-full bg-brand-red shadow-[0_0_12px_rgba(235,51,73,0.5)]" />
          <div className="mt-5 h-px w-full bg-white/10" />
        </div>

        <div className="grid gap-8 pb-2 lg:grid-cols-[1.5fr_0.75fr_0.75fr] xl:gap-16">
          <div className="space-y-6">
            <p className="font-body text-base leading-relaxed text-white/80 md:text-lg">{event.description}</p>
            
            {/* Organiser Section */}
            {(organiserName || organiserImageUrl) && (
              <div className="mt-8 rounded-3xl border border-white/5 bg-white/5 p-6 backdrop-blur-sm">
                <h3 className="mb-4 text-xs font-black uppercase tracking-widest text-white/40">Organised By</h3>
                <div className="flex items-center gap-4">
                  {organiserImageUrl && (
                    <div className="relative h-14 w-14 overflow-hidden rounded-full border-2 border-brand-red/30 shadow-lg">
                      <Image 
                        src={organiserImageUrl} 
                        alt={organiserName || 'Organiser'}
                        fill 
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div>
                    <p className="text-xl font-bold text-white">{organiserName || 'Official Murika Partner'}</p>
                    <p className="text-xs text-brand-red font-bold uppercase tracking-wide">Verified Organiser</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-10">
            <div>
              <h3 className="font-body text-xs font-black uppercase tracking-widest text-white/40 mb-3">Location</h3>
              <div className="space-y-1">
                <p className="text-xl font-bold text-white leading-tight">{venueDisplay}</p>
                {event.format && (
                  <span className="inline-block mt-2 rounded-full bg-white/10 px-3 py-1 text-[10px] font-black uppercase tracking-tight text-white/60">{event.format} EVENT</span>
                )}
              </div>
            </div>
            
            <div>
              <h3 className="font-body text-xs font-black uppercase tracking-widest text-white/40 mb-3">Playback</h3>
              <div className="space-y-1">
                <p className="text-lg font-bold text-white">{event.rewatch || 'Available after event'}</p>
                <p className="text-sm text-white/50">Full high-definition replay</p>
              </div>
            </div>

            {(liveStatus || playbackPolicy || streamIdentifier) && (
              <div>
                <h3 className="font-body text-xs font-black uppercase tracking-widest text-white/40 mb-3">Livestream Details</h3>
                <div className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  {liveStatus && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-white/55">Status</span>
                      <span className="font-bold text-white uppercase">{liveStatus}</span>
                    </div>
                  )}
                  {playbackPolicy && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-white/55">Playback Policy</span>
                      <span className="font-bold text-white uppercase">{playbackPolicy}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* <div>
              <h3 className="font-body text-xs font-black uppercase tracking-widest text-white/40 mb-3">Genre / Category</h3>
              <div className="flex flex-wrap gap-2">
                {[event.genre, ...(event.disciplines || [])].filter(Boolean).map((g, i) => (
                  <span key={i} className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm font-bold text-white/80 transition hover:bg-white/10">
                    {g}
                  </span>
                ))}
              </div>
            </div> */}
          </div>

          <div>
            <h3 className="font-body text-xs font-black uppercase tracking-widest text-white/40 mb-5">Artist Lineup</h3>
            <div className="group flex items-center gap-4 rounded-[32px] border border-white/10 bg-white/5 p-4 transition-all hover:bg-white/10 hover:border-white/20 md:p-5">
              <div className="relative h-16 w-16 md:h-20 md:w-20 overflow-hidden rounded-full border-2 border-white/10 group-hover:border-brand-red/50 transition-colors">
                <Image 
                  src={event.image} 
                  alt={event.artist} 
                  fill 
                  className="object-cover transition-transform duration-500 group-hover:scale-110" 
                />
              </div>
              <div>
                <p className="font-body text-xl font-black text-white">{event.artist}</p>
                <button type="button" className="font-body mt-3 rounded-xl border border-murika-yellow/55 bg-murika-yellow px-5 py-2 text-sm font-black uppercase tracking-wide text-black transition-all hover:scale-105 active:scale-95">
                  Follow
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
