export type ZoneId = 'window' | 'main' | 'counter' | 'vault'

export type ZoneFilter = 'all' | ZoneId

export type TableShape = 'round' | 'rect' | 'counter'

export type TimeSlot = '18:00' | '19:30' | '21:00' | '22:15'

export type PartySize = 2 | 4 | 6 | 8

export type GuestFilter = 'all' | PartySize

export type AmbienceMode = 'candlelight' | 'golden-hour'

export type CameraMode = 'overview' | 'table-focus' | 'pov'

export type TableAvailability = 'available' | 'occupied'

export type TableAvailabilityStatus = 'available' | 'occupied' | 'incompatible'

export type TableVisualStatus =
  | 'available'
  | 'selected'
  | 'occupied'
  | 'incompatible'

export type TastingMenuId = 'seasonal-7' | 'omakase-9' | 'vault-grand'

export type PairingOptionId = 'none' | 'wine' | 'botanical'

export type OccasionOption =
  | 'None'
  | 'Anniversary'
  | 'Birthday'
  | 'Business'
  | 'Proposal'

export type Vec3 = [number, number, number]

export interface TastingMenuOption {
  id: TastingMenuId
  name: string
  pricePerGuest: number
  description: string
  recommendedZones: readonly ZoneId[]
}

export interface PairingOption {
  id: PairingOptionId
  name: string
  pricePerGuest: number
  subtitle: string
}

export interface UserReservation {
  id: string
  code: string
  tableId: string
  tableLabel: string
  zone: ZoneId
  date: string
  timeSlot: TimeSlot
  partySize: number
  menuId: TastingMenuId
  menuName: string
  menuPricePerGuest: number
  pairingId: PairingOptionId
  pairingName: string
  pairingPricePerGuest: number
  totalEstimate: number
  guestName: string
  guestEmail: string
  guestPhone?: string
  occasion: OccasionOption
  dietaryNotes?: string
  createdAt: string
}

export interface RestaurantTable {
  id: string
  label: string
  zone: ZoneId
  shape: TableShape
  capacity: PartySize
  minGuests: number
  position: [number, 0, number]
  rotationY: number
  /** 3/4 closeup focus target (offset slightly so table leaves right-side room for drawer) */
  cameraTarget: Vec3
  /** 3/4 closeup camera position (~y = 2.8) */
  cameraPos: Vec3
  /** Seated eye-level camera position (~y = 1.32 above table floor) */
  seatPovPos: Vec3
  /** Seated eye-level look target across candle & crystal glasses toward the hero view */
  seatPovTarget: Vec3
  viewNote: string
  tastingTier: string
  availability: Record<TimeSlot, TableAvailability>
}

export interface ZoneDefinition {
  id: ZoneFilter
  label: string
  subtitle: string
  cameraPos: Vec3
  cameraTarget: Vec3
}
