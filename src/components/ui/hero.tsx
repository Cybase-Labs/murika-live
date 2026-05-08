"use client"

import { Search } from "lucide-react"
import styles from "@/components/styles/hero.module.css"
import { useTranslations } from "next-intl"
import AdaptiveImage from "./image"

interface HeroSectionProps {
  searchValue?: string
  onSearchChange?: (value: string) => void
  onSearch?: () => void
  onKeyPress?: (e: React.KeyboardEvent<HTMLInputElement>) => void
}

export default function HeroSection({
  searchValue = "",
  onSearchChange,
  onSearch,
  onKeyPress
}: HeroSectionProps) {
  const t = useTranslations("marketPlace")

  return (
    <div
      className={`relative overflow-hidden mx-auto px-4 sm:px-8 md:px-16 lg:px-16 z-30 w-[95vw] md:w-[90vw] lg:w-[90vw] max-w-7xl`}
      style={{
        minHeight: "35vh",
        maxHeight: "75vh",
      }}
    >  
    <AdaptiveImage
    src="/images/back-ground.png"
    alt=""
    fill
    priority
    blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB..."
    className="object-cover object-center -z-10"
    />

      {/* Dark Overlay */}
      <div
        className="absolute top-0 left-0 w-full h-full"
        style={{ background: "rgba(0, 0, 0, 0.55)" }}
      />

      {/* Content wrapper - full height with vertical centering */}
      <div className="relative z-40 w-full h-full min-h-[35vh] flex items-center justify-center py-8 sm:py-12">
        {/* Grid layout - 2 equal columns on desktop for even distribution */}
        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          {/* Left Column - Title and Search (centered in its column) */}
          <div className="flex justify-center md:justify-start">
            <div className="w-full max-w-xl px-2 sm:px-0">
              {/* Title Section */}
              <div className="mb-6 sm:mb-10 md:mb-12 lg:mb-16 text-center md:text-left">
                <h1 className="text-2xl uppercase sm:text-3xl md:text-5xl lg:text-6xl xl:text-7xl font-bold text-white mb-3 sm:mb-4 md:mb-6 leading-tight">
                  {t("title")}
                </h1>
                <p className="text-white/80 text-xs sm:text-lg md:text-lg lg:text-lg leading-relaxed max-w-md mx-auto md:mx-0">
                  {t("subtitle")}
                </p>
              </div>

              {/* Search Bar */}
              <div className="w-full">
                {/* Mobile: Stacked layout */}
                <div className="flex flex-col sm:hidden gap-3">
                  <div className="flex items-center bg-white rounded-lg px-4 py-3 shadow-lg">
                    <Search className="w-4 h-4 text-gray-500 shrink-0" />
                    <input
                      type="text"
                      placeholder={t("heroSearchPlaceholder")}
                      value={searchValue}
                      onChange={(e) => onSearchChange?.(e.target.value)}
                      onKeyPress={onKeyPress}
                      className="flex-1 bg-transparent ml-3 text-sm placeholder-gray-500 focus:outline-none font-medium"
                    />
                  </div>
                  <button
                    onClick={onSearch}
                    className="w-full py-3 bg-black text-white rounded-lg hover:bg-gray-900 transition-colors text-sm font-semibold"
                  >
                    {t("heroSearchButton")}
                  </button>
                </div>

                {/* Desktop: Inline layout */}
                <div className="hidden sm:flex items-center bg-white rounded-md px-4 md:px-5 py-2.5 shadow-md shadow-white/20">
                  <Search className="w-4 h-4 md:w-5 md:h-5 text-black shrink-0" />
                  <input
                    type="text"
                    placeholder={t("heroSearchPlaceholder")}
                    value={searchValue}
                    onChange={(e) => onSearchChange?.(e.target.value)}
                    onKeyPress={onKeyPress}
                    className="flex-1 bg-transparent ml-3 md:ml-4 text-sm md:text-base placeholder-black focus:outline-none font-medium min-w-0"
                  />
                  <button
                    onClick={onSearch}
                    className="ml-3 md:ml-4 shrink-0 px-4 md:px-6 py-2 bg-black text-white rounded-md hover:bg-gray-900 transition-colors text-sm md:text-base font-semibold"
                  >
                    {t("heroSearchButton")}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Portrait Stack (centered in its column, hidden on mobile) */}
          <div className="hidden md:flex justify-center">
            <div className="relative w-[280px] lg:w-[350px] xl:w-[420px] h-[220px] lg:h-[280px] xl:h-[300px] pointer-events-none">
              {/* Left portrait */}
              <div className="absolute left-0 top-8 lg:top-10 z-10 w-[120px] lg:w-[160px] xl:w-[200px] h-[160px] lg:h-[210px] xl:h-[260px] rounded-2xl overflow-hidden shadow-2xl">
                <AdaptiveImage
                  src="/images/amasunzu-art.png"
                  alt="portrait 1"
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Center portrait (main) */}
              <div className="absolute left-24 lg:left-32 xl:left-44 top-12 lg:top-16 xl:top-20 z-20 w-[120px] lg:w-[160px] xl:w-[200px] h-[160px] lg:h-[210px] xl:h-[260px] rounded-2xl overflow-hidden shadow-2xl bg-white">
                <AdaptiveImage
                  src="/images/art-portrait.png"
                  alt="portrait 2"
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Right portrait (object/art) */}
              <div className="absolute left-[200px] lg:left-[280px] xl:left-[360px] top-2 lg:top-4 xl:top-6 z-30 w-[80px] lg:w-[110px] xl:w-[140px] h-[110px] lg:h-[145px] xl:h-[180px] rounded-2xl overflow-hidden shadow-2xl bg-white">
                <AdaptiveImage
                  src="/images/ikibindi.png"
                  alt="portrait 3"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  )
}
