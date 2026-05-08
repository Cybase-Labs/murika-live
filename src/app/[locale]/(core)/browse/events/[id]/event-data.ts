export type EventItem = {
  id: string
  title: string
  artist: string
  image: string
  badge: string
  isLive: boolean
  startAt: string
  description: string
  venue: string
  genre: string
  rewatch: string
}

export const EVENTS: EventItem[] = [
  {
    id: '1',
    title: 'DO YOU FEEL LOVE — Live From Nashville',
    artist: 'Bad Omens',
    image: '/images/hero-image.png',
    badge: 'All Access',
    isLive: true,
    startAt: '2026-04-14T18:00:00.000Z',
    description:
      'From backstage moments to full-stage power, this set captures every loud and emotional turn of the night with cinematic energy and crowd-level intensity.',
    venue: 'VEEPS',
    genre: 'Rock',
    rewatch: 'Available for 5 years after purchase',
  },
  {
    id: '2',
    title: 'An Evening with Bright Eyes & Cursive',
    artist: 'Bright Eyes',
    image: '/images/events-knowledgehub.jpeg',
    badge: 'All Access',
    isLive: false,
    startAt: '2026-04-18T18:00:00.000Z',
    description:
      'A deeply personal night of storytelling, layered arrangements, and emotional performances that blend nostalgia with fresh improvisation.',
    venue: 'VEEPS',
    genre: 'Alternative',
    rewatch: 'Available for 5 years after purchase',
  },
  {
    id: '3',
    title: '311 Live From Las Vegas | Night 1',
    artist: '311',
    image: '/images/landing1.png',
    badge: 'All Access',
    isLive: false,
    startAt: '2026-04-20T18:00:00.000Z',
    description:
      'An energetic set with fan-favorite classics, live-only transitions, and a crowd that never lets the momentum drop.',
    venue: 'VEEPS',
    genre: 'Rock',
    rewatch: 'Available for 5 years after purchase',
  },
  {
    id: '4',
    title: 'Live with The Seattle Symphony',
    artist: 'The Head And The Heart',
    image: '/images/landing2.png',
    badge: 'All Access',
    isLive: false,
    startAt: '2026-04-21T18:00:00.000Z',
    description:
      'An orchestral-meets-indie performance that expands familiar songs into sweeping cinematic arrangements.',
    venue: 'VEEPS',
    genre: 'Indie',
    rewatch: 'Available for 5 years after purchase',
  },
  {
    id: '5',
    title: "Best of All Worlds Tour · Director's Cut",
    artist: 'Sammy Hagar',
    image: '/images/art-image-1.png',
    badge: 'All Access',
    isLive: false,
    startAt: '2026-04-22T18:00:00.000Z',
    description:
      'Director-cut footage, extended solos, and behind-the-scenes moments from one of the most electric tours of the year.',
    venue: 'VEEPS',
    genre: 'Classic Rock',
    rewatch: 'Available for 5 years after purchase',
  },
  {
    id: '6',
    title: 'Here Comes The Whimsy',
    artist: 'Eugene Mirman',
    image: '/images/for_clients.jpeg',
    badge: 'All Access',
    isLive: false,
    startAt: '2026-04-23T18:00:00.000Z',
    description:
      'Offbeat storytelling and rapid-fire comedy in a set that moves from surreal observations to sharp social humor.',
    venue: 'VEEPS',
    genre: 'Comedy',
    rewatch: 'Available for 5 years after purchase',
  },
  {
    id: '7',
    title: 'LOST IN HEAVEN — Live from The O2',
    artist: 'Chase Atlantic',
    image: '/images/art-image-2.png',
    badge: 'All Access',
    isLive: false,
    startAt: '2026-04-24T18:00:00.000Z',
    description:
      'An atmospheric arena performance with immersive lighting, layered synths, and a massive crowd singalong.',
    venue: 'VEEPS',
    genre: 'Electronic',
    rewatch: 'Available for 5 years after purchase',
  },
  {
    id: '8',
    title: "'Tenterhooks' Album Release — Live in LA",
    artist: 'Silversun Pickups',
    image: '/images/art-image-3.png',
    badge: 'All Access',
    isLive: false,
    startAt: '2026-04-25T18:00:00.000Z',
    description:
      'A release-night celebration with first-live performances, deep cuts, and intimate artist commentary.',
    venue: 'VEEPS',
    genre: 'Alternative',
    rewatch: 'Available for 5 years after purchase',
  },
  {
    id: '9',
    title: 'Live from Auditorio Nacional, CDMX',
    artist: 'The Warning',
    image: '/images/for_creatives.jpeg',
    badge: 'All Access',
    isLive: false,
    startAt: '2026-04-26T18:00:00.000Z',
    description:
      'A high-energy stadium show featuring heavy riffs, flawless execution, and nonstop audience interaction.',
    venue: 'VEEPS',
    genre: 'Metal',
    rewatch: 'Available for 5 years after purchase',
  },
  {
    id: '10',
    title: 'Live From Marathon Music Works',
    artist: 'Say Anything',
    image: '/images/general/portfolio.jpeg',
    badge: 'All Access',
    isLive: false,
    startAt: '2026-04-27T18:00:00.000Z',
    description:
      'A high-impact live session with fan requests, spontaneous moments, and a setlist built for longtime listeners.',
    venue: 'VEEPS',
    genre: 'Alternative',
    rewatch: 'Available for 5 years after purchase',
  },
]
