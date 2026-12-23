import { useCursor } from '@react-three/drei'
import { useState } from 'react'
import {
  HALL_DIMENSIONS,
  isTableBookable,
  PALETTE,
  TABLES,
} from '../data/tables.ts'
import { useBookingStore } from '../store/useBookingStore.ts'
import type { RestaurantTable, TableVisualStatus } from '../types/reservation.ts'

function getTableDimensions(table: RestaurantTable): {
  width: number
  depth: number
  radius: number
  ringInner: number
  ringOuter: number
} {
  if (table.shape === 'round') {
    return {
      width: 1.04,
      depth: 1.04,
      radius: 0.52,
      ringInner: 0.88,
      ringOuter: 0.94,
    }
  }
  if (table.shape === 'counter') {
    return {
      width: 1.55,
      depth: 0.72,
      radius: 0.5,
      ringInner: 0.72,
      ringOuter: 0.78,
    }
  }
  // Rectangular tables sized cleanly to capacity
  if (table.capacity === 8) {
    return {
      width: 1.5,
      depth: 2.75,
      radius: 0,
      ringInner: 1.58,
      ringOuter: 1.65,
    }
  }
  if (table.capacity === 6) {
    return {
      width: 1.45,
      depth: 2.15,
      radius: 0,
      ringInner: 1.32,
      ringOuter: 1.39,
    }
  }
  // 4-top Main Hall table
  return {
    width: 1.32,
    depth: 0.92,
    radius: 0,
    ringInner: 0.96,
    ringOuter: 1.02,
  }
}

function getChairOffsets(table: RestaurantTable): Array<[number, number]> {
  if (table.shape === 'counter') {
    // Two bar stools facing the marble counter (-z)
    return [
      [-0.42, 0.62],
      [0.42, 0.62],
    ]
  }
  if (table.shape === 'round') {
    if (table.zone === 'window') {
      // Face across the table parallel to the window so both guests enjoy the arch view
      return [
        [0, -0.78],
        [0, 0.78],
      ]
    }
    return [
      [-0.78, 0],
      [0.78, 0],
    ]
  }
  if (table.capacity === 4) {
    return [
      [-0.36, -0.74],
      [0.36, -0.74],
      [-0.36, 0.74],
      [0.36, 0.74],
    ]
  }
  if (table.capacity === 6) {
    return [
      [-1.02, -0.62],
      [-1.02, 0],
      [-1.02, 0.62],
      [1.02, -0.62],
      [1.02, 0],
      [1.02, 0.62],
    ]
  }
  // 8-top
  return [
    [-1.06, -0.92],
    [-1.06, -0.31],
    [-1.06, 0.31],
    [-1.06, 0.92],
    [1.06, -0.92],
    [1.06, -0.31],
    [1.06, 0.31],
    [1.06, 0.92],
  ]
}

function getStatusColor(status: TableVisualStatus): string {
  switch (status) {
    case 'selected':
      return PALETTE.tableSelected
    case 'available':
      return PALETTE.tableAvailable
    case 'occupied':
      return PALETTE.tableOccupied
    case 'muted':
      return '#2f2824'
  }
}

interface TableSilhouetteItemProps {
  table: RestaurantTable
  status: TableVisualStatus
  inActiveZone: boolean
  isBookable: boolean
  onSelect: (id: string) => void
}

function TableSilhouetteItem({
  table,
  status,
  inActiveZone,
  isBookable,
  onSelect,
}: TableSilhouetteItemProps) {
  const [hovered, setHovered] = useState(false)
  useCursor(hovered && isBookable)

  const dims = getTableDimensions(table)
  const chairs = getChairOffsets(table)
  const baseY = table.zone === 'vault' ? HALL_DIMENSIONS.vaultElevation : 0
  const statusColor = getStatusColor(status)

  const ringOpacity = !inActiveZone
    ? 0.14
    : status === 'selected'
      ? 0.95
      : status === 'available'
        ? hovered
          ? 0.92
          : 0.68
        : status === 'occupied'
          ? 0.32
          : 0.18

  const tabletopColor =
    status === 'selected'
      ? '#4a3d33'
      : status === 'occupied'
        ? '#201b18'
        : hovered && isBookable
          ? '#3a3028'
          : '#2b241f'

  const chairColor = status === 'occupied' ? '#241e1b' : '#312924'

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation()
    if (isBookable) {
      onSelect(table.id)
    }
  }

  return (
    <group
      position={[table.position[0], baseY, table.position[2]]}
      rotation={[0, table.rotationY, 0]}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
      }}
      onPointerOut={(e) => {
        e.stopPropagation()
        setHovered(false)
      }}
    >
      {/* Subtle architectural floor status ring */}
      {table.shape === 'counter' ? (
        <group position={[0, 0.012, 0.62]}>
          {/* Twin floor rings centered neatly beneath each bar stool, clear of the counter plinth */}
          {[-0.42, 0.42].map((sx) => (
            <mesh key={sx} rotation={[-Math.PI / 2, 0, 0]} position={[sx, 0, 0]}>
              <ringGeometry args={[0.27, 0.31, 32]} />
              <meshBasicMaterial
                color={statusColor}
                transparent
                opacity={ringOpacity}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>
      ) : (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
          <ringGeometry args={[dims.ringInner, dims.ringOuter, 48]} />
          <meshBasicMaterial
            color={statusColor}
            transparent
            opacity={ringOpacity}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Phase 1 Table Silhouette */}
      {table.shape === 'counter' ? (
        <group>
          {/* Two paired stone/brass tasting placemats resting atop the marble counter */}
          {[-0.42, 0.42].map((cx) => (
            <mesh
              key={cx}
              position={[cx, 1.03, -0.02]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[0.48, 0.018, 0.34]} />
              <meshStandardMaterial
                color={status === 'selected' ? '#d9c5a5' : '#2a231e'}
                roughness={0.5}
                metalness={0.22}
              />
            </mesh>
          ))}
          {/* Subtle brass status bar marker on the counter lip */}
          <mesh position={[0, 1.03, 0.19]}>
            <boxGeometry args={[0.62, 0.012, 0.022]} />
            <meshStandardMaterial
              color={statusColor}
              emissive={status === 'selected' || (hovered && isBookable) ? statusColor : '#000000'}
              emissiveIntensity={status === 'selected' ? 0.65 : 0.35}
              metalness={0.85}
              roughness={0.25}
            />
          </mesh>
        </group>
      ) : table.shape === 'round' ? (
        <group>
          {/* Base plate + central pedestal column */}
          <mesh position={[0, 0.025, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.28, 0.3, 0.05, 24]} />
            <meshStandardMaterial color="#1b1714" metalness={0.68} roughness={0.36} />
          </mesh>
          <mesh position={[0, 0.37, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.075, 0.68, 16]} />
            <meshStandardMaterial color="#251f1b" metalness={0.7} roughness={0.35} />
          </mesh>
          {/* Round tabletop silhouette */}
          <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[dims.radius, dims.radius, 0.05, 32]} />
            <meshStandardMaterial
              color={tabletopColor}
              roughness={0.42}
              metalness={0.14}
            />
          </mesh>
          {/* Fine brass rim inlay & central candle-glow accent */}
          <mesh position={[0, 0.74, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[dims.radius + 0.005, 0.012, 8, 36]} />
            <meshStandardMaterial
              color={statusColor}
              metalness={0.86}
              roughness={0.25}
            />
          </mesh>
          {status !== 'occupied' && (
            <mesh position={[0, 0.805, 0]}>
              <cylinderGeometry args={[0.028, 0.032, 0.08, 12]} />
              <meshStandardMaterial
                color="#fff1d6"
                emissive={PALETTE.candlelight}
                emissiveIntensity={status === 'selected' ? 2.4 : 1.5}
                toneMapped={false}
              />
            </mesh>
          )}
        </group>
      ) : (
        <group>
          {/* Twin architectural monolith pedestals for rectangular tables */}
          {(table.capacity >= 6 ? [-0.72, 0.72] : [-0.36, 0.36]).map((offset) => {
            const pos: [number, number, number] =
              table.capacity >= 6 ? [0, 0.36, offset] : [offset, 0.36, 0]
            return (
              <mesh key={offset} position={pos} castShadow receiveShadow>
                <cylinderGeometry args={[0.08, 0.14, 0.72, 16]} />
                <meshStandardMaterial
                  color="#1d1815"
                  metalness={0.62}
                  roughness={0.38}
                />
              </mesh>
            )
          })}
          {/* Rectangular tabletop silhouette */}
          <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
            <boxGeometry args={[dims.width, 0.055, dims.depth]} />
            <meshStandardMaterial
              color={tabletopColor}
              roughness={0.42}
              metalness={0.14}
            />
          </mesh>
          {/* Thin status-colored accent inlay */}
          <mesh position={[0, 0.77, 0]}>
            <boxGeometry args={[dims.width * 0.65, 0.008, 0.025]} />
            <meshStandardMaterial
              color={statusColor}
              emissive={status === 'selected' ? statusColor : '#000000'}
              emissiveIntensity={status === 'selected' ? 0.6 : 0}
              metalness={0.85}
              roughness={0.25}
            />
          </mesh>
          {status !== 'occupied' && (
            <mesh position={[0, 0.81, 0]}>
              <cylinderGeometry args={[0.03, 0.035, 0.08, 12]} />
              <meshStandardMaterial
                color="#fff1d6"
                emissive={PALETTE.candlelight}
                emissiveIntensity={status === 'selected' ? 2.4 : 1.5}
                toneMapped={false}
              />
            </mesh>
          )}
        </group>
      )}

      {/* Minimalist Phase 1 Chair / Stool Silhouettes to verify spacing & clearance */}
      {chairs.map(([cx, cz], idx) => {
        const isStool = table.shape === 'counter'
        const seatHeight = isStool ? 0.7 : 0.45
        return (
          <group key={idx} position={[cx, 0, cz]}>
            <mesh position={[0, seatHeight / 2, 0]} castShadow>
              <cylinderGeometry args={[0.03, 0.05, seatHeight, 10]} />
              <meshStandardMaterial color="#181412" metalness={0.7} roughness={0.4} />
            </mesh>
            <mesh position={[0, seatHeight, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.2, 0.19, 0.06, 18]} />
              <meshStandardMaterial color={chairColor} roughness={0.78} metalness={0.08} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

export function TableSilhouettes() {
  const { timeSlot, partySize, activeZone, selectedTableId, selectTable } =
    useBookingStore()

  return (
    <group name="vesper-table-silhouettes">
      {TABLES.map((table) => {
        const inActiveZone = activeZone === 'all' || table.zone === activeZone
        const bookable = isTableBookable(table, timeSlot, partySize)
        const isOccupied = table.availability[timeSlot] === 'occupied'

        let status: TableVisualStatus
        if (selectedTableId === table.id) {
          status = 'selected'
        } else if (isOccupied) {
          status = 'occupied'
        } else if (bookable) {
          status = 'available'
        } else {
          status = 'muted'
        }

        return (
          <TableSilhouetteItem
            key={table.id}
            table={table}
            status={status}
            inActiveZone={inActiveZone}
            isBookable={bookable}
            onSelect={selectTable}
          />
        )
      })}
    </group>
  )
}
