export type ZoneId = 'window' | 'main' | 'counter' | 'vault'

export type ZoneFilter = 'all' | ZoneId

export type TableShape = 'round' | 'rect' | 'counter'

export type TimeSlot = '18:00' | '19:30' | '21:00' | '22:15'

export type PartySize = 2 | 4 | 6 | 8

export type AmbienceMode = 'candlelight' | 'golden-hour'

export type CameraMode = 'overview' | 'table-focus' | 'pov'

export type TableAvailability = 'available' | 'occupied'

export type TableVisualStatus = 'available' | 'selected' | 'occupied' | 'muted'

export type Vec3 = [number, number, number]

export interface RestaurantTable {
  id: string
  label: string
  zone: ZoneId
  shape: TableShape
  capacity: PartySize
  minGuests: number
  position: [number, 0, number]
  rotationY: number
  cameraTarget: Vec3
  cameraPos: Vec3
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
