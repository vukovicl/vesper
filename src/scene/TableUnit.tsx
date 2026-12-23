import { Html, useCursor } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import {
  HALL_DIMENSIONS,
  PALETTE,
  TABLES,
  ZONE_DISPLAY_NAMES,
} from '../data/tables.ts'
import { useViewportMode } from '../hooks/useViewportMode.ts'
import {
  heroTransitionRef,
  useBookingStore,
} from '../store/useBookingStore.ts'
import type {
  AmbienceMode,
  GuestFilter,
  PartySize,
  RestaurantTable,
  TableVisualStatus,
} from '../types/reservation.ts'
import { getTableStatus } from '../utils/availability.ts'
import {
  createCandleGlowTexture,
  createTravertineMarbleTexture,
  createWalnutTableTexture,
} from './textures.ts'

interface SeatSpec {
  chairPos: [number, number]
  chairRotY: number
  settingPos: [number, number]
  settingRotY: number
}

function getRectTableDims(capacity: PartySize): {
  width: number
  depth: number
  cornerRadius: number
} {
  if (capacity === 8) return { width: 1.52, depth: 2.76, cornerRadius: 0.14 }
  if (capacity === 6) return { width: 1.46, depth: 2.16, cornerRadius: 0.14 }
  return { width: 1.34, depth: 0.92, cornerRadius: 0.12 }
}

function createRoundedRectShape(
  width: number,
  depth: number,
  radius: number,
): THREE.Shape {
  const hw = width / 2
  const hd = depth / 2
  const r = Math.min(radius, hw, hd)
  const s = new THREE.Shape()
  s.moveTo(-hw + r, -hd)
  s.lineTo(hw - r, -hd)
  s.quadraticCurveTo(hw, -hd, hw, -hd + r)
  s.lineTo(hw, hd - r)
  s.quadraticCurveTo(hw, hd, hw - r, hd)
  s.lineTo(-hw + r, hd)
  s.quadraticCurveTo(-hw, hd, -hw, hd - r)
  s.lineTo(-hw, -hd + r)
  s.quadraticCurveTo(-hw, -hd, -hw + r, -hd)
  return s
}

function createRoundedRectTabletopGeometry(
  width: number,
  depth: number,
  radius: number,
  thickness: number,
): THREE.ExtrudeGeometry {
  const shape = createRoundedRectShape(width, depth, radius)
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 14,
  })
  // Lay flat in XZ plane centered vertically around y = 0
  geo.rotateX(-Math.PI / 2)
  geo.translate(0, -thickness / 2, 0)
  geo.computeVertexNormals()
  return geo
}

function createRoundedRectFloorRingGeometry(
  width: number,
  depth: number,
  radius: number,
  strokeWidth: number,
): THREE.ShapeGeometry {
  const outer = createRoundedRectShape(width, depth, radius)
  const innerW = Math.max(0.1, width - strokeWidth * 2)
  const innerD = Math.max(0.1, depth - strokeWidth * 2)
  const innerR = Math.max(0.02, radius - strokeWidth)
  const hw = innerW / 2
  const hd = innerD / 2
  const hole = new THREE.Path()
  hole.moveTo(-hw + innerR, -hd)
  hole.lineTo(hw - innerR, -hd)
  hole.quadraticCurveTo(hw, -hd, hw, -hd + innerR)
  hole.lineTo(hw, hd - innerR)
  hole.quadraticCurveTo(hw, hd, hw - innerR, hd)
  hole.lineTo(-hw + innerR, hd)
  hole.quadraticCurveTo(-hw, hd, -hw, hd - innerR)
  hole.lineTo(-hw, -hd + innerR)
  hole.quadraticCurveTo(-hw, -hd, -hw + innerR, -hd)
  outer.holes.push(hole)

  const geo = new THREE.ShapeGeometry(outer, 16)
  geo.rotateX(-Math.PI / 2)
  return geo
}

function getTableSeats(table: RestaurantTable): SeatSpec[] {
  if (table.shape === 'counter') {
    return [-0.42, 0.42].map((cx) => ({
      chairPos: [cx, 0.62],
      chairRotY: 0, // faces -Z toward marble counter
      settingPos: [cx, -0.02],
      settingRotY: 0,
    }))
  }

  if (table.shape === 'round') {
    const offsets: Array<[number, number]> =
      table.zone === 'window'
        ? [
            [0, -0.74],
            [0, 0.74],
          ]
        : [
            [-0.74, 0],
            [0.74, 0],
          ]
    return offsets.map(([cx, cz]) => {
      const rotY = Math.atan2(cx, cz)
      const scale = 0.34 / Math.hypot(cx, cz)
      return {
        chairPos: [cx, cz],
        chairRotY: rotY,
        settingPos: [cx * scale, cz * scale],
        settingRotY: rotY,
      }
    })
  }

  if (table.capacity === 4) {
    const seats: Array<{ chair: [number, number]; setting: [number, number] }> = [
      { chair: [-0.35, -0.7], setting: [-0.35, -0.27] },
      { chair: [0.35, -0.7], setting: [0.35, -0.27] },
      { chair: [-0.35, 0.7], setting: [-0.35, 0.27] },
      { chair: [0.35, 0.7], setting: [0.35, 0.27] },
    ]
    return seats.map(({ chair: [cx, cz], setting }) => {
      const rotY = cz < 0 ? Math.PI : 0
      return {
        chairPos: [cx, cz],
        chairRotY: rotY,
        settingPos: setting,
        settingRotY: rotY,
      }
    })
  }

  if (table.capacity === 6) {
    const zs = [-0.64, 0, 0.64]
    const result: SeatSpec[] = []
    for (const z of zs) {
      result.push({
        chairPos: [-0.96, z],
        chairRotY: -Math.PI / 2,
        settingPos: [-0.48, z],
        settingRotY: -Math.PI / 2,
      })
      result.push({
        chairPos: [0.96, z],
        chairRotY: Math.PI / 2,
        settingPos: [0.48, z],
        settingRotY: Math.PI / 2,
      })
    }
    return result
  }

  // 8-top Private Vault grand table
  const zs = [-0.94, -0.31, 0.31, 0.94]
  const result: SeatSpec[] = []
  for (const z of zs) {
    result.push({
      chairPos: [-1.0, z],
      chairRotY: -Math.PI / 2,
      settingPos: [-0.51, z],
      settingRotY: -Math.PI / 2,
    })
    result.push({
      chairPos: [1.0, z],
      chairRotY: Math.PI / 2,
      settingPos: [0.51, z],
      settingRotY: Math.PI / 2,
    })
  }
  return result
}

/**
 * Sculpted architectural fine-dining chair:
 * 4 slender tapered dark legs, rounded upholstered cognac/taupe velvet seat,
 * and curved low wrap-around backrest facing local -Z.
 */
function DiningChair({
  position,
  rotationY,
  muted,
}: {
  position: [number, number]
  rotationY: number
  muted: boolean
}) {
  const upholsteryColor = muted ? '#2c231e' : '#4a382d'
  const legColor = '#1c1613'

  return (
    <group position={[position[0], 0, position[1]]} rotation={[0, rotationY, 0]}>
      {/* 4 slender tapered splayed legs */}
      {[
        [-0.145, -0.145, 0.06, -0.06],
        [0.145, -0.145, 0.06, 0.06],
        [-0.145, 0.145, -0.06, -0.06],
        [0.145, 0.145, -0.06, 0.06],
      ].map(([lx, lz, rx, rz], idx) => (
        <mesh key={idx} position={[lx, 0.22, lz]} rotation={[rx, 0, rz]} castShadow>
          <cylinderGeometry args={[0.014, 0.01, 0.44, 8]} />
          <meshStandardMaterial color={legColor} roughness={0.42} metalness={0.48} />
        </mesh>
      ))}

      {/* Subtle brass leg ferrules */}
      {[
        [-0.155, -0.155],
        [0.155, -0.155],
        [-0.155, 0.155],
        [0.155, 0.155],
      ].map(([fx, fz], idx) => (
        <mesh key={idx} position={[fx, 0.025, fz]}>
          <cylinderGeometry args={[0.011, 0.01, 0.05, 8]} />
          <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.28} />
        </mesh>
      ))}

      {/* Rounded upholstered seat cushion */}
      <mesh position={[0, 0.455, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.215, 0.205, 0.065, 22]} />
        <meshStandardMaterial color={upholsteryColor} roughness={0.82} metalness={0.05} />
      </mesh>

      {/* Curved low wrap-around backrest (wraps around local +Z behind guest) */}
      <mesh position={[0, 0.65, 0.01]} castShadow>
        <cylinderGeometry
          args={[
            0.225,
            0.215,
            0.21,
            22,
            1,
            true,
            -Math.PI * 0.48,
            Math.PI * 0.96,
          ]}
        />
        <meshStandardMaterial
          color={upholsteryColor}
          roughness={0.82}
          metalness={0.05}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Inner backrest upholstery thickness liner */}
      <mesh position={[0, 0.65, 0.01]}>
        <cylinderGeometry
          args={[
            0.202,
            0.194,
            0.205,
            22,
            1,
            true,
            -Math.PI * 0.46,
            Math.PI * 0.92,
          ]}
        />
        <meshStandardMaterial
          color={muted ? '#261e1a' : '#3e2f26'}
          roughness={0.86}
          metalness={0.04}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Twin slender vertical back posts linking seat to curved backrest */}
      {[-0.14, 0.14].map((px) => (
        <mesh key={px} position={[px, 0.56, 0.165]} castShadow>
          <cylinderGeometry args={[0.011, 0.012, 0.22, 8]} />
          <meshStandardMaterial color={legColor} roughness={0.4} metalness={0.55} />
        </mesh>
      ))}
    </group>
  )
}

/**
 * Fine-dining bar stool for Chef's Counter:
 * tall slender splayed legs, brushed brass circular footrest ring, upholstered seat & low curved backrest.
 */
function BarStool({
  position,
  muted,
}: {
  position: [number, number]
  muted: boolean
}) {
  const upholsteryColor = muted ? '#2c231e' : '#4d3a2f'

  return (
    <group position={[position[0], 0, position[1]]}>
      {/* 4 slender splayed dark legs */}
      {[
        [-0.145, -0.145, 0.045, -0.045],
        [0.145, -0.145, 0.045, 0.045],
        [-0.145, 0.145, -0.045, -0.045],
        [0.145, 0.145, -0.045, 0.045],
      ].map(([lx, lz, rx, rz], idx) => (
        <mesh key={idx} position={[lx, 0.355, lz]} rotation={[rx, 0, rz]} castShadow>
          <cylinderGeometry args={[0.012, 0.01, 0.71, 8]} />
          <meshStandardMaterial color="#1a1512" roughness={0.38} metalness={0.55} />
        </mesh>
      ))}

      {/* Brushed brass circular footrest ring */}
      <mesh position={[0, 0.26, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.185, 0.01, 8, 28]} />
        <meshStandardMaterial color={PALETTE.brass} metalness={0.9} roughness={0.24} />
      </mesh>

      {/* Cushioned swivel seat */}
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.195, 0.185, 0.062, 22]} />
        <meshStandardMaterial color={upholsteryColor} roughness={0.78} metalness={0.05} />
      </mesh>

      {/* Low sculptural curved backrest */}
      <mesh position={[0, 0.86, 0.01]} castShadow>
        <cylinderGeometry
          args={[
            0.205,
            0.198,
            0.14,
            20,
            1,
            true,
            -Math.PI * 0.44,
            Math.PI * 0.88,
          ]}
        />
        <meshStandardMaterial
          color={upholsteryColor}
          roughness={0.8}
          metalness={0.05}
          side={THREE.DoubleSide}
        />
      </mesh>
      {[-0.12, 0.12].map((px) => (
        <mesh key={px} position={[px, 0.79, 0.155]}>
          <cylinderGeometry args={[0.01, 0.01, 0.14, 8]} />
          <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.28} />
        </mesh>
      ))}
    </group>
  )
}

/**
 * Ceramic ivory dinner plate, subtle brass cutlery, and crystal wine glass per guest seat.
 */
function PlaceSetting({
  position,
  rotationY,
  tableTopY,
  withPlacemat = false,
}: {
  position: [number, number]
  rotationY: number
  tableTopY: number
  withPlacemat?: boolean
}) {
  return (
    <group
      position={[position[0], tableTopY, position[1]]}
      rotation={[0, rotationY, 0]}
    >
      {withPlacemat && (
        <mesh position={[0, 0.004, 0]} receiveShadow>
          <boxGeometry args={[0.46, 0.008, 0.32]} />
          <meshStandardMaterial color="#2a221d" roughness={0.82} metalness={0.08} />
        </mesh>
      )}

      {/* Warm ivory ceramic charger & dinner plate */}
      <mesh position={[0, 0.01, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.125, 0.11, 0.012, 22]} />
        <meshStandardMaterial color="#E6DDD2" roughness={0.34} metalness={0.05} />
      </mesh>
      <mesh position={[0, 0.017, 0]}>
        <cylinderGeometry args={[0.088, 0.082, 0.008, 20]} />
        <meshStandardMaterial color="#EFE8DF" roughness={0.28} metalness={0.05} />
      </mesh>

      {/* Subtle brushed brass knife (right) and fork (left) */}
      <mesh position={[0.165, 0.009, 0]}>
        <boxGeometry args={[0.01, 0.004, 0.16]} />
        <meshStandardMaterial color={PALETTE.brass} metalness={0.9} roughness={0.22} />
      </mesh>
      <mesh position={[-0.165, 0.009, 0]}>
        <boxGeometry args={[0.01, 0.004, 0.15]} />
        <meshStandardMaterial color={PALETTE.brass} metalness={0.9} roughness={0.22} />
      </mesh>

      {/* Crystal wine glass positioned upper-right of the plate */}
      <group position={[0.145, 0.008, -0.105]}>
        {/* Glass foot */}
        <mesh position={[0, 0.003, 0]}>
          <cylinderGeometry args={[0.026, 0.028, 0.005, 14]} />
          <meshStandardMaterial
            color="#f5efe6"
            transparent
            opacity={0.42}
            roughness={0.08}
            metalness={0.2}
          />
        </mesh>
        {/* Ultra-fine stem */}
        <mesh position={[0, 0.05, 0]}>
          <cylinderGeometry args={[0.0038, 0.0038, 0.09, 8]} />
          <meshStandardMaterial
            color="#f7f2ea"
            transparent
            opacity={0.45}
            roughness={0.06}
            metalness={0.25}
          />
        </mesh>
        {/* Delicate tulip wine bowl */}
        <mesh position={[0, 0.125, 0]}>
          <cylinderGeometry args={[0.026, 0.033, 0.085, 16, 1, true]} />
          <meshPhysicalMaterial
            color="#ffffff"
            transparent
            opacity={0.34}
            roughness={0.05}
            metalness={0.08}
            reflectivity={0.95}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  )
}

/**
 * Sleek miniature triangular tabletop tent stand placed on occupied/reserved tables.
 */
function ReservedTent({
  position,
  rotationY = 0.35,
}: {
  position: [number, number, number]
  rotationY?: number
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Triangular A-frame obsidian tent body */}
      <mesh
        position={[0, 0.022, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow
      >
        <cylinderGeometry args={[0.028, 0.028, 0.115, 3]} />
        <meshStandardMaterial color="#181412" roughness={0.48} metalness={0.28} />
      </mesh>
      {/* Brushed brass ridge accent along top spine */}
      <mesh position={[0, 0.049, 0]}>
        <boxGeometry args={[0.118, 0.005, 0.006]} />
        <meshStandardMaterial color={PALETTE.brass} metalness={0.9} roughness={0.24} />
      </mesh>
      {/* Thin brushed brass base strips */}
      <mesh position={[0, 0.004, 0.024]}>
        <boxGeometry args={[0.116, 0.005, 0.004]} />
        <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.26} />
      </mesh>
      <mesh position={[0, 0.004, -0.024]}>
        <boxGeometry args={[0.116, 0.005, 0.004]} />
        <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.26} />
      </mesh>
    </group>
  )
}

/**
 * Brass candlestick with cream wax pillar & smoothly damped flickering flame + soft halo sprite.
 * Modulates cleanly between Candlelight (100%) and Golden Hour (~45%) and extinguishes smoothly.
 */
function AnimatedCandle({
  position,
  lit,
  boosted,
  ambienceMode,
  phaseOffset,
  glowMap,
}: {
  position: [number, number, number]
  lit: boolean
  boosted: boolean
  ambienceMode: AmbienceMode
  phaseOffset: number
  glowMap: THREE.CanvasTexture
}) {
  const flameRef = useRef<THREE.Mesh>(null)
  const flameMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const haloRef = useRef<THREE.Sprite>(null)
  const haloMatRef = useRef<THREE.SpriteMaterial>(null)
  const powerRef = useRef(lit ? (ambienceMode === 'golden-hour' ? 0.45 : 1) : 0)

  useFrame(({ clock }, delta) => {
    if (typeof document !== 'undefined' && document.hidden) return
    const dt = Math.min(delta, 0.1)
    const ambienceScale = ambienceMode === 'golden-hour' ? 0.45 : 1.0
    const targetPower = !lit
      ? 0
      : boosted
        ? Math.max(1.2, ambienceScale * 1.3)
        : ambienceScale

    powerRef.current = THREE.MathUtils.damp(powerRef.current, targetPower, 3.6, dt)
    const p = powerRef.current

    const t = clock.getElapsedTime()
    const flicker =
      Math.sin(t * 7.2 + phaseOffset) * 0.08 +
      Math.sin(t * 13.7 + phaseOffset * 1.9) * 0.045
    const sway = Math.sin(t * 5.4 + phaseOffset * 0.7) * 0.004

    if (flameRef.current) {
      flameRef.current.visible = p > 0.02
      const sizeScale = THREE.MathUtils.clamp(p, 0, 1.15)
      flameRef.current.scale.set(
        (1 - flicker * 0.3) * sizeScale,
        (1 + flicker * 1.5) * sizeScale,
        (1 - flicker * 0.3) * sizeScale,
      )
      flameRef.current.position.x = sway
    }
    if (flameMatRef.current) {
      flameMatRef.current.emissiveIntensity = 2.4 * p
    }
    if (haloRef.current && haloMatRef.current) {
      haloRef.current.visible = p > 0.02
      const baseScale = (boosted ? 0.42 : 0.31) * (0.65 + 0.35 * p)
      const s = baseScale + flicker * 0.15 * p
      haloRef.current.scale.set(s, s, 1)
      haloMatRef.current.opacity = Math.min(0.95, 0.76 * p)
    }
  })

  return (
    <group position={position}>
      {/* Brushed brass candle holder base */}
      <mesh position={[0, 0.008, 0]} castShadow>
        <cylinderGeometry args={[0.042, 0.048, 0.016, 16]} />
        <meshStandardMaterial color={PALETTE.brass} metalness={0.9} roughness={0.24} />
      </mesh>
      {/* Cream wax pillar */}
      <mesh position={[0, 0.052, 0]} castShadow>
        <cylinderGeometry args={[0.02, 0.022, 0.075, 14]} />
        <meshStandardMaterial color="#EFE6D8" roughness={0.75} metalness={0.02} />
      </mesh>
      {/* Dark wick */}
      <mesh position={[0, 0.095, 0]}>
        <cylinderGeometry args={[0.0022, 0.0022, 0.014, 6]} />
        <meshStandardMaterial color="#1a1410" roughness={0.9} />
      </mesh>

      <group position={[0, 0.118, 0]}>
        {/* Elongated emissive flickering teardrop flame */}
        <mesh ref={flameRef}>
          <coneGeometry args={[0.012, 0.042, 10]} />
          <meshStandardMaterial
            ref={flameMatRef}
            color="#FFF0C4"
            emissive="#FFBE6B"
            emissiveIntensity={2.3}
            toneMapped={false}
          />
        </mesh>
        {/* Soft warm halo sprite (zero pointLight overhead) */}
        <sprite ref={haloRef} position={[0, 0.008, 0]} scale={[0.31, 0.31, 1]}>
          <spriteMaterial
            ref={haloMatRef}
            map={glowMap}
            transparent
            opacity={0.72}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      </group>
    </group>
  )
}

/**
 * Sculptural ribbed/fluted architectural pedestal column.
 */
function SculptedPedestal({
  position = [0, 0, 0],
  height = 0.72,
}: {
  position?: [number, number, number]
  height?: number
}) {
  const fluteAngles = useMemo(
    () => Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2),
    [],
  )

  return (
    <group position={position}>
      {/* Stepped dark bronze plinth + brass trim collar */}
      <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.26, 0.29, 0.04, 24]} />
        <meshStandardMaterial color="#1d1714" roughness={0.44} metalness={0.52} />
      </mesh>
      <mesh position={[0, 0.045, 0]}>
        <cylinderGeometry args={[0.23, 0.24, 0.016, 24]} />
        <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.26} />
      </mesh>

      {/* Core column */}
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.095, 0.11, height - 0.06, 20]} />
        <meshStandardMaterial color="#241c17" roughness={0.55} metalness={0.3} />
      </mesh>

      {/* Sculptural vertical flutes wrapping the column */}
      {fluteAngles.map((angle, i) => (
        <mesh
          key={i}
          position={[
            Math.cos(angle) * 0.102,
            height / 2,
            Math.sin(angle) * 0.102,
          ]}
        >
          <cylinderGeometry args={[0.016, 0.018, height - 0.09, 8]} />
          <meshStandardMaterial color="#2f251f" roughness={0.48} metalness={0.34} />
        </mesh>
      ))}
    </group>
  )
}

const NOOP_RAYCAST: THREE.Object3D['raycast'] = () => {}

function getStatusColor(status: TableVisualStatus): string {
  switch (status) {
    case 'selected':
      return PALETTE.tableSelected
    case 'available':
      return PALETTE.tableAvailable
    case 'occupied':
    case 'incompatible':
      return PALETTE.tableOccupied
  }
}

export interface TableUnitProps {
  table: RestaurantTable
  tableIndex: number
  status: TableVisualStatus
  inActiveZone: boolean
  isBookable: boolean
  isOccupied: boolean
  isHovered: boolean
  isFloorPlanVisible: boolean
  isHoverSuppressed: boolean
  partySize: GuestFilter
  ambienceMode: AmbienceMode
  filterChangeTick: number
  is3DActive: boolean
  isSeatView: boolean
  walnutMap: THREE.CanvasTexture
  travertineMarbleMap: THREE.CanvasTexture
  candleGlowMap: THREE.CanvasTexture
  onSelect: (id: string) => void
  onActivate3D: () => void
  onHoverEnter: (id: string) => void
  onHoverLeave: (id: string) => void
}

export function TableUnit({
  table,
  tableIndex,
  status,
  inActiveZone,
  isBookable,
  isOccupied,
  isHovered,
  isFloorPlanVisible,
  isHoverSuppressed,
  partySize,
  ambienceMode,
  filterChangeTick,
  is3DActive,
  isSeatView,
  walnutMap,
  travertineMarbleMap,
  candleGlowMap,
  onSelect,
  onActivate3D,
  onHoverEnter,
  onHoverLeave,
}: TableUnitProps) {
  const visualsGroupRef = useRef<THREE.Group>(null)
  const floorRingMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const floorRingMat2Ref = useRef<THREE.MeshBasicMaterial>(null)
  const ringOpacityRef = useRef(0.3)
  const pulseRef = useRef(0)

  // Disable raycasting on every decorative mesh & sprite inside the furniture visuals group
  // so plates, glasses, chairs, candles, and rings never intercept or break hover stability.
  useEffect(() => {
    const group = visualsGroupRef.current
    if (!group) return
    group.traverse((obj) => {
      if (obj !== group) {
        obj.raycast = NOOP_RAYCAST
      }
    })
  }, [isOccupied])

  // Trigger subtle one-shot golden glow pulse on available tables when filters change
  useEffect(() => {
    if (filterChangeTick === 0) return
    if (status === 'available' && inActiveZone) {
      pulseRef.current = 1
    }
  }, [filterChangeTick, status, inActiveZone])

  const seats = useMemo(() => getTableSeats(table), [table])
  const rectDims = useMemo(
    () => (table.shape === 'rect' ? getRectTableDims(table.capacity) : null),
    [table.shape, table.capacity],
  )

  const rectTopGeo = useMemo(
    () =>
      rectDims
        ? createRoundedRectTabletopGeometry(
            rectDims.width,
            rectDims.depth,
            rectDims.cornerRadius,
            0.044,
          )
        : null,
    [rectDims],
  )

  const rectBrassRimGeo = useMemo(
    () =>
      rectDims
        ? createRoundedRectFloorRingGeometry(
            rectDims.width + 0.022,
            rectDims.depth + 0.022,
            rectDims.cornerRadius + 0.01,
            0.018,
          )
        : null,
    [rectDims],
  )

  const rectFloorRingGeo = useMemo(
    () =>
      rectDims
        ? createRoundedRectFloorRingGeometry(
            rectDims.width - 0.1,
            rectDims.depth - 0.1,
            rectDims.cornerRadius,
            0.032,
          )
        : null,
    [rectDims],
  )

  useEffect(() => {
    return () => {
      rectTopGeo?.dispose()
      rectBrassRimGeo?.dispose()
      rectFloorRingGeo?.dispose()
    }
  }, [rectTopGeo, rectBrassRimGeo, rectFloorRingGeo])

  const baseY = table.zone === 'vault' ? HALL_DIMENSIONS.vaultElevation : 0
  const statusColor = getStatusColor(status)
  const isMuted = status === 'occupied' || status === 'incompatible'
  const candleLit = status === 'available' || status === 'selected'
  const isVaultMarble = table.zone === 'vault'

  // Smoothly damped floor ring opacity with filter-change pulse and selected breathing
  useFrame(({ clock }, delta) => {
    if (typeof document !== 'undefined' && document.hidden) return
    const dt = Math.min(delta, 0.1)

    if (pulseRef.current > 0.005) {
      pulseRef.current = THREE.MathUtils.damp(pulseRef.current, 0, 2.8, dt)
    } else {
      pulseRef.current = 0
    }

    let targetOpacity: number
    if (status === 'selected') {
      targetOpacity = 0.78 + Math.sin(clock.getElapsedTime() * 2.8) * 0.16
    } else if (status === 'available') {
      if (inActiveZone) {
        const base = isHovered ? 0.88 : 0.32
        targetOpacity = Math.min(0.92, base + pulseRef.current * 0.46)
      } else {
        targetOpacity = isHovered ? 0.52 : 0.12
      }
    } else {
      // Occupied or incompatible: barely visible quiet outline
      targetOpacity = 0.06
    }

    ringOpacityRef.current = THREE.MathUtils.damp(
      ringOpacityRef.current,
      targetOpacity,
      5.5,
      dt,
    )

    if (floorRingMatRef.current) {
      floorRingMatRef.current.opacity = ringOpacityRef.current
    }
    if (floorRingMat2Ref.current) {
      floorRingMat2Ref.current.opacity = ringOpacityRef.current
    }
  })

  const badgeText =
    status === 'selected'
      ? 'SELECTED'
      : status === 'available'
        ? 'AVAILABLE'
        : isOccupied
          ? 'RESERVED'
          : partySize !== 'all' && partySize > table.capacity
            ? `MAX ${table.capacity} SEATS`
            : `FITS ${table.minGuests}–${table.capacity} GUESTS`

  const tooltipY = table.shape === 'counter' ? 1.5 : 1.35

  return (
    <group
      position={[table.position[0], baseY, table.position[2]]}
      rotation={[0, table.rotationY, 0]}
    >
      {/* === 0. SINGLE SOLID INVISIBLE HITBOX (EXCLUSIVE RAYCAST TARGET) === */}
      <mesh
        userData={{ tableHitboxId: table.id }}
        position={
          table.shape === 'counter' ? [0, 0.625, 0.28] : [0, 0.58, 0]
        }
        onClick={(e) => {
          e.stopPropagation()
          // Ignore touch/pointer drag smudges so scrolling over a table never triggers selection
          if (e.delta > 6) return
          if (isSeatView) return
          if (!is3DActive && heroTransitionRef.current < 0.76) return
          if (isBookable) {
            onSelect(table.id)
          } else if (!is3DActive) {
            const isTouchClick =
              'pointerType' in e.nativeEvent &&
              (e.nativeEvent as PointerEvent).pointerType === 'touch'
            const isTouchDevice =
              typeof window !== 'undefined' &&
              window.matchMedia('(hover: none)').matches
            if (!isTouchClick && !isTouchDevice) {
              onActivate3D()
            }
          }
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          if (
            e.pointerType === 'touch' ||
            !isFloorPlanVisible ||
            isHoverSuppressed
          ) {
            return
          }
          onHoverEnter(table.id)
        }}
        onPointerOut={(e) => {
          e.stopPropagation()
          if (
            e.pointerType === 'touch' ||
            !isFloorPlanVisible ||
            isHoverSuppressed
          ) {
            return
          }
          onHoverLeave(table.id)
        }}
      >
        {table.shape === 'round' ? (
          <cylinderGeometry args={[1.06, 1.06, 1.15, 24]} />
        ) : table.shape === 'counter' ? (
          <boxGeometry args={[1.85, 1.25, 1.45]} />
        ) : (
          <boxGeometry
            args={[
              (rectDims?.width ?? 1.34) + 0.95,
              1.15,
              (rectDims?.depth ?? 0.92) + 0.95,
            ]}
          />
        )}
        <meshBasicMaterial
          transparent
          opacity={0}
          depthWrite={false}
          colorWrite={false}
        />
      </mesh>

      {/* === DECORATIVE VISUALS GROUP (RAYCASTING COMPLETELY DISABLED) === */}
      <group ref={visualsGroupRef}>
        {/* === 1. REFINED NON-INTERSECTING FLOOR STATUS INDICATOR (y = +0.020 above floor/rugs) === */}
      {table.shape === 'counter' ? (
        <group position={[0, 0.02, 0.62]}>
          {[-0.42, 0.42].map((sx) => (
            <mesh key={sx} rotation={[-Math.PI / 2, 0, 0]} position={[sx, 0, 0]}>
              <ringGeometry args={[0.23, 0.265, 32]} />
              <meshBasicMaterial
                ref={sx < 0 ? floorRingMatRef : floorRingMat2Ref}
                color={statusColor}
                transparent
                opacity={0.28}
                depthWrite={false}
                polygonOffset
                polygonOffsetFactor={-2}
                polygonOffsetUnits={-2}
              />
            </mesh>
          ))}
        </group>
      ) : table.shape === 'round' ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          {/* Tightly frames the sculpted pedestal cleanly inside all chair legs, above floor & rugs */}
          <ringGeometry args={[0.41, 0.455, 48]} />
          <meshBasicMaterial
            ref={floorRingMatRef}
            color={statusColor}
            transparent
            opacity={0.28}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-2}
            polygonOffsetUnits={-2}
          />
        </mesh>
      ) : (
        rectFloorRingGeo && (
          <mesh geometry={rectFloorRingGeo} position={[0, 0.02, 0]}>
            {/* Clean rounded-rect perimeter directly below tabletop, inside all chair legs */}
            <meshBasicMaterial
              ref={floorRingMatRef}
              color={statusColor}
              transparent
              opacity={0.28}
              depthWrite={false}
              polygonOffset
              polygonOffsetFactor={-2}
              polygonOffsetUnits={-2}
            />
          </mesh>
        )
      )}

      {/* === 2. TABLE STRUCTURE & FURNITURE === */}
      {table.shape === 'counter' ? (
        <group>
          {/* Place settings atop the dark veined marble Chef's Counter */}
          {seats.map((seat, idx) => (
            <PlaceSetting
              key={idx}
              position={seat.settingPos}
              rotationY={seat.settingRotY}
              tableTopY={1.02}
              withPlacemat
            />
          ))}
          {/* Shared counter brass candle votive */}
          <AnimatedCandle
            position={[0, 1.022, -0.14]}
            lit={candleLit}
            boosted={status === 'selected' || (isHovered && isBookable)}
            ambienceMode={ambienceMode}
            phaseOffset={tableIndex * 1.7 + 0.5}
            glowMap={candleGlowMap}
          />
          {isOccupied && (
            <ReservedTent position={[0, 1.022, 0.1]} rotationY={0} />
          )}
          {/* Paired tall fine-dining bar stools with brass footrest */}
          {seats.map((seat, idx) => (
            <BarStool key={idx} position={seat.chairPos} muted={isMuted} />
          ))}
        </group>
      ) : table.shape === 'round' ? (
        <group>
          <SculptedPedestal height={0.72} />

          {/* Round beveled walnut tabletop */}
          <mesh position={[0, 0.745, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.54, 0.525, 0.048, 36]} />
            <meshStandardMaterial
              map={walnutMap}
              color={isMuted ? '#9c8b7e' : '#ffffff'}
              roughness={0.36}
              metalness={0.08}
            />
          </mesh>

          {/* Thin brushed brass tabletop edge trim */}
          <mesh position={[0, 0.746, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.542, 0.012, 10, 44]} />
            <meshStandardMaterial
              color={status === 'selected' ? PALETTE.tableSelected : PALETTE.brass}
              metalness={0.86}
              roughness={0.26}
            />
          </mesh>

          {/* Guest place settings & sculpted chairs */}
          {seats.map((seat, idx) => (
            <group key={idx}>
              <PlaceSetting
                position={seat.settingPos}
                rotationY={seat.settingRotY}
                tableTopY={0.77}
              />
              <DiningChair
                position={seat.chairPos}
                rotationY={seat.chairRotY}
                muted={isMuted}
              />
            </group>
          ))}

          {/* Centerpiece candle & sleek triangular Reserved tent on occupied tables */}
          <AnimatedCandle
            position={[0, 0.77, 0]}
            lit={candleLit}
            boosted={status === 'selected' || (isHovered && isBookable)}
            ambienceMode={ambienceMode}
            phaseOffset={tableIndex * 2.1}
            glowMap={candleGlowMap}
          />
          {isOccupied && (
            <ReservedTent position={[0.14, 0.77, 0.06]} rotationY={0.45} />
          )}
        </group>
      ) : (
        <group>
          {/* Twin sculptural fluted pedestals */}
          {(table.capacity >= 6 ? [-0.66, 0.66] : [-0.36, 0.36]).map((offset) => {
            const pos: [number, number, number] =
              table.capacity >= 6 ? [0, 0, offset] : [offset, 0, 0]
            return <SculptedPedestal key={offset} position={pos} height={0.72} />
          })}

          {/* Rounded-corner walnut or honed beige-travertine marble tabletop */}
          {rectTopGeo && (
            <mesh geometry={rectTopGeo} position={[0, 0.745, 0]} castShadow receiveShadow>
              <meshStandardMaterial
                map={isVaultMarble ? travertineMarbleMap : walnutMap}
                color={isMuted ? '#9c8b7e' : '#ffffff'}
                roughness={isVaultMarble ? 0.28 : 0.36}
                metalness={isVaultMarble ? 0.1 : 0.08}
              />
            </mesh>
          )}

          {/* Brushed brass perimeter edge highlight */}
          {rectBrassRimGeo && (
            <mesh geometry={rectBrassRimGeo} position={[0, 0.768, 0]}>
              <meshStandardMaterial
                color={status === 'selected' ? PALETTE.tableSelected : PALETTE.brass}
                metalness={0.86}
                roughness={0.26}
              />
            </mesh>
          )}

          {/* Guest place settings & sculpted chairs */}
          {seats.map((seat, idx) => (
            <group key={idx}>
              <PlaceSetting
                position={seat.settingPos}
                rotationY={seat.settingRotY}
                tableTopY={0.774}
              />
              <DiningChair
                position={seat.chairPos}
                rotationY={seat.chairRotY}
                muted={isMuted}
              />
            </group>
          ))}

          {/* Candles (single for 4-top, twin centerpiece candles for 6-top/8-top vault tables) */}
          {table.capacity >= 6 ? (
            <>
              <AnimatedCandle
                position={[0, 0.774, -0.45]}
                lit={candleLit}
                boosted={status === 'selected' || (isHovered && isBookable)}
                ambienceMode={ambienceMode}
                phaseOffset={tableIndex * 1.9 + 0.3}
                glowMap={candleGlowMap}
              />
              <AnimatedCandle
                position={[0, 0.774, 0.45]}
                lit={candleLit}
                boosted={status === 'selected' || (isHovered && isBookable)}
                ambienceMode={ambienceMode}
                phaseOffset={tableIndex * 1.9 + 2.4}
                glowMap={candleGlowMap}
              />
            </>
          ) : (
            <AnimatedCandle
              position={[0, 0.774, 0]}
              lit={candleLit}
              boosted={status === 'selected' || (isHovered && isBookable)}
              ambienceMode={ambienceMode}
              phaseOffset={tableIndex * 2.3}
              glowMap={candleGlowMap}
            />
          )}

          {isOccupied && (
            <ReservedTent position={[0.16, 0.774, 0.08]} rotationY={-0.38} />
          )}
        </group>
      )}
      </group>

      {/* === 3. EDITORIAL ANIMATED 3D HOVER TOOLTIP (SMOOTH 260ms ENTER / 180ms EXIT) === */}
      <TableTooltipCard
        active={isFloorPlanVisible && !isHoverSuppressed && isHovered}
        tooltipY={tooltipY}
        table={table}
        status={status}
        isBookable={isBookable}
        badgeText={badgeText}
      />
    </group>
  )
}

interface TableTooltipCardProps {
  active: boolean
  tooltipY: number
  table: RestaurantTable
  status: TableVisualStatus
  isBookable: boolean
  badgeText: string
}

/**
 * Architectural 3D hover tooltip with smooth mounted enter (260ms blur+scale+slide)
 * and exit (180ms fade+slide) transitions without abrupt pop-in/out.
 */
function TableTooltipCard({
  active,
  tooltipY,
  table,
  status,
  isBookable,
  badgeText,
}: TableTooltipCardProps) {
  const [shouldRender, setShouldRender] = useState(active)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    let raf1 = 0
    let raf2 = 0
    let exitTimer: number | null = null

    if (active) {
      raf1 = window.requestAnimationFrame(() => {
        setShouldRender(true)
        raf2 = window.requestAnimationFrame(() => {
          setIsVisible(true)
        })
      })
    } else {
      raf1 = window.requestAnimationFrame(() => {
        setIsVisible(false)
      })
      exitTimer = window.setTimeout(() => {
        setShouldRender(false)
      }, 210)
    }

    return () => {
      window.cancelAnimationFrame(raf1)
      window.cancelAnimationFrame(raf2)
      if (exitTimer !== null) {
        window.clearTimeout(exitTimer)
      }
    }
  }, [active])

  if (!shouldRender) return null

  return (
    <Html
      position={[0, tooltipY, 0]}
      zIndexRange={[20, 0]}
      wrapperClass="pointer-events-none select-none"
      className="pointer-events-none select-none"
      style={{ pointerEvents: 'none' }}
    >
      {/* Fixed 1:1 screen-space anchor sitting cleanly above the 3D point */}
      <div className="pointer-events-none -translate-x-1/2 -translate-y-full pb-2.5 select-none">
        <div
          aria-hidden={!isVisible}
          className={`table-tooltip-card pointer-events-none relative w-[260px] select-none rounded-sm border border-[#C8A26A]/25 bg-[#120F0E]/92 px-4 py-3 text-left antialiased shadow-[0_18px_48px_rgba(0,0,0,0.82)] backdrop-blur-xl ${
            isVisible ? 'table-tooltip-visible' : 'table-tooltip-hidden'
          }`}
        >
          {/* Crisp 1px top brushed-brass gradient highlight line */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C8A26A]/80 to-transparent"
          />

          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-medium tracking-[0.18em] text-[#F4EFEA]">
              {table.id} · {ZONE_DISPLAY_NAMES[table.zone]}
            </span>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2 leading-none">
            <span className="font-mono text-[10px] leading-none tracking-[0.12em] text-[#C9BEB0]">
              {table.capacity} GUESTS
            </span>
            <span
              className={`badge-pill font-mono text-[9px] ${
                status === 'selected'
                  ? 'bg-[#FFF1D6] font-medium text-[#0E0C0B]'
                  : isBookable
                    ? 'border border-[#C8A26A]/55 bg-[#C8A26A]/20 text-[#FFF1D6]'
                    : 'border border-[#4A3F3A] bg-[#2A2420]/90 text-[#9b8f85]'
              }`}
            >
              <span className="badge-pill-text">{badgeText}</span>
            </span>
          </div>

          <p className="mt-2.5 border-t border-[#C8A26A]/12 pt-2 font-serif text-[13.5px] italic leading-snug text-[#D8CEC2]">
            {table.viewNote}
          </p>

          {/* Minimalist bottom pointer arrow toward the table */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-[5px] left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-r border-b border-[#C8A26A]/30 bg-[#120F0E]"
          />
        </div>
      </div>
    </Html>
  )
}

/**
 * Renders all 12 fine-dining TableUnits with shared procedural textures and a single
 * dynamic warm accent light illuminating the currently hovered or selected table.
 */
export function TablesLayer() {
  const {
    date,
    timeSlot,
    partySize,
    activeZone,
    selectedTableId,
    hoveredTableId,
    ambienceMode,
    filterChangeTick,
    userReservations,
    is3DActive,
    isFloorPlanVisible,
    isSeatView,
    isBookingDrawerOpen,
    isMyBookingsOpen,
    selectTable,
    enter3DMode,
    hoverTable,
    scheduleUnhoverTable,
  } = useBookingStore()

  const { isTouchOnly } = useViewportMode()

  // Completely suppress hover tooltips, hover ring boosts & hover cursor on touch-only devices,
  // outside the 3D floor plan, or during single-table focus, Seat POV, or open drawers.
  const isHoverSuppressed =
    isTouchOnly ||
    !isFloorPlanVisible ||
    selectedTableId !== null ||
    isSeatView ||
    isBookingDrawerOpen ||
    isMyBookingsOpen

  const hoveredTableObj =
    !isHoverSuppressed && hoveredTableId
      ? TABLES.find((t) => t.id === hoveredTableId) ?? null
      : null
  const hoveredIsBookable =
    hoveredTableObj !== null &&
    getTableStatus(
      hoveredTableObj,
      date,
      timeSlot,
      partySize,
      userReservations,
    ) === 'available'

  // Single centralized pointer cursor toggle so sibling TableUnits never fight over cursor state
  useCursor(hoveredIsBookable)

  const maxAnisotropy = useThree((s) => s.gl.capabilities.getMaxAnisotropy())
  const walnutMap = useMemo(
    () => createWalnutTableTexture(maxAnisotropy),
    [maxAnisotropy],
  )
  const travertineMarbleMap = useMemo(
    () => createTravertineMarbleTexture(maxAnisotropy),
    [maxAnisotropy],
  )
  const candleGlowMap = useMemo(() => createCandleGlowTexture(), [])

  useEffect(() => {
    return () => {
      walnutMap.dispose()
      travertineMarbleMap.dispose()
      candleGlowMap.dispose()
    }
  }, [walnutMap, travertineMarbleMap, candleGlowMap])

  const focusLightRef = useRef<THREE.PointLight>(null)
  const focusPosRef = useRef(new THREE.Vector3(0, 2.2, 0))

  const highlightedId = selectedTableId ?? hoveredTableId
  const highlightedTable = highlightedId
    ? TABLES.find((t) => t.id === highlightedId) ?? null
    : null

  useFrame((_, delta) => {
    const light = focusLightRef.current
    if (!light) return
    const t = 1 - Math.exp(-6 * Math.min(delta, 0.1))

    if (highlightedTable) {
      const baseY =
        highlightedTable.zone === 'vault' ? HALL_DIMENSIONS.vaultElevation : 0
      focusPosRef.current.set(
        highlightedTable.position[0],
        baseY + 2.05,
        highlightedTable.position[2],
      )
      light.position.lerp(focusPosRef.current, t)
      const targetIntensity = selectedTableId ? 14 : 7.5
      light.intensity = THREE.MathUtils.lerp(light.intensity, targetIntensity, t)
    } else {
      light.intensity = THREE.MathUtils.lerp(light.intensity, 0, t)
    }
  })

  return (
    <group name="vesper-tables">
      {/* Single dynamic warm overhead highlight light for active/hovered table */}
      <pointLight
        ref={focusLightRef}
        position={[0, 2.2, 0]}
        intensity={0}
        distance={5.5}
        decay={2}
        color="#FFD6A0"
      />

      {TABLES.map((table, idx) => {
        const inActiveZone = activeZone === 'all' || table.zone === activeZone
        const availabilityStatus = getTableStatus(
          table,
          date,
          timeSlot,
          partySize,
          userReservations,
        )
        const bookable = availabilityStatus === 'available'
        const isOccupied = availabilityStatus === 'occupied'

        const status: TableVisualStatus =
          selectedTableId === table.id ? 'selected' : availabilityStatus

        const isHovered = !isHoverSuppressed && hoveredTableId === table.id

        return (
          <TableUnit
            key={table.id}
            table={table}
            tableIndex={idx}
            status={status}
            inActiveZone={inActiveZone}
            isBookable={bookable}
            isOccupied={isOccupied}
            isHovered={isHovered}
            isFloorPlanVisible={isFloorPlanVisible}
            isHoverSuppressed={isHoverSuppressed}
            partySize={partySize}
            ambienceMode={ambienceMode}
            filterChangeTick={filterChangeTick}
            is3DActive={is3DActive}
            isSeatView={isSeatView}
            walnutMap={walnutMap}
            travertineMarbleMap={travertineMarbleMap}
            candleGlowMap={candleGlowMap}
            onSelect={selectTable}
            onActivate3D={() => enter3DMode()}
            onHoverEnter={hoverTable}
            onHoverLeave={scheduleUnhoverTable}
          />
        )
      })}
    </group>
  )
}
