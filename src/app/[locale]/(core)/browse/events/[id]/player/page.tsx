'use client'

import {
    useCallback, useEffect, useMemo, useRef, useState, use, memo
} from 'react'
import { useRouter } from 'next/navigation'
import { useLocale } from 'next-intl'
import { io } from 'socket.io-client'
import {
    ArrowLeft, Gauge, Maximize2, Minimize2, Pause, Play,
    RotateCcw, RotateCw, Volume2, VolumeX, Radio,
    AlertTriangle,
    Fullscreen,
    FullscreenIcon,
    Minimize,
    LucideFullscreen,
    MinimizeIcon,
} from 'lucide-react'
import { getAuthToken } from '@/services/auth'
import {
    getEventById, getLivestreamPlayback, getRecordedAssetWatchUrl,
    getRecordingAsset, getStreamGoLiveConfig, getLivestreams,
    API_BASE_URL,
} from '@/services/events'
import { useQuery } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import Hls from 'hls.js'
import LiveStreamCaptureProtection from '@/components/media/LiveStreamCaptureProtection'
import { getLivestreamSocketUrl, type LivestreamStatusUpdate } from '@/services/livestream-socket'
import { isLivestreamLive } from '@/lib/livestreamStatus'

// ─── Types ────────────────────────────────────────────────────────────────────

type Props = {
    params: Promise<{ locale: string; id: string }>
    searchParams: Promise<{ autoplay?: string; source?: string; token?: string }>
}

// ─── Constants ────────────────────────────────────────────────────────────────

const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5]
const CONTROLS_HIDE_MS = 3000
const VOLUME_KEY = 'murika:volume'

/**
 * HLS config for LOW-LATENCY LIVE.
 * 8 s max buffer keeps the viewer close to the live edge.
 * liveSyncDurationCount=2 targets ~2 segments behind the live edge.
 * liveBackBufferLength keeps a long DVR window to avoid forced jumps.
 */
const HLS_LIVE_CONFIG = {
    enableWorker: true,
    autoStartLoad: false,
    maxBufferLength: 30,
    maxMaxBufferLength: 120,
    lowLatencyMode: false,
    liveSyncDurationCount: 4,
    liveMaxLatencyDurationCount: 30,
    maxLiveSyncPlaybackRate: 1,
    liveBackBufferLength: 600,
    fragLoadingTimeOut: 8000,
    fragLoadingMaxRetry: 6,
    fragLoadingRetryDelay: 500,
    manifestLoadingTimeOut: 8000,
    manifestLoadingMaxRetry: 3,
} as const

/** VOD — big buffer, no latency pressure */
const HLS_VOD_CONFIG = {
    enableWorker: true,
    maxBufferLength: 60,
    maxMaxBufferLength: 600,
    lowLatencyMode: false,
} as const

// ─── Pure helpers ─────────────────────────────────────────────────────────────

function clamp(v: number, lo: number, hi: number) { return Math.max(lo, Math.min(hi, v)) }

function formatDuration(secs: number): string {
    const abs = Math.abs(secs)
    const s = Math.floor(abs % 60)
    const m = Math.floor((abs / 60) % 60)
    const h = Math.floor(abs / 3600)
    const base = h > 0
        ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
        : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    return secs < 0 ? `-${base}` : base
}

function getSavedVolume(): number {
    try { return parseFloat(localStorage.getItem(VOLUME_KEY) ?? '') || 0.8 } catch { return 0.8 }
}
function persistVolume(v: number) {
    try { localStorage.setItem(VOLUME_KEY, String(v)) } catch { }
}

// ─── ProgressBar (memoised — only re-renders when time / duration changes) ───

const ProgressBar = memo(function ProgressBar({
    currentTime,
    duration,
    isLive,
    seekableRef,
    coverImageFileId,
    playbackUrl,
    onSeek,
}: {
    currentTime: number
    duration: number
    isLive: boolean
    seekableRef: React.MutableRefObject<{ start: number; end: number }>
    coverImageFileId?: string
    playbackUrl?: string
    onSeek: (t: number) => void
}) {
    const trackRef = useRef<HTMLDivElement>(null)
    const isDragging = useRef(false)
    const [hover, setHover] = useState<{ time: number; pct: number } | null>(null)

    const { pct: filledPct, rangeMin, rangeMax } = useMemo(() => {
        if (isLive) {
            const { start, end } = seekableRef.current
            const win = end - start
            return {
                pct: win > 0 ? clamp((currentTime - start) / win, 0, 1) * 100 : 100,
                rangeMin: start,
                rangeMax: Math.max(end, start + 1),
            }
        }
        return {
            pct: duration > 0 ? clamp(currentTime / duration, 0, 1) * 100 : 0,
            rangeMin: 0,
            rangeMax: Math.max(duration, 1),
        }
    }, [currentTime, duration, isLive, seekableRef])

    const clientXToTime = (clientX: number): number => {
        const el = trackRef.current
        if (!el) return currentTime
        const { left, width } = el.getBoundingClientRect()
        const p = clamp((clientX - left) / width, 0, 1)
        if (isLive) {
            const { start, end } = seekableRef.current
            return start + p * (end - start)
        }
        return p * (duration || 0)
    }

    const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        const el = e.currentTarget.getBoundingClientRect()
        const p = clamp((e.clientX - el.left) / el.width, 0, 1)
        setHover({ time: clientXToTime(e.clientX), pct: p * 100 })
        if (isDragging.current) onSeek(clientXToTime(e.clientX))
    }

    const onMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
        isDragging.current = true
        onSeek(clientXToTime(e.clientX))
        const up = () => { isDragging.current = false; window.removeEventListener('mouseup', up) }
        window.addEventListener('mouseup', up)
    }

    const labelHover = (t: number) => {
        if (isLive) {
            const behind = Math.floor(seekableRef.current.end - t)
            return behind <= 1 ? 'LIVE' : formatDuration(-behind)
        }
        return formatDuration(t)
    }

    const thumbUrl = useMemo(() => {
        if (!hover) return null
        if (playbackUrl) {
            const m = playbackUrl.match(/stream\.mux\.com\/([A-Za-z0-9_-]+)\.m3u8/)
            if (m) {
                return `https://image.mux.com/${m[1]}/thumbnail.jpg?time=${Math.max(0, Math.floor(hover.time))}`
            }
        }
        return `${API_BASE_URL}/v1/files/stream/id/${coverImageFileId}`
    }, [hover, playbackUrl, coverImageFileId])

    return (
        <div
            ref={trackRef}
            className="group relative mx-4 mb-4 h-5 cursor-pointer flex items-center"
            onMouseMove={onMouseMove}
            onMouseLeave={() => setHover(null)}
            onMouseDown={onMouseDown}
        >
            {/* Hover tooltip */}
            {hover && (
                <div
                    className="absolute bottom-full mb-2 -translate-x-1/2 flex flex-col items-center pointer-events-none z-50"
                    style={{ left: `${hover.pct}%` }}
                >
                    <div className="overflow-hidden rounded-xl border border-white/20 bg-black shadow-2xl">
                        <div className="relative h-24 w-44 bg-black/50">
                            {thumbUrl
                                ? <img src={thumbUrl} className="h-full w-full object-cover opacity-80" alt="" loading="lazy" />
                                : <div className="flex h-full w-full items-center justify-center"><Radio className="h-5 w-5 text-white/30" /></div>
                            }
                        </div>
                    </div>
                    <div className="mt-1.5 rounded-full bg-black/80 px-3 py-0.5 border border-white/10">
                        <span className="text-[11px] font-black tabular-nums text-white">{labelHover(hover.time)}</span>
                    </div>
                </div>
            )}

            {/* Track */}
            <div className="absolute left-0 right-0 flex items-center">
                <div className="relative w-full h-1.5 group-hover:h-2.5 rounded-full bg-white/20 transition-all duration-150">
                    <div
                        className="absolute left-0 top-0 h-full rounded-full bg-primary shadow-[0_0_8px_rgba(var(--primary),_0.5)]"
                        style={{ width: `${filledPct}%` }}
                    />
                    {/* Thumb */}
                    <div
                        className="absolute top-1/2 h-4 w-4 -translate-y-1/2 -translate-x-1/2 rounded-full bg-white shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                        style={{ left: `${filledPct}%` }}
                    />
                </div>
            </div>

            {/* Accessible range input (invisible) */}
            <input
                type="range" min={rangeMin} max={rangeMax} step="0.5"
                value={currentTime}
                onChange={(e) => onSeek(Number(e.target.value))}
                className="absolute inset-0 z-30 h-full w-full opacity-0 cursor-pointer"
            />
        </div>
    )
})

// ─── PlayerShell ──────────────────────────────────────────────────────────────

function PlayerShell({ event, playbackUrl, autoplay }: { event: any; playbackUrl: string; autoplay: boolean }) {
    const router = useRouter()
    const videoRef = useRef<HTMLVideoElement>(null)
    const hlsRef = useRef<Hls | null>(null)
    const wrapperRef = useRef<HTMLDivElement>(null)
    const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

    const isLive = !!event?.isLivestream

    // ── State ─────────────────────────────────────────────────────────────────
    const [isPlaying, setIsPlaying] = useState(autoplay)
    const [isBuffering, setIsBuffering] = useState(false)
    const [currentTime, setCurrentTime] = useState(0)
    const [duration, setDuration] = useState(0)
    const [isFullscreen, setIsFullscreen] = useState(false)
    const [volume, setVolume] = useState(getSavedVolume)
    const [isMuted, setIsMuted] = useState(autoplay)
    const [playbackRate, setPlaybackRate] = useState(1)
    const [speedOpen, setSpeedOpen] = useState(false)
    const [liveLatency, setLiveLatency] = useState(0)
    const [controlsVisible, setControlsVisible] = useState(true)
    const [volHover, setVolHover] = useState(false)
    const [isVolDraggingState, setIsVolDraggingState] = useState(false)
    const [hasFirstFrame, setHasFirstFrame] = useState(false)

    // DVR seekable window — ref to avoid re-render on every HLS tick
    const seekableRef = useRef<{ start: number; end: number }>({ start: 0, end: 0 })
    const volTrackRef = useRef<HTMLDivElement>(null)
    const isVolDragging = useRef(false)
    const preserveBehindLiveRef = useRef<number | null>(null)

    // ── Controls auto-hide (YouTube behaviour) ────────────────────────────────
    const resetHideTimer = useCallback(() => {
        setControlsVisible(true)
        if (hideTimer.current) clearTimeout(hideTimer.current)
        hideTimer.current = setTimeout(() => setControlsVisible(false), CONTROLS_HIDE_MS)
    }, [])

    // While paused always show controls
    useEffect(() => {
        if (!isPlaying) {
            if (hideTimer.current) clearTimeout(hideTimer.current)
            setControlsVisible(true)
        } else {
            resetHideTimer()
        }
    }, [isPlaying, resetHideTimer])

    useEffect(() => () => { if (hideTimer.current) clearTimeout(hideTimer.current) }, [])

    // ── HLS setup ─────────────────────────────────────────────────────────────
    useEffect(() => {
        const video = videoRef.current
        if (!video || !playbackUrl) return
        setHasFirstFrame(false)

        const isHls = playbackUrl.includes('.m3u8')

        // Safari / iOS has native HLS — hls.js not needed
        if (!isHls || !Hls.isSupported()) {
            video.src = playbackUrl
            video.volume = getSavedVolume()
            if (autoplay) video.play().catch(() => { })
            return
        }

        const hls = new Hls(isLive ? HLS_LIVE_CONFIG : HLS_VOD_CONFIG)
        hlsRef.current = hls
        hls.loadSource(playbackUrl)
        hls.attachMedia(video)

        hls.once(Hls.Events.MANIFEST_PARSED, () => {
            video.volume = getSavedVolume()
            if (autoplay) video.play().catch(() => { })
        })

        hls.on(Hls.Events.LEVEL_LOADED, (_, d) => {
            if (!isLive) setDuration(d.details.totalduration)
        })

        // Update seekable window after each fragment so progress bar is accurate
        hls.on(Hls.Events.FRAG_BUFFERED, () => {
            if (isLive && video.seekable?.length) {
                seekableRef.current = {
                    start: video.seekable.start(0),
                    end: video.seekable.end(video.seekable.length - 1),
                }
            }
        })

        let retries = 0
        hls.on(Hls.Events.ERROR, (_, data) => {
            if (!data.fatal) return
            if (data.type === Hls.ErrorTypes.NETWORK_ERROR && data.response?.code !== 403 && retries < 6) {
                const delay = Math.min(500 * 2 ** ++retries, 20_000)
                console.warn(`[HLS] Network error — retry ${retries} in ${delay}ms`)
                setTimeout(() => { hls.loadSource(playbackUrl); hls.attachMedia(video); hls.startLoad() }, delay)
            } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
                console.warn('[HLS] Media error — recovering')
                hls.recoverMediaError()
            } else {
                console.error('[HLS] Fatal:', data)
                hls.destroy()
            }
        })

        // 1 s latency ticker — live only; updates seekable ref and latency badge
        let tick: ReturnType<typeof setInterval> | null = null
        if (isLive) {
            tick = setInterval(() => {
                if (video.readyState < 2 || !video.seekable?.length) return
                const end = video.seekable.end(video.seekable.length - 1)
                seekableRef.current = { start: video.seekable.start(0), end }
                const preserveBehind = preserveBehindLiveRef.current
                if (preserveBehind !== null) {
                    const keepAt = clamp(end - preserveBehind, seekableRef.current.start, end - 0.5)
                    // Keep user behind live edge until they explicitly press "Go Live".
                    if (video.currentTime > keepAt + 0.75) video.currentTime = keepAt
                }
                setLiveLatency(Math.max(0, end - video.currentTime))
            }, 1000)
        }

        return () => {
            tick && clearInterval(tick)
            hls.destroy()
            hlsRef.current = null
        }
    }, [playbackUrl, autoplay, isLive])

    // ── Video element event listeners ─────────────────────────────────────────
    useEffect(() => {
        const v = videoRef.current
        if (!v) return

        // Throttle timeupdate to ~10 fps — same strategy as YouTube
        let last = 0
        const onTime = () => {
            const now = performance.now()
            if (now - last < 100) return
            last = now
            setCurrentTime(v.currentTime)
        }
        const onMeta = () => { if (Number.isFinite(v.duration)) setDuration(v.duration) }
        const onPlay = () => setIsPlaying(true)
        const onPause = () => setIsPlaying(false)
        const onWait = () => setIsBuffering(true)
        const onResume = () => { setIsBuffering(false); setHasFirstFrame(true) }
        const onVol = () => { setVolume(v.volume); setIsMuted(v.muted) }
        const onLoadedData = () => setHasFirstFrame(true)

        v.addEventListener('timeupdate', onTime)
        v.addEventListener('loadedmetadata', onMeta)
        v.addEventListener('durationchange', onMeta)
        v.addEventListener('play', onPlay)
        v.addEventListener('pause', onPause)
        v.addEventListener('waiting', onWait)
        v.addEventListener('playing', onResume)
        v.addEventListener('canplay', onResume)
        v.addEventListener('volumechange', onVol)
        v.addEventListener('loadeddata', onLoadedData)
        return () => {
            v.removeEventListener('timeupdate', onTime)
            v.removeEventListener('loadedmetadata', onMeta)
            v.removeEventListener('durationchange', onMeta)
            v.removeEventListener('play', onPlay)
            v.removeEventListener('pause', onPause)
            v.removeEventListener('waiting', onWait)
            v.removeEventListener('playing', onResume)
            v.removeEventListener('canplay', onResume)
            v.removeEventListener('volumechange', onVol)
            v.removeEventListener('loadeddata', onLoadedData)
        }
    }, [])

    // ── Fullscreen sync ───────────────────────────────────────────────────────
    useEffect(() => {
        const handler = () => {
            const d = document as any
            setIsFullscreen(!!(d.fullscreenElement || d.webkitFullscreenElement))
        }
        document.addEventListener('fullscreenchange', handler)
        document.addEventListener('webkitfullscreenchange', handler)
        return () => {
            document.removeEventListener('fullscreenchange', handler)
            document.removeEventListener('webkitfullscreenchange', handler)
        }
    }, [])

    // Layout signal
    // Layout signal
    useEffect(() => {
        window.dispatchEvent(new CustomEvent('murika:player-fullscreen', { detail: { active: true } }))
        return () => { window.dispatchEvent(new CustomEvent('murika:player-fullscreen', { detail: { active: false } })) }
    }, [])

    // ── Keyboard shortcuts (YouTube-style) ────────────────────────────────────
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) return
            const v = videoRef.current
            if (!v) return
            switch (e.key) {
                case ' ': case 'k': e.preventDefault(); v.paused ? v.play().catch(() => { }) : v.pause(); break
                case 'ArrowRight': e.preventDefault(); skipBy(5); break
                case 'ArrowLeft': e.preventDefault(); skipBy(-5); break
                case 'ArrowUp': e.preventDefault(); applyVolume(clamp(v.volume + 0.1, 0, 1)); break
                case 'ArrowDown': e.preventDefault(); applyVolume(clamp(v.volume - 0.1, 0, 1)); break
                case 'm': case 'M': e.preventDefault(); toggleMute(); break
                case 'f': case 'F': e.preventDefault(); toggleFullscreen(); break
            }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    // ── Control handlers ──────────────────────────────────────────────────────

    const togglePlay = useCallback(() => {
        const v = videoRef.current
        if (!v) return
        v.paused ? v.play().catch(() => { }) : v.pause()
    }, [])

    /**
     * MANUAL seek to live edge — only fires on explicit user click.
     * Never called automatically. Seeks to liveEdge - 0.5 s so the
     * browser has a tiny read-ahead buffer before playing.
     */
    const seekToLiveEdge = useCallback(() => {
        const v = videoRef.current
        if (!v) return
        if (hlsRef.current && isLive) {
            hlsRef.current.startLoad()
        }
        preserveBehindLiveRef.current = null
        const { end } = seekableRef.current
        const target = end > 0 ? end - 0.5 : (Number.isFinite(v.duration) ? v.duration - 0.5 : null)
        if (target !== null) v.currentTime = target
        if (v.paused) v.play().catch(() => { })
    }, [isLive])

    const skipBy = useCallback((secs: number) => {
        const v = videoRef.current
        if (!v) return
        const max = Number.isFinite(v.duration) ? v.duration : seekableRef.current.end
        const target = clamp(v.currentTime + secs, seekableRef.current.start, max)
        v.currentTime = target
        if (isLive) {
            const behind = Math.max(0, seekableRef.current.end - target)
            preserveBehindLiveRef.current = behind > 1.5 ? behind : null
        }
    }, [isLive])

    const onSeek = useCallback((t: number) => {
        const v = videoRef.current
        if (!v) return
        v.currentTime = t
        if (isLive) {
            const behind = Math.max(0, seekableRef.current.end - t)
            preserveBehindLiveRef.current = behind > 1.5 ? behind : null
        }
    }, [isLive])

    const applyVolume = useCallback((val: number) => {
        const v = videoRef.current
        if (!v) return
        v.volume = val
        v.muted = val === 0
        persistVolume(val)
    }, [])

    const toggleMute = useCallback(() => {
        const v = videoRef.current
        if (!v) return
        if (v.muted || v.volume === 0) { v.muted = false; if (v.volume === 0) v.volume = getSavedVolume() || 0.8 }
        else v.muted = true
    }, [])

    const handleVolPointer = useCallback((e: React.PointerEvent | PointerEvent) => {
        if (!volTrackRef.current) return
        const rect = volTrackRef.current.getBoundingClientRect()
        const y = e.clientY - rect.top
        const newVol = clamp(1 - (y / rect.height), 0, 1)
        applyVolume(newVol)
    }, [applyVolume])

    const onVolPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
        isVolDragging.current = true
        setIsVolDraggingState(true)
        handleVolPointer(e)
        const up = () => {
            isVolDragging.current = false
            setIsVolDraggingState(false)
            window.removeEventListener('pointerup', up)
            window.removeEventListener('pointermove', move)
        }
        const move = (ev: PointerEvent) => { if (isVolDragging.current) handleVolPointer(ev) }
        window.addEventListener('pointerup', up)
        window.addEventListener('pointermove', move)
    }, [handleVolPointer])

    const onSpeedSelect = useCallback((rate: number) => {
        if (videoRef.current) videoRef.current.playbackRate = rate
        setPlaybackRate(rate)
        setSpeedOpen(false)
    }, [])

    const toggleFullscreen = useCallback(() => {
        const el = wrapperRef.current as any
        if (!el) return
        const d = document as any
        if (d.fullscreenElement || d.webkitFullscreenElement) {
            ; (d.exitFullscreen ?? d.webkitExitFullscreen)?.call(d)
        } else {
            ; (el.requestFullscreen ?? el.webkitRequestFullscreen)?.call(el)
        }
    }, [])

    const isBehindLive = liveLatency >= 6

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <LiveStreamCaptureProtection className="h-full w-full">
            <div
                ref={wrapperRef}
                className="relative flex h-full w-full items-center justify-center overflow-hidden bg-black select-none"
                onMouseMove={resetHideTimer}
                onTouchStart={resetHideTimer}
                style={{ cursor: controlsVisible ? 'default' : 'none' }}
            >
            {/* Video */}
            <video
                ref={videoRef}
                className={['absolute inset-0 h-full w-full object-cover transition-opacity duration-200', hasFirstFrame ? 'opacity-100' : 'opacity-0'].join(' ')}
                autoPlay={autoplay}
                muted={isMuted}
                controlsList="nodownload noplaybackrate noremoteplayback"
                disablePictureInPicture
                disableRemotePlayback
                playsInline
                draggable={false}
                onClick={togglePlay}
                onDoubleClick={toggleFullscreen}
            />

            {!hasFirstFrame && (
                <div className="absolute inset-0 z-[9]">
                    {event?.coverImageUrl ? (
                        <img src={event.coverImageUrl} className="h-full w-full object-cover opacity-70" alt="" />
                    ) : (
                        <div className="h-full w-full bg-black" />
                    )}
                    <div className="absolute inset-0 bg-black/35" />
                </div>
            )}

            {/* Buffering spinner (YouTube-style) */}
            {isBuffering && (
                <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
                    <div className="h-14 w-14 rounded-full border-4 border-primary/25 border-t-primary shadow-[0_0_24px_rgba(var(--primary),0.45)] animate-spin" />
                </div>
            )}

            {/* Controls overlay — fades in/out */}
            <div
                className="absolute inset-0 z-20 flex flex-col justify-between transition-opacity duration-300"
                style={{ opacity: controlsVisible ? 1 : 0, pointerEvents: controlsVisible ? 'auto' : 'none' }}
            >
                {/* ── Top bar ── */}
                <div className="flex items-start justify-between bg-gradient-to-b from-black/60 to-transparent p-5 pb-16">
                    <button
                        onClick={() => router.back()}
                        className="inline-flex items-center gap-3 outline-none group"
                    >
                        <div className="flex h-12 w-12 items-center justify-center transition-colors">
                            <ArrowLeft className="h-10 w-10 text-white" />
                        </div>
                        <div className="flex flex-col items-start">
                            <span className="text-sm font-black uppercase tracking-[0.15em] text-white drop-shadow">{event.title}</span>
                            <span className="text-[11px] font-bold text-white/60 uppercase tracking-widest">{event.artist}</span>
                        </div>
                    </button>

                    {/* {isLive && (
                        <div className="flex items-center gap-2 rounded-full bg-black/50 px-3 py-1.5 backdrop-blur-md border border-white/10">
                            <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
                            <span className="text-[10px] font-black uppercase tracking-widest text-white">LIVE</span>
                        </div>
                    )} */}
                </div>

                {/* ── Bottom controls ── */}
                <div className="bg-gradient-to-t from-black/70 to-transparent pt-16 pb-4 px-4">
                    <ProgressBar
                        currentTime={currentTime}
                        duration={duration}
                        isLive={isLive}
                        seekableRef={seekableRef}
                        coverImageFileId={event.coverImageFileId}
                        playbackUrl={playbackUrl}
                        onSeek={onSeek}
                    />

                    {/* Button row */}
                    <div className="flex items-center justify-between px-2 py-1 text-white">

                        {/* ── Left group ── */}
                        <div className="flex items-center gap-2 md:gap-4">

                            {/* Play / Pause */}
                            <button
                                onClick={togglePlay}
                                className="flex h-12 w-12 items-center justify-center rounded-full transition-colors active:scale-90 outline-none hover:text-primary"
                                title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
                            >
                                {isPlaying
                                    ? <Pause className="h-12 w-12 fill-current" />
                                    : <Play className="h-12 w-12 fill-current" />
                                }
                            </button>

                            {/* Rewind */}
                            <button
                                onClick={() => skipBy(-10)}
                                className="relative flex h-12 w-12 items-center justify-center rounded-full opacity-90 transition-all outline-none hover:text-primary"
                                title="Back 10s (←)"
                            >
                                <RotateCcw className="h-12 w-12" strokeWidth={1.5} />
                                <span className="absolute text-[14px] font-black mt-1">10</span>
                            </button>

                            {/* Forward */}
                            <button
                                onClick={() => skipBy(10)}
                                className="relative flex h-12 w-12 items-center justify-center rounded-full opacity-90 transition-all outline-none hover:text-primary"
                                title="Forward 10s (→)"
                            >
                                <RotateCw className="h-12 w-12" strokeWidth={1.5} />
                                <span className="absolute text-[14px] font-black mt-1">10</span>
                            </button>

                            {/* Volume */}
                            <div
                                className="relative flex items-center justify-center"
                                onMouseEnter={() => setVolHover(true)}
                                onMouseLeave={() => setVolHover(false)}
                            >
                                <div className={['absolute bottom-full left-1/2 mb-4 z-50 flex h-32 w-10 -translate-x-1/2 flex-col items-center justify-center rounded-lg bg-[#1c1c1c] py-3 shadow-[0_0_20px_rgba(0,0,0,0.8)] transition-all', (volHover || isVolDraggingState) ? 'visible translate-y-0 opacity-100' : 'invisible translate-y-2 opacity-0'].join(' ')}>
                                    <div
                                        ref={volTrackRef}
                                        onPointerDown={onVolPointerDown}
                                        className="relative h-full w-2 cursor-pointer rounded-full bg-white/20 touch-none"
                                    >
                                        <div
                                            className="absolute bottom-0 w-full rounded-full bg-primary"
                                            style={{ height: `${(isMuted ? 0 : volume) * 100}%` }}
                                        />
                                        <div
                                            className="absolute left-1/2 h-4 w-4 -translate-x-1/2 rounded-full bg-primary shadow-md"
                                            style={{ bottom: `calc(${(isMuted ? 0 : volume) * 100}% - 8px)` }}
                                        />
                                    </div>
                                </div>
                                <button
                                    onClick={toggleMute}
                                    className="flex h-12 w-12 items-center justify-center rounded-full text-primary opacity-95 transition-all outline-none hover:opacity-100"
                                    title="Mute (M)"
                                >
                                    {isMuted || volume === 0
                                        ? <VolumeX className="h-12 w-12" strokeWidth={1.75} />
                                        : <Volume2 className="h-12 w-12" strokeWidth={1.75} />
                                    }
                                </button>
                            </div>

                            {/* Time — VOD */}
                            {!isLive && duration > 0 && (
                                <span className="hidden md:block text-[12px] font-semibold tabular-nums text-white/60 ml-1">
                                    {formatDuration(currentTime)}&nbsp;/&nbsp;{formatDuration(duration)}
                                </span>
                            )}

                            {/*
                              * LIVE button — MANUAL ONLY.
                              * seekToLiveEdge() is NEVER called automatically.
                              * When behind live: grey pill with "-Xs" label, clicking jumps to edge.
                              * When at live edge: red pill with pulse dot.
                              */}
                            {isLive && (
                                <button
                                    onClick={seekToLiveEdge}
                                    title="Jump to live edge"
                                    className={[
                                        'ml-2 flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-black uppercase tracking-widest transition-all outline-none',
                                        isBehindLive
                                            ? 'border border-white/20 bg-white/10 hover:bg-white/20'
                                            : 'bg-primary shadow-lg shadow-primary/40',
                                    ].join(' ')}
                                >
                                    <span className={['h-2 w-2 rounded-full bg-white', !isBehindLive ? 'animate-pulse' : 'opacity-40'].join(' ')} />
                                    {isBehindLive ? 'Go Live' : 'Live'}
                                    {isBehindLive && (
                                        <span className="text-[9px] font-semibold text-white/60 ml-0.5">
                                            {formatDuration(-Math.round(liveLatency))}
                                        </span>
                                    )}
                                </button>
                            )}
                        </div>

                        {/* ── Right group ── */}
                        <div className="flex items-center gap-4 md:gap-6">

                            {/* Speed */}
                            <div className="relative flex items-center justify-center">
                                <button
                                    onClick={() => setSpeedOpen((p) => !p)}
                                    className={['flex h-12 w-12 items-center justify-center rounded-full transition-all outline-none', speedOpen ? 'text-primary' : 'opacity-90 hover:text-primary'].join(' ')}
                                    title="Playback speed"
                                >
                                    <Gauge className="h-12 w-12" strokeWidth={1.75} />
                                </button>
                                {speedOpen && (
                                    <div className="fixed bottom-20 right-8 z-50 w-[min(360px,92vw)] overflow-hidden rounded-2xl border border-white/10 bg-[#1c1c1c] p-5 shadow-[0_0_30px_rgba(0,0,0,0.8)]">
                                        <p className="text-[16px] font-bold text-white tracking-tight text-center">Playback Speed</p>
                                        <div className="relative flex h-18 items-center justify-between px-1">
                                            {/* Line */}
                                            <div className="absolute left-4 right-4 top-1/2 h-[2px] -translate-y-1/2 bg-white/20" />

                                            {PLAYBACK_SPEEDS.map((s) => (
                                                <div key={s} className="relative z-10 flex w-[64px] flex-col items-center justify-center">
                                                    <button
                                                        onClick={() => onSpeedSelect(s)}
                                                        className={['h-3.5 w-3.5 rounded-full transition-all outline-none', playbackRate === s ? 'scale-[1.35] bg-white ring-[4px] ring-[#1c1c1c] ring-offset-[2px] ring-offset-white' : 'bg-white/55 hover:scale-[1.2] hover:bg-white'].join(' ')}
                                                    />
                                                    <span className={['absolute top-8 whitespace-nowrap transition-colors', playbackRate === s ? 'text-[13px] font-bold text-white' : 'text-[13px] font-medium text-[#aaa]'].join(' ')}>
                                                        {s === 1 ? '1x (Normal)' : `${s}x`}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Fullscreen */}
                            <button
                                onClick={toggleFullscreen}
                                className="flex h-12 w-12 items-center justify-center rounded-full opacity-90 transition-all outline-none hover:text-primary"
                                title="Fullscreen (F)"
                            >
                                {isFullscreen ? <MinimizeIcon className="h-12 w-12" strokeWidth={1.75} /> : <FullscreenIcon className="h-12 w-12" strokeWidth={1.75} />}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            </div>
        </LiveStreamCaptureProtection>
    )
}

// ─── Event data helpers ───────────────────────────────────────────────────────

function buildAssetEvent(asset: any, id: string) {
    return {
        ...asset,
        title: asset.owner?.title || asset.title || 'Recorded Replay',
        artist: asset.owner?.creative_names || asset.creative_names || 'Murika Artist',
        isLivestream: false,
        isAssetOnly: true,
        recordingLookupId: id,
        streamId: asset.liveStreamId,
        streamRouteId: asset.liveStreamId || id,
    }
}

function buildStreamEvent(stream: any, id: string, isReplayAssetRoute: boolean) {
    return {
        ...(stream?.event ?? {}),
        livestream: stream,
        owner: stream?.owner,
        streamRouteId: id,
        streamId: stream?.id,
        muxLiveStreamId: stream?.muxLiveStreamId,
        id: stream?.event?.id || stream?.eventId || stream?.id || id,
        title: stream?.event?.title || stream?.title || 'Murika Livestream',
        description: stream?.event?.description || '',
        artist: stream?.event?.creative_names || 'Murika Artist',
        coverImageUrl: stream?.event?.coverImageUrl,
        isLivestream: true,
        isAssetOnly: isReplayAssetRoute,
        recordingLookupId: id,
    }
}

function buildFallback(id: string, isReplay: boolean) {
    return { id, streamRouteId: id, title: 'Murika Livestream', artist: 'Murika Artist', isLivestream: true, isAssetOnly: isReplay }
}

async function fetchEventData(id: string, isReplayAssetRoute: boolean) {
    const resolveStreamFromEventId = async (eventId: string) => {
        const res = await getLivestreams({ page: 1, limit: 12, eventId })
        const streams = Array.isArray(res?.data) ? res.data : []
        if (!streams.length) return null
        return streams.find((s: any) => isLivestreamLive(s)) || streams[0]
    }

    if (isReplayAssetRoute) {
        try { return buildAssetEvent(await getRecordingAsset(id), id) }
        catch { return buildFallback(id, isReplayAssetRoute) }
    }

    try {
        const resolved = await resolveStreamFromEventId(id)
        if (resolved) {
            return buildStreamEvent(resolved, resolved.id, isReplayAssetRoute)
        }
    } catch {
        // Fall back to public event details below.
    }

    const event = await getEventById(id)
    const eventAny: any = event
    const embeddedStream = eventAny?.livestream || eventAny?.liveStream || null
    return {
        ...event,
        streamRouteId: embeddedStream?.id || null,
        streamId: embeddedStream?.id || eventAny?.streamId || eventAny?.livestreamId || null,
        livestream: embeddedStream,
        muxLiveStreamId: embeddedStream?.muxLiveStreamId || eventAny?.muxLiveStreamId || null,
    }
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function EventPlayerPage({ params, searchParams }: Props) {
    const { id } = use(params)
    const query = use(searchParams)
    const isReplayAssetRoute = query?.source === 'asset'
    const locale = useLocale()
    const router = useRouter()
    const autoplay = query?.autoplay === '1'
    const [viewerUserId, setViewerUserId] = useState<string | null>(null)
    const [livestreamStatus, setLivestreamStatus] = useState<LivestreamStatusUpdate | null>(null)
    const [hasEventStarted, setHasEventStarted] = useState(false)

    useEffect(() => {
        const token = getAuthToken()
        if (!token) return
        try {
            const p = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
            setViewerUserId(p?.id || p?.sub || p?.userId || null)
        } catch { }
    }, [])

    // Event
    const eventQuery = useQuery({
        queryKey: ['event', id, isReplayAssetRoute],
        queryFn: () => fetchEventData(id, isReplayAssetRoute),
        retry: 0,
        staleTime: Infinity,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        refetchInterval: false,
    })
    const { data: eventData, isLoading: isLoadingEvent, error: eventError } = eventQuery
    const event = useMemo(() => {
        if (!livestreamStatus || livestreamStatus.eventId !== id) return eventData

        const currentStream = eventData?.livestream || {}
        const streamId = livestreamStatus.streamId || currentStream.id

        return {
            ...(eventData || buildFallback(id, false)),
            isLivestream: true,
            streamId,
            streamRouteId: streamId,
            muxLiveStreamId: livestreamStatus.muxLiveStreamId || eventData?.muxLiveStreamId,
            livestream: {
                ...currentStream,
                id: streamId,
                eventId: livestreamStatus.eventId || id,
                muxLiveStreamId: livestreamStatus.muxLiveStreamId || currentStream.muxLiveStreamId,
                status: livestreamStatus.status,
                appStatus: livestreamStatus.appStatus,
                updatedAt: livestreamStatus.updatedAt,
            },
        }
    }, [eventData, id, livestreamStatus])
    const canonicalLiveStreamId =
        event?.streamRouteId ||
        event?.livestream?.id ||
        event?.liveStream?.id ||
        event?.livestreamId ||
        event?.streamId

    // Keep live viewing on the shared inline player page so it can show the
    // standard video controls and the creator/live recommendations sidebar.
    useEffect(() => {
        if (isReplayAssetRoute || !event?.isLivestream || !canonicalLiveStreamId) return

        const params = new URLSearchParams()
        if (autoplay) params.set('autoplay', '1')
        params.set('eventId', String(event.id || id))
        if (query?.token) params.set('token', query.token)

        router.replace(`/${locale}/browse/streams/${encodeURIComponent(String(canonicalLiveStreamId))}/player?${params.toString()}`)
    }, [autoplay, canonicalLiveStreamId, event, id, isReplayAssetRoute, locale, query?.token, router])

    const eventStartAt = String(
        (event as any)?.startAt ||
        (event as any)?.startTime ||
        (event as any)?.scheduledAt ||
        ''
    )
    useEffect(() => {
        const startsAt = Date.parse(eventStartAt)
        if (!Number.isFinite(startsAt)) {
            setHasEventStarted(false)
            return
        }

        const updateStartedState = () => setHasEventStarted(startsAt <= Date.now())
        updateStartedState()

        const timer = window.setTimeout(
            updateStartedState,
            Math.max(0, startsAt - Date.now() + 1)
        )
        return () => window.clearTimeout(timer)
    }, [eventStartAt])

    useEffect(() => {
        if (isReplayAssetRoute) return

        const socket = io(getLivestreamSocketUrl())

        const subscribe = () => {
            socket.emit('livestream:subscribe', { eventId: id })
        }
        const handleStatusUpdate = (payload: LivestreamStatusUpdate) => {
            if (payload.eventId && payload.eventId !== id) return
            setLivestreamStatus(payload)
        }

        socket.on('connect', subscribe)
        socket.on('livestream:status', handleStatusUpdate)

        return () => {
            socket.disconnect()
        }
    }, [id, isReplayAssetRoute])

    // Playback URL
    const streamWatchId = event?.streamRouteId || id
    const streamId = event?.livestream?.id || event?.liveStream?.id || event?.livestreamId || event?.streamId || null
    const currentStreamAppStatus = String(event?.livestream?.appStatus || '').toLowerCase()
    const canFetchLivestreamPlayback =
        Boolean(event?.isLivestream) &&
        !event?.isAssetOnly &&
        currentStreamAppStatus !== 'ended' &&
        (currentStreamAppStatus === 'live' ||
            currentStreamAppStatus === 'active' ||
            hasEventStarted)

    const { data: playback, isLoading: isLoadingPlayback, error: playbackError } = useQuery({
        queryKey: ['playback', id, streamWatchId, streamId],
        queryFn: async () => {
            if (!event) return null
            try {
                if (event.isAssetOnly) return await getRecordedAssetWatchUrl(event.recordingLookupId || id)
                if (streamWatchId) return await getLivestreamPlayback(streamWatchId)
                if (streamId) return await getLivestreamPlayback(streamId)
                return await getRecordedAssetWatchUrl(id)
            } catch (err: any) {
                if ((err?.response?.status ?? err?.status) === 401) {
                    toast.error('Please log in to watch')
                    setTimeout(() => router.push(`/${locale}/signin`), 1500)
                }
                throw err
            }
        },
        enabled:
            !!event &&
            (Boolean(event.isAssetOnly) ||
                !event.isLivestream ||
                canFetchLivestreamPlayback),
        retry: 0,
        staleTime: 0,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        refetchInterval: (query) => {
            if (!event?.isLivestream || event.isAssetOnly) return false
            if (query.state.data?.playbackUrl) return false

            const appStatus = String(event.livestream?.appStatus || '').toLowerCase()
            if (appStatus === 'ended') return false

            const errorStatus = Number(
                (query.state.error as any)?.response?.status ??
                (query.state.error as any)?.status
            )
            if (errorStatus === 401 || errorStatus === 403) return false

            if (!hasEventStarted && appStatus !== 'live' && appStatus !== 'active') return false

            return 4_000
        },
    })

    const isOwnerViewer = useMemo(() => {
        const oid = event?.ownerId || event?.organiserUserId || event?.userId
        return !!viewerUserId && !!oid && viewerUserId === oid
    }, [viewerUserId, event])

    const { data: goLiveConfig, isFetching: isLoadingGoLiveConfig, refetch: fetchGoLiveConfig } = useQuery({
        queryKey: ['goLiveConfig', streamId],
        queryFn: () => getStreamGoLiveConfig(streamId as string),
        enabled: false,
    })

    // Loading
    if (isLoadingEvent || isLoadingPlayback) {
        return (
            <div className="flex h-screen flex-col items-center justify-center bg-black gap-4">
                <div className="h-14 w-14 rounded-full border-4 border-primary/25 border-t-primary animate-spin shadow-[0_0_24px_rgba(var(--primary),0.45)]" />
                <p className="text-[11px] font-black uppercase tracking-widest text-white/40">Loading</p>
            </div>
        )
    }

    // Error helper
    const renderError = (title: string, msg: string, signIn = false) => (
        <main className="h-screen flex flex-col items-center justify-center bg-black px-6 relative overflow-hidden">
            {event?.coverImageUrl && (
                <img src={event.coverImageUrl} className="absolute inset-0 h-full w-full object-cover opacity-10 blur-2xl scale-110" alt="" />
            )}
            <div className="relative z-10 flex flex-col items-center text-center">
                <div className="h-20 w-20 flex items-center justify-center rounded-full bg-primary/20 mb-6 border border-primary/30">
                    <AlertTriangle className="h-10 w-10 text-primary" />
                </div>
                <h2 className="text-2xl font-black uppercase tracking-wider text-white mb-2">{title}</h2>
                <p className="text-sm text-white/50 max-w-sm leading-relaxed">{msg}</p>
                <button
                    onClick={() => signIn ? router.push(`/${locale}/signin`) : router.back()}
                    className="mt-8 bg-primary text-white px-8 py-3 rounded-2xl text-[11px] font-black uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-lg"
                >
                    {signIn ? 'Sign In to Continue' : 'Return to Browse'}
                </button>
            </div>
        </main>
    )

    if (eventError || !event) {
        return renderError(
            'Access Denied',
            (eventError as any)?.response?.data?.message || (eventError as any)?.message || 'You do not have permission to view this content.',
            true,
        )
    }
    if (!isReplayAssetRoute && event.isLivestream && canonicalLiveStreamId) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-[#05050b] px-4 pt-24 text-white">
                <p className="text-sm font-semibold text-white/60">Opening the live player…</p>
            </main>
        )
    }
    const streamAppStatus = String(event.livestream?.appStatus || '').toLowerCase()
    if (event.isLivestream && streamAppStatus === 'ended') {
        return renderError('Stream Ended', 'This livestream has ended.', false)
    }

    const playbackErrorStatus =
        (playbackError as any)?.response?.status ?? (playbackError as any)?.status
    const playbackErrorMessage = String(
        (playbackError as any)?.response?.data?.message ||
        (playbackError as any)?.message ||
        ''
    ).toLowerCase()
    const isNotLiveYetPlaybackError =
        event.isLivestream &&
        [400, 404, 408, 409, 425, 429].includes(Number(playbackErrorStatus)) &&
        (playbackErrorMessage.includes('not available for watching') ||
            playbackErrorMessage.includes('not available for viewing') ||
            playbackErrorMessage.includes('has not started') ||
            playbackErrorMessage.includes('not started') ||
            playbackErrorMessage.includes('not live') ||
            playbackErrorMessage.includes('not currently live') ||
            playbackErrorMessage.includes('not currently streaming'))
    const isPendingPlaybackError =
        !playbackErrorStatus ||
        [400, 404, 408, 409, 425, 429].includes(playbackErrorStatus) ||
        playbackErrorStatus >= 500
    const isWaitingForLivePlayback =
        event.isLivestream &&
        streamAppStatus !== 'ended' &&
        (!playbackError || isPendingPlaybackError || isNotLiveYetPlaybackError)
    if (playbackError && !isWaitingForLivePlayback) {
        const msg = (playbackError as any)?.response?.data?.message || (playbackError as any)?.message || 'Playback is temporarily unavailable.'
        return renderError('Stream Unavailable', msg, playbackErrorStatus === 401)
    }

    const playbackUrl = playback?.playbackUrl || ''
    const isIdle = event.isLivestream && !playbackUrl

    // Pre-live idle screen
    if (isIdle) {
        return (
            <main className="relative h-screen bg-black text-white overflow-hidden">
                <div className="absolute inset-0">
                    {event.coverImageUrl && <img src={event.coverImageUrl} className="h-full w-full object-cover opacity-20 blur-xl scale-110" alt="" />}
                    <div className="absolute inset-0 bg-gradient-to-b from-black/80 to-black" />
                </div>
                <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
                    <div className="mb-10 h-24 w-24 flex items-center justify-center rounded-full bg-white/5 border border-white/10 backdrop-blur-xl">
                        <Radio className="h-10 w-10 animate-pulse text-primary" />
                    </div>
                    <p className="max-w-3xl text-3xl md:text-5xl font-black uppercase tracking-tighter">{event.title}</p>
                    <p className="mt-4 text-sm font-bold tracking-[0.25em] text-white/40 uppercase">
                        {streamAppStatus === 'live' || hasEventStarted
                            ? 'Going live — playback will start automatically'
                            : 'Broadcasting Soon'}
                    </p>
                    <p className="mt-3 max-w-md text-sm text-white/50">
                        {streamAppStatus === 'live' || hasEventStarted
                            ? 'Stay on this page. The stream will begin playing as soon as it is ready.'
                            : 'This page will start playing automatically when the broadcast begins.'}
                    </p>

                    {isOwnerViewer && !!streamId && (
                        <div className="mt-12 w-full max-w-md p-6 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-xl">
                            <button
                                onClick={() => fetchGoLiveConfig()}
                                disabled={isLoadingGoLiveConfig}
                                className="w-full bg-primary py-4 text-sm font-black uppercase rounded-xl hover:scale-[1.02] active:scale-95 transition disabled:opacity-50"
                            >
                                {isLoadingGoLiveConfig ? 'Loading…' : 'Go Live with OBS'}
                            </button>
                            {goLiveConfig?.streamUrl && (
                                <div className="mt-6 text-left">
                                    <p className="text-[10px] font-black uppercase text-white/30 mb-2">Ingest URL</p>
                                    <div className="bg-black/60 p-3 flex items-center gap-2 border border-white/5 rounded-xl">
                                        <p className="truncate text-[10px] text-white/50 flex-1">{goLiveConfig.streamUrl}</p>
                                        <button
                                            onClick={() => { navigator.clipboard.writeText(goLiveConfig.streamUrl); toast.success('Copied!') }}
                                            className="shrink-0 text-[10px] font-black text-primary"
                                        >Copy</button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    <button onClick={() => router.back()} className="mt-12 text-xs font-black uppercase tracking-[0.2em] text-white/30 hover:text-white transition">
                        Go Back
                    </button>
                </div>
            </main>
        )
    }

    return (
        <main className="h-screen bg-black overflow-hidden">
            <PlayerShell event={event} playbackUrl={playbackUrl} autoplay={autoplay} />
        </main>
    )
}
