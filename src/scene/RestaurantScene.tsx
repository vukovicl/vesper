import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { type PointerEvent as ReactPointerEvent, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { DEFAULT_CAMERA, PALETTE } from '../data/tables.ts'
import {
  bookingActions,
  getBookingState,
  heroTransitionRef,
  useBookingStore,
} from '../store/useBookingStore.ts'
import type { AmbienceMode } from '../types/reservation.ts'
import { Architecture } from './Architecture.tsx'
import { CameraRig } from './CameraRig.tsx'
import {
  dragActivationRef,
  lastPointerRef,
  orbitControlsBridge,
} from './interactionBridge.ts'
import { TablesLayer } from './TableUnit.tsx'

/**
 * Smooth ~1.2s damped architectural lighting rig transitioning between Golden Hour and Candlelight.
 */
function SceneLighting({ ambienceMode }: { ambienceMode: AmbienceMode }) {
  const sunLightRef = useRef<THREE.DirectionalLight>(null)
  const fillLightRef = useRef<THREE.DirectionalLight>(null)
  const hemiLightRef = useRef<THREE.HemisphereLight>(null)
  const windowGlowRef = useRef<THREE.PointLight>(null)
  const hallGlowRef = useRef<THREE.PointLight>(null)
  const counterWestRef = useRef<THREE.PointLight>(null)
  const counterEastRef = useRef<THREE.PointLight>(null)
  const vaultNorthRef = useRef<THREE.PointLight>(null)
  const vaultSouthRef = useRef<THREE.PointLight>(null)

  const colors = useMemo(
    () => ({
      sunGolden: new THREE.Color('#FFA35C'),
      sunNight: new THREE.Color('#4A5578'),
      fillGolden: new THREE.Color('#f0d8be'),
      fillNight: new THREE.Color('#d2bfa8'),
      hemiSkyGolden: new THREE.Color('#FFE6C4'),
      hemiSkyNight: new THREE.Color('#FFE2BD'),
      windowGolden: new THREE.Color('#ffb86c'),
      windowNight: new THREE.Color('#4f5d84'),
    }),
    [],
  )

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    // lambda = 2.6 yields a cinematic ~1.2s smooth exponential ease
    const lambda = 2.6
    const colorAlpha = 1 - Math.exp(-lambda * dt)
    const isGolden = ambienceMode === 'golden-hour'

    // Warm architectural ambient hemisphere fill (0.55 Candlelight / 0.95 Golden Hour)
    if (hemiLightRef.current) {
      hemiLightRef.current.intensity = THREE.MathUtils.damp(
        hemiLightRef.current.intensity,
        isGolden ? 0.95 : 0.55,
        lambda,
        dt,
      )
      hemiLightRef.current.color.lerp(
        isGolden ? colors.hemiSkyGolden : colors.hemiSkyNight,
        colorAlpha,
      )
    }

    // Dedicated low-angle sun through the 3 left arched windows
    if (sunLightRef.current) {
      sunLightRef.current.intensity = THREE.MathUtils.damp(
        sunLightRef.current.intensity,
        isGolden ? 2.45 : 0.08,
        lambda,
        dt,
      )
      sunLightRef.current.color.lerp(
        isGolden ? colors.sunGolden : colors.sunNight,
        colorAlpha,
      )
    }

    // Soft open-cutaway architectural gallery fill
    if (fillLightRef.current) {
      fillLightRef.current.intensity = THREE.MathUtils.damp(
        fillLightRef.current.intensity,
        isGolden ? 0.95 : 0.68,
        lambda,
        dt,
      )
      fillLightRef.current.color.lerp(
        isGolden ? colors.fillGolden : colors.fillNight,
        colorAlpha,
      )
    }

    // Window Alcove bounce: rich golden splash in Golden Hour, cool subtle dusk glow in Candlelight
    if (windowGlowRef.current) {
      windowGlowRef.current.intensity = THREE.MathUtils.damp(
        windowGlowRef.current.intensity,
        isGolden ? 18 : 3.2,
        lambda,
        dt,
      )
      windowGlowRef.current.color.lerp(
        isGolden ? colors.windowGolden : colors.windowNight,
        colorAlpha,
      )
    }

    // Interior pendants, Chef's Counter & Private Vault swell warmly in Candlelight
    if (hallGlowRef.current) {
      hallGlowRef.current.intensity = THREE.MathUtils.damp(
        hallGlowRef.current.intensity,
        isGolden ? 9.5 : 19.5,
        lambda,
        dt,
      )
    }

    const counterTarget = isGolden ? 9.5 : 16.5
    if (counterWestRef.current) {
      counterWestRef.current.intensity = THREE.MathUtils.damp(
        counterWestRef.current.intensity,
        counterTarget,
        lambda,
        dt,
      )
    }
    if (counterEastRef.current) {
      counterEastRef.current.intensity = THREE.MathUtils.damp(
        counterEastRef.current.intensity,
        counterTarget,
        lambda,
        dt,
      )
    }

    const vaultTarget = isGolden ? 10 : 16.5
    if (vaultNorthRef.current) {
      vaultNorthRef.current.intensity = THREE.MathUtils.damp(
        vaultNorthRef.current.intensity,
        vaultTarget,
        lambda,
        dt,
      )
    }
    if (vaultSouthRef.current) {
      vaultSouthRef.current.intensity = THREE.MathUtils.damp(
        vaultSouthRef.current.intensity,
        vaultTarget,
        lambda,
        dt,
      )
    }
  })

  return (
    <>
      <hemisphereLight
        ref={hemiLightRef}
        args={['#FFE2BD', '#2E221A', 0.55]}
      />

      {/* Dedicated low-angle sun directional light outside the 3 arched windows */}
      <directionalLight
        ref={sunLightRef}
        position={[-14, 5.5, 3]}
        intensity={0.08}
        color="#4A5578"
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

      {/* Warm open-cutaway gallery fill & subtle shadow caster for candlelight depth */}
      <directionalLight
        ref={fillLightRef}
        position={[11, 12, 10]}
        intensity={0.68}
        color="#d2bfa8"
      />

      {/* Window Alcove indirect bounce */}
      <pointLight
        ref={windowGlowRef}
        position={[-6.4, 2.35, 0.7]}
        intensity={3.2}
        distance={11}
        decay={2}
        color="#4f5d84"
      />

      {/* Main Dining Hall warm pendant pool */}
      <pointLight
        ref={hallGlowRef}
        position={[-0.4, 3.0, 1.3]}
        intensity={19.5}
        distance={13}
        decay={2}
        color={PALETTE.candlelight}
      />

      {/* 2 discreet warm wall-wash lights above Chef's Counter & wine niches */}
      <pointLight
        ref={counterWestRef}
        position={[-2.2, 2.55, -4.35]}
        intensity={16.5}
        distance={10}
        decay={2}
        color="#ffc178"
      />
      <pointLight
        ref={counterEastRef}
        position={[1.4, 2.55, -4.35]}
        intensity={16.5}
        distance={10}
        decay={2}
        color="#ffc178"
      />

      {/* 2 discreet warm lights illuminating Private Vault (V01, V02 & right wine niche) */}
      <pointLight
        ref={vaultNorthRef}
        position={[5.2, 2.75, -1.8]}
        intensity={16.5}
        distance={10}
        decay={2}
        color="#ffc47d"
      />
      <pointLight
        ref={vaultSouthRef}
        position={[5.2, 2.75, 2.5]}
        intensity={16.5}
        distance={10}
        decay={2}
        color="#ffc47d"
      />
    </>
  )
}

/**
 * Lightweight raycast resync: the moment the user scrolls into the 3D floor plan
 * (isFloorPlanVisible false -> true), immediately checks what table sits beneath
 * the last known cursor position so the hover tooltip appears without moving the mouse.
 */
function HoverResync() {
  const { camera, scene, gl } = useThree()
  const { isFloorPlanVisible } = useBookingStore()
  const wasVisibleRef = useRef(false)
  const raycasterRef = useRef(new THREE.Raycaster())
  const ndcRef = useRef(new THREE.Vector2())

  useEffect(() => {
    const justEntered = isFloorPlanVisible && !wasVisibleRef.current
    wasVisibleRef.current = isFloorPlanVisible
    if (!justEntered) return

    const runResyncRaycast = () => {
      const current = getBookingState()
      if (
        !current.isFloorPlanVisible ||
        current.selectedTableId !== null ||
        current.isSeatView ||
        current.isBookingDrawerOpen ||
        current.isMyBookingsOpen ||
        !lastPointerRef.hasMoved
      ) {
        return
      }

      const rect = gl.domElement.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return

      const { clientX, clientY } = lastPointerRef
      if (
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      ) {
        return
      }

      const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1
      const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1
      ndcRef.current.set(ndcX, ndcY)

      const hitboxes: THREE.Object3D[] = []
      scene.traverse((obj) => {
        if (typeof obj.userData?.tableHitboxId === 'string') {
          hitboxes.push(obj)
        }
      })
      if (hitboxes.length === 0) return

      camera.updateMatrixWorld()
      raycasterRef.current.setFromCamera(ndcRef.current, camera)
      const hits = raycasterRef.current.intersectObjects(hitboxes, false)
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.tableHitboxId as string
        bookingActions.hoverTable(hitId)
      }
    }

    // Check immediately upon arrival, then once more after camera settles (~180ms)
    const rafId = window.requestAnimationFrame(runResyncRaycast)
    const settleTimer = window.setTimeout(runResyncRaycast, 180)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.clearTimeout(settleTimer)
    }
  }, [isFloorPlanVisible, camera, scene, gl])

  return null
}

export function RestaurantScene() {
  const {
    ambienceMode,
    is3DActive,
    isFloorPlanVisible,
    isSeatView,
    isBookingDrawerOpen,
    isMyBookingsOpen,
    enter3DMode,
    backToFloorPlan,
  } = useBookingStore()

  // Synchronous 1-gesture Click & Drag activation: enables OrbitControls BEFORE bubble phase
  const handlePointerDownCapture = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (
      !isFloorPlanVisible ||
      is3DActive ||
      e.pointerType !== 'mouse' ||
      (e.button !== 0 && e.button !== 2)
    ) {
      return
    }
    if (orbitControlsBridge.current) {
      orbitControlsBridge.current.enabled = true
    }
    dragActivationRef.isDraggingFromBrowse = true
    enter3DMode({ skipScrollAlign: true })
  }

  return (
    <div
      className="relative h-[100dvh] w-full bg-[#0E0C0B]"
      style={{ touchAction: is3DActive ? 'none' : 'pan-y' }}
      onPointerDownCapture={handlePointerDownCapture}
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
          if (!is3DActive) {
            if (heroTransitionRef.current > 0.78) {
              enter3DMode()
            }
            return
          }
          if (!isSeatView && !isBookingDrawerOpen && !isMyBookingsOpen) {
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
        <HoverResync />
      </Canvas>
    </div>
  )
}
