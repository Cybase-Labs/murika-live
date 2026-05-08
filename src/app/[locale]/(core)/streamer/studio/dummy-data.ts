export type StudioTemplate = {
  id: string
  name: string
  category: string
  defaultDuration: string
  ticketType: 'free' | 'paid'
  defaultPrice: number
}

export type CoHost = {
  id: string
  name: string
  role: string
  status: 'invited' | 'accepted' | 'pending'
}

export type RevenuePreset = {
  id: string
  label: string
  price: number
  perks: string
}

export const STUDIO_TEMPLATES: StudioTemplate[] = [
  {
    id: 'tpl-music-live',
    name: 'Music Live Night',
    category: 'Music',
    defaultDuration: '2h',
    ticketType: 'paid',
    defaultPrice: 29,
  },
  {
    id: 'tpl-artist-qa',
    name: 'Artist Q&A',
    category: 'Talks',
    defaultDuration: '1h',
    ticketType: 'free',
    defaultPrice: 0,
  },
  {
    id: 'tpl-release-party',
    name: 'Album Release Party',
    category: 'Music',
    defaultDuration: '90m',
    ticketType: 'paid',
    defaultPrice: 19,
  },
]

export const STUDIO_COHOSTS: CoHost[] = [
  { id: 'co1', name: 'Aline N.', role: 'Moderator', status: 'accepted' },
  { id: 'co2', name: 'Kigali Sound Team', role: 'Audio Engineer', status: 'invited' },
  { id: 'co3', name: 'Nadia U.', role: 'Guest Artist', status: 'pending' },
]

export const STUDIO_REVENUE_PRESETS: RevenuePreset[] = [
  { id: 'rv1', label: 'Standard', price: 19, perks: 'Live + 7-day replay' },
  { id: 'rv2', label: 'All Access', price: 29, perks: 'Live + 30-day replay + chat badge' },
  { id: 'rv3', label: 'VIP', price: 59, perks: 'All Access + backstage Q&A pass' },
]

export const STUDIO_DUMMY_METRICS = {
  concurrent: 1248,
  chatPerMin: 63,
  avgWatchMinutes: 31,
  estimatedPaidViewers: 412,
}
