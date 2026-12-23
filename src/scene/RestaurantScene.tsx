import { Canvas, useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { DEFAULT_CAMERA, PALETTE } from '../data/tables.ts'
import { useBookingStore } from '../store/useBookingStore.ts'
import type { AmbienceMode } from '../types/reservation.ts'
import { Architecture } from './Architecture.tsx'
import { CameraRig } from './CameraRig.tsx'
import { TableSilhouettes } from './TableSilhouettes.tsx'

function SceneLighting({ ambienceMode }: { ambienceMode: AmbienceMode }) {
  const keyLightRef = useRef<THREE.DirectionalLight>(null)
  const fillLightRef = useRef<THREE.DirectionalLight>(null)
  const hemiLightRef = useRef<THREE.HemisphereLight>(null)
  const windowGlowRef = useRef<THREE.PointLight>(null)
  const hallGlowRef = useRef<THREE.PointLight>(null)
  const counterGlowRef = useRef<THREE.PointLight>(null)
  const vaultGlowRef = useRef<THREE.PointLight>(null)

  const targetColors = useMemo(
    () => ({
      candleKey: new THREE.Color('#ffbe78'),
      goldenKey: new THREE.Color('#ffcf91'),
      candleHemiSky: new THREE.Color('#3b2f2d'),
      goldenHemiSky: new THREE.Color('#7a5743'),
      candleWindow: new THREE.Color('#ff9640'),
      goldenWindow: new THREE.Color('#ffbd6b'),
    }),
    [],
  )

  useFrame((_, delta) => {
    const t = 1 - Math.exp(-3.5 * Math.min(delta, 0.1))
    const isGolden = ambienceMode === 'golden-hour'

    if (keyLightRef.current) {
      keyLightRef.current.intensity = THREE.MathUtils.lerp(
        keyLightRef.current.intensity,
        isGolden ? 2.85 : 1.15,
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
        isGolden ? 0.95 : 0.6,
        t,
      )
    }

    if (hemiLightRef.current) {
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(
        hemiLightRef.current.intensity,
        isGolden ? 0.85 : 0.42,
        t,
      )
      hemiLightRef.current.color.lerp(
        isGolden ? targetColors.goldenHemiSky : targetColors.candleHemiSky,
        t,
      )
    }

    if (windowGlowRef.current) {
      windowGlowRef.current.intensity = THREE.MathUtils.lerp(
        windowGlowRef.current.intensity,
        isGolden ? 18 : 7,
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
        isGolden ? 10 : 16,
        t,
      )
    }

    if (counterGlowRef.current) {
      counterGlowRef.current.intensity = THREE.MathUtils.lerp(
        counterGlowRef.current.intensity,
        isGolden ? 9 : 14,
        t,
      )
    }

    if (vaultGlowRef.current) {
      vaultGlowRef.current.intensity = THREE.MathUtils.lerp(
        vaultGlowRef.current.intensity,
        isGolden ? 9 : 13.5,
        t,
      )
    }
  })

  return (
    <>
      <hemisphereLight
        ref={hemiLightRef}
        args={['#3b2f2d', '#14100d', 0.42]}
      />

      {/* Primary directional key light raking through the 3 left arched windows */}
      <directionalLight
        ref={keyLightRef}
        position={[-14, 9.5, 4.5]}
        intensity={1.15}
        color="#ffbe78"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={11}
        shadow-camera-bottom={-11}
        shadow-camera-near={2}
        shadow-camera-far={34}
        shadow-bias={-0.0004}
      />

      {/* Soft architectural rim & gallery fill from open front-right */}
      <directionalLight
        ref={fillLightRef}
        position={[11, 12, 10]}
        intensity={0.6}
        color="#d4c2ad"
      />

      {/* Localized warm architectural light pools */}
      <pointLight
        ref={windowGlowRef}
        position={[-6.4, 2.3, 0.7]}
        intensity={7}
        distance={11}
        decay={2}
        color="#ff9640"
      />
      <pointLight
        ref={hallGlowRef}
        position={[-0.4, 2.9, 1.3]}
        intensity={16}
        distance={12}
        decay={2}
        color={PALETTE.candlelight}
      />
      <pointLight
        ref={counterGlowRef}
        position={[-0.4, 2.4, -4.1]}
        intensity={14}
        distance={10}
        decay={2}
        color="#ffb563"
      />
      <pointLight
        ref={vaultGlowRef}
        position={[5.2, 2.8, 0.4]}
        intensity={13.5}
        distance={11}
        decay={2}
        color="#ffba6b"
      />
    </>
  )
}

export function RestaurantScene() {
  const { ambienceMode, selectTable } = useBookingStore()

  return (
    <div
      className="relative h-[100dvh] w-full bg-[#0E0C0B]"
      role="region"
      aria-label="Interactive 3D floorplan of VESPER dining room"
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{
          position: DEFAULT_CAMERA.position,
          fov: DEFAULT_CAMERA.fov,
          near: 0.1,
          far: 100,
        }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onPointerMissed={() => selectTable(null)}
      >
        <color attach="background" args={[PALETTE.background]} />
        <fog attach="fog" args={[PALETTE.background, 25, 48]} />

        <SceneLighting ambienceMode={ambienceMode} />
        <Architecture ambienceMode={ambienceMode} />
        <TableSilhouettes />
        <CameraRig />
      </Canvas>
    </div>
  )
}
