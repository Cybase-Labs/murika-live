type ChatMessage = {
  id: string
  user: string
  text: string
}

type ReactionTotals = {
  fire: number
  clap: number
  love: number
}

type Recommendation = {
  id: string
  title: string
  artist: string
  image: string
  reason: string
}

export const VIEWER_DEFAULT_MESSAGES: ChatMessage[] = [
  { id: '1', user: 'Aline', text: 'Audio sounds crisp on my side.' },
  { id: '2', user: 'Mika', text: 'Love this intro, crowd energy is wild.' },
  { id: '3', user: 'Teta', text: 'Setlist prediction: track 3 is next.' },
]

export const VIEWER_DEFAULT_REACTIONS: ReactionTotals = {
  fire: 14,
  clap: 9,
  love: 22,
}

export const VIEWER_DUMMY_ENTITLEMENT = {
  hasAccess: true,
  planName: 'All Access Pass',
  replayExpiresInDays: 37,
  seatsUsed: 1,
  seatsTotal: 2,
}

export const VIEWER_DUMMY_RECOMMENDATIONS: Recommendation[] = [
  {
    id: '7',
    title: 'LOST IN HEAVEN — Live from The O2',
    artist: 'Chase Atlantic',
    image: '/images/art-image-2.png',
    reason: 'Because you watched Electronic live sessions',
  },
  {
    id: '8',
    title: "'Tenterhooks' Album Release — Live in LA",
    artist: 'Silversun Pickups',
    image: '/images/art-image-3.png',
    reason: 'Similar crowd and genre taste',
  },
  {
    id: '9',
    title: 'Live from Auditorio Nacional, CDMX',
    artist: 'The Warning',
    image: '/images/for_creatives.jpeg',
    reason: 'Popular among replay viewers this week',
  },
]

export type { ChatMessage, ReactionTotals, Recommendation }
