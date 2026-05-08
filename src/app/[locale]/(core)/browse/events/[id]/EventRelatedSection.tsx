import Link from 'next/link'
import RelatedEventsRail from './RelatedEventsRail'
import type { EventItem } from './event-data'

type Props = {
  locale: string
  related: EventItem[]
}

export default function EventRelatedSection({ locale, related }: Props) {
  return (
    <div className="px-4 pb-16 md:px-8 xl:px-10">
      <section className="relative z-10 mx-auto mt-10 w-full max-w-7xl">
        <div className="mb-4 flex items-center justify-between px-1">
          <h2 className="text-3xl font-bold">You May Also Like</h2>
          <Link href={`/${locale}/browse`} className="text-sm font-medium text-white/70 hover:text-white">
            Back to Browse
          </Link>
        </div>
        <RelatedEventsRail related={related} locale={locale} />
      </section>
    </div>
  )
}
