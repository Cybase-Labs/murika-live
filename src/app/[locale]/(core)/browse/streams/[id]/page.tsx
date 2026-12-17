import BrowseEventDetailsPage from '../../events/[id]/page'

export { generateMetadata } from '../../events/[id]/page'

type Props = {
  params: Promise<{ locale: string; id: string }>
  searchParams: Promise<{ source?: string }>
}

export default function BrowseStreamDetailsPage(props: Props) {
  return <BrowseEventDetailsPage params={props.params} />
}
