import { Canvas, useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { DEFAULT_CAMERA, PALETTE } from '../data/tables.ts'
import { useBookingStore } from '../store/useBookingStore.ts'
import type { AmbienceMode } from '../types/reservation.ts'
import { Architecture } from './Architecture.tsx'
import { CameraRig } from './CameraRig.tsx'
import { TablesLayer } from './TableUnit.tsx'

function SceneLighting({ ambienceMode }: { ambienceMode: AmbienceMode }) {
  const keyLightRef = useRef<THREE.DirectionalLight>(null)
  const fillLightRef = useRef<THREE.DirectionalLight>(null)
  const hemiLightRef = useRef<THREE.HemisphereLight>(null)
  const windowGlowRef = useRef<THREE.PointLight>(null)
  const hallGlowRef = useRef<THREE.PointLight>(null)
  const counterWestRef = useRef<THREE.PointLight>(null)
  const counterEastRef = useRef<THREE.PointLight>(null)
  const vaultNorthRef = useRef<THREE.PointLight>(null)
  const vaultSouthRef = useRef<THREE.PointLight>(null)

  const targetColors = useMemo(
    () => ({
      candleKey: new THREE.Color('#ffc482'),
      goldenKey: new THREE.Color('#ffd49a'),
      candleWindow: new THREE.Color('#ffa24d'),
      goldenWindow: new THREE.Color('#ffc475'),
    }),
    [],
  )

  useFrame((_, delta) => {
    const t = 1 - Math.exp(-3.5 * Math.min(delta, 0.1))
    const isGolden = ambienceMode === 'golden-hour'

    // Warm architectural ambient hemisphere fill (0.55 Candlelight / 0.95 Golden Hour)
    if (hemiLightRef.current) {
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(
        hemiLightRef.current.intensity,
        isGolden ? 0.95 : 0.55,
        t,
      )
    }

    if (keyLightRef.current) {
      keyLightRef.current.intensity = THREE.MathUtils.lerp(
        keyLightRef.current.intensity,
        isGolden ? 2.95 : 1.35,
        t,
      )
      keyLightRef.current.color.lerp(
        isGolden ? targetColors.goldenKey : targetColors.candleKey,
        t,
      )
    }

    if (fillLightRef.current) {
      fillLightRef.current.intensity = THREE.MathUtils.lerp(
        fillLightRef.current.intensity,
        isGolden ? 1.15 : 0.78,
        t,
      )
    }

    if (windowGlowRef.current) {
      windowGlowRef.current.intensity = THREE.MathUtils.lerp(
        windowGlowRef.current.intensity,
        isGolden ? 20 : 9.5,
        t,
      )
      windowGlowRef.current.color.lerp(
        isGolden ? targetColors.goldenWindow : targetColors.candleWindow,
        t,
      )
    }

    if (hallGlowRef.current) {
      hallGlowRef.current.intensity = THREE.MathUtils.lerp(
        hallGlowRef.current.intensity,
        isGolden ? 12 : 17,
        t,
      )
    }

    const counterTarget = isGolden ? 11 : 14.5
    if (counterWestRef.current) {
      counterWestRef.current.intensity = THREE.MathUtils.lerp(
        counterWestRef.current.intensity,
        counterTarget,
        t,
      )
    }
    if (counterEastRef.current) {
      counterEastRef.current.intensity = THREE.MathUtils.lerp(
        counterEastRef.current.intensity,
        counterTarget,
        t,
      )
    }

    const vaultTarget = isGolden ? 11.5 : 14.5
    if (vaultNorthRef.current) {
      vaultNorthRef.current.intensity = THREE.MathUtils.lerp(
        vaultNorthRef.current.intensity,
        vaultTarget,
        t,
      )
    }
    if (vaultSouthRef.current) {
      vaultSouthRef.current.intensity = THREE.MathUtils.lerp(
        vaultSouthRef.current.intensity,
        vaultTarget,
        t,
      )
    }
  })

  return (
    <>
      {/* Warm architectural fill preventing pitch-black shadow crush */}
      <hemisphereLight
        ref={hemiLightRef}
        args={['#FFE2BD', '#2E221A', 0.55]}
      />

      {/* Primary directional key light raking through the 3 left arched windows */}
      <directionalLight
        ref={keyLightRef}
        position={[-14, 9.5, 4.5]}
        intensity={1.35}
        color="#ffc482"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={11}
        shadow-camera-bottom={-11}
        shadow-camera-near={1}
        shadow-camera-far={35}
        shadow-bias={-0.0003}
        shadow-normalBias={0.035}
      />

      {/* Warm gallery fill from open front-right cutaway */}
      <directionalLight
        ref={fillLightRef}
        position={[11, 12, 10]}
        intensity={0.78}
        color="#e2cfb8"
      />

      {/* Window Alcove warm dusk wash */}
      <pointLight
        ref={windowGlowRef}
        position={[-6.4, 2.35, 0.7]}
        intensity={9.5}
        distance={11}
        decay={2}
        color="#ffa24d"
      />

      {/* Main Dining Hall warm pendant wash */}
      <pointLight
        ref={hallGlowRef}
        position={[-0.4, 3.0, 1.3]}
        intensity={17}
        distance={13}
        decay={2}
        color={PALETTE.candlelight}
      />

      {/* 2 discreet warm wall-wash / counter lights above Chef's Counter & wine niches */}
      <pointLight
        ref={counterWestRef}
        position={[-2.2, 2.55, -4.35]}
        intensity={14.5}
        distance={10}
        decay={2}
        color="#ffc178"
      />
      <pointLight
        ref={counterEastRef}
        position={[1.4, 2.55, -4.35]}
        intensity={14.5}
        distance={10}
        decay={2}
        color="#ffc178"
      />

      {/* 2 discreet warm architectural lights illuminating Private Vault (V01, V02 & right wine wall) */}
      <pointLight
        ref={vaultNorthRef}
        position={[5.2, 2.75, -1.8]}
        intensity={14.5}
        distance={10}
        decay={2}
        color="#ffc47d"
      />
      <pointLight
        ref={vaultSouthRef}
        position={[5.2, 2.75, 2.5]}
        intensity={14.5}
        distance={10}
        decay={2}
        color="#ffc47d"
      />
    </>
  )
}

export function RestaurantScene() {
  const { ambienceMode, isSeatView, backToFloorPlan } = useBookingStore()

  return (
    <div
      className="relative h-[100dvh] w-full bg-[#0E0C0B]"
      role="region"
      aria-label="Interactive 3D floorplan of VESPER dining room"
    >
      <Canvas
        shadows="soft"
        dpr={[1, 2]}
        camera={{
          position: DEFAULT_CAMERA.position,
          fov: DEFAULT_CAMERA.fov,
          near: 0.3,
          far: 90,
        }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.14,
        }}
        onPointerMissed={() => {
          if (!isSeatView) {
            backToFloorPlan()
          }
        }}
      >
        <color attach="background" args={[PALETTE.background]} />
        <fog attach="fog" args={[PALETTE.background, 27, 50]} />

        <SceneLighting ambienceMode={ambienceMode} />
        <Architecture ambienceMode={ambienceMode} />
        <TablesLayer />
        <CameraRig />
      </Canvas>
    </div>
  )
}
