'use client'

import InlineRail from '../InlineRail'

type Props = {
  title: string
  ctaLabel: string
  isLoading: boolean
  children: React.ReactNode
}

export default function LiveComingSoonRow({ title, ctaLabel, isLoading, children }: Props) {
  return (
    <InlineRail title={title} ctaLabel={ctaLabel}>
      {isLoading ? (
        <div className="flex gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-[215px] w-72 animate-pulse rounded-xl bg-white/5" />
          ))}
        </div>
      ) : (
        children
      )}
    </InlineRail>
  )
}
