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

  // Note: rotating +PI/2 around Y maps local +x -> world -z, so local u = -worldZ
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

interface WineBottlesProps {
  xCenter: number
  width: number
}

function WineNiche({ xCenter, width }: WineBottlesProps) {
  const bottleCountPerShelf = Math.floor((width - 0.55) / 0.24)
  const totalBottles = WINE_SHELF_Y.length * bottleCountPerShelf

  const bodyRef = useRef<THREE.InstancedMesh>(null)
  const neckRef = useRef<THREE.InstancedMesh>(null)
  const capRef = useRef<THREE.InstancedMesh>(null)

  useEffect(() => {
    if (!bodyRef.current || !neckRef.current || !capRef.current) return
    const dummy = new THREE.Object3D()
    let idx = 0
    const span = width - 0.65
    for (let s = 0; s < WINE_SHELF_Y.length; s++) {
      const shelfY = WINE_SHELF_Y[s]
      for (let b = 0; b < bottleCountPerShelf; b++) {
        const t = bottleCountPerShelf > 1 ? b / (bottleCountPerShelf - 1) : 0.5
        const bx = xCenter - span / 2 + t * span
        const jitterZ = ((s * 7 + b * 13) % 5 - 2) * 0.015
        const bz = -5.66 + jitterZ

        dummy.position.set(bx, shelfY + 0.145, bz)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        bodyRef.current.setMatrixAt(idx, dummy.matrix)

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
    neckRef.current.instanceMatrix.needsUpdate = true
    capRef.current.instanceMatrix.needsUpdate = true
  }, [xCenter, width, bottleCountPerShelf])

  return (
    <group>
      {/* Recessed dark smoked-oak cabinetry box */}
      <mesh position={[xCenter, 2.25, -5.78]} receiveShadow>
        <boxGeometry args={[width, 3.9, 0.36]} />
        <meshStandardMaterial color="#17120f" roughness={0.78} metalness={0.08} />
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

      {/* Vertical warm indirect LED strips inside niche edges */}
      <mesh position={[xCenter - width / 2 + 0.04, 2.26, -5.66]}>
        <boxGeometry args={[0.022, 3.72, 0.022]} />
        <meshStandardMaterial
          color="#ffcf8c"
          emissive={PALETTE.candlelight}
          emissiveIntensity={2.0}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[xCenter + width / 2 - 0.04, 2.26, -5.66]}>
        <boxGeometry args={[0.022, 3.72, 0.022]} />
        <meshStandardMaterial
          color="#ffcf8c"
          emissive={PALETTE.candlelight}
          emissiveIntensity={2.0}
          toneMapped={false}
        />
      </mesh>

      {/* Horizontal display shelves with subtle warm under-glow */}
      {WINE_SHELF_Y.map((sy) => (
        <group key={sy} position={[xCenter, sy, -5.68]}>
          <mesh receiveShadow castShadow>
            <boxGeometry args={[width - 0.08, 0.04, 0.32]} />
            <meshStandardMaterial color="#231c17" roughness={0.62} metalness={0.1} />
          </mesh>
          <mesh position={[0, -0.025, 0.08]}>
            <boxGeometry args={[width - 0.22, 0.012, 0.015]} />
            <meshStandardMaterial
              color="#ffd9a1"
              emissive={PALETTE.candlelight}
              emissiveIntensity={1.45}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Instanced dark glass wine bottles */}
      <instancedMesh ref={bodyRef} args={[undefined, undefined, totalBottles]}>
        <cylinderGeometry args={[0.048, 0.05, 0.23, 12]} />
        <meshStandardMaterial color="#182218" roughness={0.18} metalness={0.22} />
      </instancedMesh>
      <instancedMesh ref={neckRef} args={[undefined, undefined, totalBottles]}>
        <cylinderGeometry args={[0.019, 0.026, 0.11, 10]} />
        <meshStandardMaterial color="#162016" roughness={0.2} metalness={0.22} />
      </instancedMesh>
      <instancedMesh ref={capRef} args={[undefined, undefined, totalBottles]}>
        <cylinderGeometry args={[0.021, 0.021, 0.032, 10]} />
        <meshStandardMaterial color={PALETTE.brass} roughness={0.3} metalness={0.85} />
      </instancedMesh>
    </group>
  )
}

/**
 * Slender vertical brushed-brass rod partition separating Main Dining Hall and Private Vault.
 */
function VaultBrassScreen() {
  const rodPositionsZ = useMemo(() => {
    const zs: number[] = []
    // North panel: z = -4.2 to -0.35
    for (let z = -4.2; z <= -0.35; z += 0.26) {
      zs.push(Number(z.toFixed(2)))
    }
    // South panel: z = 1.65 to 5.2 (leaves a 2.0m entry portal in the center)
    for (let z = 1.65; z <= 5.2; z += 0.26) {
      zs.push(Number(z.toFixed(2)))
    }
    return zs
  }, [])

  const rodsRef = useRef<THREE.InstancedMesh>(null)

  useEffect(() => {
    if (!rodsRef.current) return
    const dummy = new THREE.Object3D()
    rodPositionsZ.forEach((z, idx) => {
      dummy.position.set(3.2, 2.42, z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      rodsRef.current!.setMatrixAt(idx, dummy.matrix)
    })
    rodsRef.current.instanceMatrix.needsUpdate = true
  }, [rodPositionsZ])

  return (
    <group>
      <instancedMesh
        ref={rodsRef}
        args={[undefined, undefined, rodPositionsZ.length]}
        castShadow
      >
        <cylinderGeometry args={[0.018, 0.018, 4.54, 10]} />
        <meshStandardMaterial
          color={PALETTE.brass}
          metalness={0.9}
          roughness={0.24}
        />
      </instancedMesh>

      {/* Continuous top header beam & base rails */}
      <mesh position={[3.2, 4.71, 0.5]} castShadow>
        <boxGeometry args={[0.07, 0.06, 9.65]} />
        <meshStandardMaterial color={PALETTE.brass} metalness={0.9} roughness={0.24} />
      </mesh>
      <mesh position={[3.2, 0.17, -2.28]}>
        <boxGeometry args={[0.065, 0.04, 4.0]} />
        <meshStandardMaterial color={PALETTE.brass} metalness={0.9} roughness={0.24} />
      </mesh>
      <mesh position={[3.2, 0.17, 3.43]}>
        <boxGeometry args={[0.065, 0.04, 3.7]} />
        <meshStandardMaterial color={PALETTE.brass} metalness={0.9} roughness={0.24} />
      </mesh>
    </group>
  )
}

/**
 * Suspended architectural lighting without a solid ceiling, keeping top-down sightlines clear.
 */
function SuspendedLighting({ ambienceMode }: { ambienceMode: AmbienceMode }) {
  const glowIntensity = ambienceMode === 'candlelight' ? 2.4 : 1.55

  const pendantPositions = useMemo(() => {
    const list: Array<{ key: string; x: number; z: number; dropY: number }> = []
    for (const table of TABLES) {
      if (table.zone === 'counter') continue
      const [tx, , tz] = table.position
      if (table.id === 'V01') {
        list.push(
          { key: 'V01-a', x: tx, z: tz - 0.55, dropY: 2.55 },
          { key: 'V01-b', x: tx, z: tz + 0.55, dropY: 2.55 },
        )
      } else if (table.id === 'V02') {
        list.push(
          { key: 'V02-a', x: tx, z: tz - 0.8, dropY: 2.55 },
          { key: 'V02-b', x: tx, z: tz, dropY: 2.55 },
          { key: 'V02-c', x: tx, z: tz + 0.8, dropY: 2.55 },
        )
      } else {
        list.push({
          key: table.id,
          x: tx,
          z: tz,
          dropY: table.zone === 'window' ? 2.5 : 2.65,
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
          <boxGeometry args={[0.032, 0.032, 10.6]} />
          <meshStandardMaterial color="#3c3128" metalness={0.75} roughness={0.4} />
        </mesh>
      ))}
      {[-4.05, 0.7].map((rz) => (
        <mesh key={rz} position={[0, railHeight + 0.02, rz]}>
          <boxGeometry args={[15.2, 0.032, 0.032]} />
          <meshStandardMaterial color="#3c3128" metalness={0.75} roughness={0.4} />
        </mesh>
      ))}

      {/* Sleek linear brass bar suspended above Chef's Counter */}
      <group position={[-0.4, 2.7, -4.05]}>
        <mesh position={[-2.1, (railHeight - 2.7) / 2, 0]}>
          <cylinderGeometry args={[0.009, 0.009, railHeight - 2.7, 8]} />
          <meshStandardMaterial color={PALETTE.brass} metalness={0.9} roughness={0.25} />
        </mesh>
        <mesh position={[2.1, (railHeight - 2.7) / 2, 0]}>
          <cylinderGeometry args={[0.009, 0.009, railHeight - 2.7, 8]} />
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
            {/* Vertical slender brass drop rod */}
            <mesh position={[0, rodLen / 2, 0]}>
              <cylinderGeometry args={[0.008, 0.008, rodLen, 8]} />
              <meshStandardMaterial
                color={PALETTE.brass}
                metalness={0.9}
                roughness={0.25}
              />
            </mesh>
            {/* Minimalist brass shade collar */}
            <mesh position={[0, 0.08, 0]}>
              <cylinderGeometry args={[0.055, 0.145, 0.13, 20]} />
              <meshStandardMaterial
                color={PALETTE.brass}
                metalness={0.88}
                roughness={0.25}
              />
            </mesh>
            {/* Warm glowing alabaster orb diffuser */}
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
  const woodTextures = useMemo(() => createHerringboneTextures(), [])
  const stoneTextures = useMemo(() => createTravertineTextures(), [])
  const marbleTextures = useMemo(() => createDarkMarbleTextures(), [])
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

  const windowSheenOpacity = ambienceMode === 'golden-hour' ? 0.24 : 0.11
  const windowSheenColor =
    ambienceMode === 'golden-hour' ? '#ffc478' : '#d98842'

  return (
    <group name="vesper-architecture">
      {/* === 1. FLOOR & ARCHITECTURAL CUTAWAY PLINTH === */}
      {/* Dark architectural base plinth beneath the 16 x 12 floor */}
      <mesh position={[0, -0.22, 0]} receiveShadow>
        <boxGeometry args={[16.5, 0.44, 12.5]} />
        <meshStandardMaterial color="#120f0d" roughness={0.85} metalness={0.1} />
      </mesh>

      {/* Thin brushed-brass base reveal trim along open front & right plinth */}
      <mesh position={[0, -0.03, 6.26]}>
        <boxGeometry args={[16.52, 0.03, 0.03]} />
        <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.28} />
      </mesh>
      <mesh position={[8.26, -0.03, 0]}>
        <boxGeometry args={[0.03, 0.03, 12.52]} />
        <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.28} />
      </mesh>

      {/* Smoked oak herringbone parquet floor (16 x 12) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[HALL_DIMENSIONS.width, HALL_DIMENSIONS.depth]} />
        <meshStandardMaterial
          map={woodTextures.map}
          roughnessMap={woodTextures.roughnessMap}
          bumpMap={woodTextures.bumpMap}
          bumpScale={0.015}
          roughness={0.68}
          metalness={0.08}
        />
      </mesh>

      {/* Recessed brushed-brass floor inlay strips delineating zones */}
      <group position={[0, 0.004, 0]}>
        {/* Window alcove / Main Hall divider */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-3.75, 0, 0.65]}>
          <planeGeometry args={[0.045, 9.6]} />
          <meshStandardMaterial color={PALETTE.brass} metalness={0.9} roughness={0.24} />
        </mesh>
        {/* Chef's Counter apron border */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.3, 0, -2.35]}>
          <planeGeometry args={[6.9, 0.045]} />
          <meshStandardMaterial color={PALETTE.brass} metalness={0.9} roughness={0.24} />
        </mesh>
        {/* Front gallery inlay */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-2.25, 0, 5.45]}>
          <planeGeometry args={[10.8, 0.04]} />
          <meshStandardMaterial color={PALETTE.brass} metalness={0.9} roughness={0.24} />
        </mesh>
      </group>

      {/* Subtle warm window light reflections on smoked oak parquet */}
      {ARCH_Z_CENTERS.map((wz) => (
        <mesh
          key={`sheen-${wz}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[-6.15, 0.003, wz]}
        >
          <planeGeometry args={[3.1, 2.0]} />
          <meshBasicMaterial
            color={windowSheenColor}
            transparent
            opacity={windowSheenOpacity}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* === 2. OPEN DOLLHOUSE CUTAWAY WALLS === */}
      {/* Back wall (z = -6, full height 5.2) */}
      <mesh position={[0, HALL_DIMENSIONS.wallHeight / 2, -6.2]} receiveShadow castShadow>
        <boxGeometry args={[16.9, HALL_DIMENSIONS.wallHeight, 0.4]} />
        <meshStandardMaterial
          map={stoneTextures.map}
          roughnessMap={stoneTextures.roughnessMap}
          color="#3a322c"
          roughness={0.84}
          metalness={0.05}
        />
      </mesh>

      {/* Architectural fluted pilasters along back wall */}
      {[-7.55, -3.55, 2.75, 7.65].map((px) => (
        <mesh key={px} position={[px, HALL_DIMENSIONS.wallHeight / 2, -5.94]} castShadow receiveShadow>
          <boxGeometry args={[0.28, HALL_DIMENSIONS.wallHeight, 0.16]} />
          <meshStandardMaterial
            map={stoneTextures.map}
            color="#322b25"
            roughness={0.82}
            metalness={0.06}
          />
        </mesh>
      ))}

      {/* Top warm cove wash line on back wall */}
      <mesh position={[0, 5.02, -5.97]}>
        <boxGeometry args={[15.4, 0.03, 0.03]} />
        <meshStandardMaterial
          color="#ffdca8"
          emissive={PALETTE.candlelight}
          emissiveIntensity={ambienceMode === 'candlelight' ? 1.8 : 1.1}
          toneMapped={false}
        />
      </mesh>

      {/* Left wall (x = -8, full height 5.2) with 3 carved tall arched windows */}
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
          color="#3c342e"
          roughness={0.84}
          metalness={0.05}
        />
      </mesh>

      {/* Left wall window sills, slender blackened-steel mullions & arched frames */}
      {ARCH_Z_CENTERS.map((wz) => (
        <group key={`arch-${wz}`} position={[-8.2, 0, wz]}>
          {/* Honed travertine sill */}
          <mesh position={[0.04, ARCH_SILL_Y - 0.02, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.56, 0.06, ARCH_WIDTH + 0.16]} />
            <meshStandardMaterial color="#4a4038" roughness={0.72} metalness={0.08} />
          </mesh>
          {/* Slender vertical center mullion */}
          <mesh position={[0, (ARCH_SILL_Y + ARCH_SPRING_Y + ARCH_RADIUS) / 2, 0]}>
            <boxGeometry args={[0.05, ARCH_SPRING_Y + ARCH_RADIUS - ARCH_SILL_Y, 0.04]} />
            <meshStandardMaterial color="#171412" metalness={0.78} roughness={0.35} />
          </mesh>
          {/* Two horizontal transoms */}
          {[1.9, ARCH_SPRING_Y].map((ty) => (
            <mesh key={ty} position={[0, ty, 0]}>
              <boxGeometry args={[0.05, 0.04, ARCH_WIDTH]} />
              <meshStandardMaterial color="#171412" metalness={0.78} roughness={0.35} />
            </mesh>
          ))}
          {/* Outer vertical jamb frames */}
          {[-ARCH_RADIUS + 0.025, ARCH_RADIUS - 0.025].map((jz) => (
            <mesh
              key={jz}
              position={[0, (ARCH_SILL_Y + ARCH_SPRING_Y) / 2, jz]}
            >
              <boxGeometry args={[0.06, ARCH_SPRING_Y - ARCH_SILL_Y, 0.045]} />
              <meshStandardMaterial color="#171412" metalness={0.78} roughness={0.35} />
            </mesh>
          ))}
          {/* Curved semicircular arch trim */}
          <mesh position={[0, ARCH_SPRING_Y, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[ARCH_RADIUS - 0.02, 0.026, 8, 28, Math.PI]} />
            <meshStandardMaterial color="#171412" metalness={0.78} roughness={0.35} />
          </mesh>
          {/* Subtle tinted glazing */}
          <mesh position={[-0.06, 2.25, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[ARCH_WIDTH - 0.04, 3.6]} />
            <meshPhysicalMaterial
              color={ambienceMode === 'golden-hour' ? '#ffcf94' : '#2a2229'}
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

      {/* Front (z = +6) and Right (x = +8) low cutaway perimeter curbs (never block camera) */}
      <group>
        {/* Front curb */}
        <mesh position={[0, 0.1, 6.1]} receiveShadow>
          <boxGeometry args={[16.4, 0.2, 0.2]} />
          <meshStandardMaterial color="#25201c" roughness={0.78} metalness={0.1} />
        </mesh>
        <mesh position={[0, 0.21, 6.1]}>
          <boxGeometry args={[16.42, 0.022, 0.08]} />
          <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.28} />
        </mesh>

        {/* Right curb */}
        <mesh position={[8.1, 0.1, 0]} receiveShadow>
          <boxGeometry args={[0.2, 0.2, 12.2]} />
          <meshStandardMaterial color="#25201c" roughness={0.78} metalness={0.1} />
        </mesh>
        <mesh position={[8.1, 0.21, 0]}>
          <boxGeometry args={[0.08, 0.022, 12.22]} />
          <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.28} />
        </mesh>
      </group>

      {/* === 3. BACK WALL — OPEN CHEF'S KITCHEN & WINE NICHES === */}
      {/* Monolithic Dark Marble Chef's Counter */}
      <group position={[-0.4, 0, -4.05]}>
        {/* Counter body */}
        <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.95, 0.92, 0.84]} />
          <meshStandardMaterial
            map={marbleTextures.map}
            roughnessMap={marbleTextures.roughnessMap}
            roughness={0.34}
            metalness={0.15}
          />
        </mesh>
        {/* Recessed toe-kick base */}
        <mesh position={[0, 0.05, 0.03]}>
          <boxGeometry args={[5.82, 0.1, 0.72]} />
          <meshStandardMaterial color="#110e0c" roughness={0.7} metalness={0.2} />
        </mesh>
        {/* Cantilevered polished dark-veined marble top slab */}
        <mesh position={[0, 0.97, 0.05]} castShadow receiveShadow>
          <boxGeometry args={[6.12, 0.1, 0.98]} />
          <meshStandardMaterial
            map={marbleTextures.map}
            roughnessMap={marbleTextures.roughnessMap}
            roughness={0.18}
            metalness={0.14}
          />
        </mesh>
        {/* Brushed brass edge detail on counter apron */}
        <mesh position={[0, 0.915, 0.46]}>
          <boxGeometry args={[6.08, 0.018, 0.018]} />
          <meshStandardMaterial color={PALETTE.brass} metalness={0.9} roughness={0.22} />
        </mesh>
        {/* Warm LED under-counter light strip */}
        <mesh position={[0, 0.895, 0.435]}>
          <boxGeometry args={[5.92, 0.02, 0.02]} />
          <meshStandardMaterial
            color="#ffdba6"
            emissive={PALETTE.candlelight}
            emissiveIntensity={2.35}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Chef's Open Kitchen Back Pass & Range Canopy */}
      <group position={[-0.4, 0, -5.45]}>
        {/* Back prep station */}
        <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.75, 0.92, 0.78]} />
          <meshStandardMaterial color="#1c1815" roughness={0.55} metalness={0.25} />
        </mesh>
        {/* Stainless/dark stone worktop */}
        <mesh position={[0, 0.94, 0]} receiveShadow>
          <boxGeometry args={[5.8, 0.05, 0.82]} />
          <meshStandardMaterial color="#3c3733" roughness={0.32} metalness={0.62} />
        </mesh>
        {/* Glowing warm kitchen backsplash cove */}
        <mesh position={[0, 1.55, -0.45]}>
          <boxGeometry args={[5.4, 0.03, 0.03]} />
          <meshStandardMaterial
            color="#ffe0b2"
            emissive={PALETTE.candlelight}
            emissiveIntensity={2.1}
            toneMapped={false}
          />
        </mesh>
        {/* Architectural darkened-bronze & brass range hood canopy */}
        <mesh position={[0, 3.2, -0.05]} castShadow>
          <boxGeometry args={[5.2, 0.9, 0.92]} />
          <meshStandardMaterial color="#211b17" roughness={0.44} metalness={0.58} />
        </mesh>
        <mesh position={[0, 2.74, -0.05]}>
          <boxGeometry args={[5.24, 0.04, 0.96]} />
          <meshStandardMaterial color={PALETTE.brass} metalness={0.88} roughness={0.26} />
        </mesh>
        {/* Warm task light strip beneath hood */}
        <mesh position={[0, 2.71, 0]}>
          <boxGeometry args={[4.8, 0.02, 0.14]} />
          <meshStandardMaterial
            color="#ffebd0"
            emissive={PALETTE.candlelight}
            emissiveIntensity={2.0}
            toneMapped={false}
          />
        </mesh>
        {/* Minimalist brass pass vessels / architectural culinary accents */}
        {[-1.7, -0.45, 0.85, 1.9].map((vx) => (
          <mesh key={vx} position={[vx, 1.04, 0.05]} castShadow>
            <cylinderGeometry args={[0.11, 0.1, 0.14, 16]} />
            <meshStandardMaterial color={PALETTE.brass} metalness={0.85} roughness={0.26} />
          </mesh>
        ))}
      </group>

      {/* Left & Right Illuminated Wine Display Niches */}
      <WineNiche xCenter={-5.55} width={3.2} />
      <WineNiche xCenter={5.2} width={3.6} />

      {/* === 4. PRIVATE VAULT — ELEVATED DAIS & BRASS ROD SCREEN === */}
      <group>
        {/* Elevated dais (y = 0.15) */}
        <mesh position={[5.55, HALL_DIMENSIONS.vaultElevation / 2, 0.5]} receiveShadow castShadow>
          <boxGeometry args={[4.7, HALL_DIMENSIONS.vaultElevation, 9.8]} />
          <meshStandardMaterial
            map={stoneTextures.map}
            roughnessMap={stoneTextures.roughnessMap}
            color="#2b241f"
            roughness={0.74}
            metalness={0.08}
          />
        </mesh>
        {/* Brushed brass nosing strip along the dais step edge */}
        <mesh position={[3.2, HALL_DIMENSIONS.vaultElevation + 0.005, 0.5]}>
          <boxGeometry args={[0.05, 0.015, 9.82]} />
          <meshStandardMaterial color={PALETTE.brass} metalness={0.9} roughness={0.24} />
        </mesh>
        {/* Recessed warm step-light LED tucked beneath the dais lip */}
        <mesh position={[3.19, 0.035, 0.5]}>
          <boxGeometry args={[0.025, 0.022, 9.65]} />
          <meshStandardMaterial
            color="#ffdfa8"
            emissive={PALETTE.candlelight}
            emissiveIntensity={1.9}
            toneMapped={false}
          />
        </mesh>
        {/* Vertical brushed-brass partition rods */}
        <VaultBrassScreen />
      </group>

      {/* === 5. SUSPENDED LIGHTING (OPEN CEILING) === */}
      <SuspendedLighting ambienceMode={ambienceMode} />
    </group>
  )
}
