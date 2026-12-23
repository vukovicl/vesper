import type {
  GuestFilter,
  PartySize,
  RestaurantTable,
  TimeSlot,
  ZoneDefinition,
  ZoneId,
} from '../types/reservation.ts'

export const HALL_DIMENSIONS = {
  width: 16,
  depth: 12,
  wallHeight: 5.2,
  vaultElevation: 0.15,
} as const

export const TIME_SLOTS: readonly TimeSlot[] = ['18:00', '19:30', '21:00', '22:15']

export const PARTY_SIZES: readonly PartySize[] = [2, 4, 6, 8]

export const GUEST_FILTER_OPTIONS: readonly GuestFilter[] = ['all', 2, 4, 6, 8]

export const ZONE_DISPLAY_NAMES: Record<ZoneId, string> = {
  window: 'WINDOW ALCOVE',
  main: 'MAIN DINING HALL',
  counter: "CHEF'S COUNTER",
  vault: 'PRIVATE VAULT',
}

export const PALETTE = {
  background: '#0E0C0B',
  stoneDeep: '#2A2420',
  travertine: '#C9BEB0',
  brass: '#C8A26A',
  candlelight: '#FFAE52',
  ivory: '#F4EFEA',
  tableAvailable: '#C8A26A',
  tableSelected: '#FFF1D6',
  tableOccupied: '#3B322E',
} as const

export const DEFAULT_CAMERA = {
  position: [10.5, 9.5, 11.5] as [number, number, number],
  target: [0, 0.4, 0] as [number, number, number],
  fov: 38,
}

export const ZONES: readonly ZoneDefinition[] = [
  {
    id: 'all',
    label: 'ALL ZONES',
    subtitle: 'Full Architectural Floorplan',
    cameraPos: [10.5, 9.5, 11.5],
    cameraTarget: [0, 0.4, 0],
  },
  {
    id: 'window',
    label: 'WINDOW',
    subtitle: 'Arched Promenade Alcoves',
    cameraPos: [1.6, 5.4, 6.2],
    cameraTarget: [-5.4, 1.0, 0.6],
  },
  {
    id: 'main',
    label: 'MAIN HALL',
    subtitle: 'Central Gallery Seating',
    cameraPos: [5.4, 6.8, 8.6],
    cameraTarget: [-0.4, 0.5, 1.4],
  },
  {
    id: 'counter',
    label: "CHEF'S COUNTER",
    subtitle: 'Open Kitchen Monolith',
    cameraPos: [2.8, 4.4, 2.8],
    cameraTarget: [-0.4, 1.1, -4.1],
  },
  {
    id: 'vault',
    label: 'PRIVATE VAULT',
    subtitle: 'Elevated Brass Sanctuary',
    cameraPos: [10.2, 6.2, 6.8],
    cameraTarget: [5.0, 0.7, 0.3],
  },
]

/**
 * 12 curated tables inside the 16 x 12 architectural dining room (centered at 0, 0, 0).
 * Each table includes 3/4 Table Focus framing (with right-side breathing room) and Seat POV coordinates.
 */
export const TABLES: readonly RestaurantTable[] = [
  // WINDOW ALCOVE (x = -5.2, aligned with the 3 tall left-wall arched windows)
  {
    id: 'T01',
    label: 'Table 01',
    zone: 'window',
    shape: 'round',
    capacity: 2,
    minGuests: 1,
    position: [-5.2, 0, -2.5],
    rotationY: 0,
    cameraTarget: [-4.85, 0.88, -2.5],
    cameraPos: [-1.8, 2.75, -0.35],
    seatPovPos: [-5.1, 1.32, -1.78],
    seatPovTarget: [-7.9, 1.55, -2.75],
    viewNote: 'North arch window framing dusk light and the adjacent wine cellar niche',
    tastingTier: '7-Course Seasonal Tasting',
    availability: {
      '18:00': 'available',
      '19:30': 'occupied',
      '21:00': 'available',
      '22:15': 'available',
    },
  },
  {
    id: 'T02',
    label: 'Table 02',
    zone: 'window',
    shape: 'round',
    capacity: 2,
    minGuests: 1,
    position: [-5.2, 0, 0.7],
    rotationY: 0,
    cameraTarget: [-4.85, 0.88, 0.7],
    cameraPos: [-1.8, 2.75, 2.85],
    seatPovPos: [-5.1, 1.32, 1.42],
    seatPovTarget: [-7.9, 1.55, 0.45],
    viewNote: 'Center panoramic arch window overlooking the evening promenade',
    tastingTier: '7-Course Seasonal Tasting',
    availability: {
      '18:00': 'occupied',
      '19:30': 'available',
      '21:00': 'available',
      '22:15': 'available',
    },
  },
  {
    id: 'T03',
    label: 'Table 03',
    zone: 'window',
    shape: 'round',
    capacity: 2,
    minGuests: 1,
    position: [-5.2, 0, 3.9],
    rotationY: 0,
    cameraTarget: [-4.85, 0.88, 3.9],
    cameraPos: [-1.8, 2.75, 6.05],
    seatPovPos: [-5.1, 1.32, 4.62],
    seatPovTarget: [-7.9, 1.55, 3.65],
    viewNote: 'South corner arch alcove with warm twilight reflection across walnut',
    tastingTier: '7-Course Seasonal Tasting',
    availability: {
      '18:00': 'available',
      '19:30': 'available',
      '21:00': 'occupied',
      '22:15': 'available',
    },
  },

  // MAIN DINING HALL (central gallery aligned with structural columns at x = -1.8, -0.4, +1.0)
  {
    id: 'T04',
    label: 'Table 04',
    zone: 'main',
    shape: 'rect',
    capacity: 4,
    minGuests: 2,
    position: [-1.8, 0, -0.6],
    rotationY: 0,
    cameraTarget: [-1.45, 0.85, -0.6],
    cameraPos: [1.1, 2.85, 2.35],
    seatPovPos: [-1.44, 1.32, 0.14],
    seatPovTarget: [-3.9, 1.55, -3.9],
    viewNote: 'Front-row gallery salon facing the open chef pass and north window light',
    tastingTier: '7-Course Seasonal Tasting',
    availability: {
      '18:00': 'available',
      '19:30': 'occupied',
      '21:00': 'available',
      '22:15': 'available',
    },
  },
  {
    id: 'T05',
    label: 'Table 05',
    zone: 'main',
    shape: 'rect',
    capacity: 4,
    minGuests: 2,
    position: [1.0, 0, 1.9],
    rotationY: 0,
    cameraTarget: [1.35, 0.85, 1.9],
    cameraPos: [3.85, 2.85, 4.85],
    seatPovPos: [1.36, 1.32, 2.64],
    seatPovTarget: [-3.4, 1.65, -2.5],
    viewNote: 'Warm brass-pendant salon framed beside the Private Vault filigree screen',
    tastingTier: '7-Course Seasonal Tasting',
    availability: {
      '18:00': 'occupied',
      '19:30': 'available',
      '21:00': 'occupied',
      '22:15': 'available',
    },
  },
  {
    id: 'T06',
    label: 'Table 06',
    zone: 'main',
    shape: 'rect',
    capacity: 4,
    minGuests: 2,
    position: [-0.4, 0, 4.3],
    rotationY: 0,
    cameraTarget: [-0.05, 0.85, 4.3],
    cameraPos: [2.55, 2.9, 7.3],
    seatPovPos: [-0.04, 1.32, 5.04],
    seatPovTarget: [-1.4, 1.6, -4.4],
    viewNote: 'Center-axis statement table commanding the full architectural sightline',
    tastingTier: '9-Course Signature Tasting',
    availability: {
      '18:00': 'available',
      '19:30': 'available',
      '21:00': 'available',
      '22:15': 'occupied',
    },
  },
  {
    id: 'T07',
    label: 'Table 07',
    zone: 'main',
    shape: 'round',
    capacity: 2,
    minGuests: 1,
    position: [1.0, 0, -0.6],
    rotationY: 0,
    cameraTarget: [1.35, 0.85, -0.6],
    cameraPos: [3.6, 2.75, 2.1],
    seatPovPos: [1.74, 1.32, -0.58],
    seatPovTarget: [-4.6, 1.65, -2.8],
    viewNote: 'Intimate bistro circle with direct sightline to the marble counter pass',
    tastingTier: '7-Course Seasonal Tasting',
    availability: {
      '18:00': 'available',
      '19:30': 'available',
      '21:00': 'available',
      '22:15': 'occupied',
    },
  },
  {
    id: 'T08',
    label: 'Table 08',
    zone: 'main',
    shape: 'round',
    capacity: 2,
    minGuests: 1,
    position: [-1.8, 0, 1.9],
    rotationY: 0,
    cameraTarget: [-1.45, 0.85, 1.9],
    cameraPos: [0.95, 2.75, 4.65],
    seatPovPos: [-1.06, 1.32, 1.94],
    seatPovTarget: [-7.2, 1.6, 0.7],
    viewNote: 'Quiet central duo bathed in golden cross-light from the middle arch',
    tastingTier: '7-Course Seasonal Tasting',
    availability: {
      '18:00': 'available',
      '19:30': 'occupied',
      '21:00': 'available',
      '22:15': 'available',
    },
  },

  // CHEF'S COUNTER (z = -3.8 along the monolithic dark marble open-kitchen bar)
  {
    id: 'C01',
    label: 'Counter 01',
    zone: 'counter',
    shape: 'counter',
    capacity: 2,
    minGuests: 1,
    position: [-1.8, 0, -3.8],
    rotationY: 0,
    cameraTarget: [-1.5, 1.12, -4.0],
    cameraPos: [0.55, 2.75, -1.2],
    seatPovPos: [-2.18, 1.38, -3.14],
    seatPovTarget: [-1.45, 1.38, -5.6],
    viewNote: 'West marble pass seats directly facing the pastry & plating station',
    tastingTier: "9-Course Chef's Omakase",
    availability: {
      '18:00': 'available',
      '19:30': 'available',
      '21:00': 'occupied',
      '22:15': 'available',
    },
  },
  {
    id: 'C02',
    label: 'Counter 02',
    zone: 'counter',
    shape: 'counter',
    capacity: 2,
    minGuests: 1,
    position: [1.0, 0, -3.8],
    rotationY: 0,
    cameraTarget: [1.3, 1.12, -4.0],
    cameraPos: [3.35, 2.75, -1.2],
    seatPovPos: [0.62, 1.38, -3.14],
    seatPovTarget: [1.3, 1.38, -5.6],
    viewNote: 'East marble pass seats with hearth view and sommelier decanting bar',
    tastingTier: "9-Course Chef's Omakase",
    availability: {
      '18:00': 'occupied',
      '19:30': 'available',
      '21:00': 'available',
      '22:15': 'occupied',
    },
  },

  // PRIVATE VAULT (x = 5.2 on the elevated y = 0.15 dais behind brushed brass screen)
  {
    id: 'V01',
    label: 'Vault 01',
    zone: 'vault',
    shape: 'rect',
    capacity: 6,
    minGuests: 4,
    position: [5.2, 0, -1.8],
    rotationY: 0,
    cameraTarget: [5.55, 1.0, -1.8],
    cameraPos: [8.8, 3.15, 1.55],
    seatPovPos: [6.18, 1.47, -1.8],
    seatPovTarget: [-3.8, 1.65, -2.6],
    viewNote: 'Elevated cellar salon beside illuminated grand cru vintage niches',
    tastingTier: 'Private Cellar Pairing (6 Guests)',
    availability: {
      '18:00': 'available',
      '19:30': 'occupied',
      '21:00': 'available',
      '22:15': 'available',
    },
  },
  {
    id: 'V02',
    label: 'Vault 02',
    zone: 'vault',
    shape: 'rect',
    capacity: 8,
    minGuests: 6,
    position: [5.2, 0, 2.5],
    rotationY: 0,
    cameraTarget: [5.6, 1.0, 2.5],
    cameraPos: [9.2, 3.35, 6.2],
    seatPovPos: [6.22, 1.47, 2.2],
    seatPovTarget: [-4.4, 1.65, -0.4],
    viewNote: 'Grand architectural feast table framed by brushed-brass filigree panels',
    tastingTier: 'Grand Sommelier Table (8 Guests)',
    availability: {
      '18:00': 'available',
      '19:30': 'available',
      '21:00': 'occupied',
      '22:15': 'available',
    },
  },
]

export function isTableEligibleForParty(
  table: RestaurantTable,
  partySize: PartySize,
): boolean {
  return partySize >= table.minGuests && partySize <= table.capacity
}

export function isTableBookable(
  table: RestaurantTable,
  timeSlot: TimeSlot,
  partySize: PartySize,
): boolean {
  return (
    table.availability[timeSlot] === 'available' &&
    isTableEligibleForParty(table, partySize)
  )
}
