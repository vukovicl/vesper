import type {
  OccasionOption,
  PairingOption,
  TastingMenuId,
  TastingMenuOption,
  ZoneId,
} from '../types/reservation.ts'

export const TASTING_MENUS: readonly TastingMenuOption[] = [
  {
    id: 'seasonal-7',
    name: '7-Course Seasonal Tasting',
    pricePerGuest: 145,
    description:
      'Adriatic crudo, smoked celeriac velouté, line-caught sea bass & dry-aged venison.',
    recommendedZones: ['window', 'main'],
  },
  {
    id: 'omakase-9',
    name: "9-Course Chef's Omakase",
    pricePerGuest: 195,
    description:
      'Live counter progression plated course-by-course directly from the open hearth.',
    recommendedZones: ['counter'],
  },
  {
    id: 'vault-grand',
    name: 'Grand Vault Tasting',
    pricePerGuest: 220,
    description:
      'Cellar-curated nine-course banquet featuring Istrian white truffle & tableside reserve pours.',
    recommendedZones: ['vault'],
  },
]

export const PAIRING_OPTIONS: readonly PairingOption[] = [
  {
    id: 'none',
    name: 'No Pairing',
    pricePerGuest: 0,
    subtitle: 'À la carte cellar list at the table',
  },
  {
    id: 'wine',
    name: 'Sommelier Wine Pairing',
    pricePerGuest: 85,
    subtitle: 'Curated Old World & rare Croatian vintages',
  },
  {
    id: 'botanical',
    name: 'Botanical Zero-Proof Pairing',
    pricePerGuest: 55,
    subtitle: 'House ferments, cold infusions & mountain botanicals',
  },
]

export const OCCASION_OPTIONS: readonly OccasionOption[] = [
  'None',
  'Anniversary',
  'Birthday',
  'Business',
  'Proposal',
]

export function getDefaultMenuIdForZone(zone: ZoneId): TastingMenuId {
  if (zone === 'counter') return 'omakase-9'
  if (zone === 'vault') return 'vault-grand'
  return 'seasonal-7'
}
