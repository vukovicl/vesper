import { useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { HALL_DIMENSIONS, PALETTE, TABLES } from '../data/tables.ts'
import type { AmbienceMode } from '../types/reservation.ts'
import {
  createDarkMarbleTextures,
  createHerringboneTextures,
  createTravertineTextures,
  createWindowSkyTexture,
} from './textures.ts'

interface ArchitectureProps {
  ambienceMode: AmbienceMode
}

const ARCH_Z_CENTERS = [-2.5, 0.7, 3.9] as const
const ARCH_WIDTH = 2.1
const ARCH_RADIUS = ARCH_WIDTH / 2
const ARCH_SILL_Y = 0.55
const ARCH_SPRING_Y = 3.35
const WINE_SHELF_Y = [0.85, 1.55, 2.25, 2.95, 3.65] as const

/**
 * Builds the left exterior wall (length 12 along Z, height 5.2 along Y, thickness 0.45 along X)
 * with 3 true architectural semicircular arched window cutouts aligned with T01, T02, T03.
 */
function createArchedWallGeometry(): THREE.ExtrudeGeometry {
  const { depth, wallHeight } = HALL_DIMENSIONS
  const halfDepth = depth / 2

  const wallShape = new THREE.Shape()
  wallShape.moveTo(-halfDepth, 0)
  wallShape.lineTo(halfDepth, 0)
  wallShape.lineTo(halfDepth, wallHeight)
  wallShape.lineTo(-halfDepth, wallHeight)
  wallShape.closePath()

  for (const worldZ of ARCH_Z_CENTERS) {
    const uCenter = -worldZ
    const hole = new THREE.Path()
    hole.moveTo(uCenter - ARCH_RADIUS, ARCH_SILL_Y)
    hole.lineTo(uCenter + ARCH_RADIUS, ARCH_SILL_Y)
    hole.lineTo(uCenter + ARCH_RADIUS, ARCH_SPRING_Y)
    hole.absarc(uCenter, ARCH_SPRING_Y, ARCH_RADIUS, 0, Math.PI, false)
    hole.lineTo(uCenter - ARCH_RADIUS, ARCH_SILL_Y)
    wallShape.holes.push(hole)
  }

  const geometry = new THREE.ExtrudeGeometry(wallShape, {
    depth: 0.45,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 28,
  })
  geometry.computeVertexNormals()
  return geometry
}

interface WineNicheProps {
  xCenter: number
  width: number
}

function WineNiche({ xCenter, width }: WineNicheProps) {
  const bottleCountPerShelf = Math.floor((width - 0.5) / 0.23)
  const totalBottles = WINE_SHELF_Y.length * bottleCountPerShelf

  const bodyRef = useRef<THREE.InstancedMesh>(null)
  const labelRef = useRef<THREE.InstancedMesh>(null)
  const neckRef = useRef<THREE.InstancedMesh>(null)
  const capRef = useRef<THREE.InstancedMesh>(null)

  useEffect(() => {
    if (
      !bodyRef.current ||
      !labelRef.current ||
      !neckRef.current ||
      !capRef.current
    ) {
      return
    }
    const dummy = new THREE.Object3D()
    let idx = 0
    const span = width - 0.56
    for (let s = 0; s < WINE_SHELF_Y.length; s++) {
      const shelfY = WINE_SHELF_Y[s]
      for (let b = 0; b < bottleCountPerShelf; b++) {
        const t = bottleCountPerShelf > 1 ? b / (bottleCountPerShelf - 1) : 0.5
        const bx = xCenter - span / 2 + t * span
        const jitterZ = ((s * 7 + b * 13) % 5 - 2) * 0.012
        const bz = -5.66 + jitterZ

        dummy.position.set(bx, shelfY + 0.145, bz)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        bodyRef.current.setMatrixAt(idx, dummy.matrix)

        // Subtle gold label band wrapping mid-bottle
        dummy.position.set(bx, shelfY + 0.145, bz)
        dummy.updateMatrix()
        labelRef.current.setMatrixAt(idx, dummy.matrix)

        dummy.position.set(bx, shelfY + 0.305, bz)
        dummy.updateMatrix()
        neckRef.current.setMatrixAt(idx, dummy.matrix)

        dummy.position.set(bx, shelfY + 0.365, bz)
        dummy.updateMatrix()
        capRef.current.setMatrixAt(idx, dummy.matrix)
        idx++
      }
    }
    bodyRef.current.instanceMatrix.needsUpdate = true
    labelRef.current.instanceMatrix.needsUpdate = true
    neckRef.current.instanceMatrix.needsUpdate = true
    capRef.current.instanceMatrix.needsUpdate = true
  }, [xCenter, width, bottleCountPerShelf])

  return (
    <group>
      {/* Warm LED-washed travertine niche back panel */}
      <mesh position={[xCenter, 2.25, -5.92]} receiveShadow>
        <boxGeometry args={[width - 0.08, 3.84, 0.04]} />
        <meshStandardMaterial
          color="#4b3a2e"
          emissive={PALETTE.candlelight}
          emissiveIntensity={0.26}
          roughness={0.82}
          metalness={0.04}
        />
      </mesh>

      {/* Recessed dark smoked-oak cabinetry side walls */}
      <mesh position={[xCenter - width / 2 + 0.04, 2.25, -5.76]}>
        <boxGeometry args={[0.08, 3.9, 0.34]} />
        <meshStandardMaterial color="#231a15" roughness={0.74} metalness={0.08} />
      </mesh>
      <mesh position={[xCenter + width / 2 - 0.04, 2.25, -5.76]}>
        <boxGeometry args={[0.08, 3.9, 0.34]} />
        <meshStandardMaterial color="#231a15" roughness={0.74} metalness={0.08} />
      </mesh>

      {/* Outer thin brushed brass frame */}
      <mesh position={[xCenter, 4.21, -5.58]}>
        <boxGeometry args={[width + 0.08, 0.04, 0.06]} />
        <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.26} />
      </mesh>
      <mesh position={[xCenter, 0.31, -5.58]}>
        <boxGeometry args={[width + 0.08, 0.04, 0.06]} />
        <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.26} />
      </mesh>
      <mesh position={[xCenter - width / 2 - 0.02, 2.26, -5.58]}>
        <boxGeometry args={[0.04, 3.94, 0.06]} />
        <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.26} />
      </mesh>
      <mesh position={[xCenter + width / 2 + 0.02, 2.26, -5.58]}>
        <boxGeometry args={[0.04, 3.94, 0.06]} />
        <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.26} />
      </mesh>

      {/* Vertical warm indirect LED cove strips inside niche edges */}
      <mesh position={[xCenter - width / 2 + 0.09, 2.26, -5.85]}>
        <boxGeometry args={[0.024, 3.74, 0.024]} />
        <meshStandardMaterial
          color="#ffd599"
          emissive={PALETTE.candlelight}
          emissiveIntensity={1.9}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[xCenter + width / 2 - 0.09, 2.26, -5.85]}>
        <boxGeometry args={[0.024, 3.74, 0.024]} />
        <meshStandardMaterial
          color="#ffd599"
          emissive={PALETTE.candlelight}
          emissiveIntensity={1.9}
          toneMapped={false}
        />
      </mesh>

      {/* Horizontal walnut display shelves with warm under-shelf LED */}
      {WINE_SHELF_Y.map((sy) => (
        <group key={sy} position={[xCenter, sy, -5.68]}>
          <mesh receiveShadow castShadow>
            <boxGeometry args={[width - 0.14, 0.042, 0.34]} />
            <meshStandardMaterial color="#33251d" roughness={0.58} metalness={0.1} />
          </mesh>
          <mesh position={[0, -0.025, 0.08]}>
            <boxGeometry args={[width - 0.24, 0.014, 0.018]} />
            <meshStandardMaterial
              color="#ffe0ad"
              emissive={PALETTE.candlelight}
              emissiveIntensity={1.65}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Instanced dark glass wine bottles with fine gold vintage labels */}
      <instancedMesh ref={bodyRef} args={[undefined, undefined, totalBottles]}>
        <cylinderGeometry args={[0.048, 0.05, 0.23, 12]} />
        <meshStandardMaterial color="#18271a" roughness={0.16} metalness={0.24} />
      </instancedMesh>
      <instancedMesh ref={labelRef} args={[undefined, undefined, totalBottles]}>
        <cylinderGeometry args={[0.0508, 0.0508, 0.072, 12]} />
        <meshStandardMaterial color="#d8b474" roughness={0.34} metalness={0.72} />
      </instancedMesh>
      <instancedMesh ref={neckRef} args={[undefined, undefined, totalBottles]}>
        <cylinderGeometry args={[0.019, 0.026, 0.11, 10]} />
        <meshStandardMaterial color="#152217" roughness={0.18} metalness={0.24} />
      </instancedMesh>
      <instancedMesh ref={capRef} args={[undefined, undefined, totalBottles]}>
        <cylinderGeometry args={[0.021, 0.021, 0.034, 10]} />
        <meshStandardMaterial color={PALETTE.brass} roughness={0.28} metalness={0.86} />
      </instancedMesh>
    </group>
  )
}

/**
 * Refined architectural brass screen (h = 2.65) split into two compact side panels with a wide
 * open central passage so sightlines across the hall and Chef's Counter stay completely unobstructed.
 */
function VaultBrassScreen() {
  const rodHeight = 2.65
  const baseY = HALL_DIMENSIONS.vaultElevation
  const rodCenterY = baseY + rodHeight / 2

  const rodPositionsZ = useMemo(() => {
    const zs: number[] = []
    // Compact rear panel: z = -4.15 to -2.10 (7 finer rods, wider spacing 0.34)
    for (let z = -4.15; z <= -2.05; z += 0.34) {
      zs.push(Number(z.toFixed(2)))
    }
    // Compact front panel: z = 2.60 to 4.65 (7 finer rods, leaving a huge 4.7m open central portal)
    for (let z = 2.6; z <= 4.7; z += 0.34) {
      zs.push(Number(z.toFixed(2)))
    }
    return zs
  }, [])

  const rodsRef = useRef<THREE.InstancedMesh>(null)

  useEffect(() => {
    if (!rodsRef.current) return
    const dummy = new THREE.Object3D()
    rodPositionsZ.forEach((z, idx) => {
      dummy.position.set(3.2, rodCenterY, z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      rodsRef.current!.setMatrixAt(idx, dummy.matrix)
    })
    rodsRef.current.instanceMatrix.needsUpdate = true
  }, [rodPositionsZ, rodCenterY])

  const panels = [
    { key: 'rear', zCenter: -3.13, length: 2.15 },
    { key: 'front', zCenter: 3.63, length: 2.15 },
  ] as const

  return (
    <group>
      <instancedMesh
        ref={rodsRef}
        args={[undefined, undefined, rodPositionsZ.length]}
        castShadow
      >
        <cylinderGeometry args={[0.013, 0.013, rodHeight, 10]} />
        <meshStandardMaterial
          color={PALETTE.brass}
          metalness={0.9}
          roughness={0.24}
        />
      </instancedMesh>

      {/* Delicate brass frames enclosing only the two compact side panels */}
      {panels.map((panel) => (
        <group key={panel.key}>
          {/* Top bar */}
          <mesh position={[3.2, baseY + rodHeight + 0.018, panel.zCenter]}>
            <boxGeometry args={[0.04, 0.036, panel.length]} />
            <meshStandardMaterial color={PALETTE.brass} metalness={0.9} roughness={0.24} />
          </mesh>
          {/* Bottom rail */}
          <mesh position={[3.2, baseY + 0.018, panel.zCenter]}>
            <boxGeometry args={[0.04, 0.036, panel.length]} />
            <meshStandardMaterial color={PALETTE.brass} metalness={0.9} roughness={0.24} />
          </mesh>
          {/* Side end posts */}
          {[-panel.length / 2, panel.length / 2].map((dz) => (
            <mesh
              key={dz}
              position={[3.2, rodCenterY, panel.zCenter + dz]}
              castShadow
            >
              <boxGeometry args={[0.04, rodHeight + 0.04, 0.04]} />
              <meshStandardMaterial color={PALETTE.brass} metalness={0.9} roughness={0.24} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

/**
 * Suspended architectural lighting without a solid ceiling, keeping top-down sightlines clear.
 */
function SuspendedLighting({ ambienceMode }: { ambienceMode: AmbienceMode }) {
  const glowIntensity = ambienceMode === 'candlelight' ? 2.45 : 1.65

  const pendantPositions = useMemo(() => {
    const list: Array<{ key: string; x: number; z: number; dropY: number }> = []
    for (const table of TABLES) {
      if (table.zone === 'counter') continue
      const [tx, , tz] = table.position
      if (table.id === 'V01') {
        list.push(
          { key: 'V01-a', x: tx, z: tz - 0.55, dropY: 2.65 },
          { key: 'V01-b', x: tx, z: tz + 0.55, dropY: 2.65 },
        )
      } else if (table.id === 'V02') {
        list.push(
          { key: 'V02-a', x: tx, z: tz - 0.8, dropY: 2.65 },
          { key: 'V02-b', x: tx, z: tz, dropY: 2.65 },
          { key: 'V02-c', x: tx, z: tz + 0.8, dropY: 2.65 },
        )
      } else {
        list.push({
          key: table.id,
          x: tx,
          z: tz,
          dropY: table.zone === 'window' ? 2.58 : 2.7,
        })
      }
    }
    return list
  }, [])

  const railHeight = 5.05

  return (
    <group>
      {/* Minimal open ceiling brass rails anchoring the pendants */}
      {[-5.2, -1.8, -0.4, 1.0, 5.2].map((rx) => (
        <mesh key={rx} position={[rx, railHeight, 0.3]}>
          <boxGeometry args={[0.03, 0.03, 10.6]} />
          <meshStandardMaterial color="#4a3c30" metalness={0.78} roughness={0.36} />
        </mesh>
      ))}
      {[-4.05, 0.7].map((rz) => (
        <mesh key={rz} position={[0, railHeight + 0.02, rz]}>
          <boxGeometry args={[15.2, 0.03, 0.03]} />
          <meshStandardMaterial color="#4a3c30" metalness={0.78} roughness={0.36} />
        </mesh>
      ))}

      {/* Sleek linear brass bar suspended above Chef's Counter */}
      <group position={[-0.4, 2.72, -4.05]}>
        <mesh position={[-2.1, (railHeight - 2.72) / 2, 0]}>
          <cylinderGeometry args={[0.009, 0.009, railHeight - 2.72, 8]} />
          <meshStandardMaterial color={PALETTE.brass} metalness={0.9} roughness={0.25} />
        </mesh>
        <mesh position={[2.1, (railHeight - 2.72) / 2, 0]}>
          <cylinderGeometry args={[0.009, 0.009, railHeight - 2.72, 8]} />
          <meshStandardMaterial color={PALETTE.brass} metalness={0.9} roughness={0.25} />
        </mesh>
        <mesh castShadow>
          <boxGeometry args={[5.2, 0.065, 0.095]} />
          <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.24} />
        </mesh>
        <mesh position={[0, -0.036, 0]}>
          <boxGeometry args={[5.05, 0.016, 0.06]} />
          <meshStandardMaterial
            color="#ffe6c0"
            emissive={PALETTE.candlelight}
            emissiveIntensity={glowIntensity}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Individual architectural brass rod + alabaster warm pendant lamps */}
      {pendantPositions.map((p) => {
        const rodLen = railHeight - p.dropY
        return (
          <group key={p.key} position={[p.x, p.dropY, p.z]}>
            <mesh position={[0, rodLen / 2, 0]}>
              <cylinderGeometry args={[0.008, 0.008, rodLen, 8]} />
              <meshStandardMaterial
                color={PALETTE.brass}
                metalness={0.9}
                roughness={0.25}
              />
            </mesh>
            <mesh position={[0, 0.08, 0]}>
              <cylinderGeometry args={[0.055, 0.145, 0.13, 20]} />
              <meshStandardMaterial
                color={PALETTE.brass}
                metalness={0.88}
                roughness={0.25}
              />
            </mesh>
            <mesh position={[0, -0.015, 0]}>
              <sphereGeometry args={[0.078, 16, 16]} />
              <meshStandardMaterial
                color="#fff0d4"
                emissive={PALETTE.candlelight}
                emissiveIntensity={glowIntensity}
                toneMapped={false}
              />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

export function Architecture({ ambienceMode }: ArchitectureProps) {
  const maxAnisotropy = useThree((s) => s.gl.capabilities.getMaxAnisotropy())

  const woodTextures = useMemo(
    () => createHerringboneTextures(maxAnisotropy),
    [maxAnisotropy],
  )
  const stoneTextures = useMemo(
    () => createTravertineTextures(maxAnisotropy),
    [maxAnisotropy],
  )
  const marbleTextures = useMemo(
    () => createDarkMarbleTextures(maxAnisotropy),
    [maxAnisotropy],
  )
  const skyTexture = useMemo(
    () => createWindowSkyTexture(ambienceMode),
    [ambienceMode],
  )
  const archedWallGeo = useMemo(() => createArchedWallGeometry(), [])

  useEffect(() => {
    return () => {
      woodTextures.dispose()
      stoneTextures.dispose()
      marbleTextures.dispose()
      archedWallGeo.dispose()
    }
  }, [woodTextures, stoneTextures, marbleTextures, archedWallGeo])

  useEffect(() => {
    return () => {
      skyTexture.dispose()
    }
  }, [skyTexture])

  return (
    <group name="vesper-architecture">
      {/* === 1. FLOOR & ARCHITECTURAL CUTAWAY PLINTH (STRICT Y-HIERARCHY) === */}
      {/* Base plinth: top strictly at y = -0.02 (below main floor y = 0.0) to prevent Z-fighting */}
      <mesh position={[0, -0.23, 0]} castShadow={false} receiveShadow={false}>
        <boxGeometry args={[16.5, 0.42, 12.5]} />
        <meshStandardMaterial color="#181310" roughness={0.84} metalness={0.08} />
      </mesh>

      {/* Thin brushed-brass base reveal trim along open front & right plinth */}
      <mesh position={[0, -0.045, 6.26]} castShadow={false}>
        <boxGeometry args={[16.52, 0.03, 0.03]} />
        <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.28} />
      </mesh>
      <mesh position={[8.26, -0.045, 0]} castShadow={false}>
        <boxGeometry args={[0.03, 0.03, 12.52]} />
        <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.28} />
      </mesh>

      {/* Main Walnut Herringbone Floor: top strictly at y = 0.0, smooth satin finish, never casts shadow */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
        castShadow={false}
      >
        <planeGeometry args={[HALL_DIMENSIONS.width, HALL_DIMENSIONS.depth]} />
        <meshStandardMaterial
          map={woodTextures.map}
          roughnessMap={woodTextures.roughnessMap}
          color="#d8c6b6"
          roughness={1.0}
          metalness={0.05}
        />
      </mesh>

      {/* Window Alcove woven stone-taupe rugs: top at y = 0.012 with polygonOffset, never cast shadow */}
      {ARCH_Z_CENTERS.map((wz) => (
        <mesh
          key={`rug-${wz}`}
          position={[-5.25, 0.006, wz]}
          receiveShadow
          castShadow={false}
        >
          <boxGeometry args={[2.55, 0.012, 2.35]} />
          <meshStandardMaterial
            color="#2b241f"
            roughness={0.92}
            metalness={0.02}
            polygonOffset
            polygonOffsetFactor={-1}
            polygonOffsetUnits={-1}
          />
        </mesh>
      ))}

      {/* True 3D brushed-brass zone divider strips: height 0.016 at y = 0.008 (top at 0.016) */}
      <group>
        <mesh position={[-3.75, 0.008, 0.65]} receiveShadow castShadow={false}>
          <boxGeometry args={[0.05, 0.016, 9.6]} />
          <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.26} />
        </mesh>
        <mesh position={[-0.3, 0.008, -2.35]} receiveShadow castShadow={false}>
          <boxGeometry args={[6.9, 0.016, 0.05]} />
          <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.26} />
        </mesh>
        <mesh position={[-2.25, 0.008, 5.45]} receiveShadow castShadow={false}>
          <boxGeometry args={[10.8, 0.016, 0.045]} />
          <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.26} />
        </mesh>
      </group>

      {/* === 2. OPEN DOLLHOUSE CUTAWAY WALLS === */}
      {/* Back wall (z = -6, warm travertine stone) */}
      <mesh position={[0, HALL_DIMENSIONS.wallHeight / 2, -6.2]} receiveShadow castShadow>
        <boxGeometry args={[16.9, HALL_DIMENSIONS.wallHeight, 0.4]} />
        <meshStandardMaterial
          map={stoneTextures.map}
          roughnessMap={stoneTextures.roughnessMap}
          color="#a8988a"
          roughness={0.78}
          metalness={0.05}
        />
      </mesh>

      {/* Architectural fluted pilasters along back wall */}
      {[-7.55, -3.55, 2.75, 7.65].map((px) => (
        <mesh key={px} position={[px, HALL_DIMENSIONS.wallHeight / 2, -5.94]} castShadow receiveShadow>
          <boxGeometry args={[0.28, HALL_DIMENSIONS.wallHeight, 0.16]} />
          <meshStandardMaterial
            map={stoneTextures.map}
            color="#928377"
            roughness={0.78}
            metalness={0.06}
          />
        </mesh>
      ))}

      {/* Top warm cove wash line on back wall */}
      <mesh position={[0, 5.02, -5.97]}>
        <boxGeometry args={[15.4, 0.032, 0.032]} />
        <meshStandardMaterial
          color="#ffe0ad"
          emissive={PALETTE.candlelight}
          emissiveIntensity={ambienceMode === 'candlelight' ? 2.0 : 1.25}
          toneMapped={false}
        />
      </mesh>

      {/* Left wall (x = -8, warm travertine stone with 3 carved tall arched windows) */}
      <mesh
        geometry={archedWallGeo}
        position={[-8.45, 0, 0]}
        rotation={[0, Math.PI / 2, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          map={stoneTextures.map}
          roughnessMap={stoneTextures.roughnessMap}
          color="#afa092"
          roughness={0.78}
          metalness={0.05}
        />
      </mesh>

      {/* Left wall window sills, slender blackened-steel mullions & arched frames */}
      {ARCH_Z_CENTERS.map((wz) => (
        <group key={`arch-${wz}`} position={[-8.2, 0, wz]}>
          <mesh position={[0.04, ARCH_SILL_Y - 0.02, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.56, 0.06, ARCH_WIDTH + 0.16]} />
            <meshStandardMaterial color="#5e5147" roughness={0.68} metalness={0.08} />
          </mesh>
          <mesh position={[0, (ARCH_SILL_Y + ARCH_SPRING_Y + ARCH_RADIUS) / 2, 0]}>
            <boxGeometry args={[0.05, ARCH_SPRING_Y + ARCH_RADIUS - ARCH_SILL_Y, 0.04]} />
            <meshStandardMaterial color="#1e1916" metalness={0.78} roughness={0.34} />
          </mesh>
          {[1.9, ARCH_SPRING_Y].map((ty) => (
            <mesh key={ty} position={[0, ty, 0]}>
              <boxGeometry args={[0.05, 0.04, ARCH_WIDTH]} />
              <meshStandardMaterial color="#1e1916" metalness={0.78} roughness={0.34} />
            </mesh>
          ))}
          {[-ARCH_RADIUS + 0.025, ARCH_RADIUS - 0.025].map((jz) => (
            <mesh
              key={jz}
              position={[0, (ARCH_SILL_Y + ARCH_SPRING_Y) / 2, jz]}
            >
              <boxGeometry args={[0.06, ARCH_SPRING_Y - ARCH_SILL_Y, 0.045]} />
              <meshStandardMaterial color="#1e1916" metalness={0.78} roughness={0.34} />
            </mesh>
          ))}
          <mesh position={[0, ARCH_SPRING_Y, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[ARCH_RADIUS - 0.02, 0.026, 8, 28, Math.PI]} />
            <meshStandardMaterial color="#1e1916" metalness={0.78} roughness={0.34} />
          </mesh>
          <mesh position={[-0.06, 2.25, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[ARCH_WIDTH - 0.04, 3.6]} />
            <meshPhysicalMaterial
              color={ambienceMode === 'golden-hour' ? '#ffd399' : '#2e252c'}
              transparent
              opacity={0.14}
              roughness={0.12}
              metalness={0.1}
            />
          </mesh>
        </group>
      ))}

      {/* Illuminated evening sky / dusk backdrop tucked cleanly behind the 3 arched windows */}
      <mesh position={[-8.68, 2.55, 0.7]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[9.8, 4.6]} />
        <meshBasicMaterial map={skyTexture} toneMapped={false} />
      </mesh>

      {/* Front (z = +6) and Right (x = +8) low cutaway perimeter curbs */}
      <group>
        <mesh position={[0, 0.1, 6.1]} receiveShadow>
          <boxGeometry args={[16.4, 0.2, 0.2]} />
          <meshStandardMaterial color="#2e2722" roughness={0.74} metalness={0.1} />
        </mesh>
        <mesh position={[0, 0.21, 6.1]}>
          <boxGeometry args={[16.42, 0.022, 0.08]} />
          <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.26} />
        </mesh>

        <mesh position={[8.1, 0.1, 0]} receiveShadow>
          <boxGeometry args={[0.2, 0.2, 12.2]} />
          <meshStandardMaterial color="#2e2722" roughness={0.74} metalness={0.1} />
        </mesh>
        <mesh position={[8.1, 0.21, 0]}>
          <boxGeometry args={[0.08, 0.022, 12.22]} />
          <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.26} />
        </mesh>
      </group>

      {/* === 3. BACK WALL — OPEN CHEF'S KITCHEN & WINE NICHES === */}
      {/* Monolithic Dark Marble Chef's Counter */}
      <group position={[-0.4, 0, -4.05]}>
        <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.95, 0.92, 0.84]} />
          <meshStandardMaterial
            map={marbleTextures.map}
            roughnessMap={marbleTextures.roughnessMap}
            roughness={0.3}
            metalness={0.16}
          />
        </mesh>
        <mesh position={[0, 0.05, 0.03]}>
          <boxGeometry args={[5.82, 0.1, 0.72]} />
          <meshStandardMaterial color="#181310" roughness={0.68} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.97, 0.05]} castShadow receiveShadow>
          <boxGeometry args={[6.12, 0.1, 0.98]} />
          <meshStandardMaterial
            map={marbleTextures.map}
            roughnessMap={marbleTextures.roughnessMap}
            roughness={0.18}
            metalness={0.15}
          />
        </mesh>
        <mesh position={[0, 0.915, 0.46]}>
          <boxGeometry args={[6.08, 0.02, 0.02]} />
          <meshStandardMaterial color={PALETTE.brass} metalness={0.9} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.892, 0.435]}>
          <boxGeometry args={[5.92, 0.022, 0.022]} />
          <meshStandardMaterial
            color="#ffe0ad"
            emissive={PALETTE.candlelight}
            emissiveIntensity={2.35}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Chef's Open Kitchen Back Pass, Warm Stone Backsplash & Range Canopy */}
      <group position={[-0.4, 0, -5.45]}>
        {/* Subtle indirectly lit warm travertine backsplash (keeps natural stone texture, not flat yellow) */}
        <mesh position={[0, 1.95, -0.49]} receiveShadow castShadow={false}>
          <boxGeometry args={[5.75, 2.2, 0.06]} />
          <meshStandardMaterial
            map={stoneTextures.map}
            roughnessMap={stoneTextures.roughnessMap}
            color="#8a796a"
            emissive={PALETTE.candlelight}
            emissiveIntensity={0.14}
            roughness={0.85}
            metalness={0.04}
          />
        </mesh>

        {/* Back prep station */}
        <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.75, 0.92, 0.78]} />
          <meshStandardMaterial color="#27201c" roughness={0.52} metalness={0.24} />
        </mesh>
        <mesh position={[0, 0.94, 0]} receiveShadow>
          <boxGeometry args={[5.8, 0.05, 0.82]} />
          <meshStandardMaterial color="#4e4741" roughness={0.28} metalness={0.62} />
        </mesh>

        {/* Glowing warm kitchen backsplash cove */}
        <mesh position={[0, 1.58, -0.44]}>
          <boxGeometry args={[5.45, 0.032, 0.032]} />
          <meshStandardMaterial
            color="#ffe4ba"
            emissive={PALETTE.candlelight}
            emissiveIntensity={2.2}
            toneMapped={false}
          />
        </mesh>

        {/* Architectural darkened-bronze & brass range hood canopy */}
        <mesh position={[0, 3.22, -0.05]} castShadow>
          <boxGeometry args={[5.2, 0.88, 0.92]} />
          <meshStandardMaterial color="#2b231e" roughness={0.4} metalness={0.56} />
        </mesh>
        <mesh position={[0, 2.76, -0.05]}>
          <boxGeometry args={[5.24, 0.044, 0.96]} />
          <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.24} />
        </mesh>
        <mesh position={[0, 2.73, 0]}>
          <boxGeometry args={[4.85, 0.022, 0.14]} />
          <meshStandardMaterial
            color="#ffeed4"
            emissive={PALETTE.candlelight}
            emissiveIntensity={2.15}
            toneMapped={false}
          />
        </mesh>

        {/* Minimalist brass pass vessels / architectural culinary accents */}
        {[-1.7, -0.45, 0.85, 1.9].map((vx) => (
          <mesh key={vx} position={[vx, 1.04, 0.05]} castShadow>
            <cylinderGeometry args={[0.11, 0.1, 0.14, 16]} />
            <meshStandardMaterial color={PALETTE.brass} metalness={0.86} roughness={0.24} />
          </mesh>
        ))}
      </group>

      {/* Left & Right Illuminated Wine Display Niches */}
      <WineNiche xCenter={-5.55} width={3.2} />
      <WineNiche xCenter={5.2} width={3.6} />

      {/* === 4. PRIVATE VAULT — ELEVATED DAIS & COMPACT BRASS SCREEN === */}
      <group>
        {/* Elevated dais: bottom at y = 0.008 (above main floor), top strictly at y = 0.150, never casts shadow */}
        <mesh
          position={[5.55, 0.079, 0.5]}
          receiveShadow
          castShadow={false}
        >
          <boxGeometry args={[4.7, 0.142, 9.8]} />
          <meshStandardMaterial
            map={stoneTextures.map}
            roughnessMap={stoneTextures.roughnessMap}
            color="#7a6b5e"
            roughness={0.85}
            metalness={0.05}
          />
        </mesh>
        {/* Brushed brass nosing profile proud of dais edge (y = 0.150..0.164) */}
        <mesh position={[3.2, HALL_DIMENSIONS.vaultElevation + 0.007, 0.5]} castShadow={false}>
          <boxGeometry args={[0.05, 0.014, 9.82]} />
          <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.26} />
        </mesh>
        {/* Recessed warm step-light LED tucked beneath the dais lip */}
        <mesh position={[3.19, 0.038, 0.5]} castShadow={false}>
          <boxGeometry args={[0.025, 0.022, 9.65]} />
          <meshStandardMaterial
            color="#ffe2b0"
            emissive={PALETTE.candlelight}
            emissiveIntensity={2.1}
            toneMapped={false}
          />
        </mesh>
        <VaultBrassScreen />
      </group>

      {/* === 5. SUSPENDED LIGHTING (OPEN CEILING) === */}
      <SuspendedLighting ambienceMode={ambienceMode} />
    </group>
  )
}
