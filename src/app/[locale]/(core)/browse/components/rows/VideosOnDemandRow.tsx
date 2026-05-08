'use client'

import InlineRail from '../InlineRail'

type Props = {
  title: string
  ctaLabel: string
  children: React.ReactNode
}

export default function VideosOnDemandRow({ title, ctaLabel, children }: Props) {
  return (
    <InlineRail title={title} ctaLabel={ctaLabel}>
      {children}
    </InlineRail>
  )
}
